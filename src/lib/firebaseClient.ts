import {initializeApp, getApps, type FirebaseApp} from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {UserKnowledgeNote} from './agentKnowledge';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export type CloudElementType = 'ficha_agente' | 'nota' | 'elemento';

export interface CloudElement {
  id: string;
  ownerUid: string;
  tipo: CloudElementType;
  titulo: string;
  contenido: string;
  categoria: string;
  createdAtMs: number;
  updatedAtMs: number;
}

const MAX_TITULO = 120;
const MAX_CONTENIDO = 4000;
const MAX_CATEGORIA = 60;
const ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let connectionTested = false;

function getFirebaseServices(): {app: FirebaseApp; auth: Auth; db: Firestore} {
  if (!cachedApp) {
    cachedApp = getApps()[0] ?? initializeApp(firebaseConfig);
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
  }
  if (!cachedDb) {
    // CRITICAL: pasar firestoreDatabaseId explícitamente (nunca depender de (default))
    cachedDb = getFirestore(cachedApp, firebaseConfig.firestoreDatabaseId);
  }
  if (!connectionTested) {
    connectionTested = true;
    void testConnection(cachedDb);
  }
  return {app: cachedApp, auth: cachedAuth, db: cachedDb};
}

async function testConnection(db: Firestore): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const user = cachedAuth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid,
      email: user?.email,
      emailVerified: user?.emailVerified,
      isAnonymous: user?.isAnonymous,
      tenantId: user?.tenantId,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return ID_REGEX.test(cleaned) ? cleaned : `el-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function clampText(raw: string, max: number, fallback = ''): string {
  const trimmed = raw.trim();
  return (trimmed || fallback).slice(0, max);
}

function toMillis(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as {toMillis: () => number}).toMillis === 'function') {
    return (val as {toMillis: () => number}).toMillis();
  }
  return Date.now();
}

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  const {auth} = getFirebaseServices();
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const {auth} = getFirebaseServices();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({prompt: 'select_account'});
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutFirebase(): Promise<void> {
  const {auth} = getFirebaseServices();
  await signOut(auth);
}

function assertValidUid(uid: string): void {
  if (!ID_REGEX.test(uid)) {
    throw new Error('Identificador de usuario inválido.');
  }
}

function userElementsPath(uid: string): string {
  assertValidUid(uid);
  return `usuarios/${uid}/elementos`;
}

export async function listUserElements(uid: string): Promise<CloudElement[]> {
  const {db} = getFirebaseServices();
  const path = userElementsPath(uid);
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const tipo: CloudElementType =
          data.tipo === 'ficha_agente' || data.tipo === 'nota' || data.tipo === 'elemento'
            ? data.tipo
            : 'elemento';
        return {
          id: d.id,
          ownerUid: String(data.ownerUid ?? uid),
          tipo,
          titulo: String(data.titulo ?? ''),
          contenido: String(data.contenido ?? ''),
          categoria: String(data.categoria ?? 'usuario'),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createUserElement(
  uid: string,
  input: {
    id?: string;
    tipo: CloudElementType;
    titulo: string;
    contenido: string;
    categoria?: string;
  },
): Promise<string> {
  const {db} = getFirebaseServices();
  const basePath = userElementsPath(uid);
  const id = sanitizeId(input.id ?? `el-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const path = `${basePath}/${id}`;
  const payload = {
    ownerUid: uid,
    tipo: input.tipo,
    titulo: clampText(input.titulo, MAX_TITULO, 'Sin título'),
    contenido: clampText(input.contenido, MAX_CONTENIDO, '-'),
    categoria: clampText(input.categoria ?? 'usuario', MAX_CATEGORIA, 'usuario'),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, basePath, id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserElement(
  uid: string,
  id: string,
  patch: {tipo: CloudElementType; titulo: string; contenido: string; categoria: string},
): Promise<void> {
  const {db} = getFirebaseServices();
  const basePath = userElementsPath(uid);
  const safeId = sanitizeId(id);
  const path = `${basePath}/${safeId}`;
  try {
    await updateDoc(doc(db, basePath, safeId), {
      tipo: patch.tipo,
      titulo: clampText(patch.titulo, MAX_TITULO, 'Sin título'),
      contenido: clampText(patch.contenido, MAX_CONTENIDO, '-'),
      categoria: clampText(patch.categoria, MAX_CATEGORIA, 'usuario'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserElement(uid: string, id: string): Promise<void> {
  const {db} = getFirebaseServices();
  const basePath = userElementsPath(uid);
  const safeId = sanitizeId(id);
  const path = `${basePath}/${safeId}`;
  try {
    await deleteDoc(doc(db, basePath, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncAgentNotesToCloud(
  uid: string,
  notes: ReadonlyArray<UserKnowledgeNote>,
  existingIds: ReadonlySet<string>,
): Promise<number> {
  const toSync = notes.slice(0, 30);
  let count = 0;
  for (const note of toSync) {
    const safeId = sanitizeId(note.id);
    if (existingIds.has(safeId)) {
      await updateUserElement(uid, safeId, {
        tipo: 'ficha_agente',
        titulo: note.tema,
        contenido: note.detalle,
        categoria: 'usuario',
      });
    } else {
      await createUserElement(uid, {
        id: safeId,
        tipo: 'ficha_agente',
        titulo: note.tema,
        contenido: note.detalle,
        categoria: 'usuario',
      });
    }
    count += 1;
  }
  return count;
}

export function cloudElementsToAgentNotes(
  elements: ReadonlyArray<CloudElement>,
): UserKnowledgeNote[] {
  return elements
    .filter((el) => el.tipo === 'ficha_agente')
    .map((el) => ({
      id: el.id,
      tema: el.titulo.slice(0, 120),
      detalle: el.contenido.slice(0, 800),
      categoria: 'usuario' as const,
      createdAt: new Date(el.createdAtMs).toISOString(),
    }));
}

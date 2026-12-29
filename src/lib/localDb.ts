/**
 * Capa de persistencia local basada en IndexedDB con caché síncrona en memoria
 * y migración automática desde localStorage (100% OFFLINE, sin librerías externas).
 *
 * - Conserva una lectura síncrona fluida al iniciar React (sin parpadeos).
 * - Migra los datos existentes de localStorage una sola vez y libera la cuota de 5 MB
 *   cuando la transacción de IndexedDB confirma con éxito.
 * - Mantiene únicamente 'bluecodet:theme' reflejado en localStorage para public/theme-init.js.
 * - Si IndexedDB no está disponible (modo restringido o pruebas Node), usa localStorage.
 */

const DB_NAME = 'blue-codet-storage';
const DB_VERSION = 1;
const STORE_NAME = 'kv';
const MIGRATION_MARKER_KEY = '__bc_idb_migrated_v1';

// 5 bytes kept in localStorage solely so public/theme-init.js avoids flash before JS boots
const ANTI_FLASH_MIRROR_KEYS = new Set<string>(['bluecodet:theme']);

function isAppStorageKey(key: string): boolean {
  return (
    key.startsWith('bluecodet') ||
    key.startsWith('blue-codet') ||
    key.startsWith('navaja-usbids')
  );
}

const cache = new Map<string, string>();
let dbInstance: IDBDatabase | null = null;
let ready = false;
let engine: 'indexedDB' | 'localStorage' = 'localStorage';
let initPromise: Promise<{migratedCount: number; engine: 'indexedDB' | 'localStorage'}> | null = null;

function canUseIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('No se pudo abrir IndexedDB.'));
    req.onblocked = () => reject(new Error('IndexedDB bloqueado por otra pestaña.'));
  });
}

function readAllRecords(db: IDBDatabase): Promise<Array<{key: string; value: string}>> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const out: Array<{key: string; value: string}> = [];
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) {
        resolve(out);
        return;
      }
      if (typeof cursor.key === 'string' && typeof cursor.value === 'string') {
        out.push({key: cursor.key, value: cursor.value});
      }
      cursor.continue();
    };
    req.onerror = () => reject(req.error ?? new Error('No se pudieron leer los datos de IndexedDB.'));
  });
}

function putRecordsBatch(db: IDBDatabase, records: Array<{key: string; value: string}>): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const rec of records) {
      store.put(rec.value, rec.key);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Error escribiendo migración en IndexedDB.'));
    tx.onabort = () => reject(tx.error ?? new Error('Migración cancelada en IndexedDB.'));
  });
}

function persistAsyncPut(key: string, value: string): void {
  if (!dbInstance) return;
  try {
    const tx = dbInstance.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(value, key);
  } catch {
    // Fallback silencioso: la caché en memoria sigue intacta
  }
}

function persistAsyncDelete(key: string): void {
  if (!dbInstance) return;
  try {
    const tx = dbInstance.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(key);
  } catch {
    // Sin bloqueo
  }
}

async function runInit(): Promise<{migratedCount: number; engine: 'indexedDB' | 'localStorage'}> {
  if (!canUseIndexedDb()) {
    ready = true;
    engine = 'localStorage';
    return {migratedCount: 0, engine};
  }

  try {
    const db = await openDatabase();
    dbInstance = db;
    const existing = await readAllRecords(db);
    for (const {key, value} of existing) {
      cache.set(key, value);
    }

    let migratedCount = 0;
    if (cache.get(MIGRATION_MARKER_KEY) !== '1') {
      const toMigrate: Array<{key: string; value: string}> = [];
      const keysToClearFromLs: string[] = [];

      try {
        for (let i = 0; i < window.localStorage.length; i += 1) {
          const k = window.localStorage.key(i);
          if (!k || !isAppStorageKey(k)) continue;
          const v = window.localStorage.getItem(k);
          if (v === null) continue;
          if (!cache.has(k)) {
            toMigrate.push({key: k, value: v});
          }
          if (!ANTI_FLASH_MIRROR_KEYS.has(k)) {
            keysToClearFromLs.push(k);
          }
        }
      } catch {
        // Si localStorage está bloqueado, solo marcamos IndexedDB listo
      }

      toMigrate.push({key: MIGRATION_MARKER_KEY, value: '1'});
      await putRecordsBatch(db, toMigrate);

      for (const rec of toMigrate) {
        cache.set(rec.key, rec.value);
        if (rec.key !== MIGRATION_MARKER_KEY) {
          migratedCount += 1;
        }
      }

      // Liberar la cuota de 5 MB de localStorage solo después de confirmar en IndexedDB
      for (const k of keysToClearFromLs) {
        try {
          window.localStorage.removeItem(k);
        } catch {
          // Ignorar errores de limpieza
        }
      }
    }

    engine = 'indexedDB';
    ready = true;
    return {migratedCount, engine};
  } catch {
    dbInstance = null;
    engine = 'localStorage';
    ready = true;
    return {migratedCount: 0, engine};
  }
}

export function initLocalDb(): Promise<{migratedCount: number; engine: 'indexedDB' | 'localStorage'}> {
  if (initPromise) return initPromise;
  // Tope de seguridad de 900 ms para que el arranque nunca se quede bloqueado
  initPromise = Promise.race([
    runInit(),
    new Promise<{migratedCount: number; engine: 'indexedDB' | 'localStorage'}>((resolve) => {
      if (typeof setTimeout === 'function') {
        setTimeout(() => {
          if (!ready) {
            ready = true;
          }
          resolve({migratedCount: 0, engine});
        }, 900);
      }
    }),
  ]);
  return initPromise;
}

export function getStorageEngine(): 'indexedDB' | 'localStorage' {
  return engine;
}

export function getLocalItem(key: string): string | null {
  if (cache.has(key)) {
    return cache.get(key) ?? null;
  }
  if (engine === 'indexedDB' && ready) {
    return null;
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Sin acceso
  }
  return null;
}

export function setLocalItem(key: string, value: string): boolean {
  cache.set(key, value);

  if (ANTI_FLASH_MIRROR_KEYS.has(key)) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Ignorar espejo opcional
    }
  }

  if (engine === 'indexedDB' && dbInstance) {
    persistAsyncPut(key, value);
    return true;
  }

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function removeLocalItem(key: string): void {
  cache.delete(key);
  if (engine === 'indexedDB' && dbInstance) {
    persistAsyncDelete(key);
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Sin bloqueo
  }
}

export function getCachedStorageUsage(): {
  usedBytes: number;
  keyCount: number;
  engine: 'indexedDB' | 'localStorage';
} {
  let total = 0;
  let keyCount = 0;

  if (engine === 'indexedDB' && ready) {
    for (const [k, v] of cache.entries()) {
      if (k === MIGRATION_MARKER_KEY) continue;
      total += (k.length + v.length) * 2;
      keyCount += 1;
    }
    return {usedBytes: total, keyCount, engine};
  }

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (!k) continue;
        const v = window.localStorage.getItem(k) ?? '';
        total += (k.length + v.length) * 2;
        keyCount += 1;
      }
    }
  } catch {
    // Sin acceso
  }
  return {usedBytes: total, keyCount, engine};
}

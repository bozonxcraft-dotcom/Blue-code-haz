import React, {useCallback, useEffect, useState} from 'react';
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type {User} from 'firebase/auth';
import {
  loadUserKnowledgeNotes,
  saveUserKnowledgeNotes,
} from '../lib/agentKnowledge';
import {downloadTextFile} from '../lib/storage';
import type {CloudElement, CloudElementType} from '../lib/firebaseClient';

type FirebaseMod = typeof import('../lib/firebaseClient');

function loadFirebase(): Promise<FirebaseMod> {
  return import('../lib/firebaseClient');
}

function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('unauthorized-domain')) {
    return 'Este dominio aún no está autorizado en Firebase Console (Authentication → Settings → Authorized domains).';
  }
  if (msg.includes('operation-not-allowed')) {
    return 'El acceso con Google está desactivado en Firebase Console (Authentication → Sign-in method).';
  }
  if (msg.includes('popup-blocked')) {
    return 'El navegador bloqueó la ventana de inicio de sesión. Permite ventanas emergentes para este sitio e intenta de nuevo.';
  }
  if (msg.includes('Quota exceeded')) {
    return 'Se alcanzó la cuota diaria gratuita de Firestore. Se reinicia a medianoche (hora del Pacífico).';
  }
  if (msg.includes('offline') || msg.includes('network') || msg.includes('Failed to fetch')) {
    return 'Sin conexión. Blue Codet sigue funcionando localmente y podrás sincronizar al volver internet.';
  }
  if (msg.includes('popup-closed')) {
    return 'Se cerró la ventana de inicio de sesión antes de completar.';
  }
  if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
    return 'Permiso denegado. Verifica haber iniciado sesión con una cuenta de Google verificada.';
  }
  return 'No se pudo completar la operación en la nube. Intenta de nuevo cuando tengas conexión.';
}

export const CloudSyncPanel: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [offlineMsg, setOfflineMsg] = useState(
    () => typeof navigator !== 'undefined' && !navigator.onLine,
  );
  const [items, setItems] = useState<CloudElement[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{type: 'ok' | 'error'; text: string} | null>(null);
  const [tipo, setTipo] = useState<CloudElementType>('nota');
  const [titulo, setTitulo] = useState('');
  const [contenido, setContenido] = useState('');

  const flash = (type: 'ok' | 'error', text: string) => {
    setNotice({type, text});
    window.setTimeout(() => setNotice(null), 4500);
  };

  useEffect(() => {
    let active = true;
    let unsub: (() => void) | undefined;
    const onNet = () => setOfflineMsg(!navigator.onLine);
    window.addEventListener('online', onNet);
    window.addEventListener('offline', onNet);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAuthReady(true);
    } else {
      void loadFirebase()
        .then((fb) => {
          if (!active) return;
          unsub = fb.subscribeAuthState((nextUser) => {
            setUser(nextUser);
            setAuthReady(true);
          });
        })
        .catch(() => {
          if (!active) return;
          setOfflineMsg(true);
          setAuthReady(true);
        });
    }
    return () => {
      active = false;
      unsub?.();
      window.removeEventListener('online', onNet);
      window.removeEventListener('offline', onNet);
    };
  }, []);

  const refresh = useCallback(async (uid: string) => {
    setBusy(true);
    try {
      const fb = await loadFirebase();
      const list = await fb.listUserElements(uid);
      setItems(list);
    } catch (err) {
      flash('error', friendlyError(err));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && user) {
      void refresh(user.uid);
    } else {
      setItems([]);
    }
  }, [authReady, user, refresh]);

  const handleSignIn = async () => {
    setBusy(true);
    try {
      const fb = await loadFirebase();
      await fb.signInWithGoogle();
      setOfflineMsg(false);
      flash('ok', 'Sesión iniciada con Google.');
    } catch (err) {
      flash('error', friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      const fb = await loadFirebase();
      await fb.signOutFirebase();
      flash('ok', 'Sesión cerrada. Tus datos locales siguen intactos.');
    } catch (err) {
      flash('error', friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !titulo.trim() || !contenido.trim()) {
      flash('error', 'Escribe un título y contenido.');
      return;
    }
    setBusy(true);
    try {
      const fb = await loadFirebase();
      await fb.createUserElement(user.uid, {
        tipo,
        titulo,
        contenido,
        categoria: tipo === 'ficha_agente' ? 'usuario' : tipo,
      });
      setTitulo('');
      setContenido('');
      await refresh(user.uid);
      flash('ok', 'Elemento guardado en tu espacio privado.');
    } catch (err) {
      flash('error', friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    setBusy(true);
    try {
      const fb = await loadFirebase();
      await fb.deleteUserElement(user.uid, id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      flash('ok', 'Elemento eliminado de la nube.');
    } catch (err) {
      flash('error', friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePushNotes = async () => {
    if (!user) return;
    const localNotes = loadUserKnowledgeNotes();
    if (!localNotes.length) {
      flash('error', 'No tienes apuntes locales del agente para subir.');
      return;
    }
    setBusy(true);
    try {
      const fb = await loadFirebase();
      const nonAgentIds = new Set(items.filter((i) => i.tipo !== 'ficha_agente').map((i) => i.id));
      const safeNotes = localNotes.filter((n) => !nonAgentIds.has(n.id));
      if (!safeNotes.length) {
        flash('error', 'No hay fichas nuevas para subir sin sobrescribir otros elementos.');
        return;
      }
      const existingIds = new Set(items.filter((i) => i.tipo === 'ficha_agente').map((i) => i.id));
      const count = await fb.syncAgentNotesToCloud(user.uid, safeNotes, existingIds);
      await refresh(user.uid);
      flash('ok', `${count} ficha(s) del agente sincronizadas a la nube.`);
    } catch (err) {
      flash('error', friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePullNotes = async () => {
    try {
      const fb = await loadFirebase();
      const cloudNotes = fb.cloudElementsToAgentNotes(items);
      if (!cloudNotes.length) {
        flash('error', 'No hay fichas del agente guardadas en tu nube.');
        return;
      }
      const local = loadUserKnowledgeNotes();
      const byId = new Map(local.map((n) => [n.id, n]));
      for (const cn of cloudNotes) byId.set(cn.id, cn);
      saveUserKnowledgeNotes([...byId.values()]);
      flash('ok', `${cloudNotes.length} ficha(s) traídas al almacenamiento local offline.`);
    } catch (err) {
      flash('error', friendlyError(err));
    }
  };

  const handleExportCloudBackup = () => {
    if (!items.length) {
      flash('error', 'No hay elementos en la nube para exportar.');
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    const exportPayload = items.map((el) => ({
      id: el.id,
      tipo: el.tipo,
      titulo: el.titulo,
      contenido: el.contenido,
      categoria: el.categoria,
      createdAt: new Date(el.createdAtMs).toISOString(),
      updatedAt: new Date(el.updatedAtMs).toISOString(),
    }));
    downloadTextFile(
      `blue-codet-nube-${stamp}.json`,
      JSON.stringify(exportPayload, null, 2),
      'application/json',
    );
    flash('ok', `Exportados ${exportPayload.length} elemento(s) de tu nube en JSON.`);
  };

  return (
    <section
      aria-label="Sincronización opcional en la nube (Firebase)"
      className="calm-surface space-y-5 rounded-3xl p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
            style={{backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)'}}
          >
            <Cloud className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight" style={{color: 'var(--text-primary)'}}>
              Nube privada (Firebase opcional)
            </h2>
            <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
              Todas las herramientas funcionan sin internet. Inicia sesión con Google solo cuando quieras respaldar tus fichas del agente o notas en <code className="font-code">usuarios/{'{uid}'}/elementos</code>.
            </p>
          </div>
        </div>

        {authReady && !user && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSignIn()}
            className="flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-bold text-white disabled:opacity-60"
            style={{backgroundColor: 'var(--accent)'}}
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Entrar con Google
          </button>
        )}

        {user && (
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-xl border px-3 py-2 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {user.displayName || user.email || 'Cuenta verificada'}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSignOut()}
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Salir
            </button>
          </div>
        )}
      </div>

      {offlineMsg && !user && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl px-3.5 py-2 text-xs font-semibold"
          style={{backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)'}}
        >
          Sin conexión: las herramientas locales siguen funcionando. Cuando vuelva internet podrás entrar con Google y sincronizar.
        </p>
      )}

      {notice && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl px-3.5 py-2 text-xs font-semibold"
          style={{
            backgroundColor: notice.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
            color: notice.type === 'ok' ? 'var(--success-text)' : 'var(--danger-text)',
          }}
        >
          {notice.text}
        </p>
      )}

      {user && !user.emailVerified && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl px-3.5 py-2 text-xs font-semibold"
          style={{backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)'}}
        >
          Tu correo de Google aún no figura como verificado. Las reglas de Firestore bloquean lectura y escritura hasta verificarlo.
        </p>
      )}

      {user && (
        <>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handlePushNotes()}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent)',
                color: 'var(--accent-text)',
              }}
            >
              <CloudUpload className="h-4 w-4" aria-hidden="true" />
              Subir fichas del agente
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handlePullNotes()}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <CloudDownload className="h-4 w-4" aria-hidden="true" />
              Traer fichas offline
            </button>
            <button
              type="button"
              disabled={busy || items.length === 0}
              onClick={handleExportCloudBackup}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold disabled:opacity-50"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Exportar nube (JSON)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void refresh(user.uid)}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
              Actualizar
            </button>
          </div>

          <form
            onSubmit={(e) => void handleCreate(e)}
            className="grid gap-3 rounded-2xl border p-4 sm:grid-cols-4"
            style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
          >
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as CloudElementType)}
              aria-label="Tipo de elemento"
              className="min-h-[40px] rounded-xl border px-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="nota">Nota</option>
              <option value="ficha_agente">Ficha agente</option>
              <option value="elemento">Elemento</option>
            </select>
            <input
              type="text"
              maxLength={120}
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Título (máx. 120)"
              aria-label="Título del elemento"
              className="min-h-[40px] rounded-xl border px-3 text-xs sm:col-span-3"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
            <textarea
              rows={2}
              maxLength={4000}
              value={contenido}
              onChange={(e) => setContenido(e.target.value)}
              placeholder="Contenido privado (máx. 4000 caracteres)"
              aria-label="Contenido del elemento"
              className="rounded-xl border px-3 py-2 text-xs sm:col-span-4"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
            <button
              type="submit"
              disabled={busy}
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white sm:col-span-1 disabled:opacity-60"
              style={{backgroundColor: 'var(--accent)'}}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Guardar
            </button>
          </form>

          <div className="space-y-2">
            {items.length === 0 ? (
              <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                Aún no hay elementos en tu espacio privado.
              </p>
            ) : (
              items.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border p-3.5"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                        {item.titulo}
                      </h3>
                      <span
                        className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                        style={{backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)'}}
                      >
                        {item.tipo === 'ficha_agente' ? 'Ficha agente' : item.tipo}
                      </span>
                    </div>
                    <p className="mt-1 text-xs whitespace-pre-wrap" style={{color: 'var(--text-secondary)'}}>
                      {item.contenido}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDelete(item.id)}
                    aria-label={`Eliminar ${item.titulo}`}
                    className="flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--danger-text)',
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Borrar
                  </button>
                </article>
              ))
            )}
          </div>
        </>
      )}
    </section>
  );
};

import React, {useEffect, useRef, useState} from 'react';
import {
  Bell,
  Bot,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  FolderOpen,
  Home,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Palette,
  PanelLeft,
  PanelRight,
  PawPrint,
  Play,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Terminal,
  Upload,
  User,
  Wifi,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import {LEVEL_META, type AdaptiveLevel} from '../lib/adaptive';
import {
  getAppMeta,
  OS_APP_REGISTRY,
  type OsDensity,
  type OsIconPosition,
  type OsNotification,
  type OsWindow,
  type OsWindowStateMode,
} from '../lib/osKernel';
import type {ThemeMode} from '../lib/storage';
import type {AppView} from './AppHeader';
import {BlueCodetOSLogo} from './BlueCodetOSLogo';
import {ToolCosmicIcon} from './ToolCosmicIcon';

const BDR = {borderColor: 'var(--bc-glass-border)'};
const TXT1 = {color: 'var(--text-primary)'};
const TXT2 = {color: 'var(--text-secondary)'};
const ACC = {color: 'var(--accent-text)'};

function useLiveClock() {
  const fmt = (d: Date) => {
    const h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    return {
      time: `${String(h).padStart(2, '0')}:${m}`,
      ampm: `${h % 12 || 12}:${m} ${h >= 12 ? 'PM' : 'AM'}`,
      full: d.toLocaleDateString('es', {weekday: 'short', day: 'numeric', month: 'short'}),
    };
  };
  const [c, setC] = useState(() => fmt(new Date()));
  useEffect(() => {
    const id = window.setInterval(() => setC(fmt(new Date())), 15_000);
    return () => window.clearInterval(id);
  }, []);
  return c;
}

const AppTinyIcon: React.FC<{appId: AppView; size?: 'xs' | 'sm' | 'lg'}> = ({appId, size = 'sm'}) => {
  const m = getAppMeta(appId);
  const dim = size === 'xs' ? 'h-4 w-4' : size === 'sm' ? 'h-5 w-5' : 'h-12 w-12';
  if (m.iconId && m.cosmicPos) {
    return <ToolCosmicIcon id={m.iconId} cosmicPos={m.cosmicPos} sizeClass={dim} imgClassName={size === 'lg' ? 'rounded-[12px]' : 'rounded-[5px]'} />;
  }
  return (
    <span className={`flex shrink-0 items-center justify-center border ${dim} ${size === 'lg' ? 'rounded-[12px]' : 'rounded-[6px]'}`} style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)', ...ACC}}>
      <Settings className={size === 'lg' ? 'h-6 w-6' : 'h-3.5 w-3.5'} aria-hidden="true" />
    </span>
  );
};

const HexFrame: React.FC<{fill: string; stroke: string; sw?: number; glow?: boolean}> = ({fill, stroke, sw = 1.6, glow}) => (
  <svg viewBox="0 0 100 88" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" style={glow ? {filter: 'drop-shadow(0 0 10px rgba(56,189,248,.65))'} : undefined}>
    <polygon points="25,2 75,2 98,44 75,86 25,86 2,44" fill={fill} stroke={stroke} strokeWidth={sw} />
  </svg>
);

export interface OsTopBarProps {
  windows: OsWindow[];
  onFocusWindow: (id: string) => void;
  onCloseWindow: (id: string) => void;
  onGoHome: () => void;
  onBack?: () => void;
  onForward?: () => void;
  canBack?: boolean;
  canForward?: boolean;
  isOnline: boolean;
  notifications: OsNotification[];
  onMarkNotificationsRead: () => void;
  onClearNotifications: () => void;
  onOpenPalette: () => void;
  onOpenSettings: () => void;
  onToggleMobileMenu?: () => void;
}

export const OsTopBar: React.FC<OsTopBarProps> = ({
  windows,
  onFocusWindow,
  onCloseWindow,
  onGoHome,
  onBack,
  onForward,
  canBack,
  canForward,
  isOnline,
  notifications,
  onMarkNotificationsRead,
  onClearNotifications,
  onOpenPalette,
  onOpenSettings,
  onToggleMobileMenu,
}) => {
  const clock = useLiveClock();
  const [notifOpen, setNotifOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement | null>(null);
  const unread = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!notifOpen) return;
    const h = (e: MouseEvent) => { if (bellRef.current && !bellRef.current.contains(e.target as Node)) setNotifOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [notifOpen]);

  return (
    <header className="bcos-topbar relative z-40 flex h-12 shrink-0 items-stretch justify-between gap-2 border-b px-2.5">
      <div className="flex min-w-0 items-stretch gap-2">
        {onToggleMobileMenu && (
          <div className="flex items-center md:hidden">
            <button type="button" onClick={onToggleMobileMenu} aria-label="Abrir menú lateral" className="bcos-mini-btn">
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M3 5h14M3 10h14M3 15h14" />
              </svg>
            </button>
          </div>
        )}
        <div className="hidden items-center gap-1 sm:flex">
          <button type="button" onClick={onBack} disabled={!canBack} aria-label="Atrás" className="bcos-mini-btn disabled:opacity-35"><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
          <button type="button" onClick={onForward} disabled={!canForward} aria-label="Adelante" className="bcos-mini-btn disabled:opacity-35"><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
        </div>
        <button type="button" onClick={onGoHome} aria-label="Blue Codet OS, escritorio" className="flex shrink-0 items-center gap-1 px-1.5 whitespace-nowrap hover:opacity-90">
          <span className="text-[15px] font-bold" style={{color: '#7DD3FC'}}>Blue Codet</span>
          <span className="font-code text-xs font-bold" style={{color: '#38BDF8'}}>OS</span>
        </button>
        {windows.length > 0 && (
          <div role="tablist" aria-label="Ventanas abiertas" className="ml-1 hidden min-w-0 items-stretch gap-0.5 overflow-x-auto md:flex">
            {windows.map((w) => {
              const on = w.focused && w.state !== 'minimized';
              const sub = getAppMeta(w.appId).subtitle;
              return (
                <div key={w.id} className={`bcos-tab ${on ? 'bcos-tab--active' : ''}`}>
                  <button type="button" role="tab" aria-selected={on} onClick={() => onFocusWindow(w.id)} className="flex min-w-0 items-center gap-2 px-2.5 text-left">
                    <AppTinyIcon appId={w.appId} size="xs" />
                    <span className="flex min-w-0 flex-col leading-tight">
                      <span className="max-w-[128px] truncate text-xs font-bold">{w.title}</span>
                      {sub && <span className="max-w-[128px] truncate text-[10px] opacity-70">{sub}</span>}
                    </span>
                  </button>
                  <button type="button" onClick={() => onCloseWindow(w.id)} aria-label={`Cerrar ${w.title}`} className="mr-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded hover:bg-white/10">
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button type="button" onClick={onOpenPalette} aria-label="Paleta (Ctrl+K)" title="Buscar (Ctrl+K)" className="bcos-mini-btn w-auto gap-1 px-2 text-xs font-semibold">
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-code hidden xl:inline">Ctrl+K</span>
        </button>
        <time className="font-code hidden px-1.5 text-xs font-bold sm:inline" style={TXT1}>{clock.ampm}</time>
        <svg viewBox="0 0 22 12" width="18" height="10" aria-hidden="true" className="hidden opacity-80 sm:block" style={TXT2}>
          <rect x="1" y="1" width="17" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <rect x="3" y="3" width="10" height="6" rx="1" fill="currentColor" />
          <rect x="19" y="4" width="2" height="4" rx=".5" fill="currentColor" />
        </svg>
        <span aria-label={isOnline ? 'En línea' : 'Sin conexión'} className="hidden items-center px-1 sm:inline-flex" style={{color: isOnline ? 'var(--accent-text)' : 'var(--warning-text)'}}>
          {isOnline ? <Wifi className="h-4 w-4" aria-hidden="true" /> : <WifiOff className="h-4 w-4" aria-hidden="true" />}
        </span>
        <div ref={bellRef} className="relative">
          <button type="button" onClick={() => { setNotifOpen((v) => !v); if (!notifOpen && unread) onMarkNotificationsRead(); }} aria-label="Notificaciones" aria-expanded={notifOpen} className="bcos-mini-btn relative">
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            {unread > 0 && <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#38BDF8]" />}
          </button>
          {notifOpen && (
            <div role="dialog" aria-label="Notificaciones" className="bcos-popover absolute top-10 right-0 z-50 w-72 rounded-xl border p-3 shadow-2xl">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold uppercase" style={TXT2}>Notificaciones</span>
                {notifications.length > 0 && <button type="button" onClick={onClearNotifications} className="text-xs font-semibold hover:underline" style={ACC}>Limpiar</button>}
              </div>
              {notifications.length === 0 ? (
                <p className="py-4 text-center text-xs" style={TXT2}>Sin avisos nuevos.</p>
              ) : (
                <ul className="max-h-60 space-y-2 overflow-y-auto">
                  {notifications.map((n) => (
                    <li key={n.id} className="rounded-lg border p-2 text-xs" style={{backgroundColor: 'var(--bg-subtle)', ...BDR}}>
                      <div className="flex justify-between gap-2"><span className="font-bold" style={TXT1}>{n.title}</span><span className="font-code text-[10px]" style={TXT2}>{n.time}</span></div>
                      <p className="mt-0.5 leading-snug" style={TXT2}>{n.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <button type="button" onClick={onOpenSettings} aria-label="Ajustes del sistema" className="bcos-mini-btn"><Settings className="h-3.5 w-3.5" aria-hidden="true" /></button>
      </div>
    </header>
  );
};

export interface OsSidebarProps {
  activeApp: AppView | 'home';
  theme: ThemeMode;
  onToggleTheme: () => void;
  density: OsDensity;
  onToggleDensity: () => void;
  wolfOverlayEnabled: boolean;
  onToggleWolfOverlay: () => void;
  agentAwake: boolean;
  level: AdaptiveLevel;
  onLaunchApp: (appId: AppView) => void;
  onGoHome: () => void;
  onOpenSettingsTab: (tab: 'mascota' | 'diseno') => void;
  onOpenPalette: () => void;
  onOpenBot: () => void;
  onExportBackup: () => void;
  onReplayBoot: () => void;
  onExitOsMode: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

type SecId = 'mascota' | 'ajustes' | 'agente' | 'mods' | 'usuario' | null;
type Ic = React.FC<{className?: string; 'aria-hidden'?: boolean}>;

export const OsSidebar: React.FC<OsSidebarProps> = (p) => {
  const [exp, setExp] = useState<SecId>(null);
  const activeMeta = p.activeApp === 'home' ? null : getAppMeta(p.activeApp);
  const sub = (label: string, I: Ic, fn: () => void) => (
    <button key={label} type="button" onClick={fn} className="bcos-side-subbtn"><I className="h-3.5 w-3.5 shrink-0" aria-hidden /><span>{label}</span></button>
  );
  const sections: Array<{id: Exclude<SecId, null>; label: string; I: Ic; body: React.ReactNode}> = [
    {id: 'mascota', label: 'Opciones de Mascota', I: PawPrint, body: [sub('Hablar con Robetbot', Sparkles, p.onOpenBot), sub(`Lobo guía: ${p.wolfOverlayEnabled ? 'Sí' : 'No'}`, PawPrint, p.onToggleWolfOverlay), sub('Configurar mascota', SlidersHorizontal, () => p.onOpenSettingsTab('mascota'))]},
    {id: 'ajustes', label: 'Ajustes del Sistema', I: Settings, body: [sub(`Tema: ${p.theme === 'dark' ? 'Oscuro' : 'Claro'}`, p.theme === 'dark' ? Sun : Moon, p.onToggleTheme), sub(`Densidad: ${p.density === 'compact' ? 'Compacta' : 'Cómoda'}`, LayoutGrid, p.onToggleDensity), sub('Fondo y diseño', Palette, () => p.onOpenSettingsTab('diseno')), sub('Ver carga animada', Play, p.onReplayBoot), sub('Vista consola clásica', Columns2, p.onExitOsMode)]},
    {id: 'agente', label: 'Agente IA', I: Bot, body: <><p className="px-2 py-1 text-[11px] leading-snug" style={TXT2}>{activeMeta ? `${activeMeta.shortTitle}: ${activeMeta.botTip}` : `Agente ${p.agentAwake ? 'activo.' : 'en reposo (offline).'}`}</p>{sub('Abrir asistente', Bot, p.onOpenBot)}{sub('Panel del agente', Settings, () => p.onLaunchApp('settings'))}</>},
    {id: 'mods', label: 'Modificaciones de la App', I: Wrench, body: (['formatter', 'converter', 'qr', 'toolbox'] as AppView[]).map((id) => <button key={id} type="button" onClick={() => p.onLaunchApp(id)} className="bcos-side-subbtn"><AppTinyIcon appId={id} size="xs" /><span>{getAppMeta(id).shortTitle}</span></button>)},
    {id: 'usuario', label: 'Usuario', I: User, body: <><p className="px-2 py-1 text-[11px]" style={TXT2}>Nivel: <strong style={ACC}>{LEVEL_META[p.level].label}</strong></p>{sub('Progreso en Aprende', Sparkles, () => p.onLaunchApp('learn'))}{sub('Exportar respaldo', Download, p.onExportBackup)}</>},
  ];

  return (
    <>
    {p.mobileOpen && <div aria-hidden="true" onClick={p.onCloseMobile} className="bcos-scrim" />}
    <aside aria-label="Barra lateral de Blue Codet OS" className={`bcos-sidebar shrink-0 flex-col border-r md:relative md:z-30 md:flex md:w-48 lg:w-56 ${p.mobileOpen ? 'bcos-sidebar--open' : 'hidden'}`}>
      <nav aria-label="Menú del sistema" className="flex flex-1 flex-col gap-1 overflow-y-auto p-2.5">
        <button type="button" onClick={p.onGoHome} aria-current={p.activeApp === 'home' ? 'page' : undefined} className={`bcos-side-btn ${p.activeApp === 'home' || !exp ? 'bcos-side-btn--active' : ''}`}>
          <Home className="h-4 w-4 shrink-0" aria-hidden="true" /><span>Inicio</span>
        </button>
        {sections.map(({id, label, I, body}) => {
          const open = exp === id;
          return (
            <React.Fragment key={id}>
              <button type="button" onClick={() => setExp(open ? null : id)} aria-expanded={open} className={`bcos-side-btn ${open ? 'bcos-side-btn--open' : ''}`}>
                <I className="h-4 w-4 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1 text-left leading-tight">{label}</span>
                <ChevronDown className={`h-3.5 w-3.5 shrink-0 opacity-60 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {open && <div className="bcos-side-drawer">{body}</div>}
            </React.Fragment>
          );
        })}
        <button type="button" onClick={p.onOpenPalette} className="bcos-side-btn"><Terminal className="h-4 w-4 shrink-0" aria-hidden="true" /><span>Consola</span></button>
      </nav>
      <div className="border-t p-2.5" style={BDR}>
        <button type="button" onClick={p.onOpenBot} className="bcos-agent-card flex w-full flex-col items-center gap-1.5 rounded-2xl border p-3 text-center hover:border-[#38BDF8]">
          <BlueCodetOSLogo size={54} />
          <span className="text-xs font-bold" style={TXT1}>Agente IA</span>
          <span className="text-[10px] font-semibold" style={{color: p.agentAwake ? '#34D399' : 'var(--accent-text)'}}>{p.agentAwake ? 'Activo' : 'Listo sin conexión'}</span>
        </button>
      </div>
    </aside>
    </>
  );
};

export interface OsDockProps {
  windows: OsWindow[];
  onLaunchApp: (appId: AppView) => void;
  onFocusOrToggleWindow: (id: string) => void;
  onCloseWindow: (id: string) => void;
  onUploadFile: (file?: File) => void;
  onDownloadBackup: () => void;
  onOpenPalette: () => void;
}

export const OsDock: React.FC<OsDockProps> = ({windows, onLaunchApp, onFocusOrToggleWindow, onCloseWindow, onUploadFile, onDownloadBackup, onOpenPalette}) => {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [all, setAll] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [pulseSlot, setPulseSlot] = useState<number | null>(null);
  const [fly, setFly] = useState<{l: string; a: AppView | null; x: number; y: number; dx: number; dy: number} | null>(null);
  const [sig, setSig] = useState<string | null>(null);
  const clock = useLiveClock();
  const ref = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const sRefs = useRef<Array<HTMLElement | null>>([]);
  const tm = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { tm.current.push(setTimeout(fn, ms) as unknown as number); };
  useEffect(() => () => tm.current.forEach(clearTimeout), []);

  const hide = () => { if (!open || closing) return; setClosing(true); later(() => { setOpen(false); setClosing(false); setPicked(null); }, 150); };
  useEffect(() => {
    if (!open) return;
    const d = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) hide(); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') hide(); };
    document.addEventListener('mousedown', d);
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', d); document.removeEventListener('keydown', k); };
  }, [open, closing]);

  const ping = (s: string) => { setSig(s); later(() => setSig((c) => (c === s ? null : c)), 1000); };
  const go = (k: string, a: AppView | null, l: string, fn: () => void, el: HTMLElement) => {
    if (picked) return;
    setPicked(k);
    const idx = a ? windows.findIndex((w) => w.appId === a) : -1;
    const ti = idx >= 0 && idx < 3 ? idx : Math.min(2, windows.length);
    const sr = el.getBoundingClientRect(), tr = sRefs.current[ti]?.getBoundingClientRect();
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!rm && tr) {
      const x = sr.left + sr.width / 2, y = sr.top + sr.height / 2;
      setFly({l, a, x, y, dx: tr.left + tr.width / 2 - x, dy: tr.top + tr.height / 2 - y});
      later(() => setFly(null), 360);
    }
    later(() => setClosing(true), 110);
    later(() => { setOpen(false); setClosing(false); setPicked(null); fn(); if (a) { setPulseSlot(ti); ping(l); later(() => setPulseSlot(null), 480); } }, rm ? 20 : 200);
  };

  const hex = (k: string, a: AppView | null, l: string, ic: React.ReactNode, fn: () => void, st: React.CSSProperties, i: number, m = false) => {
    const on = picked === k;
    return (
      <button type="button" onClick={(e) => go(k, a, l, fn, e.currentTarget)} style={{...st, animationDelay: `${i * 30}ms`}} className={`bcos-hex-tile bcos-xp absolute flex flex-col items-center justify-center gap-1 text-center ${on ? 'bcos-pk' : ''}`}>
        <HexFrame fill={on ? '#38BDF860' : m ? '#163E70F5' : '#0F2344F0'} stroke={on || m ? '#7DD3FC' : '#38BDF8D1'} sw={on || m ? 2.2 : 1.5} glow={on || m} />
        <span className="relative z-10">{on ? '✓' : ic}</span>
        <span className="relative z-10 px-1 text-[11px] leading-tight font-bold" style={{color: '#F1F5F9'}}>{l}</span>
      </button>
    );
  };

  return (
    <div ref={ref} className="relative z-40 shrink-0 px-2 pb-2 md:px-3 md:pb-2.5">
      <input ref={fileRef} type="file" className="hidden" accept=".json,.txt,.md,.html,.css,.js,.ts,.py,.csv" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) ping(f.name); onUploadFile(f); }} />
      {fly && <span aria-hidden="true" className="bcos-fly-pill" style={{left: fly.x, top: fly.y, '--dx': `${fly.dx}px`, '--dy': `${fly.dy}px`} as React.CSSProperties}>{fly.a && <AppTinyIcon appId={fly.a} size="xs" />}{fly.l}</span>}
      {sig && <div className="bcos-popover bcos-task-pop"><div className="bcos-sig-line"><span className="bcos-sig-node">&lt;/&gt;</span><span className="bcos-sig-rail"><i /></span><span className="bcos-sig-node">IA</span></div><p className="font-code truncate text-center text-[10px] font-bold" style={{color: '#7DD3FC'}}>{sig}</p></div>}
      {open && (
        <div role="dialog" aria-label="Panel de aplicaciones" className={`bcos-hex-popover bcos-hex-pos ${closing ? 'bcos-ho' : 'bcos-hi'}`}>
          {!all ? (
            <div className="flex flex-col items-center gap-2">
              <div className="relative" style={{width: 288, height: 194}}>
                {hex('f', 'formatter', 'JSON Formatter', <AppTinyIcon appId="formatter" size="sm" />, () => onLaunchApp('formatter'), {left: 8, top: 2}, 0)}
                {hex('d', 'files', 'Mis Archivos', <AppTinyIcon appId="files" size="sm" />, () => onLaunchApp('files'), {right: 8, top: 2}, 1)}
                {hex('l', 'learn', 'Aprende', <AppTinyIcon appId="learn" size="sm" />, () => onLaunchApp('learn'), {left: '50%', top: 53, marginLeft: -49}, 2, true)}
                {hex('t', null, 'Terminal', <Terminal className="h-5 w-5" style={{color: '#7DD3FC'}} aria-hidden="true" />, onOpenPalette, {left: 8, bottom: 2}, 3)}
                {hex('c', 'settings', 'Configuración', <Settings className="h-5 w-5" style={{color: '#7DD3FC'}} aria-hidden="true" />, () => onLaunchApp('settings'), {right: 8, bottom: 2}, 4)}
              </div>
              <div className="flex w-full justify-between border-t pt-2 text-xs font-semibold" style={BDR}>
                <button type="button" onClick={() => setAll(true)} style={ACC}>Ver todas ({OS_APP_REGISTRY.length})</button>
                <button type="button" onClick={() => { hide(); onOpenPalette(); }} className="font-code" style={TXT2}>Ctrl+K</button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5" style={{width: 340, maxWidth: 'calc(100vw - 48px)'}}>
              <div className="flex justify-between text-xs"><span className="font-bold uppercase" style={TXT2}>Todas las apps</span><button type="button" onClick={() => setAll(false)} className="font-semibold" style={ACC}>Panel hexagonal</button></div>
              <div className="grid grid-cols-2 gap-1.5">
                {OS_APP_REGISTRY.map((a, i) => <button key={a.appId} type="button" onClick={(e) => go(a.appId, a.appId, a.shortTitle, () => onLaunchApp(a.appId), e.currentTarget)} style={{...BDR, animationDelay: `${i * 22}ms`}} className={`bcos-side-subbtn bcos-xp min-h-[40px] border ${picked === a.appId ? 'bcos-pk' : ''}`}><AppTinyIcon appId={a.appId} size="sm" /><span className="truncate">{a.shortTitle}</span></button>)}
              </div>
            </div>
          )}
        </div>
      )}
      <nav aria-label="Dock de Blue Codet OS" className="bcos-dock mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 rounded-2xl border px-3 shadow-2xl">
        <div className="flex shrink-0 items-center gap-1.5">
          <button type="button" onClick={() => fileRef.current?.click()} className="bcos-dock-chip" aria-label="Subir archivo"><span className="bcos-dock-ico"><Upload className="h-3.5 w-3.5" aria-hidden="true" /></span><span className="hidden lg:inline">Subir Archivo</span></button>
          <button type="button" onClick={() => { ping('Respaldo JSON'); onDownloadBackup(); }} className="bcos-dock-chip" aria-label="Descargar archivo"><span className="bcos-dock-ico"><Download className="h-3.5 w-3.5" aria-hidden="true" /></span><span className="hidden lg:inline">Descargar Archivo</span></button>
        </div>
        <button type="button" onClick={() => { setAll(false); if (open) hide(); else { setClosing(false); setOpen(true); } }} aria-expanded={open} aria-label="Ver Aplicaciones" className={`bcos-dock-launcher ${open && !closing ? 'bcos-dock-launcher--open' : ''}`}>
          <span className="bcos-hex-btn relative"><HexFrame fill="#38BDF8" stroke="#E0F2FE" sw={2} glow /><svg viewBox="0 0 24 24" className="relative z-10 h-5 w-5" fill="currentColor" aria-hidden="true">{[5,12,19].map((y)=>[5,12,19].map((x)=><circle key={`${x}${y}`} cx={x} cy={y} r="2.2"/>))}</svg></span>
          <span className="text-[10px] font-bold whitespace-nowrap">Ver Aplicaciones</span>
        </button>
        <div className="flex min-w-0 items-center gap-1 md:gap-1.5">
          {[0, 1, 2].map((i) => {
            const w = windows[i], p = pulseSlot === i ? 'bcos-sp' : '';
            return w ? (
              <div key={w.id} ref={(el) => { sRefs.current[i] = el; }} className={`bcos-slot ${w.focused && w.state !== 'minimized' ? 'bcos-slot--active' : ''} ${p}`}>
                <button type="button" onClick={() => onFocusOrToggleWindow(w.id)} aria-label={`Casilla ${i + 1}: ${getAppMeta(w.appId).shortTitle}`} className="flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1 text-left">
                  <AppTinyIcon appId={w.appId} size="xs" />
                  <span className="hidden min-w-0 flex-col leading-tight md:flex"><span className="text-[9px] opacity-70">Casilla {i + 1}:</span><span className="max-w-[84px] truncate text-[11px] font-bold">{getAppMeta(w.appId).shortTitle}</span></span>
                </button>
                <button type="button" onClick={() => onCloseWindow(w.id)} aria-label={`Cerrar ${w.title}`} className="mr-1 hidden rounded p-0.5 hover:bg-white/15 md:flex"><X className="h-3 w-3" aria-hidden="true" /></button>
              </div>
            ) : (
              <button key={`e-${i}`} ref={(el) => { sRefs.current[i] = el; }} type="button" onClick={() => { setAll(false); setClosing(false); setOpen(true); }} aria-label={`Casilla ${i + 1}`} className={`bcos-slot bcos-slot--empty hidden md:flex ${p}`}>
                <FolderOpen className="h-3.5 w-3.5 opacity-50" aria-hidden="true" /><span className="text-[10px] opacity-60">Casilla {i + 1}</span>
              </button>
            );
          })}
          <time title={`${clock.full} · ${clock.time}`} className="font-code ml-0.5 hidden shrink-0 rounded-lg border px-2 py-1.5 text-xs font-bold tabular-nums md:flex lg:text-sm" style={{backgroundColor: '#0B1730CC', ...BDR, ...TXT1}}>{clock.time}</time>
        </div>
      </nav>
    </div>
  );
};

export interface OsFloatingWindowProps {
  win: OsWindow;
  onFocus: () => void;
  onMove: (pos: {x: number; y: number}) => void;
  onResize: (size: {w: number; h: number}) => void;
  onSetMode: (mode: OsWindowStateMode) => void;
  onClose: () => void;
  children: React.ReactNode;
}

export const OsFloatingWindow: React.FC<OsFloatingWindowProps> = ({win, onFocus, onMove, onResize, onSetMode, onClose, children}) => {
  const winRef = useRef<HTMLElement | null>(null);
  const drag = useRef<{sx: number; sy: number; ox: number; oy: number} | null>(null);
  const rsz = useRef<{sx: number; sy: number; ow: number; oh: number} | null>(null);
  if (win.state === 'minimized') return null;

  const isMax = win.state === 'maximized';
  const isL = win.state === 'split-left';
  const isR = win.state === 'split-right';
  const isFloat = win.state === 'normal';

  const measure = () => {
    const el = winRef.current;
    const p = el?.parentElement;
    if (!el || !p) return {x: win.position.x, y: win.position.y, w: win.size.w, h: win.size.h};
    const pr = p.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return {x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height};
  };

  let fs: React.CSSProperties;
  if (isMax) fs = {top: 6, bottom: 10, left: 6, right: 6, zIndex: win.zIndex};
  else if (isL) fs = {top: 6, bottom: 10, left: 6, width: 'calc(50% - 9px)', zIndex: win.zIndex};
  else if (isR) fs = {top: 6, bottom: 10, right: 6, width: 'calc(50% - 9px)', zIndex: win.zIndex};
  else if (!win.customLayout && win.appId === 'files') fs = {left: '1.8%', top: 76, width: '47.4%', height: 'calc(100% - 92px)', zIndex: win.zIndex};
  else if (!win.customLayout && win.appId === 'formatter') fs = {right: '1.8%', top: 102, width: '47.4%', height: 'calc(100% - 118px)', zIndex: win.zIndex};
  else {
    const lx = `max(8px,min(${win.position.x}px,calc(100% - 340px)))`;
    fs = {left: lx, top: `max(6px,min(${win.position.y}px,calc(100% - 140px)))`, width: `min(${win.size.w}px,calc(100% - ${lx} - 10px))`, height: `min(${win.size.h}px,calc(100% - ${Math.min(win.position.y + 14, 140)}px))`, zIndex: win.zIndex};
  }

  return (
    <section ref={winRef} role="region" aria-label={`Ventana: ${win.title}`} onMouseDown={onFocus} style={fs} className={`bcos-window bcos-wi group absolute flex flex-col overflow-hidden rounded-xl border ${win.focused ? 'bcos-window--focused' : ''}`}>
      <div
        onDoubleClick={() => onSetMode(isMax ? 'normal' : 'maximized')}
        onPointerDown={(e) => {
          if (!isFloat || (e.target as HTMLElement).closest('button')) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const c = measure();
          drag.current = {sx: e.clientX, sy: e.clientY, ox: c.x, oy: c.y};
          onFocus();
        }}
        onPointerMove={(e) => { if (drag.current) onMove({x: drag.current.ox + (e.clientX - drag.current.sx), y: drag.current.oy + (e.clientY - drag.current.sy)}); }}
        onPointerUp={() => { drag.current = null; }}
        className={`bcos-win-titlebar flex h-9 shrink-0 items-center justify-between gap-2 border-b px-2.5 select-none ${isFloat ? 'cursor-grab active:cursor-grabbing' : ''}`}
      >
        <div className="flex min-w-0 items-center gap-2"><AppTinyIcon appId={win.appId} size="xs" /><span className="truncate text-xs font-bold" style={TXT1}>{win.title}</span></div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button type="button" onClick={() => onSetMode(isL ? 'normal' : 'split-left')} aria-label="Izquierda" className="bcos-win-ctrl bcos-win-snap"><PanelLeft className="h-3.5 w-3.5" aria-hidden="true" /></button>
          <button type="button" onClick={() => onSetMode(isR ? 'normal' : 'split-right')} aria-label="Derecha" className="bcos-win-ctrl bcos-win-snap"><PanelRight className="h-3.5 w-3.5" aria-hidden="true" /></button>
          <button type="button" onClick={() => onSetMode('minimized')} aria-label="Minimizar" className="bcos-win-ctrl"><Minus className="h-3.5 w-3.5" aria-hidden="true" /></button>
          <button type="button" onClick={() => onSetMode(isMax ? 'normal' : 'maximized')} aria-label={isMax ? 'Restaurar' : 'Maximizar'} className="bcos-win-ctrl">{isMax ? <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" /> : <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />}</button>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="bcos-win-ctrl"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
        </div>
      </div>
      <div className="bcos-win-body min-h-0 flex-1 overflow-auto" style={{backgroundColor: 'rgba(11,23,48,.92)'}}>{children}</div>
      {isFloat && (
        <div
          aria-hidden="true"
          onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); const c = measure(); rsz.current = {sx: e.clientX, sy: e.clientY, ow: c.w, oh: c.h}; }}
          onPointerMove={(e) => { if (rsz.current) onResize({w: rsz.current.ow + (e.clientX - rsz.current.sx), h: rsz.current.oh + (e.clientY - rsz.current.sy)}); }}
          onPointerUp={() => { rsz.current = null; }}
          className="absolute right-0 bottom-0 h-4 w-4 cursor-nwse-resize"
          style={{background: 'linear-gradient(135deg,transparent 50%,rgba(56,189,248,.55) 50%,rgba(56,189,248,.55) 70%,transparent 70%)'}}
        />
      )}
    </section>
  );
};

export interface OsDesktopCanvasProps {
  windows: OsWindow[];
  iconPositions: Record<string, OsIconPosition>;
  onMoveIcon: (appId: AppView, pos: OsIconPosition) => void;
  onLaunchApp: (appId: AppView) => void;
  onOpenBot: () => void;
  botGreetingOpen: boolean;
  onDismissGreeting: () => void;
}

const NODES: Array<[number, number]> = [[40,620],[140,540],[260,610],[360,490],[880,120],[1020,80],[1140,180],[980,260],[1120,340],[90,420],[1080,580]];

export const OsDesktopCanvas: React.FC<OsDesktopCanvasProps> = ({windows, iconPositions, onMoveIcon, onLaunchApp, onOpenBot, botGreetingOpen, onDismissGreeting}) => {
  const drag = useRef<{appId: AppView; sx: number; sy: number; ox: number; oy: number; moved: boolean} | null>(null);
  const hasVis = windows.some((w) => w.state !== 'minimized');

  return (
    <div aria-label="Escritorio de Blue Codet OS" className="bcos-circuit-bg relative h-full w-full overflow-x-hidden overflow-y-auto p-3 md:overflow-hidden">
      <svg aria-hidden="true" viewBox="0 0 1200 760" className="pointer-events-none absolute inset-0 h-full w-full opacity-40">
        <path d="M40 620L140 540 260 610 360 490M880 120L1020 80 1140 180 980 260ZM980 260L1120 340M140 540L90 420M260 610L210 720M1080 580L1160 480" stroke="#38BDF8" fill="none" />
        {NODES.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3.2" fill="#7DD3FC" />)}
      </svg>

      {botGreetingOpen && (
        <div className="relative z-20 mx-auto mt-1 flex w-fit max-w-lg items-center gap-2.5">
          <button type="button" onClick={onOpenBot} className="shrink-0" aria-label="Abrir Agente IA"><BlueCodetOSLogo size={46} /></button>
          <div className="bcos-speech-bubble flex items-center gap-2 rounded-2xl px-4 py-2">
            <button type="button" onClick={onOpenBot} className="text-left text-xs font-semibold sm:text-sm" style={{color: '#F1F5F9'}}>¡Hola! ¿Qué quieres programar hoy?</button>
            <button type="button" onClick={onDismissGreeting} aria-label="Cerrar saludo" className="rounded p-1 hover:bg-white/10" style={TXT2}><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
          </div>
        </div>
      )}

      {!hasVis && (
        <div className="relative mt-4 w-full" style={{minHeight: 420}}>
          {OS_APP_REGISTRY.map((a, i) => {
            const open = windows.some((w) => w.appId === a.appId);
            const pos = iconPositions[a.appId] ?? {x: 16 + Math.floor(i / 4) * 116, y: 12 + (i % 4) * 108};
            return (
              <button
                key={a.appId}
                type="button"
                style={{left: pos.x, top: pos.y, width: 100}}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = {appId: a.appId, sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, moved: false}; }}
                onPointerMove={(e) => {
                  const s = drag.current;
                  if (!s || s.appId !== a.appId) return;
                  if (Math.hypot(e.clientX - s.sx, e.clientY - s.sy) > 6) s.moved = true;
                  if (s.moved) onMoveIcon(a.appId, {x: Math.max(0, s.ox + e.clientX - s.sx), y: Math.max(0, s.oy + e.clientY - s.sy)});
                }}
                onPointerUp={() => { const s = drag.current; drag.current = null; if (s && !s.moved && s.appId === a.appId) onLaunchApp(a.appId); }}
                className="absolute flex flex-col items-center gap-1.5 rounded-xl border border-transparent p-2 text-center select-none hover:bg-white/10"
              >
                <span className="relative">
                  <AppTinyIcon appId={a.appId} size="lg" />
                  {open && <span aria-hidden="true" className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border border-[#0B1730] bg-[#38BDF8]" />}
                </span>
                <span className="line-clamp-2 text-[11px] leading-tight font-semibold" style={{color: '#F1F5F9', textShadow: '0 1px 4px rgba(0,0,0,.85)'}}>{a.shortTitle}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

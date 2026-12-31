import {lazy, Suspense, useCallback, useEffect, useRef, useState} from 'react';
import {ActiveMissionBanner} from './components/ActiveMissionBanner';
import {AppHeader, type ActiveOverlay, type AppView} from './components/AppHeader';
import {DesktopSidebar} from './components/DesktopSidebar';
import {ErrorBoundary} from './components/ErrorBoundary';
import {HomeView} from './components/HomeView';
import {IOSInstallModal} from './components/IOSInstallModal';
import {MobileBottomNav} from './components/MobileBottomNav';
import {OsBootLoader} from './components/OsBootLoader';
import {PWABanners} from './components/PWABanners';
import {FloatingAgentLauncher} from './components/SleepingAgentBadge';
import {WolfNavRunner} from './components/BlueWolfAvatar';
import {WolfOverlay} from './components/WolfOverlay';
import type {WolfMood} from './lib/wolfMascot';
import {TermModal} from './components/TermModal';
import {
  applyOsDensity,
  closeOsWindow,
  focusOsWindow,
  loadOsKernel,
  makeNotification,
  moveOsWindow,
  openOsWindow,
  resizeOsWindow,
  saveOsKernel,
  setOsWindowMode,
  type OsDensity,
  type OsIconPosition,
  type OsKernelSnapshot,
  type OsNotification,
  type OsWindowStateMode,
} from './lib/osKernel';
import {
  loadVfs,
  saveVfs,
  vfsCreateFile,
  type VfsState,
} from './lib/vfs';
import {loadFullRepoPref, probeAgentStatus} from './lib/agentClient';
import {formatLimitMb, getTextLimits, readFileTextInChunks} from './lib/chunkedText';
import {getLocalItem, setLocalItem} from './lib/localDb';
import {
  evaluateAdaptiveLevel,
  getContentLevel,
  getViewLevel,
  LEVEL_META,
  promoteContentLevel,
  recordMarkovEvent,
  recordToolVisit,
  type AdaptiveLevel,
  type AdaptiveState,
} from './lib/adaptive';
import {
  applyTextScale,
  loadComfortState,
  playSoftSound,
  saveComfortState,
  setAmbientMusic,
  stepTextScale,
  updateAmbientVolume,
  type AmbientPreset,
  type ComfortState,
} from './lib/comfort';
import {
  applyDesignPrefs,
  clearDesignPrefs,
  deleteBackgroundImage,
  getGradientCss,
  loadBackgroundImageUrl,
  loadDesignPrefs,
  processAndSaveBackgroundImage,
  saveDesignPrefs,
  type DesignPrefs,
} from './lib/designPrefs';
import type {ContainmentState, ContextSnapshot} from './lib/containment';
import {
  findAnyMissionById,
  getLevelUpProgress,
  type CurriculumMission,
} from './lib/curriculum';
import {
  bumpSkillScore,
  findPlainTerm,
  getTodayChallenge,
  schedulePeacefulReview,
  todayKey,
  type LearningState,
  type PlainTerm,
  type PracticeMission,
} from './lib/learning';
import {
  applyBackupData,
  createBackupData,
  downloadTextFile,
  loadAdaptiveState,
  loadContainmentState,
  loadConverterState,
  loadDoctorState,
  loadFormatterState,
  loadLearningState,
  loadLegalState,
  loadQrState,
  loadTheme,
  loadToolboxState,
  parseBackupFile,
  requestPersistentStorage,
  saveAdaptiveState,
  saveContainmentState,
  saveConverterState,
  saveDoctorState,
  saveFormatterState,
  saveLearningState,
  saveLegalState,
  saveQrState,
  saveTheme,
  saveToolboxState,
  subscribeStorageWarning,
  type ConverterState,
  type DoctorState,
  type FormatterState,
  type LegalDoctorState,
  type QrState,
  type StorageWarningKind,
  type ThemeMode,
} from './lib/storage';
import type {ToolboxState} from './lib/toolbox';
import {useOnlineStatus, usePWAInstall} from './lib/usePWAInstall';

const BolsaView = lazy(() =>
  import('./components/BolsaView').then((m) => ({default: m.BolsaView})),
);
const CalmModeView = lazy(() =>
  import('./components/CalmModeView').then((m) => ({default: m.CalmModeView})),
);
const ContainmentView = lazy(() =>
  import('./components/ContainmentView').then((m) => ({default: m.ContainmentView})),
);
const ConverterView = lazy(() =>
  import('./components/ConverterView').then((m) => ({default: m.ConverterView})),
);
const FormatterView = lazy(() =>
  import('./components/FormatterView').then((m) => ({default: m.FormatterView})),
);
const LearningView = lazy(() =>
  import('./components/LearningView').then((m) => ({default: m.LearningView})),
);
const LegalDoctorView = lazy(() =>
  import('./components/LegalDoctorView').then((m) => ({default: m.LegalDoctorView})),
);
const MyFilesView = lazy(() =>
  import('./components/MyFilesView').then((m) => ({default: m.MyFilesView})),
);
const QrGeneratorView = lazy(() =>
  import('./components/QrGeneratorView').then((m) => ({default: m.QrGeneratorView})),
);
const SecurityDoctorView = lazy(() =>
  import('./components/SecurityDoctorView').then((m) => ({default: m.SecurityDoctorView})),
);
const SettingsAdminView = lazy(() =>
  import('./components/SettingsAdminView').then((m) => ({default: m.SettingsAdminView})),
);
const ToolboxView = lazy(() =>
  import('./components/ToolboxView').then((m) => ({default: m.ToolboxView})),
);
const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({default: m.CommandPalette})),
);
const BlueWolfCompanion = lazy(() =>
  import('./components/BlueWolfMascot').then((m) => ({default: m.BlueWolfCompanion})),
);
const OsTopBar = lazy(() =>
  import('./components/OsShell').then((m) => ({default: m.OsTopBar})),
);
const OsSidebar = lazy(() =>
  import('./components/OsShell').then((m) => ({default: m.OsSidebar})),
);
const OsDock = lazy(() =>
  import('./components/OsShell').then((m) => ({default: m.OsDock})),
);
const OsFloatingWindow = lazy(() =>
  import('./components/OsShell').then((m) => ({default: m.OsFloatingWindow})),
);
const OsDesktopCanvas = lazy(() =>
  import('./components/OsShell').then((m) => ({default: m.OsDesktopCanvas})),
);

const OS_SHELL_KEY = 'bluecodet:os-shell:v1';

function loadOsShellEnabled(): boolean {
  try {
    const raw = getLocalItem(OS_SHELL_KEY);
    if (raw === '0') return false;
    if (raw === '1') return true;
  } catch {
    // ignore
  }
  return true;
}

function getViewWolfMood(view?: AppView): WolfMood {
  if (view === 'learn') return 'estudiando';
  if (view === 'doctor' || view === 'legal') return 'alerta';
  if (view === 'containment') return 'amable';
  return 'feliz';
}

function ViewLoadingFallback({view}: {view?: AppView}) {
  void view;
  return <OsBootLoader compact label="Abriendo aplicación…" />;
}

const MODE_B3_MODEL: Record<AppView, string> = {
  home: 'parallax',
  bolsa: 'expand',
  doctor: 'pinned',
  legal: 'pinned',
  converter: 'horizontal',
  formatter: 'reveal',
  qr: 'tilt',
  learn: 'horizontal',
  toolbox: 'pinned',
  containment: 'expand',
  files: 'horizontal',
  settings: 'reveal',
};

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [osShellEnabled, setOsShellEnabled] = useState<boolean>(() => loadOsShellEnabled());
  const [showBootLoader, setShowBootLoader] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [botGreetingOpen, setBotGreetingOpen] = useState<boolean>(true);
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);
  const [vfs, setVfs] = useState<VfsState>(() => loadVfs());
  const [vfsInitialFileId, setVfsInitialFileId] = useState<string | null>(null);
  const [osKernel, setOsKernel] = useState<OsKernelSnapshot>(() => {
    const loaded = loadOsKernel();
    if (loaded.windows.length > 0) return loaded;
    // Arranque inicial fiel a la imagen: saludo arriba + ventanas escalonadas + Casilla 3 (Aprende)
    let init = openOsWindow(loaded, 'formatter');
    init = openOsWindow(init, 'files');
    init = openOsWindow(init, 'learn');
    init = setOsWindowMode(init, 'win-learn', 'minimized');
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      init = setOsWindowMode(init, 'win-formatter', 'minimized');
      init = setOsWindowMode(init, 'win-files', 'minimized');
    } else {
      init = focusOsWindow(init, 'win-files');
    }
    return init;
  });
  const [winHistory, setWinHistory] = useState<{stack: string[]; idx: number}>({
    stack: ['win-formatter', 'win-files'],
    idx: 1,
  });
  const [notifications, setNotifications] = useState<OsNotification[]>(() => [
    makeNotification('Blue Codet OS listo', 'Sistema offline iniciado con VFS y ventanas activas.'),
  ]);
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [comfort, setComfort] = useState<ComfortState>(() => loadComfortState());
  const [designPrefs, setDesignPrefs] = useState<DesignPrefs>(() => loadDesignPrefs());
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const customBgUrlRef = useRef<string | null>(null);
  customBgUrlRef.current = customBgUrl;
  const [converter, setConverter] = useState<ConverterState>(() => loadConverterState());
  const [qr, setQr] = useState<QrState>(() => loadQrState());
  const [formatter, setFormatter] = useState<FormatterState>(() => loadFormatterState());
  const [doctor, setDoctor] = useState<DoctorState>(() => loadDoctorState());
  const [legal, setLegal] = useState<LegalDoctorState>(() => loadLegalState());
  const [learning, setLearning] = useState<LearningState>(() => loadLearningState());
  const [adaptive, setAdaptive] = useState<AdaptiveState>(() => loadAdaptiveState());
  const [toolbox, setToolbox] = useState<ToolboxState>(() => loadToolboxState());
  const [containment, setContainment] = useState<ContainmentState>(() => loadContainmentState());
  const [activeTerm, setActiveTerm] = useState<PlainTerm | null>(null);
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{type: 'ok' | 'error'; text: string} | null>(null);
  const [levelUpBanner, setLevelUpBanner] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<{kind: StorageWarningKind; percent: number} | null>(null);
  const [agentAwake, setAgentAwake] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);
  const homeScrollRef = useRef<number>(0);
  const restoreHomeScrollRef = useRef<boolean>(false);
  const musicPrefsRef = useRef({preset: comfort.musicPreset, volume: comfort.musicVolume});
  musicPrefsRef.current = {preset: comfort.musicPreset, volume: comfort.musicVolume};

  const isOnline = useOnlineStatus();
  const {isInstallable, isInstalled, isIOS, updateReady, install, applyUpdate} = usePWAInstall();

  useEffect(() => {
    if (!loadFullRepoPref()) {
      setAgentAwake(false);
      return;
    }
    let active = true;
    void probeAgentStatus(null).then((res) => {
      if (active) setAgentAwake(Boolean(res.available));
    });
    return () => {
      active = false;
    };
  }, [activeView]);

  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>('none');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const paletteOpen = activeOverlay === 'palette';

  const closeOverlay = useCallback(() => {
    setActiveOverlay('none');
  }, []);

  const toggleOverlay = useCallback((next: Exclude<ActiveOverlay, 'none'>) => {
    setActiveOverlay((prev) => (prev === next ? 'none' : next));
  }, []);
  const [settingsTabRequest, setSettingsTabRequest] = useState<{
    tab: 'mascota' | 'diseno';
    seq: number;
  } | null>(null);
  const [navRunSeq, setNavRunSeq] = useState<number>(1);
  const [textScalePop, setTextScalePop] = useState<number>(0);
  const textScalePopTimerRef = useRef<number | null>(null);

  const pulseTextScale = useCallback(() => {
    setTextScalePop((n) => n + 1);
    if (textScalePopTimerRef.current !== null) {
      window.clearTimeout(textScalePopTimerRef.current);
    }
    textScalePopTimerRef.current = window.setTimeout(() => {
      setTextScalePop(0);
      textScalePopTimerRef.current = null;
    }, 260);
  }, []);

  useEffect(() => {
    return () => {
      if (textScalePopTimerRef.current !== null) {
        window.clearTimeout(textScalePopTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggleOverlay('palette');
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [toggleOverlay]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#060D1A' : '#2563EB');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveConverterState(converter);
  }, [converter]);

  useEffect(() => {
    saveQrState(qr);
  }, [qr]);

  useEffect(() => {
    saveFormatterState(formatter);
  }, [formatter]);

  useEffect(() => {
    saveDoctorState(doctor);
  }, [doctor]);

  useEffect(() => {
    saveLegalState(legal);
  }, [legal]);

  useEffect(() => {
    saveLearningState(learning);
  }, [learning]);

  useEffect(() => {
    saveAdaptiveState(adaptive);
  }, [adaptive]);

  useEffect(() => {
    saveToolboxState(toolbox);
  }, [toolbox]);

  useEffect(() => {
    saveContainmentState(containment);
  }, [containment]);

  useEffect(() => {
    saveVfs(vfs);
  }, [vfs]);

  useEffect(() => {
    saveOsKernel(osKernel);
    applyOsDensity(osKernel.density);
  }, [osKernel]);

  useEffect(() => {
    try {
      setLocalItem(OS_SHELL_KEY, osShellEnabled ? '1' : '0');
    } catch {
      // ignore
    }
  }, [osShellEnabled]);

  const pushNotification = useCallback((title: string, body: string) => {
    setNotifications((prev) => [makeNotification(title, body), ...prev.slice(0, 14)]);
  }, []);

  const handleSaveToVfs = useCallback(
    (filename: string, content: string) => {
      setVfs((prev) => {
        const parent = prev.nodes.some((n) => n.id === 'f-code') ? 'f-code' : 'root';
        const {state} = vfsCreateFile(prev, parent, filename, content);
        return state;
      });
      pushNotification('Guardado en VFS', `Se creó «${filename}» en Proyectos/Código.`);
    },
    [pushNotification],
  );

  const handleToggleDensity = useCallback(() => {
    setOsKernel((prev) => ({
      ...prev,
      density: prev.density === 'compact' ? 'comfortable' : 'compact',
    }));
  }, []);

  const handleChangeDensity = useCallback((density: OsDensity) => {
    setOsKernel((prev) => ({...prev, density}));
  }, []);

  const handleMoveOsIcon = useCallback((appId: AppView, pos: OsIconPosition) => {
    setOsKernel((prev) => ({
      ...prev,
      iconPositions: {...prev.iconPositions, [appId]: pos},
    }));
  }, []);

  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  useEffect(() => {
    return subscribeStorageWarning((kind, percent) => {
      setStorageWarning({kind, percent});
    });
  }, []);

  const handleNavigate = useCallback(
    (view: AppView) => {
      if (activeView === 'home' && view !== 'home') {
        homeScrollRef.current = window.scrollY;
      }
      if (view === 'home' && activeView !== 'home') {
        restoreHomeScrollRef.current = true;
      }
      if (view !== activeView) {
        setNavRunSeq((n) => n + 1);
      }
      setActiveOverlay('none');
      setActiveView(view);
      if (view !== 'home') {
        setOsKernel((prev) => openOsWindow(prev, view));
        setAdaptive((prev) => recordToolVisit(prev, view, learning));
        window.scrollTo({top: 0, behavior: 'auto'});
      }
      window.requestAnimationFrame(() => {
        mainRef.current?.focus({preventScroll: true});
      });
    },
    [activeView, learning],
  );

  useEffect(() => {
    if (activeView === 'home' && restoreHomeScrollRef.current) {
      restoreHomeScrollRef.current = false;
      const targetY = homeScrollRef.current;
      window.requestAnimationFrame(() => {
        window.scrollTo({top: targetY, behavior: 'auto'});
      });
    }
  }, [activeView]);

  useEffect(() => {
    saveComfortState(comfort);
    applyTextScale(comfort.textScale);
  }, [comfort]);

  useEffect(() => {
    applyDesignPrefs(designPrefs, theme);
  }, [designPrefs, theme]);

  useEffect(() => {
    let active = true;
    void loadBackgroundImageUrl().then((url) => {
      if (!active) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      if (url) setCustomBgUrl(url);
    });
    return () => {
      active = false;
      if (customBgUrlRef.current) {
        URL.revokeObjectURL(customBgUrlRef.current);
      }
    };
  }, []);

  const handleUpdateDesignPrefs = useCallback((patch: Partial<DesignPrefs>) => {
    setDesignPrefs((prev) => {
      const next = {...prev, ...patch};
      saveDesignPrefs(next);
      return next;
    });
  }, []);

  const handleUploadDesignBg = useCallback(async (file: File) => {
    const saved = await processAndSaveBackgroundImage(file);
    setCustomBgUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return saved.objectUrl;
    });
    setDesignPrefs((prev) => {
      const next: DesignPrefs = {
        ...prev,
        bgType: 'image',
        customImageMeta: {
          width: saved.width,
          height: saved.height,
          bytes: saved.bytes,
        },
      };
      saveDesignPrefs(next);
      return next;
    });
  }, []);

  const handleRemoveDesignBg = useCallback(async () => {
    await deleteBackgroundImage();
    setCustomBgUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setDesignPrefs((prev) => {
      const next: DesignPrefs = {
        ...prev,
        bgType: prev.bgType === 'image' ? 'cosmos' : prev.bgType,
        customImageMeta: null,
      };
      saveDesignPrefs(next);
      return next;
    });
  }, []);

  const handleResetDesign = useCallback(async () => {
    await deleteBackgroundImage();
    setCustomBgUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    const next = clearDesignPrefs();
    setDesignPrefs(next);
    setComfort((prev) => ({...prev, textScale: 100}));
  }, []);

  useEffect(() => {
    if (!comfort.musicEnabled) {
      setAmbientMusic(false);
      return;
    }
    const startOnGesture = () => {
      setAmbientMusic(true, musicPrefsRef.current.preset, musicPrefsRef.current.volume);
      window.removeEventListener('pointerdown', startOnGesture);
      window.removeEventListener('keydown', startOnGesture);
    };
    window.addEventListener('pointerdown', startOnGesture, {once: true});
    window.addEventListener('keydown', startOnGesture, {once: true});
    return () => {
      window.removeEventListener('pointerdown', startOnGesture);
      window.removeEventListener('keydown', startOnGesture);
    };
  }, [comfort.musicEnabled]);

  useEffect(() => {
    if (!comfort.soundEnabled) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button');
      if (!btn || btn.hasAttribute('disabled') || btn.hasAttribute('data-comfort-control')) {
        return;
      }
      playSoftSound('tap');
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [comfort.soundEnabled]);

  const handleToggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (comfort.soundEnabled) playSoftSound(next === 'dark' ? 'toggleOff' : 'toggleOn');
  }, [comfort.soundEnabled, theme]);

  const handleToggleComfortBar = useCallback(() => {
    toggleOverlay('comfort');
    if (comfort.soundEnabled) playSoftSound('tap');
  }, [comfort.soundEnabled, toggleOverlay]);

  const handleToggleDesktopMode = useCallback(() => {
    setOsShellEnabled((prev) => {
      const next = !prev;
      if (comfort.soundEnabled) playSoftSound(next ? 'toggleOn' : 'toggleOff');
      return next;
    });
  }, [comfort.soundEnabled]);

  const handleToggleSound = useCallback(() => {
    const next = !comfort.soundEnabled;
    setComfort((prev) => ({...prev, soundEnabled: next}));
    if (next) playSoftSound('toggleOn');
  }, [comfort.soundEnabled]);

  const handleToggleMusic = useCallback(() => {
    const next = !comfort.musicEnabled;
    setAmbientMusic(next, comfort.musicPreset, comfort.musicVolume);
    setComfort((prev) => ({...prev, musicEnabled: next}));
    if (comfort.soundEnabled) playSoftSound(next ? 'toggleOn' : 'toggleOff');
  }, [comfort.musicEnabled, comfort.musicPreset, comfort.musicVolume, comfort.soundEnabled]);

  const handleSelectMusicPreset = useCallback(
    (preset: AmbientPreset) => {
      setAmbientMusic(true, preset, comfort.musicVolume);
      setComfort((prev) => ({...prev, musicEnabled: true, musicPreset: preset}));
      if (comfort.soundEnabled) playSoftSound('toggleOn');
    },
    [comfort.musicVolume, comfort.soundEnabled],
  );

  const handleChangeMusicVolume = useCallback((volume: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(volume)));
    updateAmbientVolume(clamped);
    setComfort((prev) => ({...prev, musicVolume: clamped}));
  }, []);

  const handleToggleWolfOverlay = useCallback(() => {
    const next = !comfort.wolfOverlayEnabled;
    setComfort((prev) => ({...prev, wolfOverlayEnabled: next}));
    if (comfort.soundEnabled) playSoftSound(next ? 'toggleOn' : 'toggleOff');
  }, [comfort.soundEnabled, comfort.wolfOverlayEnabled]);

  const handleChangeTextScale = useCallback(
    (direction: -1 | 1) => {
      const nextScale = stepTextScale(comfort.textScale, direction);
      if (nextScale === comfort.textScale) return;
      setComfort((prev) => ({...prev, textScale: nextScale}));
      pulseTextScale();
      if (comfort.soundEnabled) playSoftSound('scale');
    },
    [comfort.soundEnabled, comfort.textScale, pulseTextScale],
  );

  const handleResetTextScale = useCallback(() => {
    if (comfort.textScale === 100) return;
    setComfort((prev) => ({...prev, textScale: 100}));
    pulseTextScale();
    if (comfort.soundEnabled) playSoftSound('scale');
  }, [comfort.soundEnabled, comfort.textScale, pulseTextScale]);

  const handleInstallClick = useCallback(() => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSModal(true);
    }
  }, [install, isInstallable, isIOS]);

  const handleExportBackup = useCallback(() => {
    const payload = createBackupData();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`blue-codet-respaldo-${dateStamp}.json`, JSON.stringify(payload, null, 2), 'application/json');
    setBackupMessage({type: 'ok', text: 'Copia exportada correctamente en tu dispositivo.'});
    window.setTimeout(() => setBackupMessage(null), 3200);
  }, []);

  const handleImportBackup = useCallback(async (file: File) => {
    try {
      const textLimits = getTextLimits();
      const res = await readFileTextInChunks(file, {maxBytes: textLimits.auxMaxBytes});
      if (res.truncated) {
        throw new Error(
          `La copia supera el límite seguro de ${formatLimitMb(textLimits.auxMaxBytes)} (${textLimits.isMobile ? 'móvil' : 'escritorio'}).`,
        );
      }
      const backup = parseBackupFile(res.text);
      applyBackupData(backup);
      setTheme(backup.theme);
      setConverter(backup.converter);
      setQr(backup.qr);
      setFormatter(backup.formatter);
      if (backup.doctor) setDoctor(backup.doctor);
      if (backup.legal) setLegal(backup.legal);
      if (backup.learning) setLearning(backup.learning);
      if (backup.adaptive) setAdaptive(backup.adaptive);
      if (backup.toolbox) setToolbox(backup.toolbox);
      if (backup.containment) setContainment(backup.containment);
      setBackupMessage({type: 'ok', text: 'Copia restaurada. Tus borradores e historial están listos.'});
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo leer el archivo JSON.';
      setBackupMessage({type: 'error', text: message});
    }
    window.setTimeout(() => setBackupMessage(null), 4000);
  }, []);

  const handleOpenTerm = useCallback((term: PlainTerm) => {
    setActiveTerm(term);
    setLearning((prev) => ({
      ...prev,
      termsOpened: prev.termsOpened.includes(term.id)
        ? prev.termsOpened
        : [...prev.termsOpened, term.id],
    }));
  }, []);

  const handleOpenTermId = useCallback(
    (termId: string) => {
      const found = findPlainTerm(termId);
      if (found) handleOpenTerm(found);
    },
    [handleOpenTerm],
  );

  const handleStartMission = useCallback(
    (mission: PracticeMission | CurriculumMission) => {
      setLearning((prev) => ({...prev, activeMissionId: mission.id}));
      handleNavigate(mission.targetView);
    },
    [handleNavigate],
  );

  const handleCompleteActiveMission = useCallback(() => {
    if (!learning.activeMissionId) {
      handleNavigate('learn');
      return;
    }
    const mission = findAnyMissionById(learning.activeMissionId);
    if (!mission) {
      setLearning((prev) => ({...prev, activeMissionId: null}));
      handleNavigate('learn');
      return;
    }
    const alreadyDone = learning.completedMissions.includes(mission.id);
    const nextBase: LearningState = {
      ...learning,
      activeMissionId: null,
      points: alreadyDone ? learning.points : learning.points + mission.points,
      completedMissions: alreadyDone
        ? learning.completedMissions
        : [...learning.completedMissions, mission.id],
    };
    const updated = bumpSkillScore(nextBase, mission.skill, alreadyDone ? 3 : 20);
    setLearning(updated);

    const currentLevel = getContentLevel(adaptive);
    const progress = getLevelUpProgress(currentLevel, updated.completedMissions);
    if (progress.isComplete && progress.nextLevel) {
      const nextLvl = progress.nextLevel;
      setAdaptive((aPrev) => promoteContentLevel(aPrev, nextLvl));
      setLevelUpBanner(
        `¡Subiste a nivel ${LEVEL_META[nextLvl].label}! Completaste los ${progress.total} retos de ${LEVEL_META[currentLevel].label}.`,
      );
    } else {
      setAdaptive((aPrev) =>
        recordMarkovEvent(aPrev, alreadyDone ? 'good' : 'mastery', updated),
      );
    }
    handleNavigate('learn');
  }, [adaptive, handleNavigate, learning]);

  const handleDismissMission = useCallback(() => {
    setLearning((prev) => ({...prev, activeMissionId: null}));
  }, []);

  const handleCompleteDaily = useCallback(() => {
    const today = todayKey();
    if (learning.completedDailyDates.includes(today)) return;
    const daily = getTodayChallenge();
    const updated = bumpSkillScore(learning, daily.skill, 15);
    const nextLearning: LearningState = {
      ...updated,
      points: updated.points + daily.points,
      completedDailyDates: [...updated.completedDailyDates, today],
    };
    setLearning(nextLearning);
    setAdaptive((aPrev) => recordMarkovEvent(aPrev, 'good', nextLearning));
  }, [learning]);

  const handleAnswerReview = useCallback(
    (cardId: string, gotIt: boolean): number => {
      const scheduled = schedulePeacefulReview(learning.reviews[cardId], cardId, gotIt);
      const nextLearning: LearningState = {
        ...learning,
        points: gotIt ? learning.points + 5 : learning.points,
        reviews: {
          ...learning.reviews,
          [cardId]: scheduled.next,
        },
      };
      setLearning(nextLearning);
      setAdaptive((aPrev) =>
        recordMarkovEvent(aPrev, gotIt ? 'good' : 'struggle', nextLearning),
      );
      return scheduled.waitDays;
    },
    [learning],
  );

  const handleDoctorScanProgress = useCallback(
    (errorsFixed = 0) => {
      const nextLearning = bumpSkillScore(learning, 'security', errorsFixed > 0 ? 15 : 8);
      setLearning(nextLearning);
      setAdaptive((aPrev) =>
        recordMarkovEvent(
          aPrev,
          errorsFixed > 0 ? 'mastery' : 'good',
          nextLearning,
          {securityErrorsFixedDelta: errorsFixed, toolId: 'doctor'},
        ),
      );
    },
    [learning],
  );

  const handleSelectLevelMode = useCallback(
    (mode: 'auto' | 'manual', level?: AdaptiveLevel) => {
      setAdaptive((prev) => {
        if (mode === 'manual' && level) {
          return {
            ...prev,
            mode: 'manual',
            manualLevel: level,
            currentLevel: level,
            nivelContenido: level,
            nivelVista: level,
          };
        }
        const autoBase: AdaptiveState = {...prev, mode: 'auto'};
        const evaluated = evaluateAdaptiveLevel(autoBase, learning);
        return {
          ...autoBase,
          currentLevel: evaluated,
          nivelContenido: evaluated,
          nivelVista: evaluated,
        };
      });
    },
    [learning],
  );

  const handleSendToConverter = useCallback(
    (html: string) => {
      setConverter((prev) => ({
        ...prev,
        mode: 'split-single',
        singleInput: html,
      }));
      handleNavigate('converter');
    },
    [handleNavigate],
  );

  const handleSendToQrGenerator = useCallback(
    (text: string) => {
      setQr((prev) => ({
        ...prev,
        kind: 'text',
        text,
      }));
      handleNavigate('qr');
    },
    [handleNavigate],
  );

  const handleSendFileToDoctor = useCallback(
    (projectName: string, code: string) => {
      setDoctor((prev) => ({
        ...prev,
        projectName,
        code,
      }));
      handleNavigate('doctor');
    },
    [handleNavigate],
  );

  const handleSendFileToFormatter = useCallback(
    (language: 'html' | 'css' | 'js' | 'json', code: string) => {
      setFormatter((prev) => ({
        ...prev,
        language,
        input: code,
      }));
      handleNavigate('formatter');
    },
    [handleNavigate],
  );

  const contentLevel = getContentLevel(adaptive);
  const viewLevel = getViewLevel(adaptive);

  const contextSnapshot: ContextSnapshot = {
    level: contentLevel,
    levelMode: adaptive.mode,
    learning,
    qrCount: qr.history.length,
    doctorScans: doctor.history.length,
    securityErrorsFixed: adaptive.securityErrorsFixed,
    legalCheckedCount: Object.values(legal.checklist).filter(Boolean).length,
    notesCount: toolbox.notes.length,
  };

  const activeMission = findAnyMissionById(learning.activeMissionId);

  const showInstallButton = !isInstalled && (isInstallable || isIOS);

  if (containment.calmMode) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<ViewLoadingFallback />}>
          <CalmModeView
            onSaveEverything={handleExportBackup}
            onFixUrgent={() => {
              setContainment((prev) => ({...prev, calmMode: false}));
              handleNavigate('containment');
            }}
            onExitCalmMode={() => setContainment((prev) => ({...prev, calmMode: false}))}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  const renderAppModule = (appId: AppView, onCloseOrBack: () => void, compactOs = false) => (
    <>
      {appId === 'converter' && (
        <ConverterView state={converter} onChange={setConverter} onBack={onCloseOrBack} />
      )}
      {appId === 'qr' && (
        <QrGeneratorView state={qr} onChange={setQr} onBack={onCloseOrBack} />
      )}
      {appId === 'formatter' && (
        <FormatterView
          state={formatter}
          onChange={setFormatter}
          onBack={onCloseOrBack}
          onSaveToVfs={handleSaveToVfs}
          compactOs={compactOs}
        />
      )}
      {appId === 'doctor' && (
        <SecurityDoctorView
          state={doctor}
          onChange={setDoctor}
          onBack={onCloseOrBack}
          onOpenTermId={handleOpenTermId}
          onScanComplete={handleDoctorScanProgress}
          level={contentLevel}
        />
      )}
      {appId === 'legal' && (
        <LegalDoctorView
          state={legal}
          onChange={setLegal}
          onBack={onCloseOrBack}
          onOpenTermId={handleOpenTermId}
        />
      )}
      {appId === 'learn' && (
        <LearningView
          state={learning}
          level={contentLevel}
          levelUpBanner={levelUpBanner}
          onDismissLevelUp={() => setLevelUpBanner(null)}
          onBack={onCloseOrBack}
          onStartMission={handleStartMission}
          onCompleteDaily={handleCompleteDaily}
          onNavigateTool={handleNavigate}
          onAnswerReview={handleAnswerReview}
          onOpenTerm={handleOpenTerm}
        />
      )}
      {appId === 'toolbox' && (
        <ToolboxView
          state={toolbox}
          onChange={setToolbox}
          level={viewLevel}
          onBack={onCloseOrBack}
          onSendToConverter={handleSendToConverter}
          onSendToQrGenerator={handleSendToQrGenerator}
          onOpenTermId={handleOpenTermId}
          onNavigateTool={(tool) => handleNavigate(tool)}
        />
      )}
      {appId === 'containment' && (
        <ContainmentView
          state={containment}
          onChange={setContainment}
          snapshot={contextSnapshot}
          onBack={onCloseOrBack}
          onExportBackup={handleExportBackup}
          onEnterCalmMode={() => setContainment((prev) => ({...prev, calmMode: true}))}
        />
      )}
      {appId === 'files' && (
        <MyFilesView
          onBack={onCloseOrBack}
          latestDoctorScan={doctor.history[0] ?? null}
          onOpenDoctor={() => handleNavigate('doctor')}
          onSendToDoctor={handleSendFileToDoctor}
          onSendToFormatter={handleSendFileToFormatter}
          vfs={vfs}
          onChangeVfs={setVfs}
          initialVfsFileId={vfsInitialFileId}
          onNotify={pushNotification}
          compactOs={compactOs}
        />
      )}
      {appId === 'bolsa' && <BolsaView onBack={onCloseOrBack} />}
      {appId === 'settings' && (
        <SettingsAdminView
          onBack={onCloseOrBack}
          desktopMode={osShellEnabled}
          onToggleDesktopMode={handleToggleDesktopMode}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onExportBackup={handleExportBackup}
          externalToken={adminToken}
          onAdminTokenChange={setAdminToken}
          initialTabRequest={settingsTabRequest}
          designPrefs={designPrefs}
          customBgUrl={customBgUrl}
          onUpdateDesignPrefs={handleUpdateDesignPrefs}
          onUploadDesignBg={handleUploadDesignBg}
          onRemoveDesignBg={handleRemoveDesignBg}
          onResetDesign={handleResetDesign}
          textScale={comfort.textScale}
          onChangeTextScale={handleChangeTextScale}
          onResetTextScale={handleResetTextScale}
          density={osKernel.density}
          onChangeDensity={handleChangeDensity}
          compactOs={compactOs}
        />
      )}
    </>
  );

  const showOsDesktop = osShellEnabled;
  const focusedOsWin = osKernel.windows.find((w) => w.focused && w.state !== 'minimized');

  return (
    <ErrorBoundary>
    <div className="b3-app-enter relative flex min-h-dvh flex-col">
      {showBootLoader && (
        <OsBootLoader
          onDone={() => setShowBootLoader(false)}
          durationMs={1350}
          label="Cargando Blue Codet OS…"
        />
      )}

      {/* Fondo fijo configurable (Cosmos, sólido, degradado o imagen WebP en IndexedDB) */}
      <div aria-hidden="true" className="cosmos-fixed-layer">
        {(designPrefs.bgType === 'cosmos' ||
          (designPrefs.bgType === 'image' && !customBgUrl)) && (
          <img
            src="/cosmos.webp"
            alt=""
            decoding="async"
            loading="eager"
            className="cosmos-fixed-img"
          />
        )}
        {designPrefs.bgType === 'image' && customBgUrl && (
          <img
            src={customBgUrl}
            alt=""
            decoding="async"
            loading="eager"
            className="cosmos-fixed-img"
          />
        )}
        {designPrefs.bgType === 'solid' && (
          <div
            className="cosmos-fixed-surface"
            style={{backgroundColor: designPrefs.bgSolidColor}}
          />
        )}
        {designPrefs.bgType === 'gradient' && (
          <div
            className="cosmos-fixed-surface"
            style={{backgroundImage: getGradientCss(designPrefs.bgGradientId)}}
          />
        )}
        <div className="cosmos-fixed-scrim" />
        <WolfOverlay
          visible={comfort.wolfOverlayEnabled}
          className={theme === 'dark' ? 'opacity-[0.28]' : 'opacity-[0.20]'}
        />
      </div>

      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-[#1E5FC9] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Saltar al contenido
      </a>

      {showOsDesktop ? (
        <Suspense fallback={<OsBootLoader compact label="Iniciando Blue Codet OS…" />}>
          <div className="relative z-20 flex h-dvh flex-col overflow-hidden">
            <OsTopBar
              windows={osKernel.windows}
              onFocusWindow={(id) => {
                setOsKernel((prev) => focusOsWindow(prev, id));
                setWinHistory((h) => {
                  if (h.stack[h.idx] === id) return h;
                  const next = [...h.stack.slice(0, h.idx + 1), id].slice(-12);
                  return {stack: next, idx: next.length - 1};
                });
              }}
              onCloseWindow={(id) => setOsKernel((prev) => closeOsWindow(prev, id))}
              onGoHome={() => {
                setOsKernel((prev) => ({
                  ...prev,
                  windows: prev.windows.map((w) => ({...w, state: 'minimized', focused: false})),
                }));
                setActiveView('home');
              }}
              canBack={winHistory.idx > 0}
              canForward={winHistory.idx < winHistory.stack.length - 1}
              onBack={() => {
                const nextIdx = winHistory.idx - 1;
                const targetId = winHistory.stack[nextIdx];
                if (targetId) {
                  setWinHistory((h) => ({...h, idx: nextIdx}));
                  setOsKernel((prev) => focusOsWindow(prev, targetId));
                }
              }}
              onForward={() => {
                const nextIdx = winHistory.idx + 1;
                const targetId = winHistory.stack[nextIdx];
                if (targetId) {
                  setWinHistory((h) => ({...h, idx: nextIdx}));
                  setOsKernel((prev) => focusOsWindow(prev, targetId));
                }
              }}
              isOnline={isOnline}
              notifications={notifications}
              onMarkNotificationsRead={() =>
                setNotifications((prev) => prev.map((n) => ({...n, read: true})))
              }
              onClearNotifications={() => setNotifications([])}
              onOpenPalette={() => toggleOverlay('palette')}
              onOpenSettings={() => handleNavigate('settings')}
              onToggleMobileMenu={() => setMobileNavOpen((v) => !v)}
            />

            <div className="flex min-h-0 flex-1 overflow-hidden">
              <OsSidebar
                activeApp={focusedOsWin?.appId ?? 'home'}
                theme={theme}
                onToggleTheme={handleToggleTheme}
                density={osKernel.density}
                onToggleDensity={handleToggleDensity}
                wolfOverlayEnabled={comfort.wolfOverlayEnabled}
                onToggleWolfOverlay={handleToggleWolfOverlay}
                agentAwake={agentAwake}
                level={viewLevel}
                onLaunchApp={(id) => { setMobileNavOpen(false); handleNavigate(id); }}
                onGoHome={() => {
                  setMobileNavOpen(false);
                  setOsKernel((prev) => ({
                    ...prev,
                    windows: prev.windows.map((w) => ({...w, state: 'minimized', focused: false})),
                  }));
                  setActiveView('home');
                }}
                onOpenSettingsTab={(tab) => {
                  setMobileNavOpen(false);
                  setSettingsTabRequest((prev) => ({tab, seq: (prev?.seq ?? 0) + 1}));
                  handleNavigate('settings');
                }}
                onOpenPalette={() => { setMobileNavOpen(false); toggleOverlay('palette'); }}
                onOpenBot={() => { setMobileNavOpen(false); setActiveOverlay('wolf'); }}
                onExportBackup={handleExportBackup}
                onReplayBoot={() => { setMobileNavOpen(false); setShowBootLoader(true); }}
                onExitOsMode={() => { setMobileNavOpen(false); setOsShellEnabled(false); }}
                mobileOpen={mobileNavOpen}
                onCloseMobile={() => setMobileNavOpen(false)}
              />

              <main
                id="contenido-principal"
                ref={mainRef}
                tabIndex={-1}
                className="relative flex min-w-0 flex-1 flex-col overflow-hidden outline-none"
              >
                <OsDesktopCanvas
                  windows={osKernel.windows}
                  iconPositions={osKernel.iconPositions}
                  onMoveIcon={handleMoveOsIcon}
                  onLaunchApp={handleNavigate}
                  onOpenBot={() => setActiveOverlay('wolf')}
                  botGreetingOpen={botGreetingOpen}
                  onDismissGreeting={() => setBotGreetingOpen(false)}
                />

                {osKernel.windows.map((win) => (
                  <OsFloatingWindow
                    key={win.id}
                    win={win}
                    onFocus={() => setOsKernel((prev) => focusOsWindow(prev, win.id))}
                    onMove={(pos) => setOsKernel((prev) => moveOsWindow(prev, win.id, pos))}
                    onResize={(size) => setOsKernel((prev) => resizeOsWindow(prev, win.id, size))}
                    onSetMode={(mode: OsWindowStateMode) =>
                      setOsKernel((prev) => setOsWindowMode(prev, win.id, mode))
                    }
                    onClose={() => setOsKernel((prev) => closeOsWindow(prev, win.id))}
                  >
                    <Suspense fallback={<ViewLoadingFallback view={win.appId} />}>
                      {renderAppModule(
                        win.appId,
                        () => setOsKernel((prev) => setOsWindowMode(prev, win.id, 'minimized')),
                        true,
                      )}
                    </Suspense>
                  </OsFloatingWindow>
                ))}
              </main>
            </div>

            <OsDock
              windows={osKernel.windows}
              onLaunchApp={handleNavigate}
              onFocusOrToggleWindow={(id) =>
                setOsKernel((prev) => {
                  const target = prev.windows.find((w) => w.id === id);
                  if (!target) return prev;
                  if (target.focused && target.state !== 'minimized') {
                    return setOsWindowMode(prev, id, 'minimized');
                  }
                  return focusOsWindow(prev, id);
                })
              }
              onCloseWindow={(id) => setOsKernel((prev) => closeOsWindow(prev, id))}
              onUploadFile={(file) => {
                if (!file) {
                  handleNavigate('files');
                  return;
                }
                void file.text().then((text) => {
                  const res = vfsCreateFile(vfs, 'dir-codigo', file.name, text.slice(0, 120_000));
                  setVfs(res.state);
                  setVfsInitialFileId(res.file.id);
                  handleNavigate('files');
                  pushNotification('Archivo importado al VFS', `Se guardó «${file.name}» en Proyectos/Código.`);
                }).catch(() => {
                  pushNotification('Error al leer archivo', 'No se pudo importar ese archivo como texto.');
                });
              }}
              onDownloadBackup={handleExportBackup}
              onOpenPalette={() => toggleOverlay('palette')}
            />
          </div>
        </Suspense>
      ) : (
      <>
      <div className="relative z-20">
        <AppHeader
          activeView={activeView}
          onNavigate={handleNavigate}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          comfort={comfort}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onSelectMusicPreset={handleSelectMusicPreset}
          onChangeMusicVolume={handleChangeMusicVolume}
          onToggleWolfOverlay={handleToggleWolfOverlay}
          onChangeTextScale={handleChangeTextScale}
          onResetTextScale={handleResetTextScale}
          adaptive={adaptive}
          learning={learning}
          onSelectLevelMode={handleSelectLevelMode}
          showInstallButton={showInstallButton}
          onInstallClick={handleInstallClick}
          desktopMode={osShellEnabled}
          onToggleDesktopMode={handleToggleDesktopMode}
          activeOverlay={activeOverlay}
          onToggleOverlay={toggleOverlay}
          onCloseOverlay={closeOverlay}
          onExportBackup={handleExportBackup}
          onOpenSettingsTab={(tab) => {
            setSettingsTabRequest((prev) => ({
              tab,
              seq: (prev?.seq ?? 0) + 1,
            }));
            handleNavigate('settings');
          }}
        />
      </div>

      <WolfNavRunner
        runKey={navRunSeq}
        mood={getViewWolfMood(activeView)}
        agentAwake={agentAwake}
      />

      <div className="flex min-w-0 flex-1">
        <DesktopSidebar
          activeView={activeView}
          activeOverlay={activeOverlay}
          onNavigate={handleNavigate}
          onToggleApps={() => toggleOverlay('apps')}
          onOpenCommandPalette={() => toggleOverlay('palette')}
        />

        <main
          id="contenido-principal"
          ref={mainRef}
          tabIndex={-1}
          data-mode={activeView}
          data-b3={MODE_B3_MODEL[activeView]}
          className={`mode-stage relative z-10 flex min-w-0 flex-1 flex-col outline-none${textScalePop > 0 ? ' b3-text-scale-pulse' : ''} pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] lg:pb-10`}
        >
        {activeMission && activeView === activeMission.targetView && (
          <ActiveMissionBanner
            mission={activeMission}
            onComplete={handleCompleteActiveMission}
            onDismiss={handleDismissMission}
          />
        )}

        {activeView === 'home' && (
          <HomeView
            onSelectTool={handleNavigate}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            backupMessage={backupMessage}
            level={viewLevel}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            comfort={comfort}
            onToggleSound={handleToggleSound}
            onToggleMusic={handleToggleMusic}
            onToggleWolfOverlay={handleToggleWolfOverlay}
            onChangeTextScale={handleChangeTextScale}
            onResetTextScale={handleResetTextScale}
            onOpenSettingsTab={(tab) => {
              setSettingsTabRequest((prev) => ({
                tab,
                seq: (prev?.seq ?? 0) + 1,
              }));
              handleNavigate('settings');
            }}
          />
        )}

        {activeView !== 'home' && (
          <Suspense fallback={<ViewLoadingFallback view={activeView} />}>
            {renderAppModule(activeView, () => handleNavigate('home'))}
          </Suspense>
        )}
        </main>
      </div>
      </>
      )}

      <TermModal term={activeTerm} onClose={() => setActiveTerm(null)} />
      <IOSInstallModal open={showIOSModal} onClose={() => setShowIOSModal(false)} />
      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            open={paletteOpen}
            onClose={closeOverlay}
            onNavigate={handleNavigate}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            desktopMode={showOsDesktop}
            onToggleDesktopMode={handleToggleDesktopMode}
            onToggleComfortBar={handleToggleComfortBar}
            musicEnabled={comfort.musicEnabled}
            onToggleMusic={handleToggleMusic}
            onExportBackup={handleExportBackup}
            vfsFiles={vfs.nodes}
            onOpenVfsFile={(fileId) => {
              setVfsInitialFileId(fileId);
              handleNavigate('files');
            }}
            density={osKernel.density}
            onToggleDensity={handleToggleDensity}
            onReplayBoot={() => setShowBootLoader(true)}
          />
        </Suspense>
      )}

      <PWABanners
        isOnline={isOnline}
        updateReady={updateReady}
        onApplyUpdate={() => {
          void applyUpdate();
        }}
        liftForTaskbar={showOsDesktop}
      />

      {!showOsDesktop && (
        <MobileBottomNav
          activeView={activeView}
          activeOverlay={activeOverlay}
          onNavigate={handleNavigate}
          onToggleApps={() => toggleOverlay('apps')}
        />
      )}

      {!showOsDesktop && activeView !== 'settings' && (
        <FloatingAgentLauncher
          awake={agentAwake}
          hidden={activeOverlay !== 'none'}
          onClick={() => handleNavigate('settings')}
        />
      )}

      <Suspense fallback={null}>
        <BlueWolfCompanion
          activeView={activeView}
          agentAwake={agentAwake}
          desktopMode={showOsDesktop}
          hideLauncher={false}
          adminActive={Boolean(adminToken)}
          overlayBlocked={showBootLoader || (activeOverlay !== 'none' && activeOverlay !== 'wolf')}
          dialogOpen={activeOverlay === 'wolf'}
          onDialogOpenChange={(open) => {
            setActiveOverlay((prev) => {
              if (open) return 'wolf';
              return prev === 'wolf' ? 'none' : prev;
            });
          }}
          onAdminToken={(nextToken) => {
            setAdminToken(nextToken);
            setAgentAwake(true);
          }}
          onOpenAdminPanel={() => handleNavigate('settings')}
          onOpenMascotSettings={() => {
            setSettingsTabRequest((prev) => ({
              tab: 'mascota',
              seq: (prev?.seq ?? 0) + 1,
            }));
            handleNavigate('settings');
          }}
        />
      </Suspense>

      {storageWarning && (
        <div
          role="alert"
          className={`fixed right-4 left-4 z-50 mx-auto flex max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 shadow-lg${showOsDesktop ? ' bottom-[calc(5rem+env(safe-area-inset-bottom,0px))]' : ' bottom-[calc(1rem+env(safe-area-inset-bottom,0px))]'}`}
          style={{
            backgroundColor:
              storageWarning.kind === 'full' ? 'var(--danger-bg)' : 'var(--warning-bg)',
            borderColor:
              storageWarning.kind === 'full' ? 'var(--danger-text)' : 'var(--warning-text)',
            color:
              storageWarning.kind === 'full' ? 'var(--danger-text)' : 'var(--warning-text)',
          }}
        >
          <p className="min-w-0 flex-1 text-xs font-semibold sm:text-sm">
            {storageWarning.kind === 'full'
              ? 'Se llenó el guardado del navegador. Exporta tu respaldo JSON ahora.'
              : `Tu guardado local va en ${storageWarning.percent}%. Te recomiendo exportar una copia JSON.`}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleExportBackup}
              className="min-h-[38px] rounded-xl px-3.5 text-xs font-bold text-white whitespace-nowrap"
              style={{backgroundColor: 'var(--accent)'}}
            >
              Exportar
            </button>
            <button
              type="button"
              onClick={() => setStorageWarning(null)}
              className="min-h-[38px] rounded-xl px-2 text-xs font-semibold underline"
              style={{color: 'inherit'}}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
    </ErrorBoundary>
  );
}

import { onAuthStateChanged, type User } from 'firebase/auth';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CloudSyncModal } from './components/CloudSyncModal';
import { RecoveryModal, UnsavedModal } from './components/ConfirmModals';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GlobalRulesModal } from './components/GlobalRulesModal';
import { LeftPanel } from './components/LeftPanel';
import { LevelBar } from './components/LevelBar';
import { LogicEditorModal } from './components/LogicEditorModal';
import { ToolSearch } from './components/ToolSearch';
import type { ToolEntry } from './constants/toolIndex';
import { MenuBar } from './components/MenuBar';
import { MeasureOverlay } from './components/MeasureOverlay';
import { MeshEditOverlay } from './components/MeshEditOverlay';
import { NewSceneModal } from './components/NewSceneModal';
import { PlayOverlay } from './components/PlayOverlay';
import { RightPanel } from './components/RightPanel';
import { SaveModal } from './components/SaveModal';
import { SheetBar } from './components/SheetBar';
import { ShortcutsModal } from './components/ShortcutsModal';
import { StickyNotesOverlay } from './components/StickyNotesOverlay';
import { TextEditorModal } from './components/TextEditorModal';
import { ToastContainer } from './components/ToastContainer';
import { VertexEditorModal } from './components/VertexEditorModal';
import { SHAPE_DEFS, SNAP_OPTIONS, SNAP_OPTIONS_2D } from './constants/shapes';
import { DEFAULT_SHORTCUTS, matchesCombo } from './constants/shortcuts';
import { SceneEngine } from './engine/SceneEngine';
import { DEFAULT_TERRAIN_CONFIG } from './utils/terrain';
import { DEFAULT_FLOOR_GUIDES_CONFIG } from './utils/floorGuides';
import {
  auth,
  signInWithGoogle,
  signOutCloud,
  testConnection,
} from './firebase';
import {
  ensureUserWorkspace,
  saveCloudScene,
  saveUserPreferences,
} from './services/cloudSync';
import type {
  DefaultMeasureUnit,
  EngineSnapshot,
  MeasureLabelView,
  MeasureUnit,
  PlacementTagView,
  PlayTelemetryView,
  SelectionBoxView,
  SerializedScene,
  SheetOrientation,
  ShortcutActionId,
  ShortcutMap,
  StickyNoteOverlayView,
  ThemeMode,
  ToastItem,
  TransformGizmoMode,
  WorkspaceMode,
} from './types/scene';
import {
  type AutoSaveRecord,
  autoDel,
  autoGet,
  loadLocalDefaultMeasureUnit,
  loadLocalMarkerScale2D,
  loadLocalShortcuts,
  loadLocalSoundSettings,
  loadLocalTheme,
  loadLocalTransformGizmoEnabled,
  loadLocalTransformGizmoMode,
  saveLocalDefaultMeasureUnit,
  saveLocalMarkerScale2D,
  saveLocalMeasureUnit,
  saveLocalShortcuts,
  saveLocalTheme,
  saveLocalTransformGizmoEnabled,
  saveLocalTransformGizmoMode,
} from './utils/storage';
import { DEFAULT_PLAY_AVATAR_CONFIG } from './utils/playPhysics';
import { DEFAULT_ENVIRONMENT_CONFIG } from './utils/environment';
import { DEFAULT_PLAY_HUD_CONFIG } from './utils/gameLogic';
import { soundEngine } from './utils/soundEngine';

const INITIAL_SNAPSHOT: EngineSnapshot = {
  workspaceMode: '3d',
  sheetOrientation: 'portrait',
  activeSheetIndex: 0,
  sheets: [],
  activeLevelIndex: 0,
  levels: [],
  dim: { x: 4, y: 3, z: 2.5 },
  colDef: false,
  shadowDef: true,
  sunElevationDeg: 45,
  sunAzimuthDeg: 0,
  showSunGuide: false,
  environment: { ...DEFAULT_ENVIRONMENT_CONFIG },
  paso: 0.5,
  markerScale2D: 1,
  transformGizmoEnabled: true,
  transformGizmoMode: 'all',
  cameraMode: 'o',
  dirty: false,
  historyCount: 0,
  redoCount: 0,
  pendingPlacement: null,
  measureMode: false,
  measureKind: 'dist',
  measureParallel: false,
  measureUnit: 'm',
  defaultMeasureUnit: 'm',
  angleFloorSnap: false,
  measureHasStart: false,
  measureStep: 0,
  measureCount: 0,
  selectedMeasureId: null,
  selectedMeasureVertexIdx: null,
  selectedMeasure: null,
  relocatingMeasureVertex: null,
  noteMode: false,
  notesVisible: true,
  noteCount: 0,
  selectedNoteId: null,
  selectedNote: null,
  notes: [],
  collisionCount: 0,
  dynamicCount: 0,
  climbableCount: 0,
  hazardCount: 0,
  shadowCount: 0,
  sunRayCount: 0,
  hiddenCount: 0,
  totalObjects: 0,
  performanceMode: false,
  sectionCutEnabled: false,
  sectionCutZ: 2.0,
  terrain: { ...DEFAULT_TERRAIN_CONFIG },
  terrainBrushMode: 'none',
  terrainBrushRadius: 2.5,
  terrainBrushStrength: 0.55,
  floorGuides: { ...DEFAULT_FLOOR_GUIDES_CONFIG, zones: [] },
  selectedFloorGuideId: null,
  showTriggerLinks: true,
  selectedUid: null,
  selectedGroupId: null,
  markedUids: [],
  marqueeMode: false,
  vertexSnap: true,
  snapInfo: null,
  segmentMode: false,
  segmentChain: true,
  segmentHasStart: false,
  selectedObject: null,
  selectedGroup: null,
  multiSelection: null,
  groups: [],
  objects: [],
  images: [],
  keyframes: [],
  keyframePlayback: {
    playing: false,
    paused: false,
    loop: false,
    durationSec: 2.5,
    progress: 0,
    activeIndex: 0,
  },
  meshEdit: null,
  playMode: {
    active: false,
    paused: false,
    perspective: 'first',
    gravityEnabled: true,
    collideAllSolids: true,
    grounded: true,
    climbing: false,
    liquidState: 'none',
    submerged: false,
    pointerLocked: false,
    lives: 3,
    maxLives: 3,
    score: 0,
    hasScoreTriggers: false,
    elapsedTimeSec: 0,
    timerMode: 'countup',
    timerRemainingSec: 60,
    coinsCollected: 0,
    coinsTotal: 0,
    keysCollected: 0,
    keysTotal: 0,
    collectedKeys: [],
    inventory: [],
    selectedInventoryId: null,
    variables: [],
    hudConfig: { ...DEFAULT_PLAY_HUD_CONFIG, variables: [] },
    activeMessage: null,
    interactPrompt: null,
    gameOver: false,
    victory: false,
    currentLevelIndex: 0,
    totalLevels: 1,
    currentLevelName: 'Nivel 1',
    hasGoalInLevel: false,
    activeCheckpointId: null,
    activeCheckpointName: null,
    checkpointsReached: 0,
    checkpointsTotal: 0,
    vehicleState: null,
    activeDialogue: null,
  },
  motionPreviewUid: null,
  motionPreviewGroupId: null,
  npcPreviewUid: null,
  placingNpcWaypointUid: null,
  playSpawn: null,
  placingPlaySpawn: false,
  playCheckpoints: [],
  placingPlayCheckpoint: false,
  playGoal: null,
  placingPlayGoal: false,
  playMaxLives: 3,
  playAvatar: { ...DEFAULT_PLAY_AVATAR_CONFIG },
  playHud: { ...DEFAULT_PLAY_HUD_CONFIG, variables: [] },
  logicGraphs: [],
  soundSettings: loadLocalSoundSettings(),
  webglError: null,
};

type PendingUnsavedAction = { type: 'new' } | { type: 'open' } | null;

function ConstructorApp() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SceneEngine | null>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const objInputRef = useRef<HTMLInputElement>(null);

  const [theme, setTheme] = useState<ThemeMode>(() => loadLocalTheme());
  const [shortcuts, setShortcuts] = useState<ShortcutMap>(() => loadLocalShortcuts());
  const [panelsOpen, setPanelsOpen] = useState(true);

  const [snapshot, setSnapshot] = useState<EngineSnapshot>(INITIAL_SNAPSHOT);
  const [measureLabels, setMeasureLabels] = useState<MeasureLabelView[]>([]);
  const [stickyNotes, setStickyNotes] = useState<StickyNoteOverlayView[]>([]);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [rightNotesOpen, setRightNotesOpen] = useState(false);
  const [placementTag, setPlacementTag] = useState<PlacementTagView>({
    visible: false,
    x: 0,
    y: 0,
    text: '',
  });
  const [selectionBox, setSelectionBox] = useState<SelectionBoxView>({
    visible: false,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    count: 0,
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [playTelemetry, setPlayTelemetry] = useState<PlayTelemetryView>({
    pos: { x: 0, y: 0, z: 0 },
    speed: 0,
    grounded: true,
    climbing: false,
    liquidState: 'none',
    submerged: false,
    lives: 3,
    maxLives: 3,
    score: 0,
    elapsedTimeSec: 0,
    timerMode: 'countup',
    timerRemainingSec: 60,
    coinsCollected: 0,
    coinsTotal: 0,
    keysCollected: 0,
    keysTotal: 0,
    collectedKeys: [],
    inventory: [],
    selectedInventoryId: null,
    variables: [],
    activeMessage: null,
    interactPrompt: null,
    activeCheckpointName: null,
    damageFlash: false,
    currentLevelIndex: 0,
    totalLevels: 1,
    currentLevelName: 'Nivel 1',
    hasGoalInLevel: false,
    vehicleState: null,
    activeDialogue: null,
  });

  // Auth & Cloud Sync
  const [user, setUser] = useState<User | null>(null);
  const [activeCloudSceneId, setActiveCloudSceneId] = useState<string | null>(null);
  const [activeCloudSceneName, setActiveCloudSceneName] = useState<string | null>(null);

  // Modals
  const [newSceneOpen, setNewSceneOpen] = useState(false);
  const [vertexEditorUid, setVertexEditorUid] = useState<number | null>(null);
  const [textEditorUid, setTextEditorUid] = useState<number | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [globalRulesOpen, setGlobalRulesOpen] = useState(false);
  const [logicEditorOpen, setLogicEditorOpen] = useState(false);
  const [toolSearchOpen, setToolSearchOpen] = useState(false);
  const [toolJump, setToolJump] = useState<ToolEntry | null>(null);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [playInventoryOpen, setPlayInventoryOpen] = useState(false);
  const [recoveryRecord, setRecoveryRecord] = useState<AutoSaveRecord | null>(null);
  const [unsavedAction, setUnsavedAction] = useState<PendingUnsavedAction>(null);

  const addToast = useCallback(
    (type: ToastItem['type'], message: string) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync Tailwind dark class + Three.js engine theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveLocalTheme(theme);
    engineRef.current?.setTheme(theme);
  }, [theme]);

  // Mount Three.js SceneEngine once
  useEffect(() => {
    const container = viewportRef.current;
    if (!container) return;

    const initialDefaultUnit = loadLocalDefaultMeasureUnit();
    const initialMarkerScale2D = loadLocalMarkerScale2D();
    const initialTransformGizmoEnabled = loadLocalTransformGizmoEnabled();
    const initialTransformGizmoMode = loadLocalTransformGizmoMode();
    const engine = new SceneEngine(
      container,
      {
        onStateChange: (nextSnap) => setSnapshot(nextSnap),
        onMeasureLabelsChange: (labels) => setMeasureLabels(labels),
        onStickyNotesChange: (notes) => setStickyNotes(notes),
        onNoteCreated: (noteId) => {
          setRightNotesOpen(false);
          setEditingNoteId(noteId);
        },
        onUserSelection: () => setRightNotesOpen(false),
        onPlacementTagChange: (tag) =>
          setPlacementTag((prev) =>
            prev.visible === tag.visible &&
            prev.x === tag.x &&
            prev.y === tag.y &&
            prev.text === tag.text
              ? prev
              : tag
          ),
        onSelectionBoxChange: (box) =>
          setSelectionBox((prev) =>
            prev.visible === box.visible &&
            prev.x === box.x &&
            prev.y === box.y &&
            prev.width === box.width &&
            prev.height === box.height &&
            prev.count === box.count
              ? prev
              : box
          ),
        onPlayTelemetryChange: (tel) => setPlayTelemetry(tel),
        onToast: (type, msg) => addToast(type, msg),
      },
      loadLocalTheme(),
      initialDefaultUnit,
      initialDefaultUnit,
      initialMarkerScale2D,
      initialTransformGizmoEnabled,
      initialTransformGizmoMode
    );
    engineRef.current = engine;

    // Check IndexedDB autosave recovery
    autoGet().then((rec) => {
      if (rec && rec.j) {
        setRecoveryRecord(rec);
      }
    });

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (engine.hasUnsavedData()) {
        engine.autoGuardar();
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      engine.dispose();
      engineRef.current = null;
    };
  }, [addToast]);

  // Firebase Auth & connection health check
  useEffect(() => {
    testConnection().catch(() => {});
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const prefs = await ensureUserWorkspace(
            nextUser.uid,
            loadLocalTheme(),
            loadLocalShortcuts(),
            loadLocalDefaultMeasureUnit()
          );
          setTheme(prefs.theme);
          setShortcuts(prefs.shortcuts);
          saveLocalTheme(prefs.theme);
          saveLocalShortcuts(prefs.shortcuts);
          saveLocalDefaultMeasureUnit(prefs.defaultMeasureUnit);
          engineRef.current?.setDefaultMeasureUnit(
            prefs.defaultMeasureUnit,
            !engineRef.current.hasUnsavedData()
          );
        } catch {
          // Keep local preferences if workspace fetch fails transiently
        }
      } else {
        setActiveCloudSceneId(null);
        setActiveCloudSceneName(null);
      }
    });
    return () => unsub();
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      if (user) {
        saveUserPreferences(user.uid, { theme: next }).catch(() => {});
      }
      return next;
    });
  }, [user]);

  const handleSaveShortcuts = useCallback(
    (next: ShortcutMap) => {
      setShortcuts(next);
      saveLocalShortcuts(next);
      if (user) {
        saveUserPreferences(user.uid, { shortcuts: next }).catch(() => {});
      }
      addToast('success', 'Atajos de teclado actualizados.');
    },
    [addToast, user]
  );

  const handleSignInGoogle = useCallback(async () => {
    try {
      await signInWithGoogle();
      addToast('success', 'Sesión de Google iniciada.');
    } catch (err) {
      addToast(
        'error',
        err instanceof Error && err.message.includes('popup-closed')
          ? 'Se cerró la ventana de inicio de sesión.'
          : 'No se pudo iniciar sesión con Google.'
      );
    }
  }, [addToast]);

  const handleSignOutGoogle = useCallback(async () => {
    try {
      await signOutCloud();
      addToast('info', 'Sesión cerrada.');
    } catch {
      addToast('error', 'No se pudo cerrar la sesión.');
    }
  }, [addToast]);

  const triggerOpenJsonPicker = useCallback(async () => {
    const win = window as unknown as {
      showOpenFilePicker?: (opts: unknown) => Promise<{ getFile: () => Promise<File> }[]>;
    };
    if (win.showOpenFilePicker) {
      try {
        const [h] = await win.showOpenFilePicker({
          id: 'escenas3d',
          startIn: 'documents',
          multiple: false,
          types: [{ description: 'Escena (.json)', accept: { 'application/json': ['.json'] } }],
        });
        const f = await h.getFile();
        const ok = await engineRef.current?.abrirArchivo(f);
        if (ok) {
          setActiveCloudSceneId(null);
          setActiveCloudSceneName(null);
        }
        return;
      } catch (err: unknown) {
        if (err && typeof err === 'object' && 'name' in err && (err as { name: string }).name === 'AbortError') {
          return;
        }
      }
    }
    jsonInputRef.current?.click();
  }, []);

  const executeNewOrOpen = useCallback(
    (action: Exclude<PendingUnsavedAction, null>) => {
      if (action.type === 'new') {
        setNewSceneOpen(true);
      } else {
        triggerOpenJsonPicker();
      }
    },
    [triggerOpenJsonPicker]
  );

  const handleCreateNewScene = useCallback(
    (mode: WorkspaceMode, orientation: SheetOrientation) => {
      setNewSceneOpen(false);
      setRightNotesOpen(false);
      setEditingNoteId(null);
      setSelectionBox({ visible: false, x: 0, y: 0, width: 0, height: 0, count: 0 });
      engineRef.current?.limpiarEscena(mode, orientation);
      setActiveCloudSceneId(null);
      setActiveCloudSceneName(null);
    },
    []
  );

  const requestNewScene = useCallback(() => {
    if (engineRef.current?.hasUnsavedData()) {
      setUnsavedAction({ type: 'new' });
    } else {
      executeNewOrOpen({ type: 'new' });
    }
  }, [executeNewOrOpen]);

  const requestOpenScene = useCallback(() => {
    if (engineRef.current?.hasUnsavedData()) {
      setUnsavedAction({ type: 'open' });
    } else {
      executeNewOrOpen({ type: 'open' });
    }
  }, [executeNewOrOpen]);

  const handleQuickCloudSave = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (!user) {
      setCloudOpen(true);
      return;
    }
    if (activeCloudSceneId && activeCloudSceneName) {
      try {
        await saveCloudScene(
          user.uid,
          activeCloudSceneName,
          engine.toSerializedScene(),
          activeCloudSceneId
        );
        addToast('success', `Escena «${activeCloudSceneName}» actualizada en la nube.`);
      } catch (err) {
        addToast(
          'error',
          err instanceof Error ? err.message : 'No se pudo actualizar en la nube.'
        );
      }
    } else {
      setCloudOpen(true);
    }
  }, [activeCloudSceneId, activeCloudSceneName, addToast, user]);

  const handleToggleSnapCycle = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const is2D = engine.getSnapshot().workspaceMode === '2d';
    const opts = is2D ? SNAP_OPTIONS_2D : SNAP_OPTIONS;
    const idx = opts.findIndex((o) => Math.abs(o.value - snapshot.paso) < 1e-6);
    const next = opts[(idx + 1) % opts.length];
    engine.setSnap(next.value);
    addToast('info', next.value ? `Salto de cuadrícula: ${next.label}` : 'Salto libre');
  }, [addToast, snapshot.paso]);

  const handleExportPdf = useCallback(
    (fileName?: string) => {
      const baseName =
        fileName ||
        activeCloudSceneName ||
        (snapshot.workspaceMode === '2d' ? 'hojas_a4' : 'plano_a4');
      void engineRef.current?.exportarPDF(baseName);
    },
    [activeCloudSceneName, snapshot.workspaceMode]
  );

  const handleChangeMeasureUnit = useCallback((unit: MeasureUnit) => {
    saveLocalMeasureUnit(unit);
    engineRef.current?.setMeasureUnit(unit);
  }, []);

  const handleChangeMarkerScale2D = useCallback((scale: number) => {
    saveLocalMarkerScale2D(scale);
    engineRef.current?.setMarkerScale2D(scale);
  }, []);

  const handleSetTransformGizmoEnabled = useCallback((enabled: boolean) => {
    saveLocalTransformGizmoEnabled(enabled);
    engineRef.current?.setTransformGizmoEnabled(enabled);
  }, []);

  const handleChangeTransformGizmoMode = useCallback((mode: TransformGizmoMode) => {
    saveLocalTransformGizmoMode(mode);
    engineRef.current?.setTransformGizmoMode(mode);
  }, []);

  const handleChangeDefaultMeasureUnit = useCallback(
    (unit: DefaultMeasureUnit) => {
      saveLocalDefaultMeasureUnit(unit);
      engineRef.current?.setDefaultMeasureUnit(unit, true);
      if (user) {
        saveUserPreferences(user.uid, { defaultMeasureUnit: unit }).catch(() => {});
      }
      addToast('success', `Unidad por defecto para nuevos proyectos: ${unit}.`);
    },
    [addToast, user]
  );

  const handleOpenNotesPanel = useCallback(() => {
    if (!panelsOpen) {
      setPanelsOpen(true);
      setRightNotesOpen(true);
    } else {
      setRightNotesOpen((prev) => !prev);
    }
  }, [panelsOpen]);

  const closeVertexEditor = useCallback(() => setVertexEditorUid(null), []);
  const closeTextEditor = useCallback(() => setTextEditorUid(null), []);
  const closeShortcuts = useCallback(() => setShortcutsOpen(false), []);
  const closeCloud = useCallback(() => setCloudOpen(false), []);
  const closeNewScene = useCallback(() => setNewSceneOpen(false), []);
  const closeSave = useCallback(() => setSaveOpen(false), []);

  // Global keyboard handler (Walk/Fly controls, Orbit nudging, Custom shortcuts)
  const anyModalOpen =
    newSceneOpen ||
    vertexEditorUid !== null ||
    textEditorUid !== null ||
    shortcutsOpen ||
    logicEditorOpen ||
    toolSearchOpen ||
    cloudOpen ||
    saveOpen ||
    recoveryRecord !== null ||
    unsavedAction !== null;

  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const shortcutsRef = useRef(shortcuts);
  shortcutsRef.current = shortcuts;
  const anyModalOpenRef = useRef(anyModalOpen);
  anyModalOpenRef.current = anyModalOpen;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      if (engineRef.current?.isPlayModeActive() || anyModalOpenRef.current) return;
      setToolSearchOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const editingNoteIdRef = useRef(editingNoteId);
  editingNoteIdRef.current = editingNoteId;
  const rightNotesOpenRef = useRef(rightNotesOpen);
  rightNotesOpenRef.current = rightNotesOpen;
  const handleToggleSnapCycleRef = useRef(handleToggleSnapCycle);
  handleToggleSnapCycleRef.current = handleToggleSnapCycle;
  const handleToggleThemeRef = useRef(handleToggleTheme);
  handleToggleThemeRef.current = handleToggleTheme;
  const requestNewSceneRef = useRef(requestNewScene);
  requestNewSceneRef.current = requestNewScene;
  const requestOpenSceneRef = useRef(requestOpenScene);
  requestOpenSceneRef.current = requestOpenScene;

  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const actionHandlers: Record<ShortcutActionId, () => void> = {
      newScene: () => requestNewSceneRef.current(),
      openScene: () => requestOpenSceneRef.current(),
      saveScene: () => setSaveOpen(true),
      capturePng: () => engineRef.current?.capturarPNG(),
      cloudSync: () => setCloudOpen(true),
      undo: () => engineRef.current?.deshacer(),
      redo: () => engineRef.current?.rehacer(),
      duplicate: () => engineRef.current?.duplicateActive(),
      delete: () => engineRef.current?.deleteActive(),
      groupSelected: () => {
        if (engineRef.current && snapshotRef.current.markedUids.length >= 2) {
          engineRef.current.agrupar('');
        }
      },
      ungroupSelected: () => engineRef.current?.desagrupar(),
      toggleLock: () => engineRef.current?.toggleSelectedLock(),
      placeOnFloor: () => engineRef.current?.apoyarEnPiso(),
      viewPerspective: () => engineRef.current?.vista('p'),
      viewTop: () => engineRef.current?.vista('t'),
      viewFront: () => engineRef.current?.vista('f'),
      viewLeft: () => engineRef.current?.vista('l'),
      modeOrbit: () => engineRef.current?.setCameraMode('o'),
      modeWalk: () => engineRef.current?.setCameraMode('c'),
      modeFly: () => engineRef.current?.setCameraMode('v'),
      toggleMeasure: () => engineRef.current?.alternarMedicion(false),
      toggleMeasureFlat: () => engineRef.current?.alternarMedicion(true),
      toggleMeasureCota: () => engineRef.current?.alternarMedicionCota(),
      toggleMeasureAngle: () => engineRef.current?.alternarMedicionAngulo(),
      toggleSnap: () => handleToggleSnapCycleRef.current(),
      toggleVertexSnap: () => engineRef.current?.toggleVertexSnap(),
      toggleTheme: () => handleToggleThemeRef.current(),
      togglePanels: () => setPanelsOpen((p) => !p),
      openShortcuts: () => setShortcutsOpen(true),
    };

    const mapMoveKey = (e: KeyboardEvent): string | null => {
      if (e.ctrlKey || e.metaKey || e.altKey) return null;
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') return 'w';
      if (k === 's' || k === 'arrowdown') return 's';
      if (k === 'a' || k === 'arrowleft') return 'a';
      if (k === 'd' || k === 'arrowright') return 'd';
      if ((k === 'r' || k === 'pageup') && !snapshotRef.current.meshEdit?.active) return 'up';
      if ((k === 'f' || k === 'pagedown') && !snapshotRef.current.meshEdit?.active) return 'dn';
      if (e.key === 'Shift') return 'sh';
      return null;
    };

    const mapOrbitArrow = (key: string): string | null => {
      if (key === 'ArrowUp') return 'up';
      if (key === 'ArrowDown') return 'dn';
      if (key === 'ArrowLeft') return 'lt';
      if (key === 'ArrowRight') return 'rt';
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      const snap = snapshotRef.current;
      if (!engine || anyModalOpenRef.current || isTypingTarget(e.target)) return;

      // Play Mode controls take complete priority over Editor shortcuts
      if (snap.playMode.active || engine.isPlayModeActive()) {
        const lower = e.key.toLowerCase();
        const activeIntro = snap.playMode.intro;
        if (activeIntro?.active) {
          if (e.key === 'Escape' && !e.repeat) {
            e.preventDefault();
            engine.skipPlayIntro();
            return;
          }
          if (
            (e.code === 'Space' || e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') &&
            !e.repeat &&
            !e.ctrlKey &&
            !e.metaKey
          ) {
            e.preventDefault();
            soundEngine.unlock();
            engine.advancePlayIntro();
            return;
          }
          if (lower === 'p' && !e.repeat && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            engine.togglePlayIntroPause();
            return;
          }
          e.preventDefault();
          return;
        }
        const activeDialogue = snap.playMode.activeDialogue;
        if (activeDialogue && !snap.playMode.paused && !snap.playMode.gameOver && !snap.playMode.victory) {
          if (e.key === 'Escape' && !e.repeat) {
            e.preventDefault();
            engine.closePlayDialogue();
            return;
          }
          if ((lower === 'e' || e.key === 'Enter' || e.code === 'Space' || e.key === ' ') && !e.repeat && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            soundEngine.unlock();
            if (activeDialogue.choices.length === 0) {
              engine.advancePlayDialogue();
            }
            return;
          }
          if (/^[1-9]$/.test(e.key) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            const idx = Number(e.key) - 1;
            const choice = activeDialogue.choices[idx];
            if (choice) {
              soundEngine.unlock();
              engine.choosePlayDialogueOption(choice.id);
            }
            return;
          }
          if (
            lower === 'w' || lower === 'a' || lower === 's' || lower === 'd' ||
            e.key.startsWith('Arrow') || lower === 'f' || lower === 'q' || lower === 'i' || lower === 'r'
          ) {
            e.preventDefault();
            return;
          }
        }
        const activeOrderMenu = snap.playMode.rts?.orderMenu;
        if (activeOrderMenu?.open && !snap.playMode.paused && !snap.playMode.gameOver && !snap.playMode.victory) {
          if (e.key === 'Escape' && !e.repeat) {
            e.preventDefault();
            engine.closePlayRtsOrderMenu();
            return;
          }
          if (lower === 'o' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            engine.closePlayRtsOrderMenu();
            return;
          }
          if (/^[1-4]$/.test(e.key) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            soundEngine.unlock();
            const orders = ['gather', 'build', 'follow', 'defend'] as const;
            const chosen = orders[Number(e.key) - 1];
            if (chosen) engine.issuePlayRtsOrder(chosen);
            return;
          }
          if (
            lower === 'w' || lower === 'a' || lower === 's' || lower === 'd' ||
            e.key.startsWith('Arrow') || lower === 'f' || lower === 'q' || lower === 'i' || lower === 'r' || lower === 'b'
          ) {
            e.preventDefault();
            return;
          }
        }
        const activeTrainingPanel = snap.playMode.rts?.trainingPanel;
        if (activeTrainingPanel?.open && !snap.playMode.paused && !snap.playMode.gameOver && !snap.playMode.victory) {
          if (e.key === 'Escape' && !e.repeat) {
            e.preventDefault();
            engine.closePlayRtsTraining();
            return;
          }
          if (
            lower === 'w' || lower === 'a' || lower === 's' || lower === 'd' ||
            e.key.startsWith('Arrow') || lower === 'f' || lower === 'q' || lower === 'i' || lower === 'r' || lower === 'b' || lower === 'o'
          ) {
            e.preventDefault();
            return;
          }
        }
        if (e.code === 'Space' || e.key === ' ') {
          e.preventDefault();
          soundEngine.unlock();
          if (
            document.activeElement instanceof HTMLButtonElement &&
            document.activeElement !== document.body
          ) {
            document.activeElement.blur();
          }
          engine.setMoveKey('sp', true);
          if (!e.repeat) engine.triggerPlayJump();
          return;
        }
        if (lower === 'w' || e.key === 'ArrowUp') {
          e.preventDefault();
          soundEngine.unlock();
          engine.setMoveKey('w', true);
          return;
        }
        if (lower === 's' || e.key === 'ArrowDown') {
          e.preventDefault();
          soundEngine.unlock();
          engine.setMoveKey('s', true);
          return;
        }
        if (lower === 'a' || e.key === 'ArrowLeft') {
          e.preventDefault();
          soundEngine.unlock();
          engine.setMoveKey('a', true);
          return;
        }
        if (lower === 'd' || e.key === 'ArrowRight') {
          e.preventDefault();
          soundEngine.unlock();
          engine.setMoveKey('d', true);
          return;
        }
        if (e.key === 'Shift') {
          engine.setMoveKey('sh', true);
          return;
        }
        if (lower === 'f' && !e.repeat && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          soundEngine.unlock();
          engine.triggerPlayPush();
          return;
        }
        if (lower === 'e' && !e.repeat && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          soundEngine.unlock();
          engine.triggerPlayInteract();
          return;
        }
        if (lower === 'm' && !e.repeat && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          soundEngine.unlock();
          engine.toggleSoundMuted();
          return;
        }
        if ((lower === 'c' || lower === 'v') && !e.repeat && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          engine.togglePlayPerspective();
          return;
        }
        if (lower === 'p' && !e.repeat && !e.ctrlKey && !e.metaKey) {
          if (!snap.playMode.gameOver && !snap.playMode.victory) {
            e.preventDefault();
            engine.togglePlayPause();
          }
          return;
        }
        if (lower === 'b' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          soundEngine.unlock();
          engine.togglePlayBuildMode();
          return;
        }
        if (lower === 'o' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          soundEngine.unlock();
          if (snap.playMode.rts?.orderMenu?.open) {
            engine.closePlayRtsOrderMenu();
          } else {
            engine.openPlayRtsOrderMenu('all');
          }
          return;
        }
        if (lower === 'r' && !e.repeat && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          if (snap.playMode.rts?.buildMode.active) {
            engine.rotatePlayBuilding(45);
          } else {
            engine.restartPlayMode();
          }
          return;
        }
        if (lower === 'i' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          setPlayInventoryOpen((prev) => !prev);
          return;
        }
        if (lower === 'q' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          soundEngine.unlock();
          engine.dropPlayInventoryItem();
          return;
        }
        if (
          /^[1-9]$/.test(e.key) &&
          !e.repeat &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey
        ) {
          e.preventDefault();
          if (snap.playMode.rts?.buildMode.active) {
            const buildingOrder = ['casa', 'muro', 'torre', 'molino', 'cuartel', 'centro'] as const;
            const bId = buildingOrder[Number(e.key) - 1];
            if (bId) engine.selectPlayBuilding(bId);
          } else {
            engine.selectPlayInventorySlot(Number(e.key) - 1);
          }
          return;
        }
        if (
          e.key === 'Escape' &&
          !snap.playMode.pointerLocked &&
          !snap.playMode.gameOver &&
          !snap.playMode.victory
        ) {
          e.preventDefault();
          if (snap.playMode.rts?.buildMode.active) {
            engine.togglePlayBuildMode(false);
          } else {
            engine.togglePlayPause();
          }
          return;
        }
        return;
      }

      // Walk / Fly camera controls take priority on navigation keys
      if (snap.cameraMode !== 'o') {
        const mv = mapMoveKey(e);
        if (mv) {
          e.preventDefault();
          engine.setMoveKey(mv, true);
          return;
        }
      }

      if (e.key === 'Escape') {
        if (editingNoteIdRef.current) {
          setEditingNoteId(null);
          return;
        }
        if (rightNotesOpenRef.current) {
          setRightNotesOpen(false);
          return;
        }
        if (snap.meshEdit?.active) {
          if (engine.cancelMeshEditDrawEdgeIfAny()) return;
          if (engine.cancelActiveMeshEditDragIfAny()) return;
          engine.exitMeshEditMode(true);
          return;
        }
        if (snap.noteMode) {
          engine.cancelNoteMode();
          return;
        }
        if (snap.relocatingMeasureVertex) {
          engine.cancelRelocateMeasureVertex();
          return;
        }
        if (snap.pendingPlacement) {
          engine.cancelarColocacion();
          return;
        }
        if (snap.placingPlaySpawn) {
          engine.cancelPlacePlaySpawn();
          return;
        }
        if (snap.placingPlayCheckpoint) {
          engine.cancelPlacePlayCheckpoint();
          return;
        }
        if (snap.placingPlayGoal) {
          engine.cancelPlacePlayGoal();
          return;
        }
        if (snap.placingNpcWaypointUid !== null && snap.placingNpcWaypointUid !== undefined) {
          engine.cancelPlaceNpcWaypoint();
          return;
        }
        if (snap.marqueeMode) {
          engine.setMarqueeMode(false);
          return;
        }
        if (snap.segmentMode) {
          engine.cancelSegmentMode();
          return;
        }
        if (snap.measureHasStart) {
          engine.cancelarPuntoMedicion();
          return;
        }
        if (snap.measureMode) {
          engine.terminarMedicion();
          return;
        }
        if (snap.selectedMeasureId) {
          engine.selectMeasure(null);
          return;
        }
        if (snap.selectedNoteId) {
          engine.selectNote(null);
          return;
        }
        if (snap.markedUids.length) {
          engine.clearMarked();
          return;
        }
        if (snap.selectedUid !== null || snap.selectedGroupId !== null) {
          engine.elegir(null);
          return;
        }
      }

      if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (snap.meshEdit?.active) {
          e.preventDefault();
          engine.exitMeshEditMode(true);
          return;
        }
        if (
          snap.workspaceMode === '3d' &&
          snap.selectedObject &&
          !snap.selectedObject.lk &&
          !snap.selectedObject.groupLocked &&
          !SHAPE_DEFS[snap.selectedObject.tipo]?.is2D &&
          !snap.selectedObject.npc?.enabled &&
          snap.selectedObject.tipo !== 'Punto' &&
          snap.selectedObject.tipo !== 'Segmento'
        ) {
          e.preventDefault();
          engine.enterMeshEditMode();
          return;
        }
      }

      if (snap.meshEdit?.active) {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          if (e.key === '1') {
            e.preventDefault();
            engine.setMeshEditSubMode('vertex');
            return;
          }
          if (e.key === '2') {
            e.preventDefault();
            engine.setMeshEditSubMode('edge');
            return;
          }
          if (e.key === '3') {
            e.preventDefault();
            engine.setMeshEditSubMode('face');
            return;
          }
          if (e.key.toLowerCase() === 'x') {
            e.preventDefault();
            engine.toggleMeshEditXRay();
            return;
          }
          if (e.key.toLowerCase() === 'k') {
            e.preventDefault();
            engine.toggleMeshEditDrawEdge();
            return;
          }
          if (e.key.toLowerCase() === 'f') {
            e.preventDefault();
            engine.createMeshEditFace();
            return;
          }
          if (e.key.toLowerCase() === 'j') {
            e.preventDefault();
            engine.connectMeshEditEdge();
            return;
          }
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
          e.preventDefault();
          engine.selectAllMeshEdit();
          return;
        }
      }

      // Alt + arrow keys nudge selection in any 3D/2D camera mode; plain arrows pan Orbit view
      if (!e.ctrlKey && !e.metaKey) {
        const orbitArrow = mapOrbitArrow(e.key);
        if (orbitArrow) {
          if (e.altKey) {
            const hasTarget =
              snap.selectedUid !== null ||
              snap.selectedGroupId !== null ||
              snap.markedUids.length > 0;
            if (hasTarget) {
              e.preventDefault();
              const step = e.shiftKey ? 0.05 : snap.paso || 0.1;
              const dx =
                e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
              const dy =
                e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0;
              engine.nudgeSelection(dx, dy);
              return;
            }
          } else if (snap.cameraMode === 'o') {
            e.preventDefault();
            engine.setOrbitPanKey(orbitArrow, true);
            if (e.shiftKey) engine.setOrbitPanKey('sh', true);
            return;
          }
        } else if (snap.cameraMode === 'o' && e.key === 'Shift') {
          engine.setOrbitPanKey('sh', true);
        }
      }

      // Match custom user shortcuts
      const activeShortcuts = shortcutsRef.current;
      for (const actionId of Object.keys(DEFAULT_SHORTCUTS) as ShortcutActionId[]) {
        const combo = activeShortcuts[actionId];
        if (combo && matchesCombo(e, combo)) {
          e.preventDefault();
          actionHandlers[actionId]();
          return;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      if (snapshotRef.current.playMode.active || engine.isPlayModeActive()) {
        const lower = e.key.toLowerCase();
        if (e.code === 'Space' || e.key === ' ') engine.setMoveKey('sp', false);
        else if (lower === 'w' || e.key === 'ArrowUp') engine.setMoveKey('w', false);
        else if (lower === 's' || e.key === 'ArrowDown') engine.setMoveKey('s', false);
        else if (lower === 'a' || e.key === 'ArrowLeft') engine.setMoveKey('a', false);
        else if (lower === 'd' || e.key === 'ArrowRight') engine.setMoveKey('d', false);
        else if (e.key === 'Shift') engine.setMoveKey('sh', false);
        return;
      }
      const mv = mapMoveKey(e);
      if (mv) engine.setMoveKey(mv, false);
      const orbitArrow = mapOrbitArrow(e.key);
      if (orbitArrow) engine.setOrbitPanKey(orbitArrow, false);
      if (e.key === 'Shift') engine.setOrbitPanKey('sh', false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    if (anyModalOpen || snapshot.cameraMode !== 'o' || snapshot.playMode.active) {
      engineRef.current?.clearOrbitPanKeys();
    }
    if (anyModalOpen || (snapshot.cameraMode === 'o' && !snapshot.playMode.active)) {
      engineRef.current?.clearMoveKeys();
    }
    if (!snapshot.playMode.active) {
      setPlayInventoryOpen(false);
    }
  }, [anyModalOpen, snapshot.cameraMode, snapshot.playMode.active]);

  const engine = engineRef.current;

  const hasGizmoTarget = (() => {
    if (snapshot.markedUids.length >= 2) {
      return !snapshot.markedUids.some((uid) => {
        const obj = snapshot.objects.find((o) => o.uid === uid);
        return !obj || obj.lk || obj.groupLocked;
      });
    }
    if (snapshot.selectedGroup) {
      return !snapshot.selectedGroup.lk && !snapshot.selectedGroup.anyMemberLocked;
    }
    if (snapshot.selectedObject) {
      return !snapshot.selectedObject.lk && !snapshot.selectedObject.groupLocked;
    }
    return false;
  })();

  const canEnterMeshEdit =
    snapshot.workspaceMode === '3d' &&
    !snapshot.meshEdit?.active &&
    !snapshot.selectedGroup &&
    snapshot.markedUids.length < 2 &&
    !!snapshot.selectedObject &&
    !snapshot.selectedObject.lk &&
    !snapshot.selectedObject.groupLocked &&
    !SHAPE_DEFS[snapshot.selectedObject.tipo]?.is2D &&
    !snapshot.selectedObject.npc?.enabled &&
    snapshot.selectedObject.tipo !== 'Punto' &&
    snapshot.selectedObject.tipo !== 'Segmento';

  const globalRulesCount =
    snapshot.objects.reduce(
      (acc, o) =>
        acc +
        (o.triggers?.length || 0) +
        (o.npc?.enabled ? 1 : 0) +
        (o.collectible ? 1 : 0) +
        (o.motion && o.motion.mode !== 'none' ? 1 : 0),
      0
    ) +
    snapshot.groups.reduce(
      (acc, g) =>
        acc +
        (g.triggers?.length || 0) +
        (g.collectible ? 1 : 0) +
        (g.motion && g.motion.mode !== 'none' ? 1 : 0),
      0
    ) +
    (snapshot.playHud.quests?.length || 0) +
    (snapshot.playHud.variables?.length || 0);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-zinc-100 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <MenuBar
        snapshot={snapshot}
        theme={theme}
        shortcuts={shortcuts}
        panelsOpen={panelsOpen}
        user={user}
        activeCloudSceneName={activeCloudSceneName}
        onNewScene={requestNewScene}
        onOpenFilePicker={requestOpenScene}
        onOpenSaveModal={() => setSaveOpen(true)}
        onExportPdf={() => handleExportPdf()}
        onCapturePng={() => engineRef.current?.capturarPNG()}
        onOpenCloudModal={() => setCloudOpen(true)}
        onQuickCloudSave={handleQuickCloudSave}
        onSignInGoogle={handleSignInGoogle}
        onSignOutGoogle={handleSignOutGoogle}
        onUndo={() => engineRef.current?.deshacer()}
        onRedo={() => engineRef.current?.rehacer()}
        onDuplicate={() => engineRef.current?.duplicateActive()}
        onDelete={() => engineRef.current?.deleteActive()}
        onGroupSelected={() => {
          if (snapshot.markedUids.length >= 2) engineRef.current?.agrupar('');
        }}
        onUngroup={() => engineRef.current?.desagrupar()}
        onToggleLock={() => engineRef.current?.toggleSelectedLock()}
        onPlaceOnFloor={() => engineRef.current?.apoyarEnPiso()}
        onOpenShortcutsModal={() => setShortcutsOpen(true)}
        onAddPrimitive={(t) => engineRef.current?.startPlacePrimitive(t)}
        onStartSegmentMode={() => engineRef.current?.startSegmentMode()}
        onConnectMarkedPuntos={() => engineRef.current?.connectMarkedPuntos()}
        onAutocomplete={() => engineRef.current?.autocompleteFromPointsAndSegments()}
        onOpenObjImport={() => objInputRef.current?.click()}
        onViewPreset={(v) => engineRef.current?.vista(v)}
        onCameraMode={(m) => engineRef.current?.setCameraMode(m)}
        onWalkHere={() => engineRef.current?.walkHere()}
        onToggleTheme={handleToggleTheme}
        onTogglePanels={() => setPanelsOpen((p) => !p)}
        onToggleMeasure={() => engineRef.current?.alternarMedicion(false)}
        onToggleMeasureParallel={() => engineRef.current?.alternarMedicion(true)}
        onToggleMeasureCota={() => engineRef.current?.alternarMedicionCota()}
        onToggleMeasureAngle={() => engineRef.current?.alternarMedicionAngulo()}
        onChangeMeasureUnit={handleChangeMeasureUnit}
        onChangeDefaultMeasureUnit={handleChangeDefaultMeasureUnit}
        onChangeMarkerScale2D={handleChangeMarkerScale2D}
        onCancelMeasurePoint={() => engineRef.current?.cancelarPuntoMedicion()}
        onClearMeasures={() => engineRef.current?.borrarMediciones()}
        onChangeSnap={(v) => engineRef.current?.setSnap(v)}
        onToggleVertexSnap={() => engineRef.current?.toggleVertexSnap()}
        onSetTransformGizmoEnabled={handleSetTransformGizmoEnabled}
        onChangeTransformGizmoMode={handleChangeTransformGizmoMode}
        onSetAllCollisions={(col) => engineRef.current?.setAllCollisions(col)}
        onChangeSunElevation={(deg, commit) =>
          engineRef.current?.setSunElevation(deg, commit)
        }
        onChangeSunAzimuth={(deg, commit) =>
          engineRef.current?.setSunAzimuth(deg, commit)
        }
        onSetShowSunGuide={(show) => engineRef.current?.setShowSunGuide(show)}
        onSetAllShadows={(en) => engineRef.current?.setAllShadows(en)}
        onSetAllSunRays={(en) => engineRef.current?.setAllSunRays(en)}
        onApplySkyPreset={(preset) => engineRef.current?.applySkyPreset(preset)}
        onSetEnvironment={(patch, commit) =>
          engineRef.current?.setEnvironment(patch, commit)
        }
        onToggleMarqueeMode={() => engineRef.current?.toggleMarqueeMode()}
        onToggleNoteMode={() => engineRef.current?.alternarModoNota()}
        onToggleNotesVisible={() =>
          engineRef.current?.setNotesVisible(!snapshot.notesVisible)
        }
        rightNotesOpen={rightNotesOpen}
        onOpenNotesPanel={handleOpenNotesPanel}
        onStartPlay={() => engineRef.current?.startPlayMode()}
        onStopPlay={() => engineRef.current?.stopPlayMode()}
        onTogglePlayPause={() => engineRef.current?.togglePlayPause()}
        onRestartPlay={() => engineRef.current?.restartPlayMode()}
        onSetPlayPerspective={(p) => engineRef.current?.setPlayPerspective(p)}
        onSetPlayGravity={(en) => engineRef.current?.setPlayGravityEnabled(en)}
        onSetPlayCollideAll={(all) =>
          engineRef.current?.setPlayCollideAllSolids(all)
        }
        onTogglePlacePlaySpawn={() => engineRef.current?.togglePlacePlaySpawn()}
        onClearPlaySpawn={() => engineRef.current?.clearPlaySpawn()}
        onTogglePlacePlayCheckpoint={() =>
          engineRef.current?.togglePlacePlayCheckpoint()
        }
        onClearPlayCheckpoints={() => engineRef.current?.clearPlayCheckpoints()}
        onTogglePlacePlayGoal={() => engineRef.current?.togglePlacePlayGoal()}
        onClearPlayGoal={() => engineRef.current?.clearPlayGoal()}
        onOpenGlobalRules={() => setGlobalRulesOpen(true)}
      />

      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {panelsOpen && !snapshot.playMode.active && (
          <LeftPanel
            jumpTo={toolJump}
            jumpDone={() => setToolJump(null)}
            onOpenSearch={() => setToolSearchOpen(true)}
            onOpenLogic={() => setLogicEditorOpen(true)}
            onOpenRules={() => setGlobalRulesOpen(true)}
            snapshot={snapshot}
            onChangeDim={(ax, v) => engineRef.current?.setDimension(ax, v)}
            onChangeSheetOrientation={(ori) =>
              engineRef.current?.setSheetOrientation(ori)
            }
            onChangeMarkerScale2D={handleChangeMarkerScale2D}
            onAddPrimitive={(t) => engineRef.current?.startPlacePrimitive(t)}
            onAddTriggerZone={() => engineRef.current?.addTriggerZone()}
            onAddCollectible={(kind) => engineRef.current?.addCollectible(kind)}
            onAddVehicle={(kind) => engineRef.current?.startPlaceVehicle(kind)}
            onAddNpc={(preset) => engineRef.current?.startPlaceNpc(preset)}
            onAddNpcRole={(role) => engineRef.current?.startPlaceNpcRole(role)}
            onAddPuzzle={(kind) => engineRef.current?.startPlacePuzzle(kind)}
            onAddResourceNode={(rt) => engineRef.current?.startPlaceResourceNode(rt)}
            onAddRtsStarterKit={() => engineRef.current?.addRtsStarterKit()}
            onAddRtsUnit={(kind) => engineRef.current?.addRtsUnitNpc(kind)}
            onSetShowTriggerLinks={(enabled) => engineRef.current?.setShowTriggerLinks(enabled)}
            onValidateGameSetup={() => engineRef.current?.validateGameSetup()}
            onAddPuntoCoords={(coords) =>
              engineRef.current?.addPunto(coords, { select: true, commit: true })
            }
            onStartSegmentMode={() => engineRef.current?.startSegmentMode()}
            onConnectMarkedPuntos={() => engineRef.current?.connectMarkedPuntos()}
            onAutocomplete={() => engineRef.current?.autocompleteFromPointsAndSegments()}
            onImportObj={(files) => engineRef.current?.importObjFiles(files)}
            onSelectObject={(uid) => engineRef.current?.selectByUid(uid)}
            onSelectGroup={(gid) => engineRef.current?.selectGroupById(gid)}
            onToggleObjectHidden={(uid) => engineRef.current?.toggleObjectHidden(uid)}
            onToggleGroupHidden={(gid) => engineRef.current?.toggleGroupHidden(gid)}
            onToggleGroupLock={(gid) => engineRef.current?.toggleGroupLockById(gid)}
            onSoloGroupLayer={(gid) => engineRef.current?.soloGroupLayer(gid)}
            onShowAllObjects={() => engineRef.current?.showAllEditorObjects()}
            onSetSectionCut={(enabled, cutZ) => engineRef.current?.setSectionCut(enabled, cutZ)}
            onSetPerformanceMode={(enabled) => engineRef.current?.setPerformanceMode(enabled)}
            onSetTerrainEnabled={(enabled) => engineRef.current?.setTerrainEnabled(enabled)}
            onApplyTerrainPreset={(preset) => engineRef.current?.applyTerrainPreset(preset)}
            onUpdateTerrainConfig={(patch, commit) => engineRef.current?.updateTerrainConfig(patch, commit)}
            onSetTerrainTextureImage={(file) => engineRef.current?.setTerrainTextureImage(file)}
            onClearTerrainTextureImage={() => engineRef.current?.clearTerrainTextureImage()}
            onSetTerrainBrush={(mode, radius, strength) =>
              engineRef.current?.setTerrainBrush(mode, radius, strength)
            }
            onClearTerrainSculpt={() => engineRef.current?.clearTerrainSculpt()}
            onResetTerrainFlat={() => engineRef.current?.resetTerrainFlat()}
            onAddFloorPlaneObject={() => engineRef.current?.addFloorPlaneObject()}
            onSetFloorGuidesEnabled={(enabled) =>
              engineRef.current?.setFloorGuidesEnabled(enabled)
            }
            onSetFloorGuidesOptions={(patch) =>
              engineRef.current?.setFloorGuidesOptions(patch)
            }
            onApplyFloorGuidePreset={(preset) =>
              engineRef.current?.applyFloorGuidePreset(preset)
            }
            onAddFloorGuideZone={(shape) =>
              engineRef.current?.addFloorGuideZone(shape)
            }
            onSelectFloorGuideZone={(id) =>
              engineRef.current?.selectFloorGuideZone(id)
            }
            onUpdateFloorGuideZone={(id, patch, commit) =>
              engineRef.current?.updateFloorGuideZone(id, patch, commit)
            }
            onDuplicateFloorGuideZone={(id) =>
              engineRef.current?.duplicateFloorGuideZone(id)
            }
            onRemoveFloorGuideZone={(id) =>
              engineRef.current?.removeFloorGuideZone(id)
            }
            onClearFloorGuideZones={() =>
              engineRef.current?.clearFloorGuideZones()
            }
            onCenterSelectedInFloorGuide={(id) =>
              engineRef.current?.centerSelectedObjectInFloorGuide(id)
            }
            onToggleMarked={(uid, chk) => engineRef.current?.toggleMarked(uid, chk)}
            onClearMarked={() => engineRef.current?.clearMarked()}
            onToggleMarqueeMode={() => engineRef.current?.toggleMarqueeMode()}
            onGroupMarked={(name) => engineRef.current?.agrupar(name) ?? false}
            onDuplicateMarked={() => engineRef.current?.duplicarMarcados()}
            onDeleteMarked={() => engineRef.current?.eliminarMarcados()}
            onCameraMode={(m) => engineRef.current?.setCameraMode(m)}
            onWalkHere={() => engineRef.current?.walkHere()}
            onTogglePlacePlaySpawn={() => engineRef.current?.togglePlacePlaySpawn()}
            onClearPlaySpawn={() => engineRef.current?.clearPlaySpawn()}
            onTogglePlacePlayCheckpoint={() =>
              engineRef.current?.togglePlacePlayCheckpoint()
            }
            onRemovePlayCheckpoint={(id) =>
              engineRef.current?.removePlayCheckpoint(id)
            }
            onClearPlayCheckpoints={() =>
              engineRef.current?.clearPlayCheckpoints()
            }
            onTogglePlacePlayGoal={() => engineRef.current?.togglePlacePlayGoal()}
            onClearPlayGoal={() => engineRef.current?.clearPlayGoal()}
            onSetPlayMaxLives={(lives) =>
              engineRef.current?.setPlayMaxLives(lives)
            }
            onSetPlayAvatar={(patch) =>
              engineRef.current?.setPlayAvatarConfig(patch)
            }
            onImportCustomPlayAvatar={(files) =>
              engineRef.current?.importCustomPlayAvatar(files)
            }
            onClearCustomPlayAvatar={() =>
              engineRef.current?.clearCustomPlayAvatar()
            }
            onSetPlayHud={(patch) => engineRef.current?.setPlayHud(patch)}
            onSetSoundSettings={(patch) => engineRef.current?.setSoundSettings(patch)}
            onAddPlayVariable={() => engineRef.current?.addPlayVariable()}
            onUpdatePlayVariable={(id, patch) =>
              engineRef.current?.updatePlayVariable(id, patch)
            }
            onRemovePlayVariable={(id) =>
              engineRef.current?.removePlayVariable(id)
            }
            onAddPlayQuest={() => engineRef.current?.addPlayQuest()}
            onUpdatePlayQuest={(id, patch) =>
              engineRef.current?.updatePlayQuest(id, patch)
            }
            onRemovePlayQuest={(id) => engineRef.current?.removePlayQuest(id)}
            onStartPlay={() => engineRef.current?.startPlayMode()}
            onStartPlayFromLevel={() =>
              engineRef.current?.startPlayMode(snapshot.activeLevelIndex)
            }
            onSetAllCollisions={(col) => engineRef.current?.setAllCollisions(col)}
            onChangeSunElevation={(deg, commit) =>
              engineRef.current?.setSunElevation(deg, commit)
            }
            onChangeSunAzimuth={(deg, commit) =>
              engineRef.current?.setSunAzimuth(deg, commit)
            }
            onSetShowSunGuide={(show) => engineRef.current?.setShowSunGuide(show)}
            onSetAllShadows={(en) => engineRef.current?.setAllShadows(en)}
            onSetAllSunRays={(en) => engineRef.current?.setAllSunRays(en)}
            onApplySkyPreset={(preset) => engineRef.current?.applySkyPreset(preset)}
            onSetEnvironment={(patch, commit) =>
              engineRef.current?.setEnvironment(patch, commit)
            }
            onViewPreset={(v) => engineRef.current?.vista(v)}
            onChangeSnap={(v) => engineRef.current?.setSnap(v)}
            onToggleVertexSnap={() => engineRef.current?.toggleVertexSnap()}
            onSetTransformGizmoEnabled={handleSetTransformGizmoEnabled}
            onChangeTransformGizmoMode={handleChangeTransformGizmoMode}
            onChangeMeasureUnit={handleChangeMeasureUnit}
            onToggleMeasure={() => engineRef.current?.alternarMedicion(false)}
            onToggleMeasureParallel={() => engineRef.current?.alternarMedicion(true)}
            onToggleMeasureCota={() => engineRef.current?.alternarMedicionCota()}
            onToggleMeasureAngle={() => engineRef.current?.alternarMedicionAngulo()}
            onCancelMeasurePoint={() => engineRef.current?.cancelarPuntoMedicion()}
            onClearMeasures={() => engineRef.current?.borrarMediciones()}
            onToggleNoteMode={() => engineRef.current?.alternarModoNota()}
            onToggleNotesVisible={() =>
              engineRef.current?.setNotesVisible(!snapshot.notesVisible)
            }
            rightNotesOpen={rightNotesOpen}
            onOpenNotesPanel={handleOpenNotesPanel}
            onCapturePng={() => engineRef.current?.capturarPNG()}
          />
        )}

        {/* 3D Viewport */}
        <main className="flex-1 min-w-0 h-full relative overflow-hidden">
          <div
            ref={viewportRef}
            className={`w-full h-full ${
              snapshot.measureMode ||
              snapshot.pendingPlacement ||
              snapshot.placingPlaySpawn ||
              snapshot.placingPlayCheckpoint ||
              snapshot.placingPlayGoal ||
              (snapshot.placingNpcWaypointUid !== null &&
                snapshot.placingNpcWaypointUid !== undefined) ||
              snapshot.segmentMode ||
              snapshot.noteMode ||
              snapshot.relocatingMeasureVertex ||
              snapshot.marqueeMode
                ? 'cursor-crosshair'
                : ''
            }`}
          />

          {snapshot.webglError && (
            <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/85 text-zinc-100 p-6 text-center z-30">
              <div className="max-w-sm space-y-2">
                <p className="text-sm font-bold text-red-400">Error de gráficos 3D</p>
                <p className="text-xs text-zinc-300">{snapshot.webglError}</p>
              </div>
            </div>
          )}

          {!snapshot.playMode.active && (
            <MeasureOverlay
              measureLabels={measureLabels}
              placementTag={placementTag}
              selectionBox={selectionBox}
              marqueeMode={snapshot.marqueeMode}
              pendingPlacement={snapshot.pendingPlacement}
              placingPlaySpawn={snapshot.placingPlaySpawn}
              placingPlayCheckpoint={snapshot.placingPlayCheckpoint}
              placingPlayGoal={snapshot.placingPlayGoal}
              placingNpcWaypoint={(() => {
                if (
                  snapshot.placingNpcWaypointUid === null ||
                  snapshot.placingNpcWaypointUid === undefined
                ) {
                  return null;
                }
                const npcObj = snapshot.objects.find(
                  (x) => x.uid === snapshot.placingNpcWaypointUid
                );
                if (!npcObj || !npcObj.npc?.enabled) return null;
                return {
                  name: npcObj.nombre,
                  nextNum: (npcObj.npc.waypoints?.length ?? 0) + 1,
                };
              })()}
              measureMode={snapshot.measureMode}
              measureKind={snapshot.measureKind}
              measureParallel={snapshot.measureParallel}
              measureUnit={snapshot.measureUnit}
              angleFloorSnap={snapshot.angleFloorSnap}
              measureHasStart={snapshot.measureHasStart}
              measureStep={snapshot.measureStep}
              selectedMeasure={snapshot.selectedMeasure}
              selectedMeasureVertexIdx={snapshot.selectedMeasureVertexIdx}
              relocatingMeasureVertex={snapshot.relocatingMeasureVertex}
              segmentMode={snapshot.segmentMode}
              segmentChain={snapshot.segmentChain}
              segmentHasStart={snapshot.segmentHasStart}
              snapInfo={snapshot.snapInfo}
              cameraMode={snapshot.cameraMode}
              onCancelMarquee={() => engineRef.current?.setMarqueeMode(false)}
              onCancelPlacement={() => engineRef.current?.cancelarColocacion()}
              onCancelPlacePlaySpawn={() => engineRef.current?.cancelPlacePlaySpawn()}
              onCancelPlacePlayCheckpoint={() =>
                engineRef.current?.cancelPlacePlayCheckpoint()
              }
              onCancelPlacePlayGoal={() => engineRef.current?.cancelPlacePlayGoal()}
              onCancelPlaceNpcWaypoint={() =>
                engineRef.current?.cancelPlaceNpcWaypoint()
              }
              onCancelSegment={() => engineRef.current?.cancelSegmentMode()}
              onToggleSegmentChain={() =>
                engineRef.current?.setSegmentChain(!snapshot.segmentChain)
              }
              onCancelMeasure={() => engineRef.current?.terminarMedicion()}
              onToggleParallel={() =>
                engineRef.current?.alternarMedicion(!snapshot.measureParallel)
              }
              onToggleCota={() => engineRef.current?.alternarMedicionCota()}
              onToggleAngle={() => engineRef.current?.alternarMedicionAngulo()}
              onChangeMeasureUnit={handleChangeMeasureUnit}
              onToggleAngleFloorSnap={() => engineRef.current?.toggleAngleFloorSnap()}
              onSelectMeasure={(id, vIdx = null) =>
                engineRef.current?.selectMeasure(id, vIdx)
              }
              onStartRelocateMeasureVertex={(id, vIdx) =>
                engineRef.current?.startRelocateMeasureVertex(id, vIdx)
              }
              onCancelRelocateMeasureVertex={() =>
                engineRef.current?.cancelRelocateMeasureVertex()
              }
              onDeleteSelectedMeasure={() =>
                engineRef.current?.deleteSelectedMeasure()
              }
              onMoveKey={(key, pressed) => engineRef.current?.setMoveKey(key, pressed)}
              transformGizmoEnabled={snapshot.transformGizmoEnabled}
              transformGizmoMode={snapshot.transformGizmoMode}
              hasGizmoTarget={hasGizmoTarget}
              meshEditActive={!!snapshot.meshEdit?.active}
              canEnterMeshEdit={canEnterMeshEdit}
              onEnterMeshEdit={() => engineRef.current?.enterMeshEditMode()}
              onChangeTransformGizmoMode={handleChangeTransformGizmoMode}
              onDisableTransformGizmo={() => handleSetTransformGizmoEnabled(false)}
            />
          )}

          {!snapshot.playMode.active && snapshot.meshEdit?.active && (
              <MeshEditOverlay
                meshEdit={snapshot.meshEdit}
                paso={snapshot.paso}
                measureUnit={snapshot.measureUnit}
                onSetSubMode={(m) => engineRef.current?.setMeshEditSubMode(m)}
                onUndo={() => engineRef.current?.deshacer()}
                onRedo={() => engineRef.current?.rehacer()}
                onExit={(commit) => engineRef.current?.exitMeshEditMode(commit)}
                onSubdivide={(cuts) =>
                  engineRef.current?.subdivideMeshEditSelection(cuts ?? 1)
                }
                onDissolve={() => engineRef.current?.dissolveMeshEditVertices()}
                onDeleteFaces={() => engineRef.current?.deleteSelectedMeshEditFaces()}
                onMergeCoplanar={() => engineRef.current?.mergeCoplanarMeshEditFaces()}
                onPushFaces={(offset) => engineRef.current?.pushMeshEditFaces(offset)}
                onSelectAll={() => engineRef.current?.selectAllMeshEdit()}
                onClearSelection={() => engineRef.current?.clearMeshEditSelection()}
                onToggleXRay={() => engineRef.current?.toggleMeshEditXRay()}
                onFocusTarget={() => engineRef.current?.focusMeshEditTarget()}
                onChangeSnap={(v) => engineRef.current?.setSnap(v)}
                onSetVertexCoord={(ax, val) =>
                  engineRef.current?.setSelectedMeshVertexCoord(ax, val)
                }
                onToggleDrawEdge={() =>
                  engineRef.current?.toggleMeshEditDrawEdge()
                }
                onCreateFace={() => engineRef.current?.createMeshEditFace()}
                onConnectEdge={() => engineRef.current?.connectMeshEditEdge()}
                onFillHoles={() => engineRef.current?.fillMeshEditHoles()}
              />
            )}

          {!snapshot.playMode.active && (
            <StickyNotesOverlay
              notes={stickyNotes}
              noteMode={snapshot.noteMode}
              notesVisible={snapshot.notesVisible}
              cameraMode={snapshot.cameraMode}
              editingNoteId={editingNoteId}
              onSetEditingNoteId={setEditingNoteId}
              onSelectNote={(id) => engineRef.current?.selectNote(id)}
              onFocusTarget={(id) => engineRef.current?.focusNoteTarget(id)}
              onUpdateNoteText={(id, text) =>
                engineRef.current?.updateStickyNote(id, { text })
              }
              onUpdateNoteColor={(id, color) =>
                engineRef.current?.updateStickyNote(id, { color }, true)
              }
              onMoveNoteDelta={(id, dx, dy) =>
                engineRef.current?.moveStickyNoteByScreenDelta(id, dx, dy)
              }
              onCommitNoteMove={() => engineRef.current?.commitStickyNoteMove()}
              onMinimizeNote={(id) => engineRef.current?.setNoteMinimized(id, true)}
              onDeleteNote={(id) => engineRef.current?.deleteStickyNote(id)}
              onCancelNoteMode={() => engineRef.current?.cancelNoteMode()}
            />
          )}

          {snapshot.playMode.active && (
            <PlayOverlay
              playMode={snapshot.playMode}
              playAvatar={snapshot.playAvatar}
              telemetry={playTelemetry}
              soundSettings={snapshot.soundSettings}
              inventoryOpen={playInventoryOpen}
              onToggleInventory={() => setPlayInventoryOpen((prev) => !prev)}
              onSelectInventoryItem={(id) =>
                engineRef.current?.selectPlayInventoryItem(id)
              }
              onDropInventoryItem={(id) =>
                engineRef.current?.dropPlayInventoryItem(id)
              }
              onStop={() => engineRef.current?.stopPlayMode()}
              onTogglePause={() => engineRef.current?.togglePlayPause()}
              onRestart={() => engineRef.current?.restartPlayMode()}
              onSetPerspective={(p) => engineRef.current?.setPlayPerspective(p)}
              onSetPlayAvatar={(patch) =>
                engineRef.current?.setPlayAvatarConfig(patch)
              }
              onImportCustomPlayAvatar={(files) =>
                engineRef.current?.importCustomPlayAvatar(files)
              }
              onSetSoundSettings={(patch) =>
                engineRef.current?.setSoundSettings(patch)
              }
              onToggleSoundMute={() => engineRef.current?.toggleSoundMuted()}
              onJump={() => engineRef.current?.triggerPlayJump()}
              onPush={() => engineRef.current?.triggerPlayPush()}
              onInteract={() => engineRef.current?.triggerPlayInteract()}
              onAdvanceDialogue={() => engineRef.current?.advancePlayDialogue()}
              onChooseDialogueOption={(choiceId) =>
                engineRef.current?.choosePlayDialogueOption(choiceId)
              }
              onExecuteNpcTrade={(triggerId) =>
                engineRef.current?.executePlayNpcTrade(triggerId)
              }
              onBuyNpcShopItem={(triggerId, itemId) =>
                engineRef.current?.buyPlayNpcShopItem(triggerId, itemId)
              }
              onCloseDialogue={() => engineRef.current?.closePlayDialogue()}
              onMoveKey={(key, pressed) => engineRef.current?.setMoveKey(key, pressed)}
              onSkipIntro={() => engineRef.current?.skipPlayIntro()}
              onAdvanceIntro={() => engineRef.current?.advancePlayIntro()}
              onToggleIntroPause={() => engineRef.current?.togglePlayIntroPause()}
              onToggleBuildMode={() => engineRef.current?.togglePlayBuildMode()}
              onSelectBuilding={(id) => engineRef.current?.selectPlayBuilding(id)}
              onRotateBuilding={() => engineRef.current?.rotatePlayBuilding(45)}
              onOpenOrderMenu={(scope, unitId) =>
                engineRef.current?.openPlayRtsOrderMenu(scope, unitId)
              }
              onCloseOrderMenu={() => engineRef.current?.closePlayRtsOrderMenu()}
              onIssueOrder={(order) => engineRef.current?.issuePlayRtsOrder(order)}
              onCloseTraining={() => engineRef.current?.closePlayRtsTraining()}
              onQueueTraining={(buildingIndex, unitKind) =>
                engineRef.current?.queuePlayRtsUnitTraining(buildingIndex, unitKind)
              }
              onCancelTraining={(buildingIndex, queueId) =>
                engineRef.current?.cancelPlayRtsUnitTraining(buildingIndex, queueId)
              }
            />
          )}
        </main>

        {panelsOpen && !snapshot.playMode.active && (
          <RightPanel
            snapshot={snapshot}
            onClearSelection={() => {
              engineRef.current?.selectMeasure(null);
              engineRef.current?.selectNote(null);
              engineRef.current?.elegir(null);
            }}
            onUpdateObjPos={(ax, v) => engineRef.current?.updateSelectedPos(ax, v)}
            onUpdateObjSize={(ax, v) => engineRef.current?.updateSelectedSize(ax, v)}
            onUpdateObjRadius={(r) => engineRef.current?.updateSelectedRadius(r)}
            onUpdateObjScale={(pct) =>
              engineRef.current?.updateSelectedScalePercent(pct)
            }
            onUpdateObjRot={(f, v) => engineRef.current?.updateSelectedRot(f, v)}
            onUpdateObjAppearance={(patch) =>
              engineRef.current?.updateSelectedAppearance(patch)
            }
            onUpdateObjMaterial={(patch) =>
              engineRef.current?.updateSelectedMaterial(patch)
            }
            onApplyPbrPreset={(preset, skinTone) =>
              engineRef.current?.applyPbrPreset(preset, skinTone)
            }
            onUpdateObjPbr={(patch) =>
              engineRef.current?.updateSelectedPbr(patch)
            }
            onUploadPbrMap={(slot, file) =>
              engineRef.current?.uploadSelectedPbrMap(slot, file)
            }
            onSetPbrMapId={(slot, imgId) =>
              engineRef.current?.setSelectedPbrMapId(slot, imgId)
            }
            onClearObjPbr={() => engineRef.current?.clearSelectedPbr()}
            onToggleObjectShowDims={(uid, show) =>
              engineRef.current?.setObjectShowDims(uid, show)
            }
            onSetObjShadow={(en) => engineRef.current?.setSelectedShadow(en)}
            onSetObjSunRay={(en) => engineRef.current?.setSelectedSunRay(en)}
            onToggleLock={() => engineRef.current?.toggleSelectedLock()}
            onSetObjCollision={(col) => engineRef.current?.setSelectedCollision(col)}
            onSetObjDynamic={(dyn) => engineRef.current?.setSelectedDynamic(dyn)}
            onSetObjClimbable={(climbable) =>
              engineRef.current?.setSelectedClimbable(climbable)
            }
            onSetObjHazard={(hazard) => engineRef.current?.setSelectedHazard(hazard)}
            onUpdateObjPhysics={(patch) =>
              engineRef.current?.setSelectedPhysics(patch)
            }
            onSetObjTriggerZone={(en) =>
              engineRef.current?.setSelectedTriggerZone(en)
            }
            onSetObjTriggers={(rules) =>
              engineRef.current?.setSelectedTriggers(rules)
            }
            onSetObjCollectible={(cfg) =>
              engineRef.current?.setSelectedCollectible(cfg)
            }
            onSetObjVehicle={(cfg) =>
              engineRef.current?.setSelectedVehicle(cfg)
            }
            onSetObjNpc={(cfg) => engineRef.current?.setSelectedNpc(cfg)}
            onUpdateObjResourceNode={(patch) =>
              engineRef.current?.updateSelectedResourceNode(patch)
            }
            onClearObjResourceNode={() =>
              engineRef.current?.clearSelectedResourceNode()
            }
            onAddNpcWaypointHere={() => engineRef.current?.addNpcWaypointHere()}
            onToggleNpcPlaceWaypoint={(uid) =>
              engineRef.current?.togglePlaceNpcWaypoint(uid)
            }
            onToggleNpcPreview={(uid) =>
              engineRef.current?.toggleNpcPreview(uid)
            }
            onReplaceObjCollectibleMesh={(files) => {
              void engineRef.current?.replaceSelectedWithObjFiles(files);
            }}
            onSetObjMotionPreset={(presetId) =>
              engineRef.current?.setSelectedMotionPreset(presetId)
            }
            onSetObjMotion={(motion) =>
              engineRef.current?.setSelectedMotion(motion)
            }
            onCaptureObjMotionKeyframe={(slotId) =>
              engineRef.current?.captureObjMotionKeyframe(slotId)
            }
            onGoToObjMotionKeyframe={(kfId) =>
              engineRef.current?.goToObjMotionKeyframe(kfId)
            }
            onDeleteObjMotionKeyframe={(kfId) =>
              engineRef.current?.deleteObjMotionKeyframe(kfId)
            }
            onToggleObjMotionPreview={(uid) =>
              engineRef.current?.toggleObjMotionPreview(uid)
            }
            onPlaceOnFloor={() => engineRef.current?.apoyarEnPiso()}
            onDuplicate={() => engineRef.current?.duplicateSelectedObject()}
            onDelete={() => engineRef.current?.deleteActive()}
            onAlignObj={(kind) => engineRef.current?.alignSelectedObject(kind)}
            onAlignGroup={(kind) => engineRef.current?.alignSelectedGroup(kind)}
            onAlignMarked={(kind, ref) =>
              engineRef.current?.alignMarkedObjects(kind, ref)
            }
            onRemoveFromGroup={() => engineRef.current?.removeSelectedFromGroup()}
            onExtrude={(sg, th) => engineRef.current?.extruir(sg, th)}
            onInvertExtrude={() => engineRef.current?.invertirExtruido()}
            onFlattenExtrude={() => engineRef.current?.aplanar()}
            onOpenVertexEditor={(uid) => setVertexEditorUid(uid)}
            onSubdivideFaces={(uid, cuts) =>
              engineRef.current?.subdivideObjectFaces(uid, 'all', cuts ?? 1)
            }
            onOpenTextEditor={(uid) => setTextEditorUid(uid)}
            onSetTextureMode={(mode) =>
              engineRef.current?.setSelectedTextureMode(mode) ?? false
            }
            onUpdatePattern={(patch) =>
              engineRef.current?.updateSelectedPattern(patch)
            }
            onSetImageId={(imgId) => engineRef.current?.setSelectedImageId(imgId)}
            onUploadImageTexture={(file) =>
              engineRef.current?.applyImageFileToSelected(file)
            }
            onRenameGroup={(name) => engineRef.current?.renameGroup(name)}
            onUpdateGroupPos={(ax, v) => engineRef.current?.updateGroupPos(ax, v)}
            onUpdateGroupSize={(ax, v) => engineRef.current?.updateGroupSize(ax, v)}
            onScaleGroupPercent={(pct, resetAfter) =>
              engineRef.current?.scaleGroupPercent(pct, resetAfter)
            }
            onUpdateGroupRot={(f, v) => engineRef.current?.updateGroupRot(f, v)}
            onRotateGroupRelative={(delta) =>
              engineRef.current?.rotateGroupRelative(delta)
            }
            onUpdateGroupAppearance={(patch) =>
              engineRef.current?.updateGroupAppearance(patch)
            }
            onSetGroupCollision={(col) => engineRef.current?.setGroupCollision(col)}
            onSetGroupDynamic={(dyn) => engineRef.current?.setGroupDynamic(dyn)}
            onSetGroupClimbable={(climbable) =>
              engineRef.current?.setGroupClimbable(climbable)
            }
            onSetGroupHazard={(hazard) => engineRef.current?.setGroupHazard(hazard)}
            onSetGroupShadow={(en) => engineRef.current?.setGroupShadow(en)}
            onSetGroupSunRay={(en) => engineRef.current?.setGroupSunRay(en)}
            onToggleGroupLock={() => engineRef.current?.toggleGroupLock()}
            onDuplicateGroup={() => engineRef.current?.dupG()}
            onPlaceGroupOnFloor={() => engineRef.current?.apoyarGrupoEnPiso()}
            onDeleteGroup={() => engineRef.current?.deleteSelectedGroup()}
            onUngroup={() => engineRef.current?.desagrupar()}
            onSetGroupTriggerZone={(en) =>
              engineRef.current?.setGroupTriggerZone(en)
            }
            onSetGroupTriggers={(rules) =>
              engineRef.current?.setGroupTriggers(rules)
            }
            onSetGroupCollectible={(cfg) =>
              engineRef.current?.setGroupCollectible(cfg)
            }
            onSetGroupVehicle={(cfg) =>
              engineRef.current?.setGroupVehicle(cfg)
            }
            onSetGroupMotionPreset={(presetId) =>
              engineRef.current?.setGroupMotionPreset(presetId)
            }
            onSetGroupMotion={(motion) =>
              engineRef.current?.setGroupMotion(motion)
            }
            onCaptureGroupMotionKeyframe={(slotId) =>
              engineRef.current?.captureGroupMotionKeyframe(slotId)
            }
            onGoToGroupMotionKeyframe={(kfId) =>
              engineRef.current?.goToGroupMotionKeyframe(kfId)
            }
            onDeleteGroupMotionKeyframe={(kfId) =>
              engineRef.current?.deleteGroupMotionKeyframe(kfId)
            }
            onToggleGroupMotionPreview={(gid) =>
              engineRef.current?.toggleGroupMotionPreview(gid)
            }
            onSelectGroupById={(gid) =>
              engineRef.current?.selectGroupById(gid)
            }
            onUpdateMarkedPos={(ax, v) => engineRef.current?.updateMarkedPos(ax, v)}
            onUpdateMarkedSize={(ax, v) => engineRef.current?.updateMarkedSize(ax, v)}
            onScaleMarkedPercent={(pct, resetAfter) =>
              engineRef.current?.scaleMarkedPercent(pct, resetAfter)
            }
            onUpdateMarkedRot={(f, v) => engineRef.current?.updateMarkedRot(f, v)}
            onUpdateMarkedAppearance={(patch) =>
              engineRef.current?.updateMarkedAppearance(patch)
            }
            onSetMarkedCollision={(col) => engineRef.current?.setMarkedCollision(col)}
            onSetMarkedDynamic={(dyn) => engineRef.current?.setMarkedDynamic(dyn)}
            onSetMarkedClimbable={(climbable) =>
              engineRef.current?.setMarkedClimbable(climbable)
            }
            onSetMarkedHazard={(hazard) =>
              engineRef.current?.setMarkedHazard(hazard)
            }
            onSetMarkedShadow={(en) => engineRef.current?.setMarkedShadow(en)}
            onSetMarkedSunRay={(en) => engineRef.current?.setMarkedSunRay(en)}
            onChangeSunElevation={(deg, commit) =>
              engineRef.current?.setSunElevation(deg, commit)
            }
            onChangeSunAzimuth={(deg, commit) =>
              engineRef.current?.setSunAzimuth(deg, commit)
            }
            onSetMarkedLock={(locked) => engineRef.current?.setMarkedLock(locked)}
            onPlaceMarkedOnFloor={() => engineRef.current?.apoyarMarcadosEnPiso()}
            onDuplicateMarked={() => engineRef.current?.duplicarMarcados()}
            onDeleteMarked={() => engineRef.current?.eliminarMarcados()}
            onGroupMarked={() => {
              engineRef.current?.agrupar('');
            }}
            onClearMarked={() => engineRef.current?.clearMarked()}
            onEndScaleSession={() => engineRef.current?.endScaleSession()}
            onUpdateSegmentEndpoints={(uid, a, b) =>
              engineRef.current?.updateSegmentEndpoints(uid, a, b)
            }
            onAutocomplete={() => engineRef.current?.autocompleteFromPointsAndSegments()}
            onSelectMeasureVertex={(id, vIdx) =>
              engineRef.current?.selectMeasure(id, vIdx)
            }
            onUpdateMeasureVertex={(id, vIdx, coords) =>
              engineRef.current?.updateMeasureVertexCoords(id, vIdx, coords)
            }
            onStartRelocateMeasureVertex={(id, vIdx) =>
              engineRef.current?.startRelocateMeasureVertex(id, vIdx)
            }
            onDeleteMeasure={(id) => engineRef.current?.deleteMeasure(id)}
            onAddNoteToObject={(uid) => {
              engineRef.current?.addNoteToObject(uid);
            }}
            onSelectNote={(id) => engineRef.current?.selectNote(id)}
            onUpdateNote={(id, patch) =>
              engineRef.current?.updateStickyNote(id, patch)
            }
            onDeleteNote={(id) => engineRef.current?.deleteStickyNote(id)}
            onFocusNoteTarget={(id) => engineRef.current?.focusNoteTarget(id)}
            onSetNoteMinimized={(id, min) =>
              engineRef.current?.setNoteMinimized(id, min)
            }
            onSetAllNotesMinimized={(min) =>
              engineRef.current?.setAllNotesMinimized(min)
            }
            rightNotesOpen={rightNotesOpen}
            onOpenNotesPanel={() => {
              setPanelsOpen(true);
              setRightNotesOpen(true);
            }}
            onCloseNotesPanel={() => setRightNotesOpen(false)}
            onToggleNotesVisible={() =>
              engineRef.current?.setNotesVisible(!snapshot.notesVisible)
            }
            onToggleNoteMode={() => engineRef.current?.alternarModoNota()}
            onSelectObjectByUid={(uid) => engineRef.current?.selectByUid(uid)}
            onCaptureKeyframe={(slotId) =>
              engineRef.current?.captureKeyframe(slotId)
            }
            onRenameKeyframe={(id, label) =>
              engineRef.current?.renameKeyframe(id, label)
            }
            onMoveKeyframe={(id, dir) =>
              engineRef.current?.moveKeyframe(id, dir)
            }
            onDeleteKeyframe={(id) =>
              engineRef.current?.deleteKeyframe(id)
            }
            onClearKeyframes={() => engineRef.current?.clearKeyframes()}
            onGoToKeyframe={(id) => engineRef.current?.goToKeyframe(id)}
            onPlayKeyframes={() =>
              engineRef.current?.playKeyframeAnimation()
            }
            onPauseKeyframes={() =>
              engineRef.current?.pauseKeyframeAnimation()
            }
            onStopKeyframes={() => engineRef.current?.stopKeyframeAnimation()}
            onSetKeyframeLoop={(loop) =>
              engineRef.current?.setKeyframeLoop(loop)
            }
            onSetKeyframeDuration={(sec) =>
              engineRef.current?.setKeyframeDuration(sec)
            }
            onSeekKeyframes={(progress) =>
              engineRef.current?.seekKeyframeAnimation(progress)
            }
            onSetKeyframeSubtitle={(id, subtitle) =>
              engineRef.current?.setKeyframeSubtitle(id, subtitle)
            }
            onSetKeyframeItemDuration={(id, sec) =>
              engineRef.current?.setKeyframeItemDuration(id, sec)
            }
            onSetIntroEnabled={(enabled) =>
              engineRef.current?.setIntroEnabled(enabled)
            }
            onSetIntroTitle={(title) => engineRef.current?.setIntroTitle(title)}
            onPreviewIntro={() => engineRef.current?.previewPlayIntro()}
            onEnterMeshEdit={(uid) => engineRef.current?.enterMeshEditMode(uid)}
            onExitMeshEdit={(commit) => engineRef.current?.exitMeshEditMode(commit)}
            onSetMeshEditSubMode={(mode) =>
              engineRef.current?.setMeshEditSubMode(mode)
            }
            onSetMeshVertexCoord={(ax, val) =>
              engineRef.current?.setSelectedMeshVertexCoord(ax, val)
            }
            onSubdivideMeshEdit={(cuts) =>
              engineRef.current?.subdivideMeshEditSelection(cuts ?? 1)
            }
            onDissolveMeshEdit={() => engineRef.current?.dissolveMeshEditVertices()}
            onDeleteMeshEditFaces={() =>
              engineRef.current?.deleteSelectedMeshEditFaces()
            }
            onMergeCoplanarMeshEdit={() =>
              engineRef.current?.mergeCoplanarMeshEditFaces()
            }
            onPushMeshEditFaces={(offset) =>
              engineRef.current?.pushMeshEditFaces(offset)
            }
            onSelectAllMeshEdit={() => engineRef.current?.selectAllMeshEdit()}
            onClearMeshEditSelection={() =>
              engineRef.current?.clearMeshEditSelection()
            }
            onToggleMeshEditDrawEdge={() =>
              engineRef.current?.toggleMeshEditDrawEdge()
            }
            onCreateMeshEditFace={() =>
              engineRef.current?.createMeshEditFace()
            }
            onConnectMeshEditEdge={() =>
              engineRef.current?.connectMeshEditEdge()
            }
            onFillMeshEditHoles={() => engineRef.current?.fillMeshEditHoles()}
          />
        )}
      </div>

      {snapshot.workspaceMode === '3d' && !snapshot.playMode.active && (
        <LevelBar
          levels={snapshot.levels}
          activeLevelIndex={snapshot.activeLevelIndex}
          onSelectLevel={(idx) => engineRef.current?.switchLevel(idx)}
          onAddLevel={() => engineRef.current?.addLevel()}
          onDuplicateLevel={(idx) => engineRef.current?.duplicateLevel(idx)}
          onRenameLevel={(idx, name) => engineRef.current?.renameLevel(idx, name)}
          onDeleteLevel={(idx) => engineRef.current?.deleteLevel(idx)}
          onMoveLevel={(idx, dir) => engineRef.current?.moveLevel(idx, dir)}
          onPlayFromStart={() => engineRef.current?.startPlayMode(0)}
          onPlayFromLevel={(idx) => engineRef.current?.startPlayMode(idx)}
          onPlayFromCamera={() =>
            engineRef.current?.startPlayMode(snapshot.activeLevelIndex, {
              fromCamera: true,
            })
          }
          rulesCount={globalRulesCount}
          onOpenRules={() => setGlobalRulesOpen(true)}
          logicCount={snapshot.logicGraphs?.length ?? 0}
          onOpenLogic={() => setLogicEditorOpen(true)}
        />
      )}

      {snapshot.workspaceMode === '2d' && (
        <SheetBar
          sheets={snapshot.sheets}
          activeSheetIndex={snapshot.activeSheetIndex}
          orientation={snapshot.sheetOrientation}
          onSelectSheet={(idx) => engineRef.current?.switchSheet(idx)}
          onAddSheet={() => engineRef.current?.addSheet()}
          onDuplicateSheet={(idx) => engineRef.current?.duplicateSheet(idx)}
          onRenameSheet={(idx, name) => engineRef.current?.renameSheet(idx, name)}
          onDeleteSheet={(idx) => engineRef.current?.deleteSheet(idx)}
          onChangeOrientation={(ori) => engineRef.current?.setSheetOrientation(ori)}
          onExportPdf={() => handleExportPdf()}
        />
      )}

      {/* Hidden File Pickers */}
      <input
        ref={jsonInputRef}
        type="file"
        accept=".json"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f && engineRef.current) {
            const ok = await engineRef.current.abrirArchivo(f);
            if (ok) {
              setActiveCloudSceneId(null);
              setActiveCloudSceneName(null);
            }
          }
        }}
      />
      <input
        ref={objInputRef}
        type="file"
        multiple
        accept=".obj,.mtl,.jpg,.jpeg,.png,.bmp,.webp"
        hidden
        onChange={(e) => {
          if (e.target.files?.length) {
            engineRef.current?.importObjFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />

      {/* Modals */}
      {vertexEditorUid !== null && engine && (
        <VertexEditorModal
          uid={vertexEditorUid}
          engine={engine}
          theme={theme}
          workspaceMode={snapshot.workspaceMode}
          onToast={addToast}
          onClose={closeVertexEditor}
        />
      )}

      {textEditorUid !== null && engine && (
        <TextEditorModal
          uid={textEditorUid}
          engine={engine}
          theme={theme}
          onClose={closeTextEditor}
        />
      )}

      {shortcutsOpen && (
        <ShortcutsModal
          shortcuts={shortcuts}
          onSave={handleSaveShortcuts}
          onClose={closeShortcuts}
        />
      )}

      {globalRulesOpen && (
        <GlobalRulesModal
          snapshot={snapshot}
          onClose={() => setGlobalRulesOpen(false)}
          onSelectObjectByUid={(uid) => engineRef.current?.selectByUid(uid)}
          onSelectGroupById={(gid) => engineRef.current?.selectGroupById(gid)}
          onSetObjectTriggerZone={(uid, en) =>
            engineRef.current?.setObjectTriggerZoneByUid(uid, en)
          }
          onSetObjectTriggers={(uid, rules) =>
            engineRef.current?.setObjectTriggersByUid(uid, rules)
          }
          onSetObjectNpc={(uid, cfg) =>
            engineRef.current?.setObjectNpcByUid(uid, cfg)
          }
          onAddNpcWaypointHere={(uid) => {
            engineRef.current?.selectByUid(uid);
            engineRef.current?.addNpcWaypointHere();
          }}
          onToggleNpcPlaceWaypoint={(uid) => {
            engineRef.current?.selectByUid(uid);
            engineRef.current?.togglePlaceNpcWaypoint(uid);
          }}
          onToggleNpcPreview={(uid) => {
            engineRef.current?.selectByUid(uid);
            engineRef.current?.toggleNpcPreview(uid);
          }}
          onSetObjectCollectible={(uid, cfg) =>
            engineRef.current?.setObjectCollectibleByUid(uid, cfg)
          }
          onSetObjectMotionPreset={(uid, presetId) =>
            engineRef.current?.setObjectMotionPresetByUid(uid, presetId)
          }
          onSetObjectMotion={(uid, m) =>
            engineRef.current?.setObjectMotionByUid(uid, m)
          }
          onCaptureObjMotionKeyframe={(uid, slotId) => {
            engineRef.current?.selectByUid(uid);
            engineRef.current?.captureObjMotionKeyframe(slotId);
          }}
          onGoToObjMotionKeyframe={(uid, kfId) => {
            engineRef.current?.selectByUid(uid);
            engineRef.current?.goToObjMotionKeyframe(kfId);
          }}
          onDeleteObjMotionKeyframe={(uid, kfId) => {
            engineRef.current?.selectByUid(uid);
            engineRef.current?.deleteObjMotionKeyframe(kfId);
          }}
          onToggleObjMotionPreview={(uid) =>
            engineRef.current?.toggleObjMotionPreview(uid)
          }
          onSetGroupTriggerZone={(gid, en) =>
            engineRef.current?.setGroupTriggerZoneById(gid, en)
          }
          onSetGroupTriggers={(gid, rules) =>
            engineRef.current?.setGroupTriggersById(gid, rules)
          }
          onSetGroupCollectible={(gid, cfg) =>
            engineRef.current?.setGroupCollectibleById(gid, cfg)
          }
          onSetGroupMotionPreset={(gid, presetId) =>
            engineRef.current?.setGroupMotionPresetById(gid, presetId)
          }
          onSetGroupMotion={(gid, m) =>
            engineRef.current?.setGroupMotionById(gid, m)
          }
          onCaptureGroupMotionKeyframe={(gid, slotId) => {
            engineRef.current?.selectGroupById(gid);
            engineRef.current?.captureGroupMotionKeyframe(slotId);
          }}
          onGoToGroupMotionKeyframe={(gid, kfId) => {
            engineRef.current?.selectGroupById(gid);
            engineRef.current?.goToGroupMotionKeyframe(kfId);
          }}
          onDeleteGroupMotionKeyframe={(gid, kfId) => {
            engineRef.current?.selectGroupById(gid);
            engineRef.current?.deleteGroupMotionKeyframe(kfId);
          }}
          onToggleGroupMotionPreview={(gid) =>
            engineRef.current?.toggleGroupMotionPreview(gid)
          }
          onSetPlayHud={(patch) => engineRef.current?.setPlayHud(patch)}
          onAddPlayVariable={() => engineRef.current?.addPlayVariable()}
          onUpdatePlayVariable={(id, patch) =>
            engineRef.current?.updatePlayVariable(id, patch)
          }
          onRemovePlayVariable={(id) =>
            engineRef.current?.removePlayVariable(id)
          }
          onAddPlayQuest={() => engineRef.current?.addPlayQuest()}
          onUpdatePlayQuest={(id, patch) =>
            engineRef.current?.updatePlayQuest(id, patch)
          }
          onRemovePlayQuest={(id) => engineRef.current?.removePlayQuest(id)}
        />
      )}

      {toolSearchOpen && (
        <ToolSearch
          is2D={snapshot.workspaceMode === '2d'}
          hasSelection={snapshot.selectedUid != null}
          onClose={() => setToolSearchOpen(false)}
          onPick={(entry) => {
            setPanelsOpen(true);
            if (entry.action === 'logic') setLogicEditorOpen(true);
            else if (entry.action === 'rules') setGlobalRulesOpen(true);
            else if (entry.inspector) {
              window.setTimeout(
                () => window.dispatchEvent(new CustomEvent('c3d:inspector-tab', { detail: entry.inspector })),
                60
              );
            } else setToolJump(entry);
          }}
        />
      )}

      {logicEditorOpen && (
        <LogicEditorModal
          open={logicEditorOpen}
          graphs={snapshot.logicGraphs ?? []}
          objects={snapshot.objects}
          groups={snapshot.groups}
          variables={snapshot.playHud.variables}
          keyframes={snapshot.keyframes}
          onSave={(graphs) => engineRef.current?.setLogicGraphs(graphs)}
          onClose={() => setLogicEditorOpen(false)}
        />
      )}

      {cloudOpen && (
        <CloudSyncModal
          user={user}
          activeSceneId={activeCloudSceneId}
          activeSceneName={activeCloudSceneName}
          getCurrentScene={() =>
            engineRef.current?.toSerializedScene() ?? {
              v: 2,
              dim: snapshot.dim,
              colDef: snapshot.colDef,
              objs: [],
            }
          }
          onSignIn={handleSignInGoogle}
          onSignOut={handleSignOutGoogle}
          onLoadedScene={async (sceneId, name, scene: SerializedScene) => {
            if (engineRef.current) {
              await engineRef.current.cargarEscena(scene, false);
              setActiveCloudSceneId(sceneId);
              setActiveCloudSceneName(name);
            }
          }}
          onSavedScene={(sceneId, name) => {
            setActiveCloudSceneId(sceneId);
            setActiveCloudSceneName(name);
          }}
          onToast={addToast}
          onClose={closeCloud}
        />
      )}

      {newSceneOpen && (
        <NewSceneModal
          open={newSceneOpen}
          onClose={closeNewScene}
          onConfirm={handleCreateNewScene}
        />
      )}

      {saveOpen && (
        <SaveModal
          defaultName={
            activeCloudSceneName ||
            (snapshot.workspaceMode === '2d' ? 'hojas_a4' : 'escena')
          }
          is2DMode={snapshot.workspaceMode === '2d'}
          sheetCount={snapshot.sheets.length || 1}
          onSaveJson={(name) => engineRef.current?.guardarJSON(name)}
          onExportPdf={(name) => handleExportPdf(name)}
          onExportObjZip={(name) => engineRef.current?.exportarObj(name, true)}
          onExportObjOnly={(name) => engineRef.current?.exportarObj(name, false)}
          onClose={closeSave}
        />
      )}

      {recoveryRecord && (
        <RecoveryModal
          timestamp={recoveryRecord.t}
          onRecover={async () => {
            const rec = recoveryRecord;
            setRecoveryRecord(null);
            await engineRef.current?.abrirArchivo(
              new Blob([rec.j], { type: 'application/json' }),
              true
            );
          }}
          onDiscard={() => {
            setRecoveryRecord(null);
            autoDel();
          }}
        />
      )}

      {unsavedAction && (
        <UnsavedModal
          onSaveFirst={async () => {
            const pending = unsavedAction;
            setUnsavedAction(null);
            const ok = await engineRef.current?.guardarJSON(
              activeCloudSceneName || 'escena'
            );
            if (ok && pending) executeNewOrOpen(pending);
          }}
          onDiscardAndContinue={() => {
            const pending = unsavedAction;
            setUnsavedAction(null);
            if (pending) executeNewOrOpen(pending);
          }}
          onCancel={() => setUnsavedAction(null)}
        />
      )}

      <ToastContainer
        toasts={toasts}
        onDismiss={dismissToast}
        playModeActive={snapshot.playMode.active}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ConstructorApp />
    </ErrorBoundary>
  );
}

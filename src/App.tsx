import { onAuthStateChanged, type User } from 'firebase/auth';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CloudSyncModal } from './components/CloudSyncModal';
import { RecoveryModal, UnsavedModal } from './components/ConfirmModals';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LeftPanel } from './components/LeftPanel';
import { MenuBar } from './components/MenuBar';
import { MeasureOverlay } from './components/MeasureOverlay';
import { MeshEditOverlay } from './components/MeshEditOverlay';
import { NewSceneModal } from './components/NewSceneModal';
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

const INITIAL_SNAPSHOT: EngineSnapshot = {
  workspaceMode: '3d',
  sheetOrientation: 'portrait',
  activeSheetIndex: 0,
  sheets: [],
  dim: { x: 4, y: 3, z: 2.5 },
  colDef: false,
  shadowDef: false,
  sunElevationDeg: 45,
  sunAzimuthDeg: 0,
  showSunGuide: false,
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
  shadowCount: 0,
  sunRayCount: 0,
  totalObjects: 0,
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

  // Auth & Cloud Sync
  const [user, setUser] = useState<User | null>(null);
  const [activeCloudSceneId, setActiveCloudSceneId] = useState<string | null>(null);
  const [activeCloudSceneName, setActiveCloudSceneName] = useState<string | null>(null);

  // Modals
  const [newSceneOpen, setNewSceneOpen] = useState(false);
  const [vertexEditorUid, setVertexEditorUid] = useState<number | null>(null);
  const [textEditorUid, setTextEditorUid] = useState<number | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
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
    cloudOpen ||
    saveOpen ||
    recoveryRecord !== null ||
    unsavedAction !== null;

  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const actionHandlers: Record<ShortcutActionId, () => void> = {
      newScene: requestNewScene,
      openScene: requestOpenScene,
      saveScene: () => setSaveOpen(true),
      capturePng: () => engineRef.current?.capturarPNG(),
      cloudSync: () => setCloudOpen(true),
      undo: () => engineRef.current?.deshacer(),
      redo: () => engineRef.current?.rehacer(),
      duplicate: () => engineRef.current?.duplicateActive(),
      delete: () => engineRef.current?.deleteActive(),
      groupSelected: () => {
        if (engineRef.current && snapshot.markedUids.length >= 2) {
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
      toggleSnap: handleToggleSnapCycle,
      toggleVertexSnap: () => engineRef.current?.toggleVertexSnap(),
      toggleTheme: handleToggleTheme,
      togglePanels: () => setPanelsOpen((p) => !p),
      openShortcuts: () => setShortcutsOpen(true),
    };

    const mapMoveKey = (e: KeyboardEvent): string | null => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') return 'w';
      if (k === 's' || k === 'arrowdown') return 's';
      if (k === 'a' || k === 'arrowleft') return 'a';
      if (k === 'd' || k === 'arrowright') return 'd';
      if (k === 'r' || k === 'pageup') return 'up';
      if (k === 'f' || k === 'pagedown') return 'dn';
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
      if (!engine || anyModalOpen || isTypingTarget(e.target)) return;

      // Walk / Fly camera controls take priority on navigation keys
      if (snapshot.cameraMode !== 'o') {
        const mv = mapMoveKey(e);
        if (mv) {
          e.preventDefault();
          engine.setMoveKey(mv, true);
          return;
        }
      }

      if (e.key === 'Escape') {
        if (editingNoteId) {
          setEditingNoteId(null);
          return;
        }
        if (rightNotesOpen) {
          setRightNotesOpen(false);
          return;
        }
        if (snapshot.meshEdit?.active) {
          if (engine.cancelActiveMeshEditDragIfAny()) return;
          engine.exitMeshEditMode(true);
          return;
        }
        if (snapshot.noteMode) {
          engine.cancelNoteMode();
          return;
        }
        if (snapshot.relocatingMeasureVertex) {
          engine.cancelRelocateMeasureVertex();
          return;
        }
        if (snapshot.pendingPlacement) {
          engine.cancelarColocacion();
          return;
        }
        if (snapshot.marqueeMode) {
          engine.setMarqueeMode(false);
          return;
        }
        if (snapshot.segmentMode) {
          engine.cancelSegmentMode();
          return;
        }
        if (snapshot.measureHasStart) {
          engine.cancelarPuntoMedicion();
          return;
        }
        if (snapshot.measureMode) {
          engine.terminarMedicion();
          return;
        }
        if (snapshot.selectedMeasureId) {
          engine.selectMeasure(null);
          return;
        }
        if (snapshot.selectedNoteId) {
          engine.selectNote(null);
          return;
        }
        if (snapshot.markedUids.length) {
          engine.clearMarked();
          return;
        }
        if (snapshot.selectedUid !== null || snapshot.selectedGroupId !== null) {
          engine.elegir(null);
          return;
        }
      }

      if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (snapshot.meshEdit?.active) {
          e.preventDefault();
          engine.exitMeshEditMode(true);
          return;
        }
        if (
          snapshot.workspaceMode === '3d' &&
          snapshot.cameraMode === 'o' &&
          snapshot.selectedObject &&
          !snapshot.selectedObject.lk &&
          !snapshot.selectedObject.groupLocked &&
          !SHAPE_DEFS[snapshot.selectedObject.tipo]?.is2D &&
          snapshot.selectedObject.tipo !== 'Punto' &&
          snapshot.selectedObject.tipo !== 'Segmento'
        ) {
          e.preventDefault();
          engine.enterMeshEditMode();
          return;
        }
      }

      if (snapshot.meshEdit?.active && snapshot.cameraMode === 'o') {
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
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
          e.preventDefault();
          engine.selectAllMeshEdit();
          return;
        }
      }

      // Orbit mode: plain arrow keys pan the scene; Alt + arrow keys nudge selection
      if (snapshot.cameraMode === 'o' && !e.ctrlKey && !e.metaKey) {
        const orbitArrow = mapOrbitArrow(e.key);
        if (orbitArrow) {
          if (e.altKey) {
            const hasTarget =
              snapshot.selectedUid !== null ||
              snapshot.selectedGroupId !== null ||
              snapshot.markedUids.length > 0;
            if (hasTarget) {
              e.preventDefault();
              const step = e.shiftKey ? 0.05 : snapshot.paso || 0.1;
              const dx =
                e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
              const dy =
                e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0;
              engine.nudgeSelection(dx, dy);
              return;
            }
          } else {
            e.preventDefault();
            engine.setOrbitPanKey(orbitArrow, true);
            if (e.shiftKey) engine.setOrbitPanKey('sh', true);
            return;
          }
        } else if (e.key === 'Shift') {
          engine.setOrbitPanKey('sh', true);
        }
      }

      // Match custom user shortcuts
      for (const actionId of Object.keys(DEFAULT_SHORTCUTS) as ShortcutActionId[]) {
        const combo = shortcuts[actionId];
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
  }, [
    anyModalOpen,
    editingNoteId,
    rightNotesOpen,
    handleToggleSnapCycle,
    handleToggleTheme,
    requestNewScene,
    requestOpenScene,
    shortcuts,
    snapshot,
  ]);

  useEffect(() => {
    if (anyModalOpen || snapshot.cameraMode !== 'o') {
      engineRef.current?.clearOrbitPanKeys();
    }
    if (anyModalOpen || snapshot.cameraMode === 'o') {
      engineRef.current?.clearMoveKeys();
    }
  }, [anyModalOpen, snapshot.cameraMode]);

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
    snapshot.cameraMode === 'o' &&
    !snapshot.meshEdit?.active &&
    !snapshot.selectedGroup &&
    snapshot.markedUids.length < 2 &&
    !!snapshot.selectedObject &&
    !snapshot.selectedObject.lk &&
    !snapshot.selectedObject.groupLocked &&
    !SHAPE_DEFS[snapshot.selectedObject.tipo]?.is2D &&
    snapshot.selectedObject.tipo !== 'Punto' &&
    snapshot.selectedObject.tipo !== 'Segmento';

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
        onToggleMarqueeMode={() => engineRef.current?.toggleMarqueeMode()}
        onToggleNoteMode={() => engineRef.current?.alternarModoNota()}
        onToggleNotesVisible={() =>
          engineRef.current?.setNotesVisible(!snapshot.notesVisible)
        }
        rightNotesOpen={rightNotesOpen}
        onOpenNotesPanel={handleOpenNotesPanel}
      />

      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {panelsOpen && (
          <LeftPanel
            snapshot={snapshot}
            onChangeDim={(ax, v) => engineRef.current?.setDimension(ax, v)}
            onChangeSheetOrientation={(ori) =>
              engineRef.current?.setSheetOrientation(ori)
            }
            onChangeMarkerScale2D={handleChangeMarkerScale2D}
            onAddPrimitive={(t) => engineRef.current?.startPlacePrimitive(t)}
            onAddPuntoCoords={(coords) =>
              engineRef.current?.addPunto(coords, { select: true, commit: true })
            }
            onStartSegmentMode={() => engineRef.current?.startSegmentMode()}
            onConnectMarkedPuntos={() => engineRef.current?.connectMarkedPuntos()}
            onAutocomplete={() => engineRef.current?.autocompleteFromPointsAndSegments()}
            onImportObj={(files) => engineRef.current?.importObjFiles(files)}
            onSelectObject={(uid) => engineRef.current?.selectByUid(uid)}
            onSelectGroup={(gid) => engineRef.current?.selectGroupById(gid)}
            onToggleMarked={(uid, chk) => engineRef.current?.toggleMarked(uid, chk)}
            onClearMarked={() => engineRef.current?.clearMarked()}
            onToggleMarqueeMode={() => engineRef.current?.toggleMarqueeMode()}
            onGroupMarked={(name) => engineRef.current?.agrupar(name) ?? false}
            onDuplicateMarked={() => engineRef.current?.duplicarMarcados()}
            onDeleteMarked={() => engineRef.current?.eliminarMarcados()}
            onCameraMode={(m) => engineRef.current?.setCameraMode(m)}
            onWalkHere={() => engineRef.current?.walkHere()}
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

          <MeasureOverlay
            measureLabels={measureLabels}
            placementTag={placementTag}
            selectionBox={selectionBox}
            marqueeMode={snapshot.marqueeMode}
            pendingPlacement={snapshot.pendingPlacement}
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

          {snapshot.meshEdit?.active && snapshot.cameraMode === 'o' && (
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
            />
          )}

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
        </main>

        {panelsOpen && (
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
            onToggleObjectShowDims={(uid, show) =>
              engineRef.current?.setObjectShowDims(uid, show)
            }
            onSetObjShadow={(en) => engineRef.current?.setSelectedShadow(en)}
            onSetObjSunRay={(en) => engineRef.current?.setSelectedSunRay(en)}
            onToggleLock={() => engineRef.current?.toggleSelectedLock()}
            onSetObjCollision={(col) => engineRef.current?.setSelectedCollision(col)}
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
            onSetGroupShadow={(en) => engineRef.current?.setGroupShadow(en)}
            onSetGroupSunRay={(en) => engineRef.current?.setGroupSunRay(en)}
            onToggleGroupLock={() => engineRef.current?.toggleGroupLock()}
            onDuplicateGroup={() => engineRef.current?.dupG()}
            onPlaceGroupOnFloor={() => engineRef.current?.apoyarGrupoEnPiso()}
            onDeleteGroup={() => engineRef.current?.deleteSelectedGroup()}
            onUngroup={() => engineRef.current?.desagrupar()}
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
          />
        )}
      </div>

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

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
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

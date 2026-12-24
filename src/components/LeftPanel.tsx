import { normalizeText, SECTION_TAB, TAB_LABEL, type LeftTab, type ToolEntry } from '../constants/toolIndex';
import {
  ArrowLeftRight,
  BoxSelect,
  Camera,
  ChevronDown,
  ChevronRight,
  Circle,
  CloudFog,
  CloudRain,
  Coins,
  Copy,
  Crosshair,
  DraftingCompass,
  Eye,
  EyeOff,
  Film,
  Flag,
  Footprints,
  FolderPlus,
  Gauge,
  Gem,
  GitCommitHorizontal,
  Heart,
  KeyRound,
  Layers,
  LayoutGrid,
  ListChecks,
  Lock,
  Magnet,
  MapPin,
  Mountain,
  MoveHorizontal,
  Paintbrush,
  Plane,
  Play,
  Plus,
  RotateCcw,
  Ruler,
  Scissors,
  Search,
  Snowflake,
  Sparkles,
  Spline,
  Square,
  Star,
  StickyNote,
  Sun,
  Target,
  Timer,
  Trash2,
  Unlock,
  Upload,
  User,
  Variable,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { IndeterminateCheckbox } from './IndeterminateCheckbox';
import {
  CAMERA_HELP,
  PRIMITIVES_2D,
  PRIMITIVES_3D,
  SNAP_OPTIONS,
  SNAP_OPTIONS_2D,
} from '../constants/shapes';
import type {
  CameraMode,
  CollectibleKind,
  EngineSnapshot,
  FloorGuidePresetId,
  FloorGuideShape,
  FloorGuideZone,
  MeasureUnit,
  NpcAvatarPreset,
  PbrPresetId,
  PlayAvatarConfig,
  PlayHudConfig,
  PlayHudCounterMode,
  PlayQuestDef,
  PlayQuestGoalKind,
  PlaySoundSettings,
  PlayTimerMode,
  PlayTimerOutAction,
  PlayVariableDef,
  PlayVariableIcon,
  RtsResourceType,
  RtsUnitKind,
  SceneEnvironmentConfig,
  ShapeType,
  SheetOrientation,
  SkyPresetId,
  SoundAmbiencePreset,
  TerrainBrushMode,
  TerrainConfig,
  TerrainPresetId,
  TransformGizmoMode,
  Vec3,
  VehicleKind,
  ViewPreset,
  WeatherEffectKind,
  WorkspaceDim,
} from '../types/scene';
import { SKY_PRESETS } from '../utils/environment';
import { NPC_PRESET_OPTIONS, PLAY_QUEST_GOAL_OPTIONS } from '../utils/gameLogic';
import { fmt, num } from '../utils/math';
import { PBR_PRESETS } from '../utils/pbrTextures';
import { PLAY_AVATAR_PRESETS } from '../utils/playPhysics';
import { SOUND_AMBIENCE_OPTIONS } from '../utils/soundEngine';
import {
  MAX_SUN_AZIMUTH_DEG,
  MAX_SUN_ELEVATION_DEG,
  MIN_SUN_AZIMUTH_DEG,
  MIN_SUN_ELEVATION_DEG,
} from '../utils/solarMath';
import { TERRAIN_PRESETS } from '../utils/terrain';
import { FLOOR_GUIDE_COLORS, FLOOR_GUIDE_PRESETS } from '../utils/floorGuides';
import {
  NPC_ROLE_TEMPLATES,
  PUZZLE_PREFAB_PRESETS,
  type NpcRoleTemplateId,
  type PuzzlePrefabKind,
} from '../utils/puzzlePrefabs';
import { VEHICLE_PRESET_BUTTONS } from '../utils/vehiclePrefabs';
import { RTS_RESOURCE_META, RTS_RESOURCE_TYPES, RTS_UNIT_DEFS } from '../utils/rts';

interface LeftPanelProps {
  snapshot: EngineSnapshot;
  onChangeDim: (axis: keyof WorkspaceDim, val: number) => void;
  onChangeSheetOrientation: (orientation: SheetOrientation) => void;
  onChangeMarkerScale2D: (scale: number) => void;
  onAddPrimitive: (t: ShapeType) => void;
  onAddTriggerZone: () => void;
  onAddCollectible: (kind: CollectibleKind) => void;
  onAddVehicle: (kind: VehicleKind) => void;
  onAddNpc: (preset?: NpcAvatarPreset) => void;
  onAddNpcRole: (role: NpcRoleTemplateId) => void;
  onAddPuzzle: (kind: PuzzlePrefabKind) => void;
  onAddResourceNode: (resourceType: RtsResourceType) => void;
  onAddRtsStarterKit: () => void;
  onAddRtsUnit: (kind: RtsUnitKind) => void;
  onSetShowTriggerLinks: (enabled: boolean) => void;
  onValidateGameSetup: () => void;
  onAddPuntoCoords: (coords: Vec3) => void;
  onStartSegmentMode: () => void;
  onConnectMarkedPuntos: () => void;
  onAutocomplete: () => void;
  onImportObj: (files: FileList) => void;
  onSelectObject: (uid: number) => void;
  onSelectGroup: (gid: number) => void;
  onToggleMarked: (uid: number, checked: boolean) => void;
  onClearMarked: () => void;
  onToggleMarqueeMode: () => void;
  onGroupMarked: (name: string) => boolean;
  onDuplicateMarked: () => void;
  onDeleteMarked: () => void;
  onCameraMode: (m: CameraMode) => void;
  onWalkHere: () => void;
  onTogglePlacePlaySpawn: () => void;
  onClearPlaySpawn: () => void;
  onTogglePlacePlayCheckpoint: () => void;
  onRemovePlayCheckpoint: (id: string) => void;
  onClearPlayCheckpoints: () => void;
  onTogglePlacePlayGoal: () => void;
  onClearPlayGoal: () => void;
  onSetPlayMaxLives: (lives: number) => void;
  onSetPlayAvatar: (patch: Partial<PlayAvatarConfig>) => void;
  onImportCustomPlayAvatar: (files: FileList) => void;
  onClearCustomPlayAvatar: () => void;
  onSetPlayHud: (patch: Partial<PlayHudConfig>) => void;
  onSetSoundSettings: (patch: Partial<PlaySoundSettings>) => void;
  onAddPlayVariable: () => void;
  onUpdatePlayVariable: (id: string, patch: Partial<PlayVariableDef>) => void;
  onRemovePlayVariable: (id: string) => void;
  onAddPlayQuest: () => void;
  onUpdatePlayQuest: (id: string, patch: Partial<PlayQuestDef>) => void;
  onRemovePlayQuest: (id: string) => void;
  onStartPlay: () => void;
  onStartPlayFromLevel: () => void;
  onSetAllCollisions: (col: boolean) => void;
  onChangeSunElevation: (deg: number, commit?: boolean) => void;
  onChangeSunAzimuth: (deg: number, commit?: boolean) => void;
  onSetShowSunGuide: (show: boolean) => void;
  onSetAllShadows: (enabled: boolean) => void;
  onSetAllSunRays: (enabled: boolean) => void;
  onApplySkyPreset: (preset: SkyPresetId) => void;
  onSetEnvironment: (patch: Partial<SceneEnvironmentConfig>, commit?: boolean) => void;
  onViewPreset: (v: ViewPreset) => void;
  onChangeSnap: (val: number) => void;
  onToggleVertexSnap: () => void;
  onSetTransformGizmoEnabled: (enabled: boolean) => void;
  onChangeTransformGizmoMode: (mode: TransformGizmoMode) => void;
  onChangeMeasureUnit: (unit: MeasureUnit) => void;
  onToggleMeasure: () => void;
  onToggleMeasureParallel: () => void;
  onToggleMeasureCota: () => void;
  onToggleMeasureAngle: () => void;
  onCancelMeasurePoint: () => void;
  onClearMeasures: () => void;
  onToggleNoteMode: () => void;
  onToggleNotesVisible: () => void;
  rightNotesOpen: boolean;
  onOpenNotesPanel: () => void;
  onCapturePng: () => void;
  onToggleObjectHidden: (uid: number) => void;
  onToggleGroupHidden: (gid: number) => void;
  onToggleGroupLock: (gid: number) => void;
  onSoloGroupLayer: (gid: number) => void;
  onShowAllObjects: () => void;
  onSetSectionCut: (enabled: boolean, cutZ?: number) => void;
  onSetPerformanceMode: (enabled: boolean) => void;
  onSetTerrainEnabled: (enabled: boolean) => void;
  onApplyTerrainPreset: (preset: TerrainPresetId) => void;
  onUpdateTerrainConfig: (patch: Partial<TerrainConfig>, commit?: boolean) => void;
  onSetTerrainTextureImage: (file: File) => void;
  onClearTerrainTextureImage: () => void;
  onSetTerrainBrush: (mode: TerrainBrushMode, radius?: number, strength?: number) => void;
  onClearTerrainSculpt: () => void;
  onResetTerrainFlat: () => void;
  onAddFloorPlaneObject: () => void;
  onSetFloorGuidesEnabled: (enabled: boolean) => void;
  onSetFloorGuidesOptions: (patch: { snapToZones?: boolean; showInPlay?: boolean }) => void;
  onApplyFloorGuidePreset: (preset: FloorGuidePresetId) => void;
  onAddFloorGuideZone: (shape: FloorGuideShape) => void;
  onSelectFloorGuideZone: (id: string | null) => void;
  onUpdateFloorGuideZone: (id: string, patch: Partial<FloorGuideZone>, commit?: boolean) => void;
  onDuplicateFloorGuideZone: (id: string) => void;
  onRemoveFloorGuideZone: (id: string) => void;
  onClearFloorGuideZones: () => void;
  onCenterSelectedInFloorGuide: (id: string) => void;
  jumpTo?: ToolEntry | null;
  jumpDone?: () => void;
  onOpenSearch: () => void;
  onOpenLogic: () => void;
  onOpenRules: () => void;
}

const SectionHeader: React.FC<{
  title: string;
  open: boolean;
  onToggle: () => void;
}> = ({ title, open, onToggle }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-expanded={open}
    className="w-full flex items-center gap-1.5 py-2 text-left text-[12.5px] font-semibold text-sky-700 dark:text-sky-400 hover:text-sky-600 dark:hover:text-sky-300 border-b border-zinc-200/70 dark:border-zinc-800/80"
  >
    {open ? (
      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
    ) : (
      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
    )}
    <span>{title}</span>
  </button>
);

export const LeftPanel: React.FC<LeftPanelProps> = ({
  snapshot,
  onChangeDim,
  onChangeSheetOrientation,
  onChangeMarkerScale2D,
  onAddPrimitive,
  onAddTriggerZone,
  onAddCollectible,
  onAddVehicle,
  onAddNpc,
  onAddNpcRole,
  onAddPuzzle,
  onAddResourceNode,
  onAddRtsStarterKit,
  onAddRtsUnit,
  onSetShowTriggerLinks,
  onValidateGameSetup,
  onAddPuntoCoords,
  onStartSegmentMode,
  onConnectMarkedPuntos,
  onAutocomplete,
  onImportObj,
  onSelectObject,
  onSelectGroup,
  onToggleMarked,
  onClearMarked,
  onToggleMarqueeMode,
  onGroupMarked,
  onDuplicateMarked,
  onDeleteMarked,
  onCameraMode,
  onWalkHere,
  onTogglePlacePlaySpawn,
  onClearPlaySpawn,
  onTogglePlacePlayCheckpoint,
  onRemovePlayCheckpoint,
  onClearPlayCheckpoints,
  onTogglePlacePlayGoal,
  onClearPlayGoal,
  onSetPlayMaxLives,
  onSetPlayAvatar,
  onImportCustomPlayAvatar,
  onClearCustomPlayAvatar,
  onSetPlayHud,
  onSetSoundSettings,
  onAddPlayVariable,
  onUpdatePlayVariable,
  onRemovePlayVariable,
  onAddPlayQuest,
  onUpdatePlayQuest,
  onRemovePlayQuest,
  onStartPlay,
  onStartPlayFromLevel,
  onSetAllCollisions,
  onChangeSunElevation,
  onChangeSunAzimuth,
  onSetShowSunGuide,
  onSetAllShadows,
  onSetAllSunRays,
  onApplySkyPreset,
  onSetEnvironment,
  onViewPreset,
  onChangeSnap,
  onToggleVertexSnap,
  onSetTransformGizmoEnabled,
  onChangeTransformGizmoMode,
  onChangeMeasureUnit,
  onToggleMeasure,
  onToggleMeasureParallel,
  onToggleMeasureCota,
  onToggleMeasureAngle,
  onCancelMeasurePoint,
  onClearMeasures,
  onToggleNoteMode,
  onToggleNotesVisible,
  rightNotesOpen,
  onOpenNotesPanel,
  onCapturePng,
  onToggleObjectHidden,
  onToggleGroupHidden,
  onToggleGroupLock,
  onSoloGroupLayer,
  onShowAllObjects,
  onSetSectionCut,
  onSetPerformanceMode,
  onSetTerrainEnabled,
  onApplyTerrainPreset,
  onUpdateTerrainConfig,
  onSetTerrainTextureImage,
  onClearTerrainTextureImage,
  onSetTerrainBrush,
  onClearTerrainSculpt,
  onResetTerrainFlat,
  onAddFloorPlaneObject,
  onSetFloorGuidesEnabled,
  onSetFloorGuidesOptions,
  onApplyFloorGuidePreset,
  onAddFloorGuideZone,
  onSelectFloorGuideZone,
  onUpdateFloorGuideZone,
  onDuplicateFloorGuideZone,
  onRemoveFloorGuideZone,
  onClearFloorGuideZones,
  onCenterSelectedInFloorGuide,
  jumpTo,
  jumpDone,
  onOpenSearch,
  onOpenLogic,
  onOpenRules,
}) => {
  const is2D = snapshot.workspaceMode === '2d';
  const unitMul = is2D ? 100 : 1;
  const unitSuffix = is2D ? 'cm' : 'm';
  const snapList = is2D ? SNAP_OPTIONS_2D : SNAP_OPTIONS;

  const [sec, setSec] = useState({
    dim: true,
    add: true,
    objs: true,
    layers: true,
    terrain: true,
    floorGuides: true,
    cam: true,
    light: true,
    view: true,
    player: true,
    hud: true,
    sound: true,
    logic: true,
  });

  const [savedTab, setSavedTab] = useState<LeftTab>(() => {
    try {
      const v = localStorage.getItem('c3d-left-tab');
      return v === 'escenario' || v === 'juego' ? v : 'construir';
    } catch {
      return 'construir';
    }
  });
  const tab: LeftTab = is2D && savedTab === 'juego' ? 'construir' : savedTab;
  const setTab = (next: LeftTab) => {
    setSavedTab(next);
    try {
      localStorage.setItem('c3d-left-tab', next);
    } catch {
      // sin almacenamiento disponible
    }
  };
  const asideRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const key = jumpTo?.section;
    if (!key) return;
    setTab(SECTION_TAB[key]);
    setSec((prev) => ({ ...prev, [key]: true }));
    window.setTimeout(() => {
      const root = asideRef.current?.querySelector<HTMLElement>(`[data-section="${key}"]`);
      if (!root) return;
      let target: HTMLElement = root.querySelector('button') ?? root;
      if (jumpTo.find) {
        const needle = normalizeText(jumpTo.find);
        const match = Array.from(root.querySelectorAll<HTMLElement>('button,label,span,p')).find((el) =>
          normalizeText(`${el.textContent} ${el.title}`).includes(needle)
        );
        if (match) target = match.closest<HTMLElement>('button,label') ?? match;
      }
      target.scrollIntoView({ block: 'center' });
      target.style.outline = '3px solid #f59e0b';
      window.setTimeout(() => {
        target.style.outline = '';
      }, 2200);
    }, 60);
    jumpDone?.();
  }, [jumpTo]);

  const [ptCoordsState, setPtCoordsState] = useState<{
    is2D: boolean;
    x: string;
    y: string;
    z: string;
  }>(() =>
    is2D
      ? { is2D: true, x: '5', y: '5', z: '0' }
      : { is2D: false, x: '1', y: '1', z: '0' }
  );
  const [focusedAxis, setFocusedAxis] = useState<keyof WorkspaceDim | null>(null);
  const [axisDraft, setAxisDraft] = useState('');
  const [groupName, setGroupName] = useState('');
  const [objFilter, setObjFilter] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<number, boolean>>({});
  const [npcPresetPick, setNpcPresetPick] = useState<NpcAvatarPreset>('casual');

  const ptCoords =
    ptCoordsState.is2D === is2D
      ? ptCoordsState
      : is2D
      ? { is2D: true, x: '5', y: '5', z: '0' }
      : { is2D: false, x: '1', y: '1', z: '0' };

  const toggleGroupCollapse = (gid: number) =>
    setCollapsedGroups((prev) => ({ ...prev, [gid]: !prev[gid] }));

  const handleCreatePointAtCoords = () => {
    const x = num(ptCoords.x) / unitMul;
    const y = num(ptCoords.y) / unitMul;
    const z = is2D ? 0 : num(ptCoords.z);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
    onAddPuntoCoords({ x, y, z });
  };

  const handleDimInput = (axis: keyof WorkspaceDim, raw: string) => {
    setAxisDraft(raw);
    const v = num(raw);
    const meters = v / unitMul;
    const minM = is2D ? 0.1 : 0.5;
    if (meters >= minM && meters <= 1000) {
      onChangeDim(axis, meters);
    }
  };

  const toggle = (k: keyof typeof sec) =>
    setSec((prev) => ({ ...prev, [k]: !prev[k] }));

  const markedCount = snapshot.markedUids.length;
  const markedSet = new Set(snapshot.markedUids);
  const shadowEligibleCount = snapshot.objects.filter(
    (o) => o.tipo !== 'Punto'
  ).length;

  const renderObjectRow = (
    o: EngineSnapshot['objects'][number],
    indented: boolean
  ) => {
    const isSelected = snapshot.selectedUid === o.uid;
    const isHiddenEff = !!o.hidden || !!o.groupHidden;
    const objNoteCount = snapshot.notes.filter((n) => n.targetUid === o.uid).length;
    return (
      <div
        key={o.uid}
        className={`flex items-center gap-1 my-0.5 ${indented ? 'pl-3.5' : ''}`}
      >
        <input
          type="checkbox"
          checked={markedSet.has(o.uid)}
          onChange={(e) => onToggleMarked(o.uid, e.target.checked)}
          title="Marcar para agrupar o editar juntos"
          className="rounded border-zinc-300 dark:border-zinc-600 accent-sky-500 cursor-pointer"
        />
        <button
          type="button"
          onClick={() => onToggleObjectHidden(o.uid)}
          data-testid={`obj-vis-toggle-${o.uid}`}
          title={o.hidden ? 'Mostrar objeto en el editor' : 'Ocultar objeto en el editor (sigue visible en Jugar)'}
          className={`p-1 rounded border transition-colors shrink-0 ${
            isHiddenEff
              ? 'border-zinc-300 dark:border-zinc-700 bg-zinc-200/70 dark:bg-zinc-900 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
              : 'border-transparent hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-500 hover:text-sky-600 dark:hover:text-sky-400'
          }`}
        >
          {isHiddenEff ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
        </button>
        <button
          type="button"
          onClick={() => onSelectObject(o.uid)}
          className={`flex-1 min-w-0 flex items-center justify-between gap-1 px-2 py-1 rounded text-xs text-left truncate border transition-colors ${
            isSelected
              ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-zinc-900 dark:text-amber-100 font-medium'
              : isHiddenEff
              ? 'border-zinc-200/60 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/50 text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              : 'border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/70 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
          }`}
        >
          <span className={`truncate ${isHiddenEff ? 'line-through decoration-zinc-400/70' : ''}`}>
            {o.nombre}
          </span>
          <span className="flex items-center gap-1 shrink-0 text-[11px]">
            {objNoteCount > 0 && (
              <span
                title={`${objNoteCount} nota${objNoteCount > 1 ? 's' : ''} (tocá el objeto para expandir)`}
                className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-mono-num"
              >
                <StickyNote className="w-3 h-3" />
                {objNoteCount > 1 && <span>{objNoteCount}</span>}
              </span>
            )}
            {o.collectible ? (
              <span
                title={
                  o.collectible.kind === 'key'
                    ? `Llave coleccionable (${o.collectible.keyName || 'Llave'})`
                    : o.collectible.kind === 'gem'
                    ? `Gema coleccionable (+${o.collectible.points} pts)`
                    : `Coleccionable (+${o.collectible.points} pts)`
                }
              >
                {o.collectible.kind === 'key'
                  ? '🔑'
                  : o.collectible.kind === 'gem'
                  ? '💎'
                  : o.collectible.kind === 'coin'
                  ? '🪙'
                  : '✨'}
              </span>
            ) : null}
            {o.isTriggerZone || o.triggers.length > 0 ? (
              <span title="Tiene disparadores o zona sensor">
                <Zap className="w-3 h-3 text-cyan-500" />
              </span>
            ) : null}
            {o.motion && o.motion.mode !== 'none' ? (
              <span title="Objeto con movimiento animado">
                <Film className="w-3 h-3 text-violet-500" />
              </span>
            ) : null}
            {o.vehicle?.enabled ? (
              <span title={`Vehículo manejable (${o.vehicle.kind})`}>
                {o.vehicle.kind === 'bici'
                  ? '🚲'
                  : o.vehicle.kind === 'moto'
                  ? '🏍️'
                  : o.vehicle.kind === 'camion'
                  ? '🚚'
                  : o.vehicle.kind === 'tractor'
                  ? '🚜'
                  : '🚗'}
              </span>
            ) : null}
            {o.npc?.enabled ? (
              <span title={`Persona animada (${o.npc.preset})`}>
                <User className="w-3 h-3 text-emerald-500" />
              </span>
            ) : null}
            {o.lk && <Lock className="w-3 h-3 text-amber-500" />}
            {o.col && <span title="Con colisión">🧱</span>}
          </span>
        </button>
      </div>
    );
  };

  return (
    <aside className="w-[276px] shrink-0 h-full border-r border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 text-zinc-800 dark:text-zinc-100 overflow-y-auto cad-scroll px-3 pb-6 pt-1 text-[12.5px] z-10" ref={asideRef}>
      <div className="sticky -top-1 z-20 -mx-3 px-3 pt-2 pb-1.5 bg-white dark:bg-zinc-900 space-y-1.5">
        <button type="button" data-testid="open-tool-search" onClick={onOpenSearch}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-500 hover:border-sky-400">
          <Search className="w-3.5 h-3.5" />
          <span className="mr-auto">Buscar herramienta</span>
          <kbd className="text-[10px]">Ctrl+K</kbd>
        </button>
        <div role="tablist" className="flex gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-950">
          {(['construir', 'escenario', 'juego'] as const)
            .filter((id) => !(is2D && id === 'juego'))
            .map((id) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id}
                data-testid={`left-tab-${id}`} onClick={() => setTab(id)}
                className={`flex-1 py-1 rounded-md text-[11.5px] font-medium ${
                  tab === id
                    ? 'bg-white dark:bg-zinc-800 text-sky-700 dark:text-sky-300 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}>
                {TAB_LABEL[id]}
              </button>
            ))}
        </div>
      </div>
      <div data-section="dim" hidden={tab !== 'escenario'}>
      {/* 1. Workspace Dimensions */}
      <SectionHeader
        title={is2D ? 'Hoja A4 (cm)' : 'Espacio de trabajo (metros)'}
        open={sec.dim}
        onToggle={() => toggle('dim')}
      />
      {sec.dim && (
        <div className="py-2 space-y-2">
          {is2D && (
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onChangeSheetOrientation('portrait')}
                className={`px-2 py-1 rounded text-[11px] font-medium border flex items-center justify-center gap-1.5 transition-colors ${
                  snapshot.sheetOrientation === 'portrait'
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <span className="inline-block w-2 h-3 border border-current rounded-[1px]" />
                <span>Vertical</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeSheetOrientation('landscape')}
                className={`px-2 py-1 rounded text-[11px] font-medium border flex items-center justify-center gap-1.5 transition-colors ${
                  snapshot.sheetOrientation === 'landscape'
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <span className="inline-block w-3 h-2 border border-current rounded-[1px]" />
                <span>Horizontal</span>
              </button>
            </div>
          )}

          <div className={`grid ${is2D ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
            {(is2D ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((axis) => (
              <label key={axis} className="block">
                <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-0.5">
                  {is2D
                    ? axis === 'x'
                      ? 'Ancho X (cm)'
                      : 'Largo Y (cm)'
                    : axis === 'x'
                    ? 'Largo X'
                    : axis === 'y'
                    ? 'Ancho Y'
                    : 'Alto Z'}
                </span>
                <input
                  type="text"
                  value={
                    focusedAxis === axis
                      ? axisDraft
                      : fmt(snapshot.dim[axis] * unitMul)
                  }
                  onFocus={() => {
                    setFocusedAxis(axis);
                    setAxisDraft(fmt(snapshot.dim[axis] * unitMul));
                  }}
                  onBlur={() =>
                    setFocusedAxis((cur) => (cur === axis ? null : cur))
                  }
                  onChange={(e) => handleDimInput(axis, e.target.value)}
                  title={
                    is2D
                      ? 'Medida de la hoja en cm (hasta 1000 m)'
                      : 'Entre 0,5 y 1000 m'
                  }
                  className="w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </label>
            ))}
          </div>
          {is2D && (
            <div className="pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-zinc-600 dark:text-zinc-300 font-medium">
                  Escala visual de puntos
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono-num text-sky-600 dark:text-sky-400 font-semibold">
                    {fmt(snapshot.markerScale2D, 2)}×
                  </span>
                  {Math.abs(snapshot.markerScale2D - 1) > 0.02 && (
                    <button
                      type="button"
                      onClick={() => onChangeMarkerScale2D(1)}
                      title="Restablecer escala visual a 1×"
                      className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-[10px] text-zinc-700 dark:text-zinc-200"
                    >
                      1×
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={0.3}
                max={3}
                step={0.05}
                value={snapshot.markerScale2D}
                onChange={(e) => onChangeMarkerScale2D(Number(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
              <p className="text-[10.5px] leading-snug text-zinc-500 dark:text-zinc-400">
                Ajusta el tamaño visual de puntos, vértices e imán sin alterar las medidas en cm.
              </p>
            </div>
          )}
          <p className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
            {is2D ? (
              <>
                Origen (0 ; 0) en el rincón inferior izquierdo de la hoja.{' '}
                <span className="text-red-500 font-semibold">X</span> derecha,{' '}
                <span className="text-emerald-500 font-semibold">Y</span> arriba.
              </>
            ) : (
              <>
                Origen (0 ; 0 ; 0) en el rincón frontal izquierdo.{' '}
                <span className="text-red-500 font-semibold">X</span> derecha,{' '}
                <span className="text-emerald-500 font-semibold">Y</span> fondo,{' '}
                <span className="text-blue-500 font-semibold">Z</span> arriba.
              </>
            )}
          </p>
        </div>
      )}

      </div>
      <div data-section="add" hidden={tab !== 'construir'}>
      {/* 2. Add Objects */}
      <SectionHeader
        title={is2D ? 'Agregar a la hoja' : 'Agregar objeto'}
        open={sec.add}
        onToggle={() => toggle('add')}
      />
      {sec.add && (
        <div className="py-2 space-y-2">
          {!is2D && (
            <div>
              <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Cuerpos (3D)
              </div>
              <div className="grid grid-cols-2 gap-1">
                {PRIMITIVES_3D.map((shape) => {
                  const active =
                    snapshot.pendingPlacement?.kind === 'prim' &&
                    snapshot.pendingPlacement.tipo === shape;
                  return (
                    <button
                      key={shape}
                      type="button"
                      onClick={() => onAddPrimitive(shape)}
                      className={`px-2 py-1.5 rounded text-xs font-medium border text-left truncate transition-colors ${
                        active
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                          : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      + {shape}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                data-testid="add-trigger-zone-btn"
                onClick={onAddTriggerZone}
                title="Hacé clic en el piso o plataforma para ubicar una zona sensor invisible al jugar"
                className={`mt-1.5 w-full px-2 py-1.5 rounded text-xs font-medium border border-dashed flex items-center justify-center gap-1.5 transition-colors ${
                  snapshot.pendingPlacement?.kind === 'trigger_zone'
                    ? 'border-cyan-500 bg-cyan-500/20 text-cyan-900 dark:text-cyan-100 ring-1 ring-cyan-400'
                    : 'border-cyan-400/70 dark:border-cyan-700 bg-cyan-50/70 dark:bg-cyan-950/30 hover:bg-cyan-100/80 dark:hover:bg-cyan-900/40 text-cyan-800 dark:text-cyan-200'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                <span>+ Zona invisible (Disparador)</span>
              </button>
              <div className="mt-1.5 grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="add-coin-btn"
                  onClick={() => onAddCollectible('coin')}
                  title="Hacé clic en la escena para colocar una moneda coleccionable (+10 pts)"
                  className={`px-1.5 py-1.5 rounded text-[11px] font-medium border flex items-center justify-center gap-1 transition-colors ${
                    snapshot.pendingPlacement?.kind === 'collectible' &&
                    snapshot.pendingPlacement.collectibleKind === 'coin'
                      ? 'border-amber-500 bg-amber-500/25 text-amber-900 dark:text-amber-100 ring-1 ring-amber-400'
                      : 'border-amber-400/60 dark:border-amber-700/80 bg-amber-50/80 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-800 dark:text-amber-200'
                  }`}
                >
                  <Coins className="w-3 h-3 text-amber-500 shrink-0" />
                  <span>+ Moneda</span>
                </button>
                <button
                  type="button"
                  data-testid="add-key-btn"
                  onClick={() => onAddCollectible('key')}
                  title="Hacé clic en la escena para colocar una llave donde quieras"
                  className={`px-1.5 py-1.5 rounded text-[11px] font-medium border flex items-center justify-center gap-1 transition-colors ${
                    snapshot.pendingPlacement?.kind === 'collectible' &&
                    snapshot.pendingPlacement.collectibleKind === 'key'
                      ? 'border-yellow-500 bg-yellow-500/25 text-yellow-900 dark:text-yellow-100 ring-1 ring-yellow-400'
                      : 'border-yellow-400/60 dark:border-yellow-700/80 bg-yellow-50/80 dark:bg-yellow-950/30 hover:bg-yellow-100 dark:hover:bg-yellow-900/40 text-yellow-800 dark:text-yellow-200'
                  }`}
                >
                  <KeyRound className="w-3 h-3 text-yellow-500 shrink-0" />
                  <span>+ Llave</span>
                </button>
                <button
                  type="button"
                  data-testid="add-gem-btn"
                  onClick={() => onAddCollectible('gem')}
                  title="Hacé clic en la escena para colocar una gema coleccionable (+25 pts)"
                  className={`px-1.5 py-1.5 rounded text-[11px] font-medium border flex items-center justify-center gap-1 transition-colors ${
                    snapshot.pendingPlacement?.kind === 'collectible' &&
                    snapshot.pendingPlacement.collectibleKind === 'gem'
                      ? 'border-sky-500 bg-sky-500/25 text-sky-900 dark:text-sky-100 ring-1 ring-sky-400'
                      : 'border-sky-400/60 dark:border-sky-700/80 bg-sky-50/80 dark:bg-sky-950/30 hover:bg-sky-100 dark:hover:bg-sky-900/40 text-sky-800 dark:text-sky-200'
                  }`}
                >
                  <Gem className="w-3 h-3 text-sky-500 shrink-0" />
                  <span>+ Gema</span>
                </button>
                <button
                  type="button"
                  data-testid="add-custom-item-btn"
                  onClick={() => onAddCollectible('custom')}
                  title="Hacé clic en la escena para colocar un objeto especial para el inventario"
                  className={`px-1.5 py-1.5 rounded text-[11px] font-medium border flex items-center justify-center gap-1 transition-colors ${
                    snapshot.pendingPlacement?.kind === 'collectible' &&
                    snapshot.pendingPlacement.collectibleKind === 'custom'
                      ? 'border-violet-500 bg-violet-500/25 text-violet-900 dark:text-violet-100 ring-1 ring-violet-400'
                      : 'border-violet-400/60 dark:border-violet-700/80 bg-violet-50/80 dark:bg-violet-950/30 hover:bg-violet-100 dark:hover:bg-violet-900/40 text-violet-800 dark:text-violet-200'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-violet-500 shrink-0" />
                  <span>+ Objeto</span>
                </button>
              </div>
              <div className="mt-2 pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800/80">
                <div className="text-[10.5px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Vehículos manejables (Jugar · Tecla E)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {VEHICLE_PRESET_BUTTONS.map((v) => {
                    const active =
                      snapshot.pendingPlacement?.kind === 'vehicle' &&
                      snapshot.pendingPlacement.vehicleKind === v.kind;
                    return (
                      <button
                        key={v.kind}
                        type="button"
                        data-testid={`add-vehicle-${v.kind}-btn`}
                        onClick={() => onAddVehicle(v.kind)}
                        title={v.title}
                        className={`px-1.5 py-1.5 rounded text-[11px] font-medium border flex items-center justify-center gap-1 transition-colors ${
                          active
                            ? 'border-sky-500 bg-sky-500/25 text-sky-900 dark:text-sky-100 ring-1 ring-sky-400'
                            : 'border-sky-400/60 dark:border-sky-700/80 bg-sky-50/80 dark:bg-sky-950/30 hover:bg-sky-100 dark:hover:bg-sky-900/40 text-sky-800 dark:text-sky-200'
                        }`}
                      >
                        <span aria-hidden="true">
                          {v.kind === 'bici'
                            ? '🚲'
                            : v.kind === 'moto'
                            ? '🏍️'
                            : v.kind === 'camion'
                            ? '🚚'
                            : v.kind === 'tractor'
                            ? '🚜'
                            : '🚗'}
                        </span>
                        <span>{v.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mt-2 pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800/80">
                <div className="text-[10.5px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Personas animadas (Caminar y hablar · E)
                </div>
                <div className="flex items-stretch gap-1">
                  <select
                    aria-label="Estilo de persona NPC"
                    data-testid="add-npc-preset-select"
                    value={npcPresetPick}
                    onChange={(e) =>
                      setNpcPresetPick(e.target.value as NpcAvatarPreset)
                    }
                    className="w-[96px] shrink-0 px-1.5 py-1.5 rounded text-[11px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200"
                  >
                    {NPC_PRESET_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    data-testid="add-npc-btn"
                    onClick={() => onAddNpc(npcPresetPick)}
                    title="Hacé clic en el piso o dentro de una habitación para colocar una persona que camina y habla"
                    className={`flex-1 min-w-0 px-2 py-1.5 rounded text-[11px] font-medium border flex items-center justify-center gap-1 transition-colors ${
                      snapshot.pendingPlacement?.kind === 'npc'
                        ? 'border-emerald-500 bg-emerald-500/25 text-emerald-900 dark:text-emerald-100 ring-1 ring-emerald-400'
                        : 'border-emerald-400/60 dark:border-emerald-700/80 bg-emerald-50/80 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200'
                    }`}
                  >
                    <User className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="truncate">+ Persona (NPC)</span>
                  </button>
                </div>
                <div className="mt-1.5 grid grid-cols-4 gap-1">
                  {NPC_ROLE_TEMPLATES.map((tpl) => {
                    const active =
                      snapshot.pendingPlacement?.kind === 'npc_role' &&
                      snapshot.pendingPlacement.npcRole === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        data-testid={`add-npc-role-${tpl.id}-btn`}
                        onClick={() => onAddNpcRole(tpl.id)}
                        title={tpl.title}
                        className={`px-1 py-1 rounded text-[10px] font-medium border truncate transition-colors ${
                          active
                            ? 'border-emerald-500 bg-emerald-500/25 text-emerald-900 dark:text-emerald-100 ring-1 ring-emerald-400'
                            : 'border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-zinc-700 dark:text-zinc-200'
                        }`}
                      >
                        {tpl.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mt-2 pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800/80">
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-[10.5px] font-medium text-zinc-500 dark:text-zinc-400">
                    Puzzles y mecánicas listas
                  </span>
                  <button
                    type="button"
                    data-testid="validate-game-setup-btn"
                    onClick={onValidateGameSetup}
                    title="Revisa si alguna conexión, puerta con llave o portal quedó roto"
                    className="text-[10px] font-medium text-cyan-700 dark:text-cyan-300 hover:underline"
                  >
                    Revisar
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {PUZZLE_PREFAB_PRESETS.map((pz) => {
                    const active =
                      snapshot.pendingPlacement?.kind === 'puzzle' &&
                      snapshot.pendingPlacement.puzzleKind === pz.kind;
                    const accentCls =
                      pz.accent === 'amber'
                        ? active
                          ? 'border-amber-500 bg-amber-500/25 text-amber-900 dark:text-amber-100 ring-1 ring-amber-400'
                          : 'border-amber-400/60 dark:border-amber-700/80 bg-amber-50/70 dark:bg-amber-950/25 hover:bg-amber-100/80 dark:hover:bg-amber-900/40 text-amber-800 dark:text-amber-200'
                        : pz.accent === 'yellow'
                        ? active
                          ? 'border-yellow-500 bg-yellow-500/25 text-yellow-900 dark:text-yellow-100 ring-1 ring-yellow-400'
                          : 'border-yellow-400/60 dark:border-yellow-700/80 bg-yellow-50/70 dark:bg-yellow-950/25 hover:bg-yellow-100/80 dark:hover:bg-yellow-900/40 text-yellow-800 dark:text-yellow-200'
                        : pz.accent === 'cyan'
                        ? active
                          ? 'border-cyan-500 bg-cyan-500/25 text-cyan-900 dark:text-cyan-100 ring-1 ring-cyan-400'
                          : 'border-cyan-400/60 dark:border-cyan-700/80 bg-cyan-50/70 dark:bg-cyan-950/25 hover:bg-cyan-100/80 dark:hover:bg-cyan-900/40 text-cyan-800 dark:text-cyan-200'
                        : pz.accent === 'violet'
                        ? active
                          ? 'border-violet-500 bg-violet-500/25 text-violet-900 dark:text-violet-100 ring-1 ring-violet-400'
                          : 'border-violet-400/60 dark:border-violet-700/80 bg-violet-50/70 dark:bg-violet-950/25 hover:bg-violet-100/80 dark:hover:bg-violet-900/40 text-violet-800 dark:text-violet-200'
                        : pz.accent === 'emerald'
                        ? active
                          ? 'border-emerald-500 bg-emerald-500/25 text-emerald-900 dark:text-emerald-100 ring-1 ring-emerald-400'
                          : 'border-emerald-400/60 dark:border-emerald-700/80 bg-emerald-50/70 dark:bg-emerald-950/25 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200'
                        : active
                        ? 'border-rose-500 bg-rose-500/25 text-rose-900 dark:text-rose-100 ring-1 ring-rose-400'
                        : 'border-rose-400/60 dark:border-rose-700/80 bg-rose-50/70 dark:bg-rose-950/25 hover:bg-rose-100/80 dark:hover:bg-rose-900/40 text-rose-800 dark:text-rose-200';
                    return (
                      <button
                        key={pz.kind}
                        type="button"
                        data-testid={`add-puzzle-${pz.kind}-btn`}
                        onClick={() => onAddPuzzle(pz.kind)}
                        title={pz.title}
                        className={`px-1.5 py-1.5 rounded text-[10.5px] font-medium border flex items-center justify-center gap-1 truncate transition-colors ${accentCls}`}
                      >
                        <span className="truncate">{pz.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
                <label className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-zinc-600 dark:text-zinc-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    data-testid="toggle-trigger-links"
                    checked={snapshot.showTriggerLinks}
                    onChange={(e) => onSetShowTriggerLinks(e.target.checked)}
                    className="accent-cyan-500"
                  />
                  <span>Mostrar flechas de conexión en editor</span>
                </label>
              </div>

              <div className="pt-2 border-t border-zinc-200/80 dark:border-zinc-700/70">
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    Aldea / RTS (recursos recolectables)
                  </span>
                  <button
                    type="button"
                    data-testid="add-rts-starter-kit-btn"
                    onClick={onAddRtsStarterKit}
                    title="Crea una arboleda, piedras, minas de oro y arbustos con inicio en 1ª persona listo para jugar"
                    className="px-1.5 py-0.5 rounded text-[10px] font-semibold border border-emerald-400/70 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 transition-colors"
                  >
                    + Kit aldea
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {RTS_RESOURCE_TYPES.map((rt) => {
                    const meta = RTS_RESOURCE_META[rt];
                    const active =
                      snapshot.pendingPlacement?.kind === 'rts_node' &&
                      snapshot.pendingPlacement.rtsResourceType === rt;
                    const colorCls =
                      rt === 'wood'
                        ? active
                          ? 'border-emerald-500 bg-emerald-500/25 text-emerald-900 dark:text-emerald-100 ring-1 ring-emerald-400'
                          : 'border-emerald-400/60 dark:border-emerald-700/80 bg-emerald-50/70 dark:bg-emerald-950/25 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200'
                        : rt === 'stone'
                        ? active
                          ? 'border-stone-500 bg-stone-500/25 text-stone-900 dark:text-stone-100 ring-1 ring-stone-400'
                          : 'border-stone-400/60 dark:border-stone-700/80 bg-stone-50/70 dark:bg-stone-900/40 hover:bg-stone-100/80 dark:hover:bg-stone-800/60 text-stone-800 dark:text-stone-200'
                        : rt === 'gold'
                        ? active
                          ? 'border-amber-500 bg-amber-500/25 text-amber-900 dark:text-amber-100 ring-1 ring-amber-400'
                          : 'border-amber-400/60 dark:border-amber-700/80 bg-amber-50/70 dark:bg-amber-950/25 hover:bg-amber-100/80 dark:hover:bg-amber-900/40 text-amber-800 dark:text-amber-200'
                        : active
                        ? 'border-rose-500 bg-rose-500/25 text-rose-900 dark:text-rose-100 ring-1 ring-rose-400'
                        : 'border-rose-400/60 dark:border-rose-700/80 bg-rose-50/70 dark:bg-rose-950/25 hover:bg-rose-100/80 dark:hover:bg-rose-900/40 text-rose-800 dark:text-rose-200';
                    return (
                      <button
                        key={rt}
                        type="button"
                        data-testid={`add-rts-node-${rt}-btn`}
                        onClick={() => onAddResourceNode(rt)}
                        title={`Colocar ${meta.nodeLabel} (+${meta.defaultYieldPerHit} ${meta.label} por golpe)`}
                        className={`px-1.5 py-1.5 rounded text-[11px] font-medium border flex items-center justify-center gap-1 truncate transition-colors ${colorCls}`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: meta.colorHex }}
                          aria-hidden="true"
                        />
                        <span className="truncate">+ {meta.nodeLabel}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-1">
                  {RTS_UNIT_DEFS.map((u) => (
                    <button
                      key={u.kind}
                      type="button"
                      data-testid={`add-rts-unit-${u.kind}-btn`}
                      onClick={() => onAddRtsUnit(u.kind)}
                      title={`Agregar ${u.label}: ${u.shortDesc}`}
                      className="px-1.5 py-1 rounded text-[10.5px] font-medium border border-sky-400/50 dark:border-sky-700/80 bg-sky-50/70 dark:bg-sky-950/25 hover:bg-sky-100/80 dark:hover:bg-sky-900/40 text-sky-900 dark:text-sky-200 flex items-center justify-center gap-1 truncate transition-colors"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: u.primaryColor }}
                        aria-hidden="true"
                      />
                      <span className="truncate">+ {u.label}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[10px] text-zinc-500 dark:text-zinc-400 leading-snug">
                  En <span className="font-semibold">Jugar</span>:{' '}
                  <span className="font-mono-num font-semibold">E</span> recolecta, da órdenes a una unidad o entrena en Centro/Cuartel;{' '}
                  <span className="font-mono-num font-semibold">O</span> ordena a todos y{' '}
                  <span className="font-mono-num font-semibold">B</span> construye.
                </p>
              </div>
            </div>
          )}

          <div>
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              Figuras planas (2D)
            </div>
            <div className="grid grid-cols-3 gap-1">
              {PRIMITIVES_2D.map((shape) => {
                const active =
                  snapshot.pendingPlacement?.kind === 'prim' &&
                  snapshot.pendingPlacement.tipo === shape;
                return (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => onAddPrimitive(shape)}
                    className={`px-1.5 py-1.5 rounded text-[11.5px] font-medium border text-center truncate transition-colors ${
                      active
                        ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {shape}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              Puntos y segmentos
            </div>
            <div className="grid grid-cols-2 gap-1 mb-1.5">
              <button
                type="button"
                onClick={() => onAddPrimitive('Punto')}
                title="Colocar un punto 3D haciendo clic en la escena (con ajuste a vértices y aristas)"
                className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center gap-1.5 transition-colors ${
                  snapshot.pendingPlacement?.kind === 'prim' &&
                  snapshot.pendingPlacement.tipo === 'Punto'
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                <span>+ Punto</span>
              </button>
              <button
                type="button"
                onClick={onStartSegmentMode}
                title="Trazar segmentos uniendo dos puntos, vértices o aristas en 2D o 3D"
                className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center gap-1.5 transition-colors ${
                  snapshot.segmentMode
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <Spline className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{snapshot.segmentMode ? 'Trazando…' : '+ Segmento'}</span>
              </button>
            </div>

            <div className="p-2 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/80 dark:bg-zinc-800/40 space-y-1.5 mb-1.5">
              <div className="text-[10.5px] font-medium text-zinc-500 dark:text-zinc-400">
                Ubicar punto por coordenadas ({unitSuffix})
              </div>
              <div className={`grid ${is2D ? 'grid-cols-2' : 'grid-cols-3'} gap-1`}>
                {(is2D ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((ax) => (
                  <label key={ax} className="flex items-center gap-1">
                    <span className="text-[10.5px] text-zinc-500">{ax}=</span>
                    <input
                      type="text"
                      value={ptCoords[ax]}
                      onChange={(e) =>
                        setPtCoordsState({
                          is2D,
                          x: ptCoords.x,
                          y: ptCoords.y,
                          z: ptCoords.z,
                          [ax]: e.target.value,
                        })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCreatePointAtCoords();
                      }}
                      className="w-full min-w-0 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11.5px]"
                    />
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCreatePointAtCoords}
                className="w-full px-2 py-1 rounded border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-sky-700 dark:text-sky-300 text-[11.5px] font-medium"
              >
                Crear punto en coordenadas
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={onConnectMarkedPuntos}
                title="Unir los puntos marcados con ☑ usando segmentos"
                className="px-2 py-1.5 rounded text-[11px] font-medium border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center gap-1"
              >
                <GitCommitHorizontal className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">Unir puntos</span>
              </button>
              <button
                type="button"
                onClick={onAutocomplete}
                title={
                  is2D
                    ? 'Cierra segmentos y forma una figura plana 2D en la hoja'
                    : 'Cierra segmentos y forma una figura plana (2D) o cuerpo poliédrico (3D) a partir de los puntos y segmentos marcados o de la escena'
                }
                className="px-2 py-1.5 rounded text-[11px] font-semibold border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Autocompletar</span>
              </button>
            </div>
          </div>

          {!is2D && (
            <label className="flex items-center justify-center gap-1.5 w-full px-2.5 py-1.5 rounded border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer text-xs font-medium text-zinc-700 dark:text-zinc-300">
              <Upload className="w-3.5 h-3.5" />
              <span>Importar .obj / .mtl / imagen</span>
              <input
                type="file"
                multiple
                accept=".obj,.mtl,.jpg,.jpeg,.png,.bmp,.webp"
                hidden
                onChange={(e) => {
                  if (e.target.files?.length) onImportObj(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
          )}
        </div>
      )}

      </div>
      <div data-section="objs" hidden={tab !== 'construir'}>
      {/* 3. Scene Objects & Grouping */}
      <SectionHeader
        title={`Objetos en la escena (${snapshot.totalObjects})`}
        open={sec.objs}
        onToggle={() => toggle('objs')}
      />
      {sec.objs && (
        <div className="py-2 space-y-2">
          <p className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
            Marcá ☑, hacé <b>Ctrl + clic</b> o usá <b>Selección por recuadro</b> (también <b>Mayús + arrastrar</b>) para editar o agrupar varios juntos:
          </p>

          <div className="flex gap-1">
            <button
              type="button"
              onClick={onToggleMarqueeMode}
              title="Arrastrá un rectángulo en el lienzo para marcar varios objetos"
              className={`flex-1 px-2 py-1.5 rounded border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                snapshot.marqueeMode
                  ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                  : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200'
              }`}
            >
              <BoxSelect className="w-3.5 h-3.5 shrink-0" />
              <span>
                {snapshot.marqueeMode ? 'Recuadro activo' : 'Selección por recuadro'}
              </span>
            </button>
            {markedCount > 0 && (
              <button
                type="button"
                onClick={onClearMarked}
                title="Quitar selección múltiple"
                className="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11px] shrink-0"
              >
                Limpiar
              </button>
            )}
          </div>

          <div className="flex gap-1">
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Nombre del grupo"
              className="flex-1 min-w-0 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="button"
              disabled={markedCount < 2}
              onClick={() => {
                if (onGroupMarked(groupName)) setGroupName('');
              }}
              className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-40 text-xs font-medium flex items-center gap-1 shrink-0"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>({markedCount})</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              disabled={markedCount < 1}
              onClick={onDuplicateMarked}
              className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 text-[11.5px] flex items-center justify-center gap-1"
            >
              <Copy className="w-3 h-3" />
              <span>Duplicar ({markedCount})</span>
            </button>
            <button
              type="button"
              disabled={markedCount < 1}
              onClick={onDeleteMarked}
              className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 disabled:opacity-40 text-[11.5px] flex items-center justify-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              <span>Borrar ({markedCount})</span>
            </button>
          </div>

          {snapshot.objects.length > 0 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                data-testid="obj-search-input"
                value={objFilter}
                onChange={(e) => setObjFilter(e.target.value)}
                placeholder="Buscar objeto o grupo…"
                className="w-full pl-7 pr-6 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              {objFilter && (
                <button
                  type="button"
                  onClick={() => setObjFilter('')}
                  title="Limpiar búsqueda"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          <div className="max-h-48 overflow-y-auto cad-scroll pr-0.5">
            {snapshot.objects.length === 0 ? (
              <div className="text-[11px] text-zinc-400 dark:text-zinc-500 py-2 text-center">
                Todavía no hay objetos.
              </div>
            ) : (
              (() => {
                const q = objFilter.trim().toLowerCase();
                const matches = (name: string) => !q || name.toLowerCase().includes(q);
                return (
                  <>
                    {snapshot.groups.map((g) => {
                      const allMembers = snapshot.objects.filter(
                        (o) => o.groupId === g.id
                      );
                      const members = q
                        ? matches(g.nombre || '')
                          ? allMembers
                          : allMembers.filter((o) => matches(o.nombre))
                        : allMembers;
                      if (q && !matches(g.nombre || '') && members.length === 0) {
                        return null;
                      }
                      const isSelG = snapshot.selectedGroupId === g.id;
                      const isCollapsed = q ? false : !!collapsedGroups[g.id];
                      return (
                        <div key={g.id} className="my-1">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => toggleGroupCollapse(g.id)}
                              aria-expanded={!isCollapsed}
                              title={
                                isCollapsed
                                  ? 'Expandir objetos del grupo'
                                  : 'Contraer objetos del grupo'
                              }
                              className="p-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 shrink-0"
                            >
                              {isCollapsed ? (
                                <ChevronRight className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              data-testid={`group-vis-toggle-${g.id}`}
                              onClick={() => onToggleGroupHidden(g.id)}
                              title={
                                g.hidden
                                  ? 'Mostrar capa/grupo en el editor'
                                  : 'Ocultar capa/grupo en el editor (sigue visible en Jugar)'
                              }
                              className={`p-1 rounded border transition-colors shrink-0 ${
                                g.hidden
                                  ? 'border-zinc-300 dark:border-zinc-700 bg-zinc-200/70 dark:bg-zinc-900 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                                  : 'border-transparent hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-500 hover:text-sky-600 dark:hover:text-sky-400'
                              }`}
                            >
                              {g.hidden ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectGroup(g.id)}
                              className={`flex-1 min-w-0 flex items-center justify-between px-2 py-1 rounded text-xs font-semibold border transition-colors ${
                                isSelG
                                  ? 'border-cyan-400 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-200'
                                  : g.hidden
                                  ? 'border-zinc-200/60 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/50 text-zinc-400 dark:text-zinc-500'
                                  : 'border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-zinc-700/70'
                              }`}
                            >
                              <span
                                className={`truncate ${
                                  g.hidden ? 'line-through decoration-zinc-400/70' : ''
                                }`}
                              >
                                📦 {g.nombre || '(sin nombre)'} ({allMembers.length})
                              </span>
                              <span className="flex items-center gap-1 shrink-0 text-[11px]">
                                {g.collectible ? (
                                  <span
                                    title={
                                      g.collectible.kind === 'key'
                                        ? `Grupo llave (${g.collectible.keyName || 'Llave'})`
                                        : `Grupo coleccionable (+${g.collectible.points} pts)`
                                    }
                                  >
                                    {g.collectible.kind === 'key'
                                      ? '🔑'
                                      : g.collectible.kind === 'gem'
                                      ? '💎'
                                      : g.collectible.kind === 'coin'
                                      ? '🪙'
                                      : '✨'}
                                  </span>
                                ) : null}
                                {g.isTriggerZone || g.triggers.length > 0 ? (
                                  <span title="Grupo con disparadores o zona sensor">
                                    <Zap className="w-3 h-3 text-cyan-500" />
                                  </span>
                                ) : null}
                                {g.motion && g.motion.mode !== 'none' ? (
                                  <span title="Grupo con movimiento animado">
                                    <Film className="w-3 h-3 text-violet-500" />
                                  </span>
                                ) : null}
                                {g.vehicle?.enabled ? (
                                  <span title={`Grupo vehículo manejable (${g.vehicle.kind})`}>
                                    {g.vehicle.kind === 'bici'
                                      ? '🚲'
                                      : g.vehicle.kind === 'moto'
                                      ? '🏍️'
                                      : g.vehicle.kind === 'camion'
                                      ? '🚚'
                                      : g.vehicle.kind === 'tractor'
                                      ? '🚜'
                                      : '🚗'}
                                  </span>
                                ) : null}
                                {g.lk && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
                              </span>
                            </button>
                          </div>
                          {!isCollapsed && members.map((o) => renderObjectRow(o, true))}
                        </div>
                      );
                    })}
                    {snapshot.objects
                      .filter((o) => !o.groupId && matches(o.nombre))
                      .map((o) => renderObjectRow(o, false))}
                  </>
                );
              })()
            )}
          </div>
        </div>
      )}

      </div>
      <div data-section="layers" hidden={tab !== 'construir'}>
      {/* Capas, interiores y rendimiento (3D) */}
      {!is2D && (
        <>
          <SectionHeader
            title={`Capas, interiores y rendimiento${
              snapshot.hiddenCount > 0 ? ` (${snapshot.hiddenCount} oculto${snapshot.hiddenCount > 1 ? 's' : ''})` : ''
            }`}
            open={sec.layers}
            onToggle={() => toggle('layers')}
          />
          {sec.layers && (
            <div className="py-2 space-y-2.5">
              {/* Layer controls per group */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-medium text-zinc-700 dark:text-zinc-200">
                    <Layers className="w-3.5 h-3.5 text-sky-500" />
                    <span>Capas (grupos)</span>
                  </span>
                  {snapshot.hiddenCount > 0 && (
                    <button
                      type="button"
                      data-testid="layers-show-all-btn"
                      onClick={onShowAllObjects}
                      className="text-[10.5px] font-medium text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      Mostrar todo ({snapshot.hiddenCount})
                    </button>
                  )}
                </div>
                {snapshot.groups.length === 0 ? (
                  <p className="text-[10.5px] leading-snug text-zinc-500 dark:text-zinc-400">
                    Agrupá objetos (ej: <b>Planta baja</b>, <b>Piso 1</b>, <b>Techo</b>) para ocultarlos o aislarlos con un clic.
                  </p>
                ) : (
                  <div className="space-y-1 max-h-36 overflow-y-auto cad-scroll pr-0.5">
                    {snapshot.groups.map((g) => (
                      <div
                        key={g.id}
                        className="flex items-center gap-1 px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/60"
                      >
                        <button
                          type="button"
                          onClick={() => onToggleGroupHidden(g.id)}
                          title={g.hidden ? 'Mostrar capa en editor' : 'Ocultar capa en editor'}
                          className={`p-0.5 rounded shrink-0 ${
                            g.hidden
                              ? 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                              : 'text-sky-600 dark:text-sky-400 hover:text-sky-500'
                          }`}
                        >
                          {g.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleGroupLock(g.id)}
                          title={g.lk ? 'Desbloquear capa' : 'Bloquear capa'}
                          className={`p-0.5 rounded shrink-0 ${
                            g.lk
                              ? 'text-amber-500 hover:text-amber-400'
                              : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                          }`}
                        >
                          {g.lk ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        </button>
                        <span
                          className={`flex-1 min-w-0 truncate text-[11px] font-medium ${
                            g.hidden
                              ? 'text-zinc-400 dark:text-zinc-500 line-through'
                              : 'text-zinc-800 dark:text-zinc-200'
                          }`}
                        >
                          {g.nombre || '(sin nombre)'}
                        </span>
                        <button
                          type="button"
                          data-testid={`layer-solo-btn-${g.id}`}
                          onClick={() => onSoloGroupLayer(g.id)}
                          title="Mostrar solo esta capa (volvé a tocar para ver todo)"
                          className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-sky-400 text-[10px] font-medium text-zinc-700 dark:text-zinc-200 shrink-0"
                        >
                          Solo
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Interior Horizontal Section Cut (Z) */}
              <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-1.5">
                <label className="flex items-center justify-between gap-2 text-[11px] cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200">
                    <Scissors className="w-3.5 h-3.5 text-amber-500" />
                    <span>Corte de interiores (Z)</span>
                  </span>
                  <input
                    type="checkbox"
                    data-testid="section-cut-toggle"
                    checked={snapshot.sectionCutEnabled}
                    onChange={(e) => onSetSectionCut(e.target.checked)}
                    className="rounded accent-amber-500 cursor-pointer"
                  />
                </label>
                {snapshot.sectionCutEnabled && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10.5px] text-zinc-500 dark:text-zinc-400">
                      <span>Altura de corte</span>
                      <span
                        data-testid="section-cut-value"
                        className="font-mono-num font-semibold text-amber-600 dark:text-amber-400"
                      >
                        {fmt(snapshot.sectionCutZ, 2)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid="section-cut-slider"
                      min={0.2}
                      max={Math.max(1, snapshot.dim.z)}
                      step={0.1}
                      value={Math.min(snapshot.sectionCutZ, Math.max(1, snapshot.dim.z))}
                      onChange={(e) => onSetSectionCut(true, Number(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                    <p className="text-[10px] leading-snug text-zinc-500 dark:text-zinc-400">
                      Recorta techos y pisos altos solo en el editor. En <b>Jugar</b> todo se ve completo.
                    </p>
                  </div>
                )}
              </div>

              {/* Large-scale performance mode */}
              <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-1">
                <label className="flex items-center justify-between gap-2 text-[11px] cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200">
                    <Gauge className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Modo rendimiento (gran escala)</span>
                  </span>
                  <input
                    type="checkbox"
                    data-testid="performance-mode-toggle"
                    checked={snapshot.performanceMode}
                    onChange={(e) => onSetPerformanceMode(e.target.checked)}
                    className="rounded accent-emerald-500 cursor-pointer"
                  />
                </label>
                <p className="text-[10px] leading-snug text-zinc-500 dark:text-zinc-400">
                  {snapshot.performanceMode
                    ? 'Activo: resolución 1×, sombras y guías solares pausadas.'
                    : snapshot.totalObjects >= 60
                    ? `Escena grande (${snapshot.totalObjects} objetos): activalo si notás lentitud.`
                    : 'Útil para edificios o ciudades con muchos objetos.'}
                </p>
              </div>
            </div>
          )}
        </>
      )}

      </div>
      <div data-section="terrain" hidden={tab !== 'escenario'}>
      {/* Terreno y relieve (3D) */}
      {!is2D && (
        <>
          <SectionHeader
            title={`Terreno y relieve${snapshot.terrain.enabled ? ' (activo)' : ''}`}
            open={sec.terrain}
            onToggle={() => toggle('terrain')}
          />
          {sec.terrain && (
            <div className="py-2 space-y-2.5">
              <label className="flex items-center justify-between gap-2 text-[11px] cursor-pointer">
                <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200">
                  <Mountain className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Deformar piso (colinas / suelo)</span>
                </span>
                <input
                  type="checkbox"
                  data-testid="terrain-enabled-toggle"
                  checked={snapshot.terrain.enabled}
                  onChange={(e) => onSetTerrainEnabled(e.target.checked)}
                  className="rounded accent-emerald-500 cursor-pointer"
                />
              </label>

              {/* Presets trigonométricos */}
              <div className="space-y-1">
                <div className="text-[10.5px] font-medium text-zinc-500 dark:text-zinc-400">
                  Fórmula trigonométrica (sin / cos)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {TERRAIN_PRESETS.map((p) => {
                    const active =
                      snapshot.terrain.enabled && snapshot.terrain.preset === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        data-testid={`terrain-preset-${p.id}`}
                        onClick={() => onApplyTerrainPreset(p.id)}
                        className={`px-1.5 py-1 rounded border text-[10.5px] font-medium transition-colors ${
                          active
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:border-emerald-400 text-zinc-700 dark:text-zinc-200'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {snapshot.terrain.enabled && (
                <>
                  {/* Sliders paramétricos */}
                  <div className="space-y-1.5 pt-1 border-t border-zinc-200/70 dark:border-zinc-800/80">
                    <div className="flex items-center justify-between text-[10.5px] text-zinc-500 dark:text-zinc-400">
                      <span>Altura (amplitud)</span>
                      <span className="font-mono-num text-emerald-600 dark:text-emerald-400 font-semibold">
                        {fmt(snapshot.terrain.amplitude, 1)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid="terrain-amplitude-slider"
                      min={0}
                      max={Math.max(8, Math.min(20, snapshot.dim.z * 1.2))}
                      step={0.1}
                      value={snapshot.terrain.amplitude}
                      onChange={(e) =>
                        onUpdateTerrainConfig({ amplitude: Number(e.target.value) })
                      }
                      onMouseUp={() => onUpdateTerrainConfig({}, true)}
                      onTouchEnd={() => onUpdateTerrainConfig({}, true)}
                      className="w-full accent-emerald-500 cursor-pointer"
                    />

                    <div className="flex items-center justify-between text-[10.5px] text-zinc-500 dark:text-zinc-400">
                      <span>Frecuencia (ondas)</span>
                      <span className="font-mono-num">{fmt(snapshot.terrain.frequency, 2)}×</span>
                    </div>
                    <input
                      type="range"
                      data-testid="terrain-frequency-slider"
                      min={0.2}
                      max={3.5}
                      step={0.05}
                      value={snapshot.terrain.frequency}
                      onChange={(e) =>
                        onUpdateTerrainConfig({ frequency: Number(e.target.value) })
                      }
                      onMouseUp={() => onUpdateTerrainConfig({}, true)}
                      className="w-full accent-emerald-500 cursor-pointer"
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="flex items-center justify-between text-[10px] text-zinc-500 dark:text-zinc-400">
                          <span>Fase</span>
                          <span className="font-mono-num">{fmt(snapshot.terrain.phase, 1)}</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={6.28}
                          step={0.1}
                          value={snapshot.terrain.phase}
                          onChange={(e) =>
                            onUpdateTerrainConfig({ phase: Number(e.target.value) })
                          }
                          className="w-full accent-emerald-500 cursor-pointer"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between text-[10px] text-zinc-500 dark:text-zinc-400">
                          <span>Giro</span>
                          <span className="font-mono-num">{Math.round(snapshot.terrain.rotationDeg)}°</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={360}
                          step={5}
                          value={snapshot.terrain.rotationDeg}
                          onChange={(e) =>
                            onUpdateTerrainConfig({ rotationDeg: Number(e.target.value) })
                          }
                          className="w-full accent-emerald-500 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10.5px] text-zinc-500 dark:text-zinc-400">
                      <span>Zona plana central (construir)</span>
                      <span className="font-mono-num">{fmt(snapshot.terrain.flatRadius, 1)} m</span>
                    </div>
                    <input
                      type="range"
                      data-testid="terrain-flat-radius-slider"
                      min={0}
                      max={Math.max(4, Math.min(snapshot.dim.x, snapshot.dim.y) * 0.45)}
                      step={0.5}
                      value={snapshot.terrain.flatRadius}
                      onChange={(e) =>
                        onUpdateTerrainConfig({ flatRadius: Number(e.target.value) })
                      }
                      className="w-full accent-emerald-500 cursor-pointer"
                    />

                    <div className="flex items-center justify-between text-[10.5px] text-zinc-500 dark:text-zinc-400">
                      <span>Detalle malla</span>
                      <span className="font-mono-num">{snapshot.terrain.segments}×{snapshot.terrain.segments}</span>
                    </div>
                    <input
                      type="range"
                      min={16}
                      max={96}
                      step={8}
                      value={snapshot.terrain.segments}
                      onChange={(e) =>
                        onUpdateTerrainConfig({ segments: Number(e.target.value) }, true)
                      }
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                  </div>

                  {/* Pincel de esculpido manual */}
                  <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-1.5">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="inline-flex items-center gap-1 font-medium text-zinc-700 dark:text-zinc-200">
                        <Paintbrush className="w-3 h-3 text-sky-500" />
                        <span>Esculpir con pincel</span>
                      </span>
                      {snapshot.terrainBrushMode !== 'none' && (
                        <button
                          type="button"
                          onClick={() => onSetTerrainBrush('none')}
                          className="text-[10px] text-sky-600 dark:text-sky-400 hover:underline"
                        >
                          Salir
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {(
                        [
                          ['none', 'Off'],
                          ['raise', 'Subir'],
                          ['lower', 'Bajar'],
                          ['smooth', 'Suave'],
                          ['flatten', 'Plano'],
                        ] as [TerrainBrushMode, string][]
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          data-testid={`terrain-brush-${mode}`}
                          onClick={() => onSetTerrainBrush(mode)}
                          className={`px-1 py-1 rounded border text-[9.5px] font-medium transition-colors ${
                            snapshot.terrainBrushMode === mode
                              ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                              : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:border-sky-400 text-zinc-700 dark:text-zinc-200'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {snapshot.terrainBrushMode !== 'none' && (
                      <div className="space-y-1">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <div className="flex items-center justify-between text-[10px] text-zinc-500 dark:text-zinc-400">
                              <span>Radio</span>
                              <span className="font-mono-num">{fmt(snapshot.terrainBrushRadius, 1)}m</span>
                            </div>
                            <input
                              type="range"
                              min={0.5}
                              max={Math.max(6, Math.min(snapshot.dim.x, snapshot.dim.y) * 0.5)}
                              step={0.25}
                              value={snapshot.terrainBrushRadius}
                              onChange={(e) =>
                                onSetTerrainBrush(
                                  snapshot.terrainBrushMode,
                                  Number(e.target.value),
                                  snapshot.terrainBrushStrength
                                )
                              }
                              className="w-full accent-sky-500 cursor-pointer"
                            />
                          </div>
                          <div>
                            <div className="flex items-center justify-between text-[10px] text-zinc-500 dark:text-zinc-400">
                              <span>Fuerza</span>
                              <span className="font-mono-num">{Math.round(snapshot.terrainBrushStrength * 100)}%</span>
                            </div>
                            <input
                              type="range"
                              min={0.1}
                              max={1}
                              step={0.05}
                              value={snapshot.terrainBrushStrength}
                              onChange={(e) =>
                                onSetTerrainBrush(
                                  snapshot.terrainBrushMode,
                                  snapshot.terrainBrushRadius,
                                  Number(e.target.value)
                                )
                              }
                              className="w-full accent-sky-500 cursor-pointer"
                            />
                          </div>
                        </div>
                        <p className="text-[10px] leading-snug text-sky-600 dark:text-sky-400">
                          Arrastrá sobre el piso para moldear. Alt + clic o botón derecho para girar la cámara.
                        </p>
                      </div>
                    )}
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={onClearTerrainSculpt}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:border-zinc-400 text-[10px] text-zinc-700 dark:text-zinc-200"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Limpiar pincel</span>
                      </button>
                      <button
                        type="button"
                        onClick={onResetTerrainFlat}
                        className="flex-1 px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:border-zinc-400 text-[10px] text-zinc-700 dark:text-zinc-200"
                      >
                        Dejar plano
                      </button>
                    </div>
                  </div>

                  {/* Textura del piso */}
                  <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-1.5">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="font-medium text-zinc-700 dark:text-zinc-200">
                        Textura del suelo
                      </span>
                      <input
                        type="color"
                        value={snapshot.terrain.color || '#5c9a4d'}
                        onChange={(e) =>
                          onUpdateTerrainConfig({ color: e.target.value }, true)
                        }
                        title="Color base del piso"
                        className="w-6 h-5 rounded border border-zinc-300 dark:border-zinc-700 bg-transparent cursor-pointer"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTerrainConfig({ pbrPreset: null, textureImageId: null }, true)
                        }
                        className={`px-1.5 py-0.5 rounded border text-[10px] ${
                          !snapshot.terrain.pbrPreset && !snapshot.terrain.textureImageId
                            ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-medium'
                            : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-300'
                        }`}
                      >
                        Color
                      </button>
                      {PBR_PRESETS.filter((p) =>
                        ['grass', 'stone', 'wood', 'foliage', 'fabric', 'metal'].includes(p.id)
                      ).map((p) => {
                        const active =
                          !snapshot.terrain.textureImageId &&
                          snapshot.terrain.pbrPreset === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            data-testid={`terrain-pbr-${p.id}`}
                            onClick={() =>
                              onUpdateTerrainConfig(
                                {
                                  pbrPreset: p.id as PbrPresetId,
                                  textureImageId: null,
                                  color: p.defaultColor,
                                },
                                true
                              )
                            }
                            className={`px-1.5 py-0.5 rounded border text-[10px] inline-flex items-center gap-1 ${
                              active
                                ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-medium'
                                : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-300'
                            }`}
                          >
                            <span
                              className="w-2 h-2 rounded-full border border-black/20"
                              style={{ backgroundColor: p.swatch }}
                            />
                            <span>{p.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-zinc-500 dark:text-zinc-400">
                      <span>Repetición textura</span>
                      <span className="font-mono-num">{fmt(snapshot.terrain.textureRepeat, 1)}×</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={24}
                      step={0.5}
                      value={snapshot.terrain.textureRepeat}
                      onChange={(e) =>
                        onUpdateTerrainConfig({ textureRepeat: Number(e.target.value) })
                      }
                      className="w-full accent-amber-500 cursor-pointer"
                    />

                    <div className="flex items-center gap-1">
                      <label className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded border border-dashed border-zinc-400 dark:border-zinc-600 hover:border-amber-400 text-[10px] font-medium text-zinc-700 dark:text-zinc-200 cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>Subir imagen</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) onSetTerrainTextureImage(f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {snapshot.terrain.textureImageId && (
                        <button
                          type="button"
                          onClick={onClearTerrainTextureImage}
                          className="px-2 py-1 rounded border border-red-300 dark:border-red-900/60 text-[10px] text-red-600 dark:text-red-400 hover:bg-red-500/10"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Siempre disponible: colocar un plano en el piso para texturizarlo desde el inspector */}
              <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80">
                <button
                  type="button"
                  data-testid="terrain-add-floor-plane-btn"
                  onClick={onAddFloorPlaneObject}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded border border-sky-400/70 bg-sky-500/10 hover:bg-sky-500/20 text-[11px] font-medium text-sky-700 dark:text-sky-300"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Poner plano en el piso</span>
                </button>
                <p className="mt-1 text-[9.5px] leading-snug text-zinc-500 dark:text-zinc-400">
                  Agrega una losa plana del tamaño del piso para elegir cualquier textura, patrón o imagen en <b>Aspecto</b>.
                </p>
              </div>
            </div>
          )}
        </>
      )}

      </div>
      <div data-section="floorGuides" hidden={tab !== 'escenario'}>
      {/* Guías visuales en el piso (zonas) */}
      <SectionHeader
        title={`Guías de zonas en el piso${
          snapshot.floorGuides.zones.length > 0
            ? ` (${snapshot.floorGuides.zones.length})`
            : ''
        }`}
        open={sec.floorGuides}
        onToggle={() => toggle('floorGuides')}
      />
      {sec.floorGuides && (() => {
        const fg = snapshot.floorGuides;
        const selZone =
          fg.zones.find((z) => z.id === snapshot.selectedFloorGuideId) ?? null;
        const hasSelObj = !!snapshot.selectedObject || !!snapshot.selectedGroup;
        return (
          <div className="py-2 space-y-2.5">
            <label className="flex items-center justify-between gap-2 text-[11px] cursor-pointer">
              <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200">
                <LayoutGrid className="w-3.5 h-3.5 text-sky-500" />
                <span>Mostrar zonas en el piso</span>
              </span>
              <input
                type="checkbox"
                data-testid="floor-guides-enabled-toggle"
                checked={fg.enabled}
                onChange={(e) => onSetFloorGuidesEnabled(e.target.checked)}
                className="rounded accent-sky-500 cursor-pointer"
              />
            </label>

            {/* Plantillas rápidas */}
            <div className="space-y-1">
              <div className="text-[10.5px] font-medium text-zinc-500 dark:text-zinc-400">
                Plantillas rápidas (ajustadas al piso)
              </div>
              <div className="grid grid-cols-3 gap-1">
                {FLOOR_GUIDE_PRESETS.map((p) => {
                  const active = fg.enabled && fg.activePresetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-testid={`floor-guide-preset-${p.id}`}
                      onClick={() => onApplyFloorGuidePreset(p.id)}
                      className={`px-1.5 py-1 rounded border text-[10px] font-medium transition-colors ${
                        active
                          ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                          : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:border-sky-400 text-zinc-700 dark:text-zinc-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Botones para agregar zonas sueltas */}
            <div className="flex gap-1">
              <button
                type="button"
                data-testid="floor-guide-add-rect"
                onClick={() => onAddFloorGuideZone('rect')}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:border-sky-400 text-[10.5px] font-medium text-zinc-700 dark:text-zinc-200"
              >
                <Square className="w-3 h-3 text-sky-500" />
                <span>+ Zona</span>
              </button>
              <button
                type="button"
                data-testid="floor-guide-add-circle"
                onClick={() => onAddFloorGuideZone('circle')}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:border-teal-400 text-[10.5px] font-medium text-zinc-700 dark:text-zinc-200"
              >
                <Circle className="w-3 h-3 text-teal-500" />
                <span>+ Plaza</span>
              </button>
              {fg.zones.length > 0 && (
                <button
                  type="button"
                  title="Borrar todas las zonas"
                  onClick={onClearFloorGuideZones}
                  className="px-2 py-1 rounded border border-red-300/70 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>

            {fg.enabled && (
              <div className="space-y-1 pt-1 border-t border-zinc-200/70 dark:border-zinc-800/80">
                <label className="flex items-center justify-between gap-2 text-[10.5px] cursor-pointer text-zinc-600 dark:text-zinc-300">
                  <span className="inline-flex items-center gap-1">
                    <Magnet className="w-3 h-3 text-sky-500" />
                    <span>Imán al centro de zonas</span>
                  </span>
                  <input
                    type="checkbox"
                    data-testid="floor-guides-snap-toggle"
                    checked={fg.snapToZones}
                    onChange={(e) =>
                      onSetFloorGuidesOptions({ snapToZones: e.target.checked })
                    }
                    className="rounded accent-sky-500 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 text-[10.5px] cursor-pointer text-zinc-600 dark:text-zinc-300">
                  <span>Mostrar también en Jugar</span>
                  <input
                    type="checkbox"
                    data-testid="floor-guides-play-toggle"
                    checked={fg.showInPlay}
                    onChange={(e) =>
                      onSetFloorGuidesOptions({ showInPlay: e.target.checked })
                    }
                    className="rounded accent-sky-500 cursor-pointer"
                  />
                </label>
              </div>
            )}

            {/* Lista de zonas */}
            {fg.zones.length > 0 && (
              <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5 border-t border-zinc-200/70 dark:border-zinc-800/80 pt-1.5">
                {fg.zones.map((z) => {
                  const selected = z.id === snapshot.selectedFloorGuideId;
                  return (
                    <div
                      key={z.id}
                      onClick={() => onSelectFloorGuideZone(z.id)}
                      className={`flex items-center gap-1.5 px-1.5 py-1 rounded border text-[10.5px] cursor-pointer transition-colors ${
                        selected
                          ? 'border-sky-500 bg-sky-500/12 text-zinc-900 dark:text-zinc-100'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0 border border-black/20"
                        style={{ backgroundColor: z.color }}
                      />
                      <span className={`truncate flex-1 ${z.visible ? '' : 'line-through opacity-50'}`}>
                        {z.label}
                      </span>
                      <span className="font-mono-num text-[9.5px] text-zinc-500 dark:text-zinc-400 shrink-0">
                        {z.shape === 'circle'
                          ? `Ø${fmt(z.width, 1)}`
                          : `${fmt(z.width, 1)}×${fmt(z.depth, 1)}`}
                      </span>
                      <button
                        type="button"
                        title={z.visible ? 'Ocultar zona' : 'Mostrar zona'}
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateFloorGuideZone(z.id, { visible: !z.visible }, true);
                        }}
                        className="p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500"
                      >
                        {z.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        title="Duplicar zona"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateFloorGuideZone(z.id);
                        }}
                        className="p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        title="Eliminar zona"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveFloorGuideZone(z.id);
                        }}
                        className="p-0.5 rounded hover:bg-red-500/15 text-red-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Editor de la zona elegida */}
            {selZone && (
              <div className="space-y-1.5 pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80">
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={selZone.label}
                    maxLength={40}
                    onChange={(e) =>
                      onUpdateFloorGuideZone(selZone.id, { label: e.target.value })
                    }
                    onBlur={() =>
                      onUpdateFloorGuideZone(selZone.id, { label: selZone.label }, true)
                    }
                    placeholder="Nombre de la zona"
                    className="flex-1 min-w-0 px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px] text-zinc-800 dark:text-zinc-100"
                  />
                  <button
                    type="button"
                    title="Rectángulo"
                    onClick={() =>
                      onUpdateFloorGuideZone(selZone.id, { shape: 'rect' }, true)
                    }
                    className={`p-1 rounded border ${
                      selZone.shape === 'rect'
                        ? 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                        : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
                    }`}
                  >
                    <Square className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    title="Círculo"
                    onClick={() =>
                      onUpdateFloorGuideZone(
                        selZone.id,
                        { shape: 'circle', depth: selZone.width },
                        true
                      )
                    }
                    className={`p-1 rounded border ${
                      selZone.shape === 'circle'
                        ? 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                        : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
                    }`}
                  >
                    <Circle className="w-3 h-3" />
                  </button>
                </div>

                {/* Color swatches */}
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 flex-wrap">
                    {FLOOR_GUIDE_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          onUpdateFloorGuideZone(selZone.id, { color: hex }, true)
                        }
                        className={`w-4 h-4 rounded-sm border transition-transform ${
                          selZone.color.toLowerCase() === hex.toLowerCase()
                            ? 'border-white ring-1 ring-sky-500 scale-110'
                            : 'border-black/25'
                        }`}
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                  <input
                    type="color"
                    value={selZone.color}
                    onChange={(e) =>
                      onUpdateFloorGuideZone(selZone.id, { color: e.target.value }, true)
                    }
                    className="w-6 h-5 rounded border border-zinc-300 dark:border-zinc-700 bg-transparent cursor-pointer shrink-0"
                  />
                </div>

                {/* Posición y tamaño */}
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  <label className="space-y-0.5 text-zinc-500 dark:text-zinc-400">
                    <span>Centro X ({fmt(selZone.x, 1)} m)</span>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(1, snapshot.dim.x)}
                      step={0.25}
                      value={selZone.x}
                      onChange={(e) =>
                        onUpdateFloorGuideZone(selZone.id, { x: Number(e.target.value) })
                      }
                      onMouseUp={() => onUpdateFloorGuideZone(selZone.id, {}, true)}
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </label>
                  <label className="space-y-0.5 text-zinc-500 dark:text-zinc-400">
                    <span>Centro Y ({fmt(selZone.y, 1)} m)</span>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(1, snapshot.dim.y)}
                      step={0.25}
                      value={selZone.y}
                      onChange={(e) =>
                        onUpdateFloorGuideZone(selZone.id, { y: Number(e.target.value) })
                      }
                      onMouseUp={() => onUpdateFloorGuideZone(selZone.id, {}, true)}
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </label>
                  <label className="space-y-0.5 text-zinc-500 dark:text-zinc-400">
                    <span>
                      {selZone.shape === 'circle'
                        ? `Diámetro (${fmt(selZone.width, 1)} m)`
                        : `Ancho X (${fmt(selZone.width, 1)} m)`}
                    </span>
                    <input
                      type="range"
                      min={0.5}
                      max={Math.max(4, snapshot.dim.x)}
                      step={0.25}
                      value={selZone.width}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        onUpdateFloorGuideZone(
                          selZone.id,
                          selZone.shape === 'circle' ? { width: v, depth: v } : { width: v }
                        );
                      }}
                      onMouseUp={() => onUpdateFloorGuideZone(selZone.id, {}, true)}
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </label>
                  {selZone.shape === 'rect' ? (
                    <label className="space-y-0.5 text-zinc-500 dark:text-zinc-400">
                      <span>Fondo Y ({fmt(selZone.depth, 1)} m)</span>
                      <input
                        type="range"
                        min={0.5}
                        max={Math.max(4, snapshot.dim.y)}
                        step={0.25}
                        value={selZone.depth}
                        onChange={(e) =>
                          onUpdateFloorGuideZone(selZone.id, { depth: Number(e.target.value) })
                        }
                        onMouseUp={() => onUpdateFloorGuideZone(selZone.id, {}, true)}
                        className="w-full accent-sky-500 cursor-pointer"
                      />
                    </label>
                  ) : (
                    <label className="space-y-0.5 text-zinc-500 dark:text-zinc-400">
                      <span>Opacidad ({Math.round(selZone.fillOpacity * 100)}%)</span>
                      <input
                        type="range"
                        min={0}
                        max={0.55}
                        step={0.02}
                        value={selZone.fillOpacity}
                        onChange={(e) =>
                          onUpdateFloorGuideZone(selZone.id, {
                            fillOpacity: Number(e.target.value),
                          })
                        }
                        onMouseUp={() => onUpdateFloorGuideZone(selZone.id, {}, true)}
                        className="w-full accent-sky-500 cursor-pointer"
                      />
                    </label>
                  )}
                </div>

                {selZone.shape === 'rect' && (
                  <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                    <label className="space-y-0.5 text-zinc-500 dark:text-zinc-400">
                      <span>Giro ({Math.round(selZone.rotationDeg)}°)</span>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        step={5}
                        value={selZone.rotationDeg}
                        onChange={(e) =>
                          onUpdateFloorGuideZone(selZone.id, {
                            rotationDeg: Number(e.target.value),
                          })
                        }
                        onMouseUp={() => onUpdateFloorGuideZone(selZone.id, {}, true)}
                        className="w-full accent-sky-500 cursor-pointer"
                      />
                    </label>
                    <label className="space-y-0.5 text-zinc-500 dark:text-zinc-400">
                      <span>Opacidad ({Math.round(selZone.fillOpacity * 100)}%)</span>
                      <input
                        type="range"
                        min={0}
                        max={0.55}
                        step={0.02}
                        value={selZone.fillOpacity}
                        onChange={(e) =>
                          onUpdateFloorGuideZone(selZone.id, {
                            fillOpacity: Number(e.target.value),
                          })
                        }
                        onMouseUp={() => onUpdateFloorGuideZone(selZone.id, {}, true)}
                        className="w-full accent-sky-500 cursor-pointer"
                      />
                    </label>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-zinc-600 dark:text-zinc-300">
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selZone.borderStyle === 'dashed'}
                      onChange={(e) =>
                        onUpdateFloorGuideZone(
                          selZone.id,
                          { borderStyle: e.target.checked ? 'dashed' : 'solid' },
                          true
                        )
                      }
                      className="rounded accent-sky-500"
                    />
                    <span>Punteado</span>
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selZone.showCenter}
                      onChange={(e) =>
                        onUpdateFloorGuideZone(
                          selZone.id,
                          { showCenter: e.target.checked },
                          true
                        )
                      }
                      className="rounded accent-sky-500"
                    />
                    <span>Centro +</span>
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selZone.showLabel}
                      onChange={(e) =>
                        onUpdateFloorGuideZone(
                          selZone.id,
                          { showLabel: e.target.checked },
                          true
                        )
                      }
                      className="rounded accent-sky-500"
                    />
                    <span>Etiqueta</span>
                  </label>
                </div>

                <button
                  type="button"
                  data-testid="floor-guide-center-btn"
                  onClick={() => onCenterSelectedInFloorGuide(selZone.id)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2 py-1 rounded border border-sky-400/70 bg-sky-500/10 hover:bg-sky-500/20 text-[10.5px] font-medium text-sky-700 dark:text-sky-300"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>
                    {hasSelObj
                      ? 'Centrar objeto elegido aquí'
                      : 'Ubicar cursor en el centro'}
                  </span>
                </button>
              </div>
            )}

            <p className="text-[9.5px] leading-snug text-zinc-500 dark:text-zinc-400">
              Se adaptan al piso plano o con relieve y no estorban al seleccionar objetos.
              {fg.showInPlay
                ? ' Visibles también en Jugar.'
                : ' Se ocultan automáticamente en Jugar.'}
            </p>
          </div>
        );
      })()}

      </div>
      {/* 4. Camera & Collisions (3D only) */}
      {!is2D && (
        <>
          <div data-section="cam" hidden={tab !== 'juego'}>
          <SectionHeader
            title="Cámara y colisiones"
            open={sec.cam}
            onToggle={() => toggle('cam')}
          />
          {sec.cam && (
            <div className="py-2 space-y-2">
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['o', 'Órbita'],
                    ['c', 'Caminar'],
                    ['v', 'Vuelo'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onCameraMode(mode)}
                    className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 transition-colors ${
                      snapshot.cameraMode === mode
                        ? 'border-amber-400 bg-amber-50 dark:bg-zinc-800 text-amber-700 dark:text-amber-300'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {mode === 'c' && <Footprints className="w-3 h-3" />}
                    {mode === 'v' && <Plane className="w-3 h-3" />}
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              <p className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                {CAMERA_HELP[snapshot.cameraMode]}
              </p>

              <button
                type="button"
                onClick={onWalkHere}
                className="w-full px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <Footprints className="w-3.5 h-3.5" />
                <span>Empezar a caminar aquí</span>
              </button>

              <div className="pt-1 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span>Inicio en Modo Jugar</span>
                  {snapshot.playSpawn && (
                    <span className="font-mono-num text-[10.5px] text-emerald-600 dark:text-emerald-400">
                      {fmt(snapshot.playSpawn.x, 1)}, {fmt(snapshot.playSpawn.y, 1)},{' '}
                      {fmt(snapshot.playSpawn.z, 1)} m
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  data-testid="play-spawn-toggle-btn"
                  onClick={onTogglePlacePlaySpawn}
                  className={`w-full px-2.5 py-1.5 rounded border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                    snapshot.placingPlaySpawn
                      ? 'border-emerald-400 bg-emerald-500 text-zinc-950 font-semibold'
                      : snapshot.playSpawn
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                      : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>
                    {snapshot.placingPlaySpawn
                      ? 'Hacé clic en el piso o plataforma…'
                      : snapshot.playSpawn
                      ? 'Reubicar inicio del jugador'
                      : 'Ubicar inicio del jugador'}
                  </span>
                </button>
                {snapshot.placingPlaySpawn && (
                  <p className="text-[10.5px] text-emerald-700 dark:text-emerald-300 leading-snug">
                    Clic izquierdo para fijar el inicio · Clic derecho para mover la vista · Esc para cancelar.
                  </p>
                )}
                {snapshot.playSpawn && (
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      data-testid="play-spawn-test-btn"
                      onClick={onStartPlayFromLevel}
                      className="px-2 py-1 rounded text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 flex items-center justify-center gap-1"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Probar aquí</span>
                    </button>
                    <button
                      type="button"
                      data-testid="play-spawn-clear-btn"
                      onClick={onClearPlaySpawn}
                      className="px-2 py-1 rounded text-[11px] border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                    >
                      Quitar inicio
                    </button>
                  </div>
                )}
              </div>



              <div className="pt-1">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                  Colisiones al caminar (todos los objetos)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => onSetAllCollisions(true)}
                    className={`px-2 py-1 rounded text-[11.5px] border ${
                      snapshot.totalObjects > 0 &&
                      snapshot.collisionCount === snapshot.totalObjects
                        ? 'border-amber-400 bg-amber-50 dark:bg-zinc-800'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70'
                    }`}
                  >
                    🧱 Con colisión
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetAllCollisions(false)}
                    className={`px-2 py-1 rounded text-[11.5px] border ${
                      snapshot.totalObjects > 0 && snapshot.collisionCount === 0
                        ? 'border-amber-400 bg-amber-50 dark:bg-zinc-800'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70'
                    }`}
                  >
                    👻 Sin colisión
                  </button>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                  {snapshot.totalObjects
                    ? `${snapshot.collisionCount} de ${snapshot.totalObjects} con colisión. `
                    : ''}
                  Nuevos: {snapshot.colDef ? 'con colisión' : 'sin colisión'}.
                </p>
              </div>
            </div>
          )}

          </div>

          <div data-section="player" hidden={tab !== 'juego'}>
          <SectionHeader title="Jugador y progreso" open={sec.player} onToggle={() => toggle('player')} />
          {sec.player && (
            <div className="py-2 space-y-2.5">
              {/* Lives (hearts) & Checkpoints config */}
              <div className="pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
                      <span>Vidas en Jugar (corazones)</span>
                    </span>
                    <span className="font-mono-num text-rose-600 dark:text-rose-400 font-semibold">
                      {snapshot.playMaxLives}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => onSetPlayMaxLives(n)}
                        className={`py-1 rounded text-[11px] font-mono-num border transition-colors ${
                          snapshot.playMaxLives === n
                            ? 'border-rose-400 bg-rose-500/15 text-rose-700 dark:text-rose-300 font-semibold'
                            : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span>Puntos de control (progreso)</span>
                    {snapshot.playCheckpoints.length > 0 && (
                      <span className="font-mono-num text-[10.5px] text-sky-600 dark:text-sky-400">
                        {snapshot.playCheckpoints.length}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={onTogglePlacePlayCheckpoint}
                    className={`w-full px-2.5 py-1.5 rounded border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                      snapshot.placingPlayCheckpoint
                        ? 'border-sky-400 bg-sky-500 text-zinc-950 font-semibold'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>
                      {snapshot.placingPlayCheckpoint
                        ? 'Hacé clic en piso o plataforma…'
                        : 'Agregar punto de control'}
                    </span>
                  </button>

                  {snapshot.playCheckpoints.length > 0 && (
                    <div className="space-y-1">
                      <div className="max-h-28 overflow-y-auto space-y-1 pr-0.5">
                        {snapshot.playCheckpoints.map((cp) => (
                          <div
                            key={cp.id}
                            className="flex items-center justify-between gap-1.5 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/70 dark:bg-zinc-800/50 text-[11px]"
                          >
                            <div className="min-w-0 flex items-center gap-1.5">
                              <Flag className="w-3 h-3 text-sky-500 shrink-0" />
                              <span className="truncate font-medium">{cp.name}</span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="font-mono-num text-[10px] text-zinc-500 dark:text-zinc-400">
                                {fmt(cp.x, 1)}, {fmt(cp.y, 1)}, {fmt(cp.z, 1)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onRemovePlayCheckpoint(cp.id)}
                                title={`Quitar ${cp.name}`}
                                className="p-0.5 rounded text-zinc-400 hover:text-red-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-700"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={onClearPlayCheckpoints}
                        className="w-full px-2 py-1 rounded text-[11px] border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                      >
                        Quitar todos los puntos
                      </button>
                    </div>
                  )}
                </div>

                {/* Goal / Next Level Beacon */}
                <div className="pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <Target className="w-3 h-3 text-amber-500" />
                      <span>Meta / Siguiente nivel</span>
                    </span>
                    {snapshot.playGoal && (
                      <span className="font-mono-num text-[10.5px] text-amber-600 dark:text-amber-400">
                        {fmt(snapshot.playGoal.x, 1)}, {fmt(snapshot.playGoal.y, 1)},{' '}
                        {fmt(snapshot.playGoal.z, 1)} m
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="place-play-goal-btn"
                    onClick={onTogglePlacePlayGoal}
                    className={`w-full px-2.5 py-1.5 rounded border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                      snapshot.placingPlayGoal
                        ? 'border-amber-400 bg-amber-500 text-zinc-950 font-semibold'
                        : snapshot.playGoal
                        ? 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Target className="w-3.5 h-3.5" />
                    <span>
                      {snapshot.placingPlayGoal
                        ? 'Hacé clic en piso o plataforma…'
                        : snapshot.playGoal
                        ? 'Reubicar meta (sig. nivel)'
                        : 'Ubicar meta (siguiente nivel)'}
                    </span>
                  </button>
                  {snapshot.playGoal && (
                    <button
                      type="button"
                      onClick={onClearPlayGoal}
                      className="w-full px-2 py-1 rounded text-[11px] border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                    >
                      Quitar meta
                    </button>
                  )}
                  <p className="text-[10.5px] leading-snug text-zinc-500 dark:text-zinc-400">
                    Al tocar este portal dorado en Modo Jugar pasás al siguiente nivel (o ganás si es el último).
                  </p>
                </div>

                {/* 3rd-person Character Style & Custom .obj */}
                <div className="pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-1.5">
                  <div className="flex items-center justify-between gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3 h-3 text-sky-500 shrink-0" />
                      <span>Personaje (3ª persona)</span>
                    </span>
                    <span className="text-[10.5px] font-medium text-sky-600 dark:text-sky-400 truncate max-w-[110px]">
                      {snapshot.playAvatar.preset === 'custom'
                        ? snapshot.playAvatar.customName || 'Propio (.obj)'
                        : PLAY_AVATAR_PRESETS.find(
                            (p) => p.id === snapshot.playAvatar.preset
                          )?.label || 'Explorador'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    {PLAY_AVATAR_PRESETS.map((preset) => {
                      const active = snapshot.playAvatar.preset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`avatar-preset-${preset.id}`}
                          onClick={() =>
                            onSetPlayAvatar({
                              preset: preset.id,
                              primaryColor: preset.defaultPrimary,
                              secondaryColor: preset.defaultSecondary,
                            })
                          }
                          className={`px-2 py-1 rounded text-[11px] font-medium border flex items-center gap-1.5 transition-colors ${
                            active
                              ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/45 text-sky-700 dark:text-sky-300 font-semibold'
                              : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-sm border border-black/15 dark:border-white/20 shrink-0"
                            style={{ backgroundColor: preset.defaultPrimary }}
                          />
                          <span className="truncate">{preset.label}</span>
                        </button>
                      );
                    })}
                    {snapshot.playAvatar.customMeshId && (
                      <button
                        type="button"
                        data-testid="avatar-preset-custom"
                        onClick={() => onSetPlayAvatar({ preset: 'custom' })}
                        className={`px-2 py-1 rounded text-[11px] font-medium border flex items-center gap-1.5 transition-colors ${
                          snapshot.playAvatar.preset === 'custom'
                            ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold'
                            : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
                        }`}
                      >
                        <Upload className="w-3 h-3 text-amber-500 shrink-0" />
                        <span className="truncate">
                          {snapshot.playAvatar.customName || 'Propio (.obj)'}
                        </span>
                      </button>
                    )}
                  </div>

                  {snapshot.playAvatar.preset !== 'custom' && (
                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      <label className="flex items-center justify-between gap-1.5 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 text-[11px] text-zinc-600 dark:text-zinc-300 cursor-pointer">
                        <span>Traje</span>
                        <input
                          type="color"
                          data-testid="avatar-primary-color"
                          value={snapshot.playAvatar.primaryColor}
                          onChange={(e) =>
                            onSetPlayAvatar({ primaryColor: e.target.value })
                          }
                          className="w-5 h-4 p-0 border-0 bg-transparent cursor-pointer"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-1.5 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 text-[11px] text-zinc-600 dark:text-zinc-300 cursor-pointer">
                        <span>Detalle</span>
                        <input
                          type="color"
                          data-testid="avatar-secondary-color"
                          value={snapshot.playAvatar.secondaryColor}
                          onChange={(e) =>
                            onSetPlayAvatar({ secondaryColor: e.target.value })
                          }
                          className="w-5 h-4 p-0 border-0 bg-transparent cursor-pointer"
                        />
                      </label>
                    </div>
                  )}

                  <label className="w-full px-2.5 py-1.5 rounded border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/80 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11.5px] font-medium text-zinc-700 dark:text-zinc-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                    <span>Subir .obj propio (+ .mtl / textura)</span>
                    <input
                      type="file"
                      data-testid="avatar-obj-upload"
                      accept=".obj,.mtl,.jpg,.jpeg,.png,.bmp,.webp"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.length) {
                          onImportCustomPlayAvatar(e.target.files);
                        }
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>

                  {snapshot.playAvatar.customMeshId && (
                    <div className="space-y-1 p-1.5 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/70 dark:bg-zinc-800/40">
                      <div className="flex items-center justify-between gap-1.5 text-[11px]">
                        <span className="truncate font-medium text-zinc-700 dark:text-zinc-200">
                          {snapshot.playAvatar.customName || 'Modelo .obj'}
                        </span>
                        <button
                          type="button"
                          onClick={onClearCustomPlayAvatar}
                          title="Quitar modelo personalizado"
                          className="p-0.5 rounded text-zinc-400 hover:text-red-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[10.5px] text-zinc-500 dark:text-zinc-400">
                        <span>Frente del .obj:</span>
                        <div className="grid grid-cols-4 gap-1">
                          {([0, 90, 180, 270] as const).map((deg) => (
                            <button
                              key={deg}
                              type="button"
                              data-testid={`avatar-yaw-${deg}`}
                              onClick={() =>
                                onSetPlayAvatar({
                                  preset: 'custom',
                                  customYawDeg: deg,
                                })
                              }
                              className={`px-1.5 py-0.5 rounded border font-mono-num ${
                                (snapshot.playAvatar.customYawDeg ?? 0) === deg
                                  ? 'border-amber-400 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold'
                                  : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700'
                              }`}
                            >
                              {deg}°
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[10.5px] text-zinc-500 dark:text-zinc-400">
                        <span>Animación:</span>
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            data-testid="avatar-anim-walk"
                            onClick={() =>
                              onSetPlayAvatar({
                                preset: 'custom',
                                customAnim: 'walk',
                              })
                            }
                            className={`px-2 py-0.5 rounded border ${
                              (snapshot.playAvatar.customAnim ?? 'walk') === 'walk'
                                ? 'border-amber-400 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold'
                                : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700'
                            }`}
                          >
                            Caminar
                          </button>
                          <button
                            type="button"
                            data-testid="avatar-anim-bob"
                            onClick={() =>
                              onSetPlayAvatar({
                                preset: 'custom',
                                customAnim: 'bob',
                              })
                            }
                            className={`px-2 py-0.5 rounded border ${
                              snapshot.playAvatar.customAnim === 'bob'
                                ? 'border-amber-400 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold'
                                : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700'
                            }`}
                          >
                            Rebote
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}
          </div>

          <div data-section="hud" hidden={tab !== 'juego'}>
          <SectionHeader title="Contadores, variables y misiones" open={sec.hud} onToggle={() => toggle('hud')} />
          {sec.hud && (
            <div className="py-2 space-y-2.5">
                <div
                  data-testid="play-hud-config-panel"
                  className="pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                      <Timer className="w-3 h-3 shrink-0" />
                      <span>Contadores en pantalla (HUD)</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <label className="flex items-center gap-1.5 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="hud-show-score-toggle"
                        checked={snapshot.playHud.showScore}
                        onChange={(e) =>
                          onSetPlayHud({ showScore: e.target.checked })
                        }
                        className="accent-amber-500"
                      />
                      <span>Puntaje (pts)</span>
                    </label>
                    <label className="flex items-center gap-1.5 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="hud-show-height-toggle"
                        checked={snapshot.playHud.showHeight}
                        onChange={(e) =>
                          onSetPlayHud({ showHeight: e.target.checked })
                        }
                        className="accent-emerald-500"
                      />
                      <span>Altura (m)</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <label className="block">
                      <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                        Monedas en HUD
                      </span>
                      <select
                        data-testid="hud-coins-mode-select"
                        value={snapshot.playHud.coinsMode}
                        onChange={(e) =>
                          onSetPlayHud({
                            coinsMode: e.target.value as PlayHudCounterMode,
                          })
                        }
                        className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                      >
                        <option value="auto">Auto (si hay)</option>
                        <option value="always">Siempre visible</option>
                        <option value="off">Oculto</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                        Llaves en HUD
                      </span>
                      <select
                        data-testid="hud-keys-mode-select"
                        value={snapshot.playHud.keysMode}
                        onChange={(e) =>
                          onSetPlayHud({
                            keysMode: e.target.value as PlayHudCounterMode,
                          })
                        }
                        className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                      >
                        <option value="auto">Auto (si hay)</option>
                        <option value="always">Siempre visible</option>
                        <option value="off">Oculto</option>
                      </select>
                    </label>
                  </div>

                  <div className="space-y-1.5 p-2 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/70 dark:bg-zinc-800/40 text-[11px]">
                    <label className="block">
                      <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                        Reloj / Tiempo en pantalla
                      </span>
                      <select
                        data-testid="hud-timer-mode-select"
                        value={
                          snapshot.playHud.showTimer
                            ? snapshot.playHud.timerMode
                            : 'off'
                        }
                        onChange={(e) => {
                          const mode = e.target.value as PlayTimerMode;
                          onSetPlayHud({
                            showTimer: mode !== 'off',
                            timerMode: mode,
                          });
                        }}
                        className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                      >
                        <option value="countup">Cronómetro (00:00 → sube)</option>
                        <option value="countdown">Cuenta regresiva (contra reloj)</option>
                        <option value="off">Oculto</option>
                      </select>
                    </label>
                    {snapshot.playHud.showTimer &&
                      snapshot.playHud.timerMode === 'countdown' && (
                        <div className="grid grid-cols-2 gap-1.5">
                          <label className="block">
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                              Segundos
                            </span>
                            <input
                              type="number"
                              data-testid="hud-timer-seconds-input"
                              min={5}
                              max={3600}
                              step={5}
                              value={snapshot.playHud.timerStartSec}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                if (Number.isFinite(v)) {
                                  onSetPlayHud({
                                    timerStartSec: Math.min(
                                      3600,
                                      Math.max(5, Math.round(v))
                                    ),
                                  });
                                }
                              }}
                              className="mt-0.5 w-full font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                              Al llegar a 0
                            </span>
                            <select
                              value={snapshot.playHud.timerOutAction}
                              onChange={(e) =>
                                onSetPlayHud({
                                  timerOutAction: e.target
                                    .value as PlayTimerOutAction,
                                })
                              }
                              className="mt-0.5 w-full px-1 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                            >
                              <option value="gameover">Perder partida</option>
                              <option value="restart_level">Reiniciar nivel</option>
                              <option value="message">Mostrar aviso</option>
                            </select>
                          </label>
                        </div>
                      )}
                  </div>

                  {/* Custom Visible Variables */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <span className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-300 font-medium">
                        <Variable className="w-3 h-3 text-sky-500 shrink-0" />
                        <span>Variables visibles</span>
                      </span>
                      <button
                        type="button"
                        data-testid="add-play-variable-btn"
                        disabled={snapshot.playHud.variables.length >= 12}
                        onClick={onAddPlayVariable}
                        className="px-2 py-0.5 rounded border border-sky-400/70 bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 font-semibold text-[10.5px] inline-flex items-center gap-1 disabled:opacity-40"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Variable</span>
                      </button>
                    </div>

                    {snapshot.playHud.variables.length === 0 ? (
                      <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 leading-snug">
                        Creá contadores propios (ej: Estrellas, Energía) para mostrarlos en pantalla y modificarlos con objetos o disparadores.
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
                        {snapshot.playHud.variables.map((v) => (
                          <div
                            key={v.id}
                            data-testid="play-variable-row"
                            className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/70 dark:bg-zinc-800/40 space-y-1 text-[11px]"
                          >
                            <div className="flex items-center gap-1">
                              <select
                                value={v.icon}
                                onChange={(e) =>
                                  onUpdatePlayVariable(v.id, {
                                    icon: e.target.value as PlayVariableIcon,
                                  })
                                }
                                title="Ícono"
                                className="px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                              >
                                <option value="star">⭐</option>
                                <option value="gem">💎</option>
                                <option value="key">🔑</option>
                                <option value="zap">⚡</option>
                                <option value="flag">🚩</option>
                              </select>
                              <input
                                type="text"
                                data-testid="play-variable-name-input"
                                maxLength={32}
                                value={v.name}
                                onChange={(e) =>
                                  onUpdatePlayVariable(v.id, {
                                    name: e.target.value,
                                  })
                                }
                                placeholder="Nombre"
                                className="flex-1 min-w-0 px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                              />
                              <input
                                type="number"
                                data-testid="play-variable-init-input"
                                value={v.initialValue}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  if (Number.isFinite(val)) {
                                    onUpdatePlayVariable(v.id, {
                                      initialValue: val,
                                    });
                                  }
                                }}
                                title="Valor inicial"
                                className="w-14 font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdatePlayVariable(v.id, {
                                    visible: !v.visible,
                                  })
                                }
                                title={
                                  v.visible
                                    ? 'Visible en pantalla'
                                    : 'Oculta en pantalla'
                                }
                                className={`p-1 rounded border ${
                                  v.visible
                                    ? 'border-sky-400/60 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                                    : 'border-zinc-300 dark:border-zinc-700 text-zinc-400'
                                }`}
                              >
                                {v.visible ? (
                                  <Eye className="w-3 h-3" />
                                ) : (
                                  <EyeOff className="w-3 h-3" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemovePlayVariable(v.id)}
                                title="Eliminar variable"
                                className="p-0.5 rounded text-zinc-400 hover:text-red-500"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Misiones y objetivos visibles */}
                  <div
                    data-testid="play-quests-config-section"
                    className="pt-1.5 border-t border-zinc-200/70 dark:border-zinc-700/70 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <span className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-300 font-medium">
                        <ListChecks className="w-3 h-3 text-emerald-500 shrink-0" />
                        <span>Misiones y objetivos</span>
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          data-testid="hud-show-quests-toggle"
                          title={
                            snapshot.playHud.showQuests !== false
                              ? 'Lista visible al jugar'
                              : 'Lista oculta al jugar'
                          }
                          onClick={() =>
                            onSetPlayHud({
                              showQuests: !(snapshot.playHud.showQuests !== false),
                            })
                          }
                          className={`p-1 rounded border ${
                            snapshot.playHud.showQuests !== false
                              ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                              : 'border-zinc-300 dark:border-zinc-700 text-zinc-400'
                          }`}
                        >
                          {snapshot.playHud.showQuests !== false ? (
                            <Eye className="w-3 h-3" />
                          ) : (
                            <EyeOff className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          data-testid="add-play-quest-btn"
                          disabled={(snapshot.playHud.quests || []).length >= 16}
                          onClick={onAddPlayQuest}
                          className="px-2 py-0.5 rounded border border-emerald-400/70 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 font-semibold text-[10.5px] inline-flex items-center gap-1 disabled:opacity-40"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Misión</span>
                        </button>
                      </div>
                    </div>

                    {(snapshot.playHud.quests || []).length === 0 ? (
                      <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 leading-snug">
                        Agregá objetivos visibles para guiar al jugador (se marcan solos al juntar monedas, llaves, ítems o puntos).
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
                        {(snapshot.playHud.quests || []).map((q, qIdx) => (
                          <div
                            key={q.id}
                            data-testid={`play-quest-row-${qIdx}`}
                            className="p-1.5 rounded border border-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-1 text-[10.5px]"
                          >
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                data-testid={`play-quest-title-${qIdx}`}
                                maxLength={80}
                                value={q.title}
                                onChange={(e) =>
                                  onUpdatePlayQuest(q.id, {
                                    title: e.target.value,
                                  })
                                }
                                placeholder="Descripción del objetivo"
                                className="flex-1 min-w-0 px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdatePlayQuest(q.id, {
                                    visible: !q.visible,
                                  })
                                }
                                title={q.visible ? 'Visible' : 'Oculta'}
                                className={`p-0.5 rounded border ${
                                  q.visible
                                    ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                    : 'border-zinc-300 dark:border-zinc-700 text-zinc-400'
                                }`}
                              >
                                {q.visible ? (
                                  <Eye className="w-3 h-3" />
                                ) : (
                                  <EyeOff className="w-3 h-3" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemovePlayQuest(q.id)}
                                title="Eliminar misión"
                                className="p-0.5 rounded text-zinc-400 hover:text-red-500"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="flex items-center gap-1">
                              <select
                                data-testid={`play-quest-kind-${qIdx}`}
                                value={q.goalKind}
                                onChange={(e) =>
                                  onUpdatePlayQuest(q.id, {
                                    goalKind: e.target.value as PlayQuestGoalKind,
                                  })
                                }
                                className="flex-1 min-w-0 px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10px]"
                              >
                                {PLAY_QUEST_GOAL_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              {q.goalKind !== 'manual' && (
                                <input
                                  type="number"
                                  data-testid={`play-quest-target-${qIdx}`}
                                  min={1}
                                  step={1}
                                  value={q.targetValue}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    if (Number.isFinite(val)) {
                                      onUpdatePlayQuest(q.id, {
                                        targetValue: Math.max(1, Math.round(val)),
                                      });
                                    }
                                  }}
                                  title="Cantidad meta"
                                  className="w-14 font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10px]"
                                />
                              )}
                            </div>
                            {(q.goalKind === 'keys' ||
                              q.goalKind === 'item' ||
                              q.goalKind === 'var') && (
                              <input
                                type="text"
                                data-testid={`play-quest-name-${qIdx}`}
                                maxLength={48}
                                value={q.targetName || ''}
                                onChange={(e) =>
                                  onUpdatePlayQuest(q.id, {
                                    targetName: e.target.value || undefined,
                                  })
                                }
                                placeholder={
                                  q.goalKind === 'keys'
                                    ? 'Nombre de llave (vacío = cualquiera)'
                                    : q.goalKind === 'item'
                                    ? 'Nombre exacto del objeto en mochila'
                                    : 'Nombre de la variable'
                                }
                                className="w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10px]"
                              />
                            )}
                            <div className="pt-1 border-t border-emerald-500/15 grid grid-cols-2 gap-1 text-[10px]">
                              <label className="flex items-center gap-1">
                                <span className="text-zinc-500 dark:text-zinc-400 shrink-0">+pts</span>
                                <input
                                  type="number"
                                  data-testid={`play-quest-reward-score-${qIdx}`}
                                  min={0}
                                  max={100000}
                                  value={q.rewardScore ?? 0}
                                  onChange={(e) => {
                                    const val = Math.max(0, Math.round(Number(e.target.value) || 0));
                                    onUpdatePlayQuest(q.id, {
                                      rewardScore: val > 0 ? val : undefined,
                                    });
                                  }}
                                  className="w-full min-w-0 font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10px]"
                                />
                              </label>
                              <label className="flex items-center gap-1">
                                <span className="text-zinc-500 dark:text-zinc-400 shrink-0">🪙</span>
                                <input
                                  type="number"
                                  data-testid={`play-quest-reward-coins-${qIdx}`}
                                  min={0}
                                  max={10000}
                                  value={q.rewardCoins ?? 0}
                                  onChange={(e) => {
                                    const val = Math.max(0, Math.round(Number(e.target.value) || 0));
                                    onUpdatePlayQuest(q.id, {
                                      rewardCoins: val > 0 ? val : undefined,
                                    });
                                  }}
                                  className="w-full min-w-0 font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10px]"
                                />
                              </label>
                            </div>
                            <div className="flex items-center gap-1 text-[10px]">
                              <input
                                type="text"
                                data-testid={`play-quest-reward-key-${qIdx}`}
                                maxLength={48}
                                value={q.rewardKeyName || ''}
                                onChange={(e) =>
                                  onUpdatePlayQuest(q.id, {
                                    rewardKeyName: e.target.value || undefined,
                                  })
                                }
                                placeholder="🔑 Llave premio (opcional)"
                                className="flex-1 min-w-0 px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10px]"
                              />
                              <label
                                className="inline-flex items-center gap-1 shrink-0 cursor-pointer text-[9.5px] text-amber-700 dark:text-amber-300"
                                title="Ganar o avanzar al siguiente nivel apenas se completa esta misión"
                              >
                                <input
                                  type="checkbox"
                                  checked={!!q.winOnComplete}
                                  onChange={(e) =>
                                    onUpdatePlayQuest(q.id, {
                                      winOnComplete: e.target.checked || undefined,
                                    })
                                  }
                                  className="accent-amber-500 cursor-pointer"
                                />
                                <span>🏆</span>
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {(snapshot.playHud.quests || []).length > 0 && (
                      <label className="flex items-center gap-1.5 pt-1 text-[10.5px] text-zinc-600 dark:text-zinc-300 cursor-pointer">
                        <input
                          type="checkbox"
                          data-testid="hud-require-quests-for-goal"
                          checked={!!snapshot.playHud.requireQuestsForGoal}
                          onChange={(e) =>
                            onSetPlayHud({
                              requireQuestsForGoal: e.target.checked,
                            })
                          }
                          className="accent-emerald-500 cursor-pointer"
                        />
                        <span>Exigir misiones completas para ganar en la meta</span>
                      </label>
                    )}
                  </div>
                </div>
            </div>
          )}
          </div>

          <div data-section="sound" hidden={tab !== 'juego'}>
          <SectionHeader title="Sonido" open={sec.sound} onToggle={() => toggle('sound')} />
          {sec.sound && (
            <div className="py-2 space-y-2.5">
              <div
                data-testid="play-sound-config-panel"
                className="pt-1 border-t border-zinc-200/70 dark:border-zinc-800 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                    {snapshot.soundSettings.enabled ? (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
                    )}
                    Audio y ambiente (Modo Jugar)
                  </span>
                  <span className="text-[10px] font-mono-num text-zinc-500 dark:text-zinc-400">
                    {snapshot.soundSettings.enabled
                      ? `${Math.round(snapshot.soundSettings.masterVolume * 100)}%`
                      : 'Silenciado'}
                  </span>
                </div>

                <div className="p-2 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-900/50 space-y-2">
                  <label className="flex items-center justify-between gap-2 text-[11px] text-zinc-700 dark:text-zinc-300 cursor-pointer">
                    <span>Sonido activado (Atajo M)</span>
                    <input
                      type="checkbox"
                      checked={snapshot.soundSettings.enabled}
                      onChange={(e) =>
                        onSetSoundSettings({ enabled: e.target.checked })
                      }
                      className="rounded border-zinc-300 dark:border-zinc-600 accent-emerald-600"
                    />
                  </label>

                  <div>
                    <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400 mb-0.5">
                      Sonido de fondo
                    </div>
                    <select
                      value={snapshot.soundSettings.ambiencePreset}
                      disabled={!snapshot.soundSettings.enabled}
                      onChange={(e) =>
                        onSetSoundSettings({
                          ambiencePreset: e.target.value as SoundAmbiencePreset,
                        })
                      }
                      className="w-full px-1.5 py-1 rounded text-[11px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 disabled:opacity-50"
                    >
                      {SOUND_AMBIENCE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <div>
                      <div className="flex items-center justify-between text-[10.5px] text-zinc-600 dark:text-zinc-400">
                        <span>Volumen general</span>
                        <span className="font-mono-num">
                          {Math.round(snapshot.soundSettings.masterVolume * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        disabled={!snapshot.soundSettings.enabled}
                        value={snapshot.soundSettings.masterVolume}
                        onChange={(e) =>
                          onSetSoundSettings({
                            masterVolume: parseFloat(e.target.value),
                          })
                        }
                        className="w-full h-1.5 accent-emerald-600 disabled:opacity-50"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="flex items-center justify-between text-[10.5px] text-zinc-600 dark:text-zinc-400">
                          <span>Efectos</span>
                          <span className="font-mono-num">
                            {Math.round(snapshot.soundSettings.sfxVolume * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          disabled={!snapshot.soundSettings.enabled}
                          value={snapshot.soundSettings.sfxVolume}
                          onChange={(e) =>
                            onSetSoundSettings({
                              sfxVolume: parseFloat(e.target.value),
                            })
                          }
                          className="w-full h-1.5 accent-sky-600 disabled:opacity-50"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between text-[10.5px] text-zinc-600 dark:text-zinc-400">
                          <span>Ambiente</span>
                          <span className="font-mono-num">
                            {Math.round(snapshot.soundSettings.ambienceVolume * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          disabled={
                            !snapshot.soundSettings.enabled ||
                            snapshot.soundSettings.ambiencePreset === 'off'
                          }
                          value={snapshot.soundSettings.ambienceVolume}
                          onChange={(e) =>
                            onSetSoundSettings({
                              ambienceVolume: parseFloat(e.target.value),
                            })
                          }
                          className="w-full h-1.5 accent-amber-600 disabled:opacity-50"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          </div>

          <div data-section="logic" hidden={tab !== 'juego'}>
          <SectionHeader title="Reglas y lógica" open={sec.logic} onToggle={() => toggle('logic')} />
          {sec.logic && (
            <div className="py-2 space-y-2.5">
              <button type="button" data-testid="left-open-logic" onClick={onOpenLogic}
                className="w-full px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:border-violet-400 text-xs font-medium">
                Editor visual de lógica
              </button>
              <button type="button" onClick={onOpenRules}
                className="w-full px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:border-violet-400 text-xs font-medium">
                Reglas globales
              </button>
            </div>
          )}
          </div>

          <div data-section="light" hidden={tab !== 'escenario'}>
          {/* 5. Environment, Sky, Fog & Sun Configuration (3D only) */}
          <SectionHeader
            title="Ambiente, cielo y sol"
            open={sec.light}
            onToggle={() => toggle('light')}
          />
          {sec.light && (
            <div className="py-2 space-y-2.5" data-testid="ambiente-section">
              {/* Atmosphere / Sky Presets */}
              <div className="space-y-1.5 pb-2 border-b border-zinc-200/70 dark:border-zinc-800/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                    Cielo y atmósfera
                  </span>
                  <span className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                    {SKY_PRESETS.find((p) => p.id === snapshot.environment.preset)?.label ?? 'Día claro'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {SKY_PRESETS.map((preset) => {
                    const active = snapshot.environment.preset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`sky-preset-${preset.id}`}
                        title={preset.shortDesc}
                        onClick={() => onApplySkyPreset(preset.id)}
                        className={`px-1.5 py-1 rounded text-[11px] font-medium border truncate transition-colors ${
                          active
                            ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                            : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-1 pt-0.5">
                  <label className="flex items-center gap-1.5 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/80 dark:bg-zinc-800/50 text-[11px] cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800">
                    <input
                      type="checkbox"
                      data-testid="env-sky-toggle"
                      checked={snapshot.environment.skyEnabled}
                      onChange={(e) =>
                        onSetEnvironment(
                          {
                            skyEnabled: e.target.checked,
                            preset: e.target.checked
                              ? snapshot.environment.preset === 'estudio'
                                ? 'dia'
                                : snapshot.environment.preset
                              : 'estudio',
                          },
                          true
                        )
                      }
                      className="accent-sky-500 cursor-pointer"
                    />
                    <span className="truncate">Cielo 3D</span>
                  </label>

                  <label className="flex items-center gap-1.5 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/80 dark:bg-zinc-800/50 text-[11px] cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800">
                    <input
                      type="checkbox"
                      data-testid="env-fog-toggle"
                      checked={snapshot.environment.fogEnabled}
                      onChange={(e) =>
                        onSetEnvironment({ fogEnabled: e.target.checked }, true)
                      }
                      className="accent-sky-500 cursor-pointer"
                    />
                    <span className="truncate">Niebla</span>
                  </label>
                </div>

                {snapshot.environment.skyEnabled && (
                  <>
                    <label className="flex items-center gap-2 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/80 dark:bg-zinc-800/50 text-[11px] cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800">
                      <input
                        type="checkbox"
                        checked={snapshot.environment.groundExtension}
                        onChange={(e) =>
                          onSetEnvironment(
                            { groundExtension: e.target.checked },
                            true
                          )
                        }
                        className="accent-sky-500 cursor-pointer"
                      />
                      <span className="truncate">Suelo extendido al horizonte</span>
                    </label>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
                        <span>Nubes en el cielo</span>
                        <span className="font-mono-num">
                          {Math.round(snapshot.environment.cloudCoverage * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        aria-label="Cobertura de nubes"
                        value={snapshot.environment.cloudCoverage}
                        onChange={(e) =>
                          onSetEnvironment(
                            { cloudCoverage: Number(e.target.value) },
                            false
                          )
                        }
                        onMouseUp={(e) =>
                          onSetEnvironment(
                            {
                              cloudCoverage: Number(
                                (e.target as HTMLInputElement).value
                              ),
                            },
                            true
                          )
                        }
                        onTouchEnd={(e) =>
                          onSetEnvironment(
                            {
                              cloudCoverage: Number(
                                (e.target as HTMLInputElement).value
                              ),
                            },
                            true
                          )
                        }
                        className="w-full accent-sky-500 cursor-pointer h-1.5"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10.5px] text-zinc-600 dark:text-zinc-300">
                          <span>Luz del sol</span>
                          <span className="font-mono-num">
                            {snapshot.environment.sunIntensity.toFixed(1)}×
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.2}
                          max={3.2}
                          step={0.05}
                          aria-label="Intensidad de luz solar"
                          value={snapshot.environment.sunIntensity}
                          onChange={(e) =>
                            onSetEnvironment(
                              { sunIntensity: Number(e.target.value) },
                              false
                            )
                          }
                          onMouseUp={(e) =>
                            onSetEnvironment(
                              {
                                sunIntensity: Number(
                                  (e.target as HTMLInputElement).value
                                ),
                              },
                              true
                            )
                          }
                          onTouchEnd={(e) =>
                            onSetEnvironment(
                              {
                                sunIntensity: Number(
                                  (e.target as HTMLInputElement).value
                                ),
                              },
                              true
                            )
                          }
                          className="w-full accent-amber-500 cursor-pointer h-1.5"
                        />
                      </div>

                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10.5px] text-zinc-600 dark:text-zinc-300">
                          <span>Exposición</span>
                          <span className="font-mono-num">
                            {snapshot.environment.exposure.toFixed(2)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.45}
                          max={1.35}
                          step={0.02}
                          aria-label="Exposición del cielo"
                          value={snapshot.environment.exposure}
                          onChange={(e) =>
                            onSetEnvironment(
                              { exposure: Number(e.target.value) },
                              false
                            )
                          }
                          onMouseUp={(e) =>
                            onSetEnvironment(
                              {
                                exposure: Number(
                                  (e.target as HTMLInputElement).value
                                ),
                              },
                              true
                            )
                          }
                          onTouchEnd={(e) =>
                            onSetEnvironment(
                              {
                                exposure: Number(
                                  (e.target as HTMLInputElement).value
                                ),
                              },
                              true
                            )
                          }
                          className="w-full accent-sky-500 cursor-pointer h-1.5"
                        />
                      </div>
                    </div>
                  </>
                )}

                {snapshot.environment.fogEnabled && (
                  <div className="space-y-1 pt-0.5">
                    <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
                      <span>Densidad de niebla</span>
                      <span className="font-mono-num">
                        {Math.round((snapshot.environment.fogDensity / 0.05) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.05}
                      step={0.0005}
                      data-testid="env-fog-density"
                      aria-label="Densidad de niebla"
                      value={snapshot.environment.fogDensity}
                      onChange={(e) =>
                        onSetEnvironment(
                          { fogDensity: Number(e.target.value) },
                          false
                        )
                      }
                      onMouseUp={(e) =>
                        onSetEnvironment(
                          {
                            fogDensity: Number(
                              (e.target as HTMLInputElement).value
                            ),
                          },
                          true
                        )
                      }
                      onTouchEnd={(e) =>
                        onSetEnvironment(
                          {
                            fogDensity: Number(
                              (e.target as HTMLInputElement).value
                            ),
                          },
                          true
                        )
                      }
                      className="w-full accent-sky-500 cursor-pointer h-1.5"
                    />
                    <div className="flex items-center justify-between gap-2 text-[10.5px] text-zinc-600 dark:text-zinc-300">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={snapshot.environment.fogColorAuto}
                          onChange={(e) =>
                            onSetEnvironment(
                              { fogColorAuto: e.target.checked },
                              true
                            )
                          }
                          className="accent-sky-500 cursor-pointer"
                        />
                        <span>Color acorde al cielo</span>
                      </label>
                      {!snapshot.environment.fogColorAuto && (
                        <input
                          type="color"
                          aria-label="Color personalizado de niebla"
                          value={snapshot.environment.fogColor}
                          onChange={(e) =>
                            onSetEnvironment({ fogColor: e.target.value }, true)
                          }
                          className="w-6 h-5 rounded border border-zinc-300 dark:border-zinc-700 cursor-pointer bg-transparent"
                        />
                      )}
                    </div>
                  </div>
                )}

                <div className="pt-2 mt-1 border-t border-sky-200/70 dark:border-sky-800/40 space-y-2">
                  <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                    <CloudRain className="w-3.5 h-3.5 shrink-0" />
                    <span>Efectos atmosféricos dinámicos</span>
                  </div>

                  <div
                    className="grid grid-cols-3 gap-1"
                    role="group"
                    aria-label="Clima dinámico"
                  >
                    {(
                      [
                        { id: 'none', label: 'Despejado', Icon: Sun },
                        { id: 'rain', label: 'Lluvia', Icon: CloudRain },
                        { id: 'snow', label: 'Nieve', Icon: Snowflake },
                      ] as {
                        id: WeatherEffectKind;
                        label: string;
                        Icon: React.ComponentType<{ className?: string }>;
                      }[]
                    ).map(({ id, label, Icon }) => {
                      const active = snapshot.environment.weatherEffect === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          data-testid={`env-weather-${id}`}
                          aria-pressed={active}
                          onClick={() =>
                            onSetEnvironment({ weatherEffect: id }, true)
                          }
                          className={`flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-lg border text-[10.5px] font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-sky-600 text-white border-sky-500 shadow-xs'
                              : 'bg-white/80 dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700/80 hover:border-sky-400/70'
                          }`}
                        >
                          <Icon className="w-3 h-3 shrink-0" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {snapshot.environment.weatherEffect !== 'none' && (
                    <div className="space-y-1.5">
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
                          <span>
                            {snapshot.environment.weatherEffect === 'rain'
                              ? 'Intensidad de lluvia'
                              : 'Intensidad de nieve'}
                          </span>
                          <span className="font-mono-num">
                            {Math.round(
                              snapshot.environment.weatherIntensity * 100
                            )}
                            %
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.05}
                          max={1}
                          step={0.05}
                          data-testid="env-weather-intensity"
                          aria-label="Intensidad del clima"
                          value={snapshot.environment.weatherIntensity}
                          onChange={(e) =>
                            onSetEnvironment(
                              { weatherIntensity: Number(e.target.value) },
                              false
                            )
                          }
                          onMouseUp={(e) =>
                            onSetEnvironment(
                              {
                                weatherIntensity: Number(
                                  (e.target as HTMLInputElement).value
                                ),
                              },
                              true
                            )
                          }
                          onTouchEnd={(e) =>
                            onSetEnvironment(
                              {
                                weatherIntensity: Number(
                                  (e.target as HTMLInputElement).value
                                ),
                              },
                              true
                            )
                          }
                          className="w-full accent-sky-500 cursor-pointer h-1.5"
                        />
                      </div>

                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
                          <span className="flex items-center gap-1">
                            <Wind className="w-3 h-3 shrink-0" />
                            <span>Viento</span>
                          </span>
                          <span className="font-mono-num">
                            {Math.round(snapshot.environment.weatherWind * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-1}
                          max={1}
                          step={0.05}
                          data-testid="env-weather-wind"
                          aria-label="Viento lateral"
                          value={snapshot.environment.weatherWind}
                          onChange={(e) =>
                            onSetEnvironment(
                              { weatherWind: Number(e.target.value) },
                              false
                            )
                          }
                          onMouseUp={(e) =>
                            onSetEnvironment(
                              {
                                weatherWind: Number(
                                  (e.target as HTMLInputElement).value
                                ),
                              },
                              true
                            )
                          }
                          onTouchEnd={(e) =>
                            onSetEnvironment(
                              {
                                weatherWind: Number(
                                  (e.target as HTMLInputElement).value
                                ),
                              },
                              true
                            )
                          }
                          className="w-full accent-sky-500 cursor-pointer h-1.5"
                        />
                      </div>
                    </div>
                  )}

                  <label className="flex items-center justify-between gap-2 text-[11px] text-zinc-700 dark:text-zinc-200 cursor-pointer pt-0.5">
                    <span className="flex items-center gap-1.5">
                      <CloudFog className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                      <span>Niebla volumétrica (bruma)</span>
                    </span>
                    <input
                      type="checkbox"
                      data-testid="env-volumetric-fog-toggle"
                      checked={snapshot.environment.volumetricFogEnabled}
                      onChange={(e) =>
                        onSetEnvironment(
                          { volumetricFogEnabled: e.target.checked },
                          true
                        )
                      }
                      className="accent-sky-500 cursor-pointer"
                    />
                  </label>

                  {snapshot.environment.volumetricFogEnabled && (
                    <div className="space-y-1.5">
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
                          <span>Densidad de bruma</span>
                          <span className="font-mono-num">
                            {Math.round(
                              snapshot.environment.volumetricFogIntensity * 100
                            )}
                            %
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.05}
                          max={1}
                          step={0.05}
                          data-testid="env-volumetric-fog-intensity"
                          aria-label="Densidad de bruma volumétrica"
                          value={snapshot.environment.volumetricFogIntensity}
                          onChange={(e) =>
                            onSetEnvironment(
                              {
                                volumetricFogIntensity: Number(e.target.value),
                              },
                              false
                            )
                          }
                          onMouseUp={(e) =>
                            onSetEnvironment(
                              {
                                volumetricFogIntensity: Number(
                                  (e.target as HTMLInputElement).value
                                ),
                              },
                              true
                            )
                          }
                          onTouchEnd={(e) =>
                            onSetEnvironment(
                              {
                                volumetricFogIntensity: Number(
                                  (e.target as HTMLInputElement).value
                                ),
                              },
                              true
                            )
                          }
                          className="w-full accent-sky-500 cursor-pointer h-1.5"
                        />
                      </div>

                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
                          <span>Altura de bruma</span>
                          <span className="font-mono-num">
                            {fmt(snapshot.environment.volumetricFogHeight, 1)} m
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={18}
                          step={0.5}
                          data-testid="env-volumetric-fog-height"
                          aria-label="Altura de bruma volumétrica"
                          value={snapshot.environment.volumetricFogHeight}
                          onChange={(e) =>
                            onSetEnvironment(
                              { volumetricFogHeight: Number(e.target.value) },
                              false
                            )
                          }
                          onMouseUp={(e) =>
                            onSetEnvironment(
                              {
                                volumetricFogHeight: Number(
                                  (e.target as HTMLInputElement).value
                                ),
                              },
                              true
                            )
                          }
                          onTouchEnd={(e) =>
                            onSetEnvironment(
                              {
                                volumetricFogHeight: Number(
                                  (e.target as HTMLInputElement).value
                                ),
                              },
                              true
                            )
                          }
                          className="w-full accent-sky-500 cursor-pointer h-1.5"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Sun className="w-3.5 h-3.5 shrink-0" />
                  <span>Sol, sombras y trigonometría</span>
                </span>
                <span className="font-mono-num text-[11px] text-zinc-500 dark:text-zinc-400">
                  {fmt(snapshot.sunElevationDeg, 1)}° · {fmt(snapshot.sunAzimuthDeg, 0)}°
                </span>
              </div>

              {/* Sun Elevation */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                  <span>Elevación del sol (°)</span>
                  <input
                    type="number"
                    min={MIN_SUN_ELEVATION_DEG}
                    max={MAX_SUN_ELEVATION_DEG}
                    step={1}
                    aria-label="Ángulo de elevación del sol en grados"
                    value={Math.round(snapshot.sunElevationDeg * 10) / 10}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) onChangeSunElevation(v, true);
                    }}
                    className="w-16 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-[11px] text-right"
                  />
                </div>
                <input
                  type="range"
                  min={MIN_SUN_ELEVATION_DEG}
                  max={MAX_SUN_ELEVATION_DEG}
                  step={1}
                  value={snapshot.sunElevationDeg}
                  onChange={(e) =>
                    onChangeSunElevation(Number(e.target.value), false)
                  }
                  onMouseUp={(e) =>
                    onChangeSunElevation(
                      Number((e.target as HTMLInputElement).value),
                      true
                    )
                  }
                  onTouchEnd={(e) =>
                    onChangeSunElevation(
                      Number((e.target as HTMLInputElement).value),
                      true
                    )
                  }
                  className="w-full accent-amber-500 cursor-pointer h-1.5"
                />
                <div className="grid grid-cols-3 gap-1">
                  {[30, 45, 60].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => onChangeSunElevation(deg, true)}
                      className={`px-1.5 py-0.5 rounded text-[11px] font-mono-num border transition-colors ${
                        Math.abs(snapshot.sunElevationDeg - deg) < 0.2
                          ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 font-semibold'
                          : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>

              {/* Sun Azimuth */}
              <div className="space-y-1 pt-1 border-t border-zinc-200/70 dark:border-zinc-800/80">
                <div className="flex items-center justify-between gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                  <span>Dirección / Azimut (°)</span>
                  <input
                    type="number"
                    min={MIN_SUN_AZIMUTH_DEG}
                    max={MAX_SUN_AZIMUTH_DEG}
                    step={5}
                    aria-label="Dirección de la luz o azimut en grados"
                    value={Math.round(snapshot.sunAzimuthDeg * 10) / 10}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) onChangeSunAzimuth(v, true);
                    }}
                    className="w-16 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-[11px] text-right"
                  />
                </div>
                <input
                  type="range"
                  min={MIN_SUN_AZIMUTH_DEG}
                  max={MAX_SUN_AZIMUTH_DEG}
                  step={1}
                  value={snapshot.sunAzimuthDeg}
                  onChange={(e) =>
                    onChangeSunAzimuth(Number(e.target.value), false)
                  }
                  onMouseUp={(e) =>
                    onChangeSunAzimuth(
                      Number((e.target as HTMLInputElement).value),
                      true
                    )
                  }
                  onTouchEnd={(e) =>
                    onChangeSunAzimuth(
                      Number((e.target as HTMLInputElement).value),
                      true
                    )
                  }
                  className="w-full accent-amber-500 cursor-pointer h-1.5"
                />
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      [0, '0° +Y'],
                      [90, '90° +X'],
                      [180, '180° -Y'],
                      [270, '270° -X'],
                    ] as const
                  ).map(([deg, lbl]) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => onChangeSunAzimuth(deg, true)}
                      title={`Proyectar sombras hacia ${lbl}`}
                      className={`px-1 py-0.5 rounded text-[10.5px] font-mono-num border transition-colors ${
                        Math.abs(snapshot.sunAzimuthDeg - deg) < 0.2 ||
                        (deg === 0 && Math.abs(snapshot.sunAzimuthDeg - 360) < 0.2)
                          ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 font-semibold'
                          : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Shadow-direction vector guide checkbox */}
              <label className="flex items-center gap-2 px-2 py-1.5 rounded border border-amber-400/40 bg-amber-50/50 dark:bg-amber-950/25 text-[11.5px] cursor-pointer hover:bg-amber-50 dark:hover:bg-amber-950/40">
                <input
                  type="checkbox"
                  checked={snapshot.showSunGuide}
                  onChange={(e) => onSetShowSunGuide(e.target.checked)}
                  className="accent-amber-500 cursor-pointer"
                />
                <span className="leading-snug">
                  Vector guía de dirección de sombra
                </span>
              </label>

              {/* Global shadows (GPU optimized) */}
              <div className="pt-1 border-t border-zinc-200/70 dark:border-zinc-800/80">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                  Sombras en todos los objetos (optimiza GPU)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => onSetAllShadows(true)}
                    className={`px-2 py-1 rounded text-[11.5px] border ${
                      shadowEligibleCount > 0 &&
                      snapshot.shadowCount === shadowEligibleCount
                        ? 'border-amber-400 bg-amber-50 dark:bg-zinc-800 text-amber-700 dark:text-amber-300 font-medium'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    ☀ Sombra a todos
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetAllShadows(false)}
                    className={`px-2 py-1 rounded text-[11.5px] border ${
                      snapshot.shadowCount === 0 && !snapshot.shadowDef
                        ? 'border-amber-400 bg-amber-50 dark:bg-zinc-800'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    Sin sombra
                  </button>
                </div>
                <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 mt-1">
                  {shadowEligibleCount
                    ? `${snapshot.shadowCount} de ${shadowEligibleCount} con sombra. `
                    : ''}
                  Nuevos: {snapshot.shadowDef ? 'con sombra' : 'apagada (GPU libre)'}.
                </p>
              </div>

              <label className="flex items-center gap-2 px-2 py-1.5 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/80 dark:bg-zinc-800/50 text-[11.5px] cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800">
                <IndeterminateCheckbox
                  disabled={shadowEligibleCount === 0}
                  checked={
                    shadowEligibleCount > 0 &&
                    snapshot.sunRayCount === shadowEligibleCount
                  }
                  indeterminate={
                    snapshot.sunRayCount > 0 &&
                    snapshot.sunRayCount < shadowEligibleCount
                  }
                  onChange={(e) => onSetAllSunRays(e.target.checked)}
                  className="accent-amber-500 cursor-pointer"
                />
                <span className="truncate">
                  Línea desde punto más alto (todos)
                </span>
              </label>
            </div>
          )}
          </div>
        </>
      )}

      <div data-section="view" hidden={tab !== 'construir'}>
      {/* 6. View & Measure */}
      <SectionHeader
        title="Vista, medición y captura"
        open={sec.view}
        onToggle={() => toggle('view')}
      />
      {sec.view && (
        <div className="py-2 space-y-2">
          {is2D ? (
            <button
              type="button"
              onClick={() => onViewPreset('t')}
              title="Centrar y encuadrar la hoja A4 completa"
              className="w-full px-2.5 py-1.5 rounded text-xs font-medium border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              Encuadrar hoja A4
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  [
                    'p',
                    'Perspectiva',
                    'Vista perspectiva del objeto/grupo elegido o de toda la escena',
                  ],
                  [
                    't',
                    'Planta',
                    'Vista superior (planta) del objeto/grupo elegido o de toda la escena',
                  ],
                  [
                    'f',
                    'Frente',
                    'Vista frontal del objeto/grupo elegido o de toda la escena',
                  ],
                  [
                    'l',
                    'Lateral',
                    'Vista lateral del objeto/grupo elegido o de la escena (volvé a tocar para rotar entre los 4 lados)',
                  ],
                ] as const
              ).map(([v, label, tip]) => (
                <button
                  key={v}
                  type="button"
                  title={tip}
                  onClick={() => onViewPreset(v)}
                  className="px-2 py-1 rounded text-xs border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <label className="flex items-center justify-between gap-2 text-xs">
            <span className="text-zinc-600 dark:text-zinc-400">Salto al arrastrar</span>
            <select
              value={snapshot.paso}
              onChange={(e) => onChangeSnap(Number(e.target.value))}
              className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 font-mono-num text-xs"
            >
              {snapList.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={onToggleVertexSnap}
            title="Hacer coincidir vértices, puntos y aristas automáticamente al mover, ubicar o medir (mantené Alt para desactivar momentáneamente)"
            className={`w-full px-2.5 py-1.5 rounded border text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
              snapshot.vertexSnap
                ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 text-zinc-600 dark:text-zinc-300'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Magnet className="w-3.5 h-3.5" />
              <span>Imán vértices / aristas</span>
            </span>
            <span className="font-semibold">
              {snapshot.vertexSnap ? 'Activo' : 'No'}
            </span>
          </button>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() =>
                onSetTransformGizmoEnabled(!snapshot.transformGizmoEnabled)
              }
              title="Mostrar flechas y aros sobre el objeto para mover, rotar y escalar (X rojo, Y verde, Z azul)"
              className={`w-full px-2.5 py-1.5 rounded border text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                snapshot.transformGizmoEnabled
                  ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                  : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span className="inline-flex items-center gap-0.5 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                </span>
                <span className="truncate">Ejes 3D (X · Y · Z)</span>
              </span>
              <span className="font-semibold shrink-0">
                {snapshot.transformGizmoEnabled ? 'Activo' : 'No'}
              </span>
            </button>
            {snapshot.transformGizmoEnabled && (
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ['all', 'Todo', 'Mover, rotar y escalar'],
                    ['translate', 'Mover', 'Solo flechas para mover'],
                    ['rotate', 'Rotar', 'Solo aros para rotar'],
                    ['scale', 'Escalar', 'Solo tiradores para escalar'],
                  ] as const
                ).map(([modeKey, lbl, tip]) => (
                  <button
                    key={modeKey}
                    type="button"
                    title={tip}
                    onClick={() => onChangeTransformGizmoMode(modeKey)}
                    className={`px-1.5 py-1 rounded text-[11px] font-medium border transition-colors ${
                      snapshot.transformGizmoMode === modeKey
                        ? 'border-sky-500 bg-sky-600 text-white'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="flex items-center justify-between gap-2 text-xs">
            <span className="text-zinc-600 dark:text-zinc-400">Unidad de medida</span>
            <select
              value={snapshot.measureUnit}
              onChange={(e) => onChangeMeasureUnit(e.target.value as MeasureUnit)}
              className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs"
            >
              <option value="mm">Milímetros (mm)</option>
              <option value="cm">Centímetros (cm)</option>
              <option value="m">Metros (m)</option>
              <option value="ambos">Ambos (cm · m)</option>
            </select>
          </label>

          <div className="space-y-1">
            <div className={`grid ${is2D ? 'grid-cols-3' : 'grid-cols-2'} gap-1`}>
              <button
                type="button"
                onClick={onToggleMeasure}
                title={
                  is2D
                    ? 'Medir distancia en el plano 2D entre dos puntos'
                    : 'Medir distancia directa en 3D entre dos puntos'
                }
                className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 ${
                  snapshot.measureMode &&
                  snapshot.measureKind === 'dist' &&
                  !snapshot.measureParallel
                    ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <Ruler className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {snapshot.measureMode &&
                  snapshot.measureKind === 'dist' &&
                  !snapshot.measureParallel
                    ? 'Listo'
                    : is2D
                    ? 'Medir'
                    : 'Medir 3D'}
                </span>
              </button>
              {!is2D && (
                <button
                  type="button"
                  onClick={onToggleMeasureParallel}
                  title="Medir con línea horizontal paralela al piso entre dos objetos"
                  className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 ${
                    snapshot.measureMode &&
                    snapshot.measureKind === 'dist' &&
                    snapshot.measureParallel
                      ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                      : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <MoveHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {snapshot.measureMode &&
                    snapshot.measureKind === 'dist' &&
                    snapshot.measureParallel
                      ? 'Terminar piso'
                      : 'Paralela piso'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onToggleMeasureCota}
                title="Cota arquitectónica sobre el plano (sin requerir objetos)"
                className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 ${
                  snapshot.measureMode && snapshot.measureKind === 'cota'
                    ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {snapshot.measureMode && snapshot.measureKind === 'cota'
                    ? is2D
                      ? 'Listo'
                      : 'Terminar cota'
                    : is2D
                    ? 'Cota'
                    : 'Cota plano'}
                </span>
              </button>
              <button
                type="button"
                onClick={onToggleMeasureAngle}
                title="Medir ángulo entre 3 puntos (lado 1 → vértice → lado 2)"
                className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 ${
                  snapshot.measureMode && snapshot.measureKind === 'ang'
                    ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <DraftingCompass className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {snapshot.measureMode && snapshot.measureKind === 'ang'
                    ? is2D
                      ? 'Listo'
                      : 'Terminar áng.'
                    : 'Ángulo'}
                </span>
              </button>
            </div>
            {(snapshot.measureHasStart || snapshot.measureCount > 0) && (
              <div className="flex gap-1">
                {snapshot.measureHasStart && (
                  <button
                    type="button"
                    onClick={onCancelMeasurePoint}
                    className="flex-1 px-2 py-1 rounded text-xs border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    Cancelar punto
                  </button>
                )}
                <button
                  type="button"
                  disabled={!snapshot.measureCount && !snapshot.measureHasStart}
                  onClick={onClearMeasures}
                  className="flex-1 px-2 py-1 rounded text-xs border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40"
                >
                  Borrar medidas ({snapshot.measureCount})
                </button>
              </div>
            )}
          </div>

          <div className="flex items-stretch gap-1">
            <button
              type="button"
              onClick={onToggleNoteMode}
              title="Colocar una nota adhesiva vinculada a una figura"
              className={`flex-1 min-w-0 px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 ${
                snapshot.noteMode
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <StickyNote className="w-3.5 h-3.5 shrink-0 text-amber-500" />
              <span className="truncate">
                {snapshot.noteMode ? 'Cancelar nota' : is2D ? '+ Nota' : '+ Nota 3D'}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenNotesPanel}
              title="Ver todas las notas de los objetos en el panel derecho"
              className={`flex-1 min-w-0 px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 transition-colors ${
                rightNotesOpen
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <span className="truncate">Notas ({snapshot.noteCount})</span>
            </button>
            <button
              type="button"
              onClick={onToggleNotesVisible}
              title={
                snapshot.notesVisible
                  ? 'Ocultar notas en la vista 3D'
                  : 'Mostrar notas en la vista 3D'
              }
              className={`px-2 py-1.5 rounded border flex items-center justify-center shrink-0 ${
                snapshot.notesVisible
                  ? 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  : 'border-zinc-300 dark:border-zinc-600 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {snapshot.notesVisible ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onCapturePng}
            className="w-full px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium flex items-center justify-center gap-1.5"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Guardar captura (PNG)</span>
          </button>
        </div>
      )}
      </div>
    </aside>
  );
};

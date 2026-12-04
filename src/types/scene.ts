import type * as THREE from 'three';

export type ThemeMode = 'dark' | 'light';
export type CameraMode = 'o' | 'c' | 'v';
export type ViewPreset = 'p' | 't' | 'f' | 'l';
export type WorkspaceMode = '3d' | '2d';
export type TransformGizmoMode = 'all' | 'translate' | 'rotate' | 'scale';
export type SheetOrientation = 'portrait' | 'landscape';
export type AlignKind =
  | 'left'
  | 'centerX'
  | 'right'
  | 'top'
  | 'centerY'
  | 'bottom'
  | 'floor'
  | 'centerZ'
  | 'ceiling'
  | 'centerXY';
export type AlignReference = 'workspace' | 'selection';

export type PrimitiveType =
  | 'Cubo'
  | 'Esfera'
  | 'Cilindro'
  | 'Cono'
  | 'Pirámide'
  | 'Prisma triangular'
  | 'Rectángulo'
  | 'Triángulo'
  | 'Círculo';

export type ShapeType =
  | PrimitiveType
  | 'Extruido'
  | 'Malla'
  | 'Punto'
  | 'Segmento';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface WorkspaceDim {
  x: number;
  y: number;
  z: number;
}

export type PatternName =
  | 'cuadros'
  | 'rayas'
  | 'ladrillo'
  | 'baldosa'
  | 'puntos'
  | 'cuadric';

export interface PatternTextureConfig {
  k: 'pat';
  n: PatternName;
  c1: string;
  c2: string;
  s: number;
  ix?: number;
  iy?: number;
}

export interface ImageTextureConfig {
  k: 'img';
  img: string;
  modo: 'ajustar' | 'libre';
  ix: number;
  iy: number;
  iw: number;
  ih: number;
}

export type TextureConfig = PatternTextureConfig | ImageTextureConfig;

export interface TextConfig {
  s: string;
  x: number;
  y: number;
  h: number;
  r: number;
  b: boolean;
  c: string;
}

export interface SceneGroup {
  id: number;
  nombre: string;
  lk: boolean;
  gi?: number;
  inc?: number;
}

export interface SceneObject {
  uid?: number;
  tipo: ShapeType;
  nombre: string;
  inner: THREE.Object3D;
  h: THREE.Group;
  base: Vec3;
  p: Vec3;
  d: Vec3;
  lk: boolean;
  g: SceneGroup | null;
  col: boolean;
  pts: [number, number][] | null;
  f0: ShapeType | null;
  sg: number;
  exacto: boolean;
  txt: TextConfig | null;
  tm: THREE.Mesh | null;
  tk: string;
  tex: TextureConfig | null;
  tx: string;
  inc: number;
  gi: number;
  roll?: number;
  co: string;
  wf: boolean;
  opacity?: number;
  shininess?: number;
  specularColor?: string;
  showDims?: boolean;
  castShadow?: boolean;
  showSunRay?: boolean;
  mesh?: string | null;
}

export interface ImageLibEntry {
  src: string;
  el: HTMLImageElement;
  name: string;
  w: number;
  h: number;
}

export interface MeshTextureAsset {
  name: string;
  src: string;
  url: string | null;
}

export interface MeshLibEntry {
  obj: string;
  mtl: string | null;
  texturas: Record<string, MeshTextureAsset>;
}

export type MeasureKind = 'dist' | 'cota' | 'ang';
export type DefaultMeasureUnit = 'm' | 'cm' | 'mm';
export type MeasureUnit = DefaultMeasureUnit | 'ambos';

export interface MeasurementData {
  kind?: MeasureKind;
  a: Vec3;
  b: Vec3;
  c?: Vec3;
}

export interface SerializedSceneObject {
  tipo: ShapeType;
  nombre: string;
  p: Vec3;
  d: Vec3;
  base: Vec3;
  gi: number;
  inc: number;
  roll?: number;
  co: string;
  wf: boolean;
  opacity?: number;
  shininess?: number;
  specularColor?: string;
  lk: boolean;
  col: boolean;
  pts: [number, number][] | null;
  f0: ShapeType | null;
  sg: number;
  exacto: boolean;
  txt: TextConfig | null;
  tex: TextureConfig | null;
  mesh: string | null;
  g: number | null;
  showDims?: boolean;
  castShadow?: boolean;
  showSunRay?: boolean;
}

export type StickyNoteColor = 'amber' | 'sky' | 'emerald' | 'rose' | 'violet';

export interface StickyNoteSerialized {
  id: string;
  targetObjIdx: number;
  text: string;
  anchor: Vec3;
  offset: Vec3;
  color: StickyNoteColor;
  minimized?: boolean;
}

export interface StickyNoteItemView {
  id: string;
  targetUid: number;
  targetName: string;
  text: string;
  color: StickyNoteColor;
  anchor: Vec3;
  offset: Vec3;
  minimized: boolean;
}

export interface StickyNoteOverlayView {
  id: string;
  targetUid: number;
  targetName: string;
  text: string;
  color: StickyNoteColor;
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  visible: boolean;
  selected: boolean;
  minimized: boolean;
}

export interface SheetSerialized {
  id: string;
  name: string;
  orientation: SheetOrientation;
  scene: SerializedScene;
}

export interface SheetSummaryView {
  id: string;
  name: string;
  orientation: SheetOrientation;
  objectCount: number;
  measureCount: number;
}

export interface CameraKeyframe {
  id: string;
  label: string;
  position: Vec3;
  target: Vec3;
}

export interface KeyframePlaybackState {
  playing: boolean;
  paused: boolean;
  loop: boolean;
  durationSec: number;
  progress: number;
  activeIndex: number;
}

export interface SerializedScene {
  v?: number;
  mode?: WorkspaceMode;
  orientation?: SheetOrientation;
  activeSheetIndex?: number;
  sheets?: SheetSerialized[];
  dim: WorkspaceDim;
  colDef: boolean;
  shadowDef?: boolean;
  sunElevationDeg?: number;
  sunAzimuthDeg?: number;
  showSunGuide?: boolean;
  imagenes?: Record<string, { src: string; name: string }>;
  mallas?: Record<string, MeshLibEntry>;
  mediciones?: MeasurementData[];
  notas?: StickyNoteSerialized[];
  keyframes?: CameraKeyframe[];
  grupos?: SceneGroup[];
  objs: SerializedSceneObject[];
}

export interface PendingPlacement {
  kind: 'prim' | 'malla';
  tipo: string;
  id?: string;
}

export interface MeasureLabelView {
  id: string;
  kind: MeasureKind | 'dim' | 'sun';
  text: string;
  x: number;
  y: number;
  visible: boolean;
  isPreview: boolean;
  selected?: boolean;
  fontSizePx?: number;
}

export interface MeasureView {
  id: string;
  kind: MeasureKind;
  a: Vec3;
  b: Vec3;
  c?: Vec3;
  valueLabel: string;
}

export interface PlacementTagView {
  visible: boolean;
  x: number;
  y: number;
  text: string;
}

export interface SelectionBoxView {
  visible: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  count: number;
}

export interface SolarTriangleMetrics {
  elevationDeg: number;
  azimuthDeg: number;
  height: number;
  shadowLength: number;
  rayLength: number;
  apex: Vec3;
  shadowTip: Vec3;
}

export interface SceneObjectView {
  uid: number;
  tipo: ShapeType;
  nombre: string;
  p: Vec3;
  d: Vec3;
  base: Vec3;
  gi: number;
  inc: number;
  roll?: number;
  co: string;
  wf: boolean;
  opacity: number;
  shininess: number;
  specularColor: string;
  showDims: boolean;
  castShadow: boolean;
  showSunRay: boolean;
  solarTriangle?: SolarTriangleMetrics | null;
  lk: boolean;
  col: boolean;
  pts: [number, number][] | null;
  f0: ShapeType | null;
  sg: number;
  exacto: boolean;
  txt: TextConfig | null;
  tex: TextureConfig | null;
  groupId: number | null;
  groupName: string | null;
  groupLocked: boolean;
  outOfBounds: boolean;
  hasFaces: boolean;
  endpoints?: { a: Vec3; b: Vec3 };
  meshMetrics?: {
    volume: number;
    surfaceArea: number;
    faceCount?: number;
    vertexCount?: number;
  } | null;
}

export interface SceneGroupView {
  id: number;
  nombre: string;
  lk: boolean;
  gi: number;
  inc: number;
  memberCount: number;
  memberNames: string[];
  center: Vec3;
  size: Vec3;
  commonColor: string;
  wireframeState: 'all' | 'none' | 'mixed';
  anyMemberLocked: boolean;
  collisionState: 'all' | 'none' | 'mixed';
  shadowState: 'all' | 'none' | 'mixed';
  sunRayState: 'all' | 'none' | 'mixed';
  has2DOnly: boolean;
  hasFaces: boolean;
}

export interface MultiSelectionView {
  count: number;
  names: string[];
  center: Vec3;
  size: Vec3;
  gi: number;
  inc: number;
  commonColor: string;
  wireframeState: 'all' | 'none' | 'mixed';
  collisionState: 'all' | 'none' | 'mixed';
  shadowState: 'all' | 'none' | 'mixed';
  sunRayState: 'all' | 'none' | 'mixed';
  lockState: 'all' | 'none' | 'mixed';
  anyLocked: boolean;
  has2DOnly: boolean;
  hasFaces: boolean;
  canGroup: boolean;
}

export type MeshEditSubMode = 'vertex' | 'edge' | 'face';

export interface MeshEditStateView {
  active: boolean;
  uid: number | null;
  objectName: string;
  subMode: MeshEditSubMode;
  selectedVertices: number[];
  selectedEdges: string[];
  selectedFaces: number[];
  hoveredInfo: { kind: MeshEditSubMode; label: string } | null;
  vertexCount: number;
  edgeCount: number;
  faceCount: number;
  selectedVertexCoord: Vec3 | null;
  canDissolve: boolean;
  canMergeCoplanar: boolean;
  canUndoEdit: boolean;
  canRedoEdit: boolean;
  dirty: boolean;
  xray: boolean;
  activeMetricLabel: string | null;
  dragDelta: Vec3 | null;
}

export interface EngineSnapshot {
  workspaceMode: WorkspaceMode;
  sheetOrientation: SheetOrientation;
  activeSheetIndex: number;
  sheets: SheetSummaryView[];
  dim: WorkspaceDim;
  colDef: boolean;
  shadowDef: boolean;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  showSunGuide: boolean;
  paso: number;
  markerScale2D: number;
  transformGizmoEnabled: boolean;
  transformGizmoMode: TransformGizmoMode;
  vertexSnap: boolean;
  snapInfo: { kind: 'point' | 'vertex' | 'midpoint' | 'edge'; label: string } | null;
  marqueeMode: boolean;
  cameraMode: CameraMode;
  dirty: boolean;
  historyCount: number;
  redoCount: number;
  pendingPlacement: PendingPlacement | null;
  segmentMode: boolean;
  segmentChain: boolean;
  segmentHasStart: boolean;
  measureMode: boolean;
  measureKind: MeasureKind;
  measureParallel: boolean;
  measureUnit: MeasureUnit;
  defaultMeasureUnit: DefaultMeasureUnit;
  angleFloorSnap: boolean;
  measureHasStart: boolean;
  measureStep: 0 | 1 | 2;
  measureCount: number;
  selectedMeasureId: string | null;
  selectedMeasureVertexIdx: 0 | 1 | 2 | null;
  selectedMeasure: MeasureView | null;
  relocatingMeasureVertex: { id: string; vertexIdx: 0 | 1 | 2 } | null;
  noteMode: boolean;
  notesVisible: boolean;
  noteCount: number;
  selectedNoteId: string | null;
  selectedNote: StickyNoteItemView | null;
  notes: StickyNoteItemView[];
  collisionCount: number;
  shadowCount: number;
  sunRayCount: number;
  totalObjects: number;
  selectedUid: number | null;
  selectedGroupId: number | null;
  markedUids: number[];
  selectedObject: SceneObjectView | null;
  selectedGroup: SceneGroupView | null;
  multiSelection: MultiSelectionView | null;
  groups: SceneGroupView[];
  objects: SceneObjectView[];
  images: { id: string; name: string }[];
  keyframes: CameraKeyframe[];
  keyframePlayback: KeyframePlaybackState;
  meshEdit: MeshEditStateView | null;
  webglError: string | null;
}

export type ShortcutActionId =
  | 'newScene'
  | 'openScene'
  | 'saveScene'
  | 'capturePng'
  | 'cloudSync'
  | 'undo'
  | 'redo'
  | 'duplicate'
  | 'delete'
  | 'groupSelected'
  | 'ungroupSelected'
  | 'toggleLock'
  | 'placeOnFloor'
  | 'viewPerspective'
  | 'viewTop'
  | 'viewFront'
  | 'viewLeft'
  | 'modeOrbit'
  | 'modeWalk'
  | 'modeFly'
  | 'toggleMeasure'
  | 'toggleMeasureFlat'
  | 'toggleMeasureCota'
  | 'toggleMeasureAngle'
  | 'toggleSnap'
  | 'toggleVertexSnap'
  | 'toggleTheme'
  | 'togglePanels'
  | 'openShortcuts';

export type ShortcutMap = Record<ShortcutActionId, string>;

export interface ToastItem {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

export interface CloudSceneSummary {
  id: string;
  name: string;
  mode?: WorkspaceMode;
  sheetCount?: number;
  objectCount: number;
  measureCount: number;
  hasAssets: boolean;
  dim: WorkspaceDim;
  updatedAt: number;
}

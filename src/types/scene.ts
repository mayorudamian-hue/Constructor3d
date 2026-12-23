import type * as THREE from 'three';
import type { TerrainBrushMode, TerrainConfig } from '../utils/terrain';
import type {
  FloorGuideBorderStyle,
  FloorGuidePresetId,
  FloorGuidesConfig,
  FloorGuideShape,
  FloorGuideZone,
} from '../utils/floorGuides';

export type { TerrainBrushMode, TerrainConfig, TerrainPresetId } from '../utils/terrain';
export type {
  FloorGuideBorderStyle,
  FloorGuidePresetId,
  FloorGuidesConfig,
  FloorGuideShape,
  FloorGuideZone,
} from '../utils/floorGuides';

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

export type SurfaceEffect = 'none' | 'water' | 'lava';

export type PbrPresetId =
  | 'skin'
  | 'metal'
  | 'wood'
  | 'stone'
  | 'plastic'
  | 'fabric'
  | 'grass'
  | 'foliage';

export type PbrTextureSlot =
  | 'albedoMap'
  | 'normalMap'
  | 'roughnessMap'
  | 'metalnessMap'
  | 'aoMap';

export interface PbrMaterialConfig {
  preset?: PbrPresetId | null;
  metalness?: number;
  roughness?: number;
  normalScale?: number;
  repeat?: number;
  albedoMap?: string | null;
  normalMap?: string | null;
  roughnessMap?: string | null;
  metalnessMap?: string | null;
  aoMap?: string | null;
  skinTone?: string;
  sheen?: number;
  sheenColor?: string;
  clearcoat?: number;
}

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
  hidden?: boolean;
  gi?: number;
  inc?: number;
  isTriggerZone?: boolean;
  triggers?: ObjectTriggerRule[];
  motion?: ObjectMotionConfig | null;
  collectible?: ObjectCollectibleConfig | null;
  vehicle?: ObjectVehicleConfig | null;
}

export type VehicleKind = 'bici' | 'moto' | 'auto' | 'camion' | 'tractor';

export interface ObjectVehicleConfig {
  enabled: boolean;
  kind: VehicleKind;
  maxSpeed: number;
  turnSpeedDeg: number;
  forwardYawDeg?: number;
  seatOffset?: Vec3;
  requireUnlock?: boolean;
  requireInventoryItem?: boolean;
  requiredInventoryItemName?: string;
}

export type VehiclePlayPhase = 'none' | 'mounting' | 'riding' | 'dismounting';

export interface PlayVehicleView {
  phase: VehiclePlayPhase;
  kind: VehicleKind | null;
  name: string | null;
  speed: number;
  maxSpeed: number;
  steer: number;
}

export type ObjectMotionMode =
  | 'none'
  | 'pingpong'
  | 'rotate'
  | 'pendulum'
  | 'keyframes';

export type ObjectMotionStartMode = 'auto' | 'trigger';
export type ObjectMotionLoop = 'pingpong' | 'loop' | 'once';
export type ObjectMotionAxis = 'x' | 'y' | 'z';
export type ObjectMotionPivot =
  | 'center'
  | 'minX'
  | 'maxX'
  | 'minY'
  | 'maxY'
  | 'top';

export interface ObjectMotionKeyframe {
  id: string;
  label: string;
  p: Vec3;
  gi: number;
  inc: number;
  roll: number;
}

export interface ObjectMotionConfig {
  mode: ObjectMotionMode;
  startMode: ObjectMotionStartMode;
  loop: ObjectMotionLoop;
  durationSec: number;
  pauseSec?: number;
  delta?: Vec3;
  rotAxis?: ObjectMotionAxis;
  rotAngleDeg?: number;
  pivot?: ObjectMotionPivot;
  pendulumLength?: number;
  keyframes?: ObjectMotionKeyframe[];
}

export type TriggerEventKind =
  | 'enter'
  | 'exit'
  | 'stay'
  | 'interact'
  | 'purchase'
  | 'object_enter'
  | 'object_exit';

export type TriggerActionKind =
  | 'message'
  | 'add_score'
  | 'var_op'
  | 'move_toggle'
  | 'teleport'
  | 'show_hide'
  | 'unlock_use'
  | 'give_item'
  | 'damage'
  | 'heal'
  | 'win'
  | 'restart_level'
  | 'complete_quest'
  | 'play_cinematic';

export type TriggerTargetOp = 'toggle' | 'activate' | 'reverse' | 'reset';
export type TriggerVisibilityOp = 'hide' | 'show' | 'toggle';
export type TriggerConditionKind =
  | 'none'
  | 'has_key'
  | 'min_score'
  | 'var_gte'
  | 'is_unlocked';
export type TriggerVarOp = 'add' | 'set';

export interface ObjectTriggerRule {
  id: string;
  enabled: boolean;
  event: TriggerEventKind;
  once?: boolean;
  cooldownSec?: number;
  conditionKind?: TriggerConditionKind;
  conditionKeyName?: string;
  conditionVarName?: string;
  conditionValue?: number;
  consumeKey?: boolean;
  action: TriggerActionKind;
  messageText?: string;
  messageTone?: 'info' | 'success' | 'warning' | 'error';
  points?: number;
  livesDelta?: number;
  varName?: string;
  varOp?: TriggerVarOp;
  varValue?: number;
  targetObjId?: string | null;
  targetOp?: TriggerTargetOp;
  moveMode?: 'motion' | 'to_pos';
  movePos?: Vec3;
  moveDurationSec?: number;
  visibilityOp?: TriggerVisibilityOp;
  teleportPos?: Vec3;

  // object_enter / object_exit: objeto llevado o empujado dentro de la zona
  requiredObjectRef?: string | null;
  requiredObjectName?: string;
  consumeObject?: boolean;

  // give_item: entregar un objeto o llave premio al inventario
  rewardItemName?: string;
  rewardItemKind?: CollectibleKind;
  rewardItemPoints?: number;

  // complete_quest: marcar una misión manual como completada
  questId?: string;

  // play_cinematic: reproducir un rango de keyframes de cámara con subtítulos en mitad de la partida
  cinematicStartId?: string | null;
  cinematicEndId?: string | null;
  cinematicTitle?: string;
}

export type CollectibleKind = 'coin' | 'key' | 'gem' | 'custom';

export type CollectibleCurrency = 'points' | 'coins' | 'var';

export interface ObjectCollectibleConfig {
  kind: CollectibleKind;
  points: number;
  keyName?: string;
  varName?: string;
  varDelta?: number;
  respawnSec?: number;
  addToInventory?: boolean;
  price?: number;
  priceCurrency?: CollectibleCurrency;
  priceVarName?: string;
  buyOnInteract?: boolean;
}

export type NpcAvatarPreset =
  | 'casual'
  | 'explorer'
  | 'knight'
  | 'astronaut'
  | 'robot';

export type NpcBehaviorMode = 'idle' | 'patrol';

export type NpcLoopMode = 'pingpong' | 'loop';

export type NpcTriggerKind = 'vision_chase' | 'info_trade' | 'shop';

export type NpcPaymentKind = 'coins' | 'points' | 'var' | 'item';

export type NpcShopItemKind = 'key' | 'item' | 'heal' | 'points' | 'var';

export type NpcWorldActionKind =
  | 'none'
  | 'move_toggle'
  | 'show_hide'
  | 'teleport'
  | 'win'
  | 'restart_level';

export interface NpcShopItem {
  id: string;
  name: string;
  kind: NpcShopItemKind;
  price: number;
  currency: CollectibleCurrency;
  priceVarName?: string;
  stock: number; // 0 = ilimitado
  keyName?: string;
  pointsAmount?: number;
  healLives?: number;
  varName?: string;
  varDelta?: number;
  description?: string;
  rewardMessage?: string;
  worldActionKind?: 'none' | 'move_toggle' | 'show_hide';
  targetObjId?: string | null;
  visibilityOp?: 'show' | 'hide' | 'toggle';
}

export interface NpcTriggerRule {
  id: string;
  enabled: boolean;
  kind: NpcTriggerKind;

  // vision_chase: persigue si ve al jugador y al tocar quita vidas + vuelve al checkpoint
  visionRange?: number;
  visionAngleDeg?: number;
  requireLineOfSight?: boolean;
  chaseSpeed?: number;
  loseSightSec?: number;
  touchDamageLives?: number;
  respawnOnTouch?: boolean;
  alertMessage?: string;

  // info_trade: pide un objeto o dinero a cambio de información
  tradeLabel?: string;
  paymentKind?: NpcPaymentKind;
  priceAmount?: number;
  priceVarName?: string;
  requiredItemName?: string;
  consumeItem?: boolean;
  offerText?: string;
  infoText?: string;
  rememberUnlocked?: boolean;
  rewardScore?: number;
  rewardKeyName?: string;
  worldActionKind?: 'none' | 'move_toggle' | 'show_hide';
  targetObjId?: string | null;
  visibilityOp?: 'show' | 'hide' | 'toggle';

  // shop: vende artículos al jugador
  shopTitle?: string;
  shopGreeting?: string;
  shopItems?: NpcShopItem[];
}

export interface NpcDialogueChoice {
  id: string;
  label: string;
  nextNodeId?: string | null;
  requiredKeyName?: string;
  requiredItemName?: string;
  requiredScore?: number;
  consumeKey?: boolean;
  rewardScore?: number;
  rewardCoins?: number;
  healLives?: number;
  giveKeyName?: string;
  giveItemName?: string;
  varName?: string;
  varDelta?: number;
  messageText?: string;
  actionKind?: NpcWorldActionKind;
  targetObjId?: string | null;
  visibilityOp?: 'show' | 'hide' | 'toggle';
}

export interface NpcDialogueNode {
  id: string;
  text: string;
  nextNodeId?: string | null;
  choices?: NpcDialogueChoice[];
}

export interface ObjectNpcConfig {
  enabled: boolean;
  preset: NpcAvatarPreset;
  primaryColor: string;
  secondaryColor: string;
  role?: string;
  behaviorMode: NpcBehaviorMode;
  speed: number;
  pauseSec: number;
  loopMode: NpcLoopMode;
  waypoints: Vec3[];
  lookAtPlayer: boolean;
  interactRange: number;
  nodes: NpcDialogueNode[];
  triggers?: NpcTriggerRule[];
}

export interface PlayNpcDialogueChoiceView {
  id: string;
  label: string;
  locked?: boolean;
  lockReason?: string;
  badges?: string[];
}

export interface PlayNpcTradeView {
  triggerId: string;
  label: string;
  offerText: string;
  infoText: string;
  paymentKind: NpcPaymentKind;
  paymentLabel: string;
  haveLabel: string;
  canAfford: boolean;
  unlocked: boolean;
}

export interface PlayNpcShopItemView {
  triggerId: string;
  itemId: string;
  name: string;
  kind: NpcShopItemKind;
  description?: string;
  priceLabel: string;
  haveLabel: string;
  canAfford: boolean;
  remainingStock: number | null;
  soldOut: boolean;
}

export interface PlayNpcShopView {
  triggerId: string;
  title: string;
  greeting: string;
  items: PlayNpcShopItemView[];
}

export interface PlayNpcWalletView {
  coins: number;
  score: number;
  lives: number;
  maxLives: number;
  variables: { name: string; value: number }[];
  inventoryNames: string[];
}

export interface PlayNpcDialogueView {
  npcObjId: string;
  npcName: string;
  role?: string;
  nodeId: string;
  text: string;
  hasNext: boolean;
  choices: PlayNpcDialogueChoiceView[];
  trades?: PlayNpcTradeView[];
  shops?: PlayNpcShopView[];
  wallet?: PlayNpcWalletView;
  lastActionNote?: {
    text: string;
    tone: 'success' | 'warning' | 'info';
  } | null;
}

export type PlayHudCounterMode = 'auto' | 'always' | 'off';
export type PlayTimerMode = 'countup' | 'countdown' | 'off';
export type PlayTimerOutAction = 'gameover' | 'restart_level' | 'message';
export type PlayVariableIcon = 'star' | 'gem' | 'key' | 'zap' | 'flag';

export interface PlayVariableDef {
  id: string;
  name: string;
  initialValue: number;
  visible: boolean;
  icon?: PlayVariableIcon;
}

export type PlayQuestGoalKind =
  | 'score'
  | 'coins'
  | 'keys'
  | 'item'
  | 'var'
  | 'checkpoint'
  | 'manual';

export interface PlayQuestDef {
  id: string;
  title: string;
  goalKind: PlayQuestGoalKind;
  targetName?: string;
  targetValue: number;
  visible: boolean;
  rewardScore?: number;
  rewardCoins?: number;
  rewardKeyName?: string;
  winOnComplete?: boolean;
}

export interface PlayRuntimeQuestView {
  id: string;
  title: string;
  goalKind: PlayQuestGoalKind;
  current: number;
  target: number;
  completed: boolean;
  progressLabel?: string;
  rewardLabel?: string;
}

export interface PlayHudConfig {
  showScore: boolean;
  showTimer: boolean;
  timerMode: PlayTimerMode;
  timerStartSec: number;
  timerOutAction: PlayTimerOutAction;
  coinsMode: PlayHudCounterMode;
  keysMode: PlayHudCounterMode;
  showHeight: boolean;
  variables: PlayVariableDef[];
  showQuests?: boolean;
  requireQuestsForGoal?: boolean;
  quests?: PlayQuestDef[];
}

export type SoundAmbiencePreset =
  | 'auto'
  | 'brisa'
  | 'noche'
  | 'caverna'
  | 'estudio'
  | 'off';

export interface PlaySoundSettings {
  enabled: boolean;
  masterVolume: number;
  sfxVolume: number;
  ambienceVolume: number;
  ambiencePreset: SoundAmbiencePreset;
}

export interface PlayRuntimeVariableView {
  id: string;
  name: string;
  value: number;
  visible: boolean;
  icon?: PlayVariableIcon;
}

export interface SceneObject {
  id: string;
  uid?: number;
  tipo: ShapeType;
  nombre: string;
  inner: THREE.Object3D;
  h: THREE.Group;
  base: Vec3;
  p: Vec3;
  d: Vec3;
  lk: boolean;
  hidden?: boolean;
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
  surfaceEffect?: SurfaceEffect;
  pbr?: PbrMaterialConfig | null;
  showDims?: boolean;
  castShadow?: boolean;
  showSunRay?: boolean;
  dyn?: boolean;
  climbable?: boolean;
  hazard?: boolean;
  mass?: number;
  bounce?: number;
  isTriggerZone?: boolean;
  triggers?: ObjectTriggerRule[];
  motion?: ObjectMotionConfig | null;
  collectible?: ObjectCollectibleConfig | null;
  vehicle?: ObjectVehicleConfig | null;
  npc?: ObjectNpcConfig | null;
  resourceNode?: ResourceNodeConfig | null;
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
  id?: string;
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
  surfaceEffect?: SurfaceEffect;
  pbr?: PbrMaterialConfig | null;
  lk: boolean;
  hidden?: boolean;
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
  dyn?: boolean;
  climbable?: boolean;
  hazard?: boolean;
  mass?: number;
  bounce?: number;
  isTriggerZone?: boolean;
  triggers?: ObjectTriggerRule[];
  motion?: ObjectMotionConfig | null;
  collectible?: ObjectCollectibleConfig | null;
  vehicle?: ObjectVehicleConfig | null;
  npc?: ObjectNpcConfig | null;
  resourceNode?: ResourceNodeConfig | null;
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
  subtitle?: string;
  durationSec?: number;
}

export interface KeyframePlaybackState {
  playing: boolean;
  paused: boolean;
  loop: boolean;
  durationSec: number;
  progress: number;
  activeIndex: number;
  playIntroOnStart?: boolean;
  introTitle?: string;
}

export interface PlayIntroView {
  active: boolean;
  title: string;
  subtitle: string;
  label: string;
  slideIndex: number;
  slideCount: number;
  progress: number;
  paused: boolean;
  isMidGame?: boolean;
}

export interface PlaySpawnConfig {
  x: number;
  y: number;
  z: number;
  yaw?: number;
}

export interface PlayCheckpointConfig {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw?: number;
}

export interface PlayGoalConfig {
  x: number;
  y: number;
  z: number;
  yaw?: number;
}

export interface LevelSerialized {
  id: string;
  name: string;
  scene: SerializedScene;
}

export interface LevelSummaryView {
  id: string;
  name: string;
  objectCount: number;
  hasSpawn: boolean;
  hasGoal: boolean;
  checkpointCount: number;
}

export type PlayAvatarPreset =
  | 'explorer'
  | 'robot'
  | 'knight'
  | 'astronaut'
  | 'casual'
  | 'custom';

export interface PlayAvatarConfig {
  preset: PlayAvatarPreset;
  primaryColor: string;
  secondaryColor: string;
  customMeshId?: string | null;
  customName?: string | null;
  customYawDeg?: 0 | 90 | 180 | 270;
  customAnim?: 'walk' | 'bob';
}

export type SkyPresetId =
  | 'dia'
  | 'atardecer'
  | 'amanecer'
  | 'nublado'
  | 'noche'
  | 'estudio';

export type WeatherEffectKind = 'none' | 'rain' | 'snow';

export interface SceneEnvironmentConfig {
  skyEnabled: boolean;
  preset: SkyPresetId;
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;
  cloudCoverage: number;
  cloudDensity: number;
  exposure: number;
  sunIntensity: number;
  fogEnabled: boolean;
  fogDensity: number;
  fogColorAuto: boolean;
  fogColor: string;
  groundExtension: boolean;
  weatherEffect: WeatherEffectKind;
  weatherIntensity: number;
  weatherWind: number;
  volumetricFogEnabled: boolean;
  volumetricFogIntensity: number;
  volumetricFogHeight: number;
}

export interface SerializedScene {
  v?: number;
  mode?: WorkspaceMode;
  orientation?: SheetOrientation;
  activeSheetIndex?: number;
  sheets?: SheetSerialized[];
  activeLevelIndex?: number;
  levels?: LevelSerialized[];
  dim: WorkspaceDim;
  colDef: boolean;
  shadowDef?: boolean;
  sunElevationDeg?: number;
  sunAzimuthDeg?: number;
  showSunGuide?: boolean;
  environment?: SceneEnvironmentConfig;
  terrain?: TerrainConfig;
  floorGuides?: FloorGuidesConfig;
  playSpawn?: PlaySpawnConfig | null;
  playCheckpoints?: PlayCheckpointConfig[];
  playGoal?: PlayGoalConfig | null;
  playMaxLives?: number;
  playAvatar?: PlayAvatarConfig;
  playHud?: PlayHudConfig;
  logicGraphs?: LogicGraphDef[];
  imagenes?: Record<string, { src: string; name: string }>;
  mallas?: Record<string, MeshLibEntry>;
  mediciones?: MeasurementData[];
  notas?: StickyNoteSerialized[];
  keyframes?: CameraKeyframe[];
  introEnabled?: boolean;
  introTitle?: string;
  introDurationSec?: number;
  grupos?: SceneGroup[];
  objs: SerializedSceneObject[];
}

export interface PendingPlacement {
  kind:
    | 'prim'
    | 'malla'
    | 'collectible'
    | 'trigger_zone'
    | 'vehicle'
    | 'npc'
    | 'puzzle'
    | 'npc_role'
    | 'rts_node';
  tipo: string;
  id?: string;
  collectibleKind?: CollectibleKind;
  vehicleKind?: VehicleKind;
  npcPreset?: NpcAvatarPreset;
  puzzleKind?: 'plate_door' | 'key_door' | 'switch_bridge' | 'portal_pair' | 'box_altar' | 'hazard_trap';
  npcRole?: 'guide' | 'merchant' | 'guard' | 'quest_giver';
  rtsResourceType?: RtsResourceType;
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
  id: string;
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
  surfaceEffect: SurfaceEffect;
  pbr: PbrMaterialConfig | null;
  showDims: boolean;
  castShadow: boolean;
  showSunRay: boolean;
  solarTriangle?: SolarTriangleMetrics | null;
  lk: boolean;
  hidden?: boolean;
  groupHidden?: boolean;
  col: boolean;
  dyn: boolean;
  climbable: boolean;
  hazard: boolean;
  mass: number;
  bounce: number;
  isTriggerZone: boolean;
  triggers: ObjectTriggerRule[];
  motion: ObjectMotionConfig | null;
  collectible: ObjectCollectibleConfig | null;
  vehicle: ObjectVehicleConfig | null;
  npc?: ObjectNpcConfig | null;
  resourceNode?: ResourceNodeConfig | null;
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
  hidden?: boolean;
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
  dynamicState: 'all' | 'none' | 'mixed';
  climbableState: 'all' | 'none' | 'mixed';
  hazardState: 'all' | 'none' | 'mixed';
  shadowState: 'all' | 'none' | 'mixed';
  sunRayState: 'all' | 'none' | 'mixed';
  has2DOnly: boolean;
  hasFaces: boolean;
  isTriggerZone: boolean;
  triggers: ObjectTriggerRule[];
  motion: ObjectMotionConfig | null;
  collectible: ObjectCollectibleConfig | null;
  vehicle: ObjectVehicleConfig | null;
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
  dynamicState: 'all' | 'none' | 'mixed';
  climbableState: 'all' | 'none' | 'mixed';
  hazardState: 'all' | 'none' | 'mixed';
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
  canDeleteFaces: boolean;
  canMergeCoplanar: boolean;
  canCreateFace: boolean;
  canConnectEdge: boolean;
  openHoleCount: number;
  boundaryEdgeCount: number;
  drawEdgeMode: boolean;
  drawEdgeHasStart: boolean;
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
  activeLevelIndex: number;
  levels: LevelSummaryView[];
  dim: WorkspaceDim;
  colDef: boolean;
  shadowDef: boolean;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  showSunGuide: boolean;
  environment: SceneEnvironmentConfig;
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
  dynamicCount: number;
  climbableCount: number;
  hazardCount: number;
  shadowCount: number;
  sunRayCount: number;
  hiddenCount: number;
  totalObjects: number;
  performanceMode: boolean;
  sectionCutEnabled: boolean;
  sectionCutZ: number;
  terrain: TerrainConfig;
  terrainBrushMode: TerrainBrushMode;
  terrainBrushRadius: number;
  terrainBrushStrength: number;
  floorGuides: FloorGuidesConfig;
  selectedFloorGuideId: string | null;
  showTriggerLinks: boolean;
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
  playSpawn: PlaySpawnConfig | null;
  placingPlaySpawn: boolean;
  playCheckpoints: PlayCheckpointConfig[];
  placingPlayCheckpoint: boolean;
  playGoal: PlayGoalConfig | null;
  placingPlayGoal: boolean;
  playMaxLives: number;
  playAvatar: PlayAvatarConfig;
  playHud: PlayHudConfig;
  logicGraphs?: LogicGraphDef[];
  soundSettings: PlaySoundSettings;
  playMode: PlayModeView;
  motionPreviewUid: number | null;
  motionPreviewGroupId: number | null;
  npcPreviewUid?: number | null;
  placingNpcWaypointUid?: number | null;
  webglError: string | null;
}

export type PlayCameraPerspective = 'first' | 'third';

export type RtsResourceType = 'wood' | 'stone' | 'gold' | 'food';

export interface RtsResourcePool {
  wood: number;
  stone: number;
  gold: number;
  food: number;
}

export interface ResourceNodeConfig {
  enabled: boolean;
  resourceType: RtsResourceType;
  maxAmount: number;
  yieldPerHit: number;
  respawnSec: number;
}

export type RtsBuildingId = 'casa' | 'muro' | 'torre' | 'molino' | 'cuartel' | 'centro';

export type RtsUnitKind = 'aldeano' | 'soldado' | 'arquero';

export type RtsUnitOrder = 'idle' | 'gather' | 'build' | 'follow' | 'defend';

export interface RtsAimTargetView {
  objId: string;
  name: string;
  resourceType: RtsResourceType;
  amount: number;
  maxAmount: number;
  yieldPerHit: number;
  distance: number;
}

export interface RtsUnitTargetView {
  unitId: string;
  name: string;
  kind: RtsUnitKind;
  order: RtsUnitOrder;
  statusLabel: string;
  distance: number;
  isSceneNpc?: boolean;
}

export interface RtsBuildingTargetView {
  buildingIndex: number;
  buildingId: RtsBuildingId;
  label: string;
  trainable: RtsUnitKind[];
  queueCount: number;
  progress: number;
  distance: number;
}

export interface RtsTrainingQueueItemView {
  id: string;
  unitKind: RtsUnitKind;
  label: string;
  remainingSec: number;
  totalSec: number;
}

export interface RtsTrainingPanelView {
  open: boolean;
  buildingIndex: number;
  buildingId: RtsBuildingId;
  buildingLabel: string;
  trainable: RtsUnitKind[];
  queue: RtsTrainingQueueItemView[];
}

export interface RtsOrderMenuView {
  open: boolean;
  scope: 'single' | 'all';
  targetUnitId: string | null;
  targetName: string;
  currentOrder: RtsUnitOrder | null;
  unitCount: number;
}

export interface RtsBuildPreviewView {
  active: boolean;
  buildingId: RtsBuildingId;
  rotationDeg: number;
  valid: boolean;
  reason?: 'resources' | 'blocked' | 'bounds' | null;
}

export interface RtsPlayStateView {
  enabled: boolean;
  resources: RtsResourcePool;
  aimTarget: RtsAimTargetView | null;
  aimUnit?: RtsUnitTargetView | null;
  aimBuilding?: RtsBuildingTargetView | null;
  buildMode: RtsBuildPreviewView;
  placedCount: number;
  unitCount?: number;
  activeTraining?: {
    buildingLabel: string;
    unitLabel: string;
    progress: number;
    queueTotal: number;
  } | null;
  trainingPanel?: RtsTrainingPanelView | null;
  orderMenu?: RtsOrderMenuView | null;
}

export type PlayLiquidState = 'none' | 'water' | 'lava';

export interface PlayMessageBanner {
  text: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

export interface PlayInventoryItemView {
  id: string;
  name: string;
  kind: CollectibleKind;
  color: string;
  count: number;
  pointsEach: number;
  acquiredOrder: number;
}

export interface PlayModeView {
  active: boolean;
  paused: boolean;
  perspective: PlayCameraPerspective;
  gravityEnabled: boolean;
  collideAllSolids: boolean;
  grounded: boolean;
  climbing?: boolean;
  liquidState?: PlayLiquidState;
  submerged?: boolean;
  pointerLocked: boolean;
  lives: number;
  maxLives: number;
  score: number;
  hasScoreTriggers?: boolean;
  elapsedTimeSec: number;
  timerMode: PlayTimerMode;
  timerRemainingSec: number;
  coinsCollected: number;
  coinsTotal: number;
  keysCollected: number;
  keysTotal: number;
  collectedKeys: string[];
  inventory: PlayInventoryItemView[];
  selectedInventoryId: string | null;
  variables: PlayRuntimeVariableView[];
  quests?: PlayRuntimeQuestView[];
  hudConfig: PlayHudConfig;
  activeMessage?: PlayMessageBanner | null;
  interactPrompt?: string | null;
  activeDialogue?: PlayNpcDialogueView | null;
  vehicleState?: PlayVehicleView | null;
  rts?: RtsPlayStateView;
  intro?: PlayIntroView | null;
  gameOver: boolean;
  victory: boolean;
  currentLevelIndex: number;
  totalLevels: number;
  currentLevelName: string;
  hasGoalInLevel: boolean;
  activeCheckpointId: string | null;
  activeCheckpointName: string | null;
  checkpointsReached: number;
  checkpointsTotal: number;
}

export interface PlayTelemetryView {
  pos: Vec3;
  speed: number;
  grounded: boolean;
  climbing?: boolean;
  liquidState?: PlayLiquidState;
  submerged?: boolean;
  lives: number;
  maxLives: number;
  score: number;
  elapsedTimeSec: number;
  timerMode: PlayTimerMode;
  timerRemainingSec: number;
  coinsCollected: number;
  coinsTotal: number;
  keysCollected: number;
  keysTotal: number;
  collectedKeys: string[];
  inventory: PlayInventoryItemView[];
  selectedInventoryId: string | null;
  variables: PlayRuntimeVariableView[];
  quests?: PlayRuntimeQuestView[];
  activeMessage?: PlayMessageBanner | null;
  interactPrompt?: string | null;
  activeDialogue?: PlayNpcDialogueView | null;
  vehicleState?: PlayVehicleView | null;
  activeCheckpointName: string | null;
  damageFlash?: boolean;
  currentLevelIndex: number;
  totalLevels: number;
  currentLevelName: string;
  hasGoalInLevel: boolean;
  goalDistance?: number | null;
  goalBearingDeg?: number | null;
  rts?: RtsPlayStateView;
  intro?: PlayIntroView | null;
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
  levelCount?: number;
  objectCount: number;
  measureCount: number;
  hasAssets: boolean;
  dim: WorkspaceDim;
  updatedAt: number;
}

export type LogicNodeCategory = 'event' | 'condition' | 'action';

export type LogicNodeKind =
  | 'event_npc_talk'
  | 'event_enter_zone'
  | 'event_collect_item'
  | 'event_play_start'
  | 'event_key_press'
  | 'event_exit_zone'
  | 'event_timer'
  | 'event_quest_done'
  | 'event_lose_life'
  | 'cond_is_unlocked'
  | 'act_teleport'
  | 'act_move_obj'
  | 'act_damage'
  | 'act_heal'
  | 'act_give_item'
  | 'act_complete_quest'
  | 'act_unlock'
  | 'act_restart'
  | 'act_wait'
  | 'cond_has_key'
  | 'cond_has_item'
  | 'cond_score_gte'
  | 'cond_coins_gte'
  | 'cond_var_compare'
  | 'cond_quest_done'
  | 'cond_lives_gte'
  | 'cond_once'
  | 'act_open_door'
  | 'act_close_door'
  | 'act_show_obj'
  | 'act_hide_obj'
  | 'act_give_quest'
  | 'act_show_message'
  | 'act_reward'
  | 'act_set_var'
  | 'act_play_sound'
  | 'act_view_keyframe'
  | 'act_npc_hint'
  | 'act_npc_chase'
  | 'act_npc_trade'
  | 'act_npc_help'
  | 'act_finish_level';

export type LogicPortId = 'out' | 'yes' | 'no';

export interface LogicNodeConfig {
  targetObjId?: string;
  targetName?: string;
  value?: number;
  secondaryValue?: number;
  text?: string;
  op?: 'gte' | 'eq' | 'lte' | 'add' | 'set';
  tone?: 'info' | 'success' | 'warning' | 'error';
  goalKind?: PlayQuestGoalKind;
  soundKind?: 'coin' | 'key' | 'score' | 'message' | 'hurt' | 'victory';
  giveKeyName?: string;
  endKeyframeId?: string;
  npcBehavior?: 'chase' | 'follow' | 'idle';
  paymentKind?: NpcPaymentKind;
  hurtOnTouch?: boolean;
  repeat?: boolean;
  moveX?: number;
  moveY?: number;
  moveZ?: number;
  moveOp?: TriggerTargetOp;
  itemKind?: CollectibleKind;
  goalTargetName?: string;
}

export interface LogicNodeDef {
  id: string;
  kind: LogicNodeKind;
  x: number;
  y: number;
  label?: string;
  config: LogicNodeConfig;
}

export interface LogicEdgeDef {
  id: string;
  fromNodeId: string;
  fromPort: LogicPortId;
  toNodeId: string;
}

export interface LogicGraphDef {
  id: string;
  name: string;
  enabled: boolean;
  nodes: LogicNodeDef[];
  edges: LogicEdgeDef[];
}

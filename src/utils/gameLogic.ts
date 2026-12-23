import * as THREE from 'three';
import type {
  CollectibleCurrency,
  CollectibleKind,
  NpcAvatarPreset,
  NpcBehaviorMode,
  NpcDialogueChoice,
  NpcDialogueNode,
  NpcLoopMode,
  NpcPaymentKind,
  NpcShopItem,
  NpcShopItemKind,
  NpcTriggerKind,
  NpcTriggerRule,
  ObjectCollectibleConfig,
  ObjectMotionAxis,
  ObjectMotionConfig,
  ObjectMotionKeyframe,
  ObjectMotionLoop,
  ObjectMotionMode,
  ObjectMotionPivot,
  ObjectMotionStartMode,
  ObjectNpcConfig,
  ObjectTriggerRule,
  ObjectVehicleConfig,
  PlayHudConfig,
  PlayHudCounterMode,
  PlayQuestDef,
  PlayQuestGoalKind,
  PlayTimerMode,
  PlayTimerOutAction,
  PlayVariableDef,
  PlayVariableIcon,
  SceneGroup,
  SceneObject,
  TriggerActionKind,
  TriggerConditionKind,
  TriggerEventKind,
  TriggerTargetOp,
  TriggerVarOp,
  TriggerVisibilityOp,
  Vec3,
  VehicleKind,
} from '../types/scene';

export interface ObjectMotionPresetOption {
  id: string;
  label: string;
  desc: string;
  apply: (obj: Pick<SceneObject, 'p' | 'gi' | 'inc' | 'roll'>) => ObjectMotionConfig;
}

export const OBJECT_MOTION_PRESETS: readonly ObjectMotionPresetOption[] = [
  {
    id: 'none',
    label: 'Quieto',
    desc: 'Sin movimiento automático',
    apply: () => ({
      mode: 'none',
      startMode: 'auto',
      loop: 'pingpong',
      durationSec: 2.5,
    }),
  },
  {
    id: 'platform',
    label: 'Plataforma vaivén',
    desc: 'Va y viene llevando al jugador',
    apply: () => ({
      mode: 'pingpong',
      startMode: 'auto',
      loop: 'pingpong',
      durationSec: 2.4,
      pauseSec: 0.35,
      delta: { x: 2.5, y: 0, z: 0 },
    }),
  },
  {
    id: 'door_swing',
    label: 'Puerta giratoria (bisagra)',
    desc: 'Gira 90° desde su borde al activarse',
    apply: () => ({
      mode: 'rotate',
      startMode: 'trigger',
      loop: 'once',
      durationSec: 0.9,
      rotAxis: 'z',
      rotAngleDeg: 90,
      pivot: 'minX',
    }),
  },
  {
    id: 'door_lift',
    label: 'Puerta elevadiza',
    desc: 'Sube verticalmente al activarse',
    apply: () => ({
      mode: 'pingpong',
      startMode: 'trigger',
      loop: 'once',
      durationSec: 1.0,
      pauseSec: 0,
      delta: { x: 0, y: 0, z: 2.2 },
    }),
  },
  {
    id: 'pendulum',
    label: 'Péndulo',
    desc: 'Oscila colgado desde un punto superior',
    apply: () => ({
      mode: 'pendulum',
      startMode: 'auto',
      loop: 'loop',
      durationSec: 2.2,
      rotAxis: 'y',
      rotAngleDeg: 42,
      pivot: 'top',
      pendulumLength: 1.1,
    }),
  },
  {
    id: 'spin',
    label: 'Giro continuo',
    desc: 'Rota sin parar (molino / plataforma)',
    apply: () => ({
      mode: 'rotate',
      startMode: 'auto',
      loop: 'loop',
      durationSec: 4,
      rotAxis: 'z',
      rotAngleDeg: 90,
      pivot: 'center',
    }),
  },
  {
    id: 'keyframes',
    label: 'Por keyframes',
    desc: 'Graba poses A → B → C igual que la cámara',
    apply: (obj) => ({
      mode: 'keyframes',
      startMode: 'auto',
      loop: 'pingpong',
      durationSec: 1.8,
      keyframes: [
        {
          id: 'A',
          label: 'Pose A',
          p: { ...obj.p },
          gi: obj.gi || 0,
          inc: obj.inc || 0,
          roll: obj.roll || 0,
        },
        {
          id: 'B',
          label: 'Pose B',
          p: { x: +(obj.p.x + 1.5).toFixed(3), y: obj.p.y, z: obj.p.z },
          gi: obj.gi || 0,
          inc: obj.inc || 0,
          roll: obj.roll || 0,
        },
      ],
    }),
  },
];

export const TRIGGER_EVENT_OPTIONS: readonly {
  value: TriggerEventKind;
  label: string;
}[] = [
  { value: 'enter', label: 'El jugador entra o toca' },
  { value: 'object_enter', label: 'Un objeto entra o se coloca adentro' },
  { value: 'object_exit', label: 'Un objeto sale de la zona' },
  { value: 'interact', label: 'Presiona [E] cerca' },
  { value: 'purchase', label: 'El jugador compra este objeto' },
  { value: 'exit', label: 'El jugador sale' },
  { value: 'stay', label: 'Mientras esté adentro' },
];

export const TRIGGER_ACTION_OPTIONS: readonly {
  value: TriggerActionKind;
  label: string;
}[] = [
  { value: 'message', label: 'Mostrar mensaje' },
  { value: 'add_score', label: 'Sumar / restar puntos' },
  { value: 'give_item', label: 'Dar objeto o llave (premio)' },
  { value: 'var_op', label: 'Cambiar variable en pantalla' },
  { value: 'move_toggle', label: 'Abrir / mover objeto' },
  { value: 'teleport', label: 'Teletransportar jugador' },
  { value: 'show_hide', label: 'Mostrar / ocultar objeto' },
  { value: 'unlock_use', label: 'Habilitar para manejar / utilizar' },
  { value: 'damage', label: 'Quitar corazones' },
  { value: 'heal', label: 'Curar corazones' },
  { value: 'win', label: 'Ganar el nivel' },
  { value: 'restart_level', label: 'Reiniciar nivel' },
  { value: 'complete_quest', label: 'Completar misión' },
  { value: 'play_cinematic', label: 'Reproducir cinemática (keyframes)' },
];

export const TRIGGER_CONDITION_OPTIONS: readonly {
  value: TriggerConditionKind;
  label: string;
}[] = [
  { value: 'none', label: 'Sin requisito (siempre)' },
  { value: 'is_unlocked', label: 'Solo si fue comprado / habilitado' },
  { value: 'has_key', label: 'Solo si tiene llave' },
  { value: 'min_score', label: 'Solo si tiene puntaje mínimo' },
  { value: 'var_gte', label: 'Solo si variable alcanza valor' },
];

export const COLLECTIBLE_KIND_OPTIONS: readonly {
  value: CollectibleKind;
  label: string;
  defaultPoints: number;
}[] = [
  { value: 'coin', label: '🪙 Moneda', defaultPoints: 10 },
  { value: 'key', label: '🔑 Llave', defaultPoints: 0 },
  { value: 'gem', label: '💎 Gema / Estrella', defaultPoints: 25 },
  { value: 'custom', label: '✨ Objeto especial', defaultPoints: 10 },
];

export const COLLECTIBLE_CURRENCY_OPTIONS: readonly {
  value: CollectibleCurrency;
  label: string;
}[] = [
  { value: 'points', label: 'Puntos (pts)' },
  { value: 'coins', label: 'Monedas recogidas' },
  { value: 'var', label: 'Variable personalizada' },
];

export function formatCollectiblePrice(
  price: number,
  currency: CollectibleCurrency = 'points',
  varName = ''
): string {
  const amt = Math.max(0, Math.round(price));
  if (currency === 'coins') {
    return `${amt} ${amt === 1 ? 'moneda' : 'monedas'}`;
  }
  if (currency === 'var') {
    const label = varName.trim() || 'Variable';
    return `${amt} ${label}`;
  }
  return `${amt} pts`;
}

export const TRIGGER_TARGET_OP_OPTIONS: readonly {
  value: TriggerTargetOp;
  label: string;
}[] = [
  { value: 'toggle', label: 'Alternar (ir / volver)' },
  { value: 'activate', label: 'Abrir / ir a nueva posición' },
  { value: 'reverse', label: 'Cerrar / volver al inicio' },
  { value: 'reset', label: 'Reiniciar al origen' },
];

export const TRIGGER_VISIBILITY_OP_OPTIONS: readonly {
  value: TriggerVisibilityOp;
  label: string;
}[] = [
  { value: 'hide', label: 'Ocultar objeto' },
  { value: 'show', label: 'Mostrar objeto' },
  { value: 'toggle', label: 'Alternar visibilidad' },
];

export const PLAY_QUEST_GOAL_OPTIONS: {
  value: PlayQuestGoalKind;
  label: string;
}[] = [
  { value: 'coins', label: 'Juntar monedas' },
  { value: 'keys', label: 'Conseguir llave' },
  { value: 'item', label: 'Tener objeto' },
  { value: 'score', label: 'Llegar a puntos' },
  { value: 'var', label: 'Subir variable' },
  { value: 'checkpoint', label: 'Pasar controles' },
  { value: 'manual', label: 'Solo guía (texto)' },
];

export const DEFAULT_PLAY_HUD_CONFIG: PlayHudConfig = {
  showScore: true,
  showTimer: true,
  timerMode: 'countup',
  timerStartSec: 60,
  timerOutAction: 'gameover',
  coinsMode: 'auto',
  keysMode: 'auto',
  showHeight: true,
  variables: [],
  showQuests: true,
  requireQuestsForGoal: false,
  quests: [],
};

export function formatQuestRewardLabel(q: PlayQuestDef): string {
  const parts: string[] = [];
  if (q.rewardScore && q.rewardScore > 0) parts.push(`+${q.rewardScore} pts`);
  if (q.rewardCoins && q.rewardCoins > 0) {
    parts.push(`+${q.rewardCoins} ${q.rewardCoins === 1 ? 'moneda' : 'monedas'}`);
  }
  if (q.rewardKeyName?.trim()) parts.push(`🔑 ${q.rewardKeyName.trim()}`);
  if (q.winOnComplete) parts.push('🏆 Meta');
  return parts.join(' · ');
}

export function formatPlayClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function clampNum(v: unknown, fallback: number, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, v));
}

function normVec3(v: unknown, fallback: Vec3): Vec3 {
  if (!v || typeof v !== 'object') return { ...fallback };
  const q = v as Record<string, unknown>;
  return {
    x: clampNum(q.x, fallback.x, -200, 200),
    y: clampNum(q.y, fallback.y, -200, 200),
    z: clampNum(q.z, fallback.z, -200, 200),
  };
}

export function normalizeObjectMotionConfig(
  raw: unknown
): ObjectMotionConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const mode: ObjectMotionMode =
    r.mode === 'pingpong' ||
    r.mode === 'rotate' ||
    r.mode === 'pendulum' ||
    r.mode === 'keyframes'
      ? r.mode
      : 'none';
  if (mode === 'none') return null;

  const startMode: ObjectMotionStartMode =
    r.startMode === 'trigger' ? 'trigger' : 'auto';
  const loop: ObjectMotionLoop =
    r.loop === 'loop' || r.loop === 'once' ? r.loop : 'pingpong';
  const rotAxis: ObjectMotionAxis =
    r.rotAxis === 'x' || r.rotAxis === 'y' ? r.rotAxis : 'z';
  const pivot: ObjectMotionPivot =
    r.pivot === 'minX' ||
    r.pivot === 'maxX' ||
    r.pivot === 'minY' ||
    r.pivot === 'maxY' ||
    r.pivot === 'top'
      ? r.pivot
      : 'center';

  const keyframes: ObjectMotionKeyframe[] | undefined = Array.isArray(r.keyframes)
    ? r.keyframes
        .slice(0, 12)
        .filter((kf): kf is Record<string, unknown> => !!kf && typeof kf === 'object')
        .map((kf, idx) => ({
          id:
            typeof kf.id === 'string' && kf.id.trim()
              ? kf.id.trim().slice(0, 8)
              : String.fromCharCode(65 + idx),
          label:
            typeof kf.label === 'string' && kf.label.trim()
              ? kf.label.trim().slice(0, 32)
              : `Pose ${String.fromCharCode(65 + idx)}`,
          p: normVec3(kf.p, { x: 0, y: 0, z: 0 }),
          gi: clampNum(kf.gi, 0, -720, 720),
          inc: clampNum(kf.inc, 0, -720, 720),
          roll: clampNum(kf.roll, 0, -720, 720),
        }))
    : undefined;

  return {
    mode,
    startMode,
    loop,
    durationSec: clampNum(r.durationSec, 2.0, 0.2, 60),
    pauseSec: clampNum(r.pauseSec, 0.25, 0, 10),
    delta: r.delta ? normVec3(r.delta, { x: 0, y: 0, z: 0 }) : { x: 2, y: 0, z: 0 },
    rotAxis,
    rotAngleDeg: clampNum(r.rotAngleDeg, 90, -1080, 1080),
    pivot,
    pendulumLength: clampNum(r.pendulumLength, 1.0, 0, 12),
    ...(keyframes && keyframes.length ? { keyframes } : {}),
  };
}

export function cloneObjectMotionConfig(
  motion?: ObjectMotionConfig | null
): ObjectMotionConfig | null {
  if (!motion || motion.mode === 'none') return null;
  return {
    ...motion,
    ...(motion.delta ? { delta: { ...motion.delta } } : {}),
    ...(motion.keyframes
      ? {
          keyframes: motion.keyframes.map((k) => ({
            ...k,
            p: { ...k.p },
          })),
        }
      : {}),
  };
}

export function makeTriggerRuleId(): string {
  return `trg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function makeDefaultTriggerRule(
  action: TriggerActionKind = 'message',
  targetObjId: string | null = null
): ObjectTriggerRule {
  return {
    id: makeTriggerRuleId(),
    enabled: true,
    event: 'enter',
    once: action === 'add_score',
    cooldownSec: 0.6,
    conditionKind: 'none',
    conditionKeyName: '',
    conditionVarName: '',
    conditionValue: 1,
    consumeKey: false,
    action,
    messageText: '¡Activaste un disparador!',
    messageTone: 'info',
    points: 10,
    livesDelta: 1,
    varName: '',
    varOp: 'add',
    varValue: 1,
    targetObjId,
    targetOp: 'toggle',
    moveDurationSec: 0.9,
    visibilityOp: 'hide',
    teleportPos: { x: 2, y: 2, z: 0 },
    requiredObjectRef: null,
    requiredObjectName: '',
    consumeObject: false,
    rewardItemName: 'Premio especial',
    rewardItemKind: 'key',
    rewardItemPoints: 25,
  };
}

export function normalizeObjectTriggers(raw: unknown): ObjectTriggerRule[] {
  if (!Array.isArray(raw)) return [];
  const validEvents = new Set<TriggerEventKind>([
    'enter',
    'exit',
    'stay',
    'interact',
    'purchase',
    'object_enter',
    'object_exit',
  ]);
  const validActions = new Set<TriggerActionKind>([
    'message',
    'add_score',
    'var_op',
    'move_toggle',
    'teleport',
    'show_hide',
    'unlock_use',
    'give_item',
    'damage',
    'heal',
    'win',
    'restart_level',
    'complete_quest',
    'play_cinematic',
  ]);
  const validConds = new Set<TriggerConditionKind>([
    'none',
    'has_key',
    'min_score',
    'var_gte',
    'is_unlocked',
  ]);
  return raw
    .slice(0, 20)
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item, idx) => {
      const event: TriggerEventKind = validEvents.has(item.event as TriggerEventKind)
        ? (item.event as TriggerEventKind)
        : 'enter';
      const action: TriggerActionKind = validActions.has(item.action as TriggerActionKind)
        ? (item.action as TriggerActionKind)
        : 'message';
      const conditionKind: TriggerConditionKind = validConds.has(
        item.conditionKind as TriggerConditionKind
      )
        ? (item.conditionKind as TriggerConditionKind)
        : 'none';
      const varOp: TriggerVarOp = item.varOp === 'set' ? 'set' : 'add';
      const targetOp: TriggerTargetOp =
        item.targetOp === 'activate' ||
        item.targetOp === 'reverse' ||
        item.targetOp === 'reset'
          ? item.targetOp
          : 'toggle';
      const visibilityOp: TriggerVisibilityOp =
        item.visibilityOp === 'show' || item.visibilityOp === 'toggle'
          ? item.visibilityOp
          : 'hide';
      const messageTone =
        item.messageTone === 'success' ||
        item.messageTone === 'warning' ||
        item.messageTone === 'error'
          ? item.messageTone
          : 'info';
      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id.trim().slice(0, 64)
            : `trg_${idx + 1}`,
        enabled: item.enabled !== false,
        event,
        once: !!item.once,
        cooldownSec: clampNum(item.cooldownSec, 0.6, 0, 30),
        conditionKind,
        conditionKeyName:
          typeof item.conditionKeyName === 'string'
            ? item.conditionKeyName.slice(0, 48)
            : '',
        conditionVarName:
          typeof item.conditionVarName === 'string'
            ? item.conditionVarName.slice(0, 48)
            : '',
        conditionValue: Math.round(clampNum(item.conditionValue, 1, -100000, 100000)),
        consumeKey: !!item.consumeKey,
        action,
        messageText:
          typeof item.messageText === 'string'
            ? item.messageText.slice(0, 180)
            : '¡Activaste un disparador!',
        messageTone,
        points: Math.round(clampNum(item.points, 10, -1000, 1000)),
        livesDelta: Math.round(clampNum(item.livesDelta, 1, 1, 5)),
        varName:
          typeof item.varName === 'string' ? item.varName.slice(0, 48) : '',
        varOp,
        varValue: clampNum(item.varValue, 1, -100000, 100000),
        targetObjId:
          typeof item.targetObjId === 'string' && item.targetObjId.trim()
            ? item.targetObjId.trim().slice(0, 80)
            : null,
        targetOp,
        ...(item.moveMode === 'to_pos' || item.moveMode === 'motion'
          ? { moveMode: item.moveMode }
          : {}),
        ...(item.movePos
          ? { movePos: normVec3(item.movePos, { x: 0, y: 0, z: 2 }) }
          : {}),
        ...(typeof item.moveDurationSec === 'number'
          ? { moveDurationSec: clampNum(item.moveDurationSec, 0.9, 0.15, 30) }
          : {}),
        visibilityOp,
        teleportPos: item.teleportPos
          ? normVec3(item.teleportPos, { x: 2, y: 2, z: 0 })
          : { x: 2, y: 2, z: 0 },
        requiredObjectRef:
          typeof item.requiredObjectRef === 'string' && item.requiredObjectRef.trim()
            ? item.requiredObjectRef.trim().slice(0, 80)
            : null,
        requiredObjectName:
          typeof item.requiredObjectName === 'string'
            ? item.requiredObjectName.slice(0, 64)
            : '',
        consumeObject: !!item.consumeObject,
        rewardItemName:
          typeof item.rewardItemName === 'string'
            ? item.rewardItemName.slice(0, 64)
            : 'Premio especial',
        rewardItemKind:
          item.rewardItemKind === 'coin' ||
          item.rewardItemKind === 'gem' ||
          item.rewardItemKind === 'custom'
            ? item.rewardItemKind
            : 'key',
        rewardItemPoints: Math.round(
          clampNum(item.rewardItemPoints, 0, -1000, 1000)
        ),
        ...(typeof item.questId === 'string' && item.questId.trim()
          ? { questId: item.questId.trim().slice(0, 64) }
          : {}),
        ...(typeof item.cinematicStartId === 'string' && item.cinematicStartId.trim()
          ? { cinematicStartId: item.cinematicStartId.trim().slice(0, 8) }
          : {}),
        ...(typeof item.cinematicEndId === 'string' && item.cinematicEndId.trim()
          ? { cinematicEndId: item.cinematicEndId.trim().slice(0, 8) }
          : {}),
        ...(typeof item.cinematicTitle === 'string'
          ? { cinematicTitle: item.cinematicTitle.slice(0, 60) }
          : {}),
      };
    });
}

export interface CloneTriggersOptions {
  freshIds?: boolean;
  remapTargetFromId?: string;
  remapTargetToId?: string;
}

export function cloneObjectTriggers(
  triggers?: ObjectTriggerRule[] | null,
  options?: boolean | CloneTriggersOptions
): ObjectTriggerRule[] {
  if (!triggers?.length) return [];
  const opts: CloneTriggersOptions =
    typeof options === 'boolean' ? { freshIds: options } : options || {};
  return triggers.map((t) => {
    const remapTarget =
      opts.remapTargetFromId &&
      opts.remapTargetToId &&
      t.targetObjId === opts.remapTargetFromId
        ? opts.remapTargetToId
        : t.targetObjId;
    return {
      ...t,
      id: opts.freshIds ? makeTriggerRuleId() : t.id,
      ...(opts.remapTargetFromId && opts.remapTargetToId
        ? { targetObjId: remapTarget }
        : {}),
      ...(t.movePos ? { movePos: { ...t.movePos } } : {}),
      ...(t.teleportPos ? { teleportPos: { ...t.teleportPos } } : {}),
    };
  });
}

// Reactive in-memory clipboard for copying triggers between objects/groups
let triggerClipboardRules: ObjectTriggerRule[] = [];
const triggerClipboardListeners = new Set<() => void>();

export function setTriggerClipboard(rules: ObjectTriggerRule[]): void {
  triggerClipboardRules = cloneObjectTriggers(rules, false);
  triggerClipboardListeners.forEach((cb) => cb());
}

export function getTriggerClipboard(): ObjectTriggerRule[] {
  return triggerClipboardRules;
}

export function getTriggerClipboardCount(): number {
  return triggerClipboardRules.length;
}

export function subscribeTriggerClipboard(listener: () => void): () => void {
  triggerClipboardListeners.add(listener);
  return () => {
    triggerClipboardListeners.delete(listener);
  };
}

export function normalizeCollectibleConfig(
  raw: unknown
): ObjectCollectibleConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const kind: CollectibleKind =
    r.kind === 'key' || r.kind === 'gem' || r.kind === 'custom'
      ? r.kind
      : 'coin';
  return {
    kind,
    points: Math.round(
      clampNum(r.points, kind === 'key' ? 0 : kind === 'gem' ? 25 : 10, -1000, 10000)
    ),
    keyName:
      typeof r.keyName === 'string' && r.keyName.trim()
        ? r.keyName.trim().slice(0, 48)
        : kind === 'key'
        ? 'Llave'
        : '',
    varName:
      typeof r.varName === 'string' ? r.varName.trim().slice(0, 48) : '',
    varDelta: clampNum(r.varDelta, 1, -10000, 10000),
    respawnSec: clampNum(r.respawnSec, 0, 0, 300),
    addToInventory:
      typeof r.addToInventory === 'boolean' ? r.addToInventory : kind !== 'coin',
    price: Math.round(clampNum(r.price, 0, 0, 100000)),
    priceCurrency:
      r.priceCurrency === 'coins' || r.priceCurrency === 'var'
        ? r.priceCurrency
        : 'points',
    priceVarName:
      typeof r.priceVarName === 'string'
        ? r.priceVarName.trim().slice(0, 48)
        : '',
    buyOnInteract:
      typeof r.buyOnInteract === 'boolean' ? r.buyOnInteract : true,
  };
}

export function cloneCollectibleConfig(
  c?: ObjectCollectibleConfig | null
): ObjectCollectibleConfig | null {
  if (!c) return null;
  return { ...c };
}

export const VEHICLE_KIND_OPTIONS: readonly {
  value: VehicleKind;
  label: string;
  defaultMaxSpeed: number;
  defaultTurnSpeedDeg: number;
}[] = [
  { value: 'bici', label: 'Bicicleta', defaultMaxSpeed: 8.5, defaultTurnSpeedDeg: 145 },
  { value: 'moto', label: 'Moto', defaultMaxSpeed: 13.5, defaultTurnSpeedDeg: 135 },
  { value: 'auto', label: 'Auto', defaultMaxSpeed: 15.0, defaultTurnSpeedDeg: 112 },
  { value: 'camion', label: 'Camión', defaultMaxSpeed: 11.5, defaultTurnSpeedDeg: 85 },
  { value: 'tractor', label: 'Tractor', defaultMaxSpeed: 9.5, defaultTurnSpeedDeg: 96 },
];

export function getVehicleKindDefaults(kind: VehicleKind): ObjectVehicleConfig {
  const opt =
    VEHICLE_KIND_OPTIONS.find((o) => o.value === kind) ?? VEHICLE_KIND_OPTIONS[2];
  return {
    enabled: true,
    kind: opt.value,
    maxSpeed: opt.defaultMaxSpeed,
    turnSpeedDeg: opt.defaultTurnSpeedDeg,
    forwardYawDeg: 0,
  };
}

export function normalizeVehicleConfig(raw: unknown): ObjectVehicleConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const kind: VehicleKind =
    r.kind === 'bici' ||
    r.kind === 'moto' ||
    r.kind === 'auto' ||
    r.kind === 'camion' ||
    r.kind === 'tractor'
      ? r.kind
      : 'auto';
  const def = getVehicleKindDefaults(kind);
  const enabled = typeof r.enabled === 'boolean' ? r.enabled : true;
  const maxSpeed = clampNum(r.maxSpeed, def.maxSpeed, 2, 40);
  const turnSpeedDeg = clampNum(r.turnSpeedDeg, def.turnSpeedDeg, 25, 260);
  const rawYaw = typeof r.forwardYawDeg === 'number' ? r.forwardYawDeg : 0;
  const forwardYawDeg = ((Math.round(rawYaw / 90) * 90) % 360 + 360) % 360;
  let seatOffset: Vec3 | undefined;
  if (r.seatOffset && typeof r.seatOffset === 'object') {
    const s = r.seatOffset as Record<string, unknown>;
    seatOffset = {
      x: clampNum(s.x, 0, -5, 5),
      y: clampNum(s.y, 0, -5, 5),
      z: clampNum(s.z, 0, -2, 5),
    };
  }
  const requireUnlock = r.requireUnlock === true;
  const requireInventoryItem =
    typeof r.requireInventoryItem === 'boolean' ? r.requireInventoryItem : false;
  const requiredInventoryItemName =
    typeof r.requiredInventoryItemName === 'string'
      ? r.requiredInventoryItemName.trim().slice(0, 48)
      : '';
  return {
    enabled,
    kind,
    maxSpeed,
    turnSpeedDeg,
    forwardYawDeg,
    ...(seatOffset ? { seatOffset } : {}),
    ...(requireUnlock ? { requireUnlock: true } : {}),
    ...(requireInventoryItem
      ? {
          requireInventoryItem: true,
          requiredInventoryItemName,
        }
      : {}),
  };
}

export function cloneVehicleConfig(
  v?: ObjectVehicleConfig | null
): ObjectVehicleConfig | null {
  if (!v) return null;
  return {
    ...v,
    ...(v.seatOffset ? { seatOffset: { ...v.seatOffset } } : {}),
  };
}

export const NPC_PRESET_OPTIONS: readonly {
  value: NpcAvatarPreset;
  label: string;
  defaultPrimary: string;
  defaultSecondary: string;
}[] = [
  {
    value: 'casual',
    label: 'Vecino / Civil',
    defaultPrimary: '#16a34a',
    defaultSecondary: '#fef08a',
  },
  {
    value: 'explorer',
    label: 'Explorador/a',
    defaultPrimary: '#0284c7',
    defaultSecondary: '#f59e0b',
  },
  {
    value: 'knight',
    label: 'Guardia / Caballero',
    defaultPrimary: '#64748b',
    defaultSecondary: '#eab308',
  },
  {
    value: 'astronaut',
    label: 'Astronauta',
    defaultPrimary: '#e2e8f0',
    defaultSecondary: '#38bdf8',
  },
  {
    value: 'robot',
    label: 'Robot guía',
    defaultPrimary: '#475569',
    defaultSecondary: '#22d3ee',
  },
];

function safeNpcHexColor(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.trim())) {
    return raw.trim().toLowerCase();
  }
  return fallback;
}

export function makeNpcNodeId(): string {
  return `dlg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function makeNpcChoiceId(): string {
  return `chc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function makeNpcTriggerId(): string {
  return `ntrg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function makeNpcShopItemId(): string {
  return `nitem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export const NPC_TRIGGER_KIND_OPTIONS: readonly {
  value: NpcTriggerKind;
  label: string;
  desc: string;
}[] = [
  {
    value: 'vision_chase',
    label: 'Campo de visión → Perseguir',
    desc: 'Persigue al jugador si lo ve; al tocarlo quita vida y lo devuelve al punto de control',
  },
  {
    value: 'info_trade',
    label: 'Objeto o dinero → Información',
    desc: 'Pide un objeto del inventario, monedas o puntos a cambio de revelar información',
  },
  {
    value: 'shop',
    label: 'Tienda → Vender artículos',
    desc: 'Ofrece llaves, objetos, curación o puntos a cambio de monedas o puntaje',
  },
];

export const NPC_PAYMENT_KIND_OPTIONS: readonly {
  value: NpcPaymentKind;
  label: string;
}[] = [
  { value: 'coins', label: '🪙 Monedas recogidas' },
  { value: 'item', label: '🎒 Objeto / Llave del inventario' },
  { value: 'points', label: '⭐ Puntos (pts)' },
  { value: 'var', label: '📊 Variable personalizada' },
];

export const NPC_SHOP_ITEM_KIND_OPTIONS: readonly {
  value: NpcShopItemKind;
  label: string;
}[] = [
  { value: 'key', label: '🔑 Llave (abre puertas)' },
  { value: 'item', label: '✨ Objeto de inventario' },
  { value: 'heal', label: '❤️ Curación (+vidas)' },
  { value: 'points', label: '⭐ Paquete de puntos' },
  { value: 'var', label: '📊 Sumar a variable' },
];

export function makeDefaultNpcShopItem(
  kind: NpcShopItemKind = 'key'
): NpcShopItem {
  if (kind === 'heal') {
    return {
      id: makeNpcShopItemId(),
      name: 'Poción de vida',
      kind: 'heal',
      price: 3,
      currency: 'coins',
      stock: 0,
      healLives: 1,
      description: 'Recupera 1 corazón.',
    };
  }
  if (kind === 'item') {
    return {
      id: makeNpcShopItemId(),
      name: 'Mapa antiguo',
      kind: 'item',
      price: 5,
      currency: 'coins',
      stock: 1,
      pointsAmount: 25,
      description: 'Artículo especial que va a tu mochila.',
    };
  }
  if (kind === 'points') {
    return {
      id: makeNpcShopItemId(),
      name: 'Cofre de puntos',
      kind: 'points',
      price: 5,
      currency: 'coins',
      stock: 0,
      pointsAmount: 50,
      description: 'Suma puntos al instante.',
    };
  }
  if (kind === 'var') {
    return {
      id: makeNpcShopItemId(),
      name: 'Impulso de energía',
      kind: 'var',
      price: 5,
      currency: 'coins',
      stock: 0,
      varName: '',
      varDelta: 1,
      description: 'Suma valor a una variable.',
    };
  }
  return {
    id: makeNpcShopItemId(),
    name: 'Llave maestra',
    kind: 'key',
    price: 5,
    currency: 'coins',
    stock: 1,
    keyName: 'Llave maestra',
    description: 'Sirve para abrir puertas cerradas.',
  };
}

export function makeDefaultNpcTrigger(
  kind: NpcTriggerKind = 'vision_chase'
): NpcTriggerRule {
  if (kind === 'info_trade') {
    return {
      id: makeNpcTriggerId(),
      enabled: true,
      kind: 'info_trade',
      tradeLabel: 'Pedir información secreta',
      paymentKind: 'coins',
      priceAmount: 3,
      priceVarName: '',
      requiredItemName: 'Llave',
      consumeItem: true,
      offerText: 'Si querés la pista secreta, necesito un pequeño favor o algo a cambio.',
      infoText: '¡Trato hecho! La salida secreta está detrás del muro norte.',
      rememberUnlocked: true,
    };
  }
  if (kind === 'shop') {
    return {
      id: makeNpcTriggerId(),
      enabled: true,
      kind: 'shop',
      shopTitle: 'Tienda del personaje',
      shopGreeting: '¡Tengo artículos útiles para tu aventura! Elegí lo que necesites:',
      shopItems: [
        makeDefaultNpcShopItem('key'),
        makeDefaultNpcShopItem('heal'),
      ],
    };
  }
  return {
    id: makeNpcTriggerId(),
    enabled: true,
    kind: 'vision_chase',
    visionRange: 6,
    visionAngleDeg: 100,
    requireLineOfSight: true,
    chaseSpeed: 2.6,
    loseSightSec: 2.5,
    touchDamageLives: 1,
    respawnOnTouch: true,
    alertMessage: '¡Te atrapó el guardia! Perdiste 1 corazón y volvés al punto de control.',
  };
}

export function makeDefaultNpcDialogueNode(
  text = '¡Hola! ¿En qué te puedo ayudar?'
): NpcDialogueNode {
  return {
    id: makeNpcNodeId(),
    text,
    nextNodeId: null,
    choices: [],
  };
}

export function makeDefaultNpcConfig(
  preset: NpcAvatarPreset = 'casual',
  startPos?: Vec3
): ObjectNpcConfig {
  const presetMeta =
    NPC_PRESET_OPTIONS.find((p) => p.value === preset) ?? NPC_PRESET_OPTIONS[0];
  const node1Id = makeNpcNodeId();
  const node2Id = makeNpcNodeId();
  const p0: Vec3 = startPos
    ? {
        x: Math.round(startPos.x * 1e4) / 1e4,
        y: Math.round(startPos.y * 1e4) / 1e4,
        z: Math.max(0, Math.round(startPos.z * 1e4) / 1e4),
      }
    : { x: 2, y: 1.5, z: 0 };
  const p1: Vec3 = {
    x: +(p0.x + 2.4).toFixed(4),
    y: p0.y,
    z: p0.z,
  };
  return {
    enabled: true,
    preset: presetMeta.value,
    primaryColor: presetMeta.defaultPrimary,
    secondaryColor: presetMeta.defaultSecondary,
    role: 'Habitante',
    behaviorMode: 'patrol',
    speed: 1.6,
    pauseSec: 0.7,
    loopMode: 'pingpong',
    waypoints: [p0, p1],
    lookAtPlayer: true,
    interactRange: 2.5,
    nodes: [
      {
        id: node1Id,
        text: '¡Hola! Estoy recorriendo la zona. ¿Querés saber algo del lugar?',
        nextNodeId: null,
        choices: [
          {
            id: makeNpcChoiceId(),
            label: '¿Qué puedo hacer por acá?',
            nextNodeId: node2Id,
          },
          {
            id: makeNpcChoiceId(),
            label: 'Seguir explorando',
            nextNodeId: null,
          },
        ],
      },
      {
        id: node2Id,
        text: 'Podés caminar, entrar a los edificios, recoger objetos y charlar con los demás personajes.',
        nextNodeId: null,
        choices: [],
      },
    ],
  };
}

export function normalizeNpcConfig(raw: unknown): ObjectNpcConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const validPresets = new Set<NpcAvatarPreset>([
    'casual',
    'explorer',
    'knight',
    'astronaut',
    'robot',
  ]);
  const preset: NpcAvatarPreset = validPresets.has(r.preset as NpcAvatarPreset)
    ? (r.preset as NpcAvatarPreset)
    : 'casual';
  const presetMeta =
    NPC_PRESET_OPTIONS.find((p) => p.value === preset) ?? NPC_PRESET_OPTIONS[0];
  const behaviorMode: NpcBehaviorMode =
    r.behaviorMode === 'idle' ? 'idle' : 'patrol';
  const loopMode: NpcLoopMode = r.loopMode === 'loop' ? 'loop' : 'pingpong';

  const waypoints: Vec3[] = Array.isArray(r.waypoints)
    ? r.waypoints
        .slice(0, 200)
        .filter((w): w is Record<string, unknown> => !!w && typeof w === 'object')
        .map((w) => {
          const v = normVec3(w, { x: 0, y: 0, z: 0 });
          return { x: v.x, y: v.y, z: Math.max(0, v.z) };
        })
    : [];

  const rawNodes = Array.isArray(r.nodes) ? r.nodes.slice(0, 24) : [];
  const nodes: NpcDialogueNode[] = rawNodes
    .filter((n): n is Record<string, unknown> => !!n && typeof n === 'object')
    .map((n, idx) => {
      const choices: NpcDialogueChoice[] = Array.isArray(n.choices)
        ? n.choices
            .slice(0, 6)
            .filter((c): c is Record<string, unknown> => !!c && typeof c === 'object')
            .map((c, cIdx) => {
              const rewardScore =
                typeof c.rewardScore === 'number' && Number.isFinite(c.rewardScore)
                  ? Math.round(clampNum(c.rewardScore, 0, -1000, 10000))
                  : 0;
              const varDelta =
                typeof c.varDelta === 'number' && Number.isFinite(c.varDelta)
                  ? clampNum(c.varDelta, 0, -10000, 10000)
                  : 0;
              const requiredKeyName =
                typeof c.requiredKeyName === 'string'
                  ? c.requiredKeyName.trim().slice(0, 48)
                  : '';
              const giveKeyName =
                typeof c.giveKeyName === 'string'
                  ? c.giveKeyName.trim().slice(0, 48)
                  : '';
              const varName =
                typeof c.varName === 'string'
                  ? c.varName.trim().slice(0, 48)
                  : '';
              const messageText =
                typeof c.messageText === 'string'
                  ? c.messageText.slice(0, 180)
                  : '';
              const requiredItemName =
                typeof c.requiredItemName === 'string'
                  ? c.requiredItemName.trim().slice(0, 48)
                  : '';
              const requiredScore =
                typeof c.requiredScore === 'number' && Number.isFinite(c.requiredScore)
                  ? Math.round(clampNum(c.requiredScore, 0, 0, 100000))
                  : 0;
              const rewardCoins =
                typeof c.rewardCoins === 'number' && Number.isFinite(c.rewardCoins)
                  ? Math.round(clampNum(c.rewardCoins, 0, -1000, 10000))
                  : 0;
              const healLives =
                typeof c.healLives === 'number' && Number.isFinite(c.healLives)
                  ? Math.round(clampNum(c.healLives, 0, -5, 5))
                  : 0;
              const giveItemName =
                typeof c.giveItemName === 'string'
                  ? c.giveItemName.trim().slice(0, 48)
                  : '';
              const validAct = new Set([
                'none',
                'move_toggle',
                'show_hide',
                'teleport',
                'win',
                'restart_level',
              ]);
              const actionKind = validAct.has(c.actionKind as string)
                ? (c.actionKind as NpcDialogueChoice['actionKind'])
                : undefined;
              const targetObjId =
                typeof c.targetObjId === 'string' && c.targetObjId.trim()
                  ? c.targetObjId.trim().slice(0, 80)
                  : undefined;
              const visibilityOp =
                c.visibilityOp === 'show' ||
                c.visibilityOp === 'hide' ||
                c.visibilityOp === 'toggle'
                  ? c.visibilityOp
                  : undefined;
              return {
                id:
                  typeof c.id === 'string' && c.id.trim()
                    ? c.id.trim().slice(0, 64)
                    : `chc_${idx + 1}_${cIdx + 1}`,
                label:
                  typeof c.label === 'string' && c.label.trim()
                    ? c.label.slice(0, 80)
                    : `Opción ${cIdx + 1}`,
                nextNodeId:
                  typeof c.nextNodeId === 'string' && c.nextNodeId.trim()
                    ? c.nextNodeId.trim().slice(0, 64)
                    : null,
                ...(requiredKeyName ? { requiredKeyName } : {}),
                ...(requiredItemName ? { requiredItemName } : {}),
                ...(requiredScore > 0 ? { requiredScore } : {}),
                ...(c.consumeKey ? { consumeKey: true } : {}),
                ...(rewardScore !== 0 ? { rewardScore } : {}),
                ...(rewardCoins !== 0 ? { rewardCoins } : {}),
                ...(healLives !== 0 ? { healLives } : {}),
                ...(giveKeyName ? { giveKeyName } : {}),
                ...(giveItemName ? { giveItemName } : {}),
                ...(varName ? { varName, varDelta } : {}),
                ...(messageText ? { messageText } : {}),
                ...(actionKind && actionKind !== 'none' ? { actionKind } : {}),
                ...(targetObjId ? { targetObjId } : {}),
                ...(visibilityOp ? { visibilityOp } : {}),
              };
            })
        : [];
      return {
        id:
          typeof n.id === 'string' && n.id.trim()
            ? n.id.trim().slice(0, 64)
            : `dlg_${idx + 1}`,
        text:
          typeof n.text === 'string'
            ? n.text.slice(0, 320)
            : '¡Hola!',
        nextNodeId:
          typeof n.nextNodeId === 'string' && n.nextNodeId.trim()
            ? n.nextNodeId.trim().slice(0, 64)
            : null,
        choices,
      };
    });

  const validTriggerKinds = new Set<NpcTriggerKind>([
    'vision_chase',
    'info_trade',
    'shop',
  ]);
  const validPayKinds = new Set<NpcPaymentKind>([
    'coins',
    'points',
    'var',
    'item',
  ]);
  const validShopItemKinds = new Set<NpcShopItemKind>([
    'key',
    'item',
    'heal',
    'points',
    'var',
  ]);

  const triggers: NpcTriggerRule[] = Array.isArray(r.triggers)
    ? r.triggers
        .slice(0, 16)
        .filter((t): t is Record<string, unknown> => !!t && typeof t === 'object')
        .map((t, idx) => {
          const kind: NpcTriggerKind = validTriggerKinds.has(t.kind as NpcTriggerKind)
            ? (t.kind as NpcTriggerKind)
            : 'vision_chase';
          const enabled = t.enabled !== false;
          const id =
            typeof t.id === 'string' && t.id.trim()
              ? t.id.trim().slice(0, 64)
              : `ntrg_${idx + 1}`;
          if (kind === 'vision_chase') {
            return {
              id,
              enabled,
              kind,
              visionRange: clampNum(t.visionRange, 6, 1.5, 35),
              visionAngleDeg: Math.round(clampNum(t.visionAngleDeg, 100, 15, 360)),
              requireLineOfSight:
                typeof t.requireLineOfSight === 'boolean'
                  ? t.requireLineOfSight
                  : true,
              chaseSpeed: clampNum(t.chaseSpeed, 2.6, 0.5, 10),
              loseSightSec: clampNum(t.loseSightSec, 2.5, 0.4, 15),
              touchDamageLives: Math.round(clampNum(t.touchDamageLives, 1, 1, 5)),
              respawnOnTouch:
                typeof t.respawnOnTouch === 'boolean' ? t.respawnOnTouch : true,
              alertMessage:
                typeof t.alertMessage === 'string'
                  ? t.alertMessage.slice(0, 180)
                  : '',
            };
          }
          if (kind === 'info_trade') {
            const paymentKind: NpcPaymentKind = validPayKinds.has(
              t.paymentKind as NpcPaymentKind
            )
              ? (t.paymentKind as NpcPaymentKind)
              : 'coins';
            return {
              id,
              enabled,
              kind,
              tradeLabel:
                typeof t.tradeLabel === 'string' && t.tradeLabel.trim()
                  ? t.tradeLabel.slice(0, 64)
                  : 'Pedir información',
              paymentKind,
              priceAmount: Math.round(
                clampNum(t.priceAmount, paymentKind === 'item' ? 1 : 3, 1, 100000)
              ),
              priceVarName:
                typeof t.priceVarName === 'string'
                  ? t.priceVarName.trim().slice(0, 48)
                  : '',
              requiredItemName:
                typeof t.requiredItemName === 'string'
                  ? t.requiredItemName.trim().slice(0, 48)
                  : '',
              consumeItem:
                typeof t.consumeItem === 'boolean' ? t.consumeItem : true,
              offerText:
                typeof t.offerText === 'string'
                  ? t.offerText.slice(0, 260)
                  : 'Si querés la información, traeme lo que te pido.',
              infoText:
                typeof t.infoText === 'string'
                  ? t.infoText.slice(0, 320)
                  : '¡Trato hecho! Acá tenés la información secreta.',
              rememberUnlocked:
                typeof t.rememberUnlocked === 'boolean'
                  ? t.rememberUnlocked
                  : true,
              ...(typeof t.rewardScore === 'number' &&
              Number.isFinite(t.rewardScore) &&
              t.rewardScore !== 0
                ? { rewardScore: Math.round(clampNum(t.rewardScore, 0, -1000, 10000)) }
                : {}),
              ...(typeof t.rewardKeyName === 'string' && t.rewardKeyName.trim()
                ? { rewardKeyName: t.rewardKeyName.trim().slice(0, 48) }
                : {}),
              ...(t.worldActionKind === 'move_toggle' ||
              t.worldActionKind === 'show_hide'
                ? { worldActionKind: t.worldActionKind }
                : {}),
              ...(typeof t.targetObjId === 'string' && t.targetObjId.trim()
                ? { targetObjId: t.targetObjId.trim().slice(0, 80) }
                : {}),
              ...(t.visibilityOp === 'show' ||
              t.visibilityOp === 'hide' ||
              t.visibilityOp === 'toggle'
                ? { visibilityOp: t.visibilityOp }
                : {}),
            };
          }
          // shop
          const shopItems: NpcShopItem[] = Array.isArray(t.shopItems)
            ? t.shopItems
                .slice(0, 20)
                .filter(
                  (it): it is Record<string, unknown> =>
                    !!it && typeof it === 'object'
                )
                .map((it, sIdx) => {
                  const sKind: NpcShopItemKind = validShopItemKinds.has(
                    it.kind as NpcShopItemKind
                  )
                    ? (it.kind as NpcShopItemKind)
                    : 'item';
                  const currency: CollectibleCurrency =
                    it.currency === 'points' || it.currency === 'var'
                      ? it.currency
                      : 'coins';
                  return {
                    id:
                      typeof it.id === 'string' && it.id.trim()
                        ? it.id.trim().slice(0, 64)
                        : `nitem_${idx + 1}_${sIdx + 1}`,
                    name:
                      typeof it.name === 'string' && it.name.trim()
                        ? it.name.slice(0, 48)
                        : `Artículo ${sIdx + 1}`,
                    kind: sKind,
                    price: Math.round(clampNum(it.price, 5, 0, 100000)),
                    currency,
                    priceVarName:
                      typeof it.priceVarName === 'string'
                        ? it.priceVarName.trim().slice(0, 48)
                        : '',
                    stock: Math.round(clampNum(it.stock, 0, 0, 999)),
                    keyName:
                      typeof it.keyName === 'string'
                        ? it.keyName.trim().slice(0, 48)
                        : '',
                    pointsAmount: Math.round(
                      clampNum(it.pointsAmount, 25, -10000, 100000)
                    ),
                    healLives: Math.round(clampNum(it.healLives, 1, 1, 5)),
                    varName:
                      typeof it.varName === 'string'
                        ? it.varName.trim().slice(0, 48)
                        : '',
                    varDelta: clampNum(it.varDelta, 1, -10000, 10000),
                    description:
                      typeof it.description === 'string'
                        ? it.description.slice(0, 120)
                        : '',
                    ...(typeof it.rewardMessage === 'string' &&
                    it.rewardMessage.trim()
                      ? { rewardMessage: it.rewardMessage.slice(0, 180) }
                      : {}),
                    ...(it.worldActionKind === 'move_toggle' ||
                    it.worldActionKind === 'show_hide'
                      ? { worldActionKind: it.worldActionKind }
                      : {}),
                    ...(typeof it.targetObjId === 'string' &&
                    it.targetObjId.trim()
                      ? { targetObjId: it.targetObjId.trim().slice(0, 80) }
                      : {}),
                    ...(it.visibilityOp === 'show' ||
                    it.visibilityOp === 'hide' ||
                    it.visibilityOp === 'toggle'
                      ? { visibilityOp: it.visibilityOp }
                      : {}),
                  };
                })
            : [];
          return {
            id,
            enabled,
            kind: 'shop',
            shopTitle:
              typeof t.shopTitle === 'string' && t.shopTitle.trim()
                ? t.shopTitle.slice(0, 64)
                : 'Tienda del personaje',
            shopGreeting:
              typeof t.shopGreeting === 'string'
                ? t.shopGreeting.slice(0, 220)
                : 'Elegí el artículo que quieras comprar:',
            shopItems: shopItems.length
              ? shopItems
              : [makeDefaultNpcShopItem('key')],
          };
        })
    : [];

  return {
    enabled: typeof r.enabled === 'boolean' ? r.enabled : true,
    preset,
    primaryColor: safeNpcHexColor(r.primaryColor, presetMeta.defaultPrimary),
    secondaryColor: safeNpcHexColor(r.secondaryColor, presetMeta.defaultSecondary),
    role: typeof r.role === 'string' ? r.role.slice(0, 48) : '',
    behaviorMode,
    speed: clampNum(r.speed, 1.6, 0.3, 8),
    pauseSec: clampNum(r.pauseSec, 0.7, 0, 15),
    loopMode,
    waypoints,
    lookAtPlayer: typeof r.lookAtPlayer === 'boolean' ? r.lookAtPlayer : true,
    interactRange: clampNum(r.interactRange, 2.5, 1.0, 8.0),
    nodes: nodes.length
      ? nodes
      : [makeDefaultNpcDialogueNode('¡Hola! ¿Cómo estás?')],
    ...(triggers.length ? { triggers } : {}),
  };
}

export function cloneNpcConfig(
  npc?: ObjectNpcConfig | null,
  options?: { freshTriggerIds?: boolean }
): ObjectNpcConfig | null {
  if (!npc) return null;
  const freshIds = !!options?.freshTriggerIds;
  return {
    ...npc,
    waypoints: (npc.waypoints || []).map((w) => ({ ...w })),
    nodes: (npc.nodes || []).map((n) => ({
      ...n,
      choices: (n.choices || []).map((c) => ({ ...c })),
    })),
    ...(npc.triggers?.length
      ? {
          triggers: npc.triggers.map((t) => ({
            ...t,
            id: freshIds
              ? `ntrg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
              : t.id,
            ...(t.shopItems
              ? { shopItems: t.shopItems.map((it) => ({ ...it })) }
              : {}),
          })),
        }
      : {}),
  };
}

export function makeDefaultPlayVariable(
  existingNames: readonly string[] = []
): PlayVariableDef {
  const used = new Set(existingNames.map((n) => n.trim().toLowerCase()));
  const candidates = ['Estrellas', 'Energía', 'Gemas', 'Piezas', 'Nivel XP'];
  let chosen = candidates.find((c) => !used.has(c.toLowerCase()));
  if (!chosen) {
    let idx = 1;
    while (used.has(`variable ${idx}`)) idx++;
    chosen = `Variable ${idx}`;
  }
  return {
    id: `var_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: chosen,
    initialValue: 0,
    visible: true,
    icon: 'star',
  };
}

export function makeDefaultPlayQuest(
  existingTitles: readonly string[] = []
): PlayQuestDef {
  const count = existingTitles.length + 1;
  return {
    id: `quest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    title: count === 1 ? 'Juntar 3 monedas' : `Objetivo ${count}`,
    goalKind: count === 1 ? 'coins' : 'score',
    targetValue: count === 1 ? 3 : 50,
    visible: true,
  };
}

export function normalizePlayHudConfig(raw: unknown): PlayHudConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_PLAY_HUD_CONFIG,
      variables: [],
      showQuests: true,
      quests: [],
    };
  }
  const r = raw as Record<string, unknown>;
  const timerMode: PlayTimerMode =
    r.timerMode === 'countdown' || r.timerMode === 'off'
      ? r.timerMode
      : 'countup';
  const timerOutAction: PlayTimerOutAction =
    r.timerOutAction === 'restart_level' || r.timerOutAction === 'message'
      ? r.timerOutAction
      : 'gameover';
  const validCounterMode = (v: unknown): PlayHudCounterMode =>
    v === 'always' || v === 'off' ? v : 'auto';
  const validIcons = new Set<PlayVariableIcon>(['star', 'gem', 'key', 'zap', 'flag']);
  const validQuestKinds = new Set<PlayQuestGoalKind>([
    'score',
    'coins',
    'keys',
    'item',
    'var',
    'checkpoint',
    'manual',
  ]);

  const variables: PlayVariableDef[] = Array.isArray(r.variables)
    ? r.variables
        .slice(0, 12)
        .filter((v): v is Record<string, unknown> => !!v && typeof v === 'object')
        .map((v, idx) => ({
          id:
            typeof v.id === 'string' && v.id.trim()
              ? v.id.trim().slice(0, 48)
              : `var_${idx + 1}`,
          name:
            typeof v.name === 'string' && v.name.trim()
              ? v.name.trim().slice(0, 32)
              : `Var ${idx + 1}`,
          initialValue: clampNum(v.initialValue, 0, -100000, 100000),
          visible: v.visible !== false,
          icon: validIcons.has(v.icon as PlayVariableIcon)
            ? (v.icon as PlayVariableIcon)
            : 'star',
        }))
    : [];

  const quests: PlayQuestDef[] = Array.isArray(r.quests)
    ? r.quests
        .slice(0, 16)
        .filter((q): q is Record<string, unknown> => !!q && typeof q === 'object')
        .map((q, idx) => ({
          id:
            typeof q.id === 'string' && q.id.trim()
              ? q.id.trim().slice(0, 48)
              : `quest_${idx + 1}`,
          title:
            typeof q.title === 'string' && q.title.trim()
              ? q.title.trim().slice(0, 80)
              : `Objetivo ${idx + 1}`,
          goalKind: validQuestKinds.has(q.goalKind as PlayQuestGoalKind)
            ? (q.goalKind as PlayQuestGoalKind)
            : 'coins',
          ...(typeof q.targetName === 'string' && q.targetName.trim()
            ? { targetName: q.targetName.trim().slice(0, 48) }
            : {}),
          targetValue: Math.max(1, Math.round(clampNum(q.targetValue, 1, 1, 1000000))),
          visible: q.visible !== false,
          ...(typeof q.rewardScore === 'number' &&
          Number.isFinite(q.rewardScore) &&
          q.rewardScore > 0
            ? { rewardScore: Math.round(clampNum(q.rewardScore, 0, 0, 100000)) }
            : {}),
          ...(typeof q.rewardCoins === 'number' &&
          Number.isFinite(q.rewardCoins) &&
          q.rewardCoins > 0
            ? { rewardCoins: Math.round(clampNum(q.rewardCoins, 0, 0, 10000)) }
            : {}),
          ...(typeof q.rewardKeyName === 'string' && q.rewardKeyName.trim()
            ? { rewardKeyName: q.rewardKeyName.trim().slice(0, 48) }
            : {}),
          ...(q.winOnComplete ? { winOnComplete: true } : {}),
        }))
    : [];

  return {
    showScore: r.showScore !== false,
    showTimer: r.showTimer !== false,
    timerMode,
    timerStartSec: Math.round(clampNum(r.timerStartSec, 60, 5, 3600)),
    timerOutAction,
    coinsMode: validCounterMode(r.coinsMode),
    keysMode: validCounterMode(r.keysMode),
    showHeight: r.showHeight !== false,
    variables,
    showQuests: r.showQuests !== false,
    requireQuestsForGoal: !!r.requireQuestsForGoal,
    quests,
  };
}

export function clonePlayHudConfig(hud?: PlayHudConfig | null): PlayHudConfig {
  if (!hud) {
    return {
      ...DEFAULT_PLAY_HUD_CONFIG,
      variables: [],
      showQuests: true,
      quests: [],
    };
  }
  return {
    ...hud,
    variables: (hud.variables || []).map((v) => ({ ...v })),
    showQuests: hud.showQuests !== false,
    quests: (hud.quests || []).map((q) => ({ ...q })),
  };
}

export interface ObjectMotionRuntimeState {
  active: boolean;
  direction: 1 | -1;
  elapsed: number;
  done: boolean;
}

export function createInitialMotionRuntime(
  motion?: ObjectMotionConfig | null
): ObjectMotionRuntimeState {
  return {
    active: !!motion && motion.mode !== 'none' && motion.startMode === 'auto',
    direction: 1,
    elapsed: 0,
    done: false,
  };
}

function smoothstep01(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

function lerpAngleDeg(a: number, b: number, t: number): number {
  let diff = ((b - a + 180) % 360 + 360) % 360 - 180;
  if (diff < -180) diff += 360;
  return a + diff * t;
}

function getPingPongRatioWithPause(
  elapsed: number,
  durationSec: number,
  pauseSec: number
): number {
  const moveDur = Math.max(0.15, durationSec);
  const pause = Math.max(0, pauseSec);
  const halfCycle = moveDur + pause;
  const fullCycle = halfCycle * 2;
  const mod = ((elapsed % fullCycle) + fullCycle) % fullCycle;
  if (mod < moveDur) {
    return smoothstep01(mod / moveDur);
  }
  if (mod < halfCycle) {
    return 1;
  }
  const back = mod - halfCycle;
  if (back < moveDur) {
    return 1 - smoothstep01(back / moveDur);
  }
  return 0;
}

const _restEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _restQuat = new THREE.Quaternion();
const _animQuat = new THREE.Quaternion();
const _localAxis = new THREE.Vector3();
const _worldAxis = new THREE.Vector3();
const _pivotLocal = new THREE.Vector3();
const _pivotWorldRest = new THREE.Vector3();
const _pivotWorldAfter = new THREE.Vector3();

/**
 * Steps runtime state and computes exact Three.js world position & quaternion
 * for an object with ObjectMotionConfig without mutating SceneObject editor fields.
 */
export function stepObjectMotionRuntime(
  motion: ObjectMotionConfig,
  state: ObjectMotionRuntimeState,
  dt: number
): void {
  if (!state.active || motion.mode === 'none') return;

  if (motion.mode === 'pendulum') {
    state.elapsed += dt;
    return;
  }

  if (motion.mode === 'rotate' && motion.loop === 'loop') {
    state.elapsed += dt * state.direction;
    return;
  }

  if (motion.mode === 'keyframes') {
    const kfs = motion.keyframes || [];
    if (kfs.length < 2) return;
    const segs =
      motion.loop === 'loop' && kfs.length >= 2 ? kfs.length : kfs.length - 1;
    const totalDur = Math.max(0.2, motion.durationSec * segs);
    if (motion.loop === 'once') {
      state.elapsed += dt * state.direction;
      if (state.direction === 1 && state.elapsed >= totalDur) {
        state.elapsed = totalDur;
        state.active = false;
        state.done = true;
      } else if (state.direction === -1 && state.elapsed <= 0) {
        state.elapsed = 0;
        state.active = false;
        state.done = true;
      }
    } else {
      state.elapsed += dt;
    }
    return;
  }

  // pingpong or rotate (finite travel)
  const moveDur = Math.max(0.15, motion.durationSec);
  if (motion.loop === 'once') {
    state.elapsed += dt * state.direction;
    if (state.direction === 1 && state.elapsed >= moveDur) {
      state.elapsed = moveDur;
      state.active = false;
      state.done = true;
    } else if (state.direction === -1 && state.elapsed <= 0) {
      state.elapsed = 0;
      state.active = false;
      state.done = true;
    }
  } else {
    state.elapsed += dt;
  }
}

export function evaluateObjectMotionTransform(
  obj: Pick<SceneObject, 'p' | 'd' | 'gi' | 'inc' | 'roll'>,
  motion: ObjectMotionConfig,
  state: ObjectMotionRuntimeState,
  outPos: THREE.Vector3,
  outQuat: THREE.Quaternion
): void {
  const P0x = obj.p.x;
  const P0y = obj.p.z;
  const P0z = -obj.p.y;
  _restEuler.set(
    THREE.MathUtils.degToRad(obj.inc || 0),
    THREE.MathUtils.degToRad(obj.gi || 0),
    THREE.MathUtils.degToRad(obj.roll || 0),
    'YXZ'
  );
  _restQuat.setFromEuler(_restEuler);

  if (motion.mode === 'keyframes') {
    const kfs = motion.keyframes || [];
    if (kfs.length < 2) {
      outPos.set(P0x, P0y, P0z);
      outQuat.copy(_restQuat);
      return;
    }
    const segs =
      motion.loop === 'loop' && kfs.length >= 2 ? kfs.length : kfs.length - 1;
    const totalDur = Math.max(0.2, motion.durationSec * segs);
    let u = 0;
    if (motion.loop === 'pingpong') {
      const cycle = totalDur * 2;
      const mod = ((state.elapsed % cycle) + cycle) % cycle;
      u = mod <= totalDur ? mod / totalDur : 2 - mod / totalDur;
    } else if (motion.loop === 'loop') {
      u = (((state.elapsed % totalDur) + totalDur) % totalDur) / totalDur;
    } else {
      u = Math.max(0, Math.min(1, state.elapsed / totalDur));
    }

    const scaled = u * segs;
    const segIdx = Math.min(segs - 1, Math.floor(scaled));
    const localT = smoothstep01(scaled - segIdx);
    const a = kfs[segIdx];
    const b = kfs[(segIdx + 1) % kfs.length];

    const px = THREE.MathUtils.lerp(a.p.x, b.p.x, localT);
    const py = THREE.MathUtils.lerp(a.p.y, b.p.y, localT);
    const pz = THREE.MathUtils.lerp(a.p.z, b.p.z, localT);
    const gi = lerpAngleDeg(a.gi, b.gi, localT);
    const inc = lerpAngleDeg(a.inc, b.inc, localT);
    const roll = lerpAngleDeg(a.roll, b.roll, localT);

    outPos.set(px, pz, -py);
    _restEuler.set(
      THREE.MathUtils.degToRad(inc),
      THREE.MathUtils.degToRad(gi),
      THREE.MathUtils.degToRad(roll),
      'YXZ'
    );
    outQuat.setFromEuler(_restEuler);
    return;
  }

  if (motion.mode === 'pingpong') {
    const moveDur = Math.max(0.15, motion.durationSec);
    const pause = motion.pauseSec ?? 0.25;
    let ratio = 0;
    if (motion.loop === 'once') {
      ratio = smoothstep01(state.elapsed / moveDur);
    } else if (motion.loop === 'loop') {
      ratio = (((state.elapsed % moveDur) + moveDur) % moveDur) / moveDur;
    } else {
      ratio = getPingPongRatioWithPause(state.elapsed, moveDur, pause);
    }
    const delta = motion.delta || { x: 0, y: 0, z: 0 };
    outPos.set(
      P0x + delta.x * ratio,
      P0y + delta.z * ratio,
      P0z - delta.y * ratio
    );
    outQuat.copy(_restQuat);
    return;
  }

  // 'rotate' or 'pendulum'
  const axis: ObjectMotionAxis = motion.rotAxis || (motion.mode === 'pendulum' ? 'y' : 'z');
  // Map user axis -> Three.js local unit axis: user X=(1,0,0), user Y=(0,0,-1), user Z(up)=(0,1,0)
  if (axis === 'x') _localAxis.set(1, 0, 0);
  else if (axis === 'y') _localAxis.set(0, 0, -1);
  else _localAxis.set(0, 1, 0);

  let angleDeg = 0;
  const targetDeg = motion.rotAngleDeg ?? 90;
  const moveDur = Math.max(0.15, motion.durationSec);
  if (motion.mode === 'pendulum') {
    const omega = (Math.PI * 2) / moveDur;
    angleDeg = targetDeg * Math.sin(state.elapsed * omega);
  } else if (motion.loop === 'loop') {
    // rotAngleDeg serves as degrees per second in continuous loop
    angleDeg = targetDeg * state.elapsed;
  } else if (motion.loop === 'once') {
    angleDeg = targetDeg * smoothstep01(state.elapsed / moveDur);
  } else {
    angleDeg =
      targetDeg * getPingPongRatioWithPause(state.elapsed, moveDur, motion.pauseSec ?? 0.2);
  }

  // Determine local scaled pivot offset relative to object origin (bottom center)
  const pivotKind: ObjectMotionPivot =
    motion.pivot || (motion.mode === 'pendulum' ? 'top' : 'center');
  const sx = Math.max(0.02, obj.d.x);
  const sy = Math.max(0.02, obj.d.z); // world Y
  const sz = Math.max(0.02, obj.d.y); // world Z

  if (pivotKind === 'minX') _pivotLocal.set(-0.5 * sx, 0.5 * sy, 0);
  else if (pivotKind === 'maxX') _pivotLocal.set(0.5 * sx, 0.5 * sy, 0);
  else if (pivotKind === 'minY') _pivotLocal.set(0, 0.5 * sy, 0.5 * sz);
  else if (pivotKind === 'maxY') _pivotLocal.set(0, 0.5 * sy, -0.5 * sz);
  else if (pivotKind === 'top')
    _pivotLocal.set(0, sy + Math.max(0, motion.pendulumLength ?? 1.0), 0);
  else _pivotLocal.set(0, 0.5 * sy, 0);

  _worldAxis.copy(_localAxis).applyQuaternion(_restQuat).normalize();
  _animQuat.setFromAxisAngle(_worldAxis, THREE.MathUtils.degToRad(angleDeg));

  outQuat.copy(_animQuat).multiply(_restQuat);

  _pivotWorldRest.copy(_pivotLocal).applyQuaternion(_restQuat);
  _pivotWorldAfter.copy(_pivotLocal).applyQuaternion(outQuat);

  outPos.set(
    P0x + (_pivotWorldRest.x - _pivotWorldAfter.x),
    P0y + (_pivotWorldRest.y - _pivotWorldAfter.y),
    P0z + (_pivotWorldRest.z - _pivotWorldAfter.z)
  );
}

const _invMat = new THREE.Matrix4();
const _localPts: THREE.Vector3[] = [
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
];
const _boxTest = new THREE.Box3();
const _worldBoxTest = new THREE.Box3();

/**
 * Checks whether the Play Mode player capsule overlaps an object's oriented bounding box
 * (used for invisible trigger zones, doors, collectibles, and [E] interact proximity).
 */
export function detectPlayerObjectTriggerOverlap(
  playerPos: THREE.Vector3,
  playerRadius: number,
  playerHeight: number,
  obj: SceneObject,
  extraRange = 0.14
): boolean {
  if (obj.tipo === 'Punto' || obj.tipo === 'Segmento') return false;
  obj.h.updateMatrixWorld(true);

  // Fast coarse world-AABB reject
  _worldBoxTest.setFromObject(obj.h);
  if (_worldBoxTest.isEmpty()) return false;
  const pad = playerRadius + extraRange;
  if (
    playerPos.x < _worldBoxTest.min.x - pad ||
    playerPos.x > _worldBoxTest.max.x + pad ||
    playerPos.z < _worldBoxTest.min.z - pad ||
    playerPos.z > _worldBoxTest.max.z + pad ||
    playerPos.y > _worldBoxTest.max.y + extraRange ||
    playerPos.y + playerHeight < _worldBoxTest.min.y - extraRange * 0.5
  ) {
    return false;
  }

  // Exact OBB local check for rotated doors / narrow trigger zones
  _invMat.copy(obj.h.matrixWorld).invert();
  const sx = Math.max(0.02, Math.abs(obj.h.scale.x));
  const sy = Math.max(0.02, Math.abs(obj.h.scale.y));
  const sz = Math.max(0.02, Math.abs(obj.h.scale.z));

  const padLocalX = pad / sx;
  const padLocalY = (extraRange * 0.6) / sy;
  const padLocalZ = pad / sz;

  // Compute local bounds from inner meshes (unit shapes are [-0.5,0.5]x[0,1]x[-0.5,0.5])
  _boxTest.makeEmpty();
  obj.inner.traverse((c) => {
    const me = c as THREE.Mesh;
    if (!me.isMesh || !me.geometry) return;
    if (!me.geometry.boundingBox) me.geometry.computeBoundingBox();
    if (me.geometry.boundingBox) _boxTest.union(me.geometry.boundingBox);
  });
  if (_boxTest.isEmpty()) {
    _boxTest.min.set(-0.5, 0, -0.5);
    _boxTest.max.set(0.5, 1, 0.5);
  }

  const minX = _boxTest.min.x - padLocalX;
  const maxX = _boxTest.max.x + padLocalX;
  const minY = _boxTest.min.y - padLocalY;
  const maxY = _boxTest.max.y + padLocalY;
  const minZ = _boxTest.min.z - padLocalZ;
  const maxZ = _boxTest.max.z + padLocalZ;

  // Sample feet, mid-torso, and upper-chest along capsule vertical segment
  _localPts[0].set(playerPos.x, playerPos.y + 0.12, playerPos.z).applyMatrix4(_invMat);
  _localPts[1]
    .set(playerPos.x, playerPos.y + playerHeight * 0.5, playerPos.z)
    .applyMatrix4(_invMat);
  _localPts[2]
    .set(playerPos.x, playerPos.y + playerHeight - 0.12, playerPos.z)
    .applyMatrix4(_invMat);

  for (let i = 0; i < 3; i++) {
    const pt = _localPts[i];
    if (
      pt.x >= minX &&
      pt.x <= maxX &&
      pt.y >= minY &&
      pt.y <= maxY &&
      pt.z >= minZ &&
      pt.z <= maxZ
    ) {
      return true;
    }
  }
  return false;
}

export interface GroupMotionRestMemberPose {
  o: SceneObject;
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
}

export interface GroupMotionRestPose {
  center: Vec3;
  size: Vec3;
  gi: number;
  inc: number;
  g0: THREE.Vector3;
  q0Inv: THREE.Quaternion;
  members: GroupMotionRestMemberPose[];
}

const _grpTmpBox = new THREE.Box3();
const _grpMemberBox = new THREE.Box3();
const _grpOutPos = new THREE.Vector3();
const _grpOutQuat = new THREE.Quaternion();
const _grpDeltaQuat = new THREE.Quaternion();
const _grpSpinAxis = new THREE.Vector3(0, 1, 0);
const _grpSpinQuat = new THREE.Quaternion();

export function buildGroupMotionRestPose(
  g: Pick<SceneGroup, 'gi' | 'inc'>,
  members: SceneObject[]
): GroupMotionRestPose | null {
  if (!members.length) return null;
  _grpTmpBox.makeEmpty();
  const restMembers: GroupMotionRestMemberPose[] = [];
  for (const o of members) {
    o.h.updateMatrixWorld(true);
    _grpMemberBox.setFromObject(o.h);
    if (!_grpMemberBox.isEmpty()) {
      _grpTmpBox.union(_grpMemberBox);
    }
    const pos = new THREE.Vector3(o.p.x, o.p.z, -o.p.y);
    const quat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        THREE.MathUtils.degToRad(o.inc || 0),
        THREE.MathUtils.degToRad(o.gi || 0),
        THREE.MathUtils.degToRad(o.roll || 0),
        'YXZ'
      )
    );
    restMembers.push({ o, pos, quat });
  }
  if (_grpTmpBox.isEmpty()) {
    const first = members[0];
    _grpTmpBox.min.set(first.p.x - 0.25, first.p.z, -first.p.y - 0.25);
    _grpTmpBox.max.set(first.p.x + 0.25, first.p.z + 0.5, -first.p.y + 0.25);
  }
  const center: Vec3 = {
    x: (_grpTmpBox.min.x + _grpTmpBox.max.x) * 0.5,
    y: -(_grpTmpBox.min.z + _grpTmpBox.max.z) * 0.5,
    z: _grpTmpBox.min.y,
  };
  const size: Vec3 = {
    x: Math.max(0.02, _grpTmpBox.max.x - _grpTmpBox.min.x),
    y: Math.max(0.02, _grpTmpBox.max.z - _grpTmpBox.min.z),
    z: Math.max(0.02, _grpTmpBox.max.y - _grpTmpBox.min.y),
  };
  const gi = g.gi ?? 0;
  const inc = g.inc ?? 0;
  const g0 = new THREE.Vector3(center.x, center.z, -center.y);
  const q0 = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(THREE.MathUtils.degToRad(inc), THREE.MathUtils.degToRad(gi), 0, 'YXZ')
  );
  return {
    center,
    size,
    gi,
    inc,
    g0,
    q0Inv: q0.invert(),
    members: restMembers,
  };
}

export function applyGroupMotionPose(
  rest: GroupMotionRestPose,
  motion: ObjectMotionConfig,
  state: ObjectMotionRuntimeState
): void {
  evaluateObjectMotionTransform(
    {
      p: rest.center,
      d: rest.size,
      gi: rest.gi,
      inc: rest.inc,
      roll: 0,
    },
    motion,
    state,
    _grpOutPos,
    _grpOutQuat
  );
  _grpDeltaQuat.copy(_grpOutQuat).multiply(rest.q0Inv);
  for (const m of rest.members) {
    m.o.h.position
      .copy(m.pos)
      .sub(rest.g0)
      .applyQuaternion(_grpDeltaQuat)
      .add(_grpOutPos);
    m.o.h.quaternion.copy(_grpDeltaQuat).multiply(m.quat);
    m.o.h.updateMatrixWorld(true);
  }
}

export function applyGroupCollectibleSpin(
  rest: GroupMotionRestPose,
  spinAngle: number,
  bobY: number
): void {
  _grpSpinQuat.setFromAxisAngle(_grpSpinAxis, spinAngle);
  _grpOutPos.set(rest.g0.x, rest.g0.y + bobY, rest.g0.z);
  for (const m of rest.members) {
    m.o.h.position
      .copy(m.pos)
      .sub(rest.g0)
      .applyQuaternion(_grpSpinQuat)
      .add(_grpOutPos);
    m.o.h.quaternion.copy(_grpSpinQuat).multiply(m.quat);
    m.o.h.updateMatrixWorld(true);
  }
}

export function detectPlayerGroupTriggerOverlap(
  playerPos: THREE.Vector3,
  playerRadius: number,
  playerHeight: number,
  members: SceneObject[],
  extraRange = 0.14
): boolean {
  for (const m of members) {
    if (
      detectPlayerObjectTriggerOverlap(
        playerPos,
        playerRadius,
        playerHeight,
        m,
        extraRange
      )
    ) {
      return true;
    }
  }
  return false;
}

const _objCandWorldBox = new THREE.Box3();
const _objCandCenter = new THREE.Vector3();

/**
 * Checks whether a placed/pushed/dropped object overlaps a trigger zone's OBB.
 */
export function detectObjectInZoneOverlap(
  candidate: SceneObject,
  zoneObj: SceneObject,
  extraRange = 0.1
): boolean {
  if (candidate.id === zoneObj.id) return false;
  if (candidate.tipo === 'Punto' || candidate.tipo === 'Segmento') return false;
  if (zoneObj.tipo === 'Punto' || zoneObj.tipo === 'Segmento') return false;

  candidate.h.updateMatrixWorld(true);
  zoneObj.h.updateMatrixWorld(true);

  _objCandWorldBox.setFromObject(candidate.h);
  if (_objCandWorldBox.isEmpty()) return false;
  _worldBoxTest.setFromObject(zoneObj.h);
  if (_worldBoxTest.isEmpty()) return false;

  // Coarse world AABB overlap check
  if (
    _objCandWorldBox.max.x < _worldBoxTest.min.x - extraRange ||
    _objCandWorldBox.min.x > _worldBoxTest.max.x + extraRange ||
    _objCandWorldBox.max.y < _worldBoxTest.min.y - extraRange ||
    _objCandWorldBox.min.y > _worldBoxTest.max.y + extraRange ||
    _objCandWorldBox.max.z < _worldBoxTest.min.z - extraRange ||
    _objCandWorldBox.min.z > _worldBoxTest.max.z + extraRange
  ) {
    return false;
  }

  // Oriented bounding box test of candidate center & bottom/top against zone local space
  _invMat.copy(zoneObj.h.matrixWorld).invert();
  const sx = Math.max(0.02, Math.abs(zoneObj.h.scale.x));
  const sy = Math.max(0.02, Math.abs(zoneObj.h.scale.y));
  const sz = Math.max(0.02, Math.abs(zoneObj.h.scale.z));

  const candSizeX = Math.max(0, _objCandWorldBox.max.x - _objCandWorldBox.min.x);
  const candSizeY = Math.max(0, _objCandWorldBox.max.y - _objCandWorldBox.min.y);
  const candSizeZ = Math.max(0, _objCandWorldBox.max.z - _objCandWorldBox.min.z);
  const padLocalX = (extraRange + Math.min(0.6, candSizeX * 0.35)) / sx;
  const padLocalY = (extraRange + Math.min(0.6, candSizeY * 0.35)) / sy;
  const padLocalZ = (extraRange + Math.min(0.6, candSizeZ * 0.35)) / sz;

  _boxTest.makeEmpty();
  zoneObj.inner.traverse((c) => {
    const me = c as THREE.Mesh;
    if (!me.isMesh || !me.geometry) return;
    if (!me.geometry.boundingBox) me.geometry.computeBoundingBox();
    if (me.geometry.boundingBox) _boxTest.union(me.geometry.boundingBox);
  });
  if (_boxTest.isEmpty()) {
    _boxTest.min.set(-0.5, 0, -0.5);
    _boxTest.max.set(0.5, 1, 0.5);
  }

  const minX = _boxTest.min.x - padLocalX;
  const maxX = _boxTest.max.x + padLocalX;
  const minY = _boxTest.min.y - padLocalY;
  const maxY = _boxTest.max.y + padLocalY;
  const minZ = _boxTest.min.z - padLocalZ;
  const maxZ = _boxTest.max.z + padLocalZ;

  _objCandWorldBox.getCenter(_objCandCenter);
  _localPts[0].copy(_objCandCenter).applyMatrix4(_invMat);
  _localPts[1]
    .set(_objCandCenter.x, _objCandWorldBox.min.y + 0.05, _objCandCenter.z)
    .applyMatrix4(_invMat);

  for (let i = 0; i < 2; i++) {
    const pt = _localPts[i];
    if (
      pt.x >= minX &&
      pt.x <= maxX &&
      pt.y >= minY &&
      pt.y <= maxY &&
      pt.z >= minZ &&
      pt.z <= maxZ
    ) {
      return true;
    }
  }
  return false;
}

export function detectObjectInGroupZoneOverlap(
  candidate: SceneObject,
  zoneMembers: SceneObject[],
  extraRange = 0.1
): boolean {
  for (const m of zoneMembers) {
    if (candidate.id === m.id) return false;
    if (detectObjectInZoneOverlap(candidate, m, extraRange)) {
      return true;
    }
  }
  return false;
}

import { soundEngine } from './soundEngine';

export function playGameChime(
  kind: 'score' | 'message' | 'door' | 'teleport' | 'win' | 'hurt'
): void {
  soundEngine.playSfx(kind);
}

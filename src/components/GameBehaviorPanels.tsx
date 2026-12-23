import {
  ArrowDown,
  ArrowUp,
  CarFront,
  Check,
  ClipboardPaste,
  Coins,
  Copy,
  Crosshair,
  Eye,
  Film,
  MapPin,
  MessageSquare,
  Play,
  Plus,
  ShoppingBag,
  Square,
  Trash2,
  Upload,
  User,
  Zap,
} from 'lucide-react';
import React, { useState, useSyncExternalStore } from 'react';
import type {
  CollectibleCurrency,
  CollectibleKind,
  EngineSnapshot,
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
  NpcWorldActionKind,
  ObjectCollectibleConfig,
  ObjectMotionAxis,
  ObjectMotionConfig,
  ObjectMotionLoop,
  ObjectMotionPivot,
  ObjectMotionStartMode,
  ObjectNpcConfig,
  ObjectTriggerRule,
  ObjectVehicleConfig,
  SceneGroupView,
  SceneObjectView,
  TriggerActionKind,
  TriggerConditionKind,
  TriggerEventKind,
  TriggerTargetOp,
  TriggerVarOp,
  TriggerVisibilityOp,
  Vec3,
  VehicleKind,
} from '../types/scene';
import {
  COLLECTIBLE_CURRENCY_OPTIONS,
  COLLECTIBLE_KIND_OPTIONS,
  NPC_PAYMENT_KIND_OPTIONS,
  NPC_PRESET_OPTIONS,
  NPC_SHOP_ITEM_KIND_OPTIONS,
  NPC_TRIGGER_KIND_OPTIONS,
  OBJECT_MOTION_PRESETS,
  TRIGGER_ACTION_OPTIONS,
  TRIGGER_CONDITION_OPTIONS,
  TRIGGER_EVENT_OPTIONS,
  TRIGGER_TARGET_OP_OPTIONS,
  TRIGGER_VISIBILITY_OP_OPTIONS,
  VEHICLE_KIND_OPTIONS,
  cloneObjectTriggers,
  formatCollectiblePrice,
  getTriggerClipboard,
  getTriggerClipboardCount,
  getVehicleKindDefaults,
  makeDefaultNpcConfig,
  makeDefaultNpcDialogueNode,
  makeDefaultNpcShopItem,
  makeDefaultNpcTrigger,
  makeDefaultTriggerRule,
  makeNpcChoiceId,
  normalizeCollectibleConfig,
  normalizeNpcConfig,
  normalizeVehicleConfig,
  setTriggerClipboard,
  subscribeTriggerClipboard,
} from '../utils/gameLogic';
import {
  buildNpcRoleTemplateConfig,
  NPC_ROLE_TEMPLATES,
} from '../utils/puzzlePrefabs';
import { fmt } from '../utils/math';

export type BehaviorTarget =
  | { kind: 'obj'; obj: SceneObjectView }
  | { kind: 'group'; grp: SceneGroupView };

interface CollectibleBehaviorPanelProps {
  target: BehaviorTarget;
  blocked: boolean;
  snapshot: EngineSnapshot;
  onSetCollectible: (config: ObjectCollectibleConfig | null) => void;
  onReplaceObjMesh?: (files: FileList) => void;
}

export const CollectibleBehaviorPanel: React.FC<CollectibleBehaviorPanelProps> = ({
  target,
  blocked,
  snapshot,
  onSetCollectible,
  onReplaceObjMesh,
}) => {
  const isGroup = target.kind === 'group';
  const prefix = isGroup ? 'grp' : 'obj';
  const colCfg = isGroup ? target.grp.collectible : target.obj.collectible;
  const objMeshBadge = !isGroup && target.obj.tipo === 'Malla';

  const updateCollectible = (patch: Partial<ObjectCollectibleConfig>) => {
    const base = colCfg || normalizeCollectibleConfig({ kind: 'coin' })!;
    onSetCollectible({ ...base, ...patch });
  };

  return (
    <div
      data-testid={`${prefix}-collectible-panel`}
      className="p-2 rounded-lg border border-amber-500/35 bg-amber-50/45 dark:bg-amber-950/20 space-y-2"
    >
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1">
          <Coins className="w-3.5 h-3.5 shrink-0" />
          <span>{isGroup ? 'Grupo coleccionable' : 'Objeto coleccionable'}</span>
        </span>
        {colCfg && (
          <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
            {(colCfg.price ?? 0) > 0
              ? `🏷️ ${formatCollectiblePrice(
                  colCfg.price ?? 0,
                  colCfg.priceCurrency,
                  colCfg.priceVarName
                )}`
              : colCfg.kind === 'key'
              ? `🔑 ${colCfg.keyName || 'Llave'}`
              : `+${colCfg.points} pts`}
          </span>
        )}
      </div>

      <label className="flex items-center gap-2 text-xs cursor-pointer">
        <input
          type="checkbox"
          data-testid={`${prefix}-collectible-toggle`}
          disabled={blocked}
          checked={!!colCfg}
          onChange={(e) => {
            if (e.target.checked) {
              onSetCollectible(
                normalizeCollectibleConfig({ kind: isGroup ? 'custom' : 'coin' })
              );
            } else {
              onSetCollectible(null);
            }
          }}
          className="accent-amber-500"
        />
        <span>
          {isGroup
            ? 'Se recoge todo el grupo al tocar (gira y suma)'
            : 'Se recoge al tocar (gira y suma)'}
        </span>
      </label>

      {colCfg && (
        <div className="space-y-1.5 text-[11px]">
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block">
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Tipo
              </span>
              <select
                data-testid={`${prefix}-collectible-kind`}
                disabled={blocked}
                value={colCfg.kind}
                onChange={(e) => {
                  const nextKind = e.target.value as CollectibleKind;
                  const opt = COLLECTIBLE_KIND_OPTIONS.find(
                    (o) => o.value === nextKind
                  );
                  updateCollectible({
                    kind: nextKind,
                    points: opt?.defaultPoints ?? colCfg.points,
                    keyName:
                      nextKind === 'key'
                        ? colCfg.keyName || 'Llave'
                        : colCfg.keyName,
                    addToInventory: nextKind !== 'coin',
                  });
                }}
                className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
              >
                {COLLECTIBLE_KIND_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Puntos (+/-)
              </span>
              <input
                type="number"
                data-testid={`${prefix}-collectible-points`}
                disabled={blocked}
                min={-1000}
                max={10000}
                step={5}
                value={colCfg.points}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) {
                    updateCollectible({
                      points: Math.round(v),
                    });
                  }
                }}
                className="mt-0.5 w-full font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
              />
            </label>
          </div>

          {colCfg.kind === 'key' && (
            <label className="block">
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Nombre de llave (para abrir puertas)
              </span>
              <input
                type="text"
                data-testid={`${prefix}-collectible-keyname`}
                disabled={blocked}
                maxLength={48}
                value={colCfg.keyName}
                onChange={(e) =>
                  updateCollectible({
                    keyName: e.target.value,
                  })
                }
                placeholder="Ej: Llave dorada"
                className="mt-0.5 w-full px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
              />
            </label>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            <label className="block">
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Sumar a variable
              </span>
              <select
                disabled={blocked}
                value={colCfg.varName}
                onChange={(e) =>
                  updateCollectible({
                    varName: e.target.value,
                  })
                }
                className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
              >
                <option value="">(Ninguna)</option>
                {snapshot.playHud.variables.map((v) => (
                  <option key={v.id} value={v.name}>
                    {v.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Reaparece (s)
              </span>
              <input
                type="number"
                disabled={blocked}
                min={0}
                max={300}
                step={1}
                value={colCfg.respawnSec}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) {
                    updateCollectible({
                      respawnSec: Math.max(0, v),
                    });
                  }
                }}
                title="0 = solo se recoge una vez"
                className="mt-0.5 w-full font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
              />
            </label>
          </div>

          {colCfg.kind === 'key' ? (
            <div className="text-[10px] text-amber-700 dark:text-amber-300">
              Se guarda en el inventario del jugador y sirve para abrir puertas.
            </div>
          ) : (
            <label className="flex items-center gap-1.5 text-[10.5px] text-zinc-700 dark:text-zinc-300 cursor-pointer pt-0.5">
              <input
                type="checkbox"
                data-testid={`${prefix}-collectible-inventory`}
                disabled={blocked}
                checked={
                  typeof colCfg.addToInventory === 'boolean'
                    ? colCfg.addToInventory
                    : colCfg.kind !== 'coin'
                }
                onChange={(e) =>
                  updateCollectible({
                    addToInventory: e.target.checked,
                  })
                }
                className="accent-amber-500"
              />
              <span>Guardar en el inventario del jugador</span>
            </label>
          )}

          <div className="pt-1.5 border-t border-amber-500/20 space-y-1.5">
            <div className="grid grid-cols-2 gap-1.5">
              <label className="block">
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  Precio (0 = gratis)
                </span>
                <input
                  type="number"
                  data-testid={`${prefix}-collectible-price`}
                  disabled={blocked}
                  min={0}
                  max={100000}
                  step={5}
                  value={colCfg.price ?? 0}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (Number.isFinite(v)) {
                      updateCollectible({
                        price: Math.max(0, Math.round(v)),
                      });
                    }
                  }}
                  className="mt-0.5 w-full font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                />
              </label>
              <label className="block">
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  Pagar con
                </span>
                <select
                  data-testid={`${prefix}-collectible-currency`}
                  disabled={blocked || (colCfg.price ?? 0) <= 0}
                  value={colCfg.priceCurrency || 'points'}
                  onChange={(e) =>
                    updateCollectible({
                      priceCurrency: e.target.value as CollectibleCurrency,
                    })
                  }
                  className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] disabled:opacity-50"
                >
                  {COLLECTIBLE_CURRENCY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {(colCfg.price ?? 0) > 0 && colCfg.priceCurrency === 'var' && (
              <label className="block">
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  Variable de pago
                </span>
                <select
                  data-testid={`${prefix}-collectible-price-var`}
                  disabled={blocked}
                  value={
                    colCfg.priceVarName ||
                    snapshot.playHud.variables[0]?.name ||
                    ''
                  }
                  onChange={(e) =>
                    updateCollectible({
                      priceVarName: e.target.value,
                    })
                  }
                  className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                >
                  {snapshot.playHud.variables.length === 0 ? (
                    <option value="">(Creá una variable en Panel 4)</option>
                  ) : (
                    snapshot.playHud.variables.map((v) => (
                      <option key={v.id} value={v.name}>
                        {v.name}
                      </option>
                    ))
                  )}
                </select>
              </label>
            )}

            {(colCfg.price ?? 0) > 0 && (
              <label className="flex items-center gap-1.5 text-[10.5px] text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  data-testid={`${prefix}-collectible-buy-interact`}
                  disabled={blocked}
                  checked={colCfg.buyOnInteract !== false}
                  onChange={(e) =>
                    updateCollectible({
                      buyOnInteract: e.target.checked,
                    })
                  }
                  className="accent-amber-500"
                />
                <span>Comprar con tecla E (si no, al tocar)</span>
              </label>
            )}
          </div>

          {!isGroup && onReplaceObjMesh && (
            <div className="pt-1.5 border-t border-amber-500/20 space-y-1">
              <div className="flex items-center justify-between gap-1 text-[10px] text-zinc-500 dark:text-zinc-400">
                <span>Apariencia 3D del ítem</span>
                {objMeshBadge && (
                  <span
                    data-testid="obj-collectible-mesh-badge"
                    className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold"
                  >
                    Modelo .obj
                  </span>
                )}
              </div>
              <label
                data-testid="obj-collectible-upload-label"
                className={`w-full px-2 py-1.5 rounded-md border border-dashed text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
                  blocked
                    ? 'opacity-50 pointer-events-none border-zinc-400/40 bg-zinc-100/50 dark:bg-zinc-900/40 text-zinc-400'
                    : 'cursor-pointer border-amber-500/50 bg-white/75 dark:bg-zinc-900/75 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                }`}
              >
                <Upload className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>
                  {objMeshBadge
                    ? 'Cambiar modelo .obj (+ .mtl)'
                    : 'Cargar modelo .obj (+ .mtl)'}
                </span>
                <input
                  type="file"
                  data-testid="obj-collectible-upload-obj"
                  disabled={blocked}
                  accept=".obj,.mtl,.jpg,.jpeg,.png,.bmp,.webp"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      onReplaceObjMesh(e.target.files);
                    }
                    e.currentTarget.value = '';
                  }}
                />
              </label>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface MotionBehaviorPanelProps {
  target: BehaviorTarget;
  blocked: boolean;
  snapshot: EngineSnapshot;
  onSetMotionPreset: (presetId: string) => void;
  onSetMotion: (motion: ObjectMotionConfig | null) => void;
  onCaptureKeyframe: (slotId?: string) => void;
  onGoToKeyframe: (kfId: string) => void;
  onDeleteKeyframe: (kfId: string) => void;
  onTogglePreview: () => void;
  onSelectObjectByUid: (uid: number) => void;
  onSelectGroupById: (gid: number) => void;
}

export const MotionBehaviorPanel: React.FC<MotionBehaviorPanelProps> = ({
  target,
  blocked,
  snapshot,
  onSetMotionPreset,
  onSetMotion,
  onCaptureKeyframe,
  onGoToKeyframe,
  onDeleteKeyframe,
  onTogglePreview,
  onSelectObjectByUid,
  onSelectGroupById,
}) => {
  const isGroup = target.kind === 'group';
  const prefix = isGroup ? 'grp' : 'obj';
  const mot = isGroup ? target.grp.motion : target.obj.motion;
  const targetName = isGroup ? target.grp.nombre : target.obj.nombre;
  const basePos = isGroup ? target.grp.center : target.obj.p;
  const isTriggerZone = isGroup
    ? target.grp.isTriggerZone
    : target.obj.isTriggerZone;
  const isPreviewing = isGroup
    ? snapshot.motionPreviewGroupId === target.grp.id
    : snapshot.motionPreviewUid === target.obj.uid;

  const activePresetId =
    !mot || mot.mode === 'none'
      ? 'none'
      : mot.mode === 'keyframes'
      ? 'keyframes'
      : mot.mode === 'pendulum'
      ? 'pendulum'
      : mot.mode === 'rotate'
      ? mot.loop === 'loop'
        ? 'spin'
        : 'door_swing'
      : Math.abs(mot.delta?.z ?? 0) > Math.abs(mot.delta?.x ?? 0) &&
        mot.startMode === 'trigger'
      ? 'door_lift'
      : 'platform';

  const patchMotion = (patch: Partial<ObjectMotionConfig>) => {
    if (!mot) return;
    onSetMotion({ ...mot, ...patch });
  };

  const movingObjs = snapshot.objects.filter(
    (cand) => cand.motion && cand.motion.mode !== 'none'
  );
  const movingGroups = snapshot.groups.filter(
    (cand) => cand.motion && cand.motion.mode !== 'none'
  );
  const totalMoving = movingObjs.length + movingGroups.length;

  const destPos =
    mot?.mode === 'pingpong'
      ? {
          x: +(basePos.x + (mot.delta?.x ?? 0)).toFixed(3),
          y: +(basePos.y + (mot.delta?.y ?? 0)).toFixed(3),
          z: +(basePos.z + (mot.delta?.z ?? 0)).toFixed(3),
        }
      : null;

  return (
    <div
      data-testid={`${prefix}-motion-panel`}
      className="p-2 rounded-lg border border-violet-400/35 bg-violet-50/50 dark:bg-violet-950/20 space-y-2"
    >
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-[11px] font-semibold text-violet-700 dark:text-violet-300 flex items-center gap-1">
          <Film className="w-3.5 h-3.5 shrink-0" />
          <span>Movimiento (Plataforma / Puerta)</span>
        </span>
        {mot && mot.mode !== 'none' && (
          <button
            type="button"
            data-testid={`${prefix}-motion-preview-btn`}
            onClick={onTogglePreview}
            className={`px-1.5 py-0.5 rounded border text-[10.5px] font-semibold flex items-center gap-1 shrink-0 ${
              isPreviewing
                ? 'border-amber-400 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                : 'border-violet-400/60 bg-white dark:bg-zinc-900 hover:bg-violet-100 dark:hover:bg-violet-900/40 text-violet-700 dark:text-violet-300'
            }`}
          >
            {isPreviewing ? (
              <>
                <Square className="w-2.5 h-2.5 fill-current" />
                <span>Detener</span>
              </>
            ) : (
              <>
                <Play className="w-2.5 h-2.5 fill-current" />
                <span>Probar</span>
              </>
            )}
          </button>
        )}
      </div>

      <div
        data-testid={`${prefix}-motion-target-info`}
        className="px-2 py-1 rounded bg-white/85 dark:bg-zinc-900/80 border border-violet-300/50 dark:border-violet-800/60 text-[10.5px] flex flex-wrap items-center justify-between gap-1"
      >
        <span className="text-zinc-700 dark:text-zinc-200">
          {isGroup ? 'Grupo que se mueve:' : 'Objeto que se mueve:'}{' '}
          <strong className="text-violet-700 dark:text-violet-300">
            {isGroup ? `📦 «${targetName}»` : `«${targetName}»`}
          </strong>
        </span>
        <span className="font-mono-num text-[10px] text-zinc-500 dark:text-zinc-400">
          Base: ({fmt(basePos.x, 2)}; {fmt(basePos.y, 2)}; {fmt(basePos.z, 2)}) m
        </span>
      </div>

      {isTriggerZone && (
        <div className="px-2 py-1 rounded border border-amber-400/50 bg-amber-50/70 dark:bg-amber-950/30 text-[10.5px] text-amber-800 dark:text-amber-200 leading-snug">
          Estás seleccionando una zona sensor invisible. Para mover una puerta o plataforma, elegila en el disparador o seleccionala en la escena.
        </div>
      )}

      {totalMoving > 0 && (
        <div className="space-y-1">
          <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
            Elementos que se mueven ({totalMoving}):
          </span>
          <div className="flex flex-wrap gap-1">
            {movingGroups.map((cand) => {
              const isCur = isGroup && cand.id === target.grp.id;
              return (
                <button
                  key={`g-${cand.id}`}
                  type="button"
                  onClick={() => onSelectGroupById(cand.id)}
                  className={`px-1.5 py-0.5 rounded border text-[10px] font-medium transition-colors ${
                    isCur
                      ? 'border-violet-500 bg-violet-600 text-white'
                      : 'border-violet-300/70 dark:border-violet-700 bg-white dark:bg-zinc-900 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/40'
                  }`}
                >
                  📦 {cand.nombre}
                </button>
              );
            })}
            {movingObjs.map((cand) => {
              const isCur = !isGroup && cand.uid === target.obj.uid;
              return (
                <button
                  key={cand.id}
                  type="button"
                  onClick={() => onSelectObjectByUid(cand.uid)}
                  className={`px-1.5 py-0.5 rounded border text-[10px] font-medium transition-colors ${
                    isCur
                      ? 'border-violet-500 bg-violet-600 text-white'
                      : 'border-violet-300/70 dark:border-violet-700 bg-white dark:bg-zinc-900 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/40'
                  }`}
                >
                  {cand.nombre}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <select
        data-testid={`${prefix}-motion-preset-select`}
        disabled={blocked}
        value={activePresetId}
        onChange={(e) => onSetMotionPreset(e.target.value)}
        className="w-full px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs disabled:opacity-50"
      >
        {OBJECT_MOTION_PRESETS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label} — {p.desc}
          </option>
        ))}
      </select>

      {mot && mot.mode !== 'none' && (
        <div className="space-y-1.5 pt-1 border-t border-violet-300/40 dark:border-violet-800/50 text-[11px]">
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block">
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Inicio al jugar
              </span>
              <select
                value={mot.startMode}
                onChange={(e) =>
                  patchMotion({
                    startMode: e.target.value as ObjectMotionStartMode,
                  })
                }
                className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
              >
                <option value="auto">Automático</option>
                <option value="trigger">Por disparador</option>
              </select>
            </label>
            {mot.mode !== 'pendulum' && (
              <label className="block">
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  Repetición
                </span>
                <select
                  value={mot.loop}
                  onChange={(e) =>
                    patchMotion({
                      loop: e.target.value as ObjectMotionLoop,
                    })
                  }
                  className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                >
                  <option value="pingpong">Ida y vuelta</option>
                  <option value="loop">Continuo</option>
                  <option value="once">Una vez</option>
                </select>
              </label>
            )}
          </div>

          {mot.mode === 'pingpong' && destPos && (
            <>
              <div className="text-[10px] font-medium text-violet-700 dark:text-violet-300">
                Nueva posición destino de «{targetName}» (m)
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['x', 'y', 'z'] as const).map((ax) => (
                  <label key={`dest-${ax}`} className="flex items-center gap-1">
                    <span className="text-[10px] text-zinc-500 uppercase">
                      {ax}=
                    </span>
                    <input
                      type="number"
                      data-testid={`${prefix}-motion-dest-${ax}`}
                      step={0.25}
                      value={destPos[ax]}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isFinite(val)) return;
                        patchMotion({
                          delta: {
                            x: mot.delta?.x ?? 0,
                            y: mot.delta?.y ?? 0,
                            z: mot.delta?.z ?? 0,
                            [ax]: +(val - basePos[ax]).toFixed(4),
                          },
                        });
                      }}
                      className="w-full min-w-0 font-mono-num px-1 py-0.5 rounded border border-violet-300 dark:border-violet-700 bg-white dark:bg-zinc-900 text-[11px]"
                    />
                  </label>
                ))}
              </div>

              <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Desplazamiento relativo (m)
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['x', 'y', 'z'] as const).map((ax) => (
                  <label key={ax} className="flex items-center gap-1">
                    <span className="text-[10px] text-zinc-500 uppercase">
                      Δ{ax}
                    </span>
                    <input
                      type="number"
                      step={0.25}
                      value={mot.delta?.[ax] ?? 0}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isFinite(val)) return;
                        patchMotion({
                          delta: {
                            x: mot.delta?.x ?? 0,
                            y: mot.delta?.y ?? 0,
                            z: mot.delta?.z ?? 0,
                            [ax]: val,
                          },
                        });
                      }}
                      className="w-full min-w-0 font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                    />
                  </label>
                ))}
              </div>
            </>
          )}

          {(mot.mode === 'rotate' || mot.mode === 'pendulum') && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                <label className="block">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    Eje de giro
                  </span>
                  <select
                    value={mot.rotAxis || 'z'}
                    onChange={(e) =>
                      patchMotion({
                        rotAxis: e.target.value as ObjectMotionAxis,
                      })
                    }
                    className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                  >
                    <option value="z">Vertical (Z)</option>
                    <option value="x">Horizontal (X)</option>
                    <option value="y">Profundidad (Y)</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    {mot.mode === 'rotate' && mot.loop === 'loop'
                      ? 'Vel. (°/s)'
                      : 'Ángulo (°)'}
                  </span>
                  <input
                    type="number"
                    step={5}
                    value={mot.rotAngleDeg ?? 90}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) {
                        patchMotion({ rotAngleDeg: val });
                      }
                    }}
                    className="mt-0.5 w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                  />
                </label>
              </div>

              {mot.mode === 'rotate' ? (
                <label className="block">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    Bisagra / Pivote
                  </span>
                  <select
                    value={mot.pivot || 'center'}
                    onChange={(e) =>
                      patchMotion({
                        pivot: e.target.value as ObjectMotionPivot,
                      })
                    }
                    className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                  >
                    <option value="center">Centro</option>
                    <option value="minX">Borde izquierdo (-X)</option>
                    <option value="maxX">Borde derecho (+X)</option>
                    <option value="minY">Borde frontal (-Y)</option>
                    <option value="maxY">Borde fondo (+Y)</option>
                    <option value="top">Punto superior</option>
                  </select>
                </label>
              ) : (
                <label className="block">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    Largo de cuerda superior (m)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={12}
                    step={0.2}
                    value={mot.pendulumLength ?? 1}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) {
                        patchMotion({ pendulumLength: Math.max(0, val) });
                      }
                    }}
                    className="mt-0.5 w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                  />
                </label>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            <label className="block">
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Duración (s)
              </span>
              <input
                type="number"
                min={0.2}
                max={60}
                step={0.2}
                value={mot.durationSec}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val) && val >= 0.2) {
                    patchMotion({ durationSec: val });
                  }
                }}
                className="mt-0.5 w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
              />
            </label>
            {(mot.mode === 'pingpong' ||
              (mot.mode === 'rotate' && mot.loop === 'pingpong')) && (
              <label className="block">
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  Pausa en extremos (s)
                </span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  step={0.1}
                  value={mot.pauseSec ?? 0.25}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (Number.isFinite(val) && val >= 0) {
                      patchMotion({ pauseSec: val });
                    }
                  }}
                  className="mt-0.5 w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                />
              </label>
            )}
          </div>

          {mot.mode === 'keyframes' && (
            <div className="space-y-1.5 pt-1 border-t border-violet-300/30 dark:border-violet-800/40">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10.5px] font-medium text-violet-700 dark:text-violet-300">
                  Poses grabadas ({mot.keyframes?.length ?? 0}/12)
                </span>
                <button
                  type="button"
                  data-testid={`${prefix}-kf-capture-btn`}
                  disabled={blocked || (mot.keyframes?.length ?? 0) >= 12}
                  onClick={() => onCaptureKeyframe()}
                  className="px-1.5 py-0.5 rounded border border-violet-400/70 bg-violet-600 hover:bg-violet-500 text-white text-[10.5px] font-medium flex items-center gap-0.5 disabled:opacity-40"
                >
                  <Plus className="w-3 h-3" />
                  <span>Capturar pose</span>
                </button>
              </div>
              <div className="space-y-1 max-h-36 overflow-y-auto pr-0.5">
                {(mot.keyframes || []).map((kf) => (
                  <div
                    key={kf.id}
                    data-testid={`${prefix}-kf-item`}
                    className="flex items-center justify-between gap-1 px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px]"
                  >
                    <div className="min-w-0 flex items-center gap-1">
                      <span className="w-4 h-4 rounded bg-violet-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {kf.id}
                      </span>
                      <span className="truncate font-mono-num text-zinc-600 dark:text-zinc-300">
                        ({fmt(kf.p.x, 1)};{fmt(kf.p.y, 1)};{fmt(kf.p.z, 1)})
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onGoToKeyframe(kf.id)}
                        title={
                          isGroup
                            ? 'Mover grupo a esta pose'
                            : 'Mover objeto a esta pose'
                        }
                        className="px-1 py-0.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sky-600 dark:text-sky-400 font-medium"
                      >
                        Ir
                      </button>
                      <button
                        type="button"
                        onClick={() => onCaptureKeyframe(kf.id)}
                        title="Sobrescribir con pose actual"
                        className="px-1 py-0.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                      >
                        Fijar
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteKeyframe(kf.id)}
                        title="Eliminar pose"
                        className="p-0.5 rounded hover:bg-red-50 dark:hover:bg-red-950/50 text-zinc-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface ResolvedTriggerTarget {
  isSelf: boolean;
  kind: 'obj' | 'group';
  uid?: number;
  groupId?: number;
  nombre: string;
  p: Vec3;
  motion: ObjectMotionConfig | null;
}

interface TriggersBehaviorPanelProps {
  target: BehaviorTarget;
  blocked: boolean;
  snapshot: EngineSnapshot;
  onSetTriggerZone: (enabled: boolean) => void;
  onSetTriggers: (rules: ObjectTriggerRule[]) => void;
  onSelectObjectByUid: (uid: number) => void;
  onSelectGroupById: (gid: number) => void;
}

export const TriggersBehaviorPanel: React.FC<TriggersBehaviorPanelProps> = ({
  target,
  blocked,
  snapshot,
  onSetTriggerZone,
  onSetTriggers,
  onSelectObjectByUid,
  onSelectGroupById,
}) => {
  const [customKeyRuleIds, setCustomKeyRuleIds] = useState<
    Record<string, boolean>
  >({});

  const isGroup = target.kind === 'group';
  const prefix = isGroup ? 'grp' : 'obj';
  const selfId = isGroup ? `group:${target.grp.id}` : target.obj.id;
  const selfName = isGroup ? `📦 ${target.grp.nombre}` : target.obj.nombre;
  const isTriggerZone = isGroup
    ? target.grp.isTriggerZone
    : !!target.obj.isTriggerZone;
  const rules = isGroup ? target.grp.triggers || [] : target.obj.triggers || [];
  const datalistId = `${prefix}-play-hud-vars-datalist`;

  const targetObjs = snapshot.objects.filter(
    (cand) =>
      cand.tipo !== 'Punto' &&
      cand.tipo !== 'Segmento' &&
      cand.id !== selfId
  );
  const targetGroups = snapshot.groups.filter(
    (cand) => `group:${cand.id}` !== selfId
  );

  const resolveTarget = (
    targetObjId: string | null | undefined
  ): ResolvedTriggerTarget => {
    if (targetObjId && targetObjId.startsWith('group:')) {
      const gid = Number(targetObjId.slice(6));
      const foundGroup = snapshot.groups.find((g) => g.id === gid);
      if (foundGroup) {
        return {
          isSelf: isGroup && foundGroup.id === target.grp.id,
          kind: 'group',
          groupId: foundGroup.id,
          nombre: `📦 ${foundGroup.nombre}`,
          p: foundGroup.center,
          motion: foundGroup.motion,
        };
      }
    } else if (targetObjId) {
      const foundObj = snapshot.objects.find((x) => x.id === targetObjId);
      if (foundObj) {
        return {
          isSelf: !isGroup && foundObj.id === target.obj.id,
          kind: 'obj',
          uid: foundObj.uid,
          nombre: foundObj.nombre,
          p: foundObj.p,
          motion: foundObj.motion,
        };
      }
    }
    return isGroup
      ? {
          isSelf: true,
          kind: 'group',
          groupId: target.grp.id,
          nombre: `📦 ${target.grp.nombre}`,
          p: target.grp.center,
          motion: target.grp.motion,
        }
      : {
          isSelf: true,
          kind: 'obj',
          uid: target.obj.uid,
          nombre: target.obj.nombre,
          p: target.obj.p,
          motion: target.obj.motion,
        };
  };

  const sceneKeyEntries = [
    ...snapshot.groups
      .filter((cand) => cand.collectible?.kind === 'key')
      .map((cand) => ({
        id: `group:${cand.id}`,
        nombre: `📦 ${cand.nombre}`,
        keyName:
          (cand.collectible?.keyName || cand.nombre || 'Llave').trim() ||
          'Llave',
      })),
    ...snapshot.objects
      .filter((cand) => cand.collectible?.kind === 'key')
      .map((cand) => ({
        id: cand.id,
        nombre: cand.nombre,
        keyName:
          (cand.collectible?.keyName || cand.nombre || 'Llave').trim() ||
          'Llave',
      })),
  ];

  const clipboardCount = useSyncExternalStore(
    subscribeTriggerClipboard,
    getTriggerClipboardCount,
    () => 0
  );
  const [copiedFlash, setCopiedFlash] = useState(false);

  const updateRule = (idx: number, patch: Partial<ObjectTriggerRule>) => {
    const next = rules.map((r, i) => (i === idx ? { ...r, ...patch } : r));
    onSetTriggers(next);
  };
  const duplicateRule = (idx: number) => {
    const src = rules[idx];
    if (!src || rules.length >= 20) return;
    const [cloned] = cloneObjectTriggers([src], true);
    const next = [...rules.slice(0, idx + 1), cloned, ...rules.slice(idx + 1)];
    onSetTriggers(next);
  };
  const copyAllRules = () => {
    if (!rules.length) return;
    setTriggerClipboard(rules);
    setCopiedFlash(true);
    window.setTimeout(() => setCopiedFlash(false), 1200);
  };
  const pasteRules = () => {
    const clip = getTriggerClipboard();
    if (!clip.length || rules.length >= 20) return;
    const room = Math.max(0, 20 - rules.length);
    const pasted = cloneObjectTriggers(clip.slice(0, room), true);
    onSetTriggers([...rules, ...pasted]);
  };
  const removeRule = (idx: number) => {
    onSetTriggers(rules.filter((_, i) => i !== idx));
  };
  const addRule = () => {
    onSetTriggers([...rules, makeDefaultTriggerRule('message')]);
  };
  const addObjectDropRule = () => {
    const rule = makeDefaultTriggerRule('give_item');
    rule.event = 'object_enter';
    rule.once = true;
    rule.consumeObject = true;
    rule.rewardItemKind = 'key';
    rule.rewardItemName = 'Premio especial';
    rule.rewardItemPoints = 50;
    onSetTriggers([...rules, rule]);
  };

  const candidateDropObjs = [
    ...snapshot.groups
      .filter((g) => !g.isTriggerZone && !(isGroup && g.id === target.grp.id))
      .map((g) => ({
        ref: `group:${g.id}`,
        label: `📦 ${g.nombre}`,
      })),
    ...snapshot.objects
      .filter(
        (cand) =>
          cand.tipo !== 'Punto' &&
          cand.tipo !== 'Segmento' &&
          !cand.isTriggerZone &&
          !cand.npc?.enabled &&
          !(isGroup ? false : cand.id === target.obj.id)
      )
      .map((cand) => ({
        ref: cand.id,
        label: cand.collectible?.keyName
          ? `${cand.nombre} (${cand.collectible.keyName})`
          : cand.nombre,
      })),
  ];

  return (
    <div
      data-testid={`${prefix}-triggers-panel`}
      className="p-2 rounded-lg border border-cyan-500/35 bg-cyan-50/45 dark:bg-cyan-950/20 space-y-2"
    >
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 flex items-center gap-1">
          <Zap className="w-3.5 h-3.5 shrink-0" />
          <span>Disparadores y Acciones</span>
        </span>
        {rules.length > 0 && (
          <span className="text-[10px] font-mono-num text-cyan-600 dark:text-cyan-400 font-semibold">
            {rules.length} regla{rules.length > 1 ? 's' : ''}
          </span>
        )}
      </div>

      <label
        className="flex items-center gap-2 text-xs cursor-pointer"
        title="En el Editor se ve traslúcido; en Modo Jugar es invisible y atravesable como sensor"
      >
        <input
          type="checkbox"
          data-testid={`${prefix}-trigger-zone-toggle`}
          disabled={blocked}
          checked={!!isTriggerZone}
          onChange={(e) => onSetTriggerZone(e.target.checked)}
          className="accent-cyan-500"
        />
        <span>Zona invisible al jugar (sensor)</span>
      </label>

      <div className="space-y-1">
        <button
          type="button"
          data-testid={`${prefix === 'grp' ? 'grp-' : ''}add-trigger-rule-btn`}
          disabled={blocked || rules.length >= 20}
          onClick={addRule}
          className="w-full px-2 py-1.5 rounded border border-cyan-400/70 bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-semibold flex items-center justify-center gap-1 disabled:opacity-40"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Agregar regla (Cuando → Acción)</span>
        </button>
        <button
          type="button"
          data-testid={`${prefix === 'grp' ? 'grp-' : ''}add-object-drop-rule-btn`}
          disabled={blocked || rules.length >= 20}
          onClick={addObjectDropRule}
          className="w-full px-2 py-1 rounded border border-amber-400/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-200 text-[10.5px] font-medium flex items-center justify-center gap-1 disabled:opacity-40"
          title="Crea una regla que se activa al empujar (F) o soltar de la mochila (Q) un objeto dentro de esta zona"
        >
          <Plus className="w-3 h-3" />
          <span>Al poner objeto adentro → Premio</span>
        </button>
        {(rules.length > 0 || clipboardCount > 0) && (
          <div className="flex gap-1 pt-0.5">
            {rules.length > 0 && (
              <button
                type="button"
                data-testid={`${prefix}-copy-triggers-btn`}
                onClick={copyAllRules}
                title="Copiar todos los disparadores para pegarlos en otro objeto o grupo"
                className="flex-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/70 hover:border-cyan-400 text-[10.5px] font-medium text-zinc-700 dark:text-zinc-200 flex items-center justify-center gap-1"
              >
                {copiedFlash ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">Copiados</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-cyan-500" />
                    <span>Copiar ({rules.length})</span>
                  </>
                )}
              </button>
            )}
            {clipboardCount > 0 && (
              <button
                type="button"
                data-testid={`${prefix}-paste-triggers-btn`}
                disabled={blocked || rules.length >= 20}
                onClick={pasteRules}
                title="Pegar los disparadores copiados en este objeto o grupo"
                className="flex-1 px-2 py-1 rounded border border-cyan-400/70 bg-cyan-500/15 hover:bg-cyan-500/25 text-[10.5px] font-semibold text-cyan-800 dark:text-cyan-200 flex items-center justify-center gap-1 disabled:opacity-40"
              >
                <ClipboardPaste className="w-3 h-3" />
                <span>Pegar ({clipboardCount})</span>
              </button>
            )}
          </div>
        )}
      </div>

      {rules.length > 0 && (
        <div className="space-y-2">
          {rules.map((r, idx) => (
            <div
              key={r.id}
              data-testid={`${prefix === 'grp' ? 'grp-' : ''}trigger-rule-card`}
              className="p-2 rounded border border-zinc-200 dark:border-zinc-700/80 bg-white/90 dark:bg-zinc-900/90 space-y-1.5 text-[11px]"
            >
              <div className="flex items-center justify-between gap-1">
                <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-zinc-700 dark:text-zinc-200">
                  <input
                    type="checkbox"
                    checked={r.enabled !== false}
                    onChange={(e) =>
                      updateRule(idx, { enabled: e.target.checked })
                    }
                    className="accent-cyan-500"
                  />
                  <span>Regla #{idx + 1}</span>
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1 text-[10.5px] text-zinc-600 dark:text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!r.once}
                      onChange={(e) =>
                        updateRule(idx, { once: e.target.checked })
                      }
                      className="accent-cyan-500"
                    />
                    <span>Solo 1 vez</span>
                  </label>
                  <button
                    type="button"
                    data-testid={`${prefix}-duplicate-trigger-btn-${idx}`}
                    disabled={blocked || rules.length >= 20}
                    onClick={() => duplicateRule(idx)}
                    title="Duplicar esta regla"
                    className="p-0.5 rounded text-zinc-400 hover:text-cyan-500 disabled:opacity-40"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRule(idx)}
                    title="Quitar regla"
                    className="p-0.5 rounded text-zinc-400 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block">
                  <span className="text-[10px] font-semibold uppercase text-cyan-700 dark:text-cyan-400">
                    Cuando…
                  </span>
                  <select
                    data-testid="trigger-event-select"
                    value={r.event}
                    onChange={(e) =>
                      updateRule(idx, {
                        event: e.target.value as TriggerEventKind,
                      })
                    }
                    className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                  >
                    {TRIGGER_EVENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[10px] font-semibold uppercase text-amber-600 dark:text-amber-400">
                    Entonces…
                  </span>
                  <select
                    data-testid="trigger-action-select"
                    value={r.action}
                    onChange={(e) => {
                      const nextAct = e.target.value as TriggerActionKind;
                      if (nextAct === 'move_toggle') {
                        const resolved = resolveTarget(r.targetObjId);
                        const hasMot = !!(
                          resolved.motion && resolved.motion.mode !== 'none'
                        );
                        updateRule(idx, {
                          action: nextAct,
                          moveMode:
                            r.moveMode || (hasMot ? 'motion' : 'to_pos'),
                          movePos: r.movePos ?? {
                            x: +resolved.p.x.toFixed(3),
                            y: +resolved.p.y.toFixed(3),
                            z: +(resolved.p.z + 2).toFixed(3),
                          },
                          moveDurationSec: r.moveDurationSec ?? 0.9,
                        });
                      } else {
                        updateRule(idx, { action: nextAct });
                      }
                    }}
                    className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                  >
                    {TRIGGER_ACTION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[10px] font-semibold uppercase text-emerald-600 dark:text-emerald-400">
                    Requisito opcional…
                  </span>
                  <select
                    data-testid="trigger-condition-select"
                    value={r.conditionKind || 'none'}
                    onChange={(e) => {
                      const nextCond = e.target.value as TriggerConditionKind;
                      updateRule(idx, {
                        conditionKind: nextCond,
                        ...(nextCond === 'has_key' &&
                        r.conditionKeyName === undefined
                          ? { conditionKeyName: '' }
                          : {}),
                      });
                    }}
                    className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                  >
                    {TRIGGER_CONDITION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {(r.event === 'object_enter' || r.event === 'object_exit') && (
                <div className="p-1.5 rounded border border-cyan-400/45 bg-cyan-50/60 dark:bg-cyan-950/25 space-y-1.5 text-[10.5px]">
                  <label className="block">
                    <span className="text-[10px] font-medium text-cyan-800 dark:text-cyan-200">
                      Objeto que activa la zona
                    </span>
                    <select
                      data-testid="trigger-required-obj-select"
                      value={
                        r.requiredObjectRef
                          ? r.requiredObjectRef
                          : (r.requiredObjectName || '').trim()
                          ? '__name__'
                          : ''
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__name__') {
                          updateRule(idx, {
                            requiredObjectRef: null,
                            requiredObjectName:
                              r.requiredObjectName?.trim() || 'Llave',
                          });
                        } else if (!val) {
                          updateRule(idx, {
                            requiredObjectRef: null,
                            requiredObjectName: '',
                          });
                        } else {
                          updateRule(idx, {
                            requiredObjectRef: val,
                            requiredObjectName: '',
                          });
                        }
                      }}
                      className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px]"
                    >
                      <option value="">Cualquier objeto</option>
                      {candidateDropObjs.map((cand) => (
                        <option key={cand.ref} value={cand.ref}>
                          {cand.label}
                        </option>
                      ))}
                      <option value="__name__">Por nombre exacto…</option>
                    </select>
                  </label>
                  {!r.requiredObjectRef &&
                    (r.requiredObjectName || '').trim() !== '' && (
                      <input
                        type="text"
                        data-testid="trigger-required-obj-name-input"
                        maxLength={64}
                        value={r.requiredObjectName || ''}
                        onChange={(e) =>
                          updateRule(idx, { requiredObjectName: e.target.value })
                        }
                        placeholder="Nombre del objeto o llave…"
                        className="w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px]"
                      />
                    )}
                  {r.event === 'object_enter' && (
                    <label className="flex items-center gap-1.5 cursor-pointer text-[10.5px]">
                      <input
                        type="checkbox"
                        data-testid="trigger-consume-obj-checkbox"
                        checked={!!r.consumeObject}
                        onChange={(e) =>
                          updateRule(idx, { consumeObject: e.target.checked })
                        }
                        className="accent-cyan-500"
                      />
                      <span>Retirar / consumir el objeto al colocarlo</span>
                    </label>
                  )}
                  <div className="text-[9.5px] text-cyan-800/90 dark:text-cyan-200/80 leading-snug">
                    Funciona si el jugador empuja un objeto físico (<b>F</b>) o saca uno de su mochila (<b>Q</b>) adentro.
                  </div>
                </div>
              )}

              {r.event === 'purchase' &&
                !((isGroup ? target.grp.collectible?.price : target.obj.collectible?.price) ?? 0) && (
                  <div className="p-1.5 rounded border border-amber-400/45 bg-amber-50/70 dark:bg-amber-950/25 text-[10px] text-amber-800 dark:text-amber-200 leading-snug">
                    Tip: activá <b>«{isGroup ? 'Grupo coleccionable' : 'Objeto coleccionable'}»</b> arriba con <b>Precio &gt; 0</b> para que este objeto pueda comprarse al jugar.
                  </div>
                )}

              {r.conditionKind === 'is_unlocked' && (
                <div className="p-1.5 rounded border border-emerald-400/45 bg-emerald-50/60 dark:bg-emerald-950/25 text-[10px] text-emerald-800 dark:text-emerald-200 leading-snug">
                  Se bloquea hasta que <b>«{selfName}»</b> sea comprado o habilitado con «Habilitar para manejar / utilizar».
                </div>
              )}

              {r.conditionKind === 'has_key' &&
                (() => {
                  const curKey = (r.conditionKeyName || '').trim();
                  const matchedSceneKey = sceneKeyEntries.find(
                    (k) =>
                      k.keyName.toLowerCase() === curKey.toLowerCase() ||
                      k.nombre.toLowerCase() === curKey.toLowerCase()
                  );
                  const isCustom =
                    !!customKeyRuleIds[r.id] ||
                    (curKey !== '' && !matchedSceneKey);
                  const selectVal = isCustom
                    ? '__custom__'
                    : matchedSceneKey
                    ? matchedSceneKey.keyName
                    : '';
                  return (
                    <div className="p-1.5 rounded border border-amber-400/40 bg-amber-50/50 dark:bg-amber-950/20 space-y-1">
                      <label className="block">
                        <span className="text-[10px] text-amber-800 dark:text-amber-200">
                          Llave requerida
                        </span>
                        <select
                          data-testid="trigger-condition-key-select"
                          value={selectVal}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (v === '__custom__') {
                              setCustomKeyRuleIds((prev) => ({
                                ...prev,
                                [r.id]: true,
                              }));
                              if (!curKey) {
                                updateRule(idx, {
                                  conditionKeyName: 'Llave especial',
                                });
                              }
                            } else {
                              setCustomKeyRuleIds((prev) => ({
                                ...prev,
                                [r.id]: false,
                              }));
                              updateRule(idx, {
                                conditionKeyName: v,
                              });
                            }
                          }}
                          className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                        >
                          <option value="">Cualquier llave recogida</option>
                          {sceneKeyEntries.map((k) => (
                            <option key={k.id} value={k.keyName}>
                              🔑 {k.keyName}
                              {k.keyName !== k.nombre ? ` (${k.nombre})` : ''}
                            </option>
                          ))}
                          <option value="__custom__">
                            Otro nombre específico…
                          </option>
                        </select>
                      </label>
                      {isCustom && (
                        <input
                          type="text"
                          data-testid="trigger-condition-key-input"
                          maxLength={48}
                          value={r.conditionKeyName ?? ''}
                          onChange={(e) =>
                            updateRule(idx, {
                              conditionKeyName: e.target.value,
                            })
                          }
                          placeholder="Nombre exacto de la llave…"
                          className="w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                        />
                      )}
                      {sceneKeyEntries.length === 0 && (
                        <div className="text-[10px] text-amber-700 dark:text-amber-300">
                          Tip: agregá al menos una llave con «+ Llave» para recogerla al jugar.
                        </div>
                      )}
                      <label className="flex items-center gap-1.5 text-[10.5px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!!r.consumeKey}
                          onChange={(e) =>
                            updateRule(idx, {
                              consumeKey: e.target.checked,
                            })
                          }
                          className="accent-amber-500"
                        />
                        <span>Consumir llave al usar</span>
                      </label>
                    </div>
                  );
                })()}

              {r.conditionKind === 'min_score' && (
                <label className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] text-zinc-600 dark:text-zinc-300">
                    Puntaje mínimo
                  </span>
                  <input
                    type="number"
                    value={r.conditionValue ?? 10}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) {
                        updateRule(idx, {
                          conditionValue: Math.round(v),
                        });
                      }
                    }}
                    className="w-20 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                  />
                </label>
              )}

              {r.conditionKind === 'var_gte' && (
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    list={datalistId}
                    maxLength={48}
                    value={r.conditionVarName ?? ''}
                    onChange={(e) =>
                      updateRule(idx, {
                        conditionVarName: e.target.value,
                      })
                    }
                    placeholder="Variable…"
                    className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                  />
                  <input
                    type="number"
                    value={r.conditionValue ?? 1}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) {
                        updateRule(idx, {
                          conditionValue: v,
                        });
                      }
                    }}
                    title="Valor mínimo"
                    className="font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                  />
                </div>
              )}

              {r.action === 'message' && (
                <div className="space-y-1">
                  <input
                    type="text"
                    data-testid="trigger-message-input"
                    maxLength={180}
                    value={r.messageText ?? ''}
                    onChange={(e) =>
                      updateRule(idx, { messageText: e.target.value })
                    }
                    placeholder="Mensaje en pantalla…"
                    className="w-full px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                  />
                  <select
                    value={r.messageTone || 'info'}
                    onChange={(e) =>
                      updateRule(idx, {
                        messageTone: e.target.value as
                          | 'info'
                          | 'success'
                          | 'warning'
                          | 'error',
                      })
                    }
                    className="w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[10.5px]"
                  >
                    <option value="info">Estilo: Informativo (celeste)</option>
                    <option value="success">Estilo: Logro / Positivo (verde)</option>
                    <option value="warning">Estilo: Aviso (ámbar)</option>
                    <option value="error">Estilo: Alerta / Peligro (rojo)</option>
                  </select>
                </div>
              )}

              {r.action === 'add_score' && (
                <label className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] text-zinc-600 dark:text-zinc-300">
                    Puntos (+/-)
                  </span>
                  <input
                    type="number"
                    data-testid="trigger-points-input"
                    step={5}
                    min={-1000}
                    max={1000}
                    value={r.points ?? 10}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) {
                        updateRule(idx, { points: Math.round(v) });
                      }
                    }}
                    className="w-24 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                  />
                </label>
              )}

              {r.action === 'give_item' && (
                <div className="p-1.5 rounded border border-amber-400/45 bg-amber-50/55 dark:bg-amber-950/20 space-y-1.5 text-[10.5px]">
                  <label className="block">
                    <span className="text-[10px] text-amber-800 dark:text-amber-200">
                      Nombre del premio
                    </span>
                    <input
                      type="text"
                      data-testid="trigger-reward-name-input"
                      maxLength={64}
                      value={r.rewardItemName ?? ''}
                      onChange={(e) =>
                        updateRule(idx, { rewardItemName: e.target.value })
                      }
                      placeholder="Ej: Llave dorada / Trofeo"
                      className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-1">
                    <label className="block">
                      <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                        Tipo
                      </span>
                      <select
                        data-testid="trigger-reward-kind-select"
                        value={r.rewardItemKind || 'key'}
                        onChange={(e) =>
                          updateRule(idx, {
                            rewardItemKind: e.target.value as CollectibleKind,
                          })
                        }
                        className="mt-0.5 w-full px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px]"
                      >
                        {COLLECTIBLE_KIND_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                        Puntos extra
                      </span>
                      <input
                        type="number"
                        data-testid="trigger-reward-points-input"
                        step={5}
                        min={-1000}
                        max={1000}
                        value={r.rewardItemPoints ?? 0}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) {
                            updateRule(idx, { rewardItemPoints: Math.round(v) });
                          }
                        }}
                        className="mt-0.5 w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px]"
                      />
                    </label>
                  </div>
                </div>
              )}

              {r.action === 'complete_quest' && (
                <div className="p-1.5 rounded border border-emerald-400/45 bg-emerald-50/55 dark:bg-emerald-950/20 space-y-1 text-[10.5px]">
                  <label className="block">
                    <span className="text-[10px] text-emerald-800 dark:text-emerald-200 font-medium">
                      Misión a completar
                    </span>
                    {(snapshot.playHud.quests || []).length === 0 ? (
                      <p className="mt-0.5 text-[10px] text-amber-700 dark:text-amber-300">
                        Creá al menos una misión en «Misiones y objetivos» o en el botón Reglas.
                      </p>
                    ) : (
                      <select
                        data-testid="trigger-quest-select"
                        value={r.questId ?? ''}
                        onChange={(e) =>
                          updateRule(idx, {
                            questId: e.target.value || undefined,
                          })
                        }
                        className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px]"
                      >
                        <option value="">Primera misión pendiente</option>
                        {(snapshot.playHud.quests || []).map((q) => (
                          <option key={q.id} value={q.id}>
                            {q.title || 'Misión sin título'}
                          </option>
                        ))}
                      </select>
                    )}
                  </label>
                </div>
              )}

              {r.action === 'play_cinematic' && (
                <div className="p-1.5 rounded border border-sky-400/45 bg-sky-50/55 dark:bg-sky-950/20 space-y-1.5 text-[10.5px]">
                  {snapshot.keyframes.length === 0 ? (
                    <p className="text-[10px] text-amber-700 dark:text-amber-300">
                      Guardá al menos 1 vista en «Keyframes de cámara» (panel derecho) con su texto de historia.
                    </p>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="block">
                          <span className="text-[10px] text-sky-800 dark:text-sky-200 font-medium">
                            Desde vista
                          </span>
                          <select
                            data-testid="trigger-cinematic-start-select"
                            value={r.cinematicStartId ?? ''}
                            onChange={(e) =>
                              updateRule(idx, {
                                cinematicStartId: e.target.value || undefined,
                              })
                            }
                            className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px]"
                          >
                            <option value="">Primera ({snapshot.keyframes[0].id})</option>
                            {snapshot.keyframes.map((kf) => (
                              <option key={kf.id} value={kf.id}>
                                {kf.id} · {kf.label || `Vista ${kf.id}`}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block">
                          <span className="text-[10px] text-sky-800 dark:text-sky-200 font-medium">
                            Hasta vista
                          </span>
                          <select
                            data-testid="trigger-cinematic-end-select"
                            value={r.cinematicEndId ?? ''}
                            onChange={(e) =>
                              updateRule(idx, {
                                cinematicEndId: e.target.value || undefined,
                              })
                            }
                            className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px]"
                          >
                            <option value="">
                              Última ({snapshot.keyframes[snapshot.keyframes.length - 1].id})
                            </option>
                            {snapshot.keyframes.map((kf) => (
                              <option key={kf.id} value={kf.id}>
                                {kf.id} · {kf.label || `Vista ${kf.id}`}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <label className="block">
                        <span className="text-[10px] text-sky-800 dark:text-sky-200 font-medium">
                          Título de la escena (opcional)
                        </span>
                        <input
                          type="text"
                          data-testid="trigger-cinematic-title-input"
                          maxLength={60}
                          value={r.cinematicTitle ?? ''}
                          placeholder="Ej: Capítulo 2 — El secreto"
                          onChange={(e) =>
                            updateRule(idx, { cinematicTitle: e.target.value })
                          }
                          className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px]"
                        />
                      </label>
                      <p className="text-[10px] text-zinc-600 dark:text-zinc-400 leading-snug">
                        Usa los subtítulos y tiempos de cada vista; al terminar vuelve a la cámara del jugador.
                      </p>
                    </>
                  )}
                </div>
              )}

              {r.action === 'var_op' && (
                <div className="space-y-1">
                  <input
                    type="text"
                    data-testid="trigger-var-name-input"
                    list={datalistId}
                    maxLength={48}
                    value={r.varName ?? ''}
                    onChange={(e) =>
                      updateRule(idx, {
                        varName: e.target.value,
                      })
                    }
                    placeholder="Nombre variable (ej: Estrellas)…"
                    className="w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={r.varOp || 'add'}
                      onChange={(e) =>
                        updateRule(idx, {
                          varOp: e.target.value as TriggerVarOp,
                        })
                      }
                      className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                    >
                      <option value="add">Sumar / Restar</option>
                      <option value="set">Fijar valor</option>
                    </select>
                    <input
                      type="number"
                      data-testid="trigger-var-value-input"
                      value={r.varValue ?? 1}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v)) {
                          updateRule(idx, { varValue: v });
                        }
                      }}
                      className="font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                    />
                  </div>
                </div>
              )}

              {(r.action === 'damage' || r.action === 'heal') && (
                <label className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] text-zinc-600 dark:text-zinc-300">
                    Corazones
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={r.livesDelta ?? 1}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) {
                        updateRule(idx, {
                          livesDelta: Math.min(5, Math.max(1, Math.round(v))),
                        });
                      }
                    }}
                    className="w-20 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                  />
                </label>
              )}

              {(r.action === 'move_toggle' ||
                r.action === 'show_hide' ||
                r.action === 'unlock_use') &&
                (() => {
                  const resolvedTarget = resolveTarget(r.targetObjId);
                  const targetHasMotion = !!(
                    resolvedTarget.motion &&
                    resolvedTarget.motion.mode !== 'none'
                  );
                  const effMoveMode =
                    !targetHasMotion || r.moveMode === 'to_pos'
                      ? 'to_pos'
                      : 'motion';
                  const defaultDest = {
                    x: +resolvedTarget.p.x.toFixed(3),
                    y: +resolvedTarget.p.y.toFixed(3),
                    z: +(resolvedTarget.p.z + 2).toFixed(3),
                  };
                  const curMovePos = r.movePos ?? defaultDest;
                  const motionDest =
                    targetHasMotion &&
                    resolvedTarget.motion?.mode === 'pingpong'
                      ? {
                          x:
                            resolvedTarget.p.x +
                            (resolvedTarget.motion.delta?.x ?? 0),
                          y:
                            resolvedTarget.p.y +
                            (resolvedTarget.motion.delta?.y ?? 0),
                          z:
                            resolvedTarget.p.z +
                            (resolvedTarget.motion.delta?.z ?? 0),
                        }
                      : null;

                  return (
                    <div className="space-y-1.5 p-1.5 rounded border border-violet-300/40 bg-violet-50/40 dark:bg-violet-950/20">
                      <label className="block">
                        <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                          {r.action === 'move_toggle'
                            ? 'Objeto o grupo que se mueve'
                            : 'Objeto o grupo destino'}
                        </span>
                        <select
                          data-testid="trigger-target-select"
                          value={r.targetObjId || ''}
                          onChange={(e) => {
                            const nextId = e.target.value || null;
                            const nextTarget = resolveTarget(nextId);
                            const nextHasMot = !!(
                              nextTarget.motion &&
                              nextTarget.motion.mode !== 'none'
                            );
                            updateRule(idx, {
                              targetObjId: nextId,
                              ...(r.action === 'move_toggle'
                                ? {
                                    moveMode: nextHasMot
                                      ? 'motion'
                                      : 'to_pos',
                                    movePos: {
                                      x: +nextTarget.p.x.toFixed(3),
                                      y: +nextTarget.p.y.toFixed(3),
                                      z: +(nextTarget.p.z + 2).toFixed(3),
                                    },
                                  }
                                : {}),
                            });
                          }}
                          className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                        >
                          <option value="">
                            ({isGroup ? 'Este mismo grupo' : 'Este mismo objeto'}:{' '}
                            {selfName})
                          </option>
                          {targetGroups.length > 0 && (
                            <optgroup label="Grupos">
                              {targetGroups.map((g) => (
                                <option
                                  key={`group:${g.id}`}
                                  value={`group:${g.id}`}
                                >
                                  📦 {g.nombre}
                                </option>
                              ))}
                            </optgroup>
                          )}
                          {targetObjs.length > 0 && (
                            <optgroup label="Objetos">
                              {targetObjs.map((cand) => (
                                <option key={cand.id} value={cand.id}>
                                  {cand.nombre}
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </select>
                      </label>

                      {r.action === 'move_toggle' ? (
                        <div className="space-y-1.5">
                          <div className="text-[10px] text-zinc-600 dark:text-zinc-300 flex items-center justify-between gap-1">
                            <span>
                              Pos. actual de <strong>«{resolvedTarget.nombre}»</strong>:
                            </span>
                            <span className="font-mono-num text-[10px]">
                              ({fmt(resolvedTarget.p.x, 2)};{' '}
                              {fmt(resolvedTarget.p.y, 2)};{' '}
                              {fmt(resolvedTarget.p.z, 2)}) m
                            </span>
                          </div>

                          {targetHasMotion && (
                            <label className="block">
                              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                Cómo moverlo
                              </span>
                              <select
                                data-testid="trigger-move-mode-select"
                                value={effMoveMode}
                                onChange={(e) =>
                                  updateRule(idx, {
                                    moveMode: e.target.value as
                                      | 'motion'
                                      | 'to_pos',
                                    movePos: r.movePos ?? defaultDest,
                                  })
                                }
                                className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                              >
                                <option value="to_pos">
                                  Mover a nueva posición (x, y, z)
                                </option>
                                <option value="motion">
                                  Usar animación «Movimiento»
                                </option>
                              </select>
                            </label>
                          )}

                          {effMoveMode === 'to_pos' ? (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[10px] font-medium text-violet-700 dark:text-violet-300">
                                  Nueva posición destino (m)
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateRule(idx, {
                                        moveMode: 'to_pos',
                                        movePos: {
                                          x: +resolvedTarget.p.x.toFixed(3),
                                          y: +resolvedTarget.p.y.toFixed(3),
                                          z: +(resolvedTarget.p.z + 2).toFixed(
                                            3
                                          ),
                                        },
                                      })
                                    }
                                    className="px-1 py-0.5 rounded border border-violet-300 dark:border-violet-700 bg-white dark:bg-zinc-900 text-[9.5px] text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/40"
                                  >
                                    +2 m arriba
                                  </button>
                                </div>
                              </div>
                              <div className="grid grid-cols-3 gap-1">
                                {(['x', 'y', 'z'] as const).map((ax) => (
                                  <label
                                    key={ax}
                                    className="flex items-center gap-0.5"
                                  >
                                    <span className="text-[10px] text-zinc-500 uppercase">
                                      {ax}=
                                    </span>
                                    <input
                                      type="number"
                                      data-testid={`trigger-move-pos-${ax}`}
                                      step={0.25}
                                      value={curMovePos[ax]}
                                      onChange={(e) => {
                                        const v = Number(e.target.value);
                                        if (!Number.isFinite(v)) return;
                                        updateRule(idx, {
                                          moveMode: 'to_pos',
                                          movePos: {
                                            ...curMovePos,
                                            [ax]: v,
                                          },
                                        });
                                      }}
                                      className="w-full min-w-0 font-mono-num px-1 py-0.5 rounded border border-violet-300 dark:border-violet-700 bg-white dark:bg-zinc-900 text-[11px]"
                                    />
                                  </label>
                                ))}
                              </div>
                              <div className="grid grid-cols-2 gap-1.5 items-end">
                                <label className="block">
                                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                    Duración (s)
                                  </span>
                                  <input
                                    type="number"
                                    data-testid="trigger-move-duration"
                                    min={0.2}
                                    max={30}
                                    step={0.1}
                                    value={r.moveDurationSec ?? 0.9}
                                    onChange={(e) => {
                                      const v = Number(e.target.value);
                                      if (Number.isFinite(v) && v >= 0.15) {
                                        updateRule(idx, {
                                          moveDurationSec: v,
                                        });
                                      }
                                    }}
                                    className="mt-0.5 w-full font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                                  />
                                </label>
                                <label className="block">
                                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                    Acción
                                  </span>
                                  <select
                                    value={r.targetOp || 'toggle'}
                                    onChange={(e) =>
                                      updateRule(idx, {
                                        targetOp: e.target
                                          .value as TriggerTargetOp,
                                      })
                                    }
                                    className="mt-0.5 w-full px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                                  >
                                    {TRIGGER_TARGET_OP_OPTIONS.map((op) => (
                                      <option key={op.value} value={op.value}>
                                        {op.label}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              {motionDest && (
                                <div className="text-[10px] text-violet-700 dark:text-violet-300 font-mono-num">
                                  Destino configurado: ({fmt(motionDest.x, 2)};{' '}
                                  {fmt(motionDest.y, 2)}; {fmt(motionDest.z, 2)}
                                  ) m
                                </div>
                              )}
                              <select
                                value={r.targetOp || 'toggle'}
                                onChange={(e) =>
                                  updateRule(idx, {
                                    targetOp: e.target.value as TriggerTargetOp,
                                  })
                                }
                                className="w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                              >
                                {TRIGGER_TARGET_OP_OPTIONS.map((op) => (
                                  <option key={op.value} value={op.value}>
                                    {op.label}
                                  </option>
                                ))}
                              </select>
                              {!resolvedTarget.isSelf && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (
                                      resolvedTarget.kind === 'group' &&
                                      resolvedTarget.groupId !== undefined
                                    ) {
                                      onSelectGroupById(resolvedTarget.groupId);
                                    } else if (
                                      resolvedTarget.uid !== undefined
                                    ) {
                                      onSelectObjectByUid(resolvedTarget.uid);
                                    }
                                  }}
                                  className="w-full px-1.5 py-0.5 rounded border border-violet-300/70 dark:border-violet-700 bg-white dark:bg-zinc-900 text-[10px] text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/40"
                                >
                                  Editar movimiento de «{resolvedTarget.nombre}»
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      ) : r.action === 'unlock_use' ? (
                        <div className="text-[10px] text-emerald-700 dark:text-emerald-300 leading-snug">
                          Habilita <b>«{resolvedTarget.nombre}»</b> para que el jugador pueda manejarlo o utilizarlo.
                        </div>
                      ) : (
                        <select
                          value={r.visibilityOp || 'hide'}
                          onChange={(e) =>
                            updateRule(idx, {
                              visibilityOp: e.target
                                .value as TriggerVisibilityOp,
                            })
                          }
                          className="w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                        >
                          {TRIGGER_VISIBILITY_OP_OPTIONS.map((op) => (
                            <option key={op.value} value={op.value}>
                              {op.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  );
                })()}

              {r.action === 'teleport' && (
                <div className="space-y-1">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                    Destino (m)
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['x', 'y', 'z'] as const).map((ax) => (
                      <label key={ax} className="flex items-center gap-0.5">
                        <span className="text-[10px] text-zinc-500">{ax}=</span>
                        <input
                          type="number"
                          step={0.5}
                          value={r.teleportPos?.[ax] ?? 0}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            if (!Number.isFinite(v)) return;
                            updateRule(idx, {
                              teleportPos: {
                                x: r.teleportPos?.x ?? 0,
                                y: r.teleportPos?.y ?? 0,
                                z: r.teleportPos?.z ?? 0,
                                [ax]: v,
                              },
                            });
                          }}
                          className="w-full min-w-0 font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <datalist id={datalistId}>
        {snapshot.playHud.variables.map((v) => (
          <option key={v.id} value={v.name} />
        ))}
      </datalist>
    </div>
  );
};

interface VehicleBehaviorPanelProps {
  target: BehaviorTarget;
  blocked: boolean;
  snapshot: EngineSnapshot;
  onSetVehicle: (config: ObjectVehicleConfig | null) => void;
}

const VEHICLE_FORWARD_YAW_OPTIONS: { value: 0 | 90 | 180 | 270; label: string }[] = [
  { value: 0, label: '0° (+Y fondo)' },
  { value: 90, label: '90° (-X izq.)' },
  { value: 180, label: '180° (-Y frente)' },
  { value: 270, label: '270° (+X der.)' },
];

const vehicleEmoji = (kind: VehicleKind): string => {
  switch (kind) {
    case 'bici':
      return '🚲';
    case 'moto':
      return '🏍️';
    case 'camion':
      return '🚚';
    case 'tractor':
      return '🚜';
    default:
      return '🚗';
  }
};

export const VehicleBehaviorPanel: React.FC<VehicleBehaviorPanelProps> = ({
  target,
  blocked,
  snapshot: _snapshot,
  onSetVehicle,
}) => {
  const isGroup = target.kind === 'group';
  const prefix = isGroup ? 'grp' : 'obj';
  const rawVeh = isGroup ? target.grp.vehicle : target.obj.vehicle;
  const vehCfg = rawVeh?.enabled ? rawVeh : null;
  const kindMeta = VEHICLE_KIND_OPTIONS.find((o) => o.value === vehCfg?.kind);
  const colCfg = isGroup ? target.grp.collectible : target.obj.collectible;
  const hasPaidCollectible = !!(colCfg && (colCfg.price ?? 0) > 0);

  const updateVehicle = (patch: Partial<ObjectVehicleConfig>) => {
    const base =
      vehCfg ||
      normalizeVehicleConfig({
        enabled: true,
        kind: 'auto',
      })!;
    onSetVehicle(normalizeVehicleConfig({ ...base, ...patch, enabled: true }));
  };

  return (
    <div
      data-testid={`${prefix}-vehicle-panel`}
      className="p-2 rounded-lg border border-sky-500/35 bg-sky-50/45 dark:bg-sky-950/20 space-y-2"
    >
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 flex items-center gap-1">
          <CarFront className="w-3.5 h-3.5 shrink-0" />
          <span>{isGroup ? 'Grupo vehículo manejable' : 'Vehículo manejable'}</span>
        </span>
        {vehCfg && kindMeta && (
          <span className="text-[10px] font-semibold text-sky-600 dark:text-sky-400">
            {vehicleEmoji(kindMeta.value)} {kindMeta.label}
          </span>
        )}
      </div>

      <label className="flex items-center gap-2 text-xs cursor-pointer">
        <input
          type="checkbox"
          data-testid={`${prefix}-vehicle-toggle`}
          disabled={blocked}
          checked={!!vehCfg}
          onChange={(e) => {
            if (e.target.checked) {
              onSetVehicle(
                normalizeVehicleConfig({
                  enabled: true,
                  kind: rawVeh?.kind || 'auto',
                })
              );
            } else {
              onSetVehicle(null);
            }
          }}
          className="accent-sky-500"
        />
        <span>Es vehículo manejable (Tecla E)</span>
      </label>

      {vehCfg && (
        <div className="space-y-1.5 text-[11px]">
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block">
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Tipo de vehículo
              </span>
              <select
                data-testid={`${prefix}-vehicle-kind`}
                disabled={blocked}
                value={vehCfg.kind}
                onChange={(e) => {
                  const nextKind = e.target.value as VehicleKind;
                  const defaults = getVehicleKindDefaults(nextKind);
                  updateVehicle({
                    kind: nextKind,
                    maxSpeed: defaults.maxSpeed,
                    turnSpeedDeg: defaults.turnSpeedDeg,
                  });
                }}
                className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
              >
                {VEHICLE_KIND_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {vehicleEmoji(opt.value)} {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Orientación frontal
              </span>
              <select
                data-testid={`${prefix}-vehicle-yaw`}
                disabled={blocked}
                value={vehCfg.forwardYawDeg ?? 0}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (v === 0 || v === 90 || v === 180 || v === 270) {
                    updateVehicle({ forwardYawDeg: v });
                  }
                }}
                className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
              >
                {VEHICLE_FORWARD_YAW_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <label className="block">
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Velocidad máx (m/s)
              </span>
              <input
                type="number"
                data-testid={`${prefix}-vehicle-speed`}
                disabled={blocked}
                min={2}
                max={40}
                step={0.5}
                value={vehCfg.maxSpeed}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) {
                    updateVehicle({ maxSpeed: Math.max(2, Math.min(40, v)) });
                  }
                }}
                className="mt-0.5 w-full font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
              />
            </label>
            <label className="block">
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Giro (°/s)
              </span>
              <input
                type="number"
                data-testid={`${prefix}-vehicle-turn`}
                disabled={blocked}
                min={30}
                max={240}
                step={5}
                value={vehCfg.turnSpeedDeg}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) {
                    updateVehicle({
                      turnSpeedDeg: Math.max(30, Math.min(240, Math.round(v))),
                    });
                  }
                }}
                className="mt-0.5 w-full font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
              />
            </label>
          </div>

          {/* Purchase / Trigger unlock requirement */}
          <div className="pt-1.5 border-t border-sky-500/20 space-y-1">
            <label className="flex items-center gap-2 text-[11px] font-medium cursor-pointer text-zinc-800 dark:text-zinc-200">
              <input
                type="checkbox"
                data-testid={`${prefix}-vehicle-req-unlock-toggle`}
                disabled={blocked || hasPaidCollectible}
                checked={!!vehCfg.requireUnlock || hasPaidCollectible}
                onChange={(e) =>
                  updateVehicle({ requireUnlock: e.target.checked })
                }
                className="accent-amber-500"
              />
              <span>Bloqueado hasta comprar o habilitar</span>
            </label>
            {hasPaidCollectible ? (
              <div
                data-testid={`${prefix}-vehicle-paid-badge`}
                className="text-[10px] text-amber-700 dark:text-amber-300 leading-snug"
              >
                🔒 Tiene precio en Coleccionable: solo se puede subir y manejar después de comprarlo (o sacarlo del inventario).
              </div>
            ) : vehCfg.requireUnlock ? (
              <div className="text-[10px] text-amber-700 dark:text-amber-300 leading-snug">
                🔒 Bloqueado al inicio: habilitalo desde «Disparadores y Acciones» usando <b>Habilitar para manejar / utilizar</b>.
              </div>
            ) : null}
          </div>

          <p className="text-[10px] leading-snug text-sky-700/85 dark:text-sky-300/85">
            Las piezas llamadas <b>Rueda delantera / trasera</b> y <b>Volante / Manubrio</b> giran automáticamente al conducir.
          </p>
        </div>
      )}
    </div>
  );
};

interface NpcBehaviorPanelProps {
  obj: SceneObjectView;
  blocked: boolean;
  snapshot: EngineSnapshot;
  onSetNpc: (config: ObjectNpcConfig | null) => void;
  onAddWaypointHere: () => void;
  onTogglePlaceWaypoint: (uid?: number) => void;
  onTogglePreview: (uid?: number) => void;
}

export const NpcBehaviorPanel: React.FC<NpcBehaviorPanelProps> = ({
  obj,
  blocked,
  snapshot,
  onSetNpc,
  onAddWaypointHere,
  onTogglePlaceWaypoint,
  onTogglePreview,
}) => {
  const [expandedChoiceEffects, setExpandedChoiceEffects] = useState<
    Record<string, boolean>
  >({});
  const npc = obj.npc?.enabled ? obj.npc : null;
  const isPreviewing = snapshot.npcPreviewUid === obj.uid;
  const isPlacingWaypoints = snapshot.placingNpcWaypointUid === obj.uid;

  const updateNpc = (patch: Partial<ObjectNpcConfig>) => {
    const base =
      npc ||
      makeDefaultNpcConfig('casual', {
        x: obj.p.x,
        y: obj.p.y,
        z: Math.max(0, obj.p.z),
      });
    onSetNpc(normalizeNpcConfig({ ...base, ...patch, enabled: true }));
  };

  const updateWaypoint = (idx: number, axis: keyof Vec3, val: number) => {
    if (!npc || !Number.isFinite(val)) return;
    const next = npc.waypoints.map((w, i) =>
      i === idx
        ? {
            ...w,
            [axis]:
              axis === 'z'
                ? Math.max(0, Math.round(val * 1000) / 1000)
                : Math.round(val * 1000) / 1000,
          }
        : w
    );
    updateNpc({ waypoints: next });
  };

  const setWaypointHere = (idx: number) => {
    if (!npc) return;
    const next = npc.waypoints.map((w, i) =>
      i === idx
        ? {
            x: Math.round(obj.p.x * 1000) / 1000,
            y: Math.round(obj.p.y * 1000) / 1000,
            z: Math.max(0, Math.round(obj.p.z * 1000) / 1000),
          }
        : w
    );
    updateNpc({ waypoints: next });
  };

  const removeWaypoint = (idx: number) => {
    if (!npc || npc.waypoints.length <= 1) return;
    updateNpc({ waypoints: npc.waypoints.filter((_, i) => i !== idx) });
  };

  const moveWaypoint = (idx: number, delta: -1 | 1) => {
    if (!npc) return;
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= npc.waypoints.length) return;
    const next = [...npc.waypoints];
    const [moved] = next.splice(idx, 1);
    next.splice(nextIdx, 0, moved);
    updateNpc({ waypoints: next });
  };

  const updateNode = (nodeId: string, patch: Partial<NpcDialogueNode>) => {
    if (!npc) return;
    updateNpc({
      nodes: npc.nodes.map((n) => (n.id === nodeId ? { ...n, ...patch } : n)),
    });
  };

  const addNode = () => {
    if (!npc) return;
    const nextNode = makeDefaultNpcDialogueNode('¿Querés saber algo más?');
    updateNpc({ nodes: [...npc.nodes, nextNode] });
  };

  const removeNode = (nodeId: string) => {
    if (!npc || npc.nodes.length <= 1) return;
    const remaining = npc.nodes
      .filter((n) => n.id !== nodeId)
      .map((n) => ({
        ...n,
        nextNodeId: n.nextNodeId === nodeId ? null : n.nextNodeId,
        choices: (n.choices || []).map((c) => ({
          ...c,
          nextNodeId: c.nextNodeId === nodeId ? null : c.nextNodeId,
        })),
      }));
    updateNpc({ nodes: remaining });
  };

  const addChoice = (nodeId: string) => {
    if (!npc) return;
    updateNpc({
      nodes: npc.nodes.map((n) => {
        if (n.id !== nodeId) return n;
        const choices = [...(n.choices || [])];
        choices.push({
          id: makeNpcChoiceId(),
          label: `Opción ${choices.length + 1}`,
          nextNodeId: null,
        });
        return { ...n, choices };
      }),
    });
  };

  const updateChoice = (
    nodeId: string,
    choiceId: string,
    patch: Partial<NpcDialogueChoice>
  ) => {
    if (!npc) return;
    updateNpc({
      nodes: npc.nodes.map((n) => {
        if (n.id !== nodeId) return n;
        return {
          ...n,
          choices: (n.choices || []).map((c) =>
            c.id === choiceId ? { ...c, ...patch } : c
          ),
        };
      }),
    });
  };

  const removeChoice = (nodeId: string, choiceId: string) => {
    if (!npc) return;
    updateNpc({
      nodes: npc.nodes.map((n) => {
        if (n.id !== nodeId) return n;
        return {
          ...n,
          choices: (n.choices || []).filter((c) => c.id !== choiceId),
        };
      }),
    });
  };

  const triggers = npc?.triggers || [];

  const addTrigger = (kind: NpcTriggerKind) => {
    if (!npc) return;
    updateNpc({ triggers: [...triggers, makeDefaultNpcTrigger(kind)] });
  };

  const updateTrigger = (triggerId: string, patch: Partial<NpcTriggerRule>) => {
    if (!npc) return;
    updateNpc({
      triggers: triggers.map((t) =>
        t.id === triggerId ? { ...t, ...patch } : t
      ),
    });
  };

  const removeTrigger = (triggerId: string) => {
    if (!npc) return;
    updateNpc({ triggers: triggers.filter((t) => t.id !== triggerId) });
  };

  const renderTargetSelect = (
    value: string | null | undefined,
    onChange: (nextTargetId: string | null) => void,
    testId?: string
  ) => (
    <select
      data-testid={testId}
      disabled={blocked}
      value={value || ''}
      onChange={(e) => onChange(e.target.value || null)}
      className="w-full px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
    >
      <option value="">Elegir objeto o grupo...</option>
      {snapshot.groups.length > 0 && (
        <optgroup label="Grupos">
          {snapshot.groups.map((g) => (
            <option key={`g-${g.id}`} value={`group:${g.id}`}>
              📁 {g.nombre}
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label="Objetos">
        {snapshot.objects
          .filter((o) => o.id !== obj.id)
          .map((o) => (
            <option key={o.id} value={o.id}>
              {o.nombre}
            </option>
          ))}
      </optgroup>
    </select>
  );

  const countChoiceEffects = (choice: NpcDialogueChoice): number => {
    let count = 0;
    if (choice.requiredKeyName?.trim()) count++;
    if (choice.requiredItemName?.trim()) count++;
    if (typeof choice.requiredScore === 'number' && choice.requiredScore > 0) count++;
    if (typeof choice.rewardScore === 'number' && choice.rewardScore !== 0) count++;
    if (typeof choice.rewardCoins === 'number' && choice.rewardCoins !== 0) count++;
    if (typeof choice.healLives === 'number' && choice.healLives !== 0) count++;
    if (choice.giveKeyName?.trim()) count++;
    if (choice.giveItemName?.trim()) count++;
    if (choice.actionKind && choice.actionKind !== 'none') count++;
    return count;
  };

  const addShopItem = (triggerId: string, kind: NpcShopItemKind = 'key') => {
    if (!npc) return;
    updateNpc({
      triggers: triggers.map((t) =>
        t.id === triggerId
          ? {
              ...t,
              shopItems: [...(t.shopItems || []), makeDefaultNpcShopItem(kind)],
            }
          : t
      ),
    });
  };

  const updateShopItem = (
    triggerId: string,
    itemId: string,
    patch: Partial<NpcShopItem>
  ) => {
    if (!npc) return;
    updateNpc({
      triggers: triggers.map((t) =>
        t.id === triggerId
          ? {
              ...t,
              shopItems: (t.shopItems || []).map((it) =>
                it.id === itemId ? { ...it, ...patch } : it
              ),
            }
          : t
      ),
    });
  };

  const removeShopItem = (triggerId: string, itemId: string) => {
    if (!npc) return;
    updateNpc({
      triggers: triggers.map((t) =>
        t.id === triggerId
          ? {
              ...t,
              shopItems: (t.shopItems || []).filter((it) => it.id !== itemId),
            }
          : t
      ),
    });
  };

  const knownItemNames = Array.from(
    new Set(
      [
        ...snapshot.objects
          .filter((o) => !!o.collectible)
          .map((o) => (o.collectible?.keyName || o.nombre || '').trim()),
        ...snapshot.objects
          .flatMap((o) => o.npc?.triggers || [])
          .flatMap((t) => (t.shopItems || []).map((it) => (it.keyName || it.name || '').trim())),
      ].filter(Boolean)
    )
  );
  const hudVarNames = (snapshot.playHud?.variables || [])
    .map((v) => v.name)
    .filter(Boolean);
  const itemDatalistId = `npc-items-datalist-${obj.uid}`;
  const varDatalistId = `npc-vars-datalist-${obj.uid}`;

  return (
    <div
      data-testid="obj-npc-panel"
      className="p-2 rounded-lg border border-emerald-500/35 bg-emerald-50/45 dark:bg-emerald-950/20 space-y-2"
    >
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
          <User className="w-3.5 h-3.5 shrink-0" />
          <span>Persona animada (NPC)</span>
        </span>
        {npc && (
          <button
            type="button"
            data-testid="obj-npc-preview-btn"
            disabled={blocked}
            onClick={() => onTogglePreview(obj.uid)}
            className={`px-2 py-0.5 rounded border text-[10.5px] font-medium flex items-center gap-1 transition-colors ${
              isPreviewing
                ? 'border-rose-500 bg-rose-500/20 text-rose-700 dark:text-rose-200'
                : 'border-emerald-500/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-200'
            }`}
            title="Ver caminar a esta persona en el editor"
          >
            {isPreviewing ? (
              <>
                <Square className="w-2.5 h-2.5 fill-current" />
                <span>Detener</span>
              </>
            ) : (
              <>
                <Play className="w-2.5 h-2.5 fill-current" />
                <span>Probar</span>
              </>
            )}
          </button>
        )}
      </div>

      <label className="flex items-center gap-2 text-xs cursor-pointer">
        <input
          type="checkbox"
          data-testid="obj-npc-toggle"
          disabled={blocked}
          checked={!!npc}
          onChange={(e) => {
            if (e.target.checked) {
              onSetNpc(
                makeDefaultNpcConfig('casual', {
                  x: obj.p.x,
                  y: obj.p.y,
                  z: Math.max(0, obj.p.z),
                })
              );
            } else {
              onSetNpc(null);
            }
          }}
          className="accent-emerald-500"
        />
        <span>Es persona que camina y habla (E)</span>
      </label>

      {npc && (
        <div className="space-y-2.5 text-[11px]">
          {/* Quick role templates */}
          <div className="space-y-1">
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
              Plantillas rápidas de rol
            </span>
            <div className="grid grid-cols-4 gap-1">
              {NPC_ROLE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  data-testid={`npc-apply-role-${tpl.id}-btn`}
                  disabled={blocked}
                  onClick={() =>
                    onSetNpc(
                      buildNpcRoleTemplateConfig(
                        tpl.id,
                        { x: obj.p.x, y: obj.p.y, z: Math.max(0, obj.p.z) },
                        npc
                      )
                    )
                  }
                  title={tpl.title}
                  className="px-1 py-1 rounded border border-emerald-500/35 bg-white/80 dark:bg-zinc-900 hover:bg-emerald-500/15 text-[10px] font-medium text-zinc-700 dark:text-zinc-200 truncate transition-colors"
                >
                  {tpl.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Appearance & Role */}
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block">
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Personaje
              </span>
              <select
                data-testid="obj-npc-preset"
                disabled={blocked}
                value={npc.preset}
                onChange={(e) => {
                  const preset = e.target.value as NpcAvatarPreset;
                  const meta = NPC_PRESET_OPTIONS.find((p) => p.value === preset);
                  updateNpc({
                    preset,
                    primaryColor: meta?.defaultPrimary ?? npc.primaryColor,
                    secondaryColor: meta?.defaultSecondary ?? npc.secondaryColor,
                  });
                }}
                className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
              >
                {NPC_PRESET_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Rol / Subtítulo
              </span>
              <input
                type="text"
                data-testid="obj-npc-role"
                disabled={blocked}
                placeholder="Ej: Guía, Guardia"
                value={npc.role || ''}
                onChange={(e) => updateNpc({ role: e.target.value })}
                className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-[11px]">
              <input
                type="color"
                disabled={blocked}
                value={npc.primaryColor}
                onChange={(e) => updateNpc({ primaryColor: e.target.value })}
                className="w-6 h-5 rounded border border-zinc-300 dark:border-zinc-700 cursor-pointer"
              />
              <span className="text-zinc-600 dark:text-zinc-300">Ropa</span>
            </label>
            <label className="flex items-center gap-1.5 text-[11px]">
              <input
                type="color"
                disabled={blocked}
                value={npc.secondaryColor}
                onChange={(e) => updateNpc({ secondaryColor: e.target.value })}
                className="w-6 h-5 rounded border border-zinc-300 dark:border-zinc-700 cursor-pointer"
              />
              <span className="text-zinc-600 dark:text-zinc-300">Pantalón/detalle</span>
            </label>
          </div>

          {/* Walking & Patrol Behavior */}
          <div className="pt-1.5 border-t border-emerald-500/20 space-y-1.5">
            <div className="grid grid-cols-2 gap-1.5">
              <label className="block">
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  Movimiento
                </span>
                <select
                  data-testid="obj-npc-behavior-mode"
                  disabled={blocked}
                  value={npc.behaviorMode}
                  onChange={(e) => {
                    const behaviorMode = e.target.value as NpcBehaviorMode;
                    updateNpc({ behaviorMode });
                  }}
                  className="mt-0.5 w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                >
                  <option value="idle">Quieto en el lugar</option>
                  <option value="patrol">Caminar / Patrullar</option>
                </select>
              </label>
              <label className="block">
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  Rango hablar (m)
                </span>
                <input
                  type="number"
                  data-testid="obj-npc-range"
                  disabled={blocked}
                  min={1.2}
                  max={10}
                  step={0.2}
                  value={npc.interactRange}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (Number.isFinite(v)) {
                      updateNpc({
                        interactRange: Math.max(1.2, Math.min(10, v)),
                      });
                    }
                  }}
                  className="mt-0.5 w-full font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                />
              </label>
            </div>

            {npc.behaviorMode === 'patrol' && (
              <>
                <div className="grid grid-cols-3 gap-1">
                  <label className="block">
                    <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                      Vel. (m/s)
                    </span>
                    <input
                      type="number"
                      data-testid="obj-npc-speed"
                      disabled={blocked}
                      min={0.3}
                      max={6}
                      step={0.2}
                      value={npc.speed}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v)) {
                          updateNpc({ speed: Math.max(0.3, Math.min(6, v)) });
                        }
                      }}
                      className="mt-0.5 w-full font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                      Pausa (s)
                    </span>
                    <input
                      type="number"
                      data-testid="obj-npc-pause"
                      disabled={blocked}
                      min={0}
                      max={10}
                      step={0.2}
                      value={npc.pauseSec}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v)) {
                          updateNpc({
                            pauseSec: Math.max(0, Math.min(10, v)),
                          });
                        }
                      }}
                      className="mt-0.5 w-full font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                      Ruta
                    </span>
                    <select
                      data-testid="obj-npc-loop-mode"
                      disabled={blocked}
                      value={npc.loopMode}
                      onChange={(e) =>
                        updateNpc({ loopMode: e.target.value as NpcLoopMode })
                      }
                      className="mt-0.5 w-full px-1 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px]"
                    >
                      <option value="pingpong">Ida/vuelta</option>
                      <option value="loop">Ciclo</option>
                    </select>
                  </label>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>Recorrido ({npc.waypoints.length} puntos)</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      data-testid="obj-npc-place-wp-btn"
                      disabled={blocked}
                      onClick={() => onTogglePlaceWaypoint(obj.uid)}
                      title="Hacé clic en el piso o dentro de edificios para ir marcando puntos del recorrido"
                      className={`px-1.5 py-1 rounded border text-[10.5px] font-medium flex items-center justify-center gap-1 transition-colors ${
                        isPlacingWaypoints
                          ? 'border-emerald-400 bg-emerald-500 text-zinc-950 font-semibold'
                          : 'border-emerald-500/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-200'
                      }`}
                    >
                      <Crosshair className="w-3 h-3 shrink-0" />
                      <span>{isPlacingWaypoints ? 'Listo (Esc)' : 'Marcar en 3D'}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="obj-npc-add-wp-btn"
                      disabled={blocked}
                      onClick={onAddWaypointHere}
                      title="Agregar un nuevo punto al final del recorrido"
                      className="px-1.5 py-1 rounded border border-emerald-500/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-200 text-[10.5px] font-medium flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3 h-3 shrink-0" />
                      <span>+ Agregar punto</span>
                    </button>
                  </div>
                  <div className="space-y-1 max-h-64 overflow-y-auto pr-0.5">
                    {npc.waypoints.map((wp, idx) => (
                      <div
                        key={idx}
                        data-testid={`obj-npc-wp-${idx}`}
                        className="p-1 rounded border border-zinc-200 dark:border-zinc-700/80 bg-white/75 dark:bg-zinc-900/75 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px]">
                          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                            Punto {idx + 1}
                          </span>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={blocked}
                              onClick={() => setWaypointHere(idx)}
                              title="Fijar este punto en la posición actual de la persona"
                              className="px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[9.5px] mr-0.5"
                            >
                              Pos. actual
                            </button>
                            {npc.waypoints.length > 1 && (
                              <>
                                <button
                                  type="button"
                                  disabled={blocked || idx === 0}
                                  onClick={() => moveWaypoint(idx, -1)}
                                  className="p-0.5 text-zinc-400 hover:text-zinc-200 disabled:opacity-30"
                                  title="Subir orden"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={blocked || idx === npc.waypoints.length - 1}
                                  onClick={() => moveWaypoint(idx, 1)}
                                  className="p-0.5 text-zinc-400 hover:text-zinc-200 disabled:opacity-30"
                                  title="Bajar orden"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              </>
                            )}
                            {npc.waypoints.length > 2 && (
                              <button
                                type="button"
                                disabled={blocked}
                                onClick={() => removeWaypoint(idx)}
                                className="p-0.5 text-zinc-400 hover:text-red-500"
                                title="Quitar punto"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {(['x', 'y', 'z'] as const).map((ax) => (
                            <label key={ax} className="flex items-center gap-0.5">
                              <span className="text-[9.5px] uppercase text-zinc-400">
                                {ax}
                              </span>
                              <input
                                type="number"
                                disabled={blocked}
                                step={0.5}
                                value={Math.round(wp[ax] * 100) / 100}
                                onChange={(e) =>
                                  updateWaypoint(idx, ax, Number(e.target.value))
                                }
                                className="w-full min-w-0 font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10.5px]"
                              />
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            <label className="flex items-center gap-2 text-[11px] cursor-pointer">
              <input
                type="checkbox"
                data-testid="obj-npc-look-at-player"
                disabled={blocked}
                checked={npc.lookAtPlayer}
                onChange={(e) => updateNpc({ lookAtPlayer: e.target.checked })}
                className="accent-emerald-500"
              />
              <span>Gira a mirarte cuando te acercás / hablás</span>
            </label>
          </div>

          {/* NPC Triggers: Vision Chase, Info Trade, Shop */}
          <div className="pt-1.5 border-t border-emerald-500/20 space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10.5px] font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-500 shrink-0" />
                <span>Disparadores del NPC ({triggers.length})</span>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1">
              <button
                type="button"
                data-testid="obj-npc-add-trigger-vision"
                disabled={blocked || triggers.length >= 16}
                onClick={() => addTrigger('vision_chase')}
                className="w-full px-2 py-1 rounded border border-rose-400/55 bg-rose-500/12 hover:bg-rose-500/22 text-rose-700 dark:text-rose-200 text-[10.5px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <Eye className="w-3 h-3 shrink-0" />
                <span>+ Perseguir (campo de visión)</span>
              </button>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="obj-npc-add-trigger-trade"
                  disabled={blocked || triggers.length >= 16}
                  onClick={() => addTrigger('info_trade')}
                  className="px-1.5 py-1 rounded border border-amber-400/55 bg-amber-500/12 hover:bg-amber-500/22 text-amber-800 dark:text-amber-200 text-[10px] font-medium flex items-center justify-center gap-1 disabled:opacity-40"
                >
                  <Coins className="w-3 h-3 shrink-0" />
                  <span>+ Info x pago</span>
                </button>
                <button
                  type="button"
                  data-testid="obj-npc-add-trigger-shop"
                  disabled={blocked || triggers.length >= 16}
                  onClick={() => addTrigger('shop')}
                  className="px-1.5 py-1 rounded border border-sky-400/55 bg-sky-500/12 hover:bg-sky-500/22 text-sky-800 dark:text-sky-200 text-[10px] font-medium flex items-center justify-center gap-1 disabled:opacity-40"
                >
                  <ShoppingBag className="w-3 h-3 shrink-0" />
                  <span>+ Vender (tienda)</span>
                </button>
              </div>
            </div>

            {knownItemNames.length > 0 && (
              <datalist id={itemDatalistId}>
                {knownItemNames.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            )}
            {hudVarNames.length > 0 && (
              <datalist id={varDatalistId}>
                {hudVarNames.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            )}

            {triggers.length > 0 && (
              <div className="space-y-2">
                {triggers.map((trg, tIdx) => {
                  const borderTone =
                    trg.kind === 'vision_chase'
                      ? 'border-rose-400/50 bg-rose-50/50 dark:bg-rose-950/20'
                      : trg.kind === 'info_trade'
                      ? 'border-amber-400/50 bg-amber-50/50 dark:bg-amber-950/20'
                      : 'border-sky-400/50 bg-sky-50/50 dark:bg-sky-950/20';
                  const kindMeta = NPC_TRIGGER_KIND_OPTIONS.find(
                    (o) => o.value === trg.kind
                  );
                  return (
                    <div
                      key={trg.id}
                      data-testid={`obj-npc-trigger-${tIdx}`}
                      className={`p-1.5 rounded border ${borderTone} space-y-1.5`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <label className="flex items-center gap-1.5 min-w-0 cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={blocked}
                            checked={trg.enabled}
                            onChange={(e) =>
                              updateTrigger(trg.id, { enabled: e.target.checked })
                            }
                            className={
                              trg.kind === 'vision_chase'
                                ? 'accent-rose-500'
                                : trg.kind === 'info_trade'
                                ? 'accent-amber-500'
                                : 'accent-sky-500'
                            }
                          />
                          <span className="text-[10.5px] font-semibold truncate">
                            {kindMeta?.label || trg.kind}
                          </span>
                        </label>
                        <button
                          type="button"
                          disabled={blocked}
                          onClick={() => removeTrigger(trg.id)}
                          className="p-0.5 text-zinc-400 hover:text-red-500 shrink-0"
                          title="Eliminar disparador"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      {trg.kind === 'vision_chase' && (
                        <div className="space-y-1.5 text-[10.5px]">
                          <div className="grid grid-cols-2 gap-1">
                            <label className="block">
                              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                Alcance (m)
                              </span>
                              <input
                                type="number"
                                data-testid={`obj-npc-trg-range-${tIdx}`}
                                disabled={blocked}
                                min={1}
                                max={40}
                                step={0.5}
                                value={trg.visionRange ?? 6}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  if (Number.isFinite(v)) {
                                    updateTrigger(trg.id, {
                                      visionRange: Math.max(1, Math.min(40, v)),
                                    });
                                  }
                                }}
                                className="mt-0.5 w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                              />
                            </label>
                            <label className="block">
                              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                Ángulo FOV (°)
                              </span>
                              <input
                                type="number"
                                data-testid={`obj-npc-trg-fov-${tIdx}`}
                                disabled={blocked}
                                min={20}
                                max={360}
                                step={10}
                                value={trg.visionAngleDeg ?? 100}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  if (Number.isFinite(v)) {
                                    updateTrigger(trg.id, {
                                      visionAngleDeg: Math.max(20, Math.min(360, v)),
                                    });
                                  }
                                }}
                                className="mt-0.5 w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                              />
                            </label>
                            <label className="block">
                              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                Vel. persecución (m/s)
                              </span>
                              <input
                                type="number"
                                disabled={blocked}
                                min={0.5}
                                max={9}
                                step={0.2}
                                value={trg.chaseSpeed ?? 2.6}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  if (Number.isFinite(v)) {
                                    updateTrigger(trg.id, {
                                      chaseSpeed: Math.max(0.5, Math.min(9, v)),
                                    });
                                  }
                                }}
                                className="mt-0.5 w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                              />
                            </label>
                            <label className="block">
                              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                Vidas que quita
                              </span>
                              <input
                                type="number"
                                disabled={blocked}
                                min={1}
                                max={5}
                                step={1}
                                value={trg.touchDamageLives ?? 1}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  if (Number.isFinite(v)) {
                                    updateTrigger(trg.id, {
                                      touchDamageLives: Math.max(
                                        1,
                                        Math.min(5, Math.round(v))
                                      ),
                                    });
                                  }
                                }}
                                className="mt-0.5 w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                              />
                            </label>
                          </div>

                          <label className="block">
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                              Persiste tras perder vista (s)
                            </span>
                            <input
                              type="number"
                              disabled={blocked}
                              min={0.5}
                              max={15}
                              step={0.5}
                              value={trg.loseSightSec ?? 2.5}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                if (Number.isFinite(v)) {
                                  updateTrigger(trg.id, {
                                    loseSightSec: Math.max(0.5, Math.min(15, v)),
                                  });
                                }
                              }}
                              className="mt-0.5 w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                            />
                          </label>

                          <label className="flex items-center gap-1.5 cursor-pointer text-[10px]">
                            <input
                              type="checkbox"
                              disabled={blocked}
                              checked={trg.requireLineOfSight !== false}
                              onChange={(e) =>
                                updateTrigger(trg.id, {
                                  requireLineOfSight: e.target.checked,
                                })
                              }
                              className="accent-rose-500"
                            />
                            <span>No atraviesa paredes (línea de visión)</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer text-[10px]">
                            <input
                              type="checkbox"
                              disabled={blocked}
                              checked={trg.respawnOnTouch !== false}
                              onChange={(e) =>
                                updateTrigger(trg.id, {
                                  respawnOnTouch: e.target.checked,
                                })
                              }
                              className="accent-rose-500"
                            />
                            <span>Volver al punto de control al tocar</span>
                          </label>

                          <label className="block">
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                              Mensaje al atrapar
                            </span>
                            <input
                              type="text"
                              disabled={blocked}
                              value={trg.alertMessage || ''}
                              onChange={(e) =>
                                updateTrigger(trg.id, {
                                  alertMessage: e.target.value,
                                })
                              }
                              placeholder="¡Te atrapó el guardia!"
                              className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                            />
                          </label>
                        </div>
                      )}

                      {trg.kind === 'info_trade' && (
                        <div className="space-y-1.5 text-[10.5px]">
                          <label className="block">
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                              Título / botón
                            </span>
                            <input
                              type="text"
                              disabled={blocked}
                              value={trg.tradeLabel || ''}
                              onChange={(e) =>
                                updateTrigger(trg.id, {
                                  tradeLabel: e.target.value,
                                })
                              }
                              placeholder="Pedir información secreta"
                              className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                            />
                          </label>

                          <div className="grid grid-cols-3 gap-1">
                            <label className="col-span-2 block">
                              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                Qué pide
                              </span>
                              <select
                                data-testid={`obj-npc-trg-paykind-${tIdx}`}
                                disabled={blocked}
                                value={trg.paymentKind || 'coins'}
                                onChange={(e) =>
                                  updateTrigger(trg.id, {
                                    paymentKind: e.target.value as NpcPaymentKind,
                                  })
                                }
                                className="mt-0.5 w-full px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                              >
                                {NPC_PAYMENT_KIND_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label className="block">
                              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                Cantidad
                              </span>
                              <input
                                type="number"
                                data-testid={`obj-npc-trg-amount-${tIdx}`}
                                disabled={blocked}
                                min={1}
                                step={1}
                                value={trg.priceAmount ?? 1}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  if (Number.isFinite(v)) {
                                    updateTrigger(trg.id, {
                                      priceAmount: Math.max(1, Math.round(v)),
                                    });
                                  }
                                }}
                                className="mt-0.5 w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                              />
                            </label>
                          </div>

                          {trg.paymentKind === 'item' && (
                            <div className="space-y-1">
                              <label className="block">
                                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                  Nombre del objeto / llave
                                </span>
                                <input
                                  type="text"
                                  list={
                                    knownItemNames.length ? itemDatalistId : undefined
                                  }
                                  disabled={blocked}
                                  value={trg.requiredItemName || ''}
                                  onChange={(e) =>
                                    updateTrigger(trg.id, {
                                      requiredItemName: e.target.value,
                                    })
                                  }
                                  placeholder="Ej: Llave"
                                  className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                                />
                              </label>
                              <label className="flex items-center gap-1.5 cursor-pointer text-[10px]">
                                <input
                                  type="checkbox"
                                  disabled={blocked}
                                  checked={trg.consumeItem !== false}
                                  onChange={(e) =>
                                    updateTrigger(trg.id, {
                                      consumeItem: e.target.checked,
                                    })
                                  }
                                  className="accent-amber-500"
                                />
                                <span>Entregar / consumir objeto</span>
                              </label>
                            </div>
                          )}

                          {trg.paymentKind === 'var' && (
                            <label className="block">
                              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                Variable personalizada
                              </span>
                              <input
                                type="text"
                                list={hudVarNames.length ? varDatalistId : undefined}
                                disabled={blocked}
                                value={trg.priceVarName || ''}
                                onChange={(e) =>
                                  updateTrigger(trg.id, {
                                    priceVarName: e.target.value,
                                  })
                                }
                                placeholder="Ej: Oro"
                                className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                              />
                            </label>
                          )}

                          <label className="block">
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                              Lo que pide el NPC
                            </span>
                            <textarea
                              rows={2}
                              disabled={blocked}
                              value={trg.offerText || ''}
                              onChange={(e) =>
                                updateTrigger(trg.id, {
                                  offerText: e.target.value,
                                })
                              }
                              className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 resize-y"
                            />
                          </label>

                          <label className="block">
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                              Información revelada
                            </span>
                            <textarea
                              rows={2}
                              data-testid={`obj-npc-trg-info-${tIdx}`}
                              disabled={blocked}
                              value={trg.infoText || ''}
                              onChange={(e) =>
                                updateTrigger(trg.id, {
                                  infoText: e.target.value,
                                })
                              }
                              className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 resize-y"
                            />
                          </label>

                          <label className="flex items-center gap-1.5 cursor-pointer text-[10px]">
                            <input
                              type="checkbox"
                              disabled={blocked}
                              checked={trg.rememberUnlocked !== false}
                              onChange={(e) =>
                                updateTrigger(trg.id, {
                                  rememberUnlocked: e.target.checked,
                                })
                              }
                              className="accent-amber-500"
                            />
                            <span>Recordar desbloqueado</span>
                          </label>

                          <div className="pt-1 border-t border-amber-400/30 space-y-1">
                            <div className="grid grid-cols-2 gap-1">
                              <input
                                type="number"
                                data-testid={`obj-npc-trg-score-${tIdx}`}
                                disabled={blocked}
                                placeholder="Puntos +"
                                value={trg.rewardScore ?? ''}
                                onChange={(e) =>
                                  updateTrigger(trg.id, {
                                    rewardScore:
                                      e.target.value === ''
                                        ? undefined
                                        : Number(e.target.value),
                                  })
                                }
                                className="font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                              />
                              <input
                                type="text"
                                data-testid={`obj-npc-trg-key-${tIdx}`}
                                disabled={blocked}
                                placeholder="Dar llave (opcional)"
                                value={trg.rewardKeyName || ''}
                                onChange={(e) =>
                                  updateTrigger(trg.id, {
                                    rewardKeyName: e.target.value || undefined,
                                  })
                                }
                                className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                              />
                            </div>
                            <select
                              data-testid={`obj-npc-trg-action-${tIdx}`}
                              disabled={blocked}
                              value={trg.worldActionKind || 'none'}
                              onChange={(e) =>
                                updateTrigger(trg.id, {
                                  worldActionKind: e.target.value as
                                    | 'none'
                                    | 'move_toggle'
                                    | 'show_hide',
                                })
                              }
                              className="w-full px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                            >
                              <option value="none">Acción extra: ninguna</option>
                              <option value="move_toggle">Abrir / mover objeto</option>
                              <option value="show_hide">Mostrar / ocultar objeto</option>
                            </select>
                            {(trg.worldActionKind === 'move_toggle' ||
                              trg.worldActionKind === 'show_hide') && (
                              <div className="space-y-1">
                                {renderTargetSelect(
                                  trg.targetObjId,
                                  (nextTargetId) =>
                                    updateTrigger(trg.id, { targetObjId: nextTargetId }),
                                  `obj-npc-trg-target-${tIdx}`
                                )}
                                {trg.worldActionKind === 'show_hide' && (
                                  <select
                                    disabled={blocked}
                                    value={trg.visibilityOp || 'show'}
                                    onChange={(e) =>
                                      updateTrigger(trg.id, {
                                        visibilityOp: e.target.value as TriggerVisibilityOp,
                                      })
                                    }
                                    className="w-full px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                  >
                                    {TRIGGER_VISIBILITY_OP_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {trg.kind === 'shop' && (
                        <div className="space-y-1.5 text-[10.5px]">
                          <label className="block">
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                              Nombre de la tienda
                            </span>
                            <input
                              type="text"
                              disabled={blocked}
                              value={trg.shopTitle || ''}
                              onChange={(e) =>
                                updateTrigger(trg.id, {
                                  shopTitle: e.target.value,
                                })
                              }
                              placeholder="Tienda del personaje"
                              className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                              Saludo
                            </span>
                            <input
                              type="text"
                              disabled={blocked}
                              value={trg.shopGreeting || ''}
                              onChange={(e) =>
                                updateTrigger(trg.id, {
                                  shopGreeting: e.target.value,
                                })
                              }
                              placeholder="Elegí lo que necesites:"
                              className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                            />
                          </label>

                          <div className="space-y-1.5 pt-1 border-t border-sky-400/25">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-semibold text-sky-800 dark:text-sky-200">
                                Artículos ({trg.shopItems?.length || 0})
                              </span>
                              <button
                                type="button"
                                data-testid={`obj-npc-trg-add-item-${tIdx}`}
                                disabled={blocked || (trg.shopItems?.length || 0) >= 20}
                                onClick={() => addShopItem(trg.id, 'item')}
                                className="px-1.5 py-0.5 rounded border border-sky-400/60 bg-sky-500/15 hover:bg-sky-500/25 text-sky-800 dark:text-sky-200 text-[9.5px] font-medium flex items-center gap-0.5 disabled:opacity-40"
                              >
                                <Plus className="w-2.5 h-2.5" />
                                <span>Agregar artículo</span>
                              </button>
                            </div>

                            {(trg.shopItems || []).map((item, iIdx) => (
                              <div
                                key={item.id}
                                data-testid={`obj-npc-shop-item-${tIdx}-${iIdx}`}
                                className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700/80 bg-white/85 dark:bg-zinc-900/85 space-y-1"
                              >
                                <div className="flex items-center gap-1">
                                  <input
                                    type="text"
                                    disabled={blocked}
                                    value={item.name}
                                    onChange={(e) =>
                                      updateShopItem(trg.id, item.id, {
                                        name: e.target.value,
                                      })
                                    }
                                    placeholder="Nombre del artículo"
                                    className="flex-1 min-w-0 px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10.5px] font-medium"
                                  />
                                  <button
                                    type="button"
                                    disabled={blocked}
                                    onClick={() => removeShopItem(trg.id, item.id)}
                                    className="p-0.5 text-zinc-400 hover:text-red-500 shrink-0"
                                    title="Quitar artículo"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 gap-1">
                                  <select
                                    disabled={blocked}
                                    value={item.kind}
                                    onChange={(e) =>
                                      updateShopItem(trg.id, item.id, {
                                        kind: e.target.value as NpcShopItemKind,
                                      })
                                    }
                                    className="px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                  >
                                    {NPC_SHOP_ITEM_KIND_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                  <select
                                    disabled={blocked}
                                    value={item.currency}
                                    onChange={(e) =>
                                      updateShopItem(trg.id, item.id, {
                                        currency: e.target.value as CollectibleCurrency,
                                      })
                                    }
                                    className="px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                  >
                                    {COLLECTIBLE_CURRENCY_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div className="grid grid-cols-2 gap-1">
                                  <label className="block">
                                    <span className="text-[9.5px] text-zinc-500 dark:text-zinc-400">
                                      Precio
                                    </span>
                                    <input
                                      type="number"
                                      disabled={blocked}
                                      min={0}
                                      step={1}
                                      value={item.price}
                                      onChange={(e) => {
                                        const v = Number(e.target.value);
                                        if (Number.isFinite(v)) {
                                          updateShopItem(trg.id, item.id, {
                                            price: Math.max(0, Math.round(v)),
                                          });
                                        }
                                      }}
                                      className="mt-0.5 w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                    />
                                  </label>
                                  <label className="block">
                                    <span className="text-[9.5px] text-zinc-500 dark:text-zinc-400">
                                      Stock (0 = ilim.)
                                    </span>
                                    <input
                                      type="number"
                                      disabled={blocked}
                                      min={0}
                                      step={1}
                                      value={item.stock}
                                      onChange={(e) => {
                                        const v = Number(e.target.value);
                                        if (Number.isFinite(v)) {
                                          updateShopItem(trg.id, item.id, {
                                            stock: Math.max(0, Math.round(v)),
                                          });
                                        }
                                      }}
                                      className="mt-0.5 w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                    />
                                  </label>
                                </div>

                                {item.currency === 'var' && (
                                  <input
                                    type="text"
                                    list={hudVarNames.length ? varDatalistId : undefined}
                                    disabled={blocked}
                                    value={item.priceVarName || ''}
                                    onChange={(e) =>
                                      updateShopItem(trg.id, item.id, {
                                        priceVarName: e.target.value,
                                      })
                                    }
                                    placeholder="Variable de pago (ej: Oro)"
                                    className="w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                  />
                                )}

                                {item.kind === 'key' && (
                                  <input
                                    type="text"
                                    disabled={blocked}
                                    value={item.keyName || ''}
                                    onChange={(e) =>
                                      updateShopItem(trg.id, item.id, {
                                        keyName: e.target.value,
                                      })
                                    }
                                    placeholder="Nombre de llave (ej: Llave maestra)"
                                    className="w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                  />
                                )}

                                {item.kind === 'heal' && (
                                  <label className="flex items-center justify-between gap-1 text-[10px]">
                                    <span className="text-zinc-500">Vidas +</span>
                                    <input
                                      type="number"
                                      disabled={blocked}
                                      min={1}
                                      max={5}
                                      step={1}
                                      value={item.healLives ?? 1}
                                      onChange={(e) => {
                                        const v = Number(e.target.value);
                                        if (Number.isFinite(v)) {
                                          updateShopItem(trg.id, item.id, {
                                            healLives: Math.max(
                                              1,
                                              Math.min(5, Math.round(v))
                                            ),
                                          });
                                        }
                                      }}
                                      className="w-20 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                    />
                                  </label>
                                )}

                                {(item.kind === 'points' || item.kind === 'item') && (
                                  <label className="flex items-center justify-between gap-1 text-[10px]">
                                    <span className="text-zinc-500">Puntos +</span>
                                    <input
                                      type="number"
                                      disabled={blocked}
                                      step={5}
                                      value={item.pointsAmount ?? (item.kind === 'points' ? 50 : 0)}
                                      onChange={(e) => {
                                        const v = Number(e.target.value);
                                        if (Number.isFinite(v)) {
                                          updateShopItem(trg.id, item.id, {
                                            pointsAmount: Math.round(v),
                                          });
                                        }
                                      }}
                                      className="w-20 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                    />
                                  </label>
                                )}

                                {item.kind === 'var' && (
                                  <div className="grid grid-cols-3 gap-1">
                                    <input
                                      type="text"
                                      list={hudVarNames.length ? varDatalistId : undefined}
                                      disabled={blocked}
                                      value={item.varName || ''}
                                      onChange={(e) =>
                                        updateShopItem(trg.id, item.id, {
                                          varName: e.target.value,
                                        })
                                      }
                                      placeholder="Variable"
                                      className="col-span-2 px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                    />
                                    <input
                                      type="number"
                                      disabled={blocked}
                                      step={1}
                                      value={item.varDelta ?? 1}
                                      onChange={(e) => {
                                        const v = Number(e.target.value);
                                        if (Number.isFinite(v)) {
                                          updateShopItem(trg.id, item.id, {
                                            varDelta: v,
                                          });
                                        }
                                      }}
                                      className="font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                    />
                                  </div>
                                )}

                                <input
                                  type="text"
                                  disabled={blocked}
                                  value={item.description || ''}
                                  onChange={(e) =>
                                    updateShopItem(trg.id, item.id, {
                                      description: e.target.value,
                                    })
                                  }
                                  placeholder="Descripción breve (opcional)"
                                  className="w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                />

                                <input
                                  type="text"
                                  data-testid={`obj-npc-shop-reply-${tIdx}-${iIdx}`}
                                  disabled={blocked}
                                  value={item.rewardMessage || ''}
                                  onChange={(e) =>
                                    updateShopItem(trg.id, item.id, {
                                      rewardMessage: e.target.value || undefined,
                                    })
                                  }
                                  placeholder="Respuesta al comprar (opcional)"
                                  className="w-full px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                />

                                <select
                                  data-testid={`obj-npc-shop-action-${tIdx}-${iIdx}`}
                                  disabled={blocked}
                                  value={item.worldActionKind || 'none'}
                                  onChange={(e) =>
                                    updateShopItem(trg.id, item.id, {
                                      worldActionKind: e.target.value as
                                        | 'none'
                                        | 'move_toggle'
                                        | 'show_hide',
                                    })
                                  }
                                  className="w-full px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                >
                                  <option value="none">Acción al comprar: ninguna</option>
                                  <option value="move_toggle">Abrir / mover objeto</option>
                                  <option value="show_hide">Mostrar / ocultar objeto</option>
                                </select>

                                {(item.worldActionKind === 'move_toggle' ||
                                  item.worldActionKind === 'show_hide') && (
                                  <div className="space-y-1">
                                    {renderTargetSelect(
                                      item.targetObjId,
                                      (nextTargetId) =>
                                        updateShopItem(trg.id, item.id, {
                                          targetObjId: nextTargetId,
                                        }),
                                      `obj-npc-shop-target-${tIdx}-${iIdx}`
                                    )}
                                    {item.worldActionKind === 'show_hide' && (
                                      <select
                                        disabled={blocked}
                                        value={item.visibilityOp || 'show'}
                                        onChange={(e) =>
                                          updateShopItem(trg.id, item.id, {
                                            visibilityOp: e.target.value as TriggerVisibilityOp,
                                          })
                                        }
                                        className="w-full px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                                      >
                                        {TRIGGER_VISIBILITY_OP_OPTIONS.map((opt) => (
                                          <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                          </option>
                                        ))}
                                      </select>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dialogue Builder */}
          <div className="pt-1.5 border-t border-emerald-500/20 space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10.5px] font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-1">
                <MessageSquare className="w-3 h-3 shrink-0" />
                <span>Diálogo ({npc.nodes.length})</span>
              </span>
              <button
                type="button"
                data-testid="obj-npc-add-node-btn"
                disabled={blocked}
                onClick={addNode}
                className="px-1.5 py-0.5 rounded border border-emerald-500/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-200 text-[10px] font-medium flex items-center gap-0.5"
              >
                <Plus className="w-2.5 h-2.5" />
                <span>Nueva línea</span>
              </button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-0.5">
              {npc.nodes.map((node, nodeIdx) => (
                <div
                  key={node.id}
                  data-testid={`obj-npc-node-${nodeIdx}`}
                  className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700/80 bg-white/80 dark:bg-zinc-900/80 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                      Línea #{nodeIdx + 1}
                      {nodeIdx === 0 ? ' (Inicio)' : ''}
                    </span>
                    {npc.nodes.length > 1 && (
                      <button
                        type="button"
                        disabled={blocked}
                        onClick={() => removeNode(node.id)}
                        className="p-0.5 text-zinc-400 hover:text-red-500"
                        title="Eliminar esta línea"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <textarea
                    rows={2}
                    data-testid={`obj-npc-node-text-${nodeIdx}`}
                    disabled={blocked}
                    value={node.text}
                    onChange={(e) => updateNode(node.id, { text: e.target.value })}
                    placeholder="¿Qué dice la persona?"
                    className="w-full px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[11px] leading-snug resize-y"
                  />

                  {(node.choices || []).length === 0 && (
                    <label className="flex items-center justify-between gap-1.5 text-[10.5px]">
                      <span className="text-zinc-500 dark:text-zinc-400 shrink-0">
                        Al continuar [E]:
                      </span>
                      <select
                        disabled={blocked}
                        value={node.nextNodeId || ''}
                        onChange={(e) =>
                          updateNode(node.id, {
                            nextNodeId: e.target.value || null,
                          })
                        }
                        className="flex-1 min-w-0 px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10.5px]"
                      >
                        <option value="">Terminar charla</option>
                        {npc.nodes.map((targetNode, tIdx) =>
                          targetNode.id !== node.id ? (
                            <option key={targetNode.id} value={targetNode.id}>
                              Ir a Línea #{tIdx + 1}:{' '}
                              {targetNode.text.slice(0, 22)}
                            </option>
                          ) : null
                        )}
                      </select>
                    </label>
                  )}

                  {/* Player choices */}
                  <div className="space-y-1">
                    {(node.choices || []).map((choice, cIdx) => {
                      const effectKey = `${node.id}:${choice.id}`;
                      const showEffects = !!expandedChoiceEffects[effectKey];
                      return (
                        <div
                          key={choice.id}
                          className="p-1 rounded border border-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-1"
                        >
                          <div className="flex items-center gap-1">
                            <span className="font-mono-num text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                              {cIdx + 1}.
                            </span>
                            <input
                              type="text"
                              data-testid={`obj-npc-choice-label-${nodeIdx}-${cIdx}`}
                              disabled={blocked}
                              value={choice.label}
                              onChange={(e) =>
                                updateChoice(node.id, choice.id, {
                                  label: e.target.value,
                                })
                              }
                              placeholder="Respuesta del jugador"
                              className="flex-1 min-w-0 px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10.5px]"
                            />
                            <button
                              type="button"
                              disabled={blocked}
                              onClick={() => removeChoice(node.id, choice.id)}
                              className="p-0.5 text-zinc-400 hover:text-red-500 shrink-0"
                              title="Quitar opción"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            <select
                              disabled={blocked}
                              value={choice.nextNodeId || ''}
                              onChange={(e) =>
                                updateChoice(node.id, choice.id, {
                                  nextNodeId: e.target.value || null,
                                })
                              }
                              className="flex-1 min-w-0 px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[10px]"
                            >
                              <option value="">↳ Terminar charla</option>
                              {npc.nodes.map((targetNode, tIdx) => (
                                <option key={targetNode.id} value={targetNode.id}>
                                  ↳ Línea #{tIdx + 1}: {targetNode.text.slice(0, 20)}
                                </option>
                              ))}
                            </select>
                            {(() => {
                              const effectCount = countChoiceEffects(choice);
                              return (
                                <button
                                  type="button"
                                  data-testid={`obj-npc-choice-effects-btn-${nodeIdx}-${cIdx}`}
                                  onClick={() =>
                                    setExpandedChoiceEffects((prev) => ({
                                      ...prev,
                                      [effectKey]: !prev[effectKey],
                                    }))
                                  }
                                  className={`px-1.5 py-0.5 rounded border text-[9.5px] shrink-0 ${
                                    effectCount > 0
                                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 font-semibold'
                                      : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300'
                                  }`}
                                >
                                  {showEffects
                                    ? 'Ocultar'
                                    : effectCount > 0
                                    ? `Efectos (${effectCount})`
                                    : 'Efectos'}
                                </button>
                              );
                            })()}
                          </div>

                          {showEffects && (
                            <div className="pt-1 border-t border-emerald-500/20 space-y-1 text-[10px]">
                              <div className="grid grid-cols-2 gap-1">
                                <input
                                  type="text"
                                  disabled={blocked}
                                  placeholder="Requiere llave"
                                  value={choice.requiredKeyName || ''}
                                  onChange={(e) =>
                                    updateChoice(node.id, choice.id, {
                                      requiredKeyName: e.target.value || undefined,
                                    })
                                  }
                                  className="px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                                />
                                <input
                                  type="text"
                                  data-testid={`obj-npc-choice-req-item-${nodeIdx}-${cIdx}`}
                                  disabled={blocked}
                                  list={knownItemNames.length ? itemDatalistId : undefined}
                                  placeholder="Requiere ítem"
                                  value={choice.requiredItemName || ''}
                                  onChange={(e) =>
                                    updateChoice(node.id, choice.id, {
                                      requiredItemName: e.target.value || undefined,
                                    })
                                  }
                                  className="px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                                />
                                <input
                                  type="number"
                                  data-testid={`obj-npc-choice-req-score-${nodeIdx}-${cIdx}`}
                                  disabled={blocked}
                                  min={0}
                                  placeholder="Puntaje mín."
                                  value={choice.requiredScore ?? ''}
                                  onChange={(e) =>
                                    updateChoice(node.id, choice.id, {
                                      requiredScore:
                                        e.target.value === ''
                                          ? undefined
                                          : Math.max(0, Number(e.target.value)),
                                    })
                                  }
                                  className="font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                                />
                                <label className="flex items-center gap-1 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    disabled={blocked}
                                    checked={!!choice.consumeKey}
                                    onChange={(e) =>
                                      updateChoice(node.id, choice.id, {
                                        consumeKey: e.target.checked,
                                      })
                                    }
                                    className="accent-emerald-500"
                                  />
                                  <span>Consumir llave</span>
                                </label>
                                <input
                                  type="number"
                                  data-testid={`obj-npc-choice-reward-score-${nodeIdx}-${cIdx}`}
                                  disabled={blocked}
                                  placeholder="Puntos (+/-)"
                                  value={choice.rewardScore ?? ''}
                                  onChange={(e) =>
                                    updateChoice(node.id, choice.id, {
                                      rewardScore:
                                        e.target.value === ''
                                          ? undefined
                                          : Number(e.target.value),
                                    })
                                  }
                                  className="font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                                />
                                <input
                                  type="number"
                                  data-testid={`obj-npc-choice-reward-coins-${nodeIdx}-${cIdx}`}
                                  disabled={blocked}
                                  placeholder="Monedas (+/-)"
                                  value={choice.rewardCoins ?? ''}
                                  onChange={(e) =>
                                    updateChoice(node.id, choice.id, {
                                      rewardCoins:
                                        e.target.value === ''
                                          ? undefined
                                          : Number(e.target.value),
                                    })
                                  }
                                  className="font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                                />
                                <input
                                  type="number"
                                  data-testid={`obj-npc-choice-heal-lives-${nodeIdx}-${cIdx}`}
                                  disabled={blocked}
                                  placeholder="Vidas (+/-)"
                                  value={choice.healLives ?? ''}
                                  onChange={(e) =>
                                    updateChoice(node.id, choice.id, {
                                      healLives:
                                        e.target.value === ''
                                          ? undefined
                                          : Number(e.target.value),
                                    })
                                  }
                                  className="font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                                />
                                <input
                                  type="text"
                                  disabled={blocked}
                                  placeholder="Dar llave"
                                  value={choice.giveKeyName || ''}
                                  onChange={(e) =>
                                    updateChoice(node.id, choice.id, {
                                      giveKeyName: e.target.value || undefined,
                                    })
                                  }
                                  className="px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                                />
                              </div>
                              <input
                                type="text"
                                data-testid={`obj-npc-choice-give-item-${nodeIdx}-${cIdx}`}
                                disabled={blocked}
                                placeholder="Dar ítem en mochila (opcional)"
                                value={choice.giveItemName || ''}
                                onChange={(e) =>
                                  updateChoice(node.id, choice.id, {
                                    giveItemName: e.target.value || undefined,
                                  })
                                }
                                className="w-full px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                              />
                              <select
                                data-testid={`obj-npc-choice-action-${nodeIdx}-${cIdx}`}
                                disabled={blocked}
                                value={choice.actionKind || 'none'}
                                onChange={(e) =>
                                  updateChoice(node.id, choice.id, {
                                    actionKind: e.target.value as NpcWorldActionKind,
                                  })
                                }
                                className="w-full px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                              >
                                <option value="none">Acción en escena: ninguna</option>
                                <option value="move_toggle">Abrir / mover objeto</option>
                                <option value="show_hide">Mostrar / ocultar objeto</option>
                                <option value="teleport">Teletransportar jugador</option>
                                <option value="win">Ganar el nivel</option>
                                <option value="restart_level">Reiniciar nivel</option>
                              </select>
                              {(choice.actionKind === 'move_toggle' ||
                                choice.actionKind === 'show_hide' ||
                                choice.actionKind === 'teleport') && (
                                <div className="space-y-1">
                                  {renderTargetSelect(
                                    choice.targetObjId,
                                    (nextTargetId) =>
                                      updateChoice(node.id, choice.id, {
                                        targetObjId: nextTargetId,
                                      }),
                                    `obj-npc-choice-target-${nodeIdx}-${cIdx}`
                                  )}
                                  {choice.actionKind === 'show_hide' && (
                                    <select
                                      disabled={blocked}
                                      value={choice.visibilityOp || 'show'}
                                      onChange={(e) =>
                                        updateChoice(node.id, choice.id, {
                                          visibilityOp: e.target.value as TriggerVisibilityOp,
                                        })
                                      }
                                      className="w-full px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                                    >
                                      {TRIGGER_VISIBILITY_OP_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                          {opt.label}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      data-testid={`obj-npc-add-choice-${nodeIdx}`}
                      disabled={blocked}
                      onClick={() => addChoice(node.id)}
                      className="w-full px-1.5 py-0.5 rounded border border-dashed border-emerald-500/45 hover:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[10px] font-medium flex items-center justify-center gap-1"
                    >
                      <Plus className="w-2.5 h-2.5" />
                      <span>Agregar opción de respuesta</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


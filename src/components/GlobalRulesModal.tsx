import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Coins,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  Film,
  ListChecks,
  MessageSquare,
  Plus,
  ScrollText,
  Search,
  ShoppingBag,
  Trash2,
  User,
  Variable,
  X,
  Zap,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  EngineSnapshot,
  ObjectCollectibleConfig,
  ObjectMotionConfig,
  ObjectNpcConfig,
  ObjectTriggerRule,
  PlayHudConfig,
  PlayQuestDef,
  PlayQuestGoalKind,
  PlayVariableDef,
  PlayVariableIcon,
  SceneGroupView,
  SceneObjectView,
} from '../types/scene';
import {
  COLLECTIBLE_KIND_OPTIONS,
  NPC_TRIGGER_KIND_OPTIONS,
  PLAY_QUEST_GOAL_OPTIONS,
  TRIGGER_ACTION_OPTIONS,
  TRIGGER_CONDITION_OPTIONS,
  TRIGGER_EVENT_OPTIONS,
  formatCollectiblePrice,
  makeDefaultTriggerRule,
  makeNpcTriggerId,
  makeTriggerRuleId,
} from '../utils/gameLogic';
import {
  CollectibleBehaviorPanel,
  MotionBehaviorPanel,
  NpcBehaviorPanel,
  TriggersBehaviorPanel,
} from './GameBehaviorPanels';

type RulesTab =
  | 'all'
  | 'triggers'
  | 'npcs'
  | 'collectibles'
  | 'motion'
  | 'quests_vars';

export interface GlobalRulesModalProps {
  snapshot: EngineSnapshot;
  onClose: () => void;
  onSelectObjectByUid: (uid: number) => void;
  onSelectGroupById: (gid: number) => void;
  onSetObjectTriggerZone: (uid: number, enabled: boolean) => void;
  onSetObjectTriggers: (uid: number, triggers: ObjectTriggerRule[]) => void;
  onSetObjectNpc: (uid: number, config: ObjectNpcConfig | null) => void;
  onAddNpcWaypointHere: (uid: number) => void;
  onToggleNpcPlaceWaypoint: (uid: number) => void;
  onToggleNpcPreview: (uid: number) => void;
  onSetObjectCollectible: (
    uid: number,
    config: ObjectCollectibleConfig | null
  ) => void;
  onSetObjectMotionPreset: (uid: number, presetId: string) => void;
  onSetObjectMotion: (uid: number, motion: ObjectMotionConfig | null) => void;
  onCaptureObjMotionKeyframe: (uid: number, slotId?: string) => void;
  onGoToObjMotionKeyframe: (uid: number, kfId: string) => void;
  onDeleteObjMotionKeyframe: (uid: number, kfId: string) => void;
  onToggleObjMotionPreview: (uid: number) => void;
  onSetGroupTriggerZone: (gid: number, enabled: boolean) => void;
  onSetGroupTriggers: (gid: number, triggers: ObjectTriggerRule[]) => void;
  onSetGroupCollectible: (
    gid: number,
    config: ObjectCollectibleConfig | null
  ) => void;
  onSetGroupMotionPreset: (gid: number, presetId: string) => void;
  onSetGroupMotion: (gid: number, motion: ObjectMotionConfig | null) => void;
  onCaptureGroupMotionKeyframe: (gid: number, slotId?: string) => void;
  onGoToGroupMotionKeyframe: (gid: number, kfId: string) => void;
  onDeleteGroupMotionKeyframe: (gid: number, kfId: string) => void;
  onToggleGroupMotionPreview: (gid: number) => void;
  onSetPlayHud: (patch: Partial<PlayHudConfig>) => void;
  onAddPlayVariable: () => void;
  onUpdatePlayVariable: (id: string, patch: Partial<PlayVariableDef>) => void;
  onRemovePlayVariable: (id: string) => void;
  onAddPlayQuest: () => void;
  onUpdatePlayQuest: (id: string, patch: Partial<PlayQuestDef>) => void;
  onRemovePlayQuest: (id: string) => void;
}

type OwnerRef =
  | { kind: 'obj'; obj: SceneObjectView; key: string; name: string }
  | { kind: 'group'; grp: SceneGroupView; key: string; name: string };

interface TriggerEntry {
  owner: OwnerRef;
  rule: ObjectTriggerRule;
  ruleIndex: number;
  summary: string;
  warnings: string[];
  searchText: string;
}

interface NpcEntry {
  obj: SceneObjectView;
  npc: ObjectNpcConfig;
  warnings: string[];
  searchText: string;
}

interface CollectibleEntry {
  owner: OwnerRef;
  config: ObjectCollectibleConfig;
  summary: string;
  warnings: string[];
  searchText: string;
}

interface MotionEntry {
  owner: OwnerRef;
  motion: ObjectMotionConfig;
  summary: string;
  warnings: string[];
  searchText: string;
}

const VARIABLE_ICON_OPTIONS: { value: PlayVariableIcon; label: string }[] = [
  { value: 'star', label: '★' },
  { value: 'gem', label: '◆' },
  { value: 'key', label: '🔑' },
  { value: 'zap', label: '⚡' },
  { value: 'flag', label: '⚑' },
];

export const GlobalRulesModal: React.FC<GlobalRulesModalProps> = ({
  snapshot,
  onClose,
  onSelectObjectByUid,
  onSelectGroupById,
  onSetObjectTriggerZone,
  onSetObjectTriggers,
  onSetObjectNpc,
  onAddNpcWaypointHere,
  onToggleNpcPlaceWaypoint,
  onToggleNpcPreview,
  onSetObjectCollectible,
  onSetObjectMotionPreset,
  onSetObjectMotion,
  onCaptureObjMotionKeyframe,
  onGoToObjMotionKeyframe,
  onDeleteObjMotionKeyframe,
  onToggleObjMotionPreview,
  onSetGroupTriggerZone,
  onSetGroupTriggers,
  onSetGroupCollectible,
  onSetGroupMotionPreset,
  onSetGroupMotion,
  onCaptureGroupMotionKeyframe,
  onGoToGroupMotionKeyframe,
  onDeleteGroupMotionKeyframe,
  onToggleGroupMotionPreview,
  onSetPlayHud,
  onAddPlayVariable,
  onUpdatePlayVariable,
  onRemovePlayVariable,
  onAddPlayQuest,
  onUpdatePlayQuest,
  onRemovePlayQuest,
}) => {
  const [tab, setTab] = useState<RulesTab>('all');
  const [search, setSearch] = useState('');
  const [onlyAlerts, setOnlyAlerts] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [addTriggerOpen, setAddTriggerOpen] = useState(false);
  const [newTriggerTarget, setNewTriggerTarget] = useState<string>('');
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (addTriggerOpen) {
          setAddTriggerOpen(false);
        } else {
          onCloseRef.current();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [addTriggerOpen]);

  const activeLevel = snapshot.levels[snapshot.activeLevelIndex];

  const targetExists = (refId: string | null | undefined): boolean => {
    if (!refId) return false;
    if (refId.startsWith('group:')) {
      const gid = Number(refId.slice(6));
      return snapshot.groups.some((g) => g.id === gid);
    }
    return snapshot.objects.some((o) => o.id === refId);
  };

  const resolveTargetName = (refId: string | null | undefined): string => {
    if (!refId) return 'sin elegir';
    if (refId.startsWith('group:')) {
      const gid = Number(refId.slice(6));
      const g = snapshot.groups.find((x) => x.id === gid);
      return g ? g.nombre : 'grupo eliminado';
    }
    const o = snapshot.objects.find((x) => x.id === refId);
    return o ? o.nombre : 'objeto eliminado';
  };

  const eligibleObjects = useMemo(
    () =>
      snapshot.objects.filter(
        (o) => o.tipo !== 'Punto' && o.tipo !== 'Segmento'
      ),
    [snapshot.objects]
  );

  const summarizeTrigger = (r: ObjectTriggerRule): {
    summary: string;
    warnings: string[];
  } => {
    const evLabel =
      TRIGGER_EVENT_OPTIONS.find((x) => x.value === r.event)?.label ?? r.event;
    const actLabel =
      TRIGGER_ACTION_OPTIONS.find((x) => x.value === r.action)?.label ??
      r.action;
    const condLabel =
      r.conditionKind && r.conditionKind !== 'none'
        ? TRIGGER_CONDITION_OPTIONS.find((x) => x.value === r.conditionKind)
            ?.label ?? r.conditionKind
        : null;
    const warnings: string[] = [];

    let detail = '';
    if (r.action === 'message') {
      detail = r.messageText ? `«${r.messageText.slice(0, 48)}»` : 'sin texto';
      if (!r.messageText?.trim()) warnings.push('Falta texto del mensaje');
    } else if (r.action === 'add_score') {
      const pts = r.points ?? 0;
      detail = `${pts >= 0 ? '+' : ''}${pts} pts`;
    } else if (r.action === 'give_item') {
      detail = r.rewardItemName?.trim() || 'sin nombre';
      if (!r.rewardItemName?.trim()) warnings.push('Falta nombre del premio');
    } else if (r.action === 'var_op') {
      const vn = r.varName?.trim() || '';
      detail = vn
        ? `${vn} ${r.varOp === 'set' ? '=' : '+'} ${r.varValue ?? 0}`
        : 'sin variable';
      if (!vn) warnings.push('Falta nombre de variable');
    } else if (r.action === 'move_toggle' || r.action === 'show_hide') {
      detail = resolveTargetName(r.targetObjId);
      if (!r.targetObjId || !targetExists(r.targetObjId)) {
        warnings.push('Objeto destino no encontrado');
      }
    } else if (r.action === 'damage' || r.action === 'heal') {
      detail = `${r.livesDelta ?? 1} ${
        (r.livesDelta ?? 1) === 1 ? 'corazón' : 'corazones'
      }`;
    } else if (r.action === 'teleport' && r.teleportPos) {
      detail = `(${r.teleportPos.x.toFixed(1)}, ${r.teleportPos.y.toFixed(
        1
      )}, ${r.teleportPos.z.toFixed(1)}) m`;
    } else if (r.action === 'complete_quest') {
      const qList = snapshot.playHud.quests || [];
      if (!r.questId) {
        detail = 'primera pendiente';
        if (qList.length === 0) warnings.push('No hay misiones creadas');
      } else {
        const found = qList.find((x) => x.id === r.questId);
        detail = found ? `«${found.title}»` : 'misión eliminada';
        if (!found) warnings.push('Misión destino no encontrada');
      }
    } else if (r.action === 'play_cinematic') {
      const kfs = snapshot.keyframes || [];
      if (kfs.length === 0) {
        detail = 'sin vistas guardadas';
        warnings.push('No hay keyframes de cámara guardados');
      } else {
        const s = r.cinematicStartId || kfs[0].id;
        const e = r.cinematicEndId || kfs[kfs.length - 1].id;
        const sExists = !r.cinematicStartId || kfs.some((k) => k.id === r.cinematicStartId);
        const eExists = !r.cinematicEndId || kfs.some((k) => k.id === r.cinematicEndId);
        const range = s === e ? `vista ${s}` : `${s} → ${e}`;
        detail = r.cinematicTitle?.trim()
          ? `${range} · «${r.cinematicTitle.trim()}»`
          : range;
        if (!sExists || !eExists) {
          warnings.push('Alguna vista del rango fue eliminada');
        }
      }
    }

    if (
      (r.event === 'object_enter' || r.event === 'object_exit') &&
      !r.requiredObjectRef &&
      !r.requiredObjectName?.trim()
    ) {
      warnings.push('Sin objeto requerido (reacciona a cualquiera)');
    }
    if (r.conditionKind === 'has_key' && !r.conditionKeyName?.trim()) {
      warnings.push('Falta nombre de llave en la condición');
    }
    if (r.conditionKind === 'var_gte' && !r.conditionVarName?.trim()) {
      warnings.push('Falta nombre de variable en la condición');
    }

    const parts = [
      evLabel,
      condLabel ? `si ${condLabel}` : '',
      `→ ${actLabel}${detail ? `: ${detail}` : ''}`,
      r.once ? '(1 vez)' : '',
    ].filter(Boolean);
    return { summary: parts.join(' '), warnings };
  };

  const triggerEntries = useMemo<TriggerEntry[]>(() => {
    const out: TriggerEntry[] = [];
    const pushOwner = (owner: OwnerRef, list: ObjectTriggerRule[] | undefined) => {
      (list || []).forEach((rule, ruleIndex) => {
        const { summary, warnings } = summarizeTrigger(rule);
        const targetNm = rule.targetObjId ? resolveTargetName(rule.targetObjId) : '';
        out.push({
          owner,
          rule,
          ruleIndex,
          summary,
          warnings,
          searchText: [
            owner.name,
            summary,
            rule.messageText,
            rule.varName,
            rule.conditionKeyName,
            rule.conditionVarName,
            rule.rewardItemName,
            rule.requiredObjectName,
            targetNm,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase(),
        });
      });
    };
    for (const o of eligibleObjects) {
      if (o.triggers?.length) {
        pushOwner(
          { kind: 'obj', obj: o, key: `obj:${o.uid}`, name: o.nombre },
          o.triggers
        );
      }
    }
    for (const g of snapshot.groups) {
      if (g.triggers?.length) {
        pushOwner(
          { kind: 'group', grp: g, key: `grp:${g.id}`, name: g.nombre },
          g.triggers
        );
      }
    }
    return out;
  }, [eligibleObjects, snapshot.groups, snapshot.playHud.quests]);

  const npcEntries = useMemo<NpcEntry[]>(() => {
    return eligibleObjects
      .filter((o) => !!o.npc?.enabled)
      .map((o) => {
        const npc = o.npc!;
        const warnings: string[] = [];
        const nodeIds = new Set(npc.nodes.map((n) => n.id));
        if (npc.behaviorMode === 'patrol' && npc.waypoints.length < 2) {
          warnings.push('Patrulla con menos de 2 puntos');
        }
        npc.nodes.forEach((n) => {
          if (n.nextNodeId && !nodeIds.has(n.nextNodeId)) {
            warnings.push('Diálogo apunta a un nodo inexistente');
          }
          (n.choices || []).forEach((c) => {
            if (c.nextNodeId && !nodeIds.has(c.nextNodeId)) {
              warnings.push(`Opción «${c.label}» apunta a nodo inexistente`);
            }
            if (
              (c.actionKind === 'move_toggle' || c.actionKind === 'show_hide') &&
              (!c.targetObjId || !targetExists(c.targetObjId))
            ) {
              warnings.push(`Opción «${c.label}» sin objeto destino`);
            }
          });
        });
        (npc.triggers || []).forEach((t) => {
          if (t.kind === 'shop' && !(t.shopItems?.length)) {
            warnings.push('Tienda sin artículos');
          }
          if (t.kind === 'info_trade') {
            if (t.paymentKind === 'item' && !t.requiredItemName?.trim()) {
              warnings.push('Intercambio pide objeto sin nombre');
            }
            if (t.paymentKind === 'var' && !t.priceVarName?.trim()) {
              warnings.push('Intercambio pide variable sin nombre');
            }
            if (
              t.worldActionKind &&
              t.worldActionKind !== 'none' &&
              (!t.targetObjId || !targetExists(t.targetObjId))
            ) {
              warnings.push('Intercambio sin objeto destino');
            }
          }
        });
        const uniqueWarnings = Array.from(new Set(warnings));
        const searchText = [
          o.nombre,
          npc.role,
          ...npc.nodes.map((n) =>
            [n.text, ...(n.choices || []).map((c) => `${c.label} ${c.giveKeyName || ''} ${c.giveItemName || ''} ${c.varName || ''}`)].join(' ')
          ),
          ...(npc.triggers || []).map((t) =>
            [
              t.kind,
              t.tradeLabel,
              t.offerText,
              t.infoText,
              t.shopTitle,
              t.requiredItemName,
              t.priceVarName,
              ...(t.shopItems || []).map((it) => `${it.name} ${it.keyName || ''} ${it.varName || ''}`),
            ]
              .filter(Boolean)
              .join(' ')
          ),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return { obj: o, npc, warnings: uniqueWarnings, searchText };
      });
  }, [eligibleObjects, snapshot.groups]);

  const collectibleEntries = useMemo<CollectibleEntry[]>(() => {
    const out: CollectibleEntry[] = [];
    const build = (owner: OwnerRef, cfg: ObjectCollectibleConfig) => {
      const kindLabel =
        COLLECTIBLE_KIND_OPTIONS.find((k) => k.value === cfg.kind)?.label ??
        cfg.kind;
      const warnings: string[] = [];
      if (cfg.kind === 'key' && !cfg.keyName?.trim()) {
        warnings.push('Llave sin nombre');
      }
      if (cfg.priceCurrency === 'var' && (cfg.price ?? 0) > 0 && !cfg.priceVarName?.trim()) {
        warnings.push('Precio en variable sin nombre');
      }
      const parts = [
        kindLabel,
        cfg.keyName ? `«${cfg.keyName}»` : '',
        cfg.points ? `${cfg.points >= 0 ? '+' : ''}${cfg.points} pts` : '',
        cfg.varName ? `${cfg.varName} ${cfg.varDelta && cfg.varDelta >= 0 ? '+' : ''}${cfg.varDelta ?? 1}` : '',
        cfg.price && cfg.price > 0
          ? `Precio: ${formatCollectiblePrice(
              cfg.price,
              cfg.priceCurrency,
              cfg.priceVarName
            )}`
          : '',
      ].filter(Boolean);
      out.push({
        owner,
        config: cfg,
        summary: parts.join(' · '),
        warnings,
        searchText: [
          owner.name,
          kindLabel,
          cfg.keyName,
          cfg.varName,
          cfg.priceVarName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      });
    };
    for (const o of eligibleObjects) {
      if (o.collectible) {
        build(
          { kind: 'obj', obj: o, key: `col-obj:${o.uid}`, name: o.nombre },
          o.collectible
        );
      }
    }
    for (const g of snapshot.groups) {
      if (g.collectible) {
        build(
          { kind: 'group', grp: g, key: `col-grp:${g.id}`, name: g.nombre },
          g.collectible
        );
      }
    }
    return out;
  }, [eligibleObjects, snapshot.groups]);

  const motionEntries = useMemo<MotionEntry[]>(() => {
    const out: MotionEntry[] = [];
    const build = (owner: OwnerRef, motion: ObjectMotionConfig) => {
      const modeLabel =
        motion.mode === 'pingpong'
          ? 'Vaivén'
          : motion.mode === 'rotate'
          ? 'Rotación'
          : motion.mode === 'pendulum'
          ? 'Péndulo'
          : 'Keyframes';
      const warnings: string[] = [];
      if (motion.mode === 'keyframes' && (motion.keyframes?.length ?? 0) < 2) {
        warnings.push('Keyframes necesita al menos 2 poses');
      }
      const parts = [
        modeLabel,
        motion.startMode === 'trigger' ? 'por disparador' : 'automático',
        `${motion.durationSec}s`,
        motion.loop === 'once'
          ? '1 vez'
          : motion.loop === 'loop'
          ? 'continuo'
          : 'ida y vuelta',
      ];
      out.push({
        owner,
        motion,
        summary: parts.join(' · '),
        warnings,
        searchText: `${owner.name} ${parts.join(' ')}`.toLowerCase(),
      });
    };
    for (const o of eligibleObjects) {
      if (o.motion && o.motion.mode !== 'none') {
        build(
          { kind: 'obj', obj: o, key: `mot-obj:${o.uid}`, name: o.nombre },
          o.motion
        );
      }
    }
    for (const g of snapshot.groups) {
      if (g.motion && g.motion.mode !== 'none') {
        build(
          { kind: 'group', grp: g, key: `mot-grp:${g.id}`, name: g.nombre },
          g.motion
        );
      }
    }
    return out;
  }, [eligibleObjects, snapshot.groups]);

  const quests = snapshot.playHud.quests || [];
  const variables = snapshot.playHud.variables || [];

  const getQuestWarnings = (q: PlayQuestDef): string[] => {
    const w: string[] = [];
    if (!q.title.trim()) w.push('Misión sin título');
    if ((q.goalKind === 'item' || q.goalKind === 'keys' || q.goalKind === 'var') && q.goalKind === 'var' && !q.targetName?.trim()) {
      w.push('Falta nombre de variable');
    }
    if (q.goalKind === 'item' && !q.targetName?.trim()) {
      w.push('Falta nombre de objeto');
    }
    return w;
  };

  const q = search.trim().toLowerCase();
  const matchSearch = (text: string) => !q || text.includes(q);

  const filteredTriggers = triggerEntries.filter(
    (e) => matchSearch(e.searchText) && (!onlyAlerts || e.warnings.length > 0)
  );
  const filteredNpcs = npcEntries.filter(
    (e) => matchSearch(e.searchText) && (!onlyAlerts || e.warnings.length > 0)
  );
  const filteredCollectibles = collectibleEntries.filter(
    (e) => matchSearch(e.searchText) && (!onlyAlerts || e.warnings.length > 0)
  );
  const filteredMotion = motionEntries.filter(
    (e) => matchSearch(e.searchText) && (!onlyAlerts || e.warnings.length > 0)
  );
  const filteredQuests = quests.filter((item) => {
    const text = `${item.title} ${item.goalKind} ${item.targetName || ''}`.toLowerCase();
    const w = getQuestWarnings(item);
    return matchSearch(text) && (!onlyAlerts || w.length > 0);
  });
  const filteredVars = variables.filter((v) => {
    const text = v.name.toLowerCase();
    const w = !v.name.trim() ? ['Falta nombre'] : [];
    return matchSearch(text) && (!onlyAlerts || w.length > 0);
  });

  const totalAlerts =
    triggerEntries.filter((e) => e.warnings.length > 0).length +
    npcEntries.filter((e) => e.warnings.length > 0).length +
    collectibleEntries.filter((e) => e.warnings.length > 0).length +
    motionEntries.filter((e) => e.warnings.length > 0).length +
    quests.filter((item) => getQuestWarnings(item).length > 0).length +
    variables.filter((v) => !v.name.trim()).length;

  const totalCount =
    triggerEntries.length +
    npcEntries.length +
    collectibleEntries.length +
    motionEntries.length +
    quests.length +
    variables.length;

  const jumpToOwner = (owner: OwnerRef) => {
    if (owner.kind === 'obj') {
      onSelectObjectByUid(owner.obj.uid);
    } else {
      onSelectGroupById(owner.grp.id);
    }
    onClose();
  };

  const updateOwnerTriggers = (owner: OwnerRef, next: ObjectTriggerRule[]) => {
    if (owner.kind === 'obj') {
      onSetObjectTriggers(owner.obj.uid, next);
    } else {
      onSetGroupTriggers(owner.grp.id, next);
    }
  };

  const handleCreateTriggerOnTarget = () => {
    if (!newTriggerTarget) return;
    const rule = makeDefaultTriggerRule('message');
    if (newTriggerTarget.startsWith('group:')) {
      const gid = Number(newTriggerTarget.slice(6));
      const grp = snapshot.groups.find((g) => g.id === gid);
      if (!grp) return;
      const next = [...(grp.triggers || []), rule];
      onSetGroupTriggers(gid, next);
      setExpandedKey(`trg-grp-${gid}`);
    } else {
      const uid = Number(newTriggerTarget);
      const obj = eligibleObjects.find((o) => o.uid === uid);
      if (!obj) return;
      const next = [...(obj.triggers || []), rule];
      onSetObjectTriggers(uid, next);
      setExpandedKey(`trg-obj-${uid}`);
    }
    setAddTriggerOpen(false);
    setNewTriggerTarget('');
    setTab((prev) => (prev === 'all' || prev === 'triggers' ? prev : 'triggers'));
  };

  const showTriggers = tab === 'all' || tab === 'triggers';
  const showNpcs = tab === 'all' || tab === 'npcs';
  const showCollectibles = tab === 'all' || tab === 'collectibles';
  const showMotion = tab === 'all' || tab === 'motion';
  const showQuestsVars = tab === 'all' || tab === 'quests_vars';

  const renderedOwnerTriggerEditors = new Set<string>();

  const tabBtn = (id: RulesTab, label: string, count: number) => (
    <button
      key={id}
      type="button"
      data-testid={`rules-tab-${id}`}
      onClick={() => setTab(id)}
      className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
        tab === id
          ? 'bg-sky-600 text-white shadow-xs'
          : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
      }`}
    >
      <span>{label}</span>
      <span
        className={`text-[10px] font-mono-num px-1.5 py-0.2 rounded-full ${
          tab === id
            ? 'bg-white/20 text-white'
            : 'bg-zinc-200/80 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200'
        }`}
      >
        {count}
      </span>
    </button>
  );

  const visibleMatchesCount =
    (showTriggers ? filteredTriggers.length : 0) +
    (showNpcs ? filteredNpcs.length : 0) +
    (showCollectibles ? filteredCollectibles.length : 0) +
    (showMotion ? filteredMotion.length : 0) +
    (showQuestsVars ? filteredQuests.length + filteredVars.length : 0);

  return (
    <div
      data-testid="global-rules-modal"
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(1120px,96vw)] h-[min(86vh,820px)] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <ScrollText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold tracking-tight truncate">
                  Resumen global de reglas
                </h2>
                {activeLevel && (
                  <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300">
                    {snapshot.activeLevelIndex + 1}. {activeLevel.name}
                  </span>
                )}
                {totalAlerts > 0 && (
                  <button
                    type="button"
                    data-testid="rules-alerts-pill"
                    onClick={() => setOnlyAlerts((v) => !v)}
                    className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 border transition-colors ${
                      onlyAlerts
                        ? 'bg-amber-500 text-zinc-950 border-amber-400'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3" />
                    <span>
                      {totalAlerts} {totalAlerts === 1 ? 'alerta' : 'alertas'}
                    </span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                Revisá, activá, editá o saltá al objeto en 3D desde un solo lugar.
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-global-rules-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
            title="Cerrar (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 flex flex-col gap-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {tabBtn('all', 'Todas', totalCount)}
            {tabBtn('triggers', 'Disparadores', triggerEntries.length)}
            {tabBtn('npcs', 'NPCs', npcEntries.length)}
            {tabBtn('collectibles', 'Coleccionables', collectibleEntries.length)}
            {tabBtn('motion', 'Movimientos', motionEntries.length)}
            {tabBtn(
              'quests_vars',
              'Misiones y vars',
              quests.length + variables.length
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
              <input
                type="text"
                data-testid="rules-search-input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por objeto, mensaje, llave, variable, NPC…"
                className="w-full h-8 pl-8 pr-7 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-sky-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                data-testid="rules-add-trigger-btn"
                onClick={() => setAddTriggerOpen((v) => !v)}
                disabled={eligibleObjects.length === 0 && snapshot.groups.length === 0}
                className="h-8 px-2.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-[11.5px] font-semibold inline-flex items-center gap-1 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Disparador</span>
              </button>
              <button
                type="button"
                data-testid="rules-add-quest-btn"
                onClick={() => {
                  onAddPlayQuest();
                  setTab((prev) =>
                    prev === 'all' || prev === 'quests_vars' ? prev : 'quests_vars'
                  );
                }}
                disabled={quests.length >= 16}
                className="h-8 px-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11.5px] font-semibold inline-flex items-center gap-1 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Misión</span>
              </button>
              <button
                type="button"
                data-testid="rules-add-var-btn"
                onClick={() => {
                  onAddPlayVariable();
                  setTab((prev) =>
                    prev === 'all' || prev === 'quests_vars' ? prev : 'quests_vars'
                  );
                }}
                disabled={variables.length >= 12}
                className="h-8 px-2.5 rounded-lg border border-violet-500/40 bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 text-[11.5px] font-semibold inline-flex items-center gap-1 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Variable</span>
              </button>
            </div>
          </div>

          {addTriggerOpen && (
            <div className="p-2 rounded-lg border border-sky-500/35 bg-sky-50/60 dark:bg-sky-950/30 flex items-center gap-2 flex-wrap text-xs">
              <span className="font-medium text-sky-800 dark:text-sky-200">
                Agregar disparador en:
              </span>
              <select
                data-testid="rules-new-trigger-target"
                value={newTriggerTarget}
                onChange={(e) => setNewTriggerTarget(e.target.value)}
                className="flex-1 min-w-[180px] h-7 px-2 rounded border border-sky-400/50 bg-white dark:bg-zinc-900 text-xs"
              >
                <option value="">Elegí un objeto o grupo…</option>
                {eligibleObjects.map((o) => (
                  <option key={`o-${o.uid}`} value={String(o.uid)}>
                    {o.isTriggerZone ? '⚡ ' : ''}
                    {o.nombre} ({o.tipo})
                  </option>
                ))}
                {snapshot.groups.map((g) => (
                  <option key={`g-${g.id}`} value={`group:${g.id}`}>
                    📦 {g.nombre} (Grupo)
                  </option>
                ))}
              </select>
              <button
                type="button"
                data-testid="rules-confirm-add-trigger"
                disabled={!newTriggerTarget}
                onClick={handleCreateTriggerOnTarget}
                className="h-7 px-3 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold disabled:opacity-40"
              >
                Crear y editar
              </button>
              <button
                type="button"
                onClick={() => setAddTriggerOpen(false)}
                className="h-7 px-2 rounded text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto cad-scroll p-4 space-y-5">
          {visibleMatchesCount === 0 && (
            <div className="py-12 text-center space-y-2">
              <ScrollText className="w-8 h-8 mx-auto text-zinc-300 dark:text-zinc-600" />
              <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
                {totalCount === 0
                  ? 'Este nivel todavía no tiene reglas configuradas.'
                  : onlyAlerts
                  ? 'No hay alertas activas en esta vista.'
                  : 'No se encontraron reglas que coincidan con tu búsqueda.'}
              </p>
              <p className="text-xs text-zinc-400">
                {totalCount === 0
                  ? 'Agregá un disparador, una misión o una variable desde los botones de arriba.'
                  : 'Probá limpiar los filtros o cambiar de pestaña.'}
              </p>
            </div>
          )}

          {/* DISPARADORES */}
          {showTriggers && filteredTriggers.length > 0 && (
            <section className="space-y-2" data-testid="rules-section-triggers">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                <Zap className="w-3.5 h-3.5" />
                <span>Disparadores ({filteredTriggers.length})</span>
              </div>
              <div className="space-y-1.5">
                {filteredTriggers.map((entry) => {
                  const ownerGroupKey =
                    entry.owner.kind === 'obj'
                      ? `trg-obj-${entry.owner.obj.uid}`
                      : `trg-grp-${entry.owner.grp.id}`;
                  const isExpanded = expandedKey === ownerGroupKey;
                  const alreadyRenderedEditor =
                    renderedOwnerTriggerEditors.has(ownerGroupKey);
                  if (isExpanded && !alreadyRenderedEditor) {
                    renderedOwnerTriggerEditors.add(ownerGroupKey);
                  }
                  const allRules =
                    entry.owner.kind === 'obj'
                      ? entry.owner.obj.triggers || []
                      : entry.owner.grp.triggers || [];
                  const isZone =
                    entry.owner.kind === 'obj'
                      ? !!entry.owner.obj.isTriggerZone
                      : !!entry.owner.grp.isTriggerZone;

                  return (
                    <div
                      key={`${ownerGroupKey}-${entry.rule.id}`}
                      data-testid={`rules-trigger-row-${entry.ruleIndex}`}
                      className={`rounded-lg border transition-colors ${
                        entry.warnings.length > 0
                          ? 'border-amber-500/50 bg-amber-50/30 dark:bg-amber-950/15'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/35'
                      }`}
                    >
                      <div className="px-3 py-2 flex items-start sm:items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                        <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={entry.rule.enabled}
                            title={
                              entry.rule.enabled
                                ? 'Desactivar regla'
                                : 'Activar regla'
                            }
                            onChange={(e) => {
                              const next = allRules.map((r) =>
                                r.id === entry.rule.id
                                  ? { ...r, enabled: e.target.checked }
                                  : r
                              );
                              updateOwnerTriggers(entry.owner, next);
                            }}
                            className="mt-0.5 sm:mt-0 accent-sky-500 cursor-pointer shrink-0"
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-semibold truncate">
                                {entry.owner.name}
                              </span>
                              {isZone && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 font-medium">
                                  Zona invisible
                                </span>
                              )}
                              {entry.owner.kind === 'group' && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-medium">
                                  Grupo
                                </span>
                              )}
                              {entry.warnings.map((w, wi) => (
                                <span
                                  key={wi}
                                  className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 font-medium"
                                >
                                  <AlertTriangle className="w-2.5 h-2.5" />
                                  {w}
                                </span>
                              ))}
                            </div>
                            <p
                              className={`text-[11.5px] leading-snug ${
                                entry.rule.enabled
                                  ? 'text-zinc-600 dark:text-zinc-300'
                                  : 'text-zinc-400 line-through'
                              }`}
                            >
                              {entry.summary}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0 ml-auto">
                          <button
                            type="button"
                            onClick={() => jumpToOwner(entry.owner)}
                            title="Seleccionar en la escena 3D"
                            className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700 hover:border-sky-400 text-zinc-600 dark:text-zinc-300 hover:text-sky-600 dark:hover:text-sky-300"
                          >
                            <Crosshair className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Duplicar regla"
                            onClick={() => {
                              const copy: ObjectTriggerRule = {
                                ...entry.rule,
                                id: makeTriggerRuleId(),
                                ...(entry.rule.movePos
                                  ? { movePos: { ...entry.rule.movePos } }
                                  : {}),
                                ...(entry.rule.teleportPos
                                  ? { teleportPos: { ...entry.rule.teleportPos } }
                                  : {}),
                              };
                              updateOwnerTriggers(entry.owner, [...allRules, copy]);
                            }}
                            className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700 hover:border-zinc-400 text-zinc-600 dark:text-zinc-300"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Eliminar regla"
                            onClick={() => {
                              updateOwnerTriggers(
                                entry.owner,
                                allRules.filter((r) => r.id !== entry.rule.id)
                              );
                            }}
                            className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700 hover:border-rose-400 text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            data-testid={`rules-edit-trigger-${entry.ruleIndex}`}
                            onClick={() =>
                              setExpandedKey(isExpanded ? null : ownerGroupKey)
                            }
                            className={`h-7 px-2 rounded border text-[11px] font-semibold inline-flex items-center gap-1 ${
                              isExpanded
                                ? 'bg-sky-600 text-white border-sky-600'
                                : 'border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
                            }`}
                          >
                            <span>{isExpanded ? 'Cerrar' : 'Editar'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>

                      {isExpanded && !alreadyRenderedEditor && (
                        <div className="px-3 pb-3 pt-1 border-t border-zinc-200/70 dark:border-zinc-800">
                          <TriggersBehaviorPanel
                            target={
                              entry.owner.kind === 'obj'
                                ? { kind: 'obj', obj: entry.owner.obj }
                                : { kind: 'group', grp: entry.owner.grp }
                            }
                            blocked={false}
                            snapshot={snapshot}
                            onSetTriggerZone={(en) => {
                              if (entry.owner.kind === 'obj') {
                                onSetObjectTriggerZone(entry.owner.obj.uid, en);
                              } else {
                                onSetGroupTriggerZone(entry.owner.grp.id, en);
                              }
                            }}
                            onSetTriggers={(next) =>
                              updateOwnerTriggers(entry.owner, next)
                            }
                            onSelectObjectByUid={(uid) => {
                              onSelectObjectByUid(uid);
                              onClose();
                            }}
                            onSelectGroupById={(gid) => {
                              onSelectGroupById(gid);
                              onClose();
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* NPCs */}
          {showNpcs && filteredNpcs.length > 0 && (
            <section className="space-y-2" data-testid="rules-section-npcs">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <User className="w-3.5 h-3.5" />
                <span>Personajes NPC ({filteredNpcs.length})</span>
              </div>
              <div className="space-y-1.5">
                {filteredNpcs.map((entry) => {
                  const key = `npc-${entry.obj.uid}`;
                  const isExpanded = expandedKey === key;
                  const npcTriggers = entry.npc.triggers || [];
                  const totalChoices = entry.npc.nodes.reduce(
                    (acc, n) => acc + (n.choices?.length || 0),
                    0
                  );
                  return (
                    <div
                      key={key}
                      data-testid={`rules-npc-row-${entry.obj.uid}`}
                      className={`rounded-lg border ${
                        entry.warnings.length > 0
                          ? 'border-amber-500/50 bg-amber-50/30 dark:bg-amber-950/15'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/35'
                      }`}
                    >
                      <div className="px-3 py-2 space-y-2">
                        <div className="flex items-start sm:items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-semibold">
                                {entry.obj.nombre}
                              </span>
                              {entry.npc.role && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-medium">
                                  {entry.npc.role}
                                </span>
                              )}
                              <span className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                                {entry.npc.behaviorMode === 'patrol'
                                  ? `Patrulla (${entry.npc.waypoints.length} puntos)`
                                  : 'Quieto'}
                                {' · '}
                                {entry.npc.nodes.length}{' '}
                                {entry.npc.nodes.length === 1 ? 'diálogo' : 'diálogos'}
                                {totalChoices > 0 ? ` (${totalChoices} opciones)` : ''}
                              </span>
                              {entry.warnings.map((w, wi) => (
                                <span
                                  key={wi}
                                  className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 font-medium"
                                >
                                  <AlertTriangle className="w-2.5 h-2.5" />
                                  {w}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 ml-auto">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectObjectByUid(entry.obj.uid);
                                onClose();
                              }}
                              title="Seleccionar NPC en 3D"
                              className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700 hover:border-emerald-400 text-zinc-600 dark:text-zinc-300"
                            >
                              <Crosshair className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              data-testid={`rules-edit-npc-${entry.obj.uid}`}
                              onClick={() =>
                                setExpandedKey(isExpanded ? null : key)
                              }
                              className={`h-7 px-2 rounded border text-[11px] font-semibold inline-flex items-center gap-1 ${
                                isExpanded
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
                              }`}
                            >
                              <span>{isExpanded ? 'Cerrar' : 'Editar'}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Quick NPC trigger toggles */}
                        {npcTriggers.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {npcTriggers.map((nt) => {
                              const meta = NPC_TRIGGER_KIND_OPTIONS.find(
                                (o) => o.value === nt.kind
                              );
                              const icon =
                                nt.kind === 'shop' ? (
                                  <ShoppingBag className="w-3 h-3" />
                                ) : nt.kind === 'info_trade' ? (
                                  <MessageSquare className="w-3 h-3" />
                                ) : (
                                  <Eye className="w-3 h-3" />
                                );
                              return (
                                <div
                                  key={nt.id}
                                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px]"
                                >
                                  <input
                                    type="checkbox"
                                    checked={nt.enabled}
                                    onChange={(e) => {
                                      const nextTriggers = npcTriggers.map((x) =>
                                        x.id === nt.id
                                          ? { ...x, enabled: e.target.checked }
                                          : x
                                      );
                                      onSetObjectNpc(entry.obj.uid, {
                                        ...entry.npc,
                                        triggers: nextTriggers,
                                      });
                                    }}
                                    className="accent-emerald-500 cursor-pointer"
                                  />
                                  <span className="text-emerald-600 dark:text-emerald-400">
                                    {icon}
                                  </span>
                                  <span
                                    className={
                                      nt.enabled ? '' : 'line-through opacity-50'
                                    }
                                  >
                                    {nt.kind === 'vision_chase'
                                      ? `Perseguir (${nt.visionRange ?? 6}m · ${
                                          nt.visionAngleDeg ?? 100
                                        }°)`
                                      : nt.kind === 'info_trade'
                                      ? nt.tradeLabel || meta?.label || 'Intercambio'
                                      : `${nt.shopTitle || 'Tienda'} (${
                                          nt.shopItems?.length || 0
                                        })`}
                                  </span>
                                  <button
                                    type="button"
                                    title="Duplicar disparador de NPC"
                                    onClick={() => {
                                      const copy = {
                                        ...nt,
                                        id: makeNpcTriggerId(),
                                        ...(nt.shopItems
                                          ? {
                                              shopItems: nt.shopItems.map((it) => ({
                                                ...it,
                                              })),
                                            }
                                          : {}),
                                      };
                                      onSetObjectNpc(entry.obj.uid, {
                                        ...entry.npc,
                                        triggers: [...npcTriggers, copy],
                                      });
                                    }}
                                    className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                                  >
                                    <Copy className="w-2.5 h-2.5" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Quitar disparador de NPC"
                                    onClick={() => {
                                      onSetObjectNpc(entry.obj.uid, {
                                        ...entry.npc,
                                        triggers: npcTriggers.filter(
                                          (x) => x.id !== nt.id
                                        ),
                                      });
                                    }}
                                    className="text-zinc-400 hover:text-rose-500"
                                  >
                                    <Trash2 className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {isExpanded && (
                        <div className="px-3 pb-3 pt-1 border-t border-zinc-200/70 dark:border-zinc-800">
                          <NpcBehaviorPanel
                            obj={entry.obj}
                            blocked={false}
                            snapshot={snapshot}
                            onSetNpc={(cfg) => onSetObjectNpc(entry.obj.uid, cfg)}
                            onAddWaypointHere={() =>
                              onAddNpcWaypointHere(entry.obj.uid)
                            }
                            onTogglePlaceWaypoint={(uid) => {
                              onToggleNpcPlaceWaypoint(uid ?? entry.obj.uid);
                              onClose();
                            }}
                            onTogglePreview={(uid) =>
                              onToggleNpcPreview(uid ?? entry.obj.uid)
                            }
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* COLECCIONABLES */}
          {showCollectibles && filteredCollectibles.length > 0 && (
            <section
              className="space-y-2"
              data-testid="rules-section-collectibles"
            >
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                <Coins className="w-3.5 h-3.5" />
                <span>Coleccionables ({filteredCollectibles.length})</span>
              </div>
              <div className="space-y-1.5">
                {filteredCollectibles.map((entry) => {
                  const isExpanded = expandedKey === entry.owner.key;
                  return (
                    <div
                      key={entry.owner.key}
                      className={`rounded-lg border ${
                        entry.warnings.length > 0
                          ? 'border-amber-500/50 bg-amber-50/30 dark:bg-amber-950/15'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/35'
                      }`}
                    >
                      <div className="px-3 py-2 flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-semibold">
                              {entry.owner.name}
                            </span>
                            {entry.warnings.map((w, wi) => (
                              <span
                                key={wi}
                                className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 font-medium"
                              >
                                <AlertTriangle className="w-2.5 h-2.5" />
                                {w}
                              </span>
                            ))}
                          </div>
                          <p className="text-[11.5px] text-zinc-600 dark:text-zinc-300">
                            {entry.summary}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 ml-auto">
                          <button
                            type="button"
                            onClick={() => jumpToOwner(entry.owner)}
                            title="Seleccionar en 3D"
                            className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700 hover:border-amber-400 text-zinc-600 dark:text-zinc-300"
                          >
                            <Crosshair className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Quitar coleccionable"
                            onClick={() => {
                              if (entry.owner.kind === 'obj') {
                                onSetObjectCollectible(entry.owner.obj.uid, null);
                              } else {
                                onSetGroupCollectible(entry.owner.grp.id, null);
                              }
                            }}
                            className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700 hover:border-rose-400 text-zinc-500 hover:text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedKey(isExpanded ? null : entry.owner.key)
                            }
                            className={`h-7 px-2 rounded border text-[11px] font-semibold inline-flex items-center gap-1 ${
                              isExpanded
                                ? 'bg-amber-500 text-zinc-950 border-amber-500'
                                : 'border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
                            }`}
                          >
                            <span>{isExpanded ? 'Cerrar' : 'Editar'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="px-3 pb-3 pt-1 border-t border-zinc-200/70 dark:border-zinc-800">
                          <CollectibleBehaviorPanel
                            target={
                              entry.owner.kind === 'obj'
                                ? { kind: 'obj', obj: entry.owner.obj }
                                : { kind: 'group', grp: entry.owner.grp }
                            }
                            blocked={false}
                            snapshot={snapshot}
                            onSetCollectible={(cfg) => {
                              if (entry.owner.kind === 'obj') {
                                onSetObjectCollectible(entry.owner.obj.uid, cfg);
                              } else {
                                onSetGroupCollectible(entry.owner.grp.id, cfg);
                              }
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* MOVIMIENTOS */}
          {showMotion && filteredMotion.length > 0 && (
            <section className="space-y-2" data-testid="rules-section-motion">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                <Film className="w-3.5 h-3.5" />
                <span>Movimientos ({filteredMotion.length})</span>
              </div>
              <div className="space-y-1.5">
                {filteredMotion.map((entry) => {
                  const isExpanded = expandedKey === entry.owner.key;
                  return (
                    <div
                      key={entry.owner.key}
                      className={`rounded-lg border ${
                        entry.warnings.length > 0
                          ? 'border-amber-500/50 bg-amber-50/30 dark:bg-amber-950/15'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/35'
                      }`}
                    >
                      <div className="px-3 py-2 flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-semibold">
                              {entry.owner.name}
                            </span>
                            {entry.warnings.map((w, wi) => (
                              <span
                                key={wi}
                                className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 font-medium"
                              >
                                <AlertTriangle className="w-2.5 h-2.5" />
                                {w}
                              </span>
                            ))}
                          </div>
                          <p className="text-[11.5px] text-zinc-600 dark:text-zinc-300">
                            {entry.summary}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 ml-auto">
                          <button
                            type="button"
                            onClick={() => jumpToOwner(entry.owner)}
                            title="Seleccionar en 3D"
                            className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700 hover:border-violet-400 text-zinc-600 dark:text-zinc-300"
                          >
                            <Crosshair className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Quitar movimiento"
                            onClick={() => {
                              if (entry.owner.kind === 'obj') {
                                onSetObjectMotion(entry.owner.obj.uid, null);
                              } else {
                                onSetGroupMotion(entry.owner.grp.id, null);
                              }
                            }}
                            className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700 hover:border-rose-400 text-zinc-500 hover:text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedKey(isExpanded ? null : entry.owner.key)
                            }
                            className={`h-7 px-2 rounded border text-[11px] font-semibold inline-flex items-center gap-1 ${
                              isExpanded
                                ? 'bg-violet-600 text-white border-violet-600'
                                : 'border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
                            }`}
                          >
                            <span>{isExpanded ? 'Cerrar' : 'Editar'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="px-3 pb-3 pt-1 border-t border-zinc-200/70 dark:border-zinc-800">
                          <MotionBehaviorPanel
                            target={
                              entry.owner.kind === 'obj'
                                ? { kind: 'obj', obj: entry.owner.obj }
                                : { kind: 'group', grp: entry.owner.grp }
                            }
                            blocked={false}
                            snapshot={snapshot}
                            onSetMotionPreset={(pid) => {
                              if (entry.owner.kind === 'obj') {
                                onSetObjectMotionPreset(entry.owner.obj.uid, pid);
                              } else {
                                onSetGroupMotionPreset(entry.owner.grp.id, pid);
                              }
                            }}
                            onSetMotion={(m) => {
                              if (entry.owner.kind === 'obj') {
                                onSetObjectMotion(entry.owner.obj.uid, m);
                              } else {
                                onSetGroupMotion(entry.owner.grp.id, m);
                              }
                            }}
                            onCaptureKeyframe={(slotId) => {
                              if (entry.owner.kind === 'obj') {
                                onCaptureObjMotionKeyframe(
                                  entry.owner.obj.uid,
                                  slotId
                                );
                              } else {
                                onCaptureGroupMotionKeyframe(
                                  entry.owner.grp.id,
                                  slotId
                                );
                              }
                            }}
                            onGoToKeyframe={(kfId) => {
                              if (entry.owner.kind === 'obj') {
                                onGoToObjMotionKeyframe(entry.owner.obj.uid, kfId);
                              } else {
                                onGoToGroupMotionKeyframe(
                                  entry.owner.grp.id,
                                  kfId
                                );
                              }
                            }}
                            onDeleteKeyframe={(kfId) => {
                              if (entry.owner.kind === 'obj') {
                                onDeleteObjMotionKeyframe(
                                  entry.owner.obj.uid,
                                  kfId
                                );
                              } else {
                                onDeleteGroupMotionKeyframe(
                                  entry.owner.grp.id,
                                  kfId
                                );
                              }
                            }}
                            onTogglePreview={() => {
                              if (entry.owner.kind === 'obj') {
                                onToggleObjMotionPreview(entry.owner.obj.uid);
                              } else {
                                onToggleGroupMotionPreview(entry.owner.grp.id);
                              }
                            }}
                            onSelectObjectByUid={(uid) => {
                              onSelectObjectByUid(uid);
                              onClose();
                            }}
                            onSelectGroupById={(gid) => {
                              onSelectGroupById(gid);
                              onClose();
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* MISIONES Y VARIABLES */}
          {showQuestsVars &&
            (filteredQuests.length > 0 || filteredVars.length > 0) && (
              <section
                className="space-y-4"
                data-testid="rules-section-quests-vars"
              >
                {filteredQuests.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        <ListChecks className="w-3.5 h-3.5" />
                        <span>Misiones y objetivos ({filteredQuests.length})</span>
                      </div>
                      <div className="flex items-center gap-3 flex-wrap">
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!!snapshot.playHud.requireQuestsForGoal}
                            onChange={(e) =>
                              onSetPlayHud({
                                requireQuestsForGoal: e.target.checked,
                              })
                            }
                            className="accent-amber-500 cursor-pointer"
                          />
                          <span>Exigir para abrir la meta</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={snapshot.playHud.showQuests !== false}
                            onChange={(e) =>
                              onSetPlayHud({ showQuests: e.target.checked })
                            }
                            className="accent-emerald-500 cursor-pointer"
                          />
                          <span>Mostrar lista al jugar</span>
                        </label>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {filteredQuests.map((quest, idx) => {
                        const qWarnings = getQuestWarnings(quest);
                        return (
                          <div
                            key={quest.id}
                            data-testid={`rules-quest-row-${idx}`}
                            className={`p-2.5 rounded-lg border flex flex-wrap items-center gap-2 text-xs ${
                              qWarnings.length > 0
                                ? 'border-amber-500/50 bg-amber-50/30 dark:bg-amber-950/15'
                                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/35'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                onUpdatePlayQuest(quest.id, {
                                  visible: !quest.visible,
                                })
                              }
                              title={
                                quest.visible
                                  ? 'Ocultar misión en HUD'
                                  : 'Mostrar misión en HUD'
                              }
                              className={`p-1 rounded border ${
                                quest.visible
                                  ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                  : 'border-zinc-300 dark:border-zinc-700 text-zinc-400'
                              }`}
                            >
                              {quest.visible ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <input
                              type="text"
                              data-testid={`rules-quest-title-${idx}`}
                              value={quest.title}
                              maxLength={80}
                              onChange={(e) =>
                                onUpdatePlayQuest(quest.id, {
                                  title: e.target.value,
                                })
                              }
                              placeholder="Título del objetivo"
                              className="flex-1 min-w-[160px] h-7 px-2 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
                            />
                            <select
                              value={quest.goalKind}
                              onChange={(e) =>
                                onUpdatePlayQuest(quest.id, {
                                  goalKind: e.target.value as PlayQuestGoalKind,
                                })
                              }
                              className="h-7 px-2 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
                            >
                              {PLAY_QUEST_GOAL_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                            {(quest.goalKind === 'item' ||
                              quest.goalKind === 'keys' ||
                              quest.goalKind === 'var') && (
                              <input
                                type="text"
                                value={quest.targetName || ''}
                                maxLength={48}
                                onChange={(e) =>
                                  onUpdatePlayQuest(quest.id, {
                                    targetName: e.target.value,
                                  })
                                }
                                placeholder={
                                  quest.goalKind === 'var'
                                    ? 'Variable'
                                    : quest.goalKind === 'keys'
                                    ? 'Llave (opc.)'
                                    : 'Nombre objeto'
                                }
                                className="w-32 h-7 px-2 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
                              />
                            )}
                            {quest.goalKind !== 'manual' && (
                              <input
                                type="number"
                                min={1}
                                max={100000}
                                value={quest.targetValue}
                                onChange={(e) =>
                                  onUpdatePlayQuest(quest.id, {
                                    targetValue: Math.max(
                                      1,
                                      Math.round(Number(e.target.value) || 1)
                                    ),
                                  })
                                }
                                className="w-16 h-7 px-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-mono-num text-right"
                                title="Meta numérica"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => onRemovePlayQuest(quest.id)}
                              title="Eliminar misión"
                              className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700 hover:border-rose-400 text-zinc-500 hover:text-rose-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <div className="w-full flex flex-wrap items-center gap-2 pt-1.5 border-t border-zinc-200/60 dark:border-zinc-800/80 text-[11px] text-zinc-500 dark:text-zinc-400">
                              <span className="font-medium text-emerald-700 dark:text-emerald-300">
                                Premio:
                              </span>
                              <label className="inline-flex items-center gap-1">
                                <span>+pts</span>
                                <input
                                  type="number"
                                  data-testid={`rules-quest-reward-score-${idx}`}
                                  min={0}
                                  max={100000}
                                  value={quest.rewardScore ?? 0}
                                  onChange={(e) => {
                                    const val = Math.max(0, Math.round(Number(e.target.value) || 0));
                                    onUpdatePlayQuest(quest.id, {
                                      rewardScore: val > 0 ? val : undefined,
                                    });
                                  }}
                                  className="w-16 h-6 px-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono-num text-right text-zinc-900 dark:text-zinc-100"
                                />
                              </label>
                              <label className="inline-flex items-center gap-1">
                                <span>🪙</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={10000}
                                  value={quest.rewardCoins ?? 0}
                                  onChange={(e) => {
                                    const val = Math.max(0, Math.round(Number(e.target.value) || 0));
                                    onUpdatePlayQuest(quest.id, {
                                      rewardCoins: val > 0 ? val : undefined,
                                    });
                                  }}
                                  className="w-14 h-6 px-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono-num text-right text-zinc-900 dark:text-zinc-100"
                                />
                              </label>
                              <input
                                type="text"
                                maxLength={48}
                                value={quest.rewardKeyName || ''}
                                onChange={(e) =>
                                  onUpdatePlayQuest(quest.id, {
                                    rewardKeyName: e.target.value || undefined,
                                  })
                                }
                                placeholder="🔑 Llave premio"
                                className="w-32 h-6 px-2 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100"
                              />
                              <label className="inline-flex items-center gap-1 cursor-pointer text-amber-700 dark:text-amber-300">
                                <input
                                  type="checkbox"
                                  checked={!!quest.winOnComplete}
                                  onChange={(e) =>
                                    onUpdatePlayQuest(quest.id, {
                                      winOnComplete: e.target.checked || undefined,
                                    })
                                  }
                                  className="accent-amber-500 cursor-pointer"
                                />
                                <span>🏆 Ganar al completar</span>
                              </label>
                            </div>
                            {qWarnings.length > 0 && (
                              <div className="w-full flex flex-wrap gap-1">
                                {qWarnings.map((w, wi) => (
                                  <span
                                    key={wi}
                                    className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 inline-flex items-center gap-1"
                                  >
                                    <AlertTriangle className="w-2.5 h-2.5" />
                                    {w}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {filteredVars.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                      <Variable className="w-3.5 h-3.5" />
                      <span>Variables globales ({filteredVars.length})</span>
                    </div>
                    <div className="space-y-1.5">
                      {filteredVars.map((v, idx) => (
                        <div
                          key={v.id}
                          data-testid={`rules-var-row-${idx}`}
                          className={`p-2.5 rounded-lg border flex flex-wrap items-center gap-2 text-xs ${
                            !v.name.trim()
                              ? 'border-amber-500/50 bg-amber-50/30 dark:bg-amber-950/15'
                              : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/35'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePlayVariable(v.id, { visible: !v.visible })
                            }
                            title={v.visible ? 'Ocultar en HUD' : 'Mostrar en HUD'}
                            className={`p-1 rounded border ${
                              v.visible
                                ? 'border-violet-400/60 bg-violet-500/15 text-violet-600 dark:text-violet-300'
                                : 'border-zinc-300 dark:border-zinc-700 text-zinc-400'
                            }`}
                          >
                            {v.visible ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <select
                            value={v.icon || 'star'}
                            onChange={(e) =>
                              onUpdatePlayVariable(v.id, {
                                icon: e.target.value as PlayVariableIcon,
                              })
                            }
                            className="h-7 px-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
                          >
                            {VARIABLE_ICON_OPTIONS.map((ic) => (
                              <option key={ic.value} value={ic.value}>
                                {ic.label}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={v.name}
                            maxLength={48}
                            onChange={(e) =>
                              onUpdatePlayVariable(v.id, { name: e.target.value })
                            }
                            placeholder="Nombre de variable"
                            className="flex-1 min-w-[140px] h-7 px-2 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
                          />
                          <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                            <span>Inicio</span>
                            <input
                              type="number"
                              value={v.initialValue}
                              onChange={(e) =>
                                onUpdatePlayVariable(v.id, {
                                  initialValue: Number(e.target.value) || 0,
                                })
                              }
                              className="w-20 h-7 px-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-mono-num text-right text-zinc-900 dark:text-zinc-100"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => onRemovePlayVariable(v.id)}
                            title="Eliminar variable"
                            className="p-1.5 rounded border border-zinc-200 dark:border-zinc-700 hover:border-rose-400 text-zinc-500 hover:text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            <span>
              <b className="text-zinc-800 dark:text-zinc-200">{totalCount}</b>{' '}
              {totalCount === 1 ? 'regla' : 'reglas'} en total
            </span>
            {onlyAlerts && (
              <button
                type="button"
                onClick={() => setOnlyAlerts(false)}
                className="text-sky-600 dark:text-sky-400 hover:underline font-medium"
              >
                Ver todas
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold text-xs hover:opacity-90 transition-opacity"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};

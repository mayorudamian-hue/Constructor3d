import type {
  NpcAvatarPreset,
  ObjectNpcConfig,
  Vec3,
} from '../types/scene';
import {
  makeDefaultNpcDialogueNode,
  makeDefaultNpcShopItem,
  makeDefaultNpcTrigger,
  makeNpcChoiceId,
  normalizeNpcConfig,
} from './gameLogic';

export type PuzzlePrefabKind =
  | 'plate_door'
  | 'key_door'
  | 'switch_bridge'
  | 'portal_pair'
  | 'box_altar'
  | 'hazard_trap';

export type NpcRoleTemplateId =
  | 'guide'
  | 'merchant'
  | 'guard'
  | 'quest_giver';

export interface PuzzlePrefabPreset {
  kind: PuzzlePrefabKind;
  shortLabel: string;
  label: string;
  title: string;
  icon: 'plate' | 'key' | 'switch' | 'portal' | 'altar' | 'trap';
  accent: 'amber' | 'yellow' | 'cyan' | 'violet' | 'emerald' | 'rose';
}

export const PUZZLE_PREFAB_PRESETS: readonly PuzzlePrefabPreset[] = [
  {
    kind: 'plate_door',
    shortLabel: 'Placa + Puerta',
    label: 'Placa de presión + Puerta elevadiza',
    title: 'Coloca una placa de presión conectada a una puerta que sube al pisarla o apoyar una caja',
    icon: 'plate',
    accent: 'amber',
  },
  {
    kind: 'key_door',
    shortLabel: 'Llave + Puerta',
    label: 'Llave + Puerta cerrada',
    title: 'Coloca una llave dorada y una puerta que pide esa llave para abrirse',
    icon: 'key',
    accent: 'yellow',
  },
  {
    kind: 'switch_bridge',
    shortLabel: 'Palanca + Puente',
    label: 'Pedestal [E] + Puente móvil',
    title: 'Coloca un botón interactivo [E] conectado a una plataforma puente corrediza',
    icon: 'switch',
    accent: 'cyan',
  },
  {
    kind: 'portal_pair',
    shortLabel: 'Portales A ↔ B',
    label: 'Par de portales teletransportadores',
    title: 'Coloca dos portales conectados entre sí para teletransportarse de A a B y volver',
    icon: 'portal',
    accent: 'violet',
  },
  {
    kind: 'box_altar',
    shortLabel: 'Caja + Altar',
    label: 'Caja empujable + Altar de premio',
    title: 'Coloca una caja empujable y un altar que entrega una recompensa al apoyarla',
    icon: 'altar',
    accent: 'emerald',
  },
  {
    kind: 'hazard_trap',
    shortLabel: 'Trampa móvil',
    label: 'Obstáculo peligroso giratorio',
    title: 'Coloca una barra giratoria que quita corazones al tocarla en modo Jugar',
    icon: 'trap',
    accent: 'rose',
  },
];

export interface NpcRoleTemplateMeta {
  id: NpcRoleTemplateId;
  shortLabel: string;
  label: string;
  title: string;
  defaultPreset: NpcAvatarPreset;
  roleLabel: string;
  primaryColor: string;
  secondaryColor: string;
}

export const NPC_ROLE_TEMPLATES: readonly NpcRoleTemplateMeta[] = [
  {
    id: 'guide',
    shortLabel: 'Guía',
    label: 'Guía con pista',
    title: 'NPC amable que da pistas del nivel y ofrece ayuda con opciones de diálogo',
    defaultPreset: 'explorer',
    roleLabel: 'Guía',
    primaryColor: '#0284c7',
    secondaryColor: '#f59e0b',
  },
  {
    id: 'merchant',
    shortLabel: 'Tienda',
    label: 'Comerciante',
    title: 'NPC con tienda lista para vender una llave y una poción de vida con monedas',
    defaultPreset: 'casual',
    roleLabel: 'Vendedor',
    primaryColor: '#10b981',
    secondaryColor: '#1e293b',
  },
  {
    id: 'guard',
    shortLabel: 'Guardián',
    label: 'Guardián (patrulla)',
    title: 'NPC caballero que patrulla y persigue al jugador si entra en su campo visual',
    defaultPreset: 'knight',
    roleLabel: 'Guardián',
    primaryColor: '#dc2626',
    secondaryColor: '#94a3b8',
  },
  {
    id: 'quest_giver',
    shortLabel: 'Misión',
    label: 'Dador de misión',
    title: 'NPC que ofrece un intercambio/pista secreta y entrega una llave al completar la charla',
    defaultPreset: 'robot',
    roleLabel: 'Misión',
    primaryColor: '#7c3aed',
    secondaryColor: '#38bdf8',
  },
];

function makeSafePos(p?: Vec3): Vec3 {
  if (!p) return { x: 2, y: 2, z: 0 };
  return {
    x: Math.round(p.x * 1e4) / 1e4,
    y: Math.round(p.y * 1e4) / 1e4,
    z: Math.max(0, Math.round(p.z * 1e4) / 1e4),
  };
}

export function buildNpcRoleTemplateConfig(
  role: NpcRoleTemplateId,
  startPos: Vec3,
  existing?: ObjectNpcConfig | null,
  sampleZ?: (ux: number, uy: number) => number
): ObjectNpcConfig {
  const meta = NPC_ROLE_TEMPLATES.find((t) => t.id === role) ?? NPC_ROLE_TEMPLATES[0];
  const base = makeSafePos(startPos);
  const zAt = (ux: number, uy: number) =>
    sampleZ ? Math.max(0, Math.round(sampleZ(ux, uy) * 1e4) / 1e4) : base.z;

  const p0: Vec3 = { x: base.x, y: base.y, z: zAt(base.x, base.y) };
  const p1: Vec3 = {
    x: +(base.x + 3.2).toFixed(4),
    y: base.y,
    z: zAt(base.x + 3.2, base.y),
  };

  if (role === 'merchant') {
    const greet = makeDefaultNpcDialogueNode(
      '¡Bienvenido! Tengo llaves y pociones listas para tu aventura. ¿Querés ver la tienda?'
    );
    const shopTrg = makeDefaultNpcTrigger('shop');
    shopTrg.shopTitle = 'Tienda del viajero';
    shopTrg.shopGreeting = 'Elegí lo que necesites para avanzar:';
    shopTrg.shopItems = [
      makeDefaultNpcShopItem('key'),
      makeDefaultNpcShopItem('heal'),
    ];
    return (
      normalizeNpcConfig({
        enabled: true,
        preset: meta.defaultPreset,
        primaryColor: meta.primaryColor,
        secondaryColor: meta.secondaryColor,
        role: meta.roleLabel,
        behaviorMode: 'idle',
        speed: existing?.speed ?? 1.4,
        pauseSec: 1.0,
        loopMode: 'pingpong',
        waypoints: [p0],
        lookAtPlayer: true,
        interactRange: 2.8,
        nodes: [greet],
        triggers: [shopTrg],
      }) ?? (existing as ObjectNpcConfig)
    );
  }

  if (role === 'guard') {
    const n1 = makeDefaultNpcDialogueNode(
      '¡Alto ahí! Esta zona está vigilada. Si tenés permiso, seguí tu camino.'
    );
    const chase = makeDefaultNpcTrigger('vision_chase');
    chase.visionRange = 5.5;
    chase.visionAngleDeg = 95;
    chase.chaseSpeed = 2.4;
    chase.alertMessage = '¡El guardián te vio! Perdiste 1 corazón.';
    return (
      normalizeNpcConfig({
        enabled: true,
        preset: meta.defaultPreset,
        primaryColor: meta.primaryColor,
        secondaryColor: meta.secondaryColor,
        role: meta.roleLabel,
        behaviorMode: 'patrol',
        speed: 1.7,
        pauseSec: 0.6,
        loopMode: 'pingpong',
        waypoints:
          existing?.waypoints && existing.waypoints.length >= 2
            ? existing.waypoints
            : [p0, p1],
        lookAtPlayer: true,
        interactRange: 2.4,
        nodes: [n1],
        triggers: [chase],
      }) ?? (existing as ObjectNpcConfig)
    );
  }

  if (role === 'quest_giver') {
    const n1 = makeDefaultNpcDialogueNode(
      '¡Necesito tu ayuda! Si querés una llave para seguir, aceptá el desafío y te la entrego.'
    );
    const n2 = makeDefaultNpcDialogueNode(
      '¡Excelente! Te entrego la Llave del sector. Usala para abrir la puerta cerrada.'
    );
    n1.choices = [
      {
        id: makeNpcChoiceId(),
        label: 'Aceptar misión (recibir llave)',
        nextNodeId: n2.id,
        giveKeyName: 'Llave del sector',
        rewardScore: 25,
      },
      {
        id: makeNpcChoiceId(),
        label: 'Vuelvo más tarde',
        nextNodeId: null,
      },
    ];
    const trade = makeDefaultNpcTrigger('info_trade');
    trade.tradeLabel = 'Canjear pista secreta';
    trade.paymentKind = 'coins';
    trade.priceAmount = 2;
    trade.offerText = 'Por 2 monedas te digo dónde se esconde el camino secreto.';
    trade.infoText = '¡Pista! Buscá una placa de presión o un portal cerca del borde.';
    return (
      normalizeNpcConfig({
        enabled: true,
        preset: meta.defaultPreset,
        primaryColor: meta.primaryColor,
        secondaryColor: meta.secondaryColor,
        role: meta.roleLabel,
        behaviorMode: 'idle',
        speed: 1.4,
        pauseSec: 0.8,
        loopMode: 'pingpong',
        waypoints: [p0],
        lookAtPlayer: true,
        interactRange: 2.8,
        nodes: [n1, n2],
        triggers: [trade],
      }) ?? (existing as ObjectNpcConfig)
    );
  }

  // Default: 'guide'
  const n1 = makeDefaultNpcDialogueNode(
    '¡Hola! Para resolver este nivel, buscá placas de presión, llaves doradas o botones que se activan con [E].'
  );
  const n2 = makeDefaultNpcDialogueNode(
    'Consejo: si ves una caja cerca de un altar brillante, empujala hacia adentro para desbloquear un premio.'
  );
  n1.choices = [
    {
      id: makeNpcChoiceId(),
      label: 'Dame una pista del puzzle',
      nextNodeId: n2.id,
    },
    {
      id: makeNpcChoiceId(),
      label: '¡Gracias, voy a explorar!',
      nextNodeId: null,
    },
  ];
  return (
    normalizeNpcConfig({
      enabled: true,
      preset: meta.defaultPreset,
      primaryColor: meta.primaryColor,
      secondaryColor: meta.secondaryColor,
      role: meta.roleLabel,
      behaviorMode: 'patrol',
      speed: 1.15,
      pauseSec: 1.4,
      loopMode: 'pingpong',
      waypoints: [p0, { x: +(base.x + 1.8).toFixed(4), y: base.y, z: zAt(base.x + 1.8, base.y) }],
      lookAtPlayer: true,
      interactRange: 2.8,
      nodes: [n1, n2],
      triggers: [],
    }) ?? (existing as ObjectNpcConfig)
  );
}

import type {
  LogicEdgeDef,
  LogicGraphDef,
  LogicNodeCategory,
  LogicNodeConfig,
  LogicNodeDef,
  LogicNodeKind,
  LogicPortId,
  PlayQuestGoalKind,
} from '../types/scene';

export interface LogicPortDef {
  id: LogicPortId;
  label: string;
}

export interface LogicNodeCatalogItem {
  kind: LogicNodeKind;
  category: LogicNodeCategory;
  title: string;
  shortDesc: string;
  hasInput: boolean;
  outputs: LogicPortDef[];
  defaultConfig: LogicNodeConfig;
}

export const LOGIC_NODE_CATALOG: readonly LogicNodeCatalogItem[] = [
  // Eventos (triggers)
  {
    kind: 'event_npc_talk',
    category: 'event',
    title: 'Habla con NPC',
    shortDesc: 'Cuando el jugador pulsa E en un NPC',
    hasInput: false,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetObjId: '' },
  },
  {
    kind: 'event_enter_zone',
    category: 'event',
    title: 'Entra en zona',
    shortDesc: 'Al tocar una zona u objeto',
    hasInput: false,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetObjId: '' },
  },
  {
    kind: 'event_collect_item',
    category: 'event',
    title: 'Recoge llave / ítem',
    shortDesc: 'Al agarrar una llave, moneda o gema',
    hasInput: false,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetName: '' },
  },
  {
    kind: 'event_key_press',
    category: 'event',
    title: 'Pulsa E en objeto',
    shortDesc: 'Al interactuar con un objeto cercano',
    hasInput: false,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetObjId: '' },
  },
  {
    kind: 'event_play_start',
    category: 'event',
    title: 'Al iniciar nivel',
    shortDesc: 'Se dispara apenas arranca Jugar',
    hasInput: false,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: {},
  },


  // Condiciones (SÍ / NO)
  {
    kind: 'cond_has_key',
    category: 'condition',
    title: '¿Tiene la llave?',
    shortDesc: 'Comprueba si recogió la llave',
    hasInput: true,
    outputs: [
      { id: 'yes', label: 'SÍ' },
      { id: 'no', label: 'NO' },
    ],
    defaultConfig: { targetName: '' },
  },
  {
    kind: 'cond_has_item',
    category: 'condition',
    title: '¿Tiene objeto?',
    shortDesc: 'Revisa la mochila del jugador',
    hasInput: true,
    outputs: [
      { id: 'yes', label: 'SÍ' },
      { id: 'no', label: 'NO' },
    ],
    defaultConfig: { targetName: '' },
  },
  {
    kind: 'cond_score_gte',
    category: 'condition',
    title: '¿Puntaje ≥ X?',
    shortDesc: 'Compara el puntaje actual',
    hasInput: true,
    outputs: [
      { id: 'yes', label: 'SÍ' },
      { id: 'no', label: 'NO' },
    ],
    defaultConfig: { value: 20 },
  },
  {
    kind: 'cond_coins_gte',
    category: 'condition',
    title: '¿Monedas ≥ X?',
    shortDesc: 'Compara monedas juntadas',
    hasInput: true,
    outputs: [
      { id: 'yes', label: 'SÍ' },
      { id: 'no', label: 'NO' },
    ],
    defaultConfig: { value: 3 },
  },
  {
    kind: 'cond_var_compare',
    category: 'condition',
    title: '¿Variable cumple?',
    shortDesc: 'Compara un contador propio',
    hasInput: true,
    outputs: [
      { id: 'yes', label: 'SÍ' },
      { id: 'no', label: 'NO' },
    ],
    defaultConfig: { targetName: '', op: 'gte', value: 1 },
  },
  {
    kind: 'cond_quest_done',
    category: 'condition',
    title: '¿Misión hecha?',
    shortDesc: 'Verifica si completó una misión',
    hasInput: true,
    outputs: [
      { id: 'yes', label: 'SÍ' },
      { id: 'no', label: 'NO' },
    ],
    defaultConfig: { targetName: '' },
  },
  {
    kind: 'cond_lives_gte',
    category: 'condition',
    title: '¿Vidas ≥ X?',
    shortDesc: 'Revisa los corazones actuales',
    hasInput: true,
    outputs: [
      { id: 'yes', label: 'SÍ' },
      { id: 'no', label: 'NO' },
    ],
    defaultConfig: { value: 2 },
  },
  {
    kind: 'cond_once',
    category: 'condition',
    title: '¿Primera vez?',
    shortDesc: 'Solo pasa por SÍ la 1ª vez',
    hasInput: true,
    outputs: [
      { id: 'yes', label: 'SÍ' },
      { id: 'no', label: 'NO' },
    ],
    defaultConfig: {},
  },

  // Acciones
  {
    kind: 'act_open_door',
    category: 'action',
    title: 'Abrir puerta',
    shortDesc: 'Eleva o abre una puerta/objeto',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetObjId: '', value: 2.5 },
  },
  {
    kind: 'act_close_door',
    category: 'action',
    title: 'Cerrar puerta',
    shortDesc: 'Vuelve la puerta a su posición',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetObjId: '' },
  },
  {
    kind: 'act_show_obj',
    category: 'action',
    title: 'Mostrar objeto',
    shortDesc: 'Hace visible un objeto oculto',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetObjId: '' },
  },
  {
    kind: 'act_hide_obj',
    category: 'action',
    title: 'Ocultar objeto',
    shortDesc: 'Esconde un objeto de la escena',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetObjId: '' },
  },
  {
    kind: 'act_give_quest',
    category: 'action',
    title: 'Dar misión',
    shortDesc: 'Activa una misión en pantalla',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: {
      targetName: 'Buscar llave',
      goalKind: 'keys' as PlayQuestGoalKind,
      value: 1,
      text: 'Encontrá la llave para abrir la puerta.',
    },
  },
  {
    kind: 'act_show_message',
    category: 'action',
    title: 'Mostrar mensaje',
    shortDesc: 'Muestra un cartel al jugador',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: {
      text: '¡Buen trabajo!',
      tone: 'info',
    },
  },
  {
    kind: 'act_reward',
    category: 'action',
    title: 'Recompensa',
    shortDesc: 'Da puntos, monedas o una llave',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { value: 50, secondaryValue: 5, giveKeyName: '' },
  },
  {
    kind: 'act_set_var',
    category: 'action',
    title: 'Cambiar variable',
    shortDesc: 'Suma o fija un contador propio',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetName: '', op: 'add', value: 1 },
  },
  {
    kind: 'act_play_sound',
    category: 'action',
    title: 'Reproducir sonido',
    shortDesc: 'Efecto sonoro inmediato',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { soundKind: 'score' },
  },
  {
    kind: 'act_view_keyframe',
    category: 'action',
    title: 'Ver keyframe de cámara',
    shortDesc: 'Muestra una vista guardada o secuencia',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetName: '', endKeyframeId: '', value: 3, text: '' },
  },
  {
    kind: 'act_npc_hint',
    category: 'action',
    title: 'Dar pista (NPC)',
    shortDesc: 'El NPC dice una pista en diálogo',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: {
      targetObjId: '',
      text: 'Revisá detrás de la torre para encontrar la llave.',
    },
  },
  {
    kind: 'act_npc_chase',
    category: 'action',
    title: 'Perseguir / Seguir (NPC)',
    shortDesc: 'Persigue, acompaña o detiene al NPC',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: {
      targetObjId: '',
      npcBehavior: 'chase',
      value: 2.6,
      hurtOnTouch: true,
      text: '',
    },
  },
  {
    kind: 'act_npc_trade',
    category: 'action',
    title: 'Ofrecer intercambio (NPC)',
    shortDesc: 'Cambia monedas, puntos o ítems por premio',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: {
      targetObjId: '',
      targetName: 'Intercambio',
      paymentKind: 'coins',
      value: 3,
      secondaryValue: 20,
      giveKeyName: '',
      text: 'Te doy una pista clave a cambio.',
    },
  },
  {
    kind: 'act_npc_help',
    category: 'action',
    title: 'Dar ayuda / Curar (NPC)',
    shortDesc: 'Cura vidas, ayuda o acompaña al jugador',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: {
      targetObjId: '',
      value: 1,
      npcBehavior: 'follow',
      text: '¡Te curo y te acompaño para ayudarte!',
    },
  },
  {
    kind: 'act_finish_level',
    category: 'action',
    title: 'Completar nivel',
    shortDesc: 'Pasa de nivel o gana la partida',
    hasInput: true,
    outputs: [],
    defaultConfig: { text: '¡Nivel completado!' },
  },

  // Bloques agregados
  {
    kind: 'event_exit_zone',
    category: 'event',
    title: 'Sale de zona',
    shortDesc: 'Al salir de una zona u objeto',
    hasInput: false,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetObjId: '' },
  },
  {
    kind: 'event_timer',
    category: 'event',
    title: 'Temporizador',
    shortDesc: 'Pasados X segundos de juego',
    hasInput: false,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { value: 10, repeat: false },
  },
  {
    kind: 'event_quest_done',
    category: 'event',
    title: 'Misión completada',
    shortDesc: 'Al cumplir una misión',
    hasInput: false,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetName: '' },
  },
  {
    kind: 'event_lose_life',
    category: 'event',
    title: 'Pierde una vida',
    shortDesc: 'Cuando el jugador recibe daño',
    hasInput: false,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: {},
  },
  {
    kind: 'cond_is_unlocked',
    category: 'condition',
    title: '¿Está habilitado?',
    shortDesc: 'Objeto o vehículo desbloqueado',
    hasInput: true,
    outputs: [{ id: 'yes', label: 'SÍ' }, { id: 'no', label: 'NO' }],
    defaultConfig: { targetObjId: '' },
  },
  {
    kind: 'act_teleport',
    category: 'action',
    title: 'Teletransportar',
    shortDesc: 'Lleva al jugador a un objeto o zona',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetObjId: '' },
  },
  {
    kind: 'act_move_obj',
    category: 'action',
    title: 'Mover objeto',
    shortDesc: 'Desplaza o activa su animación',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetObjId: '', moveX: 0, moveY: 0, moveZ: 2, moveOp: 'toggle' },
  },
  {
    kind: 'act_damage',
    category: 'action',
    title: 'Quitar vida',
    shortDesc: 'Resta corazones al jugador',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { value: 1 },
  },
  {
    kind: 'act_heal',
    category: 'action',
    title: 'Dar vida',
    shortDesc: 'Suma corazones al jugador',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { value: 1 },
  },
  {
    kind: 'act_give_item',
    category: 'action',
    title: 'Entregar objeto',
    shortDesc: 'Agrega un ítem a la mochila',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetName: 'Llave premio', itemKind: 'key', value: 0 },
  },
  {
    kind: 'act_complete_quest',
    category: 'action',
    title: 'Completar misión',
    shortDesc: 'Marca una misión como cumplida',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetName: '' },
  },
  {
    kind: 'act_unlock',
    category: 'action',
    title: 'Habilitar uso',
    shortDesc: 'Desbloquea un objeto o vehículo',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { targetObjId: '' },
  },
  {
    kind: 'act_restart',
    category: 'action',
    title: 'Reiniciar nivel',
    shortDesc: 'Vuelve a empezar el nivel',
    hasInput: true,
    outputs: [],
    defaultConfig: {},
  },
  {
    kind: 'act_wait',
    category: 'action',
    title: 'Esperar',
    shortDesc: 'Pausa X segundos y sigue',
    hasInput: true,
    outputs: [{ id: 'out', label: 'Luego' }],
    defaultConfig: { value: 2 },
  },
];

export const LOGIC_NODE_WIDTH = 212;
export const LOGIC_NODE_HEIGHT = 96;

export function getLogicNodeDef(kind: LogicNodeKind): LogicNodeCatalogItem {
  return (
    LOGIC_NODE_CATALOG.find((item) => item.kind === kind) ??
    LOGIC_NODE_CATALOG[0]
  );
}

export function makeLogicId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createDefaultLogicNode(
  kind: LogicNodeKind,
  x: number,
  y: number
): LogicNodeDef {
  const def = getLogicNodeDef(kind);
  return {
    id: makeLogicId('ln'),
    kind,
    x: Math.round(x),
    y: Math.round(y),
    config: { ...def.defaultConfig },
  };
}

export interface LogicTemplateDef {
  id: string;
  name: string;
  description: string;
  build: () => LogicGraphDef;
}

export const LOGIC_TEMPLATES: readonly LogicTemplateDef[] = [
  {
    id: 'npc_key_door',
    name: 'NPC + Llave + Puerta',
    description:
      'Hablar con NPC → ¿Tiene la llave? → SÍ: Abrir puerta y recompensa | NO: Dar misión «Buscar llave».',
    build: () => {
      const nTalk = makeLogicId('ln');
      const nCond = makeLogicId('ln');
      const nOpen = makeLogicId('ln');
      const nReward = makeLogicId('ln');
      const nQuest = makeLogicId('ln');
      const nMsg = makeLogicId('ln');
      return {
        id: makeLogicId('lg'),
        name: 'NPC + Llave + Puerta',
        enabled: true,
        nodes: [
          {
            id: nTalk,
            kind: 'event_npc_talk',
            x: 280,
            y: 40,
            label: 'Jugador habla con NPC',
            config: { targetObjId: '' },
          },
          {
            id: nCond,
            kind: 'cond_has_key',
            x: 280,
            y: 190,
            label: '¿Tiene la llave?',
            config: { targetName: '' },
          },
          {
            id: nOpen,
            kind: 'act_open_door',
            x: 110,
            y: 355,
            label: 'Abrir puerta',
            config: { targetObjId: '', value: 2.5 },
          },
          {
            id: nReward,
            kind: 'act_reward',
            x: 110,
            y: 505,
            label: 'Recompensa',
            config: { value: 50, secondaryValue: 5, giveKeyName: '' },
          },
          {
            id: nQuest,
            kind: 'act_give_quest',
            x: 450,
            y: 355,
            label: 'Dar misión',
            config: {
              targetName: 'Buscar llave',
              goalKind: 'keys',
              value: 1,
              text: 'Encontrá la llave para abrir la puerta.',
            },
          },
          {
            id: nMsg,
            kind: 'act_show_message',
            x: 450,
            y: 505,
            label: 'Buscar llave',
            config: {
              text: 'Buscá la llave y volvé a hablarme.',
              tone: 'warning',
            },
          },
        ],
        edges: [
          { id: makeLogicId('le'), fromNodeId: nTalk, fromPort: 'out', toNodeId: nCond },
          { id: makeLogicId('le'), fromNodeId: nCond, fromPort: 'yes', toNodeId: nOpen },
          { id: makeLogicId('le'), fromNodeId: nOpen, fromPort: 'out', toNodeId: nReward },
          { id: makeLogicId('le'), fromNodeId: nCond, fromPort: 'no', toNodeId: nQuest },
          { id: makeLogicId('le'), fromNodeId: nQuest, fromPort: 'out', toNodeId: nMsg },
        ],
      };
    },
  },
  {
    id: 'score_gate',
    name: 'Puerta por puntaje',
    description:
      'Entrar en zona → ¿Puntaje ≥ 20? → SÍ: Abrir puerta y completar nivel | NO: Aviso.',
    build: () => {
      const nZone = makeLogicId('ln');
      const nCond = makeLogicId('ln');
      const nOpen = makeLogicId('ln');
      const nWin = makeLogicId('ln');
      const nMsg = makeLogicId('ln');
      return {
        id: makeLogicId('lg'),
        name: 'Puerta por puntaje',
        enabled: true,
        nodes: [
          {
            id: nZone,
            kind: 'event_enter_zone',
            x: 280,
            y: 40,
            label: 'Entra en zona',
            config: { targetObjId: '' },
          },
          {
            id: nCond,
            kind: 'cond_score_gte',
            x: 280,
            y: 190,
            label: '¿Puntaje ≥ 20?',
            config: { value: 20 },
          },
          {
            id: nOpen,
            kind: 'act_open_door',
            x: 110,
            y: 355,
            label: 'Abrir puerta',
            config: { targetObjId: '', value: 2.5 },
          },
          {
            id: nWin,
            kind: 'act_finish_level',
            x: 110,
            y: 505,
            label: 'Completar nivel',
            config: { text: '¡Abriste el portal!' },
          },
          {
            id: nMsg,
            kind: 'act_show_message',
            x: 450,
            y: 355,
            label: 'Aviso de puntaje',
            config: {
              text: 'Necesitás al menos 20 puntos.',
              tone: 'warning',
            },
          },
        ],
        edges: [
          { id: makeLogicId('le'), fromNodeId: nZone, fromPort: 'out', toNodeId: nCond },
          { id: makeLogicId('le'), fromNodeId: nCond, fromPort: 'yes', toNodeId: nOpen },
          { id: makeLogicId('le'), fromNodeId: nOpen, fromPort: 'out', toNodeId: nWin },
          { id: makeLogicId('le'), fromNodeId: nCond, fromPort: 'no', toNodeId: nMsg },
        ],
      };
    },
  },
  {
    id: 'key_pickup_tip',
    name: 'Aviso al agarrar llave',
    description:
      'Recoge llave → Recompensa (+25 pts) → Mensaje para volver al NPC.',
    build: () => {
      const nPick = makeLogicId('ln');
      const nRew = makeLogicId('ln');
      const nMsg = makeLogicId('ln');
      return {
        id: makeLogicId('lg'),
        name: 'Aviso al agarrar llave',
        enabled: true,
        nodes: [
          {
            id: nPick,
            kind: 'event_collect_item',
            x: 280,
            y: 60,
            label: 'Recoge llave',
            config: { targetName: 'llave' },
          },
          {
            id: nRew,
            kind: 'act_reward',
            x: 280,
            y: 220,
            label: 'Bonus hallazgo',
            config: { value: 25, secondaryValue: 0 },
          },
          {
            id: nMsg,
            kind: 'act_show_message',
            x: 280,
            y: 380,
            label: 'Volver al NPC',
            config: {
              text: '¡Encontraste la llave! Volvé con el NPC.',
              tone: 'success',
            },
          },
        ],
        edges: [
          { id: makeLogicId('le'), fromNodeId: nPick, fromPort: 'out', toNodeId: nRew },
          { id: makeLogicId('le'), fromNodeId: nRew, fromPort: 'out', toNodeId: nMsg },
        ],
      };
    },
  },
  {
    id: 'delayed_portal',
    name: 'Portal con espera',
    description: 'Entrar en zona → Aviso → Esperar 3 s → Teletransportar.',
    build: () => {
      const ids = [makeLogicId('ln'), makeLogicId('ln'), makeLogicId('ln'), makeLogicId('ln')];
      const kinds: LogicNodeKind[] = ['event_enter_zone', 'act_show_message', 'act_wait', 'act_teleport'];
      const nodes = kinds.map((kind, i) => ({
        ...createDefaultLogicNode(kind, 280, 40 + i * 150),
        id: ids[i],
      }));
      nodes[1].config.text = 'El portal se activa en 3 segundos…';
      nodes[2].config.value = 3;
      return {
        id: makeLogicId('lg'),
        name: 'Portal con espera',
        enabled: true,
        nodes,
        edges: ids.slice(1).map((to, i) => ({
          id: makeLogicId('le'),
          fromNodeId: ids[i],
          fromPort: 'out' as const,
          toNodeId: to,
        })),
      };
    },
  },
  {
    id: 'npc_roles',
    name: 'Roles de NPC',
    description:
      'Al hablar con NPC → si tenés monedas ofrece ayuda y pista; si no, ofrece intercambio.',
    build: () => {
      const nTalk = makeLogicId('ln');
      const nCond = makeLogicId('ln');
      const nHelp = makeLogicId('ln');
      const nHint = makeLogicId('ln');
      const nTrade = makeLogicId('ln');
      return {
        id: makeLogicId('lg'),
        name: 'Roles de NPC',
        enabled: true,
        nodes: [
          {
            id: nTalk,
            kind: 'event_npc_talk',
            x: 280,
            y: 36,
            label: 'Jugador habla con NPC',
            config: { targetObjId: '' },
          },
          {
            id: nCond,
            kind: 'cond_coins_gte',
            x: 280,
            y: 186,
            label: '¿Tiene 3 monedas?',
            config: { value: 3 },
          },
          {
            id: nHelp,
            kind: 'act_npc_help',
            x: 110,
            y: 356,
            label: 'Ayudar y acompañar',
            config: {
              targetObjId: '',
              value: 1,
              npcBehavior: 'follow',
              text: '¡Vamos! Te curo y te acompaño.',
            },
          },
          {
            id: nHint,
            kind: 'act_npc_hint',
            x: 110,
            y: 508,
            label: 'Dar pista secreta',
            config: {
              targetObjId: '',
              text: 'La llave está cerca del patio trasero.',
            },
          },
          {
            id: nTrade,
            kind: 'act_npc_trade',
            x: 450,
            y: 356,
            label: 'Ofrecer intercambio',
            config: {
              targetObjId: '',
              targetName: 'Intercambio de pista',
              paymentKind: 'coins',
              value: 3,
              secondaryValue: 20,
              giveKeyName: '',
              text: 'Juntá 3 monedas y te revelo el secreto.',
            },
          },
        ],
        edges: [
          { id: makeLogicId('le'), fromNodeId: nTalk, fromPort: 'out', toNodeId: nCond },
          { id: makeLogicId('le'), fromNodeId: nCond, fromPort: 'yes', toNodeId: nHelp },
          { id: makeLogicId('le'), fromNodeId: nHelp, fromPort: 'out', toNodeId: nHint },
          { id: makeLogicId('le'), fromNodeId: nCond, fromPort: 'no', toNodeId: nTrade },
        ],
      };
    },
  },
];

export function cloneLogicGraphs(graphs?: LogicGraphDef[] | null): LogicGraphDef[] {
  if (!Array.isArray(graphs)) return [];
  return graphs.map((g) => ({
    id: g.id,
    name: g.name,
    enabled: !!g.enabled,
    nodes: (g.nodes || []).map((n) => ({
      id: n.id,
      kind: n.kind,
      x: n.x,
      y: n.y,
      ...(n.label !== undefined ? { label: n.label } : {}),
      config: { ...(n.config || {}) },
    })),
    edges: (g.edges || []).map((e) => ({
      id: e.id,
      fromNodeId: e.fromNodeId,
      fromPort: e.fromPort,
      toNodeId: e.toNodeId,
    })),
  }));
}

export function normalizeLogicGraphs(raw?: unknown): LogicGraphDef[] {
  if (!Array.isArray(raw)) return [];
  const validKinds = new Set<string>(LOGIC_NODE_CATALOG.map((c) => c.kind));
  const out: LogicGraphDef[] = [];
  for (const gRaw of raw) {
    if (!gRaw || typeof gRaw !== 'object') continue;
    const g = gRaw as Partial<LogicGraphDef>;
    const nodes: LogicNodeDef[] = [];
    const seenNodeIds = new Set<string>();
    for (const nRaw of Array.isArray(g.nodes) ? g.nodes : []) {
      if (!nRaw || typeof nRaw !== 'object') continue;
      const n = nRaw as Partial<LogicNodeDef>;
      if (!n.kind || !validKinds.has(n.kind)) continue;
      const id = typeof n.id === 'string' && n.id.trim() ? n.id.trim() : makeLogicId('ln');
      if (seenNodeIds.has(id)) continue;
      seenNodeIds.add(id);
      nodes.push({
        id,
        kind: n.kind,
        x: typeof n.x === 'number' && Number.isFinite(n.x) ? n.x : 120,
        y: typeof n.y === 'number' && Number.isFinite(n.y) ? n.y : 120,
        ...(typeof n.label === 'string' && n.label.trim() ? { label: n.label.trim() } : {}),
        config: n.config && typeof n.config === 'object' ? { ...n.config } : {},
      });
    }
    const edges: LogicEdgeDef[] = [];
    const seenEdgeIds = new Set<string>();
    for (const eRaw of Array.isArray(g.edges) ? g.edges : []) {
      if (!eRaw || typeof eRaw !== 'object') continue;
      const e = eRaw as Partial<LogicEdgeDef>;
      if (
        !e.fromNodeId ||
        !e.toNodeId ||
        !seenNodeIds.has(e.fromNodeId) ||
        !seenNodeIds.has(e.toNodeId) ||
        e.fromNodeId === e.toNodeId
      ) {
        continue;
      }
      const fromPort: LogicPortId =
        e.fromPort === 'yes' || e.fromPort === 'no' ? e.fromPort : 'out';
      const id = typeof e.id === 'string' && e.id.trim() ? e.id.trim() : makeLogicId('le');
      if (seenEdgeIds.has(id)) continue;
      seenEdgeIds.add(id);
      edges.push({
        id,
        fromNodeId: e.fromNodeId,
        fromPort,
        toNodeId: e.toNodeId,
      });
    }
    out.push({
      id: typeof g.id === 'string' && g.id.trim() ? g.id.trim() : makeLogicId('lg'),
      name: typeof g.name === 'string' && g.name.trim() ? g.name.trim() : 'Flujo lógico',
      enabled: g.enabled !== false,
      nodes,
      edges,
    });
  }
  return out;
}

export function getLogicPortAnchor(
  node: LogicNodeDef,
  port: LogicPortId | 'in'
): { x: number; y: number } {
  if (port === 'in') {
    return { x: node.x + LOGIC_NODE_WIDTH / 2, y: node.y };
  }
  if (port === 'yes') {
    return { x: node.x + LOGIC_NODE_WIDTH * 0.28, y: node.y + LOGIC_NODE_HEIGHT };
  }
  if (port === 'no') {
    return { x: node.x + LOGIC_NODE_WIDTH * 0.72, y: node.y + LOGIC_NODE_HEIGHT };
  }
  return { x: node.x + LOGIC_NODE_WIDTH / 2, y: node.y + LOGIC_NODE_HEIGHT };
}

export function buildLogicEdgePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): string {
  const dy = Math.max(46, Math.abs(y2 - y1) * 0.55);
  return `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`;
}

export function getLogicNodeSummary(
  node: LogicNodeDef,
  objectsById: Map<string, string>,
  keyframesById?: Map<string, string>
): string {
  const c = node.config || {};
  const objName = c.targetObjId ? objectsById.get(c.targetObjId) : undefined;
  switch (node.kind) {
    case 'event_npc_talk':
      return objName ? `NPC: ${objName}` : 'Cualquier NPC';
    case 'event_enter_zone':
      return objName ? `Objeto: ${objName}` : 'Cualquier zona';
    case 'event_collect_item':
      return c.targetName?.trim() ? `Item: «${c.targetName.trim()}»` : 'Cualquier llave / ítem';
    case 'event_key_press':
      return objName ? `Objeto: ${objName}` : 'Objeto interactuable';
    case 'event_play_start':
      return 'Al empezar Jugar';
    case 'event_exit_zone':
      return objName ? `Sale de: ${objName}` : 'Cualquier zona';
    case 'event_timer':
      return c.repeat ? `Cada ${c.value ?? 10} s` : `A los ${c.value ?? 10} s`;
    case 'event_quest_done':
      return c.targetName?.trim() ? `«${c.targetName.trim()}»` : 'Cualquier misión';
    case 'event_lose_life':
      return 'Al recibir daño';
    case 'cond_is_unlocked':
      return objName ? `Habilitado: ${objName}` : 'Elegir objeto';
    case 'act_teleport':
      return objName ? `Ir a: ${objName}` : 'Elegir destino';
    case 'act_move_obj':
      return objName ? `Mover: ${objName}` : 'Elegir objeto';
    case 'act_damage':
      return `−${c.value ?? 1} vida(s)`;
    case 'act_heal':
      return `+${c.value ?? 1} vida(s)`;
    case 'act_give_item':
      return `Entrega: ${c.targetName?.trim() || 'Ítem'}`;
    case 'act_complete_quest':
      return c.targetName?.trim() ? `«${c.targetName.trim()}»` : 'Próxima misión pendiente';
    case 'act_unlock':
      return objName ? `Habilitar: ${objName}` : 'Elegir objeto';
    case 'act_restart':
      return 'Empieza de nuevo';
    case 'act_wait':
      return `${c.value ?? 2} segundos`;
    case 'cond_has_key':
      return c.targetName?.trim() ? `Llave: «${c.targetName.trim()}»` : 'Cualquier llave';
    case 'cond_has_item':
      return c.targetName?.trim() ? `Objeto: «${c.targetName.trim()}»` : 'Cualquier objeto';
    case 'cond_score_gte':
      return `Puntaje ≥ ${c.value ?? 20} pts`;
    case 'cond_coins_gte':
      return `Monedas ≥ ${c.value ?? 3}`;
    case 'cond_var_compare': {
      const sym = c.op === 'eq' ? '=' : c.op === 'lte' ? '≤' : '≥';
      return `${c.targetName?.trim() || 'Variable'} ${sym} ${c.value ?? 1}`;
    }
    case 'cond_quest_done':
      return c.targetName?.trim() ? `«${c.targetName.trim()}»` : 'Alguna misión';
    case 'cond_lives_gte':
      return `Vidas ≥ ${c.value ?? 2}`;
    case 'cond_once':
      return 'Solo 1ª vez en partida';
    case 'act_open_door':
      return objName ? `Abrir: ${objName}` : 'Puerta automática';
    case 'act_close_door':
      return objName ? `Cerrar: ${objName}` : 'Puerta automática';
    case 'act_show_obj':
      return objName ? `Mostrar: ${objName}` : 'Elegir objeto';
    case 'act_hide_obj':
      return objName ? `Ocultar: ${objName}` : 'Elegir objeto';
    case 'act_give_quest':
      return c.targetName?.trim() ? `Misión: «${c.targetName.trim()}»` : 'Nueva misión';
    case 'act_show_message': {
      const txt = c.text?.trim() || 'Mensaje';
      return txt.length > 26 ? `${txt.slice(0, 25)}…` : txt;
    }
    case 'act_reward': {
      const parts: string[] = [];
      if (c.value) parts.push(`+${c.value} pts`);
      if (c.secondaryValue) parts.push(`+${c.secondaryValue} mon.`);
      if (c.giveKeyName?.trim()) parts.push(`Llave ${c.giveKeyName.trim()}`);
      return parts.join(' · ') || 'Sin premio';
    }
    case 'act_set_var': {
      const vName = c.targetName?.trim() || 'Variable';
      return c.op === 'set'
        ? `${vName} = ${c.value ?? 1}`
        : `${vName} += ${c.value ?? 1}`;
    }
    case 'act_play_sound':
      return `Sonido: ${c.soundKind || 'score'}`;
    case 'act_view_keyframe': {
      const startId = (c.targetName || '').trim();
      const endId = (c.endKeyframeId || '').trim();
      const startLabel = startId
        ? keyframesById?.get(startId) || `Vista ${startId}`
        : '';
      const endLabel = endId
        ? keyframesById?.get(endId) || `Vista ${endId}`
        : '';
      const dur = typeof c.value === 'number' && c.value > 0 ? `${c.value} s` : '3 s';
      if (startLabel && endLabel && startId !== endId) {
        return `${startLabel} → ${endLabel} · ${dur}`;
      }
      if (startLabel) return `${startLabel} · ${dur}`;
      if (endLabel) return `Inicio → ${endLabel} · ${dur}`;
      return `Todas las vistas · ${dur}`;
    }
    case 'act_npc_hint': {
      const who = objName || 'NPC';
      const txt = c.text?.trim() || 'Pista';
      return `${who}: «${txt.length > 18 ? `${txt.slice(0, 17)}…` : txt}»`;
    }
    case 'act_npc_chase': {
      const who = objName || 'NPC';
      const label =
        c.npcBehavior === 'follow'
          ? 'Acompañar'
          : c.npcBehavior === 'idle'
          ? 'Detener'
          : 'Perseguir';
      return `${who}: ${label}${c.value ? ` · ${c.value} m/s` : ''}`;
    }
    case 'act_npc_trade': {
      const unit =
        c.paymentKind === 'points'
          ? 'pts'
          : c.paymentKind === 'item'
          ? c.targetName || 'ítem'
          : c.paymentKind === 'var'
          ? 'var'
          : 'mon.';
      return `Pide ${c.value ?? 3} ${unit}${c.giveKeyName ? ` → 🔑 ${c.giveKeyName}` : ''}`;
    }
    case 'act_npc_help': {
      const who = objName || 'NPC';
      const heal = c.value ?? 1;
      const followTag = c.npcBehavior === 'follow' ? ' · Acompaña' : '';
      return `${who}: +${heal} vida${heal === 1 ? '' : 's'}${followTag}`;
    }
    case 'act_finish_level':
      return c.text?.trim() || '¡Victoria / Siguiente nivel!';
    default:
      return '';
  }
}

/** Recorre el flujo desde un evento. `answers` guarda la respuesta simulada de cada condición (SÍ por defecto). */
export function traceLogicPreview(
  graph: LogicGraphDef,
  startId: string | null,
  answers: Record<string, boolean>
): { nodeIds: string[]; edgeIds: string[] } {
  const nodeIds: string[] = [];
  const edgeIds: string[] = [];
  const nodesById = new Map(graph.nodes.map((n) => [n.id, n]));
  const start =
    (startId ? nodesById.get(startId) : undefined) ??
    graph.nodes.find((n) => n.kind.startsWith('event_'));
  if (!start) return { nodeIds, edgeIds };

  const visited = new Set<string>();
  const walk = (node: LogicNodeDef) => {
    if (visited.has(node.id)) return;
    visited.add(node.id);
    nodeIds.push(node.id);
    const port: LogicPortId = node.kind.startsWith('cond_')
      ? answers[node.id] === false
        ? 'no'
        : 'yes'
      : 'out';
    for (const edge of graph.edges) {
      if (edge.fromNodeId !== node.id || edge.fromPort !== port) continue;
      const target = nodesById.get(edge.toNodeId);
      if (target) {
        edgeIds.push(edge.id);
        walk(target);
      }
    }
  };
  walk(start);
  return { nodeIds, edgeIds };
}

/** Problemas que harían que un bloque no funcione al jugar. */
export function getLogicWarnings(graph: LogicGraphDef, keyframeCount: number): Map<string, string> {
  const warnings = new Map<string, string>();
  const reached = new Set<string>();
  const stack = graph.nodes.filter((n) => n.kind.startsWith('event_')).map((n) => n.id);
  while (stack.length) {
    const id = stack.pop()!;
    if (reached.has(id)) continue;
    reached.add(id);
    graph.edges.filter((e) => e.fromNodeId === id).forEach((e) => stack.push(e.toNodeId));
  }
  const needsTarget: LogicNodeKind[] = [
    'act_show_obj', 'act_hide_obj', 'act_teleport', 'act_move_obj', 'act_unlock', 'cond_is_unlocked',
  ];
  for (const n of graph.nodes) {
    if (!reached.has(n.id)) warnings.set(n.id, 'No está conectado a ningún evento: nunca se ejecuta.');
    else if (needsTarget.includes(n.kind) && !n.config.targetObjId)
      warnings.set(n.id, 'Falta elegir el objeto.');
    else if (n.kind === 'act_view_keyframe' && keyframeCount === 0)
      warnings.set(n.id, 'No hay keyframes de cámara guardados.');
    else if (n.kind.startsWith('event_') && !graph.edges.some((e) => e.fromNodeId === n.id))
      warnings.set(n.id, 'El evento no tiene nada conectado.');
  }
  return warnings;
}

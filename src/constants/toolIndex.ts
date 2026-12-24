export type LeftTab = 'construir' | 'escenario' | 'juego';

export interface ToolEntry {
  label: string;
  /** Palabras con las que alguien podría buscarla. */
  keywords: string;
  /** Sección del panel izquierdo. */
  section?: string;
  /** Texto visible (o title) del control que se resalta. */
  find?: string;
  /** Pestaña del inspector derecho (requiere un objeto seleccionado). */
  inspector?: 'forma' | 'aspecto' | 'juego' | 'notas';
  action?: 'logic' | 'rules';
  only3D?: boolean;
}

export const SECTION_TAB: Record<string, LeftTab> = {
  add: 'construir', objs: 'construir', layers: 'construir', view: 'construir',
  dim: 'escenario', terrain: 'escenario', floorGuides: 'escenario', light: 'escenario',
  cam: 'juego', player: 'juego', hud: 'juego', sound: 'juego', logic: 'juego',
};

export const TAB_LABEL: Record<LeftTab, string> = {
  construir: 'Construir',
  escenario: 'Escenario',
  juego: 'Juego',
};

const t = (label: string, section: string, keywords = '', find?: string, only3D = false): ToolEntry => ({
  label, section, keywords, find, only3D,
});

export const TOOL_INDEX: readonly ToolEntry[] = [
  t('Agregar objeto', 'add', 'cubo cilindro esfera cono prisma pirámide figura cuerpo geométrico'),
  t('Zona invisible (disparador)', 'add', 'trigger sensor', 'Zona invisible', true),
  t('Moneda', 'add', 'coleccionable premio', '+ Moneda', true),
  t('Llave', 'add', 'coleccionable puerta', '+ Llave', true),
  t('Gema', 'add', 'coleccionable premio', '+ Gema', true),
  t('Punto por coordenadas', 'add', 'vértice x y z', '+ Punto'),
  t('Importar modelo o imagen', 'add', 'obj mtl archivo subir', 'Importar .obj'),
  t('Objetos en la escena', 'objs', 'lista buscar grupo agrupar selección'),
  t('Capas y modo rendimiento', 'layers', 'ocultar bloquear interiores', 'Modo rendimiento', true),
  t('Corte de interiores', 'layers', 'sección altura ver adentro', 'Corte de interiores', true),
  t('Medir y capturar', 'view', 'regla cota ángulo distancia foto png vista'),
  t('Notas', 'view', 'comentario nota adhesiva', 'Notas ('),
  t('Guardar captura (PNG)', 'view', 'foto imagen exportar', 'Guardar captura'),
  t('Espacio de trabajo', 'dim', 'tamaño dimensiones metros hoja escala'),
  t('Terreno y relieve', 'terrain', 'colinas piso montaña esculpir pincel', undefined, true),
  t('Guías de zonas en el piso', 'floorGuides', 'plano plaza rectángulo círculo', undefined),
  t('Ambiente, cielo y sol', 'light', 'luz sombra iluminación hora día noche', undefined, true),
  t('Niebla y nubes', 'light', 'atmósfera clima viento bruma', 'Densidad de niebla', true),
  t('Modo de cámara', 'cam', 'órbita caminar vuelo', 'Órbita', true),
  t('Colisiones', 'cam', 'sólido atravesar choque', 'Sin colisión', true),
  t('Vidas en Jugar', 'player', 'corazones daño', 'Vidas en Jugar', true),
  t('Inicio del jugador', 'cam', 'spawn empezar aparecer', 'Inicio en Modo Jugar', true),
  t('Puntos de control', 'player', 'checkpoint progreso guardar', 'Puntos de control', true),
  t('Meta / siguiente nivel', 'player', 'ganar final', 'Meta / Siguiente nivel', true),
  t('Personaje', 'player', 'avatar traje tercera persona', 'Personaje (3', true),
  t('Contadores en pantalla (HUD)', 'hud', 'puntaje altura cronómetro tiempo', 'Contadores en pantalla', true),
  t('Variables', 'hud', 'contador valor', 'Variables visibles', true),
  t('Misiones y objetivos', 'hud', 'misión tarea meta consigna', 'Misiones y objetivos', true),
  t('Sonido y volumen', 'sound', 'audio música efectos silenciar', 'Sonido activado', true),
  { label: 'Editor visual de lógica', section: 'logic', keywords: 'bloques flujo puerta npc programar', action: 'logic', only3D: true },
  { label: 'Reglas globales', section: 'logic', keywords: 'condiciones disparadores', action: 'rules', only3D: true },
  { label: 'Color y textura del objeto', inspector: 'aspecto', keywords: 'material pintar transparencia brillo pbr' },
  { label: 'Medidas, posición y giro del objeto', inspector: 'forma', keywords: 'tamaño mover rotar alinear volumen área' },
  { label: 'Comportamiento del objeto en el juego', inspector: 'juego', keywords: 'colisión animación movimiento disparador npc vehículo coleccionable', only3D: true },
  { label: 'Notas del objeto', inspector: 'notas', keywords: 'comentario' },
];

export const normalizeText = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

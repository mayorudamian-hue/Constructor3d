import type { ShortcutActionId, ShortcutMap } from '../types/scene';

export interface ShortcutMeta {
  id: ShortcutActionId;
  label: string;
  category: 'Archivo' | 'Edición' | 'Cámara y Vista' | 'Herramientas';
}

export const SHORTCUT_DEFINITIONS: ShortcutMeta[] = [
  { id: 'newScene', label: 'Nueva escena', category: 'Archivo' },
  { id: 'openScene', label: 'Abrir escena (.json)', category: 'Archivo' },
  { id: 'saveScene', label: 'Guardar / Exportar…', category: 'Archivo' },
  { id: 'capturePng', label: 'Guardar captura PNG', category: 'Archivo' },
  { id: 'cloudSync', label: 'Gestor en la nube', category: 'Archivo' },

  { id: 'undo', label: 'Deshacer', category: 'Edición' },
  { id: 'redo', label: 'Rehacer', category: 'Edición' },
  { id: 'duplicate', label: 'Duplicar selección', category: 'Edición' },
  { id: 'delete', label: 'Eliminar selección', category: 'Edición' },
  { id: 'groupSelected', label: 'Agrupar marcados', category: 'Edición' },
  { id: 'ungroupSelected', label: 'Desagrupar grupo', category: 'Edición' },
  { id: 'toggleLock', label: 'Poner / quitar candado', category: 'Edición' },
  { id: 'placeOnFloor', label: 'Apoyar en el piso (z=0)', category: 'Edición' },

  { id: 'viewPerspective', label: 'Vista Perspectiva', category: 'Cámara y Vista' },
  { id: 'viewTop', label: 'Vista Planta (superior)', category: 'Cámara y Vista' },
  { id: 'viewFront', label: 'Vista Frente', category: 'Cámara y Vista' },
  { id: 'viewLeft', label: 'Vista Lateral', category: 'Cámara y Vista' },
  { id: 'modeOrbit', label: 'Modo Órbita', category: 'Cámara y Vista' },
  { id: 'modeWalk', label: 'Modo Caminar', category: 'Cámara y Vista' },
  { id: 'modeFly', label: 'Modo Vuelo', category: 'Cámara y Vista' },
  { id: 'toggleTheme', label: 'Alternar tema Claro / Oscuro', category: 'Cámara y Vista' },
  { id: 'togglePanels', label: 'Ocultar / mostrar paneles', category: 'Cámara y Vista' },

  { id: 'toggleMeasure', label: 'Medir distancia (3D)', category: 'Herramientas' },
  { id: 'toggleMeasureFlat', label: 'Medir paralelo al piso', category: 'Herramientas' },
  { id: 'toggleMeasureCota', label: 'Cota de plano (arquitectura)', category: 'Herramientas' },
  { id: 'toggleMeasureAngle', label: 'Medir ángulo (3 puntos)', category: 'Herramientas' },
  { id: 'toggleSnap', label: 'Alternar salto de cuadrícula', category: 'Herramientas' },
  { id: 'toggleVertexSnap', label: 'Imán a vértices y aristas', category: 'Herramientas' },
  { id: 'openShortcuts', label: 'Configurar atajos de teclado', category: 'Herramientas' },
];

export const DEFAULT_SHORTCUTS: ShortcutMap = {
  newScene: 'Ctrl+Alt+N',
  openScene: 'Ctrl+O',
  saveScene: 'Ctrl+S',
  capturePng: 'Ctrl+Shift+P',
  cloudSync: 'Ctrl+Shift+S',

  undo: 'Ctrl+Z',
  redo: 'Ctrl+Y',
  duplicate: 'Ctrl+D',
  delete: 'Delete',
  groupSelected: 'Ctrl+G',
  ungroupSelected: 'Ctrl+Shift+G',
  toggleLock: 'Ctrl+L',
  placeOnFloor: 'F',

  viewPerspective: '1',
  viewTop: '2',
  viewFront: '3',
  viewLeft: '4',
  modeOrbit: '5',
  modeWalk: '6',
  modeFly: '7',
  toggleTheme: 'Ctrl+Shift+T',
  togglePanels: 'Tab',

  toggleMeasure: 'M',
  toggleMeasureFlat: 'Shift+M',
  toggleMeasureCota: 'C',
  toggleMeasureAngle: 'Alt+M',
  toggleSnap: 'G',
  toggleVertexSnap: 'V',
  openShortcuts: 'Ctrl+K',
};

const KEY_ALIASES: Record<string, string> = {
  ' ': 'Space',
  Spacebar: 'Space',
  Del: 'Delete',
  Esc: 'Escape',
  ArrowUp: 'ArrowUp',
  ArrowDown: 'ArrowDown',
  ArrowLeft: 'ArrowLeft',
  ArrowRight: 'ArrowRight',
};

export function normalizeKeyName(key: string): string | null {
  if (!key) return null;
  if (['Control', 'Shift', 'Alt', 'Meta', 'Dead', 'Unidentified'].includes(key)) {
    return null;
  }
  if (KEY_ALIASES[key]) return KEY_ALIASES[key];
  if (key.length === 1) return key.toUpperCase();
  return key.charAt(0).toUpperCase() + key.slice(1);
}

export function eventToCombo(e: KeyboardEvent): string | null {
  const key = normalizeKeyName(e.key);
  if (!key) return null;
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  parts.push(key);
  return parts.join('+');
}

export function matchesCombo(e: KeyboardEvent, combo: string): boolean {
  if (!combo) return false;
  const pressed = eventToCombo(e);
  if (!pressed) return false;
  // Also allow Backspace when Delete is bound for convenience
  if (combo === 'Delete' && pressed === 'Backspace') return true;
  return pressed.toLowerCase() === combo.toLowerCase();
}

export function formatComboDisplay(combo: string): string {
  if (!combo) return '—';
  return combo
    .split('+')
    .map((part) => {
      if (part === 'Delete') return 'Supr';
      if (part === 'Backspace') return 'Retroceso';
      if (part === 'Space') return 'Espacio';
      if (part === 'Shift') return 'Mayús';
      return part;
    })
    .join(' + ');
}

export type FloorGuideShape = 'rect' | 'circle';

export type FloorGuideBorderStyle = 'solid' | 'dashed';

export type FloorGuidePresetId =
  | 'quadrants'
  | 'city_block'
  | 'courtyard'
  | 'thirds'
  | 'rooms';

export interface FloorGuideZone {
  id: string;
  label: string;
  shape: FloorGuideShape;
  x: number; // center X (meters, user space)
  y: number; // center Y (meters, user space)
  width: number; // X width for rect, diameter for circle (meters)
  depth: number; // Y depth for rect (meters)
  rotationDeg: number; // degrees around vertical axis
  color: string; // hex color
  fillOpacity: number; // 0 .. 0.6
  borderStyle: FloorGuideBorderStyle;
  showCenter: boolean;
  showLabel: boolean;
  visible: boolean;
}

export interface FloorGuidesConfig {
  enabled: boolean;
  snapToZones: boolean;
  showInPlay: boolean;
  activePresetId: FloorGuidePresetId | null;
  zones: FloorGuideZone[];
}

export interface FloorGuidePresetDef {
  id: FloorGuidePresetId;
  label: string;
}

export const FLOOR_GUIDE_PRESETS: FloorGuidePresetDef[] = [
  { id: 'quadrants', label: 'Cuadrantes' },
  { id: 'city_block', label: 'Manzana' },
  { id: 'courtyard', label: 'Plaza' },
  { id: 'thirds', label: '3 franjas' },
  { id: 'rooms', label: 'Interiores' },
];

export const FLOOR_GUIDE_COLORS: string[] = [
  '#38bdf8', // sky
  '#22c55e', // green
  '#f59e0b', // amber
  '#a855f7', // purple
  '#ef4444', // red
  '#14b8a6', // teal
  '#ec4899', // pink
  '#64748b', // slate (roads/paths)
];

export const DEFAULT_FLOOR_GUIDES_CONFIG: FloorGuidesConfig = {
  enabled: false,
  snapToZones: true,
  showInPlay: false,
  activePresetId: null,
  zones: [],
};

function clampVal(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function createFloorGuideId(prefix = 'gz'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

export function cloneFloorGuideZone(src: Partial<FloorGuideZone>, idx = 0): FloorGuideZone {
  const shape: FloorGuideShape = src.shape === 'circle' ? 'circle' : 'rect';
  const borderStyle: FloorGuideBorderStyle = src.borderStyle === 'solid' ? 'solid' : 'dashed';
  const width = clampVal(
    typeof src.width === 'number' && Number.isFinite(src.width) ? src.width : 2,
    0.2,
    500
  );
  const depth =
    shape === 'circle'
      ? width
      : clampVal(
          typeof src.depth === 'number' && Number.isFinite(src.depth) ? src.depth : 2,
          0.2,
          500
        );
  const color =
    typeof src.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(src.color.trim())
      ? src.color.trim()
      : FLOOR_GUIDE_COLORS[idx % FLOOR_GUIDE_COLORS.length];

  return {
    id:
      typeof src.id === 'string' && src.id.trim()
        ? src.id.trim()
        : createFloorGuideId(),
    label:
      typeof src.label === 'string' && src.label.trim()
        ? src.label.trim().slice(0, 40)
        : `Zona ${idx + 1}`,
    shape,
    x: round2(typeof src.x === 'number' && Number.isFinite(src.x) ? src.x : 0),
    y: round2(typeof src.y === 'number' && Number.isFinite(src.y) ? src.y : 0),
    width: round2(width),
    depth: round2(depth),
    rotationDeg:
      typeof src.rotationDeg === 'number' && Number.isFinite(src.rotationDeg)
        ? round2(((src.rotationDeg % 360) + 360) % 360)
        : 0,
    color,
    fillOpacity: clampVal(
      typeof src.fillOpacity === 'number' && Number.isFinite(src.fillOpacity)
        ? src.fillOpacity
        : 0.18,
      0,
      0.6
    ),
    borderStyle,
    showCenter: src.showCenter !== false,
    showLabel: src.showLabel !== false,
    visible: src.visible !== false,
  };
}

export function cloneFloorGuidesConfig(
  src?: Partial<FloorGuidesConfig> | null
): FloorGuidesConfig {
  const s = src || {};
  const presetIds: FloorGuidePresetId[] = [
    'quadrants',
    'city_block',
    'courtyard',
    'thirds',
    'rooms',
  ];
  const activePresetId = presetIds.includes(s.activePresetId as FloorGuidePresetId)
    ? (s.activePresetId as FloorGuidePresetId)
    : null;
  const zones = Array.isArray(s.zones)
    ? s.zones.slice(0, 64).map((z, i) => cloneFloorGuideZone(z, i))
    : [];

  return {
    enabled: !!s.enabled,
    snapToZones: s.snapToZones !== false,
    showInPlay: !!s.showInPlay,
    activePresetId,
    zones,
  };
}

/**
 * Generates ready-to-use spatial floor zone guides automatically scaled
 * to the workspace dimensions (L x W in meters).
 */
export function generateFloorGuidePresetZones(
  preset: FloorGuidePresetId,
  L: number,
  W: number
): FloorGuideZone[] {
  const safeL = Math.max(1, L);
  const safeW = Math.max(1, W);
  const pad = Math.min(safeL, safeW) * 0.04;
  const make = (partial: Partial<FloorGuideZone>, idx: number): FloorGuideZone =>
    cloneFloorGuideZone(
      {
        id: createFloorGuideId(),
        fillOpacity: 0.17,
        borderStyle: 'dashed',
        showCenter: true,
        showLabel: true,
        visible: true,
        rotationDeg: 0,
        ...partial,
      },
      idx
    );

  switch (preset) {
    case 'quadrants': {
      const qw = Math.max(0.4, (safeL - pad * 3) / 2);
      const qd = Math.max(0.4, (safeW - pad * 3) / 2);
      const lx = pad + qw * 0.5;
      const rx = safeL - pad - qw * 0.5;
      const by = pad + qd * 0.5;
      const ty = safeW - pad - qd * 0.5;
      return [
        make({ label: 'Zona A', x: lx, y: by, width: qw, depth: qd, color: '#38bdf8' }, 0),
        make({ label: 'Zona B', x: rx, y: by, width: qw, depth: qd, color: '#22c55e' }, 1),
        make({ label: 'Zona C', x: lx, y: ty, width: qw, depth: qd, color: '#f59e0b' }, 2),
        make({ label: 'Zona D', x: rx, y: ty, width: qw, depth: qd, color: '#a855f7' }, 3),
      ];
    }
    case 'city_block': {
      const streetW = clampVal(Math.min(safeL, safeW) * 0.18, 0.6, 8);
      const lotW = Math.max(0.4, (safeL - streetW - pad * 2) / 2);
      const lotD = Math.max(0.4, (safeW - streetW - pad * 2) / 2);
      const lx = pad + lotW * 0.5;
      const rx = safeL - pad - lotW * 0.5;
      const by = pad + lotD * 0.5;
      const ty = safeW - pad - lotD * 0.5;
      return [
        make(
          {
            label: 'Calle X',
            x: safeL * 0.5,
            y: safeW * 0.5,
            width: safeL,
            depth: streetW,
            color: '#64748b',
            fillOpacity: 0.24,
            borderStyle: 'solid',
            showCenter: false,
            showLabel: false,
          },
          0
        ),
        make(
          {
            label: 'Calles',
            x: safeL * 0.5,
            y: safeW * 0.5,
            width: streetW,
            depth: safeW,
            color: '#64748b',
            fillOpacity: 0.24,
            borderStyle: 'solid',
            showCenter: false,
            showLabel: true,
          },
          1
        ),
        make({ label: 'Lote 1', x: lx, y: by, width: lotW, depth: lotD, color: '#38bdf8' }, 2),
        make({ label: 'Lote 2', x: rx, y: by, width: lotW, depth: lotD, color: '#22c55e' }, 3),
        make({ label: 'Lote 3', x: lx, y: ty, width: lotW, depth: lotD, color: '#f59e0b' }, 4),
        make({ label: 'Lote 4', x: rx, y: ty, width: lotW, depth: lotD, color: '#a855f7' }, 5),
      ];
    }
    case 'courtyard': {
      const diam = Math.max(0.8, Math.min(safeL, safeW) * 0.42);
      const cornerW = Math.max(0.4, safeL * 0.24);
      const cornerD = Math.max(0.4, safeW * 0.24);
      return [
        make(
          {
            label: 'Plaza central',
            shape: 'circle',
            x: safeL * 0.5,
            y: safeW * 0.5,
            width: diam,
            depth: diam,
            color: '#14b8a6',
            fillOpacity: 0.22,
          },
          0
        ),
        make(
          {
            label: 'Norte',
            x: safeL * 0.5,
            y: safeW - pad - cornerD * 0.5,
            width: Math.max(cornerW * 1.4, safeL * 0.36),
            depth: cornerD,
            color: '#38bdf8',
          },
          1
        ),
        make(
          {
            label: 'Sur',
            x: safeL * 0.5,
            y: pad + cornerD * 0.5,
            width: Math.max(cornerW * 1.4, safeL * 0.36),
            depth: cornerD,
            color: '#22c55e',
          },
          2
        ),
        make(
          {
            label: 'Oeste',
            x: pad + cornerW * 0.5,
            y: safeW * 0.5,
            width: cornerW,
            depth: Math.max(cornerD * 1.2, safeW * 0.34),
            color: '#f59e0b',
          },
          3
        ),
        make(
          {
            label: 'Este',
            x: safeL - pad - cornerW * 0.5,
            y: safeW * 0.5,
            width: cornerW,
            depth: Math.max(cornerD * 1.2, safeW * 0.34),
            color: '#a855f7',
          },
          4
        ),
      ];
    }
    case 'thirds': {
      const stripD = Math.max(0.4, (safeW - pad * 4) / 3);
      return [
        make(
          {
            label: 'Frente',
            x: safeL * 0.5,
            y: pad + stripD * 0.5,
            width: safeL - pad * 2,
            depth: stripD,
            color: '#38bdf8',
          },
          0
        ),
        make(
          {
            label: 'Centro',
            x: safeL * 0.5,
            y: safeW * 0.5,
            width: safeL - pad * 2,
            depth: stripD,
            color: '#22c55e',
          },
          1
        ),
        make(
          {
            label: 'Fondo',
            x: safeL * 0.5,
            y: safeW - pad - stripD * 0.5,
            width: safeL - pad * 2,
            depth: stripD,
            color: '#f59e0b',
          },
          2
        ),
      ];
    }
    case 'rooms': {
      const mainW = Math.max(0.4, safeL * 0.54 - pad);
      const sideW = Math.max(0.4, safeL * 0.46 - pad);
      const frontD = Math.max(0.4, safeW * 0.54 - pad);
      const backD = Math.max(0.4, safeW * 0.46 - pad);
      return [
        make(
          {
            label: 'Living',
            x: pad * 0.5 + mainW * 0.5,
            y: pad * 0.5 + frontD * 0.5,
            width: mainW,
            depth: frontD,
            color: '#38bdf8',
            borderStyle: 'solid',
          },
          0
        ),
        make(
          {
            label: 'Cocina',
            x: safeL - pad * 0.5 - sideW * 0.5,
            y: pad * 0.5 + frontD * 0.5,
            width: sideW,
            depth: frontD,
            color: '#f59e0b',
            borderStyle: 'solid',
          },
          1
        ),
        make(
          {
            label: 'Dormitorio',
            x: pad * 0.5 + mainW * 0.5,
            y: safeW - pad * 0.5 - backD * 0.5,
            width: mainW,
            depth: backD,
            color: '#a855f7',
            borderStyle: 'solid',
          },
          2
        ),
        make(
          {
            label: 'Baño',
            x: safeL - pad * 0.5 - sideW * 0.5,
            y: safeW - pad * 0.5 - backD * 0.5,
            width: sideW,
            depth: backD,
            color: '#14b8a6',
            borderStyle: 'solid',
          },
          3
        ),
      ];
    }
    default:
      return [];
  }
}

/**
 * Finds the nearest visible zone center within `threshold` meters for magnetic snapping.
 */
export function findNearestZoneCenterSnap(
  x: number,
  y: number,
  cfg: FloorGuidesConfig,
  threshold = 0.65
): FloorGuideZone | null {
  if (!cfg.enabled || !cfg.snapToZones || !cfg.zones.length) return null;
  let best: FloorGuideZone | null = null;
  let bestDist = threshold;
  for (const z of cfg.zones) {
    if (!z.visible || !z.showCenter) continue;
    const d = Math.hypot(x - z.x, y - z.y);
    if (d <= bestDist) {
      bestDist = d;
      best = z;
    }
  }
  return best;
}

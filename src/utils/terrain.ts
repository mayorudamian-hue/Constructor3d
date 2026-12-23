import type { PbrPresetId } from '../types/scene';

export type TerrainPresetId =
  | 'flat'
  | 'hills'
  | 'dunes'
  | 'mountains'
  | 'valley'
  | 'crater';

export type TerrainBrushMode =
  | 'none'
  | 'raise'
  | 'lower'
  | 'smooth'
  | 'flatten';

export interface TerrainConfig {
  enabled: boolean;
  preset: TerrainPresetId;
  amplitude: number; // meters
  frequency: number; // cycles scale
  phase: number; // radians
  rotationDeg: number; // degrees
  flatRadius: number; // meters around center kept flat
  segments: number; // visual mesh subdivisions per axis
  color: string; // empty = default floor tint
  pbrPreset: PbrPresetId | null;
  textureImageId: string | null;
  textureRepeat: number;
  sculptRes: number; // grid resolution per axis (e.g. 33)
  sculptOffsets?: number[]; // optional flat array (sculptRes * sculptRes)
}

export interface TerrainPresetDef {
  id: TerrainPresetId;
  label: string;
  amplitude: number;
  frequency: number;
  rotationDeg: number;
  flatRadius: number;
  suggestedColor: string;
  suggestedPbr: PbrPresetId | null;
}

export const DEFAULT_TERRAIN_SCULPT_RES = 33;

export const TERRAIN_PRESETS: TerrainPresetDef[] = [
  {
    id: 'flat',
    label: 'Plano',
    amplitude: 0,
    frequency: 1.0,
    rotationDeg: 0,
    flatRadius: 0,
    suggestedColor: '',
    suggestedPbr: null,
  },
  {
    id: 'hills',
    label: 'Colinas',
    amplitude: 2.0,
    frequency: 1.15,
    rotationDeg: 18,
    flatRadius: 0,
    suggestedColor: '#5c9a4d',
    suggestedPbr: 'grass',
  },
  {
    id: 'dunes',
    label: 'Dunas',
    amplitude: 1.8,
    frequency: 1.5,
    rotationDeg: 32,
    flatRadius: 0,
    suggestedColor: '#d9b87a',
    suggestedPbr: 'stone',
  },
  {
    id: 'mountains',
    label: 'Montañas',
    amplitude: 5.5,
    frequency: 1.35,
    rotationDeg: 12,
    flatRadius: 2.0,
    suggestedColor: '#7b8087',
    suggestedPbr: 'stone',
  },
  {
    id: 'valley',
    label: 'Valle',
    amplitude: 4.0,
    frequency: 1.0,
    rotationDeg: 0,
    flatRadius: 2.0,
    suggestedColor: '#669952',
    suggestedPbr: 'grass',
  },
  {
    id: 'crater',
    label: 'Cráter',
    amplitude: 3.4,
    frequency: 1.0,
    rotationDeg: 0,
    flatRadius: 0,
    suggestedColor: '#8d857b',
    suggestedPbr: 'stone',
  },
];

export const DEFAULT_TERRAIN_CONFIG: TerrainConfig = {
  enabled: false,
  preset: 'hills',
  amplitude: 2.0,
  frequency: 1.15,
  phase: 0,
  rotationDeg: 18,
  flatRadius: 0,
  segments: 32,
  color: '#5c9a4d',
  pbrPreset: 'grass',
  textureImageId: null,
  textureRepeat: 4,
  sculptRes: DEFAULT_TERRAIN_SCULPT_RES,
};

function clampVal(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (Math.abs(edge1 - edge0) < 1e-6) return x >= edge1 ? 1 : 0;
  const t = clampVal((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function getTerrainPresetDef(id: TerrainPresetId): TerrainPresetDef {
  return TERRAIN_PRESETS.find((p) => p.id === id) ?? TERRAIN_PRESETS[0];
}

export function cloneTerrainConfig(src?: Partial<TerrainConfig> | null): TerrainConfig {
  const s = src || {};
  const presetIds: TerrainPresetId[] = ['flat', 'hills', 'dunes', 'mountains', 'valley', 'crater'];
  const preset: TerrainPresetId = presetIds.includes(s.preset as TerrainPresetId)
    ? (s.preset as TerrainPresetId)
    : DEFAULT_TERRAIN_CONFIG.preset;
  const sculptRes = clampVal(
    Math.round(typeof s.sculptRes === 'number' && Number.isFinite(s.sculptRes) ? s.sculptRes : DEFAULT_TERRAIN_SCULPT_RES),
    17,
    65
  );
  const expectedLen = sculptRes * sculptRes;
  const hasOffsets =
    Array.isArray(s.sculptOffsets) &&
    s.sculptOffsets.length === expectedLen &&
    s.sculptOffsets.some((v) => typeof v === 'number' && Math.abs(v) > 1e-4);

  return {
    enabled: !!s.enabled,
    preset,
    amplitude: clampVal(
      typeof s.amplitude === 'number' && Number.isFinite(s.amplitude)
        ? s.amplitude
        : DEFAULT_TERRAIN_CONFIG.amplitude,
      0,
      24
    ),
    frequency: clampVal(
      typeof s.frequency === 'number' && Number.isFinite(s.frequency)
        ? s.frequency
        : DEFAULT_TERRAIN_CONFIG.frequency,
      0.1,
      4.0
    ),
    phase: clampVal(
      typeof s.phase === 'number' && Number.isFinite(s.phase)
        ? s.phase
        : 0,
      -Math.PI * 4,
      Math.PI * 4
    ),
    rotationDeg:
      typeof s.rotationDeg === 'number' && Number.isFinite(s.rotationDeg)
        ? ((s.rotationDeg % 360) + 360) % 360
        : DEFAULT_TERRAIN_CONFIG.rotationDeg,
    flatRadius: clampVal(
      typeof s.flatRadius === 'number' && Number.isFinite(s.flatRadius)
        ? s.flatRadius
        : 0,
      0,
      100
    ),
    segments: clampVal(
      Math.round(
        typeof s.segments === 'number' && Number.isFinite(s.segments)
          ? s.segments
          : DEFAULT_TERRAIN_CONFIG.segments
      ),
      16,
      96
    ),
    color: typeof s.color === 'string' ? s.color : DEFAULT_TERRAIN_CONFIG.color,
    pbrPreset: s.pbrPreset ?? null,
    textureImageId:
      typeof s.textureImageId === 'string' && s.textureImageId.trim()
        ? s.textureImageId
        : null,
    textureRepeat: clampVal(
      typeof s.textureRepeat === 'number' && Number.isFinite(s.textureRepeat)
        ? s.textureRepeat
        : DEFAULT_TERRAIN_CONFIG.textureRepeat,
      0.5,
      32
    ),
    sculptRes,
    ...(hasOffsets
      ? {
          sculptOffsets: (s.sculptOffsets as number[]).map((v) =>
            Number.isFinite(v) ? +v.toFixed(3) : 0
          ),
        }
      : {}),
  };
}

export function decodeSculptOffsets(cfg: TerrainConfig): Float32Array {
  const res = cfg.sculptRes || DEFAULT_TERRAIN_SCULPT_RES;
  const grid = new Float32Array(res * res);
  if (cfg.sculptOffsets && cfg.sculptOffsets.length === grid.length) {
    for (let i = 0; i < grid.length; i++) {
      const v = cfg.sculptOffsets[i];
      grid[i] = Number.isFinite(v) ? v : 0;
    }
  }
  return grid;
}

export function encodeSculptOffsets(grid: Float32Array): number[] | undefined {
  let hasAny = false;
  for (let i = 0; i < grid.length; i++) {
    if (Math.abs(grid[i]) > 1e-3) {
      hasAny = true;
      break;
    }
  }
  if (!hasAny) return undefined;
  const out = new Array<number>(grid.length);
  for (let i = 0; i < grid.length; i++) {
    const v = grid[i];
    out[i] = Math.abs(v) > 1e-3 ? +v.toFixed(3) : 0;
  }
  return out;
}

export function evaluateParametricTerrainHeight(
  x: number,
  y: number,
  L: number,
  W: number,
  cfg: TerrainConfig
): number {
  if (!cfg.enabled || cfg.preset === 'flat' || cfg.amplitude <= 1e-5) {
    return 0;
  }

  const cx = L * 0.5;
  const cy = W * 0.5;
  const dx = x - cx;
  const dy = y - cy;
  const span = Math.max(1, Math.max(L, W));
  const halfSpan = Math.max(0.5, Math.min(L, W) * 0.5);

  // Normalized coordinates [-1..1] rotated by rotationDeg
  const rad = (cfg.rotationDeg * Math.PI) / 180;
  const cosR = Math.cos(rad);
  const sinR = Math.sin(rad);
  const rx = (dx * cosR - dy * sinR) / (span * 0.5);
  const ry = (dx * sinR + dy * cosR) / (span * 0.5);

  const freq = cfg.frequency;
  const ph = cfg.phase;
  const distNorm = Math.hypot(dx / halfSpan, dy / halfSpan);
  const distM = Math.hypot(dx, dy);

  let h = 0;

  switch (cfg.preset) {
    case 'hills': {
      // Layered trigonometric waves with non-parallel directions to avoid tiling artifacts
      const w1 = Math.sin(rx * Math.PI * 1.4 * freq + ph);
      const w2 = Math.cos(ry * Math.PI * 1.25 * freq - ph * 0.7);
      const w3 = Math.sin((rx * 0.8 + ry * 0.6) * Math.PI * 2.1 * freq + ph * 0.45);
      const w4 = Math.cos((rx * 0.5 - ry * 0.86) * Math.PI * 2.6 * freq - ph * 0.35);
      const combined = (w1 * 0.38 + w2 * 0.32 + w3 * 0.18 + w4 * 0.12) * 0.5 + 0.5;
      h = combined * cfg.amplitude;
      break;
    }
    case 'dunes': {
      // Sharp-crested directional wind dunes using sin + abs(cos) warp
      const warp = Math.sin(ry * Math.PI * 1.15 * freq + ph * 0.5) * 0.42;
      const ridge1 = 1 - Math.abs(Math.sin((rx * 1.8 * freq + warp) * Math.PI + ph));
      const ridge2 = 0.5 + 0.5 * Math.cos((rx * 3.1 * freq - ry * 0.4) * Math.PI + ph * 0.8);
      h = (Math.pow(ridge1, 1.35) * 0.78 + ridge2 * 0.22) * cfg.amplitude;
      break;
    }
    case 'mountains': {
      // Ridge noise from trig harmonics + Gaussian peaks near corners/flanks
      const r1 = 1 - Math.abs(Math.sin((rx * 1.65 + ry * 0.35) * Math.PI * freq + ph));
      const r2 = 1 - Math.abs(Math.cos((ry * 1.5 - rx * 0.45) * Math.PI * freq - ph * 0.6));
      const r3 = 0.5 + 0.5 * Math.sin((rx - ry) * Math.PI * 3.2 * freq + ph * 1.1);
      const ridges = Math.pow(r1 * 0.55 + r2 * 0.45, 1.45) * 0.65 + r3 * 0.12;
      const peakA = Math.exp(-((rx + 0.45) ** 2 + (ry - 0.35) ** 2) * 5.2);
      const peakB = Math.exp(-((rx - 0.48) ** 2 + (ry + 0.4) ** 2) * 6.0) * 0.92;
      const peakC = Math.exp(-((rx + 0.1) ** 2 + (ry + 0.52) ** 2) * 8.0) * 0.7;
      h = (ridges * 0.55 + peakA * 0.75 + peakB * 0.68 + peakC * 0.52) * cfg.amplitude;
      break;
    }
    case 'valley': {
      // Smooth U-shaped canyon rising toward edges with gentle sinusoidal slope modulation
      const basin = smoothstep(0.18, 1.05, Math.abs(rx * 0.95));
      const rim = Math.pow(basin, 1.25);
      const mod =
        0.72 +
        0.16 * Math.sin(ry * Math.PI * 1.8 * freq + ph) +
        0.12 * Math.cos(rx * Math.PI * 2.5 * freq - ph * 0.5);
      h = rim * mod * cfg.amplitude;
      break;
    }
    case 'crater': {
      // Raised circular rim with depressed bowl inside + subtle trig roughness
      const ring = Math.exp(-((distNorm - 0.62) ** 2) / 0.045);
      const bowl = Math.exp(-(distNorm ** 2) / 0.18) * 0.35;
      const micro =
        (Math.sin(rx * Math.PI * 3.0 * freq + ph) *
          Math.cos(ry * Math.PI * 3.0 * freq - ph)) *
        0.08;
      h = (ring * 1.0 - bowl + micro) * cfg.amplitude;
      break;
    }
    default:
      h = 0;
  }

  // Optional smooth flat build zone around center
  if (cfg.flatRadius > 0.05) {
    const feather = Math.max(1.2, cfg.flatRadius * 0.45);
    const mask = smoothstep(cfg.flatRadius, cfg.flatRadius + feather, distM);
    h *= mask;
  }

  return clampVal(h, -6, 28);
}

export function sampleSculptGridBilinear(
  x: number,
  y: number,
  L: number,
  W: number,
  sculptGrid: Float32Array | null | undefined,
  res: number
): number {
  if (!sculptGrid || res < 2 || sculptGrid.length !== res * res) return 0;
  const u = clampVal(x / Math.max(1e-5, L), 0, 1) * (res - 1);
  const v = clampVal(y / Math.max(1e-5, W), 0, 1) * (res - 1);
  const i0 = Math.floor(u);
  const j0 = Math.floor(v);
  const i1 = Math.min(res - 1, i0 + 1);
  const j1 = Math.min(res - 1, j0 + 1);
  const fu = u - i0;
  const fv = v - j0;

  const h00 = sculptGrid[j0 * res + i0];
  const h10 = sculptGrid[j0 * res + i1];
  const h01 = sculptGrid[j1 * res + i0];
  const h11 = sculptGrid[j1 * res + i1];

  const hx0 = h00 + (h10 - h00) * fu;
  const hx1 = h01 + (h11 - h01) * fu;
  return hx0 + (hx1 - hx0) * fv;
}

export function sampleTerrainHeight(
  x: number,
  y: number,
  L: number,
  W: number,
  cfg: TerrainConfig,
  sculptGrid?: Float32Array | null
): number {
  if (!cfg.enabled) return 0;
  const base = evaluateParametricTerrainHeight(x, y, L, W, cfg);
  const sculpt = sampleSculptGridBilinear(x, y, L, W, sculptGrid, cfg.sculptRes);
  return clampVal(base + sculpt, -6, 28);
}

export function getTerrainHeightBounds(
  L: number,
  W: number,
  cfg: TerrainConfig,
  sculptGrid?: Float32Array | null
): { minY: number; maxY: number } {
  if (!cfg.enabled) return { minY: 0, maxY: 0 };
  let minY = Infinity;
  let maxY = -Infinity;
  const steps = 16;
  for (let j = 0; j <= steps; j++) {
    const y = (j / steps) * W;
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * L;
      const h = sampleTerrainHeight(x, y, L, W, cfg, sculptGrid);
      if (h < minY) minY = h;
      if (h > maxY) maxY = h;
    }
  }
  if (!Number.isFinite(minY)) minY = 0;
  if (!Number.isFinite(maxY)) maxY = 0;
  return { minY, maxY };
}

/**
 * Applies a smooth cosine-falloff sculpting brush stroke directly onto the
 * sculpt delta grid (so manual strokes layer non-destructively over trig waves).
 */
export function applyTerrainBrushStroke(
  sculptGrid: Float32Array,
  res: number,
  hitX: number,
  hitY: number,
  L: number,
  W: number,
  cfg: TerrainConfig,
  mode: TerrainBrushMode,
  radius: number,
  strength: number,
  flattenTargetHeight?: number
): boolean {
  if (mode === 'none' || res < 2 || sculptGrid.length !== res * res) return false;
  const r = Math.max(0.25, radius);
  const s = clampVal(strength, 0.05, 1.0);
  const cellW = L / (res - 1);
  const cellH = W / (res - 1);

  const minI = Math.max(0, Math.floor((hitX - r) / Math.max(1e-5, cellW)));
  const maxI = Math.min(res - 1, Math.ceil((hitX + r) / Math.max(1e-5, cellW)));
  const minJ = Math.max(0, Math.floor((hitY - r) / Math.max(1e-5, cellH)));
  const maxJ = Math.min(res - 1, Math.ceil((hitY + r) / Math.max(1e-5, cellH)));

  let changed = false;

  if (mode === 'smooth') {
    const temp = new Float32Array(sculptGrid.length);
    temp.set(sculptGrid);
    for (let j = minJ; j <= maxJ; j++) {
      const wy = j * cellH;
      for (let i = minI; i <= maxI; i++) {
        const wx = i * cellW;
        const d = Math.hypot(wx - hitX, wy - hitY);
        if (d > r) continue;
        // Trigonometric cosine falloff for silky sculpting transitions
        const w = 0.5 * (1 + Math.cos((Math.PI * d) / r)) * s * 0.45;
        let sum = 0;
        let cnt = 0;
        for (let dj = -1; dj <= 1; dj++) {
          const nj = j + dj;
          if (nj < 0 || nj >= res) continue;
          for (let di = -1; di <= 1; di++) {
            const ni = i + di;
            if (ni < 0 || ni >= res) continue;
            const nx = ni * cellW;
            const ny = nj * cellH;
            sum += evaluateParametricTerrainHeight(nx, ny, L, W, cfg) + temp[nj * res + ni];
            cnt++;
          }
        }
        const curBase = evaluateParametricTerrainHeight(wx, wy, L, W, cfg);
        const curTotal = curBase + temp[j * res + i];
        const avgTotal = cnt > 0 ? sum / cnt : curTotal;
        sculptGrid[j * res + i] = clampVal(
          temp[j * res + i] + (avgTotal - curTotal) * w,
          -12,
          24
        );
        changed = true;
      }
    }
    return changed;
  }

  for (let j = minJ; j <= maxJ; j++) {
    const wy = j * cellH;
    for (let i = minI; i <= maxI; i++) {
      const wx = i * cellW;
      const d = Math.hypot(wx - hitX, wy - hitY);
      if (d > r) continue;
      const falloff = 0.5 * (1 + Math.cos((Math.PI * d) / r));
      const idx = j * res + i;

      if (mode === 'raise') {
        sculptGrid[idx] = clampVal(sculptGrid[idx] + falloff * s * 0.22, -12, 24);
        changed = true;
      } else if (mode === 'lower') {
        sculptGrid[idx] = clampVal(sculptGrid[idx] - falloff * s * 0.22, -12, 24);
        changed = true;
      } else if (mode === 'flatten') {
        const target = flattenTargetHeight ?? 0;
        const base = evaluateParametricTerrainHeight(wx, wy, L, W, cfg);
        const desiredDelta = target - base;
        const blend = clampVal(falloff * s * 0.35, 0, 1);
        sculptGrid[idx] = clampVal(
          sculptGrid[idx] + (desiredDelta - sculptGrid[idx]) * blend,
          -12,
          24
        );
        changed = true;
      }
    }
  }

  return changed;
}

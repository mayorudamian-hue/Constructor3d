import type { PbrMaterialConfig, PbrPresetId, PbrTextureSlot } from '../types/scene';

export interface PbrPresetDefinition {
  id: PbrPresetId;
  label: string;
  swatch: string;
  defaultColor: string;
  metalness: number;
  roughness: number;
  normalScale: number;
  repeat: number;
  sheen?: number;
  sheenColor?: string;
  clearcoat?: number;
}

export const SKIN_TONES: { id: string; label: string; color: string }[] = [
  { id: 'porcelain', label: 'Porcelana', color: '#ffdbac' },
  { id: 'light', label: 'Claro', color: '#f1c27d' },
  { id: 'medium', label: 'Medio', color: '#e0ac69' },
  { id: 'tan', label: 'Trigueño', color: '#c68642' },
  { id: 'brown', label: 'Moreno', color: '#8d5524' },
  { id: 'deep', label: 'Oscuro', color: '#5c3317' },
];

export const PBR_PRESETS: PbrPresetDefinition[] = [
  {
    id: 'skin',
    label: 'Piel humana',
    swatch: '#f1c27d',
    defaultColor: '#f1c27d',
    metalness: 0,
    roughness: 0.52,
    normalScale: 0.75,
    repeat: 2,
    sheen: 0.55,
    sheenColor: '#ffb7a3',
    clearcoat: 0.14,
  },
  {
    id: 'metal',
    label: 'Metal',
    swatch: '#94a3b8',
    defaultColor: '#cbd5e1',
    metalness: 0.92,
    roughness: 0.3,
    normalScale: 0.85,
    repeat: 2,
    sheen: 0,
    clearcoat: 0,
  },
  {
    id: 'wood',
    label: 'Madera',
    swatch: '#b47b48',
    defaultColor: '#b47b48',
    metalness: 0,
    roughness: 0.68,
    normalScale: 1.05,
    repeat: 2,
    sheen: 0,
    clearcoat: 0.08,
  },
  {
    id: 'stone',
    label: 'Piedra',
    swatch: '#78716c',
    defaultColor: '#9ca3af',
    metalness: 0,
    roughness: 0.86,
    normalScale: 1.35,
    repeat: 2,
    sheen: 0,
    clearcoat: 0,
  },
  {
    id: 'plastic',
    label: 'Plástico',
    swatch: '#38bdf8',
    defaultColor: '#38bdf8',
    metalness: 0,
    roughness: 0.32,
    normalScale: 0.45,
    repeat: 3,
    sheen: 0,
    clearcoat: 0.38,
  },
  {
    id: 'fabric',
    label: 'Tela',
    swatch: '#6366f1',
    defaultColor: '#6366f1',
    metalness: 0,
    roughness: 0.88,
    normalScale: 1.1,
    repeat: 4,
    sheen: 0.75,
    sheenColor: '#e2e8f0',
    clearcoat: 0,
  },
  {
    id: 'grass',
    label: 'Pasto',
    swatch: '#4ade80',
    defaultColor: '#4ade80',
    metalness: 0,
    roughness: 0.8,
    normalScale: 1.45,
    repeat: 3,
    sheen: 0.35,
    sheenColor: '#bbf7d0',
    clearcoat: 0,
  },
  {
    id: 'foliage',
    label: 'Hojas',
    swatch: '#16a34a',
    defaultColor: '#16a34a',
    metalness: 0,
    roughness: 0.64,
    normalScale: 1.55,
    repeat: 2,
    sheen: 0.25,
    sheenColor: '#86efac',
    clearcoat: 0.1,
  },
];

export const PBR_TEXTURE_SLOTS: {
  slot: PbrTextureSlot;
  label: string;
  hint: string;
}[] = [
  { slot: 'albedoMap', label: 'Color (Albedo)', hint: 'Mapa de color base' },
  { slot: 'normalMap', label: 'Normal', hint: 'Relieve y poros/detalles' },
  { slot: 'roughnessMap', label: 'Roughness', hint: 'Mapa de rugosidad / brillo' },
  { slot: 'metalnessMap', label: 'Metalness', hint: 'Zonas metálicas vs no metálicas' },
  { slot: 'aoMap', label: 'AO', hint: 'Oclusión ambiental (sombras suaves)' },
];

export function getPbrPresetDef(id: PbrPresetId | null | undefined): PbrPresetDefinition | null {
  if (!id) return null;
  return PBR_PRESETS.find((p) => p.id === id) || null;
}

export function clonePbrConfig(
  pbr: PbrMaterialConfig | null | undefined
): PbrMaterialConfig | null {
  if (!pbr) return null;
  return {
    ...(pbr.preset !== undefined ? { preset: pbr.preset } : {}),
    ...(pbr.metalness !== undefined ? { metalness: pbr.metalness } : {}),
    ...(pbr.roughness !== undefined ? { roughness: pbr.roughness } : {}),
    ...(pbr.normalScale !== undefined ? { normalScale: pbr.normalScale } : {}),
    ...(pbr.repeat !== undefined ? { repeat: pbr.repeat } : {}),
    ...(pbr.albedoMap !== undefined ? { albedoMap: pbr.albedoMap } : {}),
    ...(pbr.normalMap !== undefined ? { normalMap: pbr.normalMap } : {}),
    ...(pbr.roughnessMap !== undefined ? { roughnessMap: pbr.roughnessMap } : {}),
    ...(pbr.metalnessMap !== undefined ? { metalnessMap: pbr.metalnessMap } : {}),
    ...(pbr.aoMap !== undefined ? { aoMap: pbr.aoMap } : {}),
    ...(pbr.skinTone !== undefined ? { skinTone: pbr.skinTone } : {}),
    ...(pbr.sheen !== undefined ? { sheen: pbr.sheen } : {}),
    ...(pbr.sheenColor !== undefined ? { sheenColor: pbr.sheenColor } : {}),
    ...(pbr.clearcoat !== undefined ? { clearcoat: pbr.clearcoat } : {}),
  };
}

export function hasActivePbrConfig(pbr: PbrMaterialConfig | null | undefined): boolean {
  if (!pbr) return false;
  return !!(
    pbr.preset ||
    pbr.albedoMap ||
    pbr.normalMap ||
    pbr.roughnessMap ||
    pbr.metalnessMap ||
    pbr.aoMap ||
    (typeof pbr.metalness === 'number' && pbr.metalness > 0.005) ||
    typeof pbr.roughness === 'number' ||
    (typeof pbr.sheen === 'number' && pbr.sheen > 0.005) ||
    (typeof pbr.clearcoat === 'number' && pbr.clearcoat > 0.005)
  );
}

export interface ProceduralPbrCanvases {
  albedoCanvas: HTMLCanvasElement;
  normalCanvas: HTMLCanvasElement;
  roughnessCanvas: HTMLCanvasElement;
  aoCanvas?: HTMLCanvasElement;
}

const proceduralCache = new Map<PbrPresetId, ProceduralPbrCanvases>();

function hash2D(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

function tileableValueNoise(
  u: number,
  v: number,
  period: number,
  seed: number
): number {
  const fx = u * period;
  const fy = v * period;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const n00 = hash2D(x0, y0, period, seed);
  const n10 = hash2D(x0 + 1, y0, period, seed);
  const n01 = hash2D(x0, y0 + 1, period, seed);
  const n11 = hash2D(x0 + 1, y0 + 1, period, seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function tileableFbm(
  u: number,
  v: number,
  basePeriod: number,
  octaves: number,
  seed: number
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += tileableValueNoise(u, v, p, seed + o * 31) * amp;
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / norm;
}

function buildNormalCanvasFromHeight(
  heightField: Float32Array,
  size: number,
  strength: number
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const out = img.data;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const hL = heightField[y * size + xm];
      const hR = heightField[y * size + xp];
      const hD = heightField[ym * size + x];
      const hU = heightField[yp * size + x];

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      out[idx] = Math.round(((dx * invLen) * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round(((dy * invLen) * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round(((dz * invLen) * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/**
 * Generates seamless 256x256 procedural PBR canvas maps (Albedo, Normal, Roughness, optional AO)
 * cached per preset so material tint (`material.color`) blends naturally on top.
 */
export function getProceduralPbrCanvases(
  preset: PbrPresetId
): ProceduralPbrCanvases {
  const cached = proceduralCache.get(preset);
  if (cached) return cached;

  const size = 256;
  const height = new Float32Array(size * size);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  let aoCanvas: HTMLCanvasElement | undefined;
  let aoImg: ImageData | null = null;
  let aoCtx: CanvasRenderingContext2D | null = null;
  let normalStrength = 2.4;
  if (preset === 'grass' || preset === 'foliage') {
    const hCanvas = document.createElement('canvas');
    hCanvas.width = size;
    hCanvas.height = size;
    const hCtx = hCanvas.getContext('2d')!;

    aoCanvas = document.createElement('canvas');
    aoCanvas.width = size;
    aoCanvas.height = size;
    aoCtx = aoCanvas.getContext('2d')!;

    if (preset === 'grass') {
      aCtx.fillStyle = 'rgb(162, 186, 152)';
      aCtx.fillRect(0, 0, size, size);
      hCtx.fillStyle = 'rgb(60, 60, 60)';
      hCtx.fillRect(0, 0, size, size);
      rCtx.fillStyle = 'rgb(235, 235, 235)';
      rCtx.fillRect(0, 0, size, size);
      aoCtx.fillStyle = 'rgb(145, 145, 145)';
      aoCtx.fillRect(0, 0, size, size);

      let seed = 4242;
      const nextRand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let i = 0; i < 65; i++) {
        const px = nextRand() * size;
        const py = nextRand() * size;
        const r = 14 + nextRand() * 24;
        const shade = 145 + Math.round(nextRand() * 50);
        for (let ox = -size; ox <= size; ox += size) {
          for (let oy = -size; oy <= size; oy += size) {
            const grad = aCtx.createRadialGradient(px + ox, py + oy, 1, px + ox, py + oy, r);
            grad.addColorStop(0, `rgba(${shade - 10}, ${shade + 16}, ${shade - 14}, 0.36)`);
            grad.addColorStop(1, 'rgba(162, 186, 152, 0)');
            aCtx.fillStyle = grad;
            aCtx.beginPath();
            aCtx.arc(px + ox, py + oy, r, 0, Math.PI * 2);
            aCtx.fill();
          }
        }
      }

      const bladeCount = 1350;
      for (let i = 0; i < bladeCount; i++) {
        const bx = nextRand() * size;
        const by = nextRand() * size;
        const len = 11 + nextRand() * 17;
        const lean = (0.3 + nextRand() * 0.65) * (nextRand() < 0.86 ? 1 : -0.45);
        const tipX = bx + lean * len * 0.52;
        const tipY = by - len;
        const ctrlX = bx + lean * len * 0.16;
        const ctrlY = by - len * 0.55;
        const w = 1.1 + nextRand() * 1.6;

        const layer = i / bladeCount;
        const baseVal = Math.round(115 + layer * 48 + nextRand() * 20);
        const tipVal = Math.round(188 + layer * 62 + nextRand() * 12);
        const hTip = Math.round(145 + layer * 105);
        const rTip = Math.round(195 - layer * 28);
        const aoTip = Math.round(195 + layer * 60);

        for (let ox = -size; ox <= size; ox += size) {
          for (let oy = -size; oy <= size; oy += size) {
            const sx = bx + ox;
            const sy = by + oy;
            const ex = tipX + ox;
            const ey = tipY + oy;
            const cx = ctrlX + ox;
            const cy = ctrlY + oy;
            if (
              Math.max(sx, ex) < -8 ||
              Math.min(sx, ex) > size + 8 ||
              Math.max(sy, ey) < -8 ||
              Math.min(sy, ey) > size + 8
            ) {
              continue;
            }

            const cGrad = aCtx.createLinearGradient(sx, sy, ex, ey);
            cGrad.addColorStop(0, `rgb(${Math.round(baseVal * 0.88)}, ${baseVal}, ${Math.round(baseVal * 0.8)})`);
            cGrad.addColorStop(1, `rgb(${Math.min(255, Math.round(tipVal * 0.96))}, ${Math.min(255, tipVal)}, ${Math.min(255, Math.round(tipVal * 0.8))})`);
            aCtx.strokeStyle = cGrad;
            aCtx.lineWidth = w;
            aCtx.lineCap = 'round';
            aCtx.beginPath();
            aCtx.moveTo(sx, sy);
            aCtx.quadraticCurveTo(cx, cy, ex, ey);
            aCtx.stroke();

            const hGrad = hCtx.createLinearGradient(sx, sy, ex, ey);
            hGrad.addColorStop(0, 'rgb(70, 70, 70)');
            hGrad.addColorStop(1, `rgb(${hTip}, ${hTip}, ${hTip})`);
            hCtx.strokeStyle = hGrad;
            hCtx.lineWidth = w + 0.3;
            hCtx.lineCap = 'round';
            hCtx.beginPath();
            hCtx.moveTo(sx, sy);
            hCtx.quadraticCurveTo(cx, cy, ex, ey);
            hCtx.stroke();

            rCtx.strokeStyle = `rgb(${rTip}, ${rTip}, ${rTip})`;
            rCtx.lineWidth = w;
            rCtx.lineCap = 'round';
            rCtx.beginPath();
            rCtx.moveTo(sx, sy);
            rCtx.quadraticCurveTo(cx, cy, ex, ey);
            rCtx.stroke();

            const aoGrad = aoCtx.createLinearGradient(sx, sy, ex, ey);
            aoGrad.addColorStop(0, 'rgb(135, 135, 135)');
            aoGrad.addColorStop(1, `rgb(${aoTip}, ${aoTip}, ${aoTip})`);
            aoCtx.strokeStyle = aoGrad;
            aoCtx.lineWidth = w;
            aoCtx.lineCap = 'round';
            aoCtx.beginPath();
            aoCtx.moveTo(sx, sy);
            aoCtx.quadraticCurveTo(cx, cy, ex, ey);
            aoCtx.stroke();
          }
        }
      }
      normalStrength = 3.2;
    } else {
      aCtx.fillStyle = 'rgb(96, 118, 92)';
      aCtx.fillRect(0, 0, size, size);
      hCtx.fillStyle = 'rgb(40, 40, 40)';
      hCtx.fillRect(0, 0, size, size);
      rCtx.fillStyle = 'rgb(228, 228, 228)';
      rCtx.fillRect(0, 0, size, size);
      aoCtx.fillStyle = 'rgb(115, 115, 115)';
      aoCtx.fillRect(0, 0, size, size);

      let seed = 8191;
      const nextRand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      const leafCount = 340;
      for (let i = 0; i < leafCount; i++) {
        const lx = nextRand() * size;
        const ly = nextRand() * size;
        const ang = nextRand() * Math.PI * 2;
        const len = 11 + nextRand() * 14;
        const wid = len * (0.42 + nextRand() * 0.22);

        const depth = i / leafCount;
        const gCol = Math.round(138 + depth * 110 + nextRand() * 12);
        const rCol = Math.round(gCol * (0.88 + depth * 0.08));
        const bCol = Math.round(gCol * 0.74);
        const hVal = Math.round(75 + depth * 172);
        const rVal = Math.round(210 - depth * 55);
        const aoVal = Math.round(140 + depth * 112);
        const veinCol = `rgba(${Math.min(255, rCol + 28)}, ${Math.min(255, gCol + 30)}, ${Math.min(255, bCol + 18)}, 0.58)`;
        const edgeCol = `rgba(${Math.max(30, rCol - 42)}, ${Math.max(40, gCol - 45)}, ${Math.max(25, bCol - 38)}, 0.5)`;

        for (let ox = -size; ox <= size; ox += size) {
          for (let oy = -size; oy <= size; oy += size) {
            const cx = lx + ox;
            const cy = ly + oy;
            if (cx < -len - 6 || cx > size + len + 6 || cy < -len - 6 || cy > size + len + 6) {
              continue;
            }

            aCtx.save();
            aCtx.translate(cx, cy);
            aCtx.rotate(ang);
            aCtx.beginPath();
            aCtx.moveTo(-len * 0.5, 0);
            aCtx.quadraticCurveTo(0, -wid, len * 0.5, 0);
            aCtx.quadraticCurveTo(0, wid, -len * 0.5, 0);
            aCtx.closePath();

            const lGrad = aCtx.createLinearGradient(-len * 0.5, -wid * 0.5, len * 0.5, wid * 0.5);
            lGrad.addColorStop(0, `rgb(${Math.max(45, rCol - 20)}, ${Math.max(60, gCol - 18)}, ${Math.max(35, bCol - 16)})`);
            lGrad.addColorStop(1, `rgb(${Math.min(255, rCol + 16)}, ${Math.min(255, gCol + 18)}, ${Math.min(255, bCol + 12)})`);
            aCtx.fillStyle = lGrad;
            aCtx.fill();
            aCtx.lineWidth = 0.85;
            aCtx.strokeStyle = edgeCol;
            aCtx.stroke();

            aCtx.beginPath();
            aCtx.moveTo(-len * 0.42, 0);
            aCtx.lineTo(len * 0.4, 0);
            aCtx.strokeStyle = veinCol;
            aCtx.lineWidth = 0.9;
            aCtx.stroke();
            aCtx.restore();

            hCtx.save();
            hCtx.translate(cx, cy);
            hCtx.rotate(ang);
            hCtx.beginPath();
            hCtx.moveTo(-len * 0.5, 0);
            hCtx.quadraticCurveTo(0, -wid, len * 0.5, 0);
            hCtx.quadraticCurveTo(0, wid, -len * 0.5, 0);
            hCtx.closePath();
            hCtx.fillStyle = `rgb(${hVal}, ${hVal}, ${hVal})`;
            hCtx.fill();
            hCtx.strokeStyle = `rgb(${Math.max(20, hVal - 45)}, ${Math.max(20, hVal - 45)}, ${Math.max(20, hVal - 45)})`;
            hCtx.lineWidth = 1;
            hCtx.stroke();
            hCtx.restore();

            rCtx.save();
            rCtx.translate(cx, cy);
            rCtx.rotate(ang);
            rCtx.beginPath();
            rCtx.moveTo(-len * 0.5, 0);
            rCtx.quadraticCurveTo(0, -wid, len * 0.5, 0);
            rCtx.quadraticCurveTo(0, wid, -len * 0.5, 0);
            rCtx.closePath();
            rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
            rCtx.fill();
            rCtx.restore();

            aoCtx.save();
            aoCtx.translate(cx, cy);
            aoCtx.rotate(ang);
            aoCtx.beginPath();
            aoCtx.moveTo(-len * 0.5, 0);
            aoCtx.quadraticCurveTo(0, -wid, len * 0.5, 0);
            aoCtx.quadraticCurveTo(0, wid, -len * 0.5, 0);
            aoCtx.closePath();
            aoCtx.fillStyle = `rgb(${aoVal}, ${aoVal}, ${aoVal})`;
            aoCtx.fill();
            aoCtx.restore();
          }
        }
      }
      normalStrength = 3.6;
    }

    const hData = hCtx.getImageData(0, 0, size, size).data;
    for (let i = 0; i < size * size; i++) {
      height[i] = hData[i * 4] / 255;
    }
    const normalCanvas = buildNormalCanvasFromHeight(height, size, normalStrength);
    const result: ProceduralPbrCanvases = {
      albedoCanvas,
      normalCanvas,
      roughnessCanvas: roughCanvas,
      aoCanvas,
    };
    proceduralCache.set(preset, result);
    return result;
  }

  if (preset === 'stone' || preset === 'fabric') {
    aoCanvas = document.createElement('canvas');
    aoCanvas.width = size;
    aoCanvas.height = size;
    aoCtx = aoCanvas.getContext('2d')!;
    aoImg = aoCtx.createImageData(size, size);
  }

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p4 = idx * 4;

      let h = 0.5;
      let ar = 255;
      let ag = 255;
      let ab = 255;
      let rough = 128;
      let ao = 255;

      if (preset === 'skin') {
        // Organic dermis micro-pores + gentle capillary warmth + fine skin lines
        normalStrength = 2.1;
        const broad = tileableFbm(u, v, 4, 3, 11);
        const micro = tileableFbm(u, v, 24, 3, 47);
        const poreCell = tileableValueNoise(u, v, 36, 93);
        const creaseA = Math.sin((u * 14 + v * 9 + broad * 1.4) * Math.PI * 2);
        const creaseB = Math.sin((u * 11 - v * 15 + broad * 1.2) * Math.PI * 2);
        const porePit = Math.pow(Math.max(0, 1 - Math.abs(poreCell - 0.5) * 3.8), 2.2);

        h = 0.58 + (micro - 0.5) * 0.24 + (creaseA * creaseB) * 0.08 - porePit * 0.34;

        // Subtle rosy warm capillary variation on near-white base so any skin tone tints cleanly
        const warmth = (broad - 0.5) * 16;
        ar = Math.min(255, Math.max(222, Math.round(252 + warmth * 0.4 - porePit * 11)));
        ag = Math.min(255, Math.max(212, Math.round(244 - Math.abs(warmth) * 0.55 - porePit * 14)));
        ab = Math.min(255, Math.max(206, Math.round(240 - warmth * 0.6 - porePit * 15)));

        // Pores slightly less glossy, ridges slightly satin
        rough = Math.min(255, Math.max(150, Math.round(205 + (micro - 0.5) * 30 + porePit * 28)));
      } else if (preset === 'metal') {
        normalStrength = 1.9;
        const streak = tileableFbm(u * 0.25, v, 16, 4, 21);
        const micro = tileableValueNoise(u, v, 48, 73);
        h = 0.5 + (streak - 0.5) * 0.65 + (micro - 0.5) * 0.15;
        const lum = Math.round(224 + (streak - 0.5) * 46);
        ar = lum;
        ag = lum;
        ab = Math.min(255, lum + 3);
        rough = Math.round(180 + (1 - streak) * 58);
      } else if (preset === 'wood') {
        normalStrength = 2.6;
        const warp = tileableFbm(u, v, 4, 3, 55) * 0.35;
        const ringPhase = (u * 7 + warp * 4) * Math.PI * 2;
        const rings = 0.5 + 0.5 * Math.sin(ringPhase);
        const fiber = tileableValueNoise(u, v * 0.25, 32, 81);
        const grain = rings * 0.65 + fiber * 0.35;
        h = 0.35 + grain * 0.65;
        ar = Math.round(202 + grain * 50);
        ag = Math.round(186 + grain * 54);
        ab = Math.round(166 + grain * 54);
        rough = Math.round(200 + (1 - grain) * 45);
      } else if (preset === 'stone') {
        normalStrength = 3.6;
        const coarse = tileableFbm(u, v, 6, 4, 105);
        const grit = tileableFbm(u, v, 24, 3, 211);
        const crackWave = Math.abs(Math.sin((u * 4 + v * 3 + coarse * 2.1) * Math.PI * 2));
        const crack = crackWave < 0.08 ? (0.08 - crackWave) * 7 : 0;
        h = coarse * 0.65 + grit * 0.35 - crack * 0.4;
        const lum = Math.max(145, Math.min(252, Math.round(188 + (coarse - 0.5) * 70 + (grit - 0.5) * 32 - crack * 55)));
        ar = lum;
        ag = Math.max(140, lum - 2);
        ab = Math.max(135, lum - 5);
        rough = Math.min(255, Math.round(212 + (1 - coarse) * 38));
        ao = Math.max(135, Math.round(230 - crack * 75 + (coarse - 0.5) * 35));
      } else if (preset === 'plastic') {
        normalStrength = 1.2;
        const stipple = tileableValueNoise(u, v, 44, 303);
        h = 0.5 + (stipple - 0.5) * 0.22;
        const lum = Math.round(248 + (stipple - 0.5) * 10);
        ar = lum;
        ag = lum;
        ab = lum;
        rough = Math.round(220 + (stipple - 0.5) * 28);
      } else if (preset === 'fabric') {
        normalStrength = 3.0;
        const warpThread = 0.5 + 0.5 * Math.sin(u * 36 * Math.PI * 2);
        const weftThread = 0.5 + 0.5 * Math.sin(v * 36 * Math.PI * 2);
        const cellX = Math.floor(u * 36) % 2;
        const cellY = Math.floor(v * 36) % 2;
        const weave = (cellX ^ cellY) === 0 ? warpThread : weftThread;
        const fuzz = tileableValueNoise(u, v, 20, 409);
        h = weave * 0.72 + fuzz * 0.28;
        const lum = Math.round(206 + h * 46);
        ar = lum;
        ag = lum;
        ab = lum;
        rough = Math.round(215 + (1 - weave) * 36);
        ao = Math.round(185 + weave * 68);
      }

      height[idx] = h;
      aImg.data[p4] = ar;
      aImg.data[p4 + 1] = ag;
      aImg.data[p4 + 2] = ab;
      aImg.data[p4 + 3] = 255;

      rImg.data[p4] = rough;
      rImg.data[p4 + 1] = rough;
      rImg.data[p4 + 2] = rough;
      rImg.data[p4 + 3] = 255;

      if (aoImg) {
        aoImg.data[p4] = ao;
        aoImg.data[p4 + 1] = ao;
        aoImg.data[p4 + 2] = ao;
        aoImg.data[p4 + 3] = 255;
      }
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  if (aoCtx && aoImg) aoCtx.putImageData(aoImg, 0, 0);

  const normalCanvas = buildNormalCanvasFromHeight(height, size, normalStrength);
  const result: ProceduralPbrCanvases = {
    albedoCanvas,
    normalCanvas,
    roughnessCanvas: roughCanvas,
    ...(aoCanvas ? { aoCanvas } : {}),
  };
  proceduralCache.set(preset, result);
  return result;
}

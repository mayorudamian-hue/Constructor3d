import type { ImageLibEntry, SceneObject, TextConfig } from '../types/scene';

const imod = (a: number, n: number): number => ((a % n) + n) % n;

export function texCanvas(
  o: Pick<SceneObject, 'tex' | 'co'>,
  w: number,
  h: number,
  cubo: boolean,
  imgLib: Record<string, ImageLibEntry>
): HTMLCanvasElement {
  const t = o.tex!;
  const k = 1024 / Math.max(w, h);
  const cw = Math.max(8, Math.round(w * k));
  const ch = Math.max(8, Math.round(h * k));
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const g = c.getContext('2d')!;
  const X = (x: number) => cw / 2 + x * k;
  const Y = (y: number) => ch / 2 - y * k;
  const ox = cubo ? 0 : t.ix || 0;
  const oy = cubo ? 0 : t.iy || 0;

  if (t.k === 'img') {
    g.fillStyle = o.co;
    g.fillRect(0, 0, cw, ch);
    const L = imgLib[t.img];
    if (L && L.el.complete && L.el.naturalWidth) {
      if (cubo || t.modo !== 'libre') {
        g.drawImage(L.el, 0, 0, cw, ch);
      } else {
        g.drawImage(
          L.el,
          X(t.ix - t.iw / 2),
          Y(t.iy + t.ih / 2),
          t.iw * k,
          t.ih * k
        );
      }
    }
    return c;
  }

  const s = Math.max(0.01, t.s || 0.25, Math.max(w, h) / 120);
  g.fillStyle = t.c2 || '#ffffff';
  g.fillRect(0, 0, cw, ch);
  g.fillStyle = t.c1 || '#888888';

  const i0 = Math.floor((-w / 2 - ox) / s) - 1;
  const i1 = Math.ceil((w / 2 - ox) / s) + 1;
  const j0 = Math.floor((-h / 2 - oy) / s) - 1;
  const j1 = Math.ceil((h / 2 - oy) / s) + 1;
  const e = s * k + 0.6;
  const n = t.n;

  if (n === 'cuadros') {
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        if (imod(i + j, 2) === 0) {
          g.fillRect(X(ox + i * s), Y(oy + (j + 1) * s), e, e);
        }
      }
    }
  } else if (n === 'rayas') {
    for (let i = i0; i <= i1; i++) {
      if (imod(i, 2) === 0) g.fillRect(X(ox + i * s), 0, e, ch);
    }
  } else if (n === 'ladrillo') {
    const bh = s / 2;
    const gp = s * 0.07;
    const a0 = Math.floor((-h / 2 - oy) / bh) - 1;
    const a1 = Math.ceil((h / 2 - oy) / bh) + 1;
    for (let j = a0; j <= a1; j++) {
      const off = imod(j, 2) ? s / 2 : 0;
      const b0 = Math.floor((-w / 2 - ox - off) / s) - 1;
      const b1 = Math.ceil((w / 2 - ox - off) / s) + 1;
      for (let i = b0; i <= b1; i++) {
        g.fillRect(
          X(ox + off + i * s + gp / 2),
          Y(oy + (j + 1) * bh - gp / 2),
          (s - gp) * k,
          (bh - gp) * k
        );
      }
    }
  } else if (n === 'baldosa') {
    const gp = s * 0.06;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        g.fillRect(
          X(ox + i * s + gp / 2),
          Y(oy + (j + 1) * s - gp / 2),
          (s - gp) * k,
          (s - gp) * k
        );
      }
    }
  } else if (n === 'puntos') {
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        g.beginPath();
        g.arc(
          X(ox + (i + 0.5) * s),
          Y(oy + (j + 0.5) * s),
          s * 0.3 * k,
          0,
          Math.PI * 2
        );
        g.fill();
      }
    }
  } else if (n === 'cuadric') {
    g.strokeStyle = t.c1 || '#888888';
    g.lineWidth = Math.max(1, s * k * 0.06);
    g.beginPath();
    for (let i = i0; i <= i1; i++) {
      const x = Math.round(X(ox + i * s)) + 0.5;
      g.moveTo(x, 0);
      g.lineTo(x, ch);
    }
    for (let j = j0; j <= j1; j++) {
      const y = Math.round(Y(oy + j * s)) + 0.5;
      g.moveTo(0, y);
      g.lineTo(cw, y);
    }
    g.stroke();
  }

  return c;
}

export async function imageFileToResizedDataUrl(f: File): Promise<string> {
  if (f.size > 15 * 1024 * 1024) throw new Error('Imagen demasiado grande');
  const src0 = await new Promise<string>((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result));
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(f);
  });
  const im = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('No se pudo cargar la imagen'));
    i.src = src0;
  });
  const k = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(im.naturalWidth * k));
  c.height = Math.max(1, Math.round(im.naturalHeight * k));
  c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL(/png|gif|webp|svg/.test(f.type) ? 'image/png' : 'image/jpeg', 0.88);
}

let measureCtx: CanvasRenderingContext2D | null = null;
function getMeasureCtx(): CanvasRenderingContext2D {
  if (!measureCtx) {
    measureCtx = document.createElement('canvas').getContext('2d')!;
  }
  return measureCtx;
}

export const textFontCss = (t: TextConfig, px: number): string =>
  `${t.b ? 'bold ' : ''}${px}px system-ui, Arial, sans-serif`;

export function drawTextOnContext(
  g: CanvasRenderingContext2D,
  t: TextConfig,
  k: number
): void {
  const px = Math.max(2, t.h * k);
  const lines = String(t.s).split('\n');
  g.save();
  g.rotate((-(t.r || 0) * Math.PI) / 180);
  g.font = textFontCss(t, px);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = t.c;
  lines.forEach((l, i) => g.fillText(l, 0, (i - (lines.length - 1) / 2) * px * 1.2));
  g.restore();
}

export function measureTextMeters(t: TextConfig): { w: number; h: number } {
  const lines = String(t.s).split('\n');
  const K = 1000;
  const ctx = getMeasureCtx();
  ctx.font = textFontCss(t, t.h * K);
  return {
    w: Math.max(0, ...lines.map((l) => ctx.measureText(l).width)) / K,
    h: lines.length * 1.2 * t.h,
  };
}

let cachedWaterCanvas: HTMLCanvasElement | null = null;
let cachedLavaCanvases: {
  colorCanvas: HTMLCanvasElement;
  emissiveCanvas: HTMLCanvasElement;
} | null = null;

/**
 * Generates a seamless 256x256 tileable caustic/ripple canvas for Water.
 * Neutral cool-white values let `material.color` tint the water cleanly.
 */
export function getWaterSurfaceCanvas(): HTMLCanvasElement {
  if (cachedWaterCanvas) return cachedWaterCanvas;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const TAU = Math.PI * 2;

  for (let y = 0; y < size; y++) {
    const v = (y / size) * TAU;
    for (let x = 0; x < size; x++) {
      const u = (x / size) * TAU;
      // Seamless multi-wave interference caustics
      const w1 = Math.sin(u * 2 + Math.sin(v * 2) * 0.9);
      const w2 = Math.cos(v * 3 - Math.sin(u * 2 + v) * 0.8);
      const w3 = Math.sin((u + v) * 4 + Math.cos(u * 3 - v * 2) * 0.65);
      const w4 = Math.cos((u - v) * 3 + Math.sin(v * 4) * 0.5);
      const ridge = 1 - Math.abs(w1 + w2 * 0.8 + w3 * 0.55) / 2.35;
      const caustic = Math.pow(Math.max(0, ridge), 3.2);
      const swell = 0.5 + 0.5 * (w1 * 0.4 + w4 * 0.6);

      const r = Math.round(145 + swell * 45 + caustic * 65);
      const g = Math.round(205 + swell * 30 + caustic * 20);
      const b = Math.round(235 + swell * 15 + caustic * 5);

      const idx = (y * size + x) * 4;
      data[idx] = Math.min(255, r);
      data[idx + 1] = Math.min(255, g);
      data[idx + 2] = Math.min(255, b);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  cachedWaterCanvas = canvas;
  return canvas;
}

/**
 * Generates seamless 256x256 tileable basalt-crust + glowing magma crack canvases for Lava.
 */
export function getLavaSurfaceCanvases(): {
  colorCanvas: HTMLCanvasElement;
  emissiveCanvas: HTMLCanvasElement;
} {
  if (cachedLavaCanvases) return cachedLavaCanvases;
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const colorCtx = colorCanvas.getContext('2d')!;
  const colorImg = colorCtx.createImageData(size, size);

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = size;
  emissiveCanvas.height = size;
  const emissiveCtx = emissiveCanvas.getContext('2d')!;
  const emissiveImg = emissiveCtx.createImageData(size, size);

  // Deterministic pseudo-random Voronoi feature points on [0, 1)^2 torus
  const numPts = 28;
  const pts: [number, number][] = [];
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < numPts; i++) {
    pts.push([nextRand(), nextRand()]);
  }

  const TAU = Math.PI * 2;
  const cData = colorImg.data;
  const eData = emissiveImg.data;

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      // Seamless periodic domain warp for organic magma veins
      const wx = nx + 0.032 * Math.sin(ny * TAU * 3) + 0.015 * Math.cos(nx * TAU * 5);
      const wy = ny + 0.032 * Math.cos(nx * TAU * 3) + 0.015 * Math.sin(ny * TAU * 5);

      let d1 = 9;
      let d2 = 9;
      for (let i = 0; i < numPts; i++) {
        let dx = Math.abs(wx - pts[i][0]);
        let dy = Math.abs(wy - pts[i][1]);
        if (dx > 0.5) dx = 1 - dx;
        if (dy > 0.5) dy = 1 - dy;
        const d = Math.hypot(dx, dy);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }

      const edge = d2 - d1;
      const vein = Math.max(0, Math.min(1, 1 - edge / 0.055));
      const hotCore = Math.pow(vein, 2.1);
      const crustVar = 0.5 + 0.5 * Math.sin(nx * TAU * 7 + ny * TAU * 5);

      // Cooled dark volcanic crust vs incandescent magma cracks
      const cr = Math.round(32 + crustVar * 18 + vein * 205);
      const cg = Math.round(18 + crustVar * 10 + hotCore * 175 + vein * 35);
      const cb = Math.round(16 + crustVar * 8 + Math.pow(vein, 3.8) * 115);

      const er = Math.round(vein * 255);
      const eg = Math.round(hotCore * 185);
      const eb = Math.round(Math.pow(vein, 4.2) * 85);

      const idx = (y * size + x) * 4;
      cData[idx] = Math.min(255, cr);
      cData[idx + 1] = Math.min(255, cg);
      cData[idx + 2] = Math.min(255, cb);
      cData[idx + 3] = 255;

      eData[idx] = Math.min(255, er);
      eData[idx + 1] = Math.min(255, eg);
      eData[idx + 2] = Math.min(255, eb);
      eData[idx + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  emissiveCtx.putImageData(emissiveImg, 0, 0);
  cachedLavaCanvases = { colorCanvas, emissiveCanvas };
  return cachedLavaCanvases;
}

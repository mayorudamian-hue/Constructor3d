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

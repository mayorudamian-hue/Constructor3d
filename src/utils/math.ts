import type { MeasureUnit } from '../types/scene';

export const num = (v: unknown): number => {
  const s = String(v ?? '').trim().replace(',', '.');
  if (!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(s)) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
};

export const fmt = (n: number, decimals = 3): string => {
  if (!Number.isFinite(n)) return '0';
  const f = 10 ** decimals;
  const rounded = Math.round(n * f) / f;
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  return normalized.toString().replace('.', ',');
};

export const clamp = (v: number, a: number, b: number): number =>
  Math.min(b, Math.max(a, v));

export const ptsDe = (t: string, n = 24): [number, number][] => {
  if (t === 'Rectángulo') {
    return [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ];
  }
  if (t === 'Triángulo') {
    return [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0, 0.5],
    ];
  }
  return Array.from({ length: n }, (_, i) => [
    0.5 * Math.cos((2 * Math.PI * i) / n),
    0.5 * Math.sin((2 * Math.PI * i) / n),
  ]);
};

export const areaP = (q: [number, number][]): number => {
  let a = 0;
  for (let i = 0; i < q.length; i++) {
    const p = q[i];
    const r = q[(i + 1) % q.length];
    a += p[0] * r[1] - r[0] * p[1];
  }
  return Math.abs(a) / 2;
};

export const perimP = (q: [number, number][], w: number, h: number): number =>
  q.reduce((s, a, i) => {
    const b = q[(i + 1) % q.length];
    return s + Math.hypot((b[0] - a[0]) * w, (b[1] - a[1]) * h);
  }, 0);

export function cruza(q: [number, number][]): boolean {
  const n = q.length;
  const ccw = (a: [number, number], b: [number, number], c: [number, number]) =>
    (c[1] - a[1]) * (b[0] - a[0]) - (b[1] - a[1]) * (c[0] - a[0]);

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue;
      const a = q[i];
      const b = q[(i + 1) % n];
      const c = q[j];
      const d = q[(j + 1) % n];
      if (ccw(a, b, c) * ccw(a, b, d) < 0 && ccw(c, d, a) * ccw(c, d, b) < 0) {
        return true;
      }
    }
  }
  return false;
}

const mmFormatter = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });
const cmFormatter = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
const mFormatter = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 4 });
const degFormatter = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

export function formatoDistancia(m: number, unit: MeasureUnit = 'm'): string {
  if (unit === 'mm') return `${mmFormatter.format(m * 1000)} mm`;
  if (unit === 'cm') return `${cmFormatter.format(m * 100)} cm`;
  if (unit === 'ambos') {
    return `${cmFormatter.format(m * 100)} cm · ${mFormatter.format(m)} m`;
  }
  return `${mFormatter.format(m)} m`;
}

export function formatoAngulo(rad: number): string {
  const deg = (rad * 180) / Math.PI;
  return `${degFormatter.format(deg)}°`;
}

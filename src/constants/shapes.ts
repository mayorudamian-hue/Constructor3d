import * as THREE from 'three';
import type { CameraMode, PatternName, ShapeType } from '../types/scene';

export interface ShapeDef {
  geo: (() => THREE.BufferGeometry) | null;
  volFactor: number;
  formula: string;
  is2D?: boolean;
  perimFn?: (x: number, y: number) => number;
  perimFormula?: string;
}

const V = (a: number, b: number) => new THREE.Vector2(a, b);

export const SHAPE_DEFS: Record<ShapeType, ShapeDef> = {
  Cubo: {
    geo: () => new THREE.BoxGeometry(1, 1, 1),
    volFactor: 1,
    formula: 'X·Y·Z',
  },
  Esfera: {
    geo: () => new THREE.SphereGeometry(0.5, 32, 20),
    volFactor: Math.PI / 6,
    formula: '4/3·π·(X/2)·(Y/2)·(Z/2)',
  },
  Cilindro: {
    geo: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 40),
    volFactor: Math.PI / 4,
    formula: 'π·(X/2)·(Y/2)·Z',
  },
  Cono: {
    geo: () => new THREE.ConeGeometry(0.5, 1, 40),
    volFactor: Math.PI / 12,
    formula: '⅓·π·(X/2)·(Y/2)·Z',
  },
  Pirámide: {
    geo: () => new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4),
    volFactor: 1 / 3,
    formula: '⅓·X·Y·Z',
  },
  'Prisma triangular': {
    geo: () =>
      new THREE.ExtrudeGeometry(
        new THREE.Shape([V(-0.5, -0.5), V(0.5, -0.5), V(0, 0.5)]),
        { depth: 1, bevelEnabled: false }
      ).rotateX(-Math.PI / 2),
    volFactor: 0.5,
    formula: '½·X·Y·Z',
  },
  Rectángulo: {
    geo: () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    volFactor: 1,
    formula: 'X·Y',
    is2D: true,
    perimFn: (x: number, y: number) => 2 * (x + y),
    perimFormula: '2·(X+Y)',
  },
  Triángulo: {
    geo: () =>
      new THREE.ShapeGeometry(
        new THREE.Shape([V(-0.5, -0.5), V(0.5, -0.5), V(0, 0.5)])
      ).rotateX(-Math.PI / 2),
    volFactor: 0.5,
    formula: '½·X·Y',
    is2D: true,
    perimFn: (x: number, y: number) => x + 2 * Math.hypot(x / 2, y),
    perimFormula: 'X + 2·√((X/2)²+Y²)',
  },
  Círculo: {
    geo: () => new THREE.CircleGeometry(0.5, 64).rotateX(-Math.PI / 2),
    volFactor: Math.PI / 4,
    formula: 'π·(X/2)·(Y/2)',
    is2D: true,
    perimFn: (x: number, y: number) => {
      const a = x / 2;
      const b = y / 2;
      const h = ((a - b) / (a + b)) ** 2;
      return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
    },
    perimFormula: 'π·X si X=Y (elipse: aproximado)',
  },
  Punto: {
    geo: () => new THREE.SphereGeometry(0.5, 16, 12),
    volFactor: 0,
    formula: '',
  },
  Segmento: {
    geo: () =>
      new THREE.CylinderGeometry(0.5, 0.5, 1, 12)
        .rotateZ(-Math.PI / 2)
        .translate(0.5, 0, 0),
    volFactor: 0,
    formula: '',
  },
  Malla: {
    geo: null,
    volFactor: 0,
    formula: '',
  },
  Extruido: {
    geo: null,
    volFactor: 0,
    formula: '',
  },
};

export const PRIMITIVES_3D: ShapeType[] = [
  'Cubo',
  'Esfera',
  'Cilindro',
  'Cono',
  'Pirámide',
  'Prisma triangular',
];

export const PRIMITIVES_2D: ShapeType[] = [
  'Rectángulo',
  'Triángulo',
  'Círculo',
];

export const PATTERNS: Record<PatternName, string> = {
  cuadros: 'Cuadros (tablero)',
  rayas: 'Rayas',
  ladrillo: 'Ladrillos',
  baldosa: 'Baldosas',
  puntos: 'Puntos',
  cuadric: 'Cuadriculado (papel)',
};

export const CAMERA_FOV: Record<CameraMode, number> = {
  o: 45,
  c: 70,
  v: 55,
};

export const CAMERA_HELP: Record<CameraMode, string> = {
  o: 'Arrastrá para girar, rueda para acercar, clic derecho para desplazar. Flechas ← ↑ ↓ → mueven la vista (Mayús acelera) y Alt+flechas mueven lo elegido. Clic en el fondo deselecciona.',
  c: 'Primera persona (ojos a 1,6 m): W A S D o flechas para caminar (Mayús corre, R / F cambia de altura o piso). Arrastrá para mirar y colocá, elegí o mové objetos directamente dentro de edificios.',
  v: 'Vuelo libre: W A S D o flechas para desplazarte, R / F (o la rueda) para subir y bajar. Arrastrá para mirar y trabajá sobre cualquier objeto.',
};

export const SNAP_OPTIONS = [
  { value: 0.5, label: '0,5 m' },
  { value: 0.25, label: '0,25 m' },
  { value: 0.1, label: '0,1 m' },
  { value: 1, label: '1 m' },
  { value: 0, label: 'Libre' },
];

export const SNAP_OPTIONS_2D = [
  { value: 0.01, label: '1 cm' },
  { value: 0.005, label: '0,5 cm' },
  { value: 0.001, label: '1 mm' },
  { value: 0.05, label: '5 cm' },
  { value: 0, label: 'Libre' },
];

export const A4_SIZE_M: Record<'portrait' | 'landscape', { x: number; y: number; z: number }> = {
  portrait: { x: 0.21, y: 0.297, z: 0.5 },
  landscape: { x: 0.297, y: 0.21, z: 0.5 },
};

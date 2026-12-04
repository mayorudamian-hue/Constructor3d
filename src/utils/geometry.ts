import * as THREE from 'three';
import { SHAPE_DEFS } from '../constants/shapes';
import type { SceneObject, ShapeType } from '../types/scene';

export function planUV(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const P = g.attributes.position;
  const u = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) {
    u[2 * i] = P.getX(i) + 0.5;
    u[2 * i + 1] = 0.5 - P.getZ(i);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  return g;
}

export function unit(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const c = b.getCenter(new THREE.Vector3());
  const s = b.getSize(new THREE.Vector3());
  g.translate(-c.x, -b.min.y, -c.z);
  const k = (v: number) => (v > 1e-6 ? 1 / v : 1);
  g.scale(k(s.x), k(s.y), k(s.z));
  if (s.y < 1e-6) planUV(g);
  return g;
}

export const shp = (q: [number, number][]): THREE.Shape =>
  new THREE.Shape(q.map((a) => new THREE.Vector2(a[0], a[1])));

export const geomPoly = (q: [number, number][]): THREE.BufferGeometry =>
  planUV(new THREE.ShapeGeometry(shp(q)).rotateX(-Math.PI / 2));

export const geomExt = (q: [number, number][], sg: number): THREE.BufferGeometry => {
  const g = new THREE.ExtrudeGeometry(shp(q), {
    depth: 1,
    bevelEnabled: false,
  }).rotateX(-Math.PI / 2);
  if (sg < 0) g.translate(0, -1, 0);
  return g;
};

export function matForShape(t: ShapeType): THREE.MeshPhysicalMaterial {
  if (t === 'Punto' || t === 'Segmento') {
    return new THREE.MeshPhysicalMaterial({
      roughness: 0.4,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
  }
  return new THREE.MeshPhysicalMaterial(
    SHAPE_DEFS[t]?.is2D
      ? {
          roughness: 0.6,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
        }
      : { roughness: 0.6, side: THREE.DoubleSide }
  );
}

export interface FacesSpec {
  n: number;
  g: [number, number, number][];
}

export function caras(o: Pick<SceneObject, 'tipo' | 'd'>): FacesSpec | null {
  const { x, y, z } = o.d;
  const per = (Math.PI * (x + y)) / 2;
  switch (o.tipo) {
    case 'Cubo':
      return {
        n: 6,
        g: [
          [0, y, z],
          [1, y, z],
          [2, x, y],
          [3, x, y],
          [4, x, z],
          [5, x, z],
        ],
      };
    case 'Cilindro':
      return {
        n: 3,
        g: [
          [0, per, z],
          [1, x, y],
          [2, x, y],
        ],
      };
    case 'Cono':
      return {
        n: 3,
        g: [
          [0, per, Math.hypot(z, (x + y) / 4)],
          [2, x, y],
        ],
      };
    case 'Pirámide':
      return {
        n: 3,
        g: [
          [0, x, y],
          [1, x, Math.hypot(z, y / 2)],
          [2, y, Math.hypot(z, x / 2)],
        ],
      };
    case 'Prisma triangular': {
      const e = Math.hypot(x / 2, y);
      return {
        n: 4,
        g: [
          [0, x, y],
          [1, x, z],
          [2, e, z],
          [3, e, z],
        ],
      };
    }
    case 'Esfera':
      return {
        n: 1,
        g: [[0, per, (Math.PI * z) / 2]],
      };
    case 'Extruido':
    case 'Malla':
      return {
        n: 3,
        g: [
          [0, y, z],
          [1, x, y],
          [2, x, z],
        ],
      };
    default:
      return null;
  }
}

export function rehacerGeo(
  g: THREE.BufferGeometry,
  clasif: (P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number) => number,
  uvf: (b: number, x: number, y: number, z: number) => [number, number],
  nb: number
): THREE.BufferGeometry {
  const q = g.index ? g.toNonIndexed() : g;
  const P = q.attributes.position;
  const N = q.attributes.normal;
  const B: number[][] = Array.from({ length: nb }, () => []);
  for (let i = 0; i + 2 < P.count; i += 3) {
    const b = clasif(P, i);
    if (b >= 0) B[b].push(i);
  }
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const gr: [number, number, number][] = [];
  let c = 0;
  B.forEach((a, bi) => {
    const st = c;
    a.forEach((i) => {
      for (let j = 0; j < 3; j++) {
        const v = i + j;
        const r = uvf(bi, P.getX(v), P.getY(v), P.getZ(v));
        pos.push(P.getX(v), P.getY(v), P.getZ(v));
        nor.push(N.getX(v), N.getY(v), N.getZ(v));
        uv.push(r[0], r[1]);
        c++;
      }
    });
    if (c > st) gr.push([st, c - st, bi]);
  });
  const n = new THREE.BufferGeometry();
  n.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  n.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  n.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  gr.forEach((x) => n.addGroup(x[0], x[1], x[2]));
  return n;
}

const tri3 = (
  P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  i: number
) => {
  const x = [0, 1, 2].map((j) => P.getX(i + j));
  const y = [0, 1, 2].map((j) => P.getY(i + j));
  const z = [0, 1, 2].map((j) => P.getZ(i + j));
  const a = [x[1] - x[0], y[1] - y[0], z[1] - z[0]];
  const b = [x[2] - x[0], y[2] - y[0], z[2] - z[0]];
  return {
    area: Math.hypot(
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ),
    cx: (x[0] + x[1] + x[2]) / 3,
    cz: (z[0] + z[1] + z[2]) / 3,
    plana: Math.max(...y) - Math.min(...y) < 1e-6,
  };
};

const dseg = (
  px: number,
  pz: number,
  a: [number, number],
  b: [number, number]
): number => {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(
    0,
    Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz))
  );
  return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
};

const PRE: [[number, number], [number, number]][] = [
  [[-0.5, 0.5], [0.5, 0.5]],
  [[0.5, 0.5], [0, -0.5]],
  [[0, -0.5], [-0.5, 0.5]],
];

export function uvCuerpo(
  t: ShapeType,
  g: THREE.BufferGeometry
): THREE.BufferGeometry {
  const capsUV = (ids: number[]) => {
    const ix = g.index;
    const P = g.attributes.position;
    const U = g.attributes.uv;
    g.groups
      .filter((q) => ids.includes(q.materialIndex ?? -1))
      .forEach((q) => {
        for (let i = q.start; i < q.start + q.count; i++) {
          const v = ix ? ix.getX(i) : i;
          U.setXY(v, P.getX(v) + 0.5, 0.5 - P.getZ(v));
        }
      });
    U.needsUpdate = true;
  };

  if (t === 'Cilindro') capsUV([1, 2]);
  else if (t === 'Cono') capsUV([2]);
  else if (t === 'Pirámide') {
    return rehacerGeo(
      g,
      (P, i) => {
        const o = tri3(P, i);
        if (o.area < 1e-9) return -1;
        if (o.plana) return 0;
        return Math.abs(o.cz) > Math.abs(o.cx) ? 1 : 2;
      },
      (b, x, y, z) =>
        b === 0
          ? [x + 0.5, 0.5 - z]
          : b === 1
          ? [z >= 0 ? x + 0.5 : 0.5 - x, y]
          : [x >= 0 ? 0.5 - z : z + 0.5, y],
      3
    );
  } else if (t === 'Prisma triangular') {
    return rehacerGeo(
      g,
      (P, i) => {
        const o = tri3(P, i);
        if (o.area < 1e-9) return -1;
        if (o.plana) return 0;
        let b = 1;
        let d = 1e9;
        PRE.forEach((e, k) => {
          const q = dseg(o.cx, o.cz, e[0], e[1]);
          if (q < d) {
            d = q;
            b = k + 1;
          }
        });
        return b;
      },
      (b, x, y, z) => {
        if (b === 0) return [x + 0.5, 0.5 - z];
        const e = PRE[b - 1];
        const dx = e[1][0] - e[0][0];
        const dz = e[1][1] - e[0][1];
        return [((x - e[0][0]) * dx + (z - e[0][1]) * dz) / (dx * dx + dz * dz), y];
      },
      4
    );
  }
  return g;
}

export function ensureBoxUVAndGroups(
  g: THREE.BufferGeometry
): THREE.BufferGeometry {
  const q = g.index ? g.toNonIndexed() : g.clone();
  if (!q.attributes.normal) q.computeVertexNormals();
  q.computeBoundingBox();
  const bb = q.boundingBox!;
  const min = bb.min;
  const size = bb.getSize(new THREE.Vector3());
  const sx = Math.max(size.x, 1e-5);
  const sy = Math.max(size.y, 1e-5);
  const sz = Math.max(size.z, 1e-5);

  const P = q.attributes.position;
  const N = q.attributes.normal;

  const clasif = (
    _P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
    i: number
  ): number => {
    const ax = P.getX(i),
      ay = P.getY(i),
      az = P.getZ(i);
    const bx = P.getX(i + 1) - ax,
      by = P.getY(i + 1) - ay,
      bz = P.getZ(i + 1) - az;
    const cx = P.getX(i + 2) - ax,
      cy = P.getY(i + 2) - ay,
      cz = P.getZ(i + 2) - az;
    const nx = Math.abs(by * cz - bz * cy);
    const ny = Math.abs(bz * cx - bx * cz);
    const nz = Math.abs(bx * cy - by * cx);
    if (nx + ny + nz < 1e-12) {
      const nnx = Math.abs(N.getX(i));
      const nny = Math.abs(N.getY(i));
      const nnz = Math.abs(N.getZ(i));
      if (nnx >= nny && nnx >= nnz) return 0;
      if (nny >= nnx && nny >= nnz) return 1;
      return 2;
    }
    if (nx >= ny && nx >= nz) return 0;
    if (ny >= nx && ny >= nz) return 1;
    return 2;
  };

  const uvf = (b: number, x: number, y: number, z: number): [number, number] => {
    const ux = (x - min.x) / sx;
    const uy = (y - min.y) / sy;
    const uz = (z - min.z) / sz;
    if (b === 0) return [1 - uz, uy];
    if (b === 1) return [ux, 1 - uz];
    return [ux, uy];
  };

  const res = rehacerGeo(q, clasif, uvf, 3);
  q.dispose();
  return res;
}

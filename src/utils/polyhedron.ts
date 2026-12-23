import * as THREE from 'three';
import { ptsDe } from './math';
import { cleanDuplicateConsecutive, ensureCCW, signedPolygonArea, splitPolygonByCuts, type Vec2 } from './polygonSplit';

export type Vec3Tuple = [number, number, number];

export interface PolyFace {
  indices: number[];
  label?: string;
}

export interface PolyhedronData {
  verts: Vec3Tuple[];
  faces: PolyFace[];
}

export interface FaceBasis {
  origin: THREE.Vector3;
  uAxis: THREE.Vector3;
  vAxis: THREE.Vector3;
  normal: THREE.Vector3;
}

export function computeFaceNormal(verts: Vec3Tuple[], indices: number[]): THREE.Vector3 {
  const n = new THREE.Vector3();
  const k = indices.length;
  for (let i = 0; i < k; i++) {
    const a = verts[indices[i]];
    const b = verts[indices[(i + 1) % k]];
    n.x += (a[1] - b[1]) * (a[2] + b[2]);
    n.y += (a[2] - b[2]) * (a[0] + b[0]);
    n.z += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const len = n.length();
  if (len > 1e-12) n.divideScalar(len);
  else n.set(0, 1, 0);
  return n;
}

export function getFaceBasis(poly: PolyhedronData, faceIdx: number): FaceBasis {
  const face = poly.faces[faceIdx];
  const normal = computeFaceNormal(poly.verts, face.indices);
  const origin = new THREE.Vector3();
  for (const vi of face.indices) {
    const p = poly.verts[vi];
    origin.x += p[0];
    origin.y += p[1];
    origin.z += p[2];
  }
  if (face.indices.length > 0) origin.divideScalar(face.indices.length);

  let uAxis: THREE.Vector3;
  let vAxis: THREE.Vector3;

  if (Math.abs(normal.y) >= 0.9999) {
    // Strictly horizontal Top / Bottom cap
    uAxis = new THREE.Vector3(1, 0, 0);
    vAxis = new THREE.Vector3(0, 0, normal.y > 0 ? -1 : 1);
  } else {
    // Lateral / sloped wall: keep vAxis upright (+Y projected onto face plane)
    const up = new THREE.Vector3(0, 1, 0);
    vAxis = up.clone().sub(normal.clone().multiplyScalar(up.dot(normal)));
    if (vAxis.lengthSq() < 1e-10) {
      vAxis = new THREE.Vector3(0, 0, normal.y > 0 ? -1 : 1);
    } else {
      vAxis.normalize();
    }
    uAxis = new THREE.Vector3().crossVectors(vAxis, normal).normalize();
    vAxis = new THREE.Vector3().crossVectors(normal, uAxis).normalize();
  }

  return { origin, uAxis, vAxis, normal };
}

export function projectFaceTo2D(poly: PolyhedronData, faceIdx: number): {
  pts2d: Vec2[];
  basis: FaceBasis;
} {
  const basis = getFaceBasis(poly, faceIdx);
  const face = poly.faces[faceIdx];
  const pts2d: Vec2[] = face.indices.map((vi) => {
    const p = poly.verts[vi];
    const dx = p[0] - basis.origin.x;
    const dy = p[1] - basis.origin.y;
    const dz = p[2] - basis.origin.z;
    return [
      +(dx * basis.uAxis.x + dy * basis.uAxis.y + dz * basis.uAxis.z).toFixed(6),
      +(dx * basis.vAxis.x + dy * basis.vAxis.y + dz * basis.vAxis.z).toFixed(6),
    ];
  });
  return { pts2d, basis };
}

export function polyhedronFromBox(dx: number, dy: number, dz: number): PolyhedronData {
  const hx = dx * 0.5;
  const hz = dy * 0.5;
  const verts: Vec3Tuple[] = [
    [-hx, 0, hz],
    [hx, 0, hz],
    [hx, 0, -hz],
    [-hx, 0, -hz],
    [-hx, dz, hz],
    [hx, dz, hz],
    [hx, dz, -hz],
    [-hx, dz, -hz],
  ];
  const faces: PolyFace[] = [
    { indices: [4, 5, 6, 7], label: 'Planta superior' },
    { indices: [0, 3, 2, 1], label: 'Base inferior' },
    { indices: [0, 1, 5, 4], label: 'Frente' },
    { indices: [1, 2, 6, 5], label: 'Lateral der.' },
    { indices: [2, 3, 7, 6], label: 'Fondo' },
    { indices: [3, 0, 4, 7], label: 'Lateral izq.' },
  ];
  return { verts, faces };
}

export function polyhedronFromExtruded(
  pts: Vec2[],
  dx: number,
  dy: number,
  dz: number,
  sg: number
): PolyhedronData {
  const ccw = ensureCCW(pts);
  const n = ccw.length;
  const y0 = sg < 0 ? -dz : 0;
  const y1 = sg < 0 ? 0 : dz;
  const verts: Vec3Tuple[] = [];
  for (let i = 0; i < n; i++) {
    verts.push([+(ccw[i][0] * dx).toFixed(6), +y0.toFixed(6), +(-ccw[i][1] * dy).toFixed(6)]);
  }
  for (let i = 0; i < n; i++) {
    verts.push([+(ccw[i][0] * dx).toFixed(6), +y1.toFixed(6), +(-ccw[i][1] * dy).toFixed(6)]);
  }
  const top = Array.from({ length: n }, (_, i) => n + i);
  const bot = Array.from({ length: n }, (_, i) => n - 1 - i);
  const faces: PolyFace[] = [
    { indices: top, label: 'Tapa superior' },
    { indices: bot, label: 'Base inferior' },
  ];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push({ indices: [i, j, n + j, n + i], label: `Lateral ${i + 1}` });
  }
  return { verts, faces };
}

export function polyhedronFromPyramid(dx: number, dy: number, dz: number): PolyhedronData {
  const hx = dx * 0.5;
  const hz = dy * 0.5;
  const verts: Vec3Tuple[] = [
    [-hx, 0, hz],
    [hx, 0, hz],
    [hx, 0, -hz],
    [-hx, 0, -hz],
    [0, +dz.toFixed(6), 0],
  ];
  const faces: PolyFace[] = [
    { indices: [0, 3, 2, 1], label: 'Base inferior' },
    { indices: [0, 1, 4], label: 'Frente' },
    { indices: [1, 2, 4], label: 'Lateral der.' },
    { indices: [2, 3, 4], label: 'Fondo' },
    { indices: [3, 0, 4], label: 'Lateral izq.' },
  ];
  return { verts, faces };
}

export function polyhedronFromTriangularPrism(
  dx: number,
  dy: number,
  dz: number
): PolyhedronData {
  const poly = polyhedronFromExtruded(ptsDe('Triángulo'), dx, dy, dz, 1);
  const sideLabels = ['Frente', 'Lateral der.', 'Lateral izq.'];
  for (let i = 0; i < 3; i++) {
    if (poly.faces[2 + i]) poly.faces[2 + i].label = sideLabels[i];
  }
  return poly;
}

export function polyhedronFromCylinder(
  dx: number,
  dy: number,
  dz: number,
  segments = 24
): PolyhedronData {
  return polyhedronFromExtruded(ptsDe('Círculo', segments), dx, dy, dz, 1);
}

export function polyhedronFromCone(
  dx: number,
  dy: number,
  dz: number,
  segments = 24
): PolyhedronData {
  const rx = dx * 0.5;
  const rz = dy * 0.5;
  const verts: Vec3Tuple[] = [];
  for (let i = 0; i < segments; i++) {
    const theta = (2 * Math.PI * i) / segments;
    verts.push([
      +(rx * Math.cos(theta)).toFixed(6),
      0,
      +(-rz * Math.sin(theta)).toFixed(6),
    ]);
  }
  const apexIdx = verts.length;
  verts.push([0, +dz.toFixed(6), 0]);

  const baseIndices: number[] = [0];
  for (let i = segments - 1; i >= 1; i--) baseIndices.push(i);

  const faces: PolyFace[] = [{ indices: baseIndices, label: 'Base inferior' }];
  for (let i = 0; i < segments; i++) {
    faces.push({
      indices: [i, (i + 1) % segments, apexIdx],
      label: `Lateral ${i + 1}`,
    });
  }
  return { verts, faces };
}

export function polyhedronFromSphere(
  dx: number,
  dy: number,
  dz: number,
  widthSegs = 12,
  heightSegs = 8
): PolyhedronData {
  const rx = dx * 0.5;
  const ry = dz * 0.5;
  const rz = dy * 0.5;
  const verts: Vec3Tuple[] = [
    [0, +dz.toFixed(6), 0],
    [0, 0, 0],
  ];
  for (let iy = 1; iy < heightSegs; iy++) {
    const phi = (iy / heightSegs) * Math.PI;
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);
    for (let ix = 0; ix < widthSegs; ix++) {
      const theta = (ix / widthSegs) * 2 * Math.PI;
      verts.push([
        +(rx * sinP * Math.cos(theta)).toFixed(6),
        +(ry + ry * cosP).toFixed(6),
        +(-rz * sinP * Math.sin(theta)).toFixed(6),
      ]);
    }
  }

  const ringIdx = (ring: number, ix: number) =>
    2 + ring * widthSegs + (ix % widthSegs);
  const faces: PolyFace[] = [];

  // Top polar triangles
  for (let ix = 0; ix < widthSegs; ix++) {
    faces.push({
      indices: [0, ringIdx(0, ix), ringIdx(0, ix + 1)],
      label: `Polo sup. ${ix + 1}`,
    });
  }

  // Latitude quad bands
  const numRings = heightSegs - 1;
  for (let iy = 0; iy < numRings - 1; iy++) {
    for (let ix = 0; ix < widthSegs; ix++) {
      faces.push({
        indices: [
          ringIdx(iy, ix),
          ringIdx(iy + 1, ix),
          ringIdx(iy + 1, ix + 1),
          ringIdx(iy, ix + 1),
        ],
        label: `Banda ${iy + 1}·${ix + 1}`,
      });
    }
  }

  // Bottom polar triangles
  const lastRing = numRings - 1;
  for (let ix = 0; ix < widthSegs; ix++) {
    faces.push({
      indices: [ringIdx(lastRing, ix), 1, ringIdx(lastRing, ix + 1)],
      label: `Polo inf. ${ix + 1}`,
    });
  }

  return { verts, faces };
}

function extractBoundaryLoopsFromTris(
  verts: Vec3Tuple[],
  tris: [number, number, number][]
): number[][] {
  const halfSet = new Set<string>();
  const ordered: [number, number][] = [];
  for (const [a, b, c] of tris) {
    const pairs: [number, number][] = [
      [a, b],
      [b, c],
      [c, a],
    ];
    for (const [u, v] of pairs) {
      if (u === v) continue;
      halfSet.add(`${u}_${v}`);
      ordered.push([u, v]);
    }
  }
  const boundaryNext = new Map<number, number[]>();
  for (const [u, v] of ordered) {
    if (!halfSet.has(`${v}_${u}`)) {
      const list = boundaryNext.get(u) || [];
      list.push(v);
      boundaryNext.set(u, list);
    }
  }

  const loops: number[][] = [];
  const usedEdge = new Set<string>();

  for (const [startU, list] of boundaryNext.entries()) {
    for (const firstV of list) {
      if (usedEdge.has(`${startU}_${firstV}`)) continue;
      const loop: number[] = [startU];
      usedEdge.add(`${startU}_${firstV}`);
      let cur = firstV;
      let guard = 0;
      while (cur !== startU && guard < 10000) {
        loop.push(cur);
        const candidates = boundaryNext.get(cur) || [];
        let nextV: number | null = null;
        for (const cand of candidates) {
          if (!usedEdge.has(`${cur}_${cand}`)) {
            nextV = cand;
            break;
          }
        }
        if (nextV === null) break;
        usedEdge.add(`${cur}_${nextV}`);
        cur = nextV;
        guard++;
      }
      if (cur === startU && loop.length >= 3) {
        // Drop redundant collinear vertices if any? Keep all vertices unless strictly duplicate
        loops.push(loop);
      }
    }
  }
  void verts;
  return loops;
}

export function mergeCoplanarFacePolygons(poly: PolyhedronData): PolyhedronData {
  if (poly.faces.length <= 1) return poly;
  const planes = poly.faces.map((f) => {
    const n = computeFaceNormal(poly.verts, f.indices);
    const p = poly.verts[f.indices[0]];
    const d = -(n.x * p[0] + n.y * p[1] + n.z * p[2]);
    return { n, d };
  });

  // Group faces with matching plane equation AND shared edge
  const nFaces = poly.faces.length;
  const adj: number[][] = Array.from({ length: nFaces }, () => []);
  const edgeOwner = new Map<string, number[]>();
  poly.faces.forEach((f, fi) => {
    for (let i = 0; i < f.indices.length; i++) {
      const u = f.indices[i];
      const v = f.indices[(i + 1) % f.indices.length];
      const key = u < v ? `${u}_${v}` : `${v}_${u}`;
      const list = edgeOwner.get(key) || [];
      list.push(fi);
      edgeOwner.set(key, list);
    }
  });
  edgeOwner.forEach((owners) => {
    for (let i = 0; i < owners.length; i++) {
      for (let j = i + 1; j < owners.length; j++) {
        const a = owners[i];
        const b = owners[j];
        if (
          planes[a].n.dot(planes[b].n) > 0.9998 &&
          Math.abs(planes[a].d - planes[b].d) < 1e-4
        ) {
          adj[a].push(b);
          adj[b].push(a);
        }
      }
    }
  });

  const visited = new Array<boolean>(nFaces).fill(false);
  const mergedFaces: PolyFace[] = [];

  for (let i = 0; i < nFaces; i++) {
    if (visited[i]) continue;
    const comp: number[] = [];
    const stack = [i];
    visited[i] = true;
    while (stack.length) {
      const cur = stack.pop()!;
      comp.push(cur);
      for (const nb of adj[cur]) {
        if (!visited[nb]) {
          visited[nb] = true;
          stack.push(nb);
        }
      }
    }
    if (comp.length === 1) {
      mergedFaces.push({ ...poly.faces[comp[0]] });
      continue;
    }

    // Collect directed half-edges across all polygons in this coplanar component
    const tris: [number, number, number][] = [];
    for (const fi of comp) {
      const idx = poly.faces[fi].indices;
      for (let k = 1; k + 1 < idx.length; k++) {
        tris.push([idx[0], idx[k], idx[k + 1]]);
      }
    }
    const loops = extractBoundaryLoopsFromTris(poly.verts, tris);
    if (loops.length === 1) {
      mergedFaces.push({
        indices: loops[0],
        label: poly.faces[comp[0]].label,
      });
    } else {
      for (const fi of comp) mergedFaces.push({ ...poly.faces[fi] });
    }
  }

  return { verts: poly.verts, faces: mergedFaces };
}

export function polyhedronFromObj(
  objText: string,
  d: { x: number; y: number; z: number }
): PolyhedronData | null {
  const rawVerts: Vec3Tuple[] = [];
  const groups: { name: string; loops: number[][] }[] = [];
  let curGroup: { name: string; loops: number[][] } = { name: '', loops: [] };
  groups.push(curGroup);

  const lines = objText.split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('v ')) {
      const parts = line.slice(2).trim().split(/\s+/);
      if (parts.length >= 3) {
        const x = parseFloat(parts[0]);
        const y = parseFloat(parts[1]);
        const z = parseFloat(parts[2]);
        if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
          rawVerts.push([x, y, z]);
        }
      }
    } else if (line.startsWith('g ') || line.startsWith('o ')) {
      const name = line.slice(2).trim();
      if (curGroup.loops.length > 0) {
        curGroup = { name, loops: [] };
        groups.push(curGroup);
      } else {
        curGroup.name = name;
      }
    } else if (line.startsWith('f ')) {
      const tokens = line.slice(2).trim().split(/\s+/);
      const idxs: number[] = [];
      for (const tok of tokens) {
        const vi = parseInt(tok.split('/')[0], 10);
        if (!Number.isFinite(vi)) continue;
        const resolved = vi < 0 ? rawVerts.length + vi : vi - 1;
        if (resolved >= 0 && resolved < rawVerts.length) {
          idxs.push(resolved);
        }
      }
      if (idxs.length >= 3) curGroup.loops.push(idxs);
    }
  }

  if (rawVerts.length < 3) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [x, y, z] of rawVerts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const sx = Math.max(maxX - minX, 1e-6);
  const sy = Math.max(maxY - minY, 1e-6);
  const sz = Math.max(maxZ - minZ, 1e-6);
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;

  // Map raw OBJ into meter-space matching o.d = { x: width, y: depth, z: height }
  const verts: Vec3Tuple[] = [];
  const vertMap = new Map<string, number>();
  const oldToNew = new Array<number>(rawVerts.length);
  rawVerts.forEach(([x, y, z], i) => {
    const mx = +(((x - cx) / sx) * d.x).toFixed(6);
    const my = +(((y - minY) / sy) * d.z).toFixed(6);
    const mz = +(((z - cz) / sz) * d.y).toFixed(6);
    const key = `${Math.round(mx * 1e4)}_${Math.round(my * 1e4)}_${Math.round(mz * 1e4)}`;
    let idx = vertMap.get(key);
    if (idx === undefined) {
      idx = verts.length;
      verts.push([mx, my, mz]);
      vertMap.set(key, idx);
    }
    oldToNew[i] = idx;
  });

  const faces: PolyFace[] = [];
  let hasGroupedFaces = false;
  for (const g of groups) {
    if (!g.loops.length) continue;
    if (g.name.startsWith('face_')) {
      hasGroupedFaces = true;
      if (g.loops.length > 1) {
        const tris: [number, number, number][] = [];
        for (const lp of g.loops) {
          const mapped = lp.map((i) => oldToNew[i]);
          for (let k = 1; k + 1 < mapped.length; k++) {
            tris.push([mapped[0], mapped[k], mapped[k + 1]]);
          }
        }
        const boundary = extractBoundaryLoopsFromTris(verts, tris);
        for (const b of boundary) {
          faces.push({ indices: b });
        }
        continue;
      }
    }
    for (const lp of g.loops) {
      const mapped: number[] = [];
      for (const oi of lp) {
        const ni = oldToNew[oi];
        if (!mapped.length || mapped[mapped.length - 1] !== ni) {
          mapped.push(ni);
        }
      }
      if (mapped.length > 1 && mapped[0] === mapped[mapped.length - 1]) {
        mapped.pop();
      }
      if (mapped.length >= 3) {
        faces.push({ indices: mapped });
      }
    }
  }

  if (faces.length < 1 || verts.length < 3) return null;
  const poly: PolyhedronData = { verts, faces };
  return hasGroupedFaces ? poly : mergeCoplanarFacePolygons(poly);
}

export function cleanPolyhedron(poly: PolyhedronData): PolyhedronData {
  const used = new Map<number, number>();
  const verts: Vec3Tuple[] = [];
  const faces: PolyFace[] = [];

  for (const f of poly.faces) {
    const cleanIdx: number[] = [];
    for (const oldVi of f.indices) {
      if (oldVi < 0 || oldVi >= poly.verts.length) continue;
      let ni = used.get(oldVi);
      if (ni === undefined) {
        ni = verts.length;
        const p = poly.verts[oldVi];
        verts.push([+p[0].toFixed(6), +p[1].toFixed(6), +p[2].toFixed(6)]);
        used.set(oldVi, ni);
      }
      if (!cleanIdx.length || cleanIdx[cleanIdx.length - 1] !== ni) {
        cleanIdx.push(ni);
      }
    }
    if (cleanIdx.length > 1 && cleanIdx[0] === cleanIdx[cleanIdx.length - 1]) {
      cleanIdx.pop();
    }
    if (cleanIdx.length >= 3) {
      faces.push({ indices: cleanIdx, label: f.label });
    }
  }
  return { verts, faces };
}

export function triangulatePolyFace(
  poly: PolyhedronData,
  faceIdx: number
): [number, number, number][] {
  const face = poly.faces[faceIdx];
  const k = face.indices.length;
  if (k < 3) return [];
  if (k === 3) return [[face.indices[0], face.indices[1], face.indices[2]]];
  const { pts2d } = projectFaceTo2D(poly, faceIdx);
  const contour = pts2d.map((p) => new THREE.Vector2(p[0], p[1]));
  const trisLocal = THREE.ShapeUtils.triangulateShape(contour, []);
  if (!trisLocal.length) {
    const out: [number, number, number][] = [];
    for (let i = 1; i + 1 < k; i++) {
      out.push([face.indices[0], face.indices[i], face.indices[i + 1]]);
    }
    return out;
  }
  return trisLocal.map(([a, b, c]) => [
    face.indices[a],
    face.indices[b],
    face.indices[c],
  ]);
}

export function ensurePlanarFacesWithFaceIndex(
  poly: PolyhedronData,
  trackedFaceIdx: number
): { poly: PolyhedronData; faceIdx: number } {
  const outFaces: PolyFace[] = [];
  let mappedFaceIdx = 0;
  for (let fi = 0; fi < poly.faces.length; fi++) {
    if (fi === trackedFaceIdx) {
      mappedFaceIdx = outFaces.length;
    }
    const f = poly.faces[fi];
    if (f.indices.length <= 3) {
      outFaces.push(f);
      continue;
    }
    const n = computeFaceNormal(poly.verts, f.indices);
    const p0 = poly.verts[f.indices[0]];
    let maxDev = 0;
    for (let i = 1; i < f.indices.length; i++) {
      const p = poly.verts[f.indices[i]];
      const dev = Math.abs(
        (p[0] - p0[0]) * n.x + (p[1] - p0[1]) * n.y + (p[2] - p0[2]) * n.z
      );
      if (dev > maxDev) maxDev = dev;
    }
    if (maxDev <= 1e-4) {
      outFaces.push(f);
    } else {
      const tris = triangulatePolyFace(poly, fi);
      for (const t of tris) {
        outFaces.push({ indices: [...t], label: f.label });
      }
    }
  }
  return {
    poly: { verts: poly.verts, faces: outFaces },
    faceIdx: outFaces.length > 0 ? Math.min(mappedFaceIdx, outFaces.length - 1) : 0,
  };
}

export function ensurePlanarFaces(poly: PolyhedronData): PolyhedronData {
  return ensurePlanarFacesWithFaceIndex(poly, 0).poly;
}

export function polyhedronToObjAndBounds(polyInput: PolyhedronData): {
  objText: string;
  offsetLocal: Vec3Tuple;
  d: { x: number; y: number; z: number };
} {
  const poly = ensurePlanarFaces(cleanPolyhedron(polyInput));
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [x, y, z] of poly.verts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const dx = Math.max(maxX - minX, 1e-4);
  const dz = Math.max(maxY - minY, 1e-4);
  const dy = Math.max(maxZ - minZ, 1e-4);
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const cy = minY;

  const lines: string[] = ['# Constructor 3D Polyhedron'];
  for (const [x, y, z] of poly.verts) {
    lines.push(
      `v ${(x - cx).toFixed(6)} ${(y - cy).toFixed(6)} ${(z - cz).toFixed(6)}`
    );
  }
  poly.faces.forEach((f, fi) => {
    const tris = triangulatePolyFace(poly, fi);
    if (!tris.length) return;
    lines.push(`g face_${fi}`);
    for (const [a, b, c] of tris) {
      lines.push(`f ${a + 1} ${b + 1} ${c + 1}`);
    }
    void f;
  });

  return {
    objText: lines.join('\n'),
    offsetLocal: [cx, cy, cz],
    d: { x: +dx.toFixed(6), y: +dy.toFixed(6), z: +dz.toFixed(6) },
  };
}

export function computePolyhedronVolume(poly: PolyhedronData): number {
  let vol = 0;
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const cr = new THREE.Vector3();
  for (let fi = 0; fi < poly.faces.length; fi++) {
    const tris = triangulatePolyFace(poly, fi);
    for (const [i0, i1, i2] of tris) {
      const a = poly.verts[i0];
      const b = poly.verts[i1];
      const c = poly.verts[i2];
      va.set(a[0], a[1], a[2]);
      vb.set(b[0], b[1], b[2]);
      vc.set(c[0], c[1], c[2]);
      vol += va.dot(cr.copy(vb).cross(vc)) / 6;
    }
  }
  return Math.abs(vol);
}

/**
 * Inserts a new vertex on edge `edgePos` (`indices[edgePos] -> indices[(edgePos+1)%k]`)
 * of `faceIdx`, and also inserts the vertex into any adjacent face sharing that edge
 * so the 3D mesh remains watertight without T-junctions.
 */
export function splitPolyFaceEdge(
  poly: PolyhedronData,
  faceIdx: number,
  edgePos: number,
  newPoint3D: Vec3Tuple
): { poly: PolyhedronData; newVertIdx: number } {
  const verts = poly.verts.map((v) => [...v] as Vec3Tuple);
  const faces = poly.faces.map((f) => ({ ...f, indices: [...f.indices] }));
  const face = faces[faceIdx];
  const k = face.indices.length;
  const vA = face.indices[edgePos];
  const vB = face.indices[(edgePos + 1) % k];

  const newVertIdx = verts.length;
  verts.push([
    +newPoint3D[0].toFixed(6),
    +newPoint3D[1].toFixed(6),
    +newPoint3D[2].toFixed(6),
  ]);

  faces.forEach((f) => {
    const m = f.indices.length;
    for (let i = 0; i < m; i++) {
      const u = f.indices[i];
      const v = f.indices[(i + 1) % m];
      if ((u === vA && v === vB) || (u === vB && v === vA)) {
        f.indices.splice(i + 1, 0, newVertIdx);
        break;
      }
    }
  });

  return { poly: { verts, faces }, newVertIdx };
}

export function subdividePolyFaceEdges(
  poly: PolyhedronData,
  faceIdx: number,
  edgePositions: number[] | 'all',
  partsPerEdge: number
): PolyhedronData {
  const parts = Math.max(2, Math.min(24, Math.round(partsPerEdge)));
  const verts = poly.verts.map((v) => [...v] as Vec3Tuple);
  const faces = poly.faces.map((f) => ({ ...f, indices: [...f.indices] }));
  const targetFace = faces[faceIdx];
  const n = targetFace.indices.length;
  const posSet =
    edgePositions === 'all'
      ? new Set(Array.from({ length: n }, (_, i) => i))
      : new Set(edgePositions);

  // Record original edge pairs before inserting vertices
  const edgesToSplit: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    if (posSet.has(i)) {
      edgesToSplit.push([targetFace.indices[i], targetFace.indices[(i + 1) % n]]);
    }
  }

  for (const [vA, vB] of edgesToSplit) {
    const pA = verts[vA];
    const pB = verts[vB];
    const newIds: number[] = [];
    for (let s = 1; s < parts; s++) {
      const t = s / parts;
      const idx = verts.length;
      verts.push([
        +(pA[0] + (pB[0] - pA[0]) * t).toFixed(6),
        +(pA[1] + (pB[1] - pA[1]) * t).toFixed(6),
        +(pA[2] + (pB[2] - pA[2]) * t).toFixed(6),
      ]);
      newIds.push(idx);
    }

    faces.forEach((f) => {
      const m = f.indices.length;
      for (let i = 0; i < m; i++) {
        const u = f.indices[i];
        const v = f.indices[(i + 1) % m];
        if (u === vA && v === vB) {
          f.indices.splice(i + 1, 0, ...newIds);
          break;
        }
        if (u === vB && v === vA) {
          f.indices.splice(i + 1, 0, ...[...newIds].reverse());
          break;
        }
      }
    });
  }

  return { verts, faces };
}

/**
 * Blender-style topological face subdivision:
 * Subdivides selected polygon faces into smaller quad/triangle facets while
 * inserting edge midpoints into unselected neighbor faces so the mesh stays watertight.
 * `cuts = 1` splits each edge in half (creating 4 sub-quads per quad or 4 sub-tris per tri).
 */
export function subdividePolyhedronFaces(
  poly: PolyhedronData,
  faceIndices: number[] | 'all' = 'all',
  cuts = 1
): PolyhedronData {
  const numCuts = Math.max(1, Math.min(6, Math.round(cuts)));
  const k = numCuts + 1; // segments per edge
  const selectedSet = new Set(
    faceIndices === 'all'
      ? poly.faces.map((_, fi) => fi)
      : faceIndices.filter((fi) => fi >= 0 && fi < poly.faces.length)
  );
  if (selectedSet.size === 0) return poly;

  const verts: Vec3Tuple[] = poly.verts.map((v) => [...v] as Vec3Tuple);
  const edgeMap = new Map<string, number[]>();

  const ensureEdgeSub = (u: number, v: number): number[] => {
    const low = Math.min(u, v);
    const high = Math.max(u, v);
    const key = `${low}_${high}`;
    let ids = edgeMap.get(key);
    if (!ids) {
      const pA = verts[low];
      const pB = verts[high];
      ids = [];
      for (let s = 1; s < k; s++) {
        const t = s / k;
        const nv = verts.length;
        verts.push([
          +(pA[0] + (pB[0] - pA[0]) * t).toFixed(6),
          +(pA[1] + (pB[1] - pA[1]) * t).toFixed(6),
          +(pA[2] + (pB[2] - pA[2]) * t).toFixed(6),
        ]);
        ids.push(nv);
      }
      edgeMap.set(key, ids);
    }
    return u < v ? ids : [...ids].reverse();
  };

  // Pre-subdivide all edges belonging to selected faces
  for (const fi of selectedSet) {
    const idx = poly.faces[fi].indices;
    const n = idx.length;
    for (let i = 0; i < n; i++) {
      ensureEdgeSub(idx[i], idx[(i + 1) % n]);
    }
  }

  const getExistingEdgeInterior = (u: number, v: number): number[] => {
    const low = Math.min(u, v);
    const high = Math.max(u, v);
    const ids = edgeMap.get(`${low}_${high}`);
    if (!ids) return [];
    return u < v ? ids : [...ids].reverse();
  };

  const subdivideTri = (
    a: number,
    b: number,
    c: number,
    labelPrefix: string,
    outFaces: PolyFace[]
  ) => {
    const pA = verts[a];
    const pB = verts[b];
    const pC = verts[c];
    const ab = ensureEdgeSub(a, b);
    const ac = ensureEdgeSub(a, c);
    const bc = ensureEdgeSub(b, c);

    const grid: number[][] = [];
    for (let r = 0; r <= k; r++) {
      const row: number[] = [];
      for (let cIdx = 0; cIdx <= k - r; cIdx++) {
        if (r === 0 && cIdx === 0) row.push(a);
        else if (r === 0 && cIdx === k) row.push(b);
        else if (r === k && cIdx === 0) row.push(c);
        else if (r === 0) row.push(ab[cIdx - 1]);
        else if (cIdx === 0) row.push(ac[r - 1]);
        else if (r + cIdx === k) row.push(bc[r - 1]);
        else {
          const wb = cIdx / k;
          const wc = r / k;
          const wa = 1 - wb - wc;
          const nv = verts.length;
          verts.push([
            +(wa * pA[0] + wb * pB[0] + wc * pC[0]).toFixed(6),
            +(wa * pA[1] + wb * pB[1] + wc * pC[1]).toFixed(6),
            +(wa * pA[2] + wb * pB[2] + wc * pC[2]).toFixed(6),
          ]);
          row.push(nv);
        }
      }
      grid.push(row);
    }

    let subN = 1;
    for (let r = 0; r < k; r++) {
      for (let cIdx = 0; cIdx < k - r; cIdx++) {
        outFaces.push({
          indices: [grid[r][cIdx], grid[r][cIdx + 1], grid[r + 1][cIdx]],
          label: `${labelPrefix}·${subN++}`,
        });
        if (cIdx + 1 < k - r) {
          outFaces.push({
            indices: [grid[r][cIdx + 1], grid[r + 1][cIdx + 1], grid[r + 1][cIdx]],
            label: `${labelPrefix}·${subN++}`,
          });
        }
      }
    }
  };

  const isConvex2D = (pts2d: Vec2[]): boolean => {
    const n = pts2d.length;
    if (n < 3) return false;
    let sign = 0;
    for (let i = 0; i < n; i++) {
      const a = pts2d[i];
      const b = pts2d[(i + 1) % n];
      const c = pts2d[(i + 2) % n];
      const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(cross) < 1e-8) continue;
      if (sign === 0) sign = cross > 0 ? 1 : -1;
      else if ((cross > 0 ? 1 : -1) !== sign) return false;
    }
    return true;
  };

  const outFaces: PolyFace[] = [];

  for (let fi = 0; fi < poly.faces.length; fi++) {
    const f = poly.faces[fi];
    const idx = f.indices;
    const n = idx.length;

    if (!selectedSet.has(fi)) {
      // Unselected neighbor face: insert shared edge vertices to prevent T-junction cracks
      const nextIndices: number[] = [];
      for (let i = 0; i < n; i++) {
        const u = idx[i];
        const v = idx[(i + 1) % n];
        nextIndices.push(u, ...getExistingEdgeInterior(u, v));
      }
      outFaces.push({ indices: nextIndices, label: f.label });
      continue;
    }

    const baseLabel = f.label || `Cara ${fi + 1}`;

    if (n === 3) {
      subdivideTri(idx[0], idx[1], idx[2], baseLabel, outFaces);
    } else if (n === 4) {
      const [v0, v1, v2, v3] = idx;
      const p00 = verts[v0];
      const p10 = verts[v1];
      const p11 = verts[v2];
      const p01 = verts[v3];

      const e01 = getExistingEdgeInterior(v0, v1);
      const e12 = getExistingEdgeInterior(v1, v2);
      const e32 = getExistingEdgeInterior(v3, v2);
      const e03 = getExistingEdgeInterior(v0, v3);

      const grid: number[][] = Array.from({ length: k + 1 }, () =>
        new Array<number>(k + 1).fill(0)
      );
      for (let s = 0; s <= k; s++) {
        for (let t = 0; t <= k; t++) {
          if (s === 0 && t === 0) grid[s][t] = v0;
          else if (s === k && t === 0) grid[s][t] = v1;
          else if (s === k && t === k) grid[s][t] = v2;
          else if (s === 0 && t === k) grid[s][t] = v3;
          else if (t === 0) grid[s][t] = e01[s - 1];
          else if (s === k) grid[s][t] = e12[t - 1];
          else if (t === k) grid[s][t] = e32[s - 1];
          else if (s === 0) grid[s][t] = e03[t - 1];
          else {
            const u = s / k;
            const v = t / k;
            const w00 = (1 - u) * (1 - v);
            const w10 = u * (1 - v);
            const w11 = u * v;
            const w01 = (1 - u) * v;
            const nv = verts.length;
            verts.push([
              +(w00 * p00[0] + w10 * p10[0] + w11 * p11[0] + w01 * p01[0]).toFixed(6),
              +(w00 * p00[1] + w10 * p10[1] + w11 * p11[1] + w01 * p01[1]).toFixed(6),
              +(w00 * p00[2] + w10 * p10[2] + w11 * p11[2] + w01 * p01[2]).toFixed(6),
            ]);
            grid[s][t] = nv;
          }
        }
      }

      let subN = 1;
      for (let t = 0; t < k; t++) {
        for (let s = 0; s < k; s++) {
          outFaces.push({
            indices: [grid[s][t], grid[s + 1][t], grid[s + 1][t + 1], grid[s][t + 1]],
            label: `${baseLabel}·${subN++}`,
          });
        }
      }
    } else {
      const { pts2d } = projectFaceTo2D(poly, fi);
      if (k === 2 && isConvex2D(pts2d)) {
        // Catmull-Clark style N-gon split into N clean quads around face centroid
        let cx = 0;
        let cy = 0;
        let cz = 0;
        for (const vi of idx) {
          cx += verts[vi][0];
          cy += verts[vi][1];
          cz += verts[vi][2];
        }
        const cIdx = verts.length;
        verts.push([+(cx / n).toFixed(6), +(cy / n).toFixed(6), +(cz / n).toFixed(6)]);
        for (let i = 0; i < n; i++) {
          const cur = idx[i];
          const nxt = idx[(i + 1) % n];
          const prv = idx[(i - 1 + n) % n];
          const mCur = getExistingEdgeInterior(cur, nxt)[0];
          const mPrv = getExistingEdgeInterior(prv, cur)[0];
          outFaces.push({
            indices: [cur, mCur, cIdx, mPrv],
            label: `${baseLabel}·${i + 1}`,
          });
        }
      } else {
        // Concave N-gon or multi-cut N-gon: triangulate & subdivide triangles seamlessly
        const tris = triangulatePolyFace(poly, fi);
        tris.forEach(([a, b, c], ti) => {
          subdivideTri(a, b, c, `${baseLabel}·T${ti + 1}`, outFaces);
        });
      }
    }
  }

  return { verts, faces: outFaces };
}

function pointCollinearOnSeg3D(
  p: Vec3Tuple,
  a: Vec3Tuple,
  b: Vec3Tuple,
  eps: number
): boolean {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const lenSq = abx * abx + aby * aby + abz * abz;
  if (lenSq < 1e-12) return false;
  const apx = p[0] - a[0];
  const apy = p[1] - a[1];
  const apz = p[2] - a[2];
  const t = (apx * abx + apy * aby + apz * abz) / lenSq;
  if (t < -1e-4 || t > 1 + 1e-4) return false;
  const px = a[0] + t * abx;
  const py = a[1] + t * aby;
  const pz = a[2] + t * abz;
  return Math.hypot(p[0] - px, p[1] - py, p[2] - pz) <= eps;
}

function buildRimCycleFromFaces(facesSubset: PolyFace[]): number[] | null {
  const halfSet = new Set<string>();
  const allEdges: [number, number][] = [];
  for (const f of facesSubset) {
    const k = f.indices.length;
    for (let i = 0; i < k; i++) {
      const u = f.indices[i];
      const v = f.indices[(i + 1) % k];
      if (u === v) continue;
      halfSet.add(`${u}_${v}`);
      allEdges.push([u, v]);
    }
  }
  const nextMap = new Map<number, number[]>();
  const unmatched: [number, number][] = [];
  for (const [u, v] of allEdges) {
    if (!halfSet.has(`${v}_${u}`)) {
      unmatched.push([u, v]);
      const list = nextMap.get(u) || [];
      list.push(v);
      nextMap.set(u, list);
    }
  }
  if (unmatched.length < 3) return null;
  for (const list of nextMap.values()) {
    if (list.length !== 1) return null;
  }
  const start = unmatched[0][0];
  const loop: number[] = [];
  let cur = start;
  const visited = new Set<number>();
  while (!visited.has(cur)) {
    visited.add(cur);
    loop.push(cur);
    const nextList = nextMap.get(cur);
    if (!nextList || nextList.length !== 1) return null;
    cur = nextList[0];
  }
  if (cur !== start || visited.size !== unmatched.length || loop.length < 3) {
    return null;
  }
  return loop;
}

/**
 * Blender-style vertex dissolve:
 * Removes the requested vertices from a closed 3D polyhedron without punching holes
 * or leaving T-junction cracks. Adjacent coplanar faces merge automatically, collinear
 * seam midpoints drop cleanly, and non-planar corners cap smoothly when valid.
 */
export function dissolvePolyhedronVertices(
  polyInput: PolyhedronData,
  vertIdsInput: Iterable<number>
): { poly: PolyhedronData | null; reason?: string } {
  const targets = Array.from(new Set(vertIdsInput));
  if (!targets.length) return { poly: polyInput };

  const verts = polyInput.verts.map((v) => [...v] as Vec3Tuple);
  let faces: PolyFace[] = polyInput.faces.map((f) => ({
    indices: [...f.indices],
    label: f.label,
  }));

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [x, y, z] of verts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const diag = Math.max(Math.hypot(maxX - minX, maxY - minY, maxZ - minZ), 1e-3);
  const colEps = Math.max(1e-4, diag * 5e-4);

  for (const vId of targets) {
    let incIndices = faces
      .map((f, fi) => (f.indices.includes(vId) ? fi : -1))
      .filter((fi) => fi >= 0);
    if (!incIndices.length) continue;

    // 1. Merge coplanar edge-adjacent faces around vId so subdivided face patches dissolve cleanly
    if (incIndices.length >= 2) {
      const planes = incIndices.map((fi) => {
        const f = faces[fi];
        const n = computeFaceNormal(verts, f.indices);
        const p = verts[f.indices[0]];
        const d = -(n.x * p[0] + n.y * p[1] + n.z * p[2]);
        return { n, d };
      });
      const m = incIndices.length;
      const adj: number[][] = Array.from({ length: m }, () => []);
      for (let a = 0; a < m; a++) {
        for (let b = a + 1; b < m; b++) {
          if (
            planes[a].n.dot(planes[b].n) > 0.999 &&
            Math.abs(planes[a].d - planes[b].d) <= colEps * 2
          ) {
            const fA = faces[incIndices[a]].indices;
            const fB = faces[incIndices[b]].indices;
            let shared = false;
            for (let i = 0; i < fA.length && !shared; i++) {
              const u = fA[i];
              const w = fA[(i + 1) % fA.length];
              for (let j = 0; j < fB.length; j++) {
                if (fB[j] === w && fB[(j + 1) % fB.length] === u) {
                  shared = true;
                  break;
                }
              }
            }
            if (shared) {
              adj[a].push(b);
              adj[b].push(a);
            }
          }
        }
      }

      const seenComp = new Array<boolean>(m).fill(false);
      const mergedAway = new Set<number>();
      const addedFaces: PolyFace[] = [];
      for (let i = 0; i < m; i++) {
        if (seenComp[i]) continue;
        const comp: number[] = [];
        const stack = [i];
        seenComp[i] = true;
        while (stack.length) {
          const cur = stack.pop()!;
          comp.push(cur);
          for (const nb of adj[cur]) {
            if (!seenComp[nb]) {
              seenComp[nb] = true;
              stack.push(nb);
            }
          }
        }
        if (comp.length >= 2) {
          const subset = comp.map((ci) => faces[incIndices[ci]]);
          const rim = buildRimCycleFromFaces(subset);
          if (rim && rim.length >= 3) {
            comp.forEach((ci) => mergedAway.add(incIndices[ci]));
            addedFaces.push({
              indices: rim,
              label: faces[incIndices[comp[0]]].label,
            });
          }
        }
      }
      if (mergedAway.size > 0) {
        faces = [
          ...faces.filter((_, fi) => !mergedAway.has(fi)),
          ...addedFaces,
        ];
        incIndices = faces
          .map((f, fi) => (f.indices.includes(vId) ? fi : -1))
          .filter((fi) => fi >= 0);
      }
    }

    if (!incIndices.length) continue;

    // 2. If vId is now strictly collinear along an edge in every face that still contains it, drop it
    const allCollinearDroppable = incIndices.every((fi) => {
      const idx = faces[fi].indices;
      if (idx.length < 4) return false;
      const pos = idx.indexOf(vId);
      const prev = idx[(pos - 1 + idx.length) % idx.length];
      const nxt = idx[(pos + 1) % idx.length];
      return pointCollinearOnSeg3D(verts[vId], verts[prev], verts[nxt], colEps);
    });
    if (allCollinearDroppable) {
      for (const fi of incIndices) {
        faces[fi].indices = faces[fi].indices.filter((vi) => vi !== vId);
      }
      continue;
    }

    // 3. If vId sits on the perimeter of one large planar N-gon (e.g. Cone/Cylinder base >= 5 verts)
    // and touches small adjacent side faces, keep the N-gon planar by dropping vId from it
    // and capping only the remaining small side faces' rim.
    if (incIndices.length >= 3) {
      const largeIdxPos = incIndices.findIndex(
        (fi) => faces[fi].indices.length >= 5
      );
      if (largeIdxPos >= 0) {
        const bigFi = incIndices[largeIdxPos];
        const otherInc = incIndices.filter((_, idx) => idx !== largeIdxPos);
        const otherSubset = otherInc.map((fi) => faces[fi]);
        const smallRim = buildRimCycleFromFaces(otherSubset);
        const bigIdx = faces[bigFi].indices;
        const posInBig = bigIdx.indexOf(vId);
        const prevBig = bigIdx[(posInBig - 1 + bigIdx.length) % bigIdx.length];
        const nextBig = bigIdx[(posInBig + 1) % bigIdx.length];
        if (
          smallRim &&
          smallRim.length >= 4 &&
          smallRim.includes(prevBig) &&
          smallRim.includes(nextBig)
        ) {
          const cleanSmallRim = smallRim.filter((vi) => vi !== vId);
          if (cleanSmallRim.length >= 3) {
            const updatedBig: PolyFace = {
              indices: bigIdx.filter((vi) => vi !== vId),
              label: faces[bigFi].label,
            };
            const capFromSmall: PolyFace[] = [];
            const baseLbl = otherSubset[0]?.label;
            if (cleanSmallRim.length === 3) {
              capFromSmall.push({ indices: cleanSmallRim, label: baseLbl });
            } else {
              const tris = triangulatePolyFace(
                { verts, faces: [{ indices: cleanSmallRim, label: baseLbl }] },
                0
              );
              if (tris.length) {
                tris.forEach((tri) =>
                  capFromSmall.push({ indices: [...tri], label: baseLbl })
                );
              }
            }
            if (capFromSmall.length > 0) {
              const removeSet = new Set(incIndices);
              const candidateFaces = [
                ...faces.filter((_, fi) => !removeSet.has(fi)),
                updatedBig,
                ...capFromSmall,
              ];
              const candPoly = cleanPolyhedron({ verts, faces: candidateFaces });
              if (candPoly.faces.length >= 4 && computePolyhedronVolume(candPoly) > 1e-7) {
                faces = candidateFaces;
                continue;
              }
            }
          }
        }
      }
    }

    // 4. Otherwise dissolve the 3D umbrella of faces around vId and cap its outer rim
    const incSet = new Set(incIndices);
    const remainingFaces = faces.filter((_, fi) => !incSet.has(fi));
    if (remainingFaces.length + 1 < 4) {
      return {
        poly: null,
        reason:
          'No se puede quitar ese vértice porque el cuerpo 3D quedaría con menos de 4 caras.',
      };
    }

    const incSubset = incIndices.map((fi) => faces[fi]);
    const rimLoop = buildRimCycleFromFaces(incSubset);
    if (!rimLoop || rimLoop.includes(vId)) {
      return {
        poly: null,
        reason:
          'No se puede disolver ese vértice porque abriría o deformaría el contorno cerrado de la malla.',
      };
    }

    const rimNormal = computeFaceNormal(verts, rimLoop);
    const p0 = verts[rimLoop[0]];
    let maxDev = 0;
    for (let i = 1; i < rimLoop.length; i++) {
      const p = verts[rimLoop[i]];
      const dev = Math.abs(
        (p[0] - p0[0]) * rimNormal.x +
          (p[1] - p0[1]) * rimNormal.y +
          (p[2] - p0[2]) * rimNormal.z
      );
      if (dev > maxDev) maxDev = dev;
    }

    const baseLabel = incSubset[0]?.label;
    const capFaces: PolyFace[] = [];
    if (maxDev <= colEps * 2) {
      capFaces.push({ indices: rimLoop, label: baseLabel });
    } else {
      const tmpPoly: PolyhedronData = {
        verts,
        faces: [{ indices: rimLoop, label: baseLabel }],
      };
      const tris = triangulatePolyFace(tmpPoly, 0);
      if (!tris.length) {
        return {
          poly: null,
          reason: 'No se pudo cerrar el hueco alrededor de ese vértice.',
        };
      }
      tris.forEach((tri) => capFaces.push({ indices: [...tri], label: baseLabel }));
    }

    const candidateFaces = [...remainingFaces, ...capFaces];
    if (candidateFaces.length < 4) {
      return {
        poly: null,
        reason: 'No se puede quitar ese vértice porque colapsaría el sólido 3D.',
      };
    }

    const candidatePoly = cleanPolyhedron({ verts, faces: candidateFaces });
    if (
      candidatePoly.faces.length < 4 ||
      computePolyhedronVolume(candidatePoly) <= 1e-7
    ) {
      return {
        poly: null,
        reason: 'No se puede quitar ese vértice porque anularía el volumen del cuerpo.',
      };
    }

    faces = candidateFaces;
  }

  const finalPoly = cleanPolyhedron({ verts, faces });
  if (finalPoly.faces.length < 4 || computePolyhedronVolume(finalPoly) <= 1e-7) {
    return {
      poly: null,
      reason: 'No se pudo completar el borrado sin abrir la malla.',
    };
  }
  return { poly: finalPoly };
}

export function splitDisconnectedComponents(poly: PolyhedronData): PolyhedronData[] {
  const nFaces = poly.faces.length;
  if (nFaces === 0) return [];
  const vertToFaces = new Map<number, number[]>();
  poly.faces.forEach((f, fi) => {
    for (const vi of f.indices) {
      const list = vertToFaces.get(vi) || [];
      list.push(fi);
      vertToFaces.set(vi, list);
    }
  });

  const visited = new Array<boolean>(nFaces).fill(false);
  const comps: PolyhedronData[] = [];

  for (let i = 0; i < nFaces; i++) {
    if (visited[i]) continue;
    const stack = [i];
    visited[i] = true;
    const compFaces: PolyFace[] = [];
    while (stack.length) {
      const fi = stack.pop()!;
      const f = poly.faces[fi];
      compFaces.push(f);
      for (const vi of f.indices) {
        const neighbors = vertToFaces.get(vi) || [];
        for (const nb of neighbors) {
          if (!visited[nb]) {
            visited[nb] = true;
            stack.push(nb);
          }
        }
      }
    }
    const cleaned = cleanPolyhedron({ verts: poly.verts, faces: compFaces });
    if (cleaned.faces.length >= 4 && computePolyhedronVolume(cleaned) > 1e-8) {
      comps.push(cleaned);
    }
  }
  return comps;
}

function buildCapFacesFromOpenShell(
  verts: Vec3Tuple[],
  shellFaces: PolyFace[],
  capNormal: THREE.Vector3,
  eps: number
): PolyFace[] {
  const halfSet = new Set<string>();
  const allHalfs: [number, number][] = [];
  for (const f of shellFaces) {
    const k = f.indices.length;
    for (let i = 0; i < k; i++) {
      const u = f.indices[i];
      const v = f.indices[(i + 1) % k];
      if (u === v) continue;
      halfSet.add(`${u}_${v}`);
      allHalfs.push([u, v]);
    }
  }

  // Reverse unmatched boundary edges (v -> u) to close the shell
  const nextMap = new Map<number, number[]>();
  const reversedEdges: [number, number][] = [];
  for (const [u, v] of allHalfs) {
    if (!halfSet.has(`${v}_${u}`)) {
      reversedEdges.push([v, u]);
      const list = nextMap.get(v) || [];
      list.push(u);
      nextMap.set(v, list);
    }
  }

  if (reversedEdges.length < 3) return [];

  // Orthonormal basis on the cap plane for ordering/loop validation
  const ref =
    Math.abs(capNormal.y) < 0.9
      ? new THREE.Vector3(0, 1, 0)
      : new THREE.Vector3(1, 0, 0);
  const uAx = new THREE.Vector3().crossVectors(ref, capNormal).normalize();
  const vAx = new THREE.Vector3().crossVectors(capNormal, uAx).normalize();

  const loops: number[][] = [];
  const used = new Set<string>();

  for (const [startU, startV] of reversedEdges) {
    if (used.has(`${startU}_${startV}`)) continue;
    const loop: number[] = [startU];
    used.add(`${startU}_${startV}`);
    let prev = startU;
    let cur = startV;
    let guard = 0;
    while (cur !== startU && guard < 10000) {
      loop.push(cur);
      const candidates = (nextMap.get(cur) || []).filter(
        (nxt) => !used.has(`${cur}_${nxt}`)
      );
      if (!candidates.length) break;
      let chosen = candidates[0];
      if (candidates.length > 1) {
        // Pick tightest right/CCW turn on cap plane
        const pPrev = verts[prev];
        const pCur = verts[cur];
        const inAng = Math.atan2(
          (pPrev[0] - pCur[0]) * vAx.x +
            (pPrev[1] - pCur[1]) * vAx.y +
            (pPrev[2] - pCur[2]) * vAx.z,
          (pPrev[0] - pCur[0]) * uAx.x +
            (pPrev[1] - pCur[1]) * uAx.y +
            (pPrev[2] - pCur[2]) * uAx.z
        );
        let bestDiff = Infinity;
        for (const nxt of candidates) {
          const pN = verts[nxt];
          const outAng = Math.atan2(
            (pN[0] - pCur[0]) * vAx.x +
              (pN[1] - pCur[1]) * vAx.y +
              (pN[2] - pCur[2]) * vAx.z,
            (pN[0] - pCur[0]) * uAx.x +
              (pN[1] - pCur[1]) * uAx.y +
              (pN[2] - pCur[2]) * uAx.z
          );
          let diff = inAng - outAng;
          while (diff <= 1e-6) diff += Math.PI * 2;
          if (diff < bestDiff) {
            bestDiff = diff;
            chosen = nxt;
          }
        }
      }
      used.add(`${cur}_${chosen}`);
      prev = cur;
      cur = chosen;
      guard++;
    }
    if (cur === startU && loop.length >= 3) {
      loops.push(loop);
    }
  }

  void eps;
  if (loops.length <= 1) {
    return loops.map((lp) => ({ indices: lp, label: 'Corte' }));
  }

  // Separate outer (positive area in cap plane) from holes (negative area)
  const loop2d = loops.map((lp) =>
    lp.map((vi) => {
      const p = verts[vi];
      return [
        p[0] * uAx.x + p[1] * uAx.y + p[2] * uAx.z,
        p[0] * vAx.x + p[1] * vAx.y + p[2] * vAx.z,
      ] as Vec2;
    })
  );
  const areas = loop2d.map((l) => signedPolygonArea(l));
  const hasHoles = areas.some((a) => a < -1e-7);
  if (!hasHoles) {
    return loops.map((lp) => ({ indices: lp, label: 'Corte' }));
  }

  // Triangulate outers with enclosed holes
  const outFaces: PolyFace[] = [];
  const pointIn = (pt: Vec2, poly2: Vec2[]) => {
    let inside = false;
    for (let i = 0, j = poly2.length - 1; i < poly2.length; j = i++) {
      const xi = poly2[i][0];
      const yi = poly2[i][1];
      const xj = poly2[j][0];
      const yj = poly2[j][1];
      if (
        yi > pt[1] !== yj > pt[1] &&
        pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi + 1e-30) + xi
      ) {
        inside = !inside;
      }
    }
    return inside;
  };

  for (let i = 0; i < loops.length; i++) {
    if (areas[i] <= 1e-7) continue;
    const holeIndices: number[] = [];
    const holeContours: THREE.Vector2[][] = [];
    for (let j = 0; j < loops.length; j++) {
      if (areas[j] >= -1e-7) continue;
      if (pointIn(loop2d[j][0], loop2d[i])) {
        holeIndices.push(j);
        holeContours.push(loop2d[j].map((p) => new THREE.Vector2(p[0], p[1])));
      }
    }
    if (holeContours.length === 0) {
      outFaces.push({ indices: loops[i], label: 'Corte' });
    } else {
      const flatVertIds = [
        ...loops[i],
        ...holeIndices.flatMap((hi) => loops[hi]),
      ];
      const outerC = loop2d[i].map((p) => new THREE.Vector2(p[0], p[1]));
      const tris = THREE.ShapeUtils.triangulateShape(outerC, holeContours);
      for (const [a, b, c] of tris) {
        outFaces.push({
          indices: [flatVertIds[a], flatVertIds[b], flatVertIds[c]],
          label: 'Corte',
        });
      }
    }
  }
  return outFaces;
}

/**
 * Slices a closed 3D polyhedron by an infinite plane `(planePoint, planeNormal)`
 * into clean closed polyhedral components (supports concave solids & disconnected islands).
 */
export function slicePolyhedronByPlane(
  poly: PolyhedronData,
  planePoint: THREE.Vector3,
  planeNormalInput: THREE.Vector3
): PolyhedronData[] {
  const planeNormal = planeNormalInput.clone().normalize();
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [x, y, z] of poly.verts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const diag = Math.max(Math.hypot(maxX - minX, maxY - minY, maxZ - minZ), 1e-3);
  const eps = Math.max(1e-6, diag * 1e-5);

  let hasPos = false;
  let hasNeg = false;
  for (const p of poly.verts) {
    const d =
      (p[0] - planePoint.x) * planeNormal.x +
      (p[1] - planePoint.y) * planeNormal.y +
      (p[2] - planePoint.z) * planeNormal.z;
    if (d > eps) hasPos = true;
    else if (d < -eps) hasNeg = true;
  }
  if (!hasPos || !hasNeg) return [poly];

  const verts: Vec3Tuple[] = poly.verts.map((v) => [...v] as Vec3Tuple);
  const getOrAddVert = (pt: THREE.Vector3): number => {
    for (let i = 0; i < verts.length; i++) {
      if (
        Math.hypot(verts[i][0] - pt.x, verts[i][1] - pt.y, verts[i][2] - pt.z) <=
        eps * 1.5
      ) {
        return i;
      }
    }
    verts.push([+pt.x.toFixed(6), +pt.y.toFixed(6), +pt.z.toFixed(6)]);
    return verts.length - 1;
  };

  const posFaces: PolyFace[] = [];
  const negFaces: PolyFace[] = [];

  for (let fi = 0; fi < poly.faces.length; fi++) {
    const face = poly.faces[fi];
    const { pts2d, basis } = projectFaceTo2D(poly, fi);
    const a = planeNormal.dot(basis.uAxis);
    const b = planeNormal.dot(basis.vAxis);
    const c = planeNormal.dot(basis.origin.clone().sub(planePoint));
    const abLenSq = a * a + b * b;

    if (abLenSq < 1e-10) {
      // Face is parallel to cutting plane
      if (c >= 0) posFaces.push({ indices: [...face.indices], label: face.label });
      else negFaces.push({ indices: [...face.indices], label: face.label });
      continue;
    }

    // 2D intersection line: a*u + b*v + c = 0
    const q0: Vec2 = [(-a * c) / abLenSq, (-b * c) / abLenSq];
    const abLen = Math.sqrt(abLenSq);
    const dir2d: Vec2 = [-b / abLen, a / abLen];
    const span = diag * 3;
    const cutSeg: [Vec2, Vec2] = [
      [q0[0] - dir2d[0] * span, q0[1] - dir2d[1] * span],
      [q0[0] + dir2d[0] * span, q0[1] + dir2d[1] * span],
    ];

    const cleaned2d = cleanDuplicateConsecutive(pts2d, eps * 0.5);
    const pieces2d = splitPolygonByCuts(cleaned2d, [cutSeg]);
    const listToCheck = pieces2d.length ? pieces2d : [cleaned2d];

    for (const sub2d of listToCheck) {
      let cu = 0;
      let cv = 0;
      for (const p2 of sub2d) {
        cu += p2[0];
        cv += p2[1];
      }
      cu /= sub2d.length;
      cv /= sub2d.length;
      const dist = a * cu + b * cv + c;
      const idxList: number[] = [];
      for (const [u, v] of sub2d) {
        const wPt = basis.origin
          .clone()
          .addScaledVector(basis.uAxis, u)
          .addScaledVector(basis.vAxis, v);
        const vi = getOrAddVert(wPt);
        if (!idxList.length || idxList[idxList.length - 1] !== vi) {
          idxList.push(vi);
        }
      }
      if (idxList.length > 1 && idxList[0] === idxList[idxList.length - 1]) {
        idxList.pop();
      }
      if (idxList.length < 3) continue;
      if (dist >= 0) posFaces.push({ indices: idxList, label: face.label });
      else negFaces.push({ indices: idxList, label: face.label });
    }
  }

  const posCaps = buildCapFacesFromOpenShell(verts, posFaces, planeNormal.clone().negate(), eps);
  const negCaps = buildCapFacesFromOpenShell(verts, negFaces, planeNormal, eps);

  const result: PolyhedronData[] = [];
  if (posFaces.length >= 3 && posCaps.length >= 1) {
    result.push(...splitDisconnectedComponents({ verts, faces: [...posFaces, ...posCaps] }));
  }
  if (negFaces.length >= 3 && negCaps.length >= 1) {
    result.push(...splitDisconnectedComponents({ verts, faces: [...negFaces, ...negCaps] }));
  }

  return result.length ? result : [poly];
}

export function slicePolyhedronByCutsOnFace(
  poly: PolyhedronData,
  faceIdx: number,
  cuts2d: [Vec2, Vec2][]
): PolyhedronData[] {
  if (!cuts2d.length || faceIdx < 0 || faceIdx >= poly.faces.length) return [poly];
  const basis = getFaceBasis(poly, faceIdx);
  let solids: PolyhedronData[] = [poly];

  for (const [a2, b2] of cuts2d) {
    const pA = basis.origin
      .clone()
      .addScaledVector(basis.uAxis, a2[0])
      .addScaledVector(basis.vAxis, a2[1]);
    const pB = basis.origin
      .clone()
      .addScaledVector(basis.uAxis, b2[0])
      .addScaledVector(basis.vAxis, b2[1]);
    const dir = pB.clone().sub(pA);
    if (dir.lengthSq() < 1e-10) continue;
    dir.normalize();
    const cutNormal = new THREE.Vector3().crossVectors(dir, basis.normal).normalize();
    if (cutNormal.lengthSq() < 1e-8) continue;

    const nextSolids: PolyhedronData[] = [];
    for (const s of solids) {
      nextSolids.push(...slicePolyhedronByPlane(s, pA, cutNormal));
    }
    solids = nextSolids;
  }

  // Sort predictably in the active face's 2D plane (top-to-bottom vAxis, then left-to-right uAxis)
  // so block indices S1, S2... match polygon parts P1, P2... drawn on the 2D canvas.
  const faceCentroidUV = (s: PolyhedronData): [number, number] => {
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (const p of s.verts) {
      cx += p[0];
      cy += p[1];
      cz += p[2];
    }
    const n = s.verts.length || 1;
    const rx = cx / n - basis.origin.x;
    const ry = cy / n - basis.origin.y;
    const rz = cz / n - basis.origin.z;
    return [
      rx * basis.uAxis.x + ry * basis.uAxis.y + rz * basis.uAxis.z,
      rx * basis.vAxis.x + ry * basis.vAxis.y + rz * basis.vAxis.z,
    ];
  };
  solids.sort((a, b) => {
    const [au, av] = faceCentroidUV(a);
    const [bu, bv] = faceCentroidUV(b);
    if (Math.abs(bv - av) > 0.04) return bv - av;
    return au - bu;
  });

  return solids;
}

export function faceCenter3D(poly: PolyhedronData, faceIdx: number): Vec3Tuple {
  const f = poly.faces[faceIdx];
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const vi of f.indices) {
    const p = poly.verts[vi];
    cx += p[0];
    cy += p[1];
    cz += p[2];
  }
  const n = f.indices.length || 1;
  return [cx / n, cy / n, cz / n];
}

export function describeFaceFacing(
  poly: PolyhedronData,
  faceIdx: number,
  euler?: THREE.Euler
): string {
  const n = computeFaceNormal(poly.verts, poly.faces[faceIdx].indices);
  if (euler) n.applyEuler(euler);
  // Convert Three.js world (wx, wy, wz) to user coords (ux = wx, uy = -wz, uz = wy)
  const ux = n.x;
  const uy = -n.z;
  const uz = n.y;
  const ax = Math.abs(ux);
  const ay = Math.abs(uy);
  const az = Math.abs(uz);

  if (az >= ax && az >= ay) {
    if (az > 0.92) return uz > 0 ? 'Arriba (+Z)' : 'Abajo (-Z)';
    return uz > 0 ? 'Inclinada sup.' : 'Inclinada inf.';
  }
  if (ay >= ax && ay >= az) {
    if (ay > 0.92) return uy > 0 ? 'Fondo (+Y)' : 'Frente (-Y)';
    return uy > 0 ? 'Inclinada fondo' : 'Inclinada frente';
  }
  if (ax > 0.92) return ux > 0 ? 'Derecha (+X)' : 'Izquierda (-X)';
  return ux > 0 ? 'Inclinada der.' : 'Inclinada izq.';
}

export function buildBufferGeometryFromPolyhedron(
  polyInput: PolyhedronData,
  offsetLocal: Vec3Tuple,
  d: { x: number; y: number; z: number }
): THREE.BufferGeometry {
  const poly = cleanPolyhedron(polyInput);
  const pos: number[] = [];
  const uvs: number[] = [];

  for (let fi = 0; fi < poly.faces.length; fi++) {
    const tris = triangulatePolyFace(poly, fi);
    const basis = getFaceBasis(poly, fi);
    for (const [i0, i1, i2] of tris) {
      for (const vi of [i0, i1, i2]) {
        const p = poly.verts[vi];
        pos.push(
          (p[0] - offsetLocal[0]) / d.x,
          (p[1] - offsetLocal[1]) / d.z,
          (p[2] - offsetLocal[2]) / d.y
        );
        const relX = p[0] - basis.origin.x;
        const relY = p[1] - basis.origin.y;
        const relZ = p[2] - basis.origin.z;
        uvs.push(
          relX * basis.uAxis.x + relY * basis.uAxis.y + relZ * basis.uAxis.z + 0.5,
          relX * basis.vAxis.x + relY * basis.vAxis.y + relZ * basis.vAxis.z + 0.5
        );
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function buildPolygonEdgeGeometryFromPolyhedron(
  polyInput: PolyhedronData,
  offsetLocal: Vec3Tuple,
  d: { x: number; y: number; z: number }
): THREE.BufferGeometry {
  const poly = cleanPolyhedron(polyInput);
  const positions: number[] = [];
  const seen = new Set<string>();
  for (const f of poly.faces) {
    const k = f.indices.length;
    for (let i = 0; i < k; i++) {
      const a = f.indices[i];
      const b = f.indices[(i + 1) % k];
      if (a === b) continue;
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const pa = poly.verts[a];
      const pb = poly.verts[b];
      positions.push(
        (pa[0] - offsetLocal[0]) / d.x,
        (pa[1] - offsetLocal[1]) / d.z,
        (pa[2] - offsetLocal[2]) / d.y,
        (pb[0] - offsetLocal[0]) / d.x,
        (pb[1] - offsetLocal[1]) / d.z,
        (pb[2] - offsetLocal[2]) / d.y
      );
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geo;
}

export function computePolyhedronBounds(poly: PolyhedronData): {
  offsetLocal: Vec3Tuple;
  d: { x: number; y: number; z: number };
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  const usedVerts = new Set<number>();
  for (const f of poly.faces) {
    for (const vi of f.indices) usedVerts.add(vi);
  }
  const iter = usedVerts.size > 0 ? usedVerts : poly.verts.map((_, i) => i);
  for (const vi of iter) {
    const p = poly.verts[vi];
    if (!p) continue;
    if (p[0] < minX) minX = p[0];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
    if (p[2] < minZ) minZ = p[2];
    if (p[2] > maxZ) maxZ = p[2];
  }
  if (!Number.isFinite(minX)) {
    return { offsetLocal: [0, 0, 0], d: { x: 1, y: 1, z: 1 } };
  }
  const dx = Math.max(maxX - minX, 1e-4);
  const dz = Math.max(maxY - minY, 1e-4);
  const dy = Math.max(maxZ - minZ, 1e-4);
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const cy = minY;
  return {
    offsetLocal: [cx, cy, cz],
    d: { x: +dx.toFixed(6), y: +dy.toFixed(6), z: +dz.toFixed(6) },
  };
}

export function computePolyFaceArea3D(poly: PolyhedronData, faceIdx: number): number {
  const f = poly.faces[faceIdx];
  if (!f || f.indices.length < 3) return 0;
  const tris = triangulatePolyFace(poly, faceIdx);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cr = new THREE.Vector3();
  let area = 0;
  for (const [i0, i1, i2] of tris) {
    const p0 = poly.verts[i0];
    const p1 = poly.verts[i1];
    const p2 = poly.verts[i2];
    a.set(p0[0], p0[1], p0[2]);
    b.set(p1[0], p1[1], p1[2]);
    c.set(p2[0], p2[1], p2[2]);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    area += 0.5 * cr.crossVectors(ab, ac).length();
  }
  return area;
}

export function canonicalEdgeKey(u: number, v: number): string {
  return u < v ? `${u}_${v}` : `${v}_${u}`;
}

export function parseEdgeKey(key: string): [number, number] | null {
  const parts = key.split('_');
  if (parts.length !== 2) return null;
  const a = parseInt(parts[0], 10);
  const b = parseInt(parts[1], 10);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) return null;
  return a < b ? [a, b] : [b, a];
}

export function extractUniquePolyEdges(poly: PolyhedronData): [number, number][] {
  const seen = new Set<string>();
  const out: [number, number][] = [];
  for (const f of poly.faces) {
    const k = f.indices.length;
    for (let i = 0; i < k; i++) {
      const u = f.indices[i];
      const v = f.indices[(i + 1) % k];
      if (u === v) continue;
      const key = canonicalEdgeKey(u, v);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(u < v ? [u, v] : [v, u]);
    }
  }
  return out;
}

/**
 * Splits a set of canonical edges ("u_v") into `cuts + 1` segments each,
 * inserting the new vertices cleanly into all adjacent faces so topology stays watertight.
 */
export function subdividePolyhedronEdges(
  polyInput: PolyhedronData,
  edgeKeys: Iterable<string>,
  cuts = 1
): { poly: PolyhedronData; newVertIds: number[] } {
  const numCuts = Math.max(1, Math.min(12, Math.round(cuts)));
  const parts = numCuts + 1;
  const verts = polyInput.verts.map((v) => [...v] as Vec3Tuple);
  const faces = polyInput.faces.map((f) => ({ ...f, indices: [...f.indices] }));
  const newVertIds: number[] = [];
  const requested = new Set<string>(edgeKeys);
  if (!requested.size) return { poly: polyInput, newVertIds };

  for (const key of requested) {
    const pair = parseEdgeKey(key);
    if (!pair) continue;
    const [vA, vB] = pair;
    const pA = verts[vA];
    const pB = verts[vB];
    if (!pA || !pB) continue;

    // Verify edge still exists on at least one face
    let exists = false;
    for (const f of faces) {
      const m = f.indices.length;
      for (let i = 0; i < m; i++) {
        const u = f.indices[i];
        const v = f.indices[(i + 1) % m];
        if ((u === vA && v === vB) || (u === vB && v === vA)) {
          exists = true;
          break;
        }
      }
      if (exists) break;
    }
    if (!exists) continue;

    const inserted: number[] = [];
    for (let s = 1; s < parts; s++) {
      const t = s / parts;
      const nv = verts.length;
      verts.push([
        +(pA[0] + (pB[0] - pA[0]) * t).toFixed(6),
        +(pA[1] + (pB[1] - pA[1]) * t).toFixed(6),
        +(pA[2] + (pB[2] - pA[2]) * t).toFixed(6),
      ]);
      inserted.push(nv);
      newVertIds.push(nv);
    }

    faces.forEach((f) => {
      const m = f.indices.length;
      for (let i = 0; i < m; i++) {
        const u = f.indices[i];
        const v = f.indices[(i + 1) % m];
        if (u === vA && v === vB) {
          f.indices.splice(i + 1, 0, ...inserted);
          break;
        }
        if (u === vB && v === vA) {
          f.indices.splice(i + 1, 0, ...[...inserted].reverse());
          break;
        }
      }
    });
  }

  return { poly: { verts, faces }, newVertIds };
}

export function clonePolyhedron(poly: PolyhedronData): PolyhedronData {
  return {
    verts: poly.verts.map((v) => [...v] as Vec3Tuple),
    faces: poly.faces.map((f) => ({ indices: [...f.indices], label: f.label })),
  };
}

export function deletePolyhedronFaces(
  polyInput: PolyhedronData,
  faceIndicesInput: Iterable<number>
): { poly: PolyhedronData | null; deletedCount: number; reason?: string } {
  const toDelete = new Set<number>();
  for (const fi of faceIndicesInput) {
    if (Number.isInteger(fi) && fi >= 0 && fi < polyInput.faces.length) {
      toDelete.add(fi);
    }
  }
  if (toDelete.size === 0) {
    return {
      poly: null,
      deletedCount: 0,
      reason: 'Seleccioná al menos una cara para borrar.',
    };
  }

  const remainingFaces = polyInput.faces
    .filter((_, fi) => !toDelete.has(fi))
    .map((f) => ({ indices: [...f.indices], label: f.label }));

  if (remainingFaces.length < 1) {
    return {
      poly: null,
      deletedCount: 0,
      reason: 'Tiene que quedar al menos 1 cara en la figura.',
    };
  }

  const cleaned = cleanPolyhedron({
    verts: polyInput.verts.map((v) => [...v] as Vec3Tuple),
    faces: remainingFaces,
  });

  if (cleaned.faces.length < 1 || cleaned.verts.length < 3) {
    return {
      poly: null,
      deletedCount: 0,
      reason: 'Tiene que quedar al menos 1 cara válida en la figura.',
    };
  }

  return { poly: cleaned, deletedCount: toDelete.size };
}

export function findOpenBoundaryEdgeKeys(poly: PolyhedronData): string[] {
  const halfSet = new Set<string>();
  const allEdges: [number, number][] = [];
  for (const f of poly.faces) {
    const k = f.indices.length;
    for (let i = 0; i < k; i++) {
      const u = f.indices[i];
      const v = f.indices[(i + 1) % k];
      if (u === v) continue;
      halfSet.add(`${u}_${v}`);
      allEdges.push([u, v]);
    }
  }
  const seen = new Set<string>();
  const keys: string[] = [];
  for (const [u, v] of allEdges) {
    if (!halfSet.has(`${v}_${u}`)) {
      const k = canonicalEdgeKey(u, v);
      if (!seen.has(k)) {
        seen.add(k);
        keys.push(k);
      }
    }
  }
  return keys;
}

export function findOpenBoundaryLoops(poly: PolyhedronData): number[][] {
  const halfSet = new Set<string>();
  const allHalfs: [number, number][] = [];
  for (const f of poly.faces) {
    const k = f.indices.length;
    for (let i = 0; i < k; i++) {
      const u = f.indices[i];
      const v = f.indices[(i + 1) % k];
      if (u === v) continue;
      halfSet.add(`${u}_${v}`);
      allHalfs.push([u, v]);
    }
  }

  const nextMap = new Map<number, number[]>();
  const reversedEdges: [number, number][] = [];
  for (const [u, v] of allHalfs) {
    if (!halfSet.has(`${v}_${u}`)) {
      reversedEdges.push([v, u]);
      const list = nextMap.get(v) || [];
      list.push(u);
      nextMap.set(v, list);
    }
  }
  if (reversedEdges.length < 3) return [];

  const loops: number[][] = [];
  const used = new Set<string>();

  for (const [startU, startV] of reversedEdges) {
    if (used.has(`${startU}_${startV}`)) continue;
    const loop: number[] = [startU];
    used.add(`${startU}_${startV}`);
    let prev = startU;
    let cur = startV;
    let guard = 0;

    while (cur !== startU && guard < 10000) {
      loop.push(cur);
      const candidates = (nextMap.get(cur) || []).filter(
        (nxt) => !used.has(`${cur}_${nxt}`)
      );
      if (!candidates.length) break;
      let chosen = candidates[0];
      if (candidates.length > 1) {
        // Prefer returning to startU if available to close smaller loop first, else sharpest angle turn
        if (candidates.includes(startU) && loop.length >= 3) {
          chosen = startU;
        } else {
          const pPrev = poly.verts[prev];
          const pCur = poly.verts[cur];
          const vIn = new THREE.Vector3(
            pPrev[0] - pCur[0],
            pPrev[1] - pCur[1],
            pPrev[2] - pCur[2]
          ).normalize();
          let bestDot = -Infinity;
          for (const nxt of candidates) {
            const pN = poly.verts[nxt];
            const vOut = new THREE.Vector3(
              pN[0] - pCur[0],
              pN[1] - pCur[1],
              pN[2] - pCur[2]
            ).normalize();
            const d = vIn.dot(vOut);
            if (d > bestDot) {
              bestDot = d;
              chosen = nxt;
            }
          }
        }
      }
      used.add(`${cur}_${chosen}`);
      prev = cur;
      cur = chosen;
      guard++;
    }
    if (cur === startU && loop.length >= 3) {
      loops.push(loop);
    }
  }

  return loops;
}

function sameVertexSet(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  if (setA.size !== b.length) return false;
  return b.every((v) => setA.has(v));
}

function orientNewFaceIndices(poly: PolyhedronData, orderedInput: number[]): number[] {
  const ordered = [...orderedInput];
  const halfSet = new Set<string>();
  for (const f of poly.faces) {
    const k = f.indices.length;
    for (let i = 0; i < k; i++) {
      halfSet.add(`${f.indices[i]}_${f.indices[(i + 1) % k]}`);
    }
  }

  let forwardVotes = 0;
  let reverseVotes = 0;
  for (let i = 0; i < ordered.length; i++) {
    const a = ordered[i];
    const b = ordered[(i + 1) % ordered.length];
    if (halfSet.has(`${b}_${a}`)) forwardVotes++;
    if (halfSet.has(`${a}_${b}`)) reverseVotes++;
  }

  if (reverseVotes > forwardVotes) {
    return [ordered[0], ...ordered.slice(1).reverse()];
  }
  if (forwardVotes > reverseVotes) {
    return ordered;
  }

  // Fallback: point normal outward away from mesh centroid
  const used = new Set<number>();
  poly.faces.forEach((f) => f.indices.forEach((vi) => used.add(vi)));
  const meshCenter = new THREE.Vector3();
  let count = 0;
  used.forEach((vi) => {
    const p = poly.verts[vi];
    if (!p) return;
    meshCenter.x += p[0];
    meshCenter.y += p[1];
    meshCenter.z += p[2];
    count++;
  });
  if (count > 0) meshCenter.divideScalar(count);

  const faceCenter = new THREE.Vector3();
  for (const vi of ordered) {
    const p = poly.verts[vi];
    faceCenter.x += p[0];
    faceCenter.y += p[1];
    faceCenter.z += p[2];
  }
  faceCenter.divideScalar(ordered.length);

  const normal = computeFaceNormal(poly.verts, ordered);
  if (faceCenter.sub(meshCenter).dot(normal) < 0) {
    return [ordered[0], ...ordered.slice(1).reverse()];
  }
  return ordered;
}

export function createFaceFromVertices(
  polyInput: PolyhedronData,
  vertIdsInput: number[]
): { poly: PolyhedronData | null; newFaceIdx: number; reason?: string } {
  const vertIds = Array.from(new Set(vertIdsInput)).filter(
    (vi) => Number.isInteger(vi) && vi >= 0 && vi < polyInput.verts.length
  );
  if (vertIds.length < 3) {
    return {
      poly: null,
      newFaceIdx: -1,
      reason: 'Seleccioná al menos 3 vértices para crear una cara.',
    };
  }

  for (const f of polyInput.faces) {
    if (sameVertexSet(f.indices, vertIds)) {
      return {
        poly: null,
        newFaceIdx: -1,
        reason: 'Ya existe una cara formada por esos mismos vértices.',
      };
    }
  }

  // 1. Exact match against an open boundary loop gives the exact outward winding
  const openLoops = findOpenBoundaryLoops(polyInput);
  const matchingLoop = openLoops.find((lp) => sameVertexSet(lp, vertIds));
  if (matchingLoop) {
    const faces = [
      ...polyInput.faces.map((f) => ({ indices: [...f.indices], label: f.label })),
      { indices: matchingLoop, label: 'Cara nueva' },
    ];
    return {
      poly: { verts: polyInput.verts.map((v) => [...v] as Vec3Tuple), faces },
      newFaceIdx: faces.length - 1,
    };
  }

  // 2. General case: fit best plane across selected vertices and order cyclically
  const pts = vertIds.map((vi) => {
    const p = polyInput.verts[vi];
    return new THREE.Vector3(p[0], p[1], p[2]);
  });
  const centroid = new THREE.Vector3();
  pts.forEach((p) => centroid.add(p));
  centroid.divideScalar(pts.length);

  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cr = new THREE.Vector3();
  let bestNormal = new THREE.Vector3();
  let bestAreaSq = 0;

  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      ab.subVectors(pts[j], pts[i]);
      if (ab.lengthSq() < 1e-12) continue;
      for (let k = j + 1; k < pts.length; k++) {
        ac.subVectors(pts[k], pts[i]);
        cr.crossVectors(ab, ac);
        const lenSq = cr.lengthSq();
        if (lenSq > bestAreaSq) {
          bestAreaSq = lenSq;
          bestNormal.copy(cr);
        }
      }
    }
  }

  if (bestAreaSq < 1e-12) {
    return {
      poly: null,
      newFaceIdx: -1,
      reason: 'Los vértices seleccionados están alineados y no forman una cara.',
    };
  }
  bestNormal.normalize();

  const ref =
    Math.abs(bestNormal.y) < 0.9
      ? new THREE.Vector3(0, 1, 0)
      : new THREE.Vector3(1, 0, 0);
  const uAx = new THREE.Vector3().crossVectors(ref, bestNormal).normalize();
  const vAx = new THREE.Vector3().crossVectors(bestNormal, uAx).normalize();

  const ordered = vertIds
    .map((vi, idx) => {
      const rel = pts[idx].clone().sub(centroid);
      const ang = Math.atan2(rel.dot(vAx), rel.dot(uAx));
      return { vi, ang };
    })
    .sort((a, b) => a.ang - b.ang)
    .map((item) => item.vi);

  const oriented = orientNewFaceIndices(polyInput, ordered);
  const faces = [
    ...polyInput.faces.map((f) => ({ indices: [...f.indices], label: f.label })),
    { indices: oriented, label: 'Cara nueva' },
  ];

  return {
    poly: { verts: polyInput.verts.map((v) => [...v] as Vec3Tuple), faces },
    newFaceIdx: faces.length - 1,
  };
}

export function createFaceFromEdges(
  polyInput: PolyhedronData,
  edgeKeys: string[]
): { poly: PolyhedronData | null; newFaceIdx: number; reason?: string } {
  const pairs: [number, number][] = [];
  const adj = new Map<number, number[]>();
  const vertSet = new Set<number>();

  for (const key of edgeKeys) {
    const pair = parseEdgeKey(key);
    if (!pair) continue;
    const [u, v] = pair;
    if (
      u < 0 ||
      v < 0 ||
      u >= polyInput.verts.length ||
      v >= polyInput.verts.length
    ) {
      continue;
    }
    pairs.push([u, v]);
    vertSet.add(u);
    vertSet.add(v);
    const lu = adj.get(u) || [];
    if (!lu.includes(v)) lu.push(v);
    adj.set(u, lu);
    const lv = adj.get(v) || [];
    if (!lv.includes(u)) lv.push(u);
    adj.set(v, lv);
  }

  if (vertSet.size < 3) {
    return {
      poly: null,
      newFaceIdx: -1,
      reason: 'Seleccioná al menos 2 aristas (o 3 vértices) para crear una cara.',
    };
  }

  // Try walking a single topological chain or cycle first
  const degrees = [...vertSet].map((vi) => ({
    vi,
    deg: (adj.get(vi) || []).length,
  }));
  const allDegLe2 = degrees.every((d) => d.deg >= 1 && d.deg <= 2);
  const endpoints = degrees.filter((d) => d.deg === 1).map((d) => d.vi);

  if (allDegLe2 && (endpoints.length === 0 || endpoints.length === 2)) {
    const start = endpoints.length === 2 ? endpoints[0] : degrees[0].vi;
    const ordered: number[] = [];
    const seen = new Set<number>();
    let prev = -1;
    let cur: number | undefined = start;
    while (cur !== undefined && !seen.has(cur)) {
      seen.add(cur);
      ordered.push(cur);
      const nbs: number[] = (adj.get(cur) || []).filter(
        (nb: number) => nb !== prev && !seen.has(nb)
      );
      prev = cur;
      cur = nbs[0];
    }
    if (ordered.length === vertSet.size && ordered.length >= 3) {
      for (const f of polyInput.faces) {
        if (sameVertexSet(f.indices, ordered)) {
          return {
            poly: null,
            newFaceIdx: -1,
            reason: 'Ya existe una cara formada por esas aristas.',
          };
        }
      }
      const oriented = orientNewFaceIndices(polyInput, ordered);
      const faces = [
        ...polyInput.faces.map((f) => ({ indices: [...f.indices], label: f.label })),
        { indices: oriented, label: 'Cara nueva' },
      ];
      return {
        poly: { verts: polyInput.verts.map((v) => [...v] as Vec3Tuple), faces },
        newFaceIdx: faces.length - 1,
      };
    }
  }

  return createFaceFromVertices(polyInput, [...vertSet]);
}

export function fillPolyhedronHoles(
  polyInput: PolyhedronData,
  preferredVerts?: Iterable<number>
): { poly: PolyhedronData | null; addedCount: number; reason?: string } {
  const loops = findOpenBoundaryLoops(polyInput);
  if (!loops.length) {
    return {
      poly: null,
      addedCount: 0,
      reason: 'La figura no tiene huecos abiertos para cerrar.',
    };
  }

  const prefSet = new Set(preferredVerts || []);
  let targetLoops = loops;
  if (prefSet.size > 0) {
    const filtered = loops.filter(
      (lp) => lp.filter((vi) => prefSet.has(vi)).length >= Math.min(2, prefSet.size)
    );
    if (filtered.length > 0) targetLoops = filtered;
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [x, y, z] of polyInput.verts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const diag = Math.max(Math.hypot(maxX - minX, maxY - minY, maxZ - minZ), 1e-3);
  const eps = Math.max(1e-3, diag * 2e-3);

  const nextFaces = polyInput.faces.map((f) => ({
    indices: [...f.indices],
    label: f.label,
  }));
  let addedCount = 0;

  for (const loop of targetLoops) {
    if (loop.length === 3) {
      nextFaces.push({ indices: loop, label: 'Cara cerrada' });
      addedCount++;
      continue;
    }
    const n = computeFaceNormal(polyInput.verts, loop);
    const p0 = polyInput.verts[loop[0]];
    let maxDev = 0;
    for (let i = 1; i < loop.length; i++) {
      const p = polyInput.verts[loop[i]];
      const dev = Math.abs(
        (p[0] - p0[0]) * n.x + (p[1] - p0[1]) * n.y + (p[2] - p0[2]) * n.z
      );
      if (dev > maxDev) maxDev = dev;
    }
    if (maxDev <= eps) {
      nextFaces.push({ indices: loop, label: 'Cara cerrada' });
      addedCount++;
    } else {
      const tris = triangulatePolyFace(
        { verts: polyInput.verts, faces: [{ indices: loop, label: 'Cara cerrada' }] },
        0
      );
      if (tris.length > 0) {
        tris.forEach((tri) => {
          nextFaces.push({ indices: [...tri], label: 'Cara cerrada' });
          addedCount++;
        });
      } else {
        nextFaces.push({ indices: loop, label: 'Cara cerrada' });
        addedCount++;
      }
    }
  }

  return {
    poly: {
      verts: polyInput.verts.map((v) => [...v] as Vec3Tuple),
      faces: nextFaces,
    },
    addedCount,
  };
}

export function splitPolyEdgeAtT(
  polyInput: PolyhedronData,
  u: number,
  v: number,
  tInput: number
): { poly: PolyhedronData; vertIdx: number } {
  const t = Math.max(0, Math.min(1, tInput));
  if (t <= 0.06) return { poly: polyInput, vertIdx: u };
  if (t >= 0.94) return { poly: polyInput, vertIdx: v };

  const verts = polyInput.verts.map((p) => [...p] as Vec3Tuple);
  const faces = polyInput.faces.map((f) => ({ indices: [...f.indices], label: f.label }));
  const pA = verts[u];
  const pB = verts[v];
  if (!pA || !pB) return { poly: polyInput, vertIdx: u };

  const newIdx = verts.length;
  verts.push([
    +(pA[0] + (pB[0] - pA[0]) * t).toFixed(6),
    +(pA[1] + (pB[1] - pA[1]) * t).toFixed(6),
    +(pA[2] + (pB[2] - pA[2]) * t).toFixed(6),
  ]);

  faces.forEach((f) => {
    const m = f.indices.length;
    for (let i = 0; i < m; i++) {
      const a = f.indices[i];
      const b = f.indices[(i + 1) % m];
      if ((a === u && b === v) || (a === v && b === u)) {
        f.indices.splice(i + 1, 0, newIdx);
        break;
      }
    }
  });

  return { poly: { verts, faces }, vertIdx: newIdx };
}

function edgeExistsInPoly(poly: PolyhedronData, vA: number, vB: number): boolean {
  for (const f of poly.faces) {
    const k = f.indices.length;
    for (let i = 0; i < k; i++) {
      const u = f.indices[i];
      const v = f.indices[(i + 1) % k];
      if ((u === vA && v === vB) || (u === vB && v === vA)) return true;
    }
  }
  return false;
}

export function canConnectVerticesWithEdge(
  poly: PolyhedronData,
  vA: number,
  vB: number
): boolean {
  if (
    vA === vB ||
    vA < 0 ||
    vB < 0 ||
    vA >= poly.verts.length ||
    vB >= poly.verts.length
  ) {
    return false;
  }
  if (edgeExistsInPoly(poly, vA, vB)) return false;

  for (const f of poly.faces) {
    if (f.indices.length >= 4 && f.indices.includes(vA) && f.indices.includes(vB)) {
      return true;
    }
  }
  const openLoops = findOpenBoundaryLoops(poly);
  for (const lp of openLoops) {
    if (lp.length >= 4 && lp.includes(vA) && lp.includes(vB)) {
      return true;
    }
  }
  return false;
}

export function connectVerticesWithEdge(
  polyInput: PolyhedronData,
  vA: number,
  vB: number
): {
  poly: PolyhedronData | null;
  edgeKey?: string;
  splitFace?: boolean;
  filledPartialHole?: boolean;
  reason?: string;
} {
  if (vA === vB || vA < 0 || vB < 0 || vA >= polyInput.verts.length || vB >= polyInput.verts.length) {
    return { poly: null, reason: 'Seleccioná dos vértices distintos.' };
  }
  if (edgeExistsInPoly(polyInput, vA, vB)) {
    return { poly: null, reason: 'Ya existe una arista directa entre esos dos vértices.' };
  }

  // 1. Both vertices belong to an existing face (>= 4 verts): split that face across vA - vB
  for (let fi = 0; fi < polyInput.faces.length; fi++) {
    const f = polyInput.faces[fi];
    const k = f.indices.length;
    if (k < 4) continue;
    const pA = f.indices.indexOf(vA);
    const pB = f.indices.indexOf(vB);
    if (pA < 0 || pB < 0) continue;

    const loop1: number[] = [];
    for (let idx = pA; ; idx = (idx + 1) % k) {
      loop1.push(f.indices[idx]);
      if (idx === pB) break;
    }
    const loop2: number[] = [];
    for (let idx = pB; ; idx = (idx + 1) % k) {
      loop2.push(f.indices[idx]);
      if (idx === pA) break;
    }

    if (loop1.length >= 3 && loop2.length >= 3) {
      const nextFaces = polyInput.faces.map((face) => ({
        indices: [...face.indices],
        label: face.label,
      }));
      const baseLbl = f.label || `Cara ${fi + 1}`;
      nextFaces.splice(
        fi,
        1,
        { indices: loop1, label: `${baseLbl}·A` },
        { indices: loop2, label: `${baseLbl}·B` }
      );
      return {
        poly: {
          verts: polyInput.verts.map((v) => [...v] as Vec3Tuple),
          faces: nextFaces,
        },
        edgeKey: canonicalEdgeKey(vA, vB),
        splitFace: true,
      };
    }
  }

  // 2. Both vertices lie on the same open boundary loop (>= 4 verts): draw edge by completing the smaller half-face
  const openLoops = findOpenBoundaryLoops(polyInput);
  for (const lp of openLoops) {
    const k = lp.length;
    if (k < 4) continue;
    const pA = lp.indexOf(vA);
    const pB = lp.indexOf(vB);
    if (pA < 0 || pB < 0) continue;

    const half1: number[] = [];
    for (let idx = pA; ; idx = (idx + 1) % k) {
      half1.push(lp[idx]);
      if (idx === pB) break;
    }
    const half2: number[] = [];
    for (let idx = pB; ; idx = (idx + 1) % k) {
      half2.push(lp[idx]);
      if (idx === pA) break;
    }

    if (half1.length >= 3 && half2.length >= 3) {
      const planarityErr = (indices: number[]) => {
        if (indices.length <= 3) return 0;
        const n = computeFaceNormal(polyInput.verts, indices);
        const p0 = polyInput.verts[indices[0]];
        let maxD = 0;
        for (let i = 1; i < indices.length; i++) {
          const p = polyInput.verts[indices[i]];
          const d = Math.abs(
            (p[0] - p0[0]) * n.x + (p[1] - p0[1]) * n.y + (p[2] - p0[2]) * n.z
          );
          if (d > maxD) maxD = d;
        }
        return maxD;
      };
      const chosen =
        half1.length < half2.length
          ? half1
          : half2.length < half1.length
          ? half2
          : planarityErr(half1) <= planarityErr(half2)
          ? half1
          : half2;

      const nextFaces = [
        ...polyInput.faces.map((face) => ({
          indices: [...face.indices],
          label: face.label,
        })),
        { indices: chosen, label: 'Cara nueva' },
      ];
      return {
        poly: {
          verts: polyInput.verts.map((v) => [...v] as Vec3Tuple),
          faces: nextFaces,
        },
        edgeKey: canonicalEdgeKey(vA, vB),
        filledPartialHole: true,
      };
    }
  }

  return {
    poly: null,
    reason:
      'Para trazar una arista, los dos vértices tienen que pertenecer a una misma cara o al borde de un mismo hueco.',
  };
}



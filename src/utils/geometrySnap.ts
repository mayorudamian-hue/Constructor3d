import * as THREE from 'three';
import type { SceneObject, Vec3 } from '../types/scene';

export type SnapKind = 'point' | 'vertex' | 'midpoint' | 'edge';

export interface LocalSnapFeatures {
  geomKey: string;
  vertices: THREE.Vector3[];
  edges: [number, number][];
}

export interface ScreenSnapCandidate {
  kind: SnapKind;
  worldPoint: THREE.Vector3;
  pxDist: number;
  camDist: number;
  obj: SceneObject;
}

export interface DragSnapResult {
  dx: number;
  dy: number;
  kind: SnapKind;
  worldPoint: THREE.Vector3;
  targetObj: SceneObject;
}

const featureCache = new WeakMap<THREE.Object3D, LocalSnapFeatures>();

export function userToWorld(p: Vec3): THREE.Vector3 {
  return new THREE.Vector3(p.x, p.z, -p.y);
}

export function worldToUser(w: THREE.Vector3): Vec3 {
  return {
    x: Math.round(w.x * 1e6) / 1e6,
    y: Math.round(-w.z * 1e6) / 1e6,
    z: Math.round(w.y * 1e6) / 1e6,
  };
}

function buildGeomKey(o: SceneObject): string {
  const uuids: string[] = [o.tipo];
  o.inner.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.isMesh && m.geometry) {
      uuids.push(m.geometry.uuid);
    }
  });
  if (o.pts) uuids.push(`pts:${o.pts.length}`);
  return uuids.join('|');
}

function addUniqueVertex(
  verts: THREE.Vector3[],
  map: Map<string, number>,
  v: THREE.Vector3
): number {
  const key = `${Math.round(v.x * 1e4)}_${Math.round(v.y * 1e4)}_${Math.round(v.z * 1e4)}`;
  const existing = map.get(key);
  if (existing !== undefined) return existing;
  const idx = verts.length;
  verts.push(v);
  map.set(key, idx);
  return idx;
}

export function getLocalSnapFeatures(o: SceneObject): LocalSnapFeatures {
  const geomKey = buildGeomKey(o);
  const cached = featureCache.get(o.h);
  if (cached && cached.geomKey === geomKey) {
    return cached;
  }

  const vertices: THREE.Vector3[] = [];
  const edges: [number, number][] = [];
  const vMap = new Map<string, number>();

  if (o.tipo === 'Punto') {
    vertices.push(new THREE.Vector3(0, 0, 0));
  } else if (o.tipo === 'Segmento') {
    vertices.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0));
    edges.push([0, 1]);
  } else if (o.tipo === 'Esfera') {
    [
      [0.5, 0, 0],
      [-0.5, 0, 0],
      [0, 0.5, 0],
      [0, -0.5, 0],
      [0, 0, 0.5],
      [0, 0, -0.5],
      [0, 0, 0],
    ].forEach(([x, y, z]) => vertices.push(new THREE.Vector3(x, y, z)));
  } else if (o.tipo === 'Cilindro') {
    const topC = addUniqueVertex(vertices, vMap, new THREE.Vector3(0, 0.5, 0));
    const botC = addUniqueVertex(vertices, vMap, new THREE.Vector3(0, -0.5, 0));
    void topC;
    void botC;
    const N = 16;
    const topRing: number[] = [];
    const botRing: number[] = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const cx = Math.cos(a) * 0.5;
      const cz = Math.sin(a) * 0.5;
      topRing.push(addUniqueVertex(vertices, vMap, new THREE.Vector3(cx, 0.5, cz)));
      botRing.push(addUniqueVertex(vertices, vMap, new THREE.Vector3(cx, -0.5, cz)));
    }
    for (let i = 0; i < N; i++) {
      const next = (i + 1) % N;
      edges.push([topRing[i], topRing[next]]);
      edges.push([botRing[i], botRing[next]]);
      if (i % 4 === 0) edges.push([topRing[i], botRing[i]]);
    }
  } else if (o.tipo === 'Cono') {
    const apex = addUniqueVertex(vertices, vMap, new THREE.Vector3(0, 0.5, 0));
    addUniqueVertex(vertices, vMap, new THREE.Vector3(0, -0.5, 0));
    const N = 16;
    const ring: number[] = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      ring.push(
        addUniqueVertex(
          vertices,
          vMap,
          new THREE.Vector3(Math.cos(a) * 0.5, -0.5, Math.sin(a) * 0.5)
        )
      );
    }
    for (let i = 0; i < N; i++) {
      edges.push([ring[i], ring[(i + 1) % N]]);
      if (i % 4 === 0) edges.push([apex, ring[i]]);
    }
  } else if (o.tipo === 'Círculo' && !o.pts) {
    addUniqueVertex(vertices, vMap, new THREE.Vector3(0, 0, 0));
    const N = 24;
    const ring: number[] = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      ring.push(
        addUniqueVertex(
          vertices,
          vMap,
          new THREE.Vector3(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5)
        )
      );
    }
    for (let i = 0; i < N; i++) {
      edges.push([ring[i], ring[(i + 1) % N]]);
    }
  } else {
    o.h.updateMatrixWorld(true);
    const invHandle = o.h.matrixWorld.clone().invert();
    const edgeSet = new Set<string>();

    o.inner.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return;
      if (o.tm && m === o.tm) return;

      const relMat = m.matrixWorld.clone().premultiply(invHandle);
      const eg = new THREE.EdgesGeometry(m.geometry, 15);
      const pos = eg.attributes.position;
      if (pos) {
        const limit = Math.min(pos.count, 1600);
        for (let i = 0; i + 1 < limit; i += 2) {
          const a = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(relMat);
          const b = new THREE.Vector3().fromBufferAttribute(pos, i + 1).applyMatrix4(relMat);
          if (a.distanceToSquared(b) < 1e-8) continue;
          const ia = addUniqueVertex(vertices, vMap, a);
          const ib = addUniqueVertex(vertices, vMap, b);
          if (ia === ib) continue;
          const ek = ia < ib ? `${ia}_${ib}` : `${ib}_${ia}`;
          if (!edgeSet.has(ek)) {
            edgeSet.add(ek);
            edges.push([ia, ib]);
          }
        }
      }
      eg.dispose();

      // Fallback for smooth geometry with few hard edges
      if (vertices.length === 0) {
        const P = m.geometry.attributes.position;
        const step = Math.max(1, Math.floor(P.count / 120));
        for (let i = 0; i < P.count; i += step) {
          const v = new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(relMat);
          addUniqueVertex(vertices, vMap, v);
          if (vertices.length >= 160) break;
        }
      }
    });
  }

  const entry: LocalSnapFeatures = { geomKey, vertices, edges };
  featureCache.set(o.h, entry);
  return entry;
}

const _ndc = new THREE.Vector3();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _closestEdge = new THREE.Vector3();

function projectToPx(
  world: THREE.Vector3,
  camera: THREE.Camera,
  rect: DOMRect
): { x: number; y: number; visible: boolean; camDist: number } {
  _ndc.copy(world).project(camera);
  const visible = _ndc.z >= -1 && _ndc.z <= 1;
  return {
    x: rect.left + (_ndc.x * 0.5 + 0.5) * rect.width,
    y: rect.top + (-_ndc.y * 0.5 + 0.5) * rect.height,
    visible,
    camDist: camera.position.distanceTo(world),
  };
}

export function findBestScreenSnap(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  camera: THREE.Camera,
  ray: THREE.Ray,
  objs: SceneObject[],
  options?: {
    ignoreSet?: Set<SceneObject>;
    maxY?: number;
    vertexPxThreshold?: number;
    edgePxThreshold?: number;
  }
): ScreenSnapCandidate | null {
  const vThresh = options?.vertexPxThreshold ?? 15;
  const eThresh = options?.edgePxThreshold ?? 13;
  const ignore = options?.ignoreSet;
  const maxY = options?.maxY;

  let bestVertex: ScreenSnapCandidate | null = null;
  let bestMid: ScreenSnapCandidate | null = null;
  let bestEdge: ScreenSnapCandidate | null = null;

  for (const o of objs) {
    if (ignore && ignore.has(o)) continue;
    o.h.updateMatrixWorld(true);
    const feat = getLocalSnapFeatures(o);
    const worldVerts = feat.vertices.map((lv) => lv.clone().applyMatrix4(o.h.matrixWorld));

    for (const wv of worldVerts) {
      if (maxY !== undefined && wv.y > maxY) continue;
      const pr = projectToPx(wv, camera, rect);
      if (!pr.visible) continue;
      const d = Math.hypot(pr.x - clientX, pr.y - clientY);
      if (d <= vThresh) {
        const score = d + pr.camDist * 0.05;
        const bestScore = bestVertex ? bestVertex.pxDist + bestVertex.camDist * 0.05 : Infinity;
        if (score < bestScore) {
          bestVertex = {
            kind: o.tipo === 'Punto' ? 'point' : 'vertex',
            worldPoint: wv,
            pxDist: d,
            camDist: pr.camDist,
            obj: o,
          };
        }
      }
    }

    if (bestVertex && bestVertex.pxDist <= 7) continue;

    for (const [ia, ib] of feat.edges) {
      _vA.copy(worldVerts[ia]);
      _vB.copy(worldVerts[ib]);
      if (maxY !== undefined && _vA.y > maxY && _vB.y > maxY) continue;

      // Midpoint check
      _mid.copy(_vA).add(_vB).multiplyScalar(0.5);
      if (maxY === undefined || _mid.y <= maxY) {
        const pm = projectToPx(_mid, camera, rect);
        if (pm.visible) {
          const dm = Math.hypot(pm.x - clientX, pm.y - clientY);
          if (dm <= Math.min(11, vThresh - 2)) {
            const score = dm + pm.camDist * 0.05;
            const bestScore = bestMid ? bestMid.pxDist + bestMid.camDist * 0.05 : Infinity;
            if (score < bestScore) {
              bestMid = {
                kind: 'midpoint',
                worldPoint: _mid.clone(),
                pxDist: dm,
                camDist: pm.camDist,
                obj: o,
              };
            }
          }
        }
      }

      // Edge closest point to ray
      ray.distanceSqToSegment(_vA, _vB, undefined, _closestEdge);
      if (maxY !== undefined && _closestEdge.y > maxY) continue;
      const pe = projectToPx(_closestEdge, camera, rect);
      if (!pe.visible) continue;
      const de = Math.hypot(pe.x - clientX, pe.y - clientY);
      if (de <= eThresh) {
        const score = de + pe.camDist * 0.05;
        const bestScore = bestEdge ? bestEdge.pxDist + bestEdge.camDist * 0.05 : Infinity;
        if (score < bestScore) {
          bestEdge = {
            kind: 'edge',
            worldPoint: _closestEdge.clone(),
            pxDist: de,
            camDist: pe.camDist,
            obj: o,
          };
        }
      }
    }
  }

  if (bestVertex) return bestVertex;
  if (bestMid) return bestMid;
  return bestEdge;
}

const _segLine = new THREE.Line3();
const _candPt = new THREE.Vector3();

export function findBestDragSnap(
  dragObj: SceneObject,
  dragMembers: SceneObject[],
  rawNx: number,
  rawNy: number,
  allObjs: SceneObject[],
  thresholdWorld: number
): DragSnapResult | null {
  const dragSet = new Set(dragMembers);
  const shiftWorldX = rawNx - dragObj.p.x;
  const shiftWorldZ = -(rawNy - dragObj.p.y);

  const proposedDragVerts: THREE.Vector3[] = [];
  for (const m of dragMembers) {
    m.h.updateMatrixWorld(true);
    const feat = getLocalSnapFeatures(m);
    for (const lv of feat.vertices) {
      const wv = lv.clone().applyMatrix4(m.h.matrixWorld);
      wv.x += shiftWorldX;
      wv.z += shiftWorldZ;
      proposedDragVerts.push(wv);
      if (proposedDragVerts.length >= 96) break;
    }
    if (proposedDragVerts.length >= 96) break;
  }
  if (!proposedDragVerts.length) return null;

  let bestVtx: {
    score: number;
    dx: number;
    dy: number;
    kind: SnapKind;
    pt: THREE.Vector3;
    obj: SceneObject;
  } | null = null;

  let bestEdge: {
    score: number;
    dx: number;
    dy: number;
    kind: SnapKind;
    pt: THREE.Vector3;
    obj: SceneObject;
  } | null = null;

  const thr3D = thresholdWorld;
  const thrXZ = thresholdWorld * 0.72;

  for (const other of allObjs) {
    if (dragSet.has(other)) continue;
    other.h.updateMatrixWorld(true);
    const feat = getLocalSnapFeatures(other);
    const otherVerts = feat.vertices.map((lv) => lv.clone().applyMatrix4(other.h.matrixWorld));

    for (const dv of proposedDragVerts) {
      for (const ov of otherVerts) {
        const dXZ = Math.hypot(ov.x - dv.x, ov.z - dv.z);
        if (dXZ > thr3D) continue;
        const dY = Math.abs(ov.y - dv.y);
        if (dY <= thr3D) {
          const d3 = Math.hypot(dXZ, dY);
          if (d3 <= thr3D && (!bestVtx || d3 < bestVtx.score)) {
            bestVtx = {
              score: d3,
              dx: ov.x - dv.x,
              dy: -(ov.z - dv.z),
              kind: other.tipo === 'Punto' ? 'point' : 'vertex',
              pt: ov.clone(),
              obj: other,
            };
          }
        } else if (dXZ <= thrXZ && dY <= 2.5) {
          // Planar alignment across heights with slight penalty vs 3D vertex match
          const score = dXZ + thr3D * 0.65;
          if (!bestVtx || score < bestVtx.score) {
            bestVtx = {
              score,
              dx: ov.x - dv.x,
              dy: -(ov.z - dv.z),
              kind: other.tipo === 'Punto' ? 'point' : 'vertex',
              pt: new THREE.Vector3(ov.x, dv.y, ov.z),
              obj: other,
            };
          }
        }
      }
    }

    if (bestVtx && bestVtx.score < thr3D * 0.25) continue;

    for (const [ia, ib] of feat.edges) {
      _vA.copy(otherVerts[ia]);
      _vB.copy(otherVerts[ib]);
      _segLine.set(_vA, _vB);
      _mid.copy(_vA).add(_vB).multiplyScalar(0.5);

      for (const dv of proposedDragVerts) {
        // Midpoint priority
        const dmXZ = Math.hypot(_mid.x - dv.x, _mid.z - dv.z);
        const dmY = Math.abs(_mid.y - dv.y);
        if (dmXZ <= thr3D && dmY <= thr3D) {
          const dm3 = Math.hypot(dmXZ, dmY);
          if (dm3 <= thr3D && (!bestEdge || dm3 * 0.85 < bestEdge.score)) {
            bestEdge = {
              score: dm3 * 0.85,
              dx: _mid.x - dv.x,
              dy: -(_mid.z - dv.z),
              kind: 'midpoint',
              pt: _mid.clone(),
              obj: other,
            };
          }
        }

        // Edge point
        _segLine.closestPointToPoint(dv, true, _candPt);
        const deXZ = Math.hypot(_candPt.x - dv.x, _candPt.z - dv.z);
        const deY = Math.abs(_candPt.y - dv.y);
        if (deXZ <= thr3D && deY <= thr3D) {
          const de3 = Math.hypot(deXZ, deY);
          if (de3 <= thr3D && (!bestEdge || de3 < bestEdge.score)) {
            bestEdge = {
              score: de3,
              dx: _candPt.x - dv.x,
              dy: -(_candPt.z - dv.z),
              kind: 'edge',
              pt: _candPt.clone(),
              obj: other,
            };
          }
        } else if (deXZ <= thrXZ * 0.8 && deY <= 2.5) {
          const score = deXZ + thr3D * 0.7;
          if (!bestEdge || score < bestEdge.score) {
            bestEdge = {
              score,
              dx: _candPt.x - dv.x,
              dy: -(_candPt.z - dv.z),
              kind: 'edge',
              pt: new THREE.Vector3(_candPt.x, dv.y, _candPt.z),
              obj: other,
            };
          }
        }
      }
    }
  }

  const chosen = bestVtx ?? bestEdge;
  if (!chosen) return null;
  return {
    dx: chosen.dx,
    dy: chosen.dy,
    kind: chosen.kind,
    worldPoint: chosen.pt,
    targetObj: chosen.obj,
  };
}

// ==================== Segment Euler Orientation ====================

export function segmentTransformFromEndpoints(
  a: Vec3,
  b: Vec3,
  thickness = 0.04
): {
  p: Vec3;
  d: Vec3;
  gi: number;
  inc: number;
  roll: number;
  length: number;
} {
  const aw = userToWorld(a);
  const bw = userToWorld(b);
  const diff = bw.clone().sub(aw);
  const length = diff.length();
  const dir = length > 1e-6 ? diff.clone().divideScalar(length) : new THREE.Vector3(1, 0, 0);

  const q = new THREE.Quaternion();
  if (dir.x < -0.999999 && Math.abs(dir.y) < 1e-6 && Math.abs(dir.z) < 1e-6) {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  } else {
    q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
  }
  const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  return {
    p: { ...a },
    d: { x: Math.max(length, 0.001), y: thickness, z: thickness },
    gi: Math.round(THREE.MathUtils.radToDeg(e.y) * 1e4) / 1e4,
    inc: Math.round(THREE.MathUtils.radToDeg(e.x) * 1e4) / 1e4,
    roll: Math.round(THREE.MathUtils.radToDeg(e.z) * 1e4) / 1e4,
    length,
  };
}

// ==================== Autocomplete 2D Planar Figure & 3D Convex Hull ====================

export interface PlanarBuildResult {
  p: Vec3;
  d: Vec3;
  gi: number;
  inc: number;
  roll: number;
  pts: [number, number][];
  orderedVertices: Vec3[];
  missingEdges: [Vec3, Vec3][];
}

function orderPolygonVertices(
  coords2D: [number, number][],
  adjacency: number[][]
): number[] {
  const n = coords2D.length;
  // First try following existing connected segment chain if it visits all vertices cleanly
  const deg = adjacency.map((a) => a.length);
  const allDegLe2 = deg.every((d) => d <= 2);
  const endpoints = deg
    .map((d, i) => (d === 1 ? i : -1))
    .filter((i) => i >= 0);

  if (allDegLe2 && (endpoints.length === 2 || endpoints.length === 0) && adjacency.some((a) => a.length > 0)) {
    const start = endpoints.length ? endpoints[0] : 0;
    const order: number[] = [start];
    const visited = new Set<number>([start]);
    let cur = start;
    while (order.length < n) {
      const next = adjacency[cur].find((nb) => !visited.has(nb));
      if (next === undefined) break;
      visited.add(next);
      order.push(next);
      cur = next;
    }
    if (order.length === n) {
      return order;
    }
  }

  // Fallback: angular sort around 2D centroid
  let cu = 0;
  let cv = 0;
  coords2D.forEach(([u, v]) => {
    cu += u;
    cv += v;
  });
  cu /= n;
  cv /= n;

  return coords2D
    .map((pt, idx) => ({
      idx,
      ang: Math.atan2(pt[1] - cv, pt[0] - cu),
      dist: Math.hypot(pt[0] - cu, pt[1] - cv),
    }))
    .sort((a, b) => (Math.abs(a.ang - b.ang) > 1e-6 ? a.ang - b.ang : a.dist - b.dist))
    .map((x) => x.idx);
}

export function buildPlanarFigureFromPoints(
  uniquePoints: Vec3[],
  existingEdges: [number, number][]
): PlanarBuildResult | null {
  const n = uniquePoints.length;
  if (n < 3) return null;

  const worldPts = uniquePoints.map(userToWorld);

  // Pick 3 non-collinear points maximizing triangle area
  let bestI = 0;
  let bestJ = 1;
  let bestK = 2;
  let bestAreaSq = 0;
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cross = new THREE.Vector3();

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      ab.copy(worldPts[j]).sub(worldPts[i]);
      for (let k = j + 1; k < n; k++) {
        ac.copy(worldPts[k]).sub(worldPts[i]);
        cross.crossVectors(ab, ac);
        const areaSq = cross.lengthSq();
        if (areaSq > bestAreaSq) {
          bestAreaSq = areaSq;
          bestI = i;
          bestJ = j;
          bestK = k;
        }
      }
    }
  }

  if (bestAreaSq < 1e-8) return null; // Collinear

  const origin = worldPts[bestI].clone();
  const normal = new THREE.Vector3()
    .subVectors(worldPts[bestJ], origin)
    .cross(new THREE.Vector3().subVectors(worldPts[bestK], origin))
    .normalize();

  // Keep upward-facing normal if mostly horizontal, or positive Z if frontal
  if (Math.abs(normal.y) > 0.7 && normal.y < 0) normal.negate();

  // Check coplanarity of all points
  const planeTol = 0.025;
  for (const wp of worldPts) {
    const dist = Math.abs(wp.clone().sub(origin).dot(normal));
    if (dist > planeTol) return null;
  }

  // Construct local basis matching geomPoly:
  // local +X = uAxis, local +Y = normal, local -Z = vAxis => uAxis x vAxis = normal
  let uAxis: THREE.Vector3;
  let vAxis: THREE.Vector3;
  if (Math.abs(normal.y) > 0.999) {
    normal.set(0, 1, 0);
    uAxis = new THREE.Vector3(1, 0, 0);
    vAxis = new THREE.Vector3(0, 0, -1);
  } else {
    const ref =
      Math.abs(normal.y) < 0.9
        ? new THREE.Vector3(0, 1, 0)
        : new THREE.Vector3(1, 0, 0);
    uAxis = new THREE.Vector3().crossVectors(ref, normal).normalize();
    vAxis = new THREE.Vector3().crossVectors(normal, uAxis).normalize();
  }

  const coords2D: [number, number][] = worldPts.map((wp) => {
    const rel = wp.clone().sub(origin);
    return [rel.dot(uAxis), rel.dot(vAxis)];
  });

  const adjacency: number[][] = Array.from({ length: n }, () => []);
  const edgeSet = new Set<string>();
  existingEdges.forEach(([a, b]) => {
    if (a === b || a < 0 || b < 0 || a >= n || b >= n) return;
    const key = a < b ? `${a}_${b}` : `${b}_${a}`;
    if (edgeSet.has(key)) return;
    edgeSet.add(key);
    adjacency[a].push(b);
    adjacency[b].push(a);
  });

  const order = orderPolygonVertices(coords2D, adjacency);
  const ordered2D = order.map((idx) => coords2D[idx]);

  // Ensure CCW winding in (u, v) for clean normals/area
  let signedArea = 0;
  for (let i = 0; i < ordered2D.length; i++) {
    const [x1, y1] = ordered2D[i];
    const [x2, y2] = ordered2D[(i + 1) % ordered2D.length];
    signedArea += x1 * y2 - x2 * y1;
  }
  if (signedArea < 0) {
    order.reverse();
    ordered2D.reverse();
  }

  const us = ordered2D.map((c) => c[0]);
  const vs = ordered2D.map((c) => c[1]);
  const uMin = Math.min(...us);
  const uMax = Math.max(...us);
  const vMin = Math.min(...vs);
  const vMax = Math.max(...vs);
  const w = Math.max(uMax - uMin, 0.001);
  const h = Math.max(vMax - vMin, 0.001);
  const cu = (uMin + uMax) / 2;
  const cv = (vMin + vMax) / 2;

  const pts: [number, number][] = ordered2D.map(([u, v]) => [
    +((u - cu) / w).toFixed(6),
    +((v - cv) / h).toFixed(6),
  ]);

  const centerWorld = origin
    .clone()
    .addScaledVector(uAxis, cu)
    .addScaledVector(vAxis, cv);

  // Build rotation matrix: columns (+X=uAxis, +Y=normal, +Z=-vAxis)
  const zAxis = vAxis.clone().negate();
  const rotMat = new THREE.Matrix4().makeBasis(uAxis, normal, zAxis);
  const euler = new THREE.Euler().setFromRotationMatrix(rotMat, 'YXZ');

  const missingEdges: [Vec3, Vec3][] = [];
  for (let i = 0; i < order.length; i++) {
    const ia = order[i];
    const ib = order[(i + 1) % order.length];
    const ek = ia < ib ? `${ia}_${ib}` : `${ib}_${ia}`;
    if (!edgeSet.has(ek)) {
      missingEdges.push([uniquePoints[ia], uniquePoints[ib]]);
    }
  }

  return {
    p: worldToUser(centerWorld),
    d: { x: +w.toFixed(6), y: +h.toFixed(6), z: 1 },
    gi: Math.round(THREE.MathUtils.radToDeg(euler.y) * 1e4) / 1e4,
    inc: Math.round(THREE.MathUtils.radToDeg(euler.x) * 1e4) / 1e4,
    roll: Math.round(THREE.MathUtils.radToDeg(euler.z) * 1e4) / 1e4,
    pts,
    orderedVertices: order.map((idx) => uniquePoints[idx]),
    missingEdges,
  };
}

// ==================== 3D Convex Hull -> OBJ ====================

interface HullFace {
  a: number;
  b: number;
  c: number;
  normal: THREE.Vector3;
}

export interface ConvexHullBuildResult {
  objText: string;
  hullEdges: [Vec3, Vec3][];
  missingEdges: [Vec3, Vec3][];
  volume: number;
  surfaceArea: number;
  faceCount: number;
}

function makeHullFace(
  verts: THREE.Vector3[],
  a: number,
  b: number,
  c: number,
  interior: THREE.Vector3
): HullFace {
  const va = verts[a];
  const vb = verts[b];
  const vc = verts[c];
  const n = new THREE.Vector3()
    .subVectors(vb, va)
    .cross(new THREE.Vector3().subVectors(vc, va));
  if (n.dot(new THREE.Vector3().subVectors(va, interior)) < 0) {
    // Flip winding so normal points outward
    n.negate();
    return { a, b: c, c: b, normal: n.normalize() };
  }
  return { a, b, c, normal: n.normalize() };
}

export function buildConvexHullObj(
  uniquePoints: Vec3[],
  existingEdges: [number, number][]
): ConvexHullBuildResult | null {
  const n = uniquePoints.length;
  if (n < 4) return null;

  const verts = uniquePoints.map(userToWorld);

  // 1. Find extreme points along X
  let minX = 0;
  let maxX = 0;
  for (let i = 1; i < n; i++) {
    if (verts[i].x < verts[minX].x) minX = i;
    if (verts[i].x > verts[maxX].x) maxX = i;
  }
  let i0 = minX;
  let i1 = maxX;
  if (i0 === i1) {
    let bestD = -1;
    for (let i = 0; i < n; i++) {
      const d = verts[i].distanceToSquared(verts[0]);
      if (d > bestD) {
        bestD = d;
        i1 = i;
      }
    }
  }
  if (verts[i0].distanceToSquared(verts[i1]) < 1e-8) return null;

  // 2. Furthest from line (i0, i1)
  const lineDir = verts[i1].clone().sub(verts[i0]).normalize();
  let i2 = -1;
  let maxLineDist = 1e-6;
  for (let i = 0; i < n; i++) {
    if (i === i0 || i === i1) continue;
    const rel = verts[i].clone().sub(verts[i0]);
    const perpSq = rel.clone().cross(lineDir).lengthSq();
    if (perpSq > maxLineDist) {
      maxLineDist = perpSq;
      i2 = i;
    }
  }
  if (i2 < 0) return null;

  // 3. Furthest from plane (i0, i1, i2)
  const planeNormal = new THREE.Vector3()
    .subVectors(verts[i1], verts[i0])
    .cross(new THREE.Vector3().subVectors(verts[i2], verts[i0]))
    .normalize();
  let i3 = -1;
  let maxPlaneDist = 0.01;
  for (let i = 0; i < n; i++) {
    if (i === i0 || i === i1 || i === i2) continue;
    const d = Math.abs(verts[i].clone().sub(verts[i0]).dot(planeNormal));
    if (d > maxPlaneDist) {
      maxPlaneDist = d;
      i3 = i;
    }
  }
  if (i3 < 0) return null;

  const interior = verts[i0]
    .clone()
    .add(verts[i1])
    .add(verts[i2])
    .add(verts[i3])
    .multiplyScalar(0.25);

  let faces: HullFace[] = [
    makeHullFace(verts, i0, i1, i2, interior),
    makeHullFace(verts, i0, i1, i3, interior),
    makeHullFace(verts, i1, i2, i3, interior),
    makeHullFace(verts, i2, i0, i3, interior),
  ];

  // Incremental expansion
  const usedSeed = new Set([i0, i1, i2, i3]);
  for (let p = 0; p < n; p++) {
    if (usedSeed.has(p)) continue;
    const vp = verts[p];

    const visible: HullFace[] = [];
    const hidden: HullFace[] = [];
    for (const f of faces) {
      const dist = vp.clone().sub(verts[f.a]).dot(f.normal);
      if (dist > 1e-6) visible.push(f);
      else hidden.push(f);
    }
    if (!visible.length) continue;

    // Horizon directed edges: appear once among visible faces (twin is hidden)
    const dirEdgeCount = new Map<string, [number, number]>();
    const addEdge = (u: number, v: number) => {
      const rev = `${v}_${u}`;
      if (dirEdgeCount.has(rev)) {
        dirEdgeCount.delete(rev);
      } else {
        dirEdgeCount.set(`${u}_${v}`, [u, v]);
      }
    };
    for (const f of visible) {
      addEdge(f.a, f.b);
      addEdge(f.b, f.c);
      addEdge(f.c, f.a);
    }

    faces = hidden;
    dirEdgeCount.forEach(([u, v]) => {
      faces.push(makeHullFace(verts, u, v, p, interior));
    });
  }

  if (faces.length < 4) return null;

  // Remap used vertex indices cleanly
  const usedVertIndices = new Map<number, number>();
  const hullVerts: THREE.Vector3[] = [];
  const getObjIdx = (origIdx: number): number => {
    const existing = usedVertIndices.get(origIdx);
    if (existing !== undefined) return existing;
    const next = hullVerts.length + 1;
    hullVerts.push(verts[origIdx]);
    usedVertIndices.set(origIdx, next);
    return next;
  };

  let signedVol = 0;
  let surfaceArea = 0;
  const objLines: string[] = ['# Poliedro 3D (Autocompletar espacio)', 'o Poliedro_3D'];
  const faceLines: string[] = [];

  const existingEdgeSet = new Set<string>();
  existingEdges.forEach(([a, b]) => {
    existingEdgeSet.add(a < b ? `${a}_${b}` : `${b}_${a}`);
  });

  const hullEdgeMap = new Map<string, [number, number]>();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cr = new THREE.Vector3();

  for (const f of faces) {
    const va = verts[f.a];
    const vb = verts[f.b];
    const vc = verts[f.c];
    signedVol += va.dot(cr.copy(vb).cross(vc)) / 6;
    ab.copy(vb).sub(va);
    ac.copy(vc).sub(va);
    surfaceArea += cr.copy(ab).cross(ac).length() * 0.5;

    const oa = getObjIdx(f.a);
    const ob = getObjIdx(f.b);
    const oc = getObjIdx(f.c);
    faceLines.push(`f ${oa} ${ob} ${oc}`);

    const pairs: [number, number][] = [
      [f.a, f.b],
      [f.b, f.c],
      [f.c, f.a],
    ];
    pairs.forEach(([u, v]) => {
      const k = u < v ? `${u}_${v}` : `${v}_${u}`;
      if (!hullEdgeMap.has(k)) hullEdgeMap.set(k, [u, v]);
    });
  }

  hullVerts.forEach((v) => {
    objLines.push(
      `v ${Math.round(v.x * 1e6) / 1e6} ${Math.round(v.y * 1e6) / 1e6} ${Math.round(v.z * 1e6) / 1e6}`
    );
  });
  objLines.push(...faceLines);

  const hullEdges: [Vec3, Vec3][] = [];
  const missingEdges: [Vec3, Vec3][] = [];
  hullEdgeMap.forEach(([u, v], k) => {
    hullEdges.push([uniquePoints[u], uniquePoints[v]]);
    if (!existingEdgeSet.has(k)) {
      missingEdges.push([uniquePoints[u], uniquePoints[v]]);
    }
  });

  return {
    objText: objLines.join('\n') + '\n',
    hullEdges,
    missingEdges,
    volume: Math.abs(signedVol),
    surfaceArea,
    faceCount: faces.length,
  };
}

export function computeMeshMetrics(o: SceneObject): {
  volume: number;
  surfaceArea: number;
} | null {
  o.h.updateMatrixWorld(true);
  let signedVol = 0;
  let area = 0;
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cr = new THREE.Vector3();
  let triCount = 0;

  o.h.traverseVisible((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return;
    const pos = m.geometry.attributes.position;
    const ix = m.geometry.index;
    const mw = m.matrixWorld;
    const count = ix ? ix.count : pos.count;
    for (let i = 0; i + 2 < count; i += 3) {
      const i0 = ix ? ix.getX(i) : i;
      const i1 = ix ? ix.getX(i + 1) : i + 1;
      const i2 = ix ? ix.getX(i + 2) : i + 2;
      va.fromBufferAttribute(pos, i0).applyMatrix4(mw);
      vb.fromBufferAttribute(pos, i1).applyMatrix4(mw);
      vc.fromBufferAttribute(pos, i2).applyMatrix4(mw);
      signedVol += va.dot(cr.copy(vb).cross(vc)) / 6;
      ab.copy(vb).sub(va);
      ac.copy(vc).sub(va);
      area += cr.copy(ab).cross(ac).length() * 0.5;
      triCount++;
    }
  });

  if (!triCount) return null;
  return { volume: Math.abs(signedVol), surfaceArea: area };
}

import * as THREE from 'three';
import type { Vec3 } from '../types/scene';
import { GIZMO_AXIS_COLORS } from './gizmoMath';
import {
  computeFaceNormal,
  extractUniquePolyEdges,
  type PolyhedronData,
  triangulatePolyFace,
  type Vec3Tuple,
} from './polyhedron';

export type MeshEditGizmoAxis = 'x' | 'y' | 'z' | 'xy' | 'xz' | 'yz' | 'view' | 'normal';

export interface MeshEditGizmoHandle {
  key: string;
  axis: MeshEditGizmoAxis;
  collider: THREE.Mesh;
  materials: THREE.MeshBasicMaterial[];
  baseColor: number;
  hoverColor: number;
  baseOpacity: number;
}

export interface MeshEditTransform {
  baseWorld: THREE.Vector3;
  euler: THREE.Euler;
  quat: THREE.Quaternion;
  invQuat: THREE.Quaternion;
}

export function buildMeshEditTransform(
  baseP: Vec3,
  gi: number,
  inc: number,
  roll: number
): MeshEditTransform {
  const baseWorld = new THREE.Vector3(baseP.x, baseP.z, -baseP.y);
  const euler = new THREE.Euler(
    (inc * Math.PI) / 180,
    (gi * Math.PI) / 180,
    (roll * Math.PI) / 180,
    'YXZ'
  );
  const quat = new THREE.Quaternion().setFromEuler(euler);
  const invQuat = quat.clone().invert();
  return { baseWorld, euler, quat, invQuat };
}

export function polyVertToWorld(
  v: Vec3Tuple,
  tr: MeshEditTransform,
  out = new THREE.Vector3()
): THREE.Vector3 {
  return out.set(v[0], v[1], v[2]).applyQuaternion(tr.quat).add(tr.baseWorld);
}

export function worldToPolyVert(
  w: THREE.Vector3,
  tr: MeshEditTransform
): Vec3Tuple {
  const loc = w.clone().sub(tr.baseWorld).applyQuaternion(tr.invQuat);
  return [+loc.x.toFixed(6), +loc.y.toFixed(6), +loc.z.toFixed(6)];
}

export function worldVecToUser(w: THREE.Vector3): Vec3 {
  return {
    x: +w.x.toFixed(4),
    y: +(-w.z).toFixed(4),
    z: +w.y.toFixed(4),
  };
}

export function userVecToWorld(u: Vec3): THREE.Vector3 {
  return new THREE.Vector3(u.x, u.z, -u.y);
}

export function buildEditFacePickGeometry(
  poly: PolyhedronData,
  tr: MeshEditTransform
): { geometry: THREE.BufferGeometry; triToFace: number[] } {
  const positions: number[] = [];
  const triToFace: number[] = [];
  const tmp = new THREE.Vector3();

  for (let fi = 0; fi < poly.faces.length; fi++) {
    const tris = triangulatePolyFace(poly, fi);
    for (const [i0, i1, i2] of tris) {
      for (const vi of [i0, i1, i2]) {
        const p = poly.verts[vi];
        if (!p) continue;
        polyVertToWorld(p, tr, tmp);
        positions.push(tmp.x, tmp.y, tmp.z);
      }
      triToFace.push(fi);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeBoundingSphere();
  return { geometry, triToFace };
}

export function buildEditFacesOverlayGeometry(
  poly: PolyhedronData,
  faceIndices: Iterable<number>,
  tr: MeshEditTransform,
  normalOffset = 0.0025
): THREE.BufferGeometry {
  const positions: number[] = [];
  const tmp = new THREE.Vector3();
  const nrm = new THREE.Vector3();

  for (const fi of faceIndices) {
    const face = poly.faces[fi];
    if (!face || face.indices.length < 3) continue;
    nrm
      .copy(computeFaceNormal(poly.verts, face.indices))
      .applyQuaternion(tr.quat)
      .normalize();
    const tris = triangulatePolyFace(poly, fi);
    for (const [i0, i1, i2] of tris) {
      for (const vi of [i0, i1, i2]) {
        const p = poly.verts[vi];
        if (!p) continue;
        polyVertToWorld(p, tr, tmp).addScaledVector(nrm, normalOffset);
        positions.push(tmp.x, tmp.y, tmp.z);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

export function buildEditAllEdgesGeometry(
  poly: PolyhedronData,
  tr: MeshEditTransform
): THREE.BufferGeometry {
  const edges = extractUniquePolyEdges(poly);
  const positions: number[] = [];
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  for (const [u, v] of edges) {
    const pa = poly.verts[u];
    const pb = poly.verts[v];
    if (!pa || !pb) continue;
    polyVertToWorld(pa, tr, va);
    polyVertToWorld(pb, tr, vb);
    positions.push(va.x, va.y, va.z, vb.x, vb.y, vb.z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeBoundingSphere();
  return geo;
}

export function buildEditEdgeSubsetGeometry(
  poly: PolyhedronData,
  edgeKeys: Iterable<string>,
  tr: MeshEditTransform
): THREE.BufferGeometry {
  const positions: number[] = [];
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  for (const key of edgeKeys) {
    const parts = key.split('_');
    if (parts.length !== 2) continue;
    const u = parseInt(parts[0], 10);
    const v = parseInt(parts[1], 10);
    const pa = poly.verts[u];
    const pb = poly.verts[v];
    if (!pa || !pb) continue;
    polyVertToWorld(pa, tr, va);
    polyVertToWorld(pb, tr, vb);
    positions.push(va.x, va.y, va.z, vb.x, vb.y, vb.z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeBoundingSphere();
  return geo;
}

function distPointToSegment2D(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): { dist: number; t: number } {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) {
    return { dist: Math.hypot(px - ax, py - ay), t: 0 };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const cx = ax + t * abx;
  const cy = ay + t * aby;
  return { dist: Math.hypot(px - cx, py - cy), t };
}

export function pickMeshEditVertexScreen(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  camera: THREE.Camera,
  poly: PolyhedronData,
  tr: MeshEditTransform,
  maxCamDist: number | null,
  maxPx = 15
): number | null {
  const px = clientX - rect.left;
  const py = clientY - rect.top;
  const tmp = new THREE.Vector3();
  const proj = new THREE.Vector3();
  const camPos = camera.position;

  let bestIdx: number | null = null;
  let bestScore = Infinity;

  const used = new Set<number>();
  for (const f of poly.faces) {
    for (const vi of f.indices) used.add(vi);
  }

  for (const vi of used) {
    const p = poly.verts[vi];
    if (!p) continue;
    polyVertToWorld(p, tr, tmp);
    const camDist = camPos.distanceTo(tmp);
    if (maxCamDist !== null && camDist > maxCamDist) continue;

    proj.copy(tmp).project(camera);
    if (proj.z < -1 || proj.z > 1) continue;
    const sx = (proj.x * 0.5 + 0.5) * rect.width;
    const sy = (-proj.y * 0.5 + 0.5) * rect.height;
    const dPx = Math.hypot(px - sx, py - sy);
    if (dPx <= maxPx) {
      const score = dPx + camDist * 0.05;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = vi;
      }
    }
  }

  return bestIdx;
}

export function pickMeshEditEdgeScreenWithT(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  camera: THREE.Camera,
  poly: PolyhedronData,
  tr: MeshEditTransform,
  maxCamDist: number | null,
  maxPx = 12
): { key: string; u: number; v: number; t: number; pointWorld: THREE.Vector3 } | null {
  const px = clientX - rect.left;
  const py = clientY - rect.top;
  const edges = extractUniquePolyEdges(poly);
  const wa = new THREE.Vector3();
  const wb = new THREE.Vector3();
  const pa = new THREE.Vector3();
  const pb = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const camPos = camera.position;

  let best: {
    key: string;
    u: number;
    v: number;
    t: number;
    pointWorld: THREE.Vector3;
  } | null = null;
  let bestScore = Infinity;

  for (const [u, v] of edges) {
    const va = poly.verts[u];
    const vb = poly.verts[v];
    if (!va || !vb) continue;
    polyVertToWorld(va, tr, wa);
    polyVertToWorld(vb, tr, wb);

    pa.copy(wa).project(camera);
    pb.copy(wb).project(camera);
    if ((pa.z < -1 || pa.z > 1) && (pb.z < -1 || pb.z > 1)) continue;

    const ax = (pa.x * 0.5 + 0.5) * rect.width;
    const ay = (-pa.y * 0.5 + 0.5) * rect.height;
    const bx = (pb.x * 0.5 + 0.5) * rect.width;
    const by = (-pb.y * 0.5 + 0.5) * rect.height;

    const { dist, t } = distPointToSegment2D(px, py, ax, ay, bx, by);
    if (dist > maxPx) continue;

    mid.lerpVectors(wa, wb, t);
    const camDist = camPos.distanceTo(mid);
    if (maxCamDist !== null && camDist > maxCamDist) continue;

    const score = dist + camDist * 0.04;
    if (score < bestScore) {
      bestScore = score;
      best = { key: `${u}_${v}`, u, v, t, pointWorld: mid.clone() };
    }
  }

  return best;
}

export function pickMeshEditEdgeScreen(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  camera: THREE.Camera,
  poly: PolyhedronData,
  tr: MeshEditTransform,
  maxCamDist: number | null,
  maxPx = 12
): { key: string; u: number; v: number } | null {
  const hit = pickMeshEditEdgeScreenWithT(
    clientX,
    clientY,
    rect,
    camera,
    poly,
    tr,
    maxCamDist,
    maxPx
  );
  return hit ? { key: hit.key, u: hit.u, v: hit.v } : null;
}

export function buildMeshEditGizmo(
  group: THREE.Group,
  faceNormalWorld: THREE.Vector3 | null
): MeshEditGizmoHandle[] {
  while (group.children.length > 0) {
    const child = group.children.pop()!;
    child.traverse((c) => {
      const m = c as THREE.Mesh | THREE.LineSegments | THREE.Line;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else if (mat) mat.dispose();
    });
    group.remove(child);
  }

  const handles: MeshEditGizmoHandle[] = [];
  const mkMat = (color: number, opacity = 0.96) =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  const mkHitMat = () =>
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

  // 1. Center free-move sphere (camera view plane)
  const centerMat = mkMat(0xf8fafc, 0.92);
  const centerMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 16, 12),
    centerMat
  );
  centerMesh.renderOrder = 985;
  const centerCollider = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 12, 10),
    mkHitMat()
  );
  centerCollider.renderOrder = 986;
  group.add(centerMesh, centerCollider);
  handles.push({
    key: 'edit:view',
    axis: 'view',
    collider: centerCollider,
    materials: [centerMat],
    baseColor: 0xf8fafc,
    hoverColor: 0xfde047,
    baseOpacity: 0.92,
  });

  // 2. X, Y, Z translation arrows
  const axes: ('x' | 'y' | 'z')[] = ['x', 'y', 'z'];
  for (const ax of axes) {
    const spec = GIZMO_AXIS_COLORS[ax];
    const mat = mkMat(spec.base, 0.96);
    const grp = new THREE.Group();
    if (ax === 'x') grp.rotation.z = -Math.PI / 2;
    else if (ax === 'y') grp.rotation.x = -Math.PI / 2;

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.78, 12),
      mat
    );
    shaft.position.y = 0.48;
    shaft.renderOrder = 980;
    grp.add(shaft);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.23, 16), mat);
    cone.position.y = 0.96;
    cone.renderOrder = 981;
    grp.add(cone);

    const collider = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 0.96, 12),
      mkHitMat()
    );
    collider.position.y = 0.62;
    collider.renderOrder = 982;
    grp.add(collider);

    group.add(grp);
    handles.push({
      key: `edit:${ax}`,
      axis: ax,
      collider,
      materials: [mat],
      baseColor: spec.base,
      hoverColor: spec.hover,
      baseOpacity: 0.96,
    });
  }

  // 3. Planar move squares (XY floor, XZ front wall, YZ side wall)
  const planeSpecs: {
    axis: 'xy' | 'xz' | 'yz';
    color: number;
    hover: number;
    pos: [number, number, number];
    rot: [number, number, number];
  }[] = [
    {
      axis: 'xy',
      color: 0x3b82f6,
      hover: 0x93c5fd,
      pos: [0.34, 0, -0.34],
      rot: [-Math.PI / 2, 0, 0],
    },
    {
      axis: 'xz',
      color: 0x22c55e,
      hover: 0x86efac,
      pos: [0.34, 0.34, 0],
      rot: [0, 0, 0],
    },
    {
      axis: 'yz',
      color: 0xef4444,
      hover: 0xfca5a5,
      pos: [0, 0.34, -0.34],
      rot: [0, Math.PI / 2, 0],
    },
  ];
  for (const ps of planeSpecs) {
    const mat = mkMat(ps.color, 0.42);
    const borderMat = new THREE.LineBasicMaterial({
      color: ps.color,
      transparent: true,
      opacity: 0.92,
      depthTest: false,
      depthWrite: false,
    });
    const planeGeo = new THREE.PlaneGeometry(0.22, 0.22);
    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.position.set(ps.pos[0], ps.pos[1], ps.pos[2]);
    mesh.rotation.set(ps.rot[0], ps.rot[1], ps.rot[2]);
    mesh.renderOrder = 978;

    const border = new THREE.LineSegments(new THREE.EdgesGeometry(planeGeo), borderMat);
    border.position.copy(mesh.position);
    border.rotation.copy(mesh.rotation);
    border.renderOrder = 979;

    const collider = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.28),
      mkHitMat()
    );
    collider.position.copy(mesh.position);
    collider.rotation.copy(mesh.rotation);
    collider.renderOrder = 980;

    group.add(mesh, border, collider);
    handles.push({
      key: `edit:${ps.axis}`,
      axis: ps.axis,
      collider,
      materials: [mat],
      baseColor: ps.color,
      hoverColor: ps.hover,
      baseOpacity: 0.42,
    });
  }

  // 4. Face normal handle (when face(s) selected with coherent normal)
  if (faceNormalWorld && faceNormalWorld.lengthSq() > 0.5) {
    const dir = faceNormalWorld.clone().normalize();
    const mat = mkMat(0xf59e0b, 0.98);
    const grp = new THREE.Group();
    grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.62, 12),
      mat
    );
    shaft.position.y = 0.42;
    shaft.renderOrder = 983;
    grp.add(shaft);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 16), mat);
    tip.position.y = 0.82;
    tip.renderOrder = 984;
    grp.add(tip);

    const collider = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 0.82, 12),
      mkHitMat()
    );
    collider.position.y = 0.55;
    collider.renderOrder = 985;
    grp.add(collider);

    group.add(grp);
    handles.push({
      key: 'edit:normal',
      axis: 'normal',
      collider,
      materials: [mat],
      baseColor: 0xf59e0b,
      hoverColor: 0xfde047,
      baseOpacity: 0.98,
    });
  }

  return handles;
}

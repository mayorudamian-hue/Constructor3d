import * as THREE from 'three';
import type { AlignKind, Vec3 } from '../types/scene';

/**
 * Liang-Barsky 2D segment vs axis-aligned rectangle intersection test.
 * Returns true if any portion of the segment (x1, y1)-(x2, y2) lies inside or crosses [minX, maxX] x [minY, maxY].
 */
export function segmentIntersectsRect2D(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;

  const p = [-dx, dx, -dy, dy];
  const q = [x1 - minX, maxX - x1, y1 - minY, maxY - y1];

  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-12) {
      if (q[i] < 0) return false;
    } else {
      const r = q[i] / p[i];
      if (p[i] < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

/**
 * Computes how a world-space scale vector (sx, sy_world, sz_world) maps onto
 * an object's local (d.x, d.y, d.z) dimensions given its YXZ Euler rotation in degrees.
 * Recall SceneEngine maps user (p.x, p.y, p.z) -> Three.js (p.x, p.z, -p.y)
 * and object scale -> (d.x, d.z, d.y) with rotation (inc, gi, roll, 'YXZ').
 */
export function computeRotatedLocalScaleFactors(
  giDeg: number,
  incDeg: number,
  rollDeg: number,
  scaleWorld: { x: number; y: number; z: number }
): Vec3 {
  const deg = Math.PI / 180;
  const euler = new THREE.Euler(incDeg * deg, giDeg * deg, rollDeg * deg, 'YXZ');
  const mat = new THREE.Matrix4().makeRotationFromEuler(euler);
  const uX = new THREE.Vector3();
  const uYWorld = new THREE.Vector3();
  const uZWorld = new THREE.Vector3();
  mat.extractBasis(uX, uYWorld, uZWorld);

  return {
    x: Math.hypot(uX.x * scaleWorld.x, uX.y * scaleWorld.y, uX.z * scaleWorld.z),
    y: Math.hypot(
      uZWorld.x * scaleWorld.x,
      uZWorld.y * scaleWorld.y,
      uZWorld.z * scaleWorld.z
    ),
    z: Math.hypot(
      uYWorld.x * scaleWorld.x,
      uYWorld.y * scaleWorld.y,
      uYWorld.z * scaleWorld.z
    ),
  };
}

/**
 * Rotates a user-space position and (gi, inc, roll) Euler angles around a world-space pivot
 * by quaternion qDelta.
 */
export function rotateUserPoseAroundPivot(
  p: Vec3,
  giDeg: number,
  incDeg: number,
  rollDeg: number,
  pivotWorld: THREE.Vector3,
  qDelta: THREE.Quaternion
): { p: Vec3; gi: number; inc: number; roll: number } {
  const deg = Math.PI / 180;
  const pos = new THREE.Vector3(p.x, p.z, -p.y);
  pos.sub(pivotWorld).applyQuaternion(qDelta).add(pivotWorld);

  const eObj = new THREE.Euler(incDeg * deg, giDeg * deg, rollDeg * deg, 'YXZ');
  const qObj = new THREE.Quaternion().setFromEuler(eObj).premultiply(qDelta);
  eObj.setFromQuaternion(qObj, 'YXZ');

  return {
    p: {
      x: Math.round(pos.x * 1e6) / 1e6,
      y: Math.round(-pos.z * 1e6) / 1e6,
      z: Math.round(pos.y * 1e6) / 1e6,
    },
    inc: Math.round(THREE.MathUtils.radToDeg(eObj.x) * 1e4) / 1e4,
    gi: Math.round(THREE.MathUtils.radToDeg(eObj.y) * 1e4) / 1e4,
    roll: Math.round(THREE.MathUtils.radToDeg(eObj.z) * 1e4) / 1e4,
  };
}

/**
 * Builds a world-space delta quaternion for relative rotations (in degrees)
 * around the user-space X (+X_world), Y (-Z_world), and Z (+Y_world) axes.
 */
export function buildUserAxisDeltaQuaternion(deltaDeg: Partial<Vec3>): THREE.Quaternion {
  const qDelta = new THREE.Quaternion();
  const dx = deltaDeg.x ?? 0;
  const dy = deltaDeg.y ?? 0;
  const dz = deltaDeg.z ?? 0;
  if (dx) {
    qDelta.premultiply(
      new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(1, 0, 0),
        THREE.MathUtils.degToRad(dx)
      )
    );
  }
  if (dy) {
    qDelta.premultiply(
      new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 0, -1),
        THREE.MathUtils.degToRad(dy)
      )
    );
  }
  if (dz) {
    qDelta.premultiply(
      new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        THREE.MathUtils.degToRad(dz)
      )
    );
  }
  return qDelta;
}

/**
 * Computes user-space translation delta (dx, dy, dz) needed to align `box`
 * to `targetBox` according to `kind`.
 * Recall user (x, y, z) maps to Three.js (x, -z, y).
 */
export function computeAlignmentDelta(
  box: THREE.Box3,
  targetBox: THREE.Box3,
  kind: AlignKind
): Vec3 {
  let dx = 0;
  let dy = 0;
  let dz = 0;

  if (kind === 'left') {
    dx = targetBox.min.x - box.min.x;
  } else if (kind === 'centerX' || kind === 'centerXY') {
    dx = (targetBox.min.x + targetBox.max.x) / 2 - (box.min.x + box.max.x) / 2;
  } else if (kind === 'right') {
    dx = targetBox.max.x - box.max.x;
  }

  if (kind === 'top') {
    // user +Y corresponds to -Z in Three.js, so top edge = min.z
    dy = -(targetBox.min.z - box.min.z);
  } else if (kind === 'centerY' || kind === 'centerXY') {
    dy = -((targetBox.min.z + targetBox.max.z) / 2 - (box.min.z + box.max.z) / 2);
  } else if (kind === 'bottom') {
    dy = -(targetBox.max.z - box.max.z);
  }

  if (kind === 'floor') {
    dz = targetBox.min.y - box.min.y;
  } else if (kind === 'centerZ') {
    dz = (targetBox.min.y + targetBox.max.y) / 2 - (box.min.y + box.max.y) / 2;
  } else if (kind === 'ceiling') {
    dz = targetBox.max.y - box.max.y;
  }

  return {
    x: Math.round(dx * 1e6) / 1e6 || 0,
    y: Math.round(dy * 1e6) / 1e6 || 0,
    z: Math.round(dz * 1e6) / 1e6 || 0,
  };
}


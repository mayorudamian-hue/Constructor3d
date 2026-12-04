import * as THREE from 'three';

export type GizmoAxis = 'x' | 'y' | 'z';
export type GizmoHandleAxis = GizmoAxis | 'xyz';
export type GizmoOp = 'translate' | 'rotate' | 'scale';

export const GIZMO_AXIS_COLORS: Record<GizmoHandleAxis, { base: number; hover: number }> = {
  x: { base: 0xef4444, hover: 0xfca5a5 },
  y: { base: 0x22c55e, hover: 0x86efac },
  z: { base: 0x3b82f6, hover: 0x93c5fd },
  xyz: { base: 0xf8fafc, hover: 0xfde047 },
};

/**
 * Returns the unit direction vector in Three.js world space corresponding
 * to a user-space axis:
 *   x -> +X_world (Red)
 *   y -> -Z_world (Green)
 *   z -> +Y_world (Blue)
 */
export function getGizmoAxisWorld(axis: GizmoAxis): THREE.Vector3 {
  if (axis === 'x') return new THREE.Vector3(1, 0, 0);
  if (axis === 'y') return new THREE.Vector3(0, 0, -1);
  return new THREE.Vector3(0, 1, 0);
}

/**
 * Right-handed orthonormal basis (u, v) in the plane perpendicular to `axisWorld`
 * such that u × v === axisWorld. Measuring atan2(p·v, p·u) increases in the
 * exact right-handed rotation direction around `axisWorld`.
 */
export function getRotationPlaneBasis(axis: GizmoAxis): {
  axisWorld: THREE.Vector3;
  u: THREE.Vector3;
  v: THREE.Vector3;
} {
  if (axis === 'x') {
    return {
      axisWorld: new THREE.Vector3(1, 0, 0),
      u: new THREE.Vector3(0, 1, 0),
      v: new THREE.Vector3(0, 0, 1),
    };
  }
  if (axis === 'y') {
    return {
      axisWorld: new THREE.Vector3(0, 0, -1),
      u: new THREE.Vector3(1, 0, 0),
      v: new THREE.Vector3(0, -1, 0),
    };
  }
  return {
    axisWorld: new THREE.Vector3(0, 1, 0),
    u: new THREE.Vector3(1, 0, 0),
    v: new THREE.Vector3(0, 0, -1),
  };
}

/**
 * Computes parameter `t` along line `P(t) = lineOrigin + t * axisDir`
 * closest to camera ray `Q(s) = rayOrigin + s * rayDir`.
 * Falls back smoothly if ray is nearly parallel to `axisDir`.
 */
export function projectRayOntoAxisLine(
  rayOrigin: THREE.Vector3,
  rayDir: THREE.Vector3,
  lineOrigin: THREE.Vector3,
  axisDir: THREE.Vector3,
  fallbackT = 0
): number {
  const e = axisDir.dot(rayDir);
  const denom = 1 - e * e;
  if (denom < 1e-4) {
    return fallbackT;
  }
  const rx = rayOrigin.x - lineOrigin.x;
  const ry = rayOrigin.y - lineOrigin.y;
  const rz = rayOrigin.z - lineOrigin.z;
  const c = axisDir.x * rx + axisDir.y * ry + axisDir.z * rz;
  const f = rayDir.x * rx + rayDir.y * ry + rayDir.z * rz;
  const t = (c - e * f) / denom;
  return Number.isFinite(t) ? t : fallbackT;
}

/**
 * Intersects a camera ray with the rotation plane passing through `planeOrigin`
 * with normal `axisDir`, returning the signed angle (radians) in (-π, π].
 * Returns null if the ray is nearly grazing the plane (`|rayDir · axisDir| < 0.08`).
 */
export function computeRotationAngleOnPlane(
  rayOrigin: THREE.Vector3,
  rayDir: THREE.Vector3,
  planeOrigin: THREE.Vector3,
  axisDir: THREE.Vector3,
  uAxis: THREE.Vector3,
  vAxis: THREE.Vector3
): number | null {
  const denom = rayDir.dot(axisDir);
  if (Math.abs(denom) < 0.08) return null;

  const ox = planeOrigin.x - rayOrigin.x;
  const oy = planeOrigin.y - rayOrigin.y;
  const oz = planeOrigin.z - rayOrigin.z;
  const s = (ox * axisDir.x + oy * axisDir.y + oz * axisDir.z) / denom;
  if (!Number.isFinite(s) || s <= 0) return null;

  const hx = rayOrigin.x + rayDir.x * s - planeOrigin.x;
  const hy = rayOrigin.y + rayDir.y * s - planeOrigin.y;
  const hz = rayOrigin.z + rayDir.z * s - planeOrigin.z;

  const cu = hx * uAxis.x + hy * uAxis.y + hz * uAxis.z;
  const cv = hx * vAxis.x + hy * vAxis.y + hz * vAxis.z;
  if (cu * cu + cv * cv < 1e-10) return null;
  return Math.atan2(cv, cu);
}

/**
 * Wraps an angular difference into [-π, π] for continuous multi-turn dragging.
 */
export function wrapSignedAngleRad(deltaRad: number): number {
  let d = deltaRad;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function snapGizmoRotationDeg(
  rawDeg: number,
  ctrl: boolean,
  shift: boolean
): number {
  if (ctrl) return Math.round(rawDeg / 15) * 15;
  if (shift) return Math.round(rawDeg * 10) / 10;
  return Math.round(rawDeg);
}

export function snapGizmoScaleFactor(
  rawFactor: number,
  ctrl: boolean,
  shift: boolean
): number {
  const clamped = Math.min(25, Math.max(0.05, rawFactor));
  if (ctrl) return Math.max(0.1, Math.round(clamped * 10) / 10);
  if (shift) return Math.max(0.05, Math.round(clamped * 1000) / 1000);
  return Math.max(0.05, Math.round(clamped * 100) / 100);
}

export function computeScreenGizmoScale(
  cameraPos: THREE.Vector3,
  targetPos: THREE.Vector3,
  is2D: boolean
): number {
  const dist = Math.max(0.05, cameraPos.distanceTo(targetPos));
  const raw = dist * 0.145;
  return is2D ? Math.min(0.6, Math.max(0.012, raw)) : Math.min(12, Math.max(0.18, raw));
}

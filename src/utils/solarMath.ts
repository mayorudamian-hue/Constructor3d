import * as THREE from 'three';
import type { SolarTriangleMetrics, Vec3, WorkspaceDim } from '../types/scene';

export const DEFAULT_SUN_ELEVATION_DEG = 45;
export const MIN_SUN_ELEVATION_DEG = 5;
export const MAX_SUN_ELEVATION_DEG = 89;

export const DEFAULT_SUN_AZIMUTH_DEG = 0;
export const MIN_SUN_AZIMUTH_DEG = 0;
export const MAX_SUN_AZIMUTH_DEG = 360;

export function clampSunElevation(deg: number): number {
  if (!Number.isFinite(deg)) return DEFAULT_SUN_ELEVATION_DEG;
  const clamped = Math.min(MAX_SUN_ELEVATION_DEG, Math.max(MIN_SUN_ELEVATION_DEG, deg));
  return Math.round(clamped * 100) / 100;
}

/**
 * Horizontal shadow projection azimuth in degrees:
 *   0°   -> toward back (+Y user / -Z world)
 *   90°  -> toward right (+X user / +X world)
 *   180° -> toward front (-Y user / +Z world)
 *   270° -> toward left (-X user / -X world)
 */
export function clampSunAzimuth(deg: number): number {
  if (!Number.isFinite(deg)) return DEFAULT_SUN_AZIMUTH_DEG;
  let v = deg;
  if (v < MIN_SUN_AZIMUTH_DEG || v > MAX_SUN_AZIMUTH_DEG) {
    v = ((v % 360) + 360) % 360;
  }
  return Math.round(v * 100) / 100;
}

/**
 * Unit horizontal vector in Three.js world space indicating the direction
 * in which shadows are projected along the floor (y = 0).
 */
export function computeShadowHorizontalDirWorld(
  azimuthDeg = DEFAULT_SUN_AZIMUTH_DEG
): THREE.Vector3 {
  const azRad = THREE.MathUtils.degToRad(clampSunAzimuth(azimuthDeg));
  return new THREE.Vector3(Math.sin(azRad), 0, -Math.cos(azRad)).normalize();
}

/**
 * Unit direction vector of solar rays traveling from the sun toward the ground:
 * User space:  (cos α · sin φ, cos α · cos φ, -sin α)
 * World space: (cos α · sin φ, -sin α, -cos α · cos φ)
 */
export function computeSunDirectionWorld(
  elevationDeg: number,
  azimuthDeg = DEFAULT_SUN_AZIMUTH_DEG
): THREE.Vector3 {
  const elRad = THREE.MathUtils.degToRad(clampSunElevation(elevationDeg));
  const azRad = THREE.MathUtils.degToRad(clampSunAzimuth(azimuthDeg));
  const cosA = Math.cos(elRad);
  const sinA = Math.sin(elRad);
  const sinP = Math.sin(azRad);
  const cosP = Math.cos(azRad);
  return new THREE.Vector3(cosA * sinP, -sinA, -cosA * cosP).normalize();
}

export interface SunLightCameraParams {
  target: THREE.Vector3;
  position: THREE.Vector3;
  left: number;
  right: number;
  top: number;
  bottom: number;
  near: number;
  far: number;
}

/**
 * Computes light position, target, and tight orthographic shadow frustum
 * covering all shadow-casting boxes and their projected shadows on y = 0.
 */
export function computeSunLightCameraParams(
  elevationDeg: number,
  azimuthDeg: number,
  casterBoxes: THREE.Box3[],
  workspaceDim: WorkspaceDim
): SunLightCameraParams {
  const elev = clampSunElevation(elevationDeg);
  const azim = clampSunAzimuth(azimuthDeg);
  const elRad = THREE.MathUtils.degToRad(elev);
  const azRad = THREE.MathUtils.degToRad(azim);
  const sinA = Math.sin(elRad);
  const cosA = Math.cos(elRad);
  const tanA = Math.tan(elRad);
  const sinP = Math.sin(azRad);
  const cosP = Math.cos(azRad);

  const bounds = new THREE.Box3();
  if (casterBoxes.length > 0) {
    casterBoxes.forEach((b) => {
      if (b.isEmpty()) return;
      bounds.union(b);
      const topHeight = Math.max(0, b.max.y);
      const shadowReach = Math.min(120, topHeight / Math.max(tanA, 1e-4));
      const sx = sinP * shadowReach;
      const sz = -cosP * shadowReach;
      bounds.expandByPoint(new THREE.Vector3(b.min.x + sx, 0, b.min.z + sz));
      bounds.expandByPoint(new THREE.Vector3(b.min.x + sx, 0, b.max.z + sz));
      bounds.expandByPoint(new THREE.Vector3(b.max.x + sx, 0, b.min.z + sz));
      bounds.expandByPoint(new THREE.Vector3(b.max.x + sx, 0, b.max.z + sz));
    });
  }
  if (bounds.isEmpty()) {
    bounds.set(
      new THREE.Vector3(0, 0, -workspaceDim.y),
      new THREE.Vector3(workspaceDim.x, workspaceDim.z, 0)
    );
  }

  const target = bounds.getCenter(new THREE.Vector3());
  target.y = 0;

  const size = bounds.getSize(new THREE.Vector3());
  const span = Math.max(4, size.length());
  const dist = Math.max(20, span * 1.5);

  // Camera looks along fwd = (cosA * sinP, -sinA, -cosA * cosP); light sits opposite fwd.
  // Orthonormal camera basis:
  // X_cam = (cosP, 0, sinP)
  // Y_cam = (sinA * sinP, cosA, -sinA * cosP)
  // Z_cam = (-cosA * sinP, sinA, cosA * cosP) [from target toward light]
  const position = new THREE.Vector3(
    target.x - dist * cosA * sinP,
    target.y + dist * sinA,
    target.z + dist * cosA * cosP
  );

  let minLx = Infinity;
  let maxLx = -Infinity;
  let minLy = Infinity;
  let maxLy = -Infinity;
  let minLz = Infinity;
  let maxLz = -Infinity;

  const xs = [bounds.min.x, bounds.max.x];
  const ys = [bounds.min.y, bounds.max.y];
  const zs = [bounds.min.z, bounds.max.z];

  for (let ix = 0; ix < 2; ix++) {
    for (let iy = 0; iy < 2; iy++) {
      for (let iz = 0; iz < 2; iz++) {
        const dx = xs[ix] - target.x;
        const dy = ys[iy] - target.y;
        const dz = zs[iz] - target.z;
        const lx = dx * cosP + dz * sinP;
        const ly = dx * (sinA * sinP) + dy * cosA - dz * (sinA * cosP);
        const lz = -dx * (cosA * sinP) + dy * sinA + dz * (cosA * cosP);
        if (lx < minLx) minLx = lx;
        if (lx > maxLx) maxLx = lx;
        if (ly < minLy) minLy = ly;
        if (ly > maxLy) maxLy = ly;
        if (lz < minLz) minLz = lz;
        if (lz > maxLz) maxLz = lz;
      }
    }
  }

  const pad = Math.max(0.5, span * 0.06);
  const halfMin = 1.25;
  const cx = (minLx + maxLx) * 0.5;
  const cy = (minLy + maxLy) * 0.5;
  const hx = Math.max(halfMin, (maxLx - minLx) * 0.5 + pad);
  const hy = Math.max(halfMin, (maxLy - minLy) * 0.5 + pad);

  return {
    target,
    position,
    left: cx - hx,
    right: cx + hx,
    bottom: cy - hy,
    top: cy + hy,
    near: Math.max(0.5, dist - maxLz - pad * 2),
    far: Math.max(dist - minLz + pad * 2, dist + 2),
  };
}

export interface SolarTriangleData {
  metrics: SolarTriangleMetrics;
  apexWorld: THREE.Vector3;
  baseWorld: THREE.Vector3;
  shadowTipWorld: THREE.Vector3;
}

/**
 * Given world-space vertices of a 3D object, takes the highest point(s) of the object
 * (max Z_user / Y_world), breaking flat-top ties along the shadow direction (azimuth),
 * and returns the exact right triangle onto z = 0 for Pythagorean / trigonometry analysis.
 */
export function computeSolarTriangleFromWorldPoints(
  pointsWorld: Iterable<THREE.Vector3>,
  elevationDeg: number,
  azimuthDeg = DEFAULT_SUN_AZIMUTH_DEG
): SolarTriangleData | null {
  const elev = clampSunElevation(elevationDeg);
  const azim = clampSunAzimuth(azimuthDeg);
  const elRad = THREE.MathUtils.degToRad(elev);
  const azRad = THREE.MathUtils.degToRad(azim);
  const tanA = Math.tan(elRad);
  const sinA = Math.sin(elRad);
  const sinP = Math.sin(azRad);
  const cosP = Math.cos(azRad);

  const candidates: { ux: number; uy: number; uz: number }[] = [];
  let maxUz = -Infinity;

  for (const v of pointsWorld) {
    const ux = v.x;
    const uy = -v.z;
    const uz = v.y;
    if (uz <= 0.002) continue;
    candidates.push({ ux, uy, uz });
    if (uz > maxUz) maxUz = uz;
  }

  if (!candidates.length) return null;

  const eps = 1e-3;
  const highest = candidates.filter((c) => c.uz >= maxUz - eps);

  let maxProj = -Infinity;
  const projs = highest.map((c) => {
    const p = c.ux * sinP + c.uy * cosP;
    if (p > maxProj) maxProj = p;
    return p;
  });
  const chosen = highest.filter((_, idx) => projs[idx] >= maxProj - eps);

  let sumX = 0;
  let sumY = 0;
  let sumZ = 0;
  for (const c of chosen) {
    sumX += c.ux;
    sumY += c.uy;
    sumZ += c.uz;
  }
  const n = chosen.length;
  const ax = sumX / n;
  const ay = sumY / n;
  const az = sumZ / n;

  const shadowLength = az / tanA;
  const rayLength = az / sinA; // === Math.hypot(az, shadowLength)
  const tipX = ax + shadowLength * sinP;
  const tipY = ay + shadowLength * cosP;

  const apexUser: Vec3 = {
    x: Math.round(ax * 1e6) / 1e6,
    y: Math.round(ay * 1e6) / 1e6,
    z: Math.round(az * 1e6) / 1e6,
  };
  const shadowTipUser: Vec3 = {
    x: Math.round(tipX * 1e6) / 1e6,
    y: Math.round(tipY * 1e6) / 1e6,
    z: 0,
  };

  return {
    metrics: {
      elevationDeg: elev,
      azimuthDeg: azim,
      height: Math.round(az * 1e6) / 1e6,
      shadowLength: Math.round(shadowLength * 1e6) / 1e6,
      rayLength: Math.round(rayLength * 1e6) / 1e6,
      apex: apexUser,
      shadowTip: shadowTipUser,
    },
    apexWorld: new THREE.Vector3(ax, az, -ay),
    baseWorld: new THREE.Vector3(ax, 0, -ay),
    shadowTipWorld: new THREE.Vector3(tipX, 0, -tipY),
  };
}

import * as THREE from 'three';
import type {
  PlayAvatarConfig,
  PlayAvatarPreset,
  PlayLiquidState,
  SceneObject,
  VehicleKind,
  VehiclePlayPhase,
} from '../types/scene';

export interface PlayPlayerConfig {
  radius: number;
  height: number;
  eyeHeight: number;
  stepHeight: number;
  walkSpeed: number;
  sprintSpeed: number;
  jumpSpeed: number;
  gravity: number;
  maxSlopeCos: number;
}

export const DEFAULT_PLAY_CONFIG: PlayPlayerConfig = {
  radius: 0.24,
  height: 1.55,
  eyeHeight: 1.38,
  stepHeight: 0.42,
  walkSpeed: 3.6,
  sprintSpeed: 6.2,
  jumpSpeed: 6.7,
  gravity: 18.0,
  maxSlopeCos: 0.52, // ~58 degrees walkable slope
};

export interface PlayPhysicsBody {
  pos: THREE.Vector3; // Feet center position in Three.js world space
  vel: THREE.Vector3;
  grounded: boolean;
  climbing?: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
}

export interface PlayWorldBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
  sampleBaseFloorY?: (x: number, z: number) => number;
}

export function clampPlayPosToWorldBounds(
  pos: THREE.Vector3,
  worldBounds?: PlayWorldBounds
): void {
  if (!worldBounds) return;
  pos.x = THREE.MathUtils.clamp(pos.x, worldBounds.minX, worldBounds.maxX);
  pos.z = THREE.MathUtils.clamp(pos.z, worldBounds.minZ, worldBounds.maxZ);
  const minY = worldBounds.sampleBaseFloorY
    ? worldBounds.sampleBaseFloorY(pos.x, pos.z)
    : (worldBounds.minY ?? 0);
  if (pos.y < minY) pos.y = minY;
  if (typeof worldBounds.maxY === 'number' && pos.y > worldBounds.maxY) {
    pos.y = Math.max(minY, worldBounds.maxY);
  }
}

export interface CustomSkinnedMeshBinding {
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
  restPositions: Float32Array;
  restNormals: Float32Array | null;
  indices: Uint32Array;
  bones: Uint8Array; // 1=legL, 2=legR, 3=armL, 4=armR, 5=head
  weights: Float32Array;
  hipY: number;
  shoulderY: number;
  headY: number;
  armPivotX: number;
  tPoseArms: boolean;
  atRest: boolean;
}

export interface PlayAvatarRig {
  root: THREE.Group;
  bodyGroup?: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  head: THREE.Group;
  customModel?: THREE.Group | null;
  customSkinnedMeshes?: CustomSkinnedMeshBinding[];
  customLegLAngle?: number;
  customLegRAngle?: number;
  customArmLAngle?: number;
  customArmRAngle?: number;
  customHeadPitch?: number;
  walkPhase: number;
  idleTime?: number;
}

export interface PlayAvatarAnimState {
  speed: number;
  grounded: boolean;
  climbing: boolean;
  velY?: number;
  sprinting?: boolean;
  liquidState?: 'none' | 'water' | 'lava';
  submerged?: boolean;
  landImpact?: number;
  pickupPulse?: number;
  vehiclePhase?: VehiclePlayPhase;
  vehicleKind?: VehicleKind | null;
  vehicleMountProgress?: number;
  vehicleSteer?: number;
  vehicleSpeed?: number;
}

export const PLAY_AVATAR_PRESETS: readonly {
  id: Exclude<PlayAvatarPreset, 'custom'>;
  label: string;
  defaultPrimary: string;
  defaultSecondary: string;
}[] = [
  {
    id: 'explorer',
    label: 'Explorador',
    defaultPrimary: '#0284c7',
    defaultSecondary: '#e2e8f0',
  },
  {
    id: 'robot',
    label: 'Robot',
    defaultPrimary: '#64748b',
    defaultSecondary: '#38bdf8',
  },
  {
    id: 'knight',
    label: 'Caballero',
    defaultPrimary: '#94a3b8',
    defaultSecondary: '#f59e0b',
  },
  {
    id: 'astronaut',
    label: 'Astronauta',
    defaultPrimary: '#f8fafc',
    defaultSecondary: '#f97316',
  },
  {
    id: 'casual',
    label: 'Urbano',
    defaultPrimary: '#10b981',
    defaultSecondary: '#f8fafc',
  },
];

export const DEFAULT_PLAY_AVATAR_CONFIG: PlayAvatarConfig = {
  preset: 'explorer',
  primaryColor: '#0284c7',
  secondaryColor: '#e2e8f0',
  customMeshId: null,
  customName: null,
  customYawDeg: 0,
  customAnim: 'walk',
};

export interface PlayDynamicBody {
  obj: SceneObject;
  center: THREE.Vector3;
  vel: THREE.Vector3;
  quat: THREE.Quaternion;
  localCenter: THREE.Vector3;
  scale: THREE.Vector3;
  halfExtents: THREE.Vector3;
  horizRadius: number;
  rollRadius: number;
  isSphere: boolean;
  useObbXZ: boolean;
  mass: number;
  bounce: number;
  grounded: boolean;
}

// Module-level reusable math objects to avoid per-frame GC
const _raycaster = new THREE.Raycaster();
const _origin = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _normalMat = new THREE.Matrix3();
const _worldNormal = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _downVec = new THREE.Vector3(0, -1, 0);
const _tmpVec = new THREE.Vector3();
const _tmpAxis = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpBox = new THREE.Box3();
const _tmpXAxis = new THREE.Vector3();
const _tmpZAxis = new THREE.Vector3();

const DIAG_PROBE = Math.SQRT1_2;
const PROBE_OFFSETS: readonly [number, number][] = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [DIAG_PROBE, DIAG_PROBE],
  [DIAG_PROBE, -DIAG_PROBE],
  [-DIAG_PROBE, DIAG_PROBE],
  [-DIAG_PROBE, -DIAG_PROBE],
];

const HORIZ_ANGLES: readonly number[] = [
  0,
  Math.PI * 0.25,
  -Math.PI * 0.25,
  Math.PI * 0.5,
  -Math.PI * 0.5,
  Math.PI * 0.75,
  -Math.PI * 0.75,
  Math.PI,
];

export interface PlaySurfaceZone {
  obj: SceneObject;
  kind: 'water' | 'lava';
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  isFlat: boolean;
}

export function isLiquidSurface(o: Pick<SceneObject, 'surfaceEffect'>): boolean {
  return o.surfaceEffect === 'water' || o.surfaceEffect === 'lava';
}

const _cullBox = new THREE.Box3();
const _cullCache = new WeakMap<THREE.Object3D, { box: THREE.Box3; m: number[] }>();

function getFastWorldBox(obj: THREE.Object3D): THREE.Box3 {
  const cached = _cullCache.get(obj);
  const el = obj.matrixWorld.elements;
  if (cached) {
    let same = true;
    for (let i = 0; i < 16; i++) {
      if (Math.abs(cached.m[i] - el[i]) > 1e-4) {
        same = false;
        break;
      }
    }
    if (same) return cached.box;
    cached.box.setFromObject(obj);
    for (let i = 0; i < 16; i++) cached.m[i] = el[i];
    return cached.box;
  }
  const box = new THREE.Box3().setFromObject(obj);
  _cullCache.set(obj, { box, m: Array.from(el) });
  return box;
}

export function collectPlayColliders(
  objs: SceneObject[],
  collideAllSolids: boolean,
  hiddenIds?: ReadonlySet<string>,
  excludeIds?: ReadonlySet<string>,
  cullOrigin?: THREE.Vector3,
  cullRadius?: number
): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  const useCull =
    !!cullOrigin && typeof cullRadius === 'number' && cullRadius > 0 && objs.length >= 24;
  const r2 = useCull ? cullRadius! * cullRadius! : 0;

  for (const o of objs) {
    if (o.tipo === 'Punto' || o.tipo === 'Segmento') continue;
    if (
      o.dyn ||
      o.isTriggerZone ||
      o.g?.isTriggerZone ||
      o.collectible ||
      o.g?.collectible ||
      o.npc?.enabled ||
      isLiquidSurface(o)
    ) {
      continue;
    }
    if (hiddenIds?.has(o.id) || excludeIds?.has(o.id)) continue;
    if (!collideAllSolids && !o.col && !o.climbable) continue;
    if (o.motion?.mode && o.motion.mode !== 'none') {
      o.h.updateMatrixWorld(true);
    } else if (o.g?.motion?.mode && o.g.motion.mode !== 'none') {
      o.h.updateMatrixWorld(true);
    } else {
      o.h.updateMatrixWorld(false);
    }
    if (useCull) {
      const box = getFastWorldBox(o.h);
      if (!box.isEmpty()) {
        _cullBox.copy(box);
        const dx =
          cullOrigin!.x < _cullBox.min.x
            ? _cullBox.min.x - cullOrigin!.x
            : cullOrigin!.x > _cullBox.max.x
            ? cullOrigin!.x - _cullBox.max.x
            : 0;
        const dy =
          cullOrigin!.y < _cullBox.min.y
            ? _cullBox.min.y - cullOrigin!.y
            : cullOrigin!.y > _cullBox.max.y
            ? cullOrigin!.y - _cullBox.max.y
            : 0;
        const dz =
          cullOrigin!.z < _cullBox.min.z
            ? _cullBox.min.z - cullOrigin!.z
            : cullOrigin!.z > _cullBox.max.z
            ? cullOrigin!.z - _cullBox.max.z
            : 0;
        if (dx * dx + dy * dy + dz * dz > r2) continue;
      }
    }
    out.push(o.h);
  }
  return out;
}

export function collectPlayClimbables(
  objs: SceneObject[],
  hiddenIds?: ReadonlySet<string>
): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  for (const o of objs) {
    if (
      !o.climbable ||
      o.dyn ||
      o.isTriggerZone ||
      o.g?.isTriggerZone ||
      o.collectible ||
      o.g?.collectible ||
      isLiquidSurface(o) ||
      o.tipo === 'Punto' ||
      o.tipo === 'Segmento' ||
      hiddenIds?.has(o.id)
    ) {
      continue;
    }
    o.h.updateMatrixWorld(true);
    out.push(o.h);
  }
  return out;
}

export function collectPlaySurfaceZones(
  objs: SceneObject[],
  hiddenIds?: ReadonlySet<string>
): PlaySurfaceZone[] {
  const zones: PlaySurfaceZone[] = [];
  for (const o of objs) {
    if (
      (o.surfaceEffect !== 'water' && o.surfaceEffect !== 'lava') ||
      o.isTriggerZone ||
      o.g?.isTriggerZone ||
      o.collectible ||
      o.g?.collectible ||
      o.tipo === 'Punto' ||
      o.tipo === 'Segmento' ||
      hiddenIds?.has(o.id)
    ) {
      continue;
    }
    o.h.updateMatrixWorld(true);
    _tmpBox.setFromObject(o.h);
    if (_tmpBox.isEmpty()) continue;
    const heightY = _tmpBox.max.y - _tmpBox.min.y;
    zones.push({
      obj: o,
      kind: o.surfaceEffect,
      minX: _tmpBox.min.x,
      maxX: _tmpBox.max.x,
      minY: _tmpBox.min.y,
      maxY: _tmpBox.max.y,
      minZ: _tmpBox.min.z,
      maxZ: _tmpBox.max.z,
      isFlat: heightY < 0.08,
    });
  }
  return zones;
}

export interface PlayLiquidContact {
  state: PlayLiquidState;
  submerged: boolean;
  isFlat: boolean;
  surfaceTopY: number;
}

export function detectPlayLiquidContact(
  pos: THREE.Vector3,
  radius: number,
  height: number,
  eyeHeight: number,
  zones: PlaySurfaceZone[]
): PlayLiquidContact {
  if (!zones.length) {
    return { state: 'none', submerged: false, isFlat: false, surfaceTopY: 0 };
  }
  let foundWater: PlaySurfaceZone | null = null;
  let foundLava: PlaySurfaceZone | null = null;

  const padXZ = radius * 0.22;
  for (const z of zones) {
    if (
      pos.x < z.minX - padXZ ||
      pos.x > z.maxX + padXZ ||
      pos.z < z.minZ - padXZ ||
      pos.z > z.maxZ + padXZ
    ) {
      continue;
    }
    const touchesY = z.isFlat
      ? pos.y <= z.maxY + 0.36 && pos.y + height >= z.minY - 0.12
      : pos.y <= z.maxY - 0.04 && pos.y + height >= z.minY + 0.04;
    if (!touchesY) continue;

    if (z.kind === 'lava') {
      if (!foundLava || z.maxY > foundLava.maxY) foundLava = z;
    } else if (!foundWater || z.maxY > foundWater.maxY) {
      foundWater = z;
    }
  }

  if (foundLava) {
    return {
      state: 'lava',
      submerged: !foundLava.isFlat && pos.y + eyeHeight <= foundLava.maxY,
      isFlat: foundLava.isFlat,
      surfaceTopY: foundLava.maxY,
    };
  }
  if (foundWater) {
    return {
      state: 'water',
      submerged: !foundWater.isFlat && pos.y + eyeHeight <= foundWater.maxY,
      isFlat: foundWater.isFlat,
      surfaceTopY: foundWater.maxY,
    };
  }
  return { state: 'none', submerged: false, isFlat: false, surfaceTopY: 0 };
}

export function detectPlayHazardContact(
  pos: THREE.Vector3,
  radius: number,
  height: number,
  objs: SceneObject[],
  hiddenIds?: ReadonlySet<string>
): { hit: boolean; pushDirX: number; pushDirZ: number; objName?: string } {
  const pad = radius + 0.06;
  const pMidY = pos.y + height * 0.45;
  for (const o of objs) {
    if (
      !o.hazard ||
      o.isTriggerZone ||
      o.g?.isTriggerZone ||
      o.collectible ||
      o.g?.collectible ||
      isLiquidSurface(o) ||
      o.tipo === 'Punto' ||
      o.tipo === 'Segmento' ||
      hiddenIds?.has(o.id)
    ) {
      continue;
    }
    o.h.updateMatrixWorld(true);
    _tmpBox.setFromObject(o.h);
    if (_tmpBox.isEmpty()) continue;
    if (
      pos.x >= _tmpBox.min.x - pad &&
      pos.x <= _tmpBox.max.x + pad &&
      pos.z >= _tmpBox.min.z - pad &&
      pos.z <= _tmpBox.max.z + pad &&
      pos.y <= _tmpBox.max.y + 0.06 &&
      pos.y + height >= _tmpBox.min.y - 0.04
    ) {
      const cx = (_tmpBox.min.x + _tmpBox.max.x) * 0.5;
      const cz = (_tmpBox.min.z + _tmpBox.max.z) * 0.5;
      const cy = (_tmpBox.min.y + _tmpBox.max.y) * 0.5;
      let dx = pos.x - cx;
      let dz = pos.z - cz;
      const len = Math.hypot(dx, dz);
      if (len > 1e-4) {
        dx /= len;
        dz /= len;
      } else {
        dx = 0;
        dz = pMidY >= cy ? 1 : -1;
      }
      return { hit: true, pushDirX: dx, pushDirZ: dz, objName: o.nombre };
    }
  }
  return { hit: false, pushDirX: 0, pushDirZ: 0 };
}

function getWorldHitNormal(hit: THREE.Intersection, rayDir: THREE.Vector3): THREE.Vector3 {
  if (hit.face) {
    _normalMat.getNormalMatrix(hit.object.matrixWorld);
    _worldNormal.copy(hit.face.normal).applyMatrix3(_normalMat).normalize();
    if (_worldNormal.dot(rayDir) > 0) {
      _worldNormal.negate();
    }
    return _worldNormal;
  }
  _worldNormal.copy(rayDir).negate();
  return _worldNormal;
}

function findColliderRoot(
  hitObj: THREE.Object3D,
  colliders: THREE.Object3D[]
): THREE.Object3D | null {
  let cur: THREE.Object3D | null = hitObj;
  while (cur) {
    if (colliders.includes(cur)) return cur;
    cur = cur.parent;
  }
  return null;
}

export function sampleGroundSupportY(
  x: number,
  z: number,
  footY: number,
  maxLift: number,
  colliders: THREE.Object3D[],
  cfg: PlayPlayerConfig = DEFAULT_PLAY_CONFIG,
  dynBodies?: PlayDynamicBody[],
  outSupportObj?: { obj: THREE.Object3D | null },
  baseFloorHeight = 0
): number | null {
  const floorHeight = baseFloorHeight;
  let bestY: number | null =
    footY >= floorHeight - 0.5 && footY + maxLift >= floorHeight ? floorHeight : null;
  if (outSupportObj) outSupportObj.obj = null;

  const probeTopY = footY + maxLift;

  if (dynBodies && dynBodies.length) {
    for (const b of dynBodies) {
      const dynTop = b.center.y + b.halfExtents.y;
      if (dynTop > probeTopY + 0.04 || footY < dynTop - 0.3) continue;
      const standRad = b.horizRadius + cfg.radius * 0.58;
      if (Math.hypot(x - b.center.x, z - b.center.z) <= standRad) {
        if (bestY === null || dynTop > bestY) {
          bestY = dynTop;
          if (outSupportObj) outSupportObj.obj = null;
        }
      }
    }
  }

  if (!colliders.length) return bestY;

  const maxDist = maxLift + 6.0;
  _raycaster.near = 0;
  _raycaster.far = maxDist;
  const offsetR = cfg.radius * 0.88;

  for (const [ox, oz] of PROBE_OFFSETS) {
    _origin.set(x + ox * offsetR, probeTopY + 0.02, z + oz * offsetR);
    _raycaster.set(_origin, _downVec);
    const hits = _raycaster.intersectObjects(colliders, true);
    for (const hit of hits) {
      const hy = hit.point.y;
      if (hy > probeTopY + 0.04) continue;
      const n = getWorldHitNormal(hit, _downVec);
      if (n.y < cfg.maxSlopeCos) continue;
      if (bestY === null || hy > bestY) {
        bestY = hy;
        if (outSupportObj) {
          outSupportObj.obj = findColliderRoot(hit.object, colliders);
        }
      }
      break;
    }
  }

  return bestY;
}

function sampleCeilingY(
  x: number,
  z: number,
  footY: number,
  colliders: THREE.Object3D[],
  cfg: PlayPlayerConfig
): number | null {
  if (!colliders.length) return null;
  const startY = footY + cfg.height * 0.72;
  const maxDist = cfg.height * 0.28 + 0.35;
  _raycaster.near = 0;
  _raycaster.far = maxDist;
  const offsetR = cfg.radius * 0.45;
  let lowestCeiling: number | null = null;

  for (const [ox, oz] of PROBE_OFFSETS) {
    _origin.set(x + ox * offsetR, startY, z + oz * offsetR);
    _raycaster.set(_origin, _upVec);
    const hits = _raycaster.intersectObjects(colliders, true);
    for (const hit of hits) {
      if (hit.point.y < footY + cfg.height * 0.65) continue;
      const n = getWorldHitNormal(hit, _upVec);
      if (n.y > -0.45) continue;
      if (lowestCeiling === null || hit.point.y < lowestCeiling) {
        lowestCeiling = hit.point.y;
      }
      break;
    }
  }
  return lowestCeiling;
}

function resolveHorizontalCollisions(
  pos: THREE.Vector3,
  colliders: THREE.Object3D[],
  cfg: PlayPlayerConfig,
  minRayOffset?: number
): void {
  if (!colliders.length) return;
  const lowOffset =
    typeof minRayOffset === 'number' ? minRayOffset : cfg.stepHeight + 0.005;
  const heights = [
    pos.y + lowOffset,
    pos.y + cfg.height * 0.58,
    pos.y + cfg.height - 0.06,
  ];
  _raycaster.near = 0;
  _raycaster.far = cfg.radius + 0.04;

  // Two passes resolve corners cleanly without oscillation
  for (let pass = 0; pass < 2; pass++) {
    for (const hy of heights) {
      for (const ang of HORIZ_ANGLES) {
        _dir.set(Math.cos(ang), 0, Math.sin(ang));
        _origin.set(pos.x, hy, pos.z);
        _raycaster.set(_origin, _dir);
        const hits = _raycaster.intersectObjects(colliders, true);
        if (!hits.length) continue;

        const hit = hits[0];
        if (hit.distance >= cfg.radius) continue;

        const n = getWorldHitNormal(hit, _dir);
        // Ignore walkable ramps/floors so player walks smoothly up slopes
        if (n.y >= cfg.maxSlopeCos) continue;

        const nx = n.x;
        const nz = n.z;
        const horizLen = Math.hypot(nx, nz);
        if (horizLen < 1e-4) continue;

        const push = cfg.radius - hit.distance + 0.002;
        pos.x += (nx / horizLen) * push;
        pos.z += (nz / horizLen) * push;
      }
    }
  }
}

export function resolvePlayVehicleHorizontalCollisions(
  pos: THREE.Vector3,
  radius: number,
  height: number,
  stepHeight: number,
  maxSlopeCos: number,
  colliders: THREE.Object3D[]
): void {
  if (!colliders.length) return;
  const r = Math.max(0.32, radius);
  const heights = [
    pos.y + Math.max(0.28, stepHeight) + 0.05,
    pos.y + Math.max(0.55, height * 0.52),
  ];
  _raycaster.near = 0;
  _raycaster.far = r + 0.06;

  for (let pass = 0; pass < 2; pass++) {
    for (const hy of heights) {
      for (const ang of HORIZ_ANGLES) {
        _dir.set(Math.cos(ang), 0, Math.sin(ang));
        _origin.set(pos.x, hy, pos.z);
        _raycaster.set(_origin, _dir);
        const hits = _raycaster.intersectObjects(colliders, true);
        if (!hits.length) continue;

        const hit = hits[0];
        if (hit.distance >= r) continue;

        const n = getWorldHitNormal(hit, _dir);
        if (n.y >= maxSlopeCos) continue;

        const horizLen = Math.hypot(n.x, n.z);
        if (horizLen < 1e-4) continue;

        const push = r - hit.distance + 0.004;
        pos.x += (n.x / horizLen) * push;
        pos.z += (n.z / horizLen) * push;
      }
    }
  }
}

interface ClimbableContact {
  nx: number;
  nz: number;
  distance: number;
  topY: number;
}

const CLIMB_PROBE_ANGLES: number[] = [...HORIZ_ANGLES];

function detectClimbableContact(
  pos: THREE.Vector3,
  dirX: number,
  dirZ: number,
  dirLen: number,
  climbables: THREE.Object3D[],
  cfg: PlayPlayerConfig
): ClimbableContact | null {
  if (!climbables.length) return null;

  const reach = cfg.radius + 0.24;
  const heights = [
    pos.y + 0.08,
    pos.y + 0.42,
    pos.y + cfg.height * 0.56,
    pos.y + cfg.height - 0.2,
  ];
  const hasDir = dirLen > 1e-4;
  const dirs: [number, number][] = [];
  if (hasDir) {
    dirs.push([dirX, dirZ]);
  }
  for (const ang of CLIMB_PROBE_ANGLES) {
    dirs.push([Math.cos(ang), Math.sin(ang)]);
  }

  let best: ClimbableContact | null = null;
  let bestScore = -Infinity;

  for (const climbObj of climbables) {
    _tmpBox.setFromObject(climbObj);
    if (_tmpBox.isEmpty()) continue;
    if (
      pos.x < _tmpBox.min.x - reach - 0.15 ||
      pos.x > _tmpBox.max.x + reach + 0.15 ||
      pos.z < _tmpBox.min.z - reach - 0.15 ||
      pos.z > _tmpBox.max.z + reach + 0.15 ||
      pos.y > _tmpBox.max.y + 0.05 ||
      pos.y + cfg.height < _tmpBox.min.y - 0.1
    ) {
      continue;
    }

    for (const hy of heights) {
      for (const [dx, dz] of dirs) {
        _raycaster.near = 0;
        _raycaster.far = reach;
        _dir.set(dx, 0, dz);
        _origin.set(pos.x, hy, pos.z);
        _raycaster.set(_origin, _dir);
        const hits = _raycaster.intersectObject(climbObj, true);
        if (!hits.length) continue;

        const hit = hits[0];
        const n = getWorldHitNormal(hit, _dir);
        if (n.y >= cfg.maxSlopeCos) continue;
        const hLen = Math.hypot(n.x, n.z);
        if (hLen < 0.15) continue;

        const nx = n.x / hLen;
        const nz = n.z / hLen;

        // Determine exact walkable top surface height just inside the contacted face
        let topY = _tmpBox.max.y;
        _raycaster.near = 0;
        _raycaster.far = Math.max(0.5, _tmpBox.max.y - _tmpBox.min.y + 0.6);
        _origin.set(hit.point.x - nx * 0.12, _tmpBox.max.y + 0.25, hit.point.z - nz * 0.12);
        _raycaster.set(_origin, _downVec);
        const topHits = _raycaster.intersectObject(climbObj, true);
        if (topHits.length) {
          topY = topHits[0].point.y;
        }
        if (topY <= pos.y + 0.04) continue;

        const approachDot = hasDir ? -(dirX * nx + dirZ * nz) : 0;
        const score = (hasDir ? approachDot * 2.0 : 0) - hit.distance;
        if (score > bestScore) {
          bestScore = score;
          best = { nx, nz, distance: hit.distance, topY };
        }
      }
    }
  }

  return best;
}

export function stepPlayPlayerPhysics(
  body: PlayPhysicsBody,
  dt: number,
  input: {
    forward: number; // +1 forward, -1 backward
    right: number; // +1 right, -1 left
    sprint: boolean;
    jumpQueued: boolean;
    jumpHeld?: boolean;
  },
  yaw: number,
  gravityEnabled: boolean,
  colliders: THREE.Object3D[],
  worldBounds: PlayWorldBounds,
  cfg: PlayPlayerConfig = DEFAULT_PLAY_CONFIG,
  climbables: THREE.Object3D[] = [],
  surfaceZones: PlaySurfaceZone[] = [],
  dynBodies?: PlayDynamicBody[]
): {
  horizontalSpeed: number;
  jumped: boolean;
  climbing: boolean;
  liquidState: PlayLiquidState;
  submerged: boolean;
  supportCollider: THREE.Object3D | null;
} {
  const safeDt = Math.min(0.05, Math.max(0.0001, dt));
  const preLiquid = detectPlayLiquidContact(
    body.pos,
    cfg.radius,
    cfg.height,
    cfg.eyeHeight,
    surfaceZones
  );
  const inWater = preLiquid.state === 'water';
  const inLava = preLiquid.state === 'lava';
  const inDeepLiquid = (inWater || inLava) && !preLiquid.isFlat;

  if (input.jumpQueued) {
    body.jumpBufferTimer = 0.16;
  } else {
    body.jumpBufferTimer = Math.max(0, body.jumpBufferTimer - safeDt);
  }

  const wasGrounded = body.grounded;
  if (wasGrounded) {
    body.coyoteTimer = 0.13;
  } else {
    body.coyoteTimer = Math.max(0, body.coyoteTimer - safeDt);
  }

  // Desired horizontal direction from yaw
  const sy = Math.sin(yaw);
  const cy = Math.cos(yaw);
  let dirX = -sy * input.forward + cy * input.right;
  let dirZ = -cy * input.forward - sy * input.right;
  const dirLen = Math.hypot(dirX, dirZ);
  if (dirLen > 1e-5) {
    dirX /= dirLen;
    dirZ /= dirLen;
  }

  const speedScale = inLava ? 0.42 : inWater ? (inDeepLiquid ? 0.65 : 0.74) : 1;
  const targetSpeed =
    dirLen > 1e-5
      ? (input.sprint ? cfg.sprintSpeed : cfg.walkSpeed) * speedScale
      : 0;
  const accel = inLava ? 5.5 : inWater ? 7.5 : wasGrounded ? 18 : 9;
  const alpha = 1 - Math.exp(-accel * safeDt);
  body.vel.x = THREE.MathUtils.lerp(body.vel.x, dirX * targetSpeed, alpha);
  body.vel.z = THREE.MathUtils.lerp(body.vel.z, dirZ * targetSpeed, alpha);
  if (targetSpeed === 0 && Math.hypot(body.vel.x, body.vel.z) < 0.03) {
    body.vel.x = 0;
    body.vel.z = 0;
  }

  const wasClimbing = !!body.climbing;
  let jumped = false;

  if (!wasClimbing) {
    if (inDeepLiquid && inWater) {
      const swimUp = !!input.jumpHeld || input.jumpQueued || body.jumpBufferTimer > 0;
      if (swimUp) {
        if (
          (input.jumpQueued || body.jumpBufferTimer > 0) &&
          preLiquid.surfaceTopY - body.pos.y < 1.05
        ) {
          // Hop out onto pool rim when swimming near top surface
          body.vel.y = Math.max(body.vel.y, cfg.jumpSpeed * 0.86);
        } else {
          const targetSwimUp = input.sprint ? 4.8 : 3.6;
          body.vel.y = THREE.MathUtils.lerp(
            body.vel.y,
            targetSwimUp,
            1 - Math.exp(-9.5 * safeDt)
          );
        }
        body.grounded = false;
        body.jumpBufferTimer = 0;
        jumped = true;
      } else if (gravityEnabled) {
        // Gentle buoyant sink inside deep water
        body.vel.y = THREE.MathUtils.lerp(
          body.vel.y,
          -0.85,
          1 - Math.exp(-3.4 * safeDt)
        );
      } else {
        body.vel.y *= Math.exp(-5 * safeDt);
      }
    } else if (inDeepLiquid && inLava) {
      if (body.jumpBufferTimer > 0 && (body.coyoteTimer > 0 || preLiquid.surfaceTopY - body.pos.y < 1.0)) {
        body.vel.y = cfg.jumpSpeed * 0.56;
        body.grounded = false;
        body.coyoteTimer = 0;
        body.jumpBufferTimer = 0;
        jumped = true;
      } else if (gravityEnabled) {
        body.vel.y = THREE.MathUtils.lerp(
          body.vel.y,
          -0.65,
          1 - Math.exp(-5.5 * safeDt)
        );
      } else {
        body.vel.y *= Math.exp(-6 * safeDt);
      }
    } else if (gravityEnabled) {
      // Jump execution (with coyote time + input buffering)
      if (body.jumpBufferTimer > 0 && body.coyoteTimer > 0) {
        body.vel.y = inLava ? cfg.jumpSpeed * 0.62 : cfg.jumpSpeed;
        body.grounded = false;
        body.coyoteTimer = 0;
        body.jumpBufferTimer = 0;
        jumped = true;
      }
      body.vel.y = Math.max(-28, body.vel.y - cfg.gravity * safeDt);
    } else {
      // Low/zero gravity mode: Space rises, otherwise gentle hover
      if (input.jumpQueued || input.jumpHeld) {
        body.vel.y = 3.2;
        body.jumpBufferTimer = 0;
        jumped = true;
      } else {
        body.vel.y *= Math.exp(-4 * safeDt);
      }
    }
  }

  // Sub-stepped horizontal move + wall sliding + Quake-style stair step-up
  const moveX = body.vel.x * safeDt;
  const moveZ = body.vel.z * safeDt;
  const horizDist = Math.hypot(moveX, moveZ);
  const steps = Math.max(1, Math.ceil(horizDist / (cfg.radius * 0.45)));
  const stepX = moveX / steps;
  const stepZ = moveZ / steps;
  const allowStepUp = !wasClimbing && (wasGrounded || body.vel.y <= 0.5);
  const subSupportOut: { obj: THREE.Object3D | null } = { obj: null };
  let steppedUpThisTick = false;

  for (let s = 0; s < steps; s++) {
    const startX = body.pos.x;
    const startY = body.pos.y;
    const startZ = body.pos.z;

    body.pos.x = THREE.MathUtils.clamp(
      startX + stepX,
      worldBounds.minX,
      worldBounds.maxX
    );
    body.pos.z = THREE.MathUtils.clamp(
      startZ + stepZ,
      worldBounds.minZ,
      worldBounds.maxZ
    );
    resolveHorizontalCollisions(body.pos, colliders, cfg);
    body.pos.x = THREE.MathUtils.clamp(body.pos.x, worldBounds.minX, worldBounds.maxX);
    body.pos.z = THREE.MathUtils.clamp(body.pos.z, worldBounds.minZ, worldBounds.maxZ);

    const reqDist = Math.hypot(stepX, stepZ);
    const flatProgress =
      reqDist > 1e-6
        ? ((body.pos.x - startX) * stepX + (body.pos.z - startZ) * stepZ) / reqDist
        : reqDist;

    // If horizontal movement hit a riser or a tight next step, try stepping up first
    // so narrow staircases and multi-step runs don't push the player back off step #1.
    if (allowStepUp && reqDist > 1e-5 && flatProgress < reqDist * 0.85) {
      const ceilHere = sampleCeilingY(startX, startZ, startY, colliders, cfg);
      const maxHeadLift =
        ceilHere !== null ? Math.max(0, ceilHere - cfg.height - startY - 0.01) : cfg.stepHeight;
      const stepAllowance = Math.min(cfg.stepHeight, maxHeadLift);
      if (stepAllowance > 0.05) {
        const tryPos = _tmpVec.set(
          THREE.MathUtils.clamp(startX + stepX, worldBounds.minX, worldBounds.maxX),
          startY + stepAllowance,
          THREE.MathUtils.clamp(startZ + stepZ, worldBounds.minZ, worldBounds.maxZ)
        );
        resolveHorizontalCollisions(tryPos, colliders, cfg, 0.05);
        tryPos.x = THREE.MathUtils.clamp(tryPos.x, worldBounds.minX, worldBounds.maxX);
        tryPos.z = THREE.MathUtils.clamp(tryPos.z, worldBounds.minZ, worldBounds.maxZ);

        const stepProgress =
          ((tryPos.x - startX) * stepX + (tryPos.z - startZ) * stepZ) / reqDist;

        if (stepProgress > flatProgress + 0.002) {
          const stepFloorY = worldBounds.sampleBaseFloorY
            ? worldBounds.sampleBaseFloorY(tryPos.x, tryPos.z)
            : 0;
          const stepGroundY = sampleGroundSupportY(
            tryPos.x,
            tryPos.z,
            startY,
            stepAllowance,
            colliders,
            cfg,
            dynBodies,
            subSupportOut,
            stepFloorY
          );
          if (
            stepGroundY !== null &&
            stepGroundY > startY + 0.01 &&
            stepGroundY <= startY + stepAllowance + 0.02
          ) {
            const ceilThere = sampleCeilingY(tryPos.x, tryPos.z, stepGroundY, colliders, cfg);
            if (ceilThere === null || ceilThere >= stepGroundY + cfg.height + 0.01) {
              body.pos.set(tryPos.x, stepGroundY, tryPos.z);
              steppedUpThisTick = true;
              continue;
            }
          }
        }
      }
    }

    // Even when flat motion succeeded, immediately lift onto a rising tread or slope
    // inside the sub-step so the next sub-step clears the following riser smoothly.
    if (allowStepUp && wasGrounded && body.vel.y <= 0.1 && reqDist > 1e-5) {
      const rampFloorY = worldBounds.sampleBaseFloorY
        ? worldBounds.sampleBaseFloorY(body.pos.x, body.pos.z)
        : 0;
      const rampY = sampleGroundSupportY(
        body.pos.x,
        body.pos.z,
        startY,
        cfg.stepHeight,
        colliders,
        cfg,
        dynBodies,
        subSupportOut,
        rampFloorY
      );
      if (
        rampY !== null &&
        rampY > startY + 0.005 &&
        rampY <= startY + cfg.stepHeight + 0.03
      ) {
        const ceilOnRamp = sampleCeilingY(body.pos.x, body.pos.z, rampY, colliders, cfg);
        if (ceilOnRamp === null || ceilOnRamp >= rampY + cfg.height + 0.01) {
          body.pos.y = rampY;
          steppedUpThisTick = true;
        }
      }
    }
  }
  if (steppedUpThisTick && body.vel.y < 0) {
    body.vel.y = 0;
    body.grounded = true;
  }
  if (body.pos.x <= worldBounds.minX + 1e-5 && body.vel.x < 0) body.vel.x = 0;
  if (body.pos.x >= worldBounds.maxX - 1e-5 && body.vel.x > 0) body.vel.x = 0;
  if (body.pos.z <= worldBounds.minZ + 1e-5 && body.vel.z < 0) body.vel.z = 0;
  if (body.pos.z >= worldBounds.maxZ - 1e-5 && body.vel.z > 0) body.vel.z = 0;

  // Automatic 90-degree vertical ladder / climbable detection
  const climbContact = detectClimbableContact(
    body.pos,
    dirX,
    dirZ,
    dirLen,
    climbables,
    cfg
  );

  let toppedOut = false;
  if (climbContact) {
    const approachDot = dirLen > 1e-4 ? -(dirX * climbContact.nx + dirZ * climbContact.nz) : 0;
    const movingAway = dirLen > 1e-4 && approachDot < -0.25;
    const holdingClimb = wasClimbing && !body.grounded && dirLen <= 1e-4;
    const approaching = dirLen > 1e-4 && approachDot > 0.05;
    const jumpUpLadder = body.jumpBufferTimer > 0 && !movingAway && (wasClimbing || approachDot >= -0.05);

    if (movingAway && body.jumpBufferTimer > 0) {
      // Jump away off the ladder
      body.vel.y = cfg.jumpSpeed * 0.9;
      body.climbing = false;
      body.grounded = false;
      body.jumpBufferTimer = 0;
      jumped = true;
    } else if (movingAway) {
      body.climbing = false;
      if (gravityEnabled) {
        body.vel.y = Math.max(-28, body.vel.y - cfg.gravity * safeDt);
      }
    } else if (approaching || jumpUpLadder) {
      const climbSpeed = input.sprint ? 4.8 : 3.5;
      body.vel.y = climbSpeed;
      body.climbing = true;
      body.grounded = false;
      body.jumpBufferTimer = 0;

      // Top-out assist: cleanly step onto the top surface when feet reach the top lip
      if (body.pos.y + climbSpeed * safeDt >= climbContact.topY - 0.24) {
        const farLedgeX = THREE.MathUtils.clamp(
          body.pos.x - climbContact.nx * (cfg.radius * 0.8 + 0.16),
          worldBounds.minX,
          worldBounds.maxX
        );
        const farLedgeZ = THREE.MathUtils.clamp(
          body.pos.z - climbContact.nz * (cfg.radius * 0.8 + 0.16),
          worldBounds.minZ,
          worldBounds.maxZ
        );
        // Avoid overshooting thin ladders with no floor directly behind the top lip
        const farFloorY = worldBounds.sampleBaseFloorY
          ? worldBounds.sampleBaseFloorY(farLedgeX, farLedgeZ)
          : 0;
        const farSupport = sampleGroundSupportY(
          farLedgeX,
          farLedgeZ,
          climbContact.topY - 0.06,
          0.18,
          colliders,
          cfg,
          dynBodies,
          undefined,
          farFloorY
        );
        const hasFarFloor = farSupport !== null && farSupport >= climbContact.topY - 0.18;
        const ledgeX = hasFarFloor
          ? farLedgeX
          : THREE.MathUtils.clamp(
              body.pos.x - climbContact.nx * (cfg.radius * 0.35 + 0.05),
              worldBounds.minX,
              worldBounds.maxX
            );
        const ledgeZ = hasFarFloor
          ? farLedgeZ
          : THREE.MathUtils.clamp(
              body.pos.z - climbContact.nz * (cfg.radius * 0.35 + 0.05),
              worldBounds.minZ,
              worldBounds.maxZ
            );
        const ceilAboveLedge = sampleCeilingY(
          ledgeX,
          ledgeZ,
          climbContact.topY,
          colliders,
          cfg
        );
        if (ceilAboveLedge === null || ceilAboveLedge >= climbContact.topY + cfg.height) {
          body.pos.x = ledgeX;
          body.pos.z = ledgeZ;
          body.pos.y = climbContact.topY + 0.005;
          resolveHorizontalCollisions(body.pos, colliders, cfg);
          clampPlayPosToWorldBounds(body.pos, worldBounds);
          body.vel.y = 0;
          body.grounded = true;
          body.climbing = false;
          toppedOut = true;
        }
      }
    } else if (holdingClimb) {
      body.vel.y = 0;
      body.climbing = true;
      body.grounded = false;
    } else {
      body.climbing = false;
      if (wasClimbing && gravityEnabled) {
        if (body.jumpBufferTimer > 0) {
          body.vel.y = cfg.jumpSpeed * 0.92;
          body.grounded = false;
          body.coyoteTimer = 0;
          body.jumpBufferTimer = 0;
          jumped = true;
        } else {
          body.vel.y = Math.max(-28, body.vel.y - cfg.gravity * safeDt);
        }
      }
    }
  } else {
    body.climbing = false;
    if (wasClimbing && gravityEnabled) {
      if (body.jumpBufferTimer > 0) {
        body.vel.y = cfg.jumpSpeed * 0.92;
        body.grounded = false;
        body.coyoteTimer = 0;
        body.jumpBufferTimer = 0;
        jumped = true;
      } else {
        body.vel.y = Math.max(-28, body.vel.y - cfg.gravity * safeDt);
      }
    }
  }

  let supportCollider: THREE.Object3D | null = null;
  const supportHitOut: { obj: THREE.Object3D | null } = { obj: null };

  // Vertical integration + ground/ceiling resolution
  if (!toppedOut) {
    const prevY = body.pos.y;
    const nextY = prevY + body.vel.y * safeDt;

    if (body.climbing) {
      if (body.vel.y > 0) {
        const ceilY = sampleCeilingY(body.pos.x, body.pos.z, prevY, colliders, cfg);
        if (ceilY !== null && nextY + cfg.height > ceilY) {
          body.pos.y = Math.max(prevY, ceilY - cfg.height - 0.005);
          body.vel.y = 0;
        } else {
          body.pos.y = nextY;
        }
      }
      body.grounded = false;
    } else if (body.vel.y > 0) {
      const ceilY = sampleCeilingY(body.pos.x, body.pos.z, prevY, colliders, cfg);
      if (ceilY !== null && nextY + cfg.height > ceilY) {
        body.pos.y = Math.max(prevY, ceilY - cfg.height - 0.005);
        body.vel.y = 0;
      } else {
        body.pos.y = nextY;
      }
      body.grounded = false;
    } else {
      const maxLift = wasGrounded && !jumped ? cfg.stepHeight : 0.14;
      const curFloorY = worldBounds.sampleBaseFloorY
        ? worldBounds.sampleBaseFloorY(body.pos.x, body.pos.z)
        : 0;
      const supportY = sampleGroundSupportY(
        body.pos.x,
        body.pos.z,
        prevY,
        maxLift,
        colliders,
        cfg,
        dynBodies,
        supportHitOut,
        curFloorY
      );
      if (supportY !== null) {
        const snapDownTol = wasGrounded && !jumped ? Math.max(0.06, cfg.stepHeight * 0.65) : 0.02;
        if (
          nextY <= supportY + snapDownTol &&
          supportY - prevY <= maxLift + 0.02 &&
          nextY >= supportY - cfg.stepHeight - 0.1
        ) {
          const snapUp = supportY > prevY + 0.01;
          const ceilAtSupport = snapUp
            ? sampleCeilingY(body.pos.x, body.pos.z, supportY, colliders, cfg)
            : null;
          if (!snapUp || ceilAtSupport === null || ceilAtSupport >= supportY + cfg.height + 0.01) {
            body.pos.y = supportY;
            body.vel.y = 0;
            body.grounded = true;
            supportCollider = supportHitOut.obj;
          } else {
            body.pos.y = nextY;
            body.grounded = false;
          }
        } else if (nextY <= supportY && prevY >= supportY - 0.1) {
          body.pos.y = supportY;
          body.vel.y = 0;
          body.grounded = true;
          supportCollider = supportHitOut.obj;
        } else {
          body.pos.y = nextY;
          body.grounded = false;
        }
      } else {
        body.pos.y = nextY;
        body.grounded = false;
      }
    }
  }

  const minY = worldBounds.sampleBaseFloorY
    ? worldBounds.sampleBaseFloorY(body.pos.x, body.pos.z)
    : (worldBounds.minY ?? 0);
  if (body.pos.y < minY) {
    body.pos.y = minY;
    if (body.vel.y < 0) body.vel.y = 0;
    body.grounded = true;
    body.climbing = false;
    supportCollider = null;
  }
  if (typeof worldBounds.maxY === 'number') {
    const maxY = Math.max(minY, worldBounds.maxY);
    if (body.pos.y > maxY) {
      body.pos.y = maxY;
      if (body.vel.y > 0) body.vel.y = 0;
    }
  }

  const postLiquid = detectPlayLiquidContact(
    body.pos,
    cfg.radius,
    cfg.height,
    cfg.eyeHeight,
    surfaceZones
  );

  return {
    horizontalSpeed: Math.hypot(body.vel.x, body.vel.z),
    jumped,
    climbing: !!body.climbing,
    liquidState: postLiquid.state,
    submerged: postLiquid.submerged,
    supportCollider,
  };
}

export function findSafePlaySpawn(
  preferredX: number,
  preferredZ: number,
  colliders: THREE.Object3D[],
  cfg: PlayPlayerConfig = DEFAULT_PLAY_CONFIG,
  dynBodies?: PlayDynamicBody[],
  surfaceZones: PlaySurfaceZone[] = [],
  preferredY?: number,
  worldBounds?: PlayWorldBounds
): THREE.Vector3 {
  const clampCoordX = (v: number) =>
    worldBounds ? THREE.MathUtils.clamp(v, worldBounds.minX, worldBounds.maxX) : v;
  const clampCoordZ = (v: number) =>
    worldBounds ? THREE.MathUtils.clamp(v, worldBounds.minZ, worldBounds.maxZ) : v;
  const clampCoordY = (v: number) => {
    const minY = worldBounds?.minY ?? 0;
    const clampedMin = Math.max(minY, v);
    return typeof worldBounds?.maxY === 'number'
      ? Math.min(Math.max(minY, worldBounds.maxY), clampedMin)
      : clampedMin;
  };

  const baseX = clampCoordX(preferredX);
  const baseZ = clampCoordZ(preferredZ);
  const hasExplicitY = typeof preferredY === 'number' && Number.isFinite(preferredY);
  const clampedPrefY = hasExplicitY ? clampCoordY(preferredY!) : undefined;
  const candidates: [number, number][] = [[baseX, baseZ]];
  const rings = [0.6, 1.2, 2.0, 3.0, 4.5];
  for (const r of rings) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const rx = clampCoordX(baseX + Math.cos(a) * r);
      const rz = clampCoordZ(baseZ + Math.sin(a) * r);
      candidates.push([rx, rz]);
    }
  }

  let waterFallback: THREE.Vector3 | null = null;

  for (const [cx, cz] of candidates) {
    const baseFloorAtC = worldBounds?.sampleBaseFloorY
      ? worldBounds.sampleBaseFloorY(cx, cz)
      : 0;
    const rawGroundY = hasExplicitY
      ? sampleGroundSupportY(
          cx,
          cz,
          clampedPrefY! + 0.12,
          0.45,
          colliders,
          cfg,
          dynBodies,
          undefined,
          baseFloorAtC
        ) ?? clampedPrefY!
      : sampleGroundSupportY(cx, cz, baseFloorAtC + 0.2, 1.6, colliders, cfg, dynBodies, undefined, baseFloorAtC) ?? baseFloorAtC;
    const groundY = Math.max(baseFloorAtC, clampCoordY(rawGroundY));
    if (!hasExplicitY && groundY > 1.8) continue;
    const testPos = new THREE.Vector3(cx, groundY, cz);
    const beforeX = testPos.x;
    const beforeZ = testPos.z;
    resolveHorizontalCollisions(testPos, colliders, cfg);
    clampPlayPosToWorldBounds(testPos, worldBounds);
    if (Math.hypot(testPos.x - beforeX, testPos.z - beforeZ) >= 0.08) continue;
    if (dynBodies && dynBodies.length) {
      let overlapsDyn = false;
      for (const b of dynBodies) {
        const dynBottom = b.center.y - b.halfExtents.y;
        const dynTop = b.center.y + b.halfExtents.y;
        if (groundY < dynTop - 0.05 && groundY + cfg.height > dynBottom) {
          if (Math.hypot(cx - b.center.x, cz - b.center.z) < b.horizRadius + cfg.radius + 0.15) {
            overlapsDyn = true;
            break;
          }
        }
      }
      if (overlapsDyn) continue;
    }
    if (surfaceZones.length) {
      const liq = detectPlayLiquidContact(
        testPos,
        cfg.radius,
        cfg.height,
        cfg.eyeHeight,
        surfaceZones
      );
      if (liq.state === 'lava') continue;
      if (liq.state === 'water') {
        if (!waterFallback) waterFallback = new THREE.Vector3(cx, groundY, cz);
        continue;
      }
    }
    return new THREE.Vector3(cx, groundY, cz);
  }

  if (waterFallback) return waterFallback;
  const fallbackBaseY = worldBounds?.sampleBaseFloorY
    ? worldBounds.sampleBaseFloorY(baseX, baseZ)
    : 0;
  const fallbackY = Math.max(
    fallbackBaseY,
    clampCoordY(
      hasExplicitY
        ? clampedPrefY!
        : sampleGroundSupportY(baseX, baseZ, fallbackBaseY + 0.2, 2.5, colliders, cfg, dynBodies, undefined, fallbackBaseY) ?? fallbackBaseY
    )
  );
  return new THREE.Vector3(baseX, fallbackY, baseZ);
}

export function createPlayDynamicBodies(
  objs: SceneObject[],
  hiddenIds?: ReadonlySet<string>
): PlayDynamicBody[] {
  const bodies: PlayDynamicBody[] = [];
  for (const o of objs) {
    if (
      !o.dyn ||
      o.isTriggerZone ||
      o.g?.isTriggerZone ||
      o.collectible ||
      o.g?.collectible ||
      o.tipo === 'Punto' ||
      o.tipo === 'Segmento' ||
      hiddenIds?.has(o.id)
    ) {
      continue;
    }
    o.h.updateMatrixWorld(true);
    _tmpBox.setFromObject(o.h);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    if (_tmpBox.isEmpty()) {
      center.set(o.p.x, o.p.z + Math.max(0.1, o.d.z) * 0.5, -o.p.y);
      size.set(Math.max(0.1, o.d.x), Math.max(0.1, o.d.z), Math.max(0.1, o.d.y));
    } else {
      _tmpBox.getCenter(center);
      _tmpBox.getSize(size);
    }

    const scale = o.h.scale.clone();
    const localCenter =
      Math.abs(scale.x) > 1e-4 && Math.abs(scale.y) > 1e-4 && Math.abs(scale.z) > 1e-4
        ? o.h.worldToLocal(center.clone())
        : new THREE.Vector3(0, 0.5, 0);

    const halfExtents = new THREE.Vector3(
      Math.max(0.04, size.x * 0.5),
      Math.max(0.04, size.y * 0.5),
      Math.max(0.04, size.z * 0.5)
    );
    const isSphere = o.tipo === 'Esfera';
    const useObbXZ =
      o.tipo === 'Cubo' ||
      o.tipo === 'Rectángulo' ||
      o.tipo === 'Prisma triangular' ||
      o.tipo === 'Pirámide';
    const horizRadius = isSphere
      ? Math.max(0.05, (halfExtents.x + halfExtents.z) * 0.5)
      : useObbXZ
      ? Math.max(0.05, Math.min(halfExtents.x, halfExtents.z) * 0.85)
      : Math.max(0.05, Math.max(halfExtents.x, halfExtents.z) * 0.85);
    const rollRadius = Math.max(
      0.05,
      (halfExtents.x + halfExtents.y + halfExtents.z) / 3
    );

    const mass =
      typeof o.mass === 'number' && Number.isFinite(o.mass)
        ? THREE.MathUtils.clamp(o.mass, 0.2, 50)
        : 1.0;
    const defaultBounce = isSphere ? 0.45 : 0.15;
    const bounce =
      typeof o.bounce === 'number' && Number.isFinite(o.bounce)
        ? THREE.MathUtils.clamp(o.bounce, 0, 0.9)
        : defaultBounce;

    bodies.push({
      obj: o,
      center,
      vel: new THREE.Vector3(0, 0, 0),
      quat: o.h.quaternion.clone(),
      localCenter,
      scale,
      halfExtents,
      horizRadius,
      rollRadius,
      isSphere,
      useObbXZ,
      mass,
      bounce,
      grounded: false,
    });
  }
  return bodies;
}

function sampleBodyGroundSupport(
  b: PlayDynamicBody,
  colliders: THREE.Object3D[]
): { y: number; nx: number; ny: number; nz: number } {
  const halfY = b.halfExtents.y;
  const footY = b.center.y - halfY;
  let bestY = 0;
  let bestNx = 0;
  let bestNy = 1;
  let bestNz = 0;

  if (!colliders.length) return { y: bestY, nx: bestNx, ny: bestNy, nz: bestNz };

  const probeTopY = b.center.y + 0.08;
  _raycaster.near = 0;
  _raycaster.far = halfY + 4.0;
  const probeR = Math.min(0.4, b.horizRadius * 0.65);

  for (const [ox, oz] of PROBE_OFFSETS) {
    _origin.set(b.center.x + ox * probeR, probeTopY, b.center.z + oz * probeR);
    _raycaster.set(_origin, _downVec);
    const hits = _raycaster.intersectObjects(colliders, true);
    for (const hit of hits) {
      const n = getWorldHitNormal(hit, _downVec);
      if (n.y < 0.42) continue;
      const hy = hit.point.y;
      if (hy <= footY + Math.max(0.08, halfY * 0.65) && hy > bestY) {
        bestY = hy;
        bestNx = n.x;
        bestNy = n.y;
        bestNz = n.z;
      }
      break;
    }
  }

  return { y: bestY, nx: bestNx, ny: bestNy, nz: bestNz };
}

function resolveBodyStaticHorizontal(
  b: PlayDynamicBody,
  colliders: THREE.Object3D[]
): void {
  if (!colliders.length) return;
  const probeR = b.isSphere
    ? b.horizRadius
    : b.useObbXZ
    ? Math.max(0.06, Math.min(b.halfExtents.x, b.halfExtents.z) * 0.9)
    : b.horizRadius;
  const heights =
    b.halfExtents.y > 0.35
      ? [b.center.y - b.halfExtents.y * 0.35, b.center.y + b.halfExtents.y * 0.25]
      : [b.center.y];

  _raycaster.near = 0;
  _raycaster.far = probeR + 0.04;

  for (let pass = 0; pass < 2; pass++) {
    for (const hy of heights) {
      for (const ang of HORIZ_ANGLES) {
        _dir.set(Math.cos(ang), 0, Math.sin(ang));
        _origin.set(b.center.x, hy, b.center.z);
        _raycaster.set(_origin, _dir);
        const hits = _raycaster.intersectObjects(colliders, true);
        if (!hits.length) continue;
        const hit = hits[0];
        if (hit.distance >= probeR) continue;
        const n = getWorldHitNormal(hit, _dir);
        if (n.y >= 0.65) continue;
        const hLen = Math.hypot(n.x, n.z);
        if (hLen < 1e-4) continue;
        const nx = n.x / hLen;
        const nz = n.z / hLen;
        const push = probeR - hit.distance + 0.002;
        b.center.x += nx * push;
        b.center.z += nz * push;
        const vn = b.vel.x * nx + b.vel.z * nz;
        if (vn < 0) {
          b.vel.x -= (1 + b.bounce) * vn * nx;
          b.vel.z -= (1 + b.bounce) * vn * nz;
        }
      }
    }
  }
}

function computePlayerBodyHorizontalContact(
  playerPos: THREE.Vector3,
  playerRadius: number,
  b: PlayDynamicBody
): { nx: number; nz: number; pen: number } | null {
  if (b.useObbXZ) {
    // Project player onto body's local XZ box axes (from its Y/world orientation)
    _tmpXAxis.set(1, 0, 0).applyQuaternion(b.quat);
    _tmpXAxis.y = 0;
    if (_tmpXAxis.lengthSq() < 1e-5) _tmpXAxis.set(1, 0, 0);
    else _tmpXAxis.normalize();
    _tmpZAxis.set(-_tmpXAxis.z, 0, _tmpXAxis.x);

    const halfX = Math.max(0.04, Math.abs(b.obj.d.x) * 0.5);
    const halfZ = Math.max(0.04, Math.abs(b.obj.d.y) * 0.5);
    const relX = playerPos.x - b.center.x;
    const relZ = playerPos.z - b.center.z;

    const projX = relX * _tmpXAxis.x + relZ * _tmpXAxis.z;
    const projZ = relX * _tmpZAxis.x + relZ * _tmpZAxis.z;

    const clampedX = THREE.MathUtils.clamp(projX, -halfX, halfX);
    const clampedZ = THREE.MathUtils.clamp(projZ, -halfZ, halfZ);

    const diffX = projX - clampedX;
    const diffZ = projZ - clampedZ;
    const distSq = diffX * diffX + diffZ * diffZ;

    if (distSq >= playerRadius * playerRadius) return null;

    if (distSq > 1e-6) {
      const dist = Math.sqrt(distSq);
      const localNx = diffX / dist;
      const localNz = diffZ / dist;
      // Normal pointing from body toward player
      const nx = localNx * _tmpXAxis.x + localNz * _tmpZAxis.x;
      const nz = localNx * _tmpXAxis.z + localNz * _tmpZAxis.z;
      return { nx, nz, pen: playerRadius - dist };
    }

    // Player center is inside the box: push out through nearest face
    const overlapX = halfX - Math.abs(projX);
    const overlapZ = halfZ - Math.abs(projZ);
    if (overlapX < overlapZ) {
      const sign = projX >= 0 ? 1 : -1;
      return {
        nx: sign * _tmpXAxis.x,
        nz: sign * _tmpXAxis.z,
        pen: overlapX + playerRadius,
      };
    } else {
      const sign = projZ >= 0 ? 1 : -1;
      return {
        nx: sign * _tmpZAxis.x,
        nz: sign * _tmpZAxis.z,
        pen: overlapZ + playerRadius,
      };
    }
  }

  // Sphere / Cylinder / General radial contact
  const dx = playerPos.x - b.center.x;
  const dz = playerPos.z - b.center.z;
  const dist = Math.hypot(dx, dz);
  const minDist = b.horizRadius + playerRadius;
  if (dist >= minDist) return null;

  if (dist > 1e-5) {
    return { nx: dx / dist, nz: dz / dist, pen: minDist - dist };
  }
  return { nx: 0, nz: 1, pen: minDist };
}

export function stepPlayDynamicBodies(
  bodies: PlayDynamicBody[],
  playerBody: PlayPhysicsBody,
  dt: number,
  gravityEnabled: boolean,
  staticColliders: THREE.Object3D[],
  worldBounds: PlayWorldBounds,
  cfg: PlayPlayerConfig = DEFAULT_PLAY_CONFIG,
  surfaceZones: PlaySurfaceZone[] = []
): void {
  if (!bodies.length) return;
  const safeDt = Math.min(0.05, Math.max(0.0001, dt));
  const subSteps = safeDt > 0.022 ? 2 : 1;
  const stepDt = safeDt / subSteps;

  for (let sub = 0; sub < subSteps; sub++) {
    // 1. Integrate each dynamic object against gravity, friction, buoyancy, walls, and slopes
    for (const b of bodies) {
      const prevX = b.center.x;
      const prevZ = b.center.z;

      let liquidKind: 'water' | 'lava' | null = null;
      let liquidZone: PlaySurfaceZone | null = null;
      if (surfaceZones.length) {
        const bBot = b.center.y - b.halfExtents.y;
        const bTop = b.center.y + b.halfExtents.y;
        for (const z of surfaceZones) {
          if (
            b.center.x < z.minX - b.horizRadius * 0.4 ||
            b.center.x > z.maxX + b.horizRadius * 0.4 ||
            b.center.z < z.minZ - b.horizRadius * 0.4 ||
            b.center.z > z.maxZ + b.horizRadius * 0.4
          ) {
            continue;
          }
          const overlapsY = z.isFlat
            ? bBot <= z.maxY + 0.12 && bTop >= z.minY - 0.1
            : bBot <= z.maxY - 0.02 && bTop >= z.minY;
          if (overlapsY) {
            liquidKind = z.kind;
            liquidZone = z;
            if (z.kind === 'lava') break;
          }
        }
      }

      if (gravityEnabled) {
        b.vel.y = Math.max(-28, b.vel.y - cfg.gravity * stepDt);
        if (liquidZone && !liquidZone.isFlat) {
          const bBot = b.center.y - b.halfExtents.y;
          const submersion = THREE.MathUtils.clamp(
            (liquidZone.maxY - bBot) / Math.max(0.08, b.halfExtents.y * 2),
            0,
            1
          );
          const buoyancyMult = liquidKind === 'water' ? 1.42 : 0.85;
          b.vel.y += cfg.gravity * buoyancyMult * submersion * stepDt;
          b.vel.y *= Math.exp(-(liquidKind === 'water' ? 3.5 : 6.0) * stepDt);
        }
      } else {
        b.vel.y *= Math.exp(-3 * stepDt);
      }

      const dampRate =
        liquidKind === 'lava'
          ? 7.2
          : liquidKind === 'water'
          ? 3.0
          : b.grounded
          ? b.isSphere
            ? 1.15
            : 6.2
          : 0.25;
      const hDamp = Math.exp(-dampRate * stepDt);
      b.vel.x *= hDamp;
      b.vel.z *= hDamp;
      if (Math.hypot(b.vel.x, b.vel.z) < 0.015) {
        b.vel.x = 0;
        b.vel.z = 0;
      }

      b.center.x += b.vel.x * stepDt;
      b.center.z += b.vel.z * stepDt;

      const pad = b.horizRadius;
      if (b.center.x < worldBounds.minX + pad) {
        b.center.x = worldBounds.minX + pad;
        b.vel.x = Math.abs(b.vel.x) * b.bounce;
      } else if (b.center.x > worldBounds.maxX - pad) {
        b.center.x = worldBounds.maxX - pad;
        b.vel.x = -Math.abs(b.vel.x) * b.bounce;
      }
      if (b.center.z < worldBounds.minZ + pad) {
        b.center.z = worldBounds.minZ + pad;
        b.vel.z = Math.abs(b.vel.z) * b.bounce;
      } else if (b.center.z > worldBounds.maxZ - pad) {
        b.center.z = worldBounds.maxZ - pad;
        b.vel.z = -Math.abs(b.vel.z) * b.bounce;
      }

      resolveBodyStaticHorizontal(b, staticColliders);

      // Vertical integration & ground support
      const nextCenterY = b.center.y + b.vel.y * stepDt;
      const support = sampleBodyGroundSupport(b, staticColliders);
      const minCenterY = support.y + b.halfExtents.y;

      if (nextCenterY <= minCenterY + 0.01 && b.vel.y <= 0) {
        b.center.y = minCenterY;
        if (b.vel.y < -1.1 && b.bounce > 0.05) {
          b.vel.y = -b.vel.y * b.bounce;
          b.grounded = false;
        } else {
          b.vel.y = 0;
          b.grounded = true;
          // Roll down slopes for spheres
          if (gravityEnabled && b.isSphere && support.ny < 0.992) {
            b.vel.x += support.nx * cfg.gravity * stepDt * 0.85;
            b.vel.z += support.nz * cfg.gravity * stepDt * 0.85;
          }
        }
      } else {
        b.center.y = nextCenterY;
        b.grounded = false;
      }

      // Rolling rotation for spheres based on horizontal displacement
      if (b.isSphere) {
        const dx = b.center.x - prevX;
        const dz = b.center.z - prevZ;
        const moveDist = Math.hypot(dx, dz);
        if (moveDist > 1e-5) {
          _tmpAxis.set(dz, 0, -dx).normalize();
          _tmpQuat.setFromAxisAngle(_tmpAxis, moveDist / b.rollRadius);
          b.quat.premultiply(_tmpQuat).normalize();
        }
      }
    }

    // 2. Pairwise dynamic-vs-dynamic collisions (billiard / stacking push)
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        const dy = b.center.y - a.center.y;
        const sumHalfY = a.halfExtents.y + b.halfExtents.y;
        if (Math.abs(dy) >= sumHalfY) continue;

        const dx = b.center.x - a.center.x;
        const dz = b.center.z - a.center.z;
        const dist = Math.hypot(dx, dz);
        const minDist = a.horizRadius + b.horizRadius;
        if (dist >= minDist) continue;

        const invA = 1 / a.mass;
        const invB = 1 / b.mass;
        const invSum = invA + invB;

        const nx = dist > 1e-5 ? dx / dist : 1;
        const nz = dist > 1e-5 ? dz / dist : 0;
        const pen = minDist - dist;

        a.center.x = THREE.MathUtils.clamp(
          a.center.x - nx * pen * (invA / invSum),
          worldBounds.minX,
          worldBounds.maxX
        );
        a.center.z = THREE.MathUtils.clamp(
          a.center.z - nz * pen * (invA / invSum),
          worldBounds.minZ,
          worldBounds.maxZ
        );
        b.center.x = THREE.MathUtils.clamp(
          b.center.x + nx * pen * (invB / invSum),
          worldBounds.minX,
          worldBounds.maxX
        );
        b.center.z = THREE.MathUtils.clamp(
          b.center.z + nz * pen * (invB / invSum),
          worldBounds.minZ,
          worldBounds.maxZ
        );

        const rvx = b.vel.x - a.vel.x;
        const rvz = b.vel.z - a.vel.z;
        const vn = rvx * nx + rvz * nz;
        if (vn < 0) {
          const e = Math.max(a.bounce, b.bounce);
          const jImp = (-(1 + e) * vn) / invSum;
          a.vel.x -= jImp * invA * nx;
          a.vel.z -= jImp * invA * nz;
          b.vel.x += jImp * invB * nx;
          b.vel.z += jImp * invB * nz;
        }
      }
    }

    // 3. Player <-> dynamic body pushing & standing-on-top resolution
    const playerMass = 2.2;
    for (const b of bodies) {
      const dynBottom = b.center.y - b.halfExtents.y;
      const dynTop = b.center.y + b.halfExtents.y;

      // Standing on top of dynamic object
      const topDist = Math.hypot(
        playerBody.pos.x - b.center.x,
        playerBody.pos.z - b.center.z
      );
      const standRad = b.horizRadius + cfg.radius * 0.55;
      if (
        topDist <= standRad &&
        playerBody.pos.y >= dynTop - 0.26 &&
        playerBody.pos.y <= dynTop + 0.08 &&
        playerBody.vel.y <= 0.6
      ) {
        playerBody.pos.y = dynTop;
        clampPlayPosToWorldBounds(playerBody.pos, worldBounds);
        if (playerBody.vel.y < b.vel.y) playerBody.vel.y = Math.max(0, b.vel.y);
        playerBody.grounded = true;
        b.vel.x += playerBody.vel.x * 0.22 * stepDt;
        b.vel.z += playerBody.vel.z * 0.22 * stepDt;
        continue;
      }

      // Horizontal body overlap
      if (
        playerBody.pos.y >= dynTop - 0.06 ||
        playerBody.pos.y + cfg.height <= dynBottom + 0.04
      ) {
        continue;
      }

      const contact = computePlayerBodyHorizontalContact(
        playerBody.pos,
        cfg.radius,
        b
      );
      if (!contact) continue;

      // Normal from player toward dynamic object is (-nx, -nz)
      const pushX = -contact.nx;
      const pushZ = -contact.nz;
      const dynShare = playerMass / (playerMass + b.mass);

      const beforeBx = b.center.x;
      const beforeBz = b.center.z;
      b.center.x = THREE.MathUtils.clamp(
        b.center.x + pushX * contact.pen * dynShare,
        worldBounds.minX,
        worldBounds.maxX
      );
      b.center.z = THREE.MathUtils.clamp(
        b.center.z + pushZ * contact.pen * dynShare,
        worldBounds.minZ,
        worldBounds.maxZ
      );
      resolveBodyStaticHorizontal(b, staticColliders);
      b.center.x = THREE.MathUtils.clamp(b.center.x, worldBounds.minX, worldBounds.maxX);
      b.center.z = THREE.MathUtils.clamp(b.center.z, worldBounds.minZ, worldBounds.maxZ);

      // Actual distance body managed to move; push player out by remainder
      const actualMoved =
        (b.center.x - beforeBx) * pushX + (b.center.z - beforeBz) * pushZ;
      const playerBack = Math.max(0, contact.pen - Math.max(0, actualMoved));
      if (playerBack > 0) {
        playerBody.pos.x -= pushX * playerBack;
        playerBody.pos.z -= pushZ * playerBack;
        resolveHorizontalCollisions(playerBody.pos, staticColliders, cfg);
        clampPlayPosToWorldBounds(playerBody.pos, worldBounds);
      }

      // Transfer walking/running momentum to the object
      const relVn =
        (playerBody.vel.x - b.vel.x) * pushX +
        (playerBody.vel.z - b.vel.z) * pushZ;
      if (relVn > -0.25) {
        const pushSpeed = Math.max(relVn, 1.35);
        const impulse = (1 + b.bounce * 0.45) * pushSpeed * dynShare;
        b.vel.x += pushX * impulse;
        b.vel.z += pushZ * impulse;
        if (b.isSphere && impulse > 0.7) {
          b.vel.y = Math.max(b.vel.y, Math.min(0.95, impulse * 0.08 * (0.4 + b.bounce)));
        }
      }
    }
  }

  // 4. Write transforms back to Three.js scene objects
  for (const b of bodies) {
    b.obj.h.quaternion.copy(b.quat);
    _tmpVec.copy(b.localCenter).multiply(b.scale).applyQuaternion(b.quat);
    b.obj.h.position.copy(b.center).sub(_tmpVec);
    b.obj.h.updateMatrixWorld(true);
  }
}

export function pushNearestDynamicBody(
  playerPos: THREE.Vector3,
  yaw: number,
  bodies: PlayDynamicBody[],
  cfg: PlayPlayerConfig = DEFAULT_PLAY_CONFIG
): { pushed: boolean; name?: string; hasDynamicObjects: boolean } {
  if (!bodies.length) {
    return { pushed: false, hasDynamicObjects: false };
  }

  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const chestY = playerPos.y + cfg.height * 0.55;

  let bestBody: PlayDynamicBody | null = null;
  let bestScore = Infinity;

  for (const b of bodies) {
    const dx = b.center.x - playerPos.x;
    const dy = b.center.y - chestY;
    const dz = b.center.z - playerPos.z;
    const horizDist = Math.hypot(dx, dz);
    const maxReach = 2.15 + b.horizRadius;
    if (horizDist > maxReach || Math.abs(dy) > 1.65 + b.halfExtents.y) continue;

    const dirX = horizDist > 1e-4 ? dx / horizDist : fwdX;
    const dirZ = horizDist > 1e-4 ? dz / horizDist : fwdZ;
    const dot = dirX * fwdX + dirZ * fwdZ;
    if (dot < 0.25 && horizDist > b.horizRadius + cfg.radius + 0.35) continue;

    const score = horizDist - dot * 0.9;
    if (score < bestScore) {
      bestScore = score;
      bestBody = b;
    }
  }

  if (!bestBody) {
    return { pushed: false, hasDynamicObjects: true };
  }

  const dx = bestBody.center.x - playerPos.x;
  const dz = bestBody.center.z - playerPos.z;
  const dist = Math.hypot(dx, dz);
  const dirX = dist > 0.08 ? dx / dist : fwdX;
  const dirZ = dist > 0.08 ? dz / dist : fwdZ;
  const invMassScale = 1 / Math.max(0.45, Math.sqrt(bestBody.mass));
  const kickHoriz = 6.2 * invMassScale;
  const kickUp = Math.min(4.5, (1.6 + bestBody.bounce * 2.4) * invMassScale);

  bestBody.vel.x += dirX * kickHoriz;
  bestBody.vel.z += dirZ * kickHoriz;
  bestBody.vel.y = Math.max(bestBody.vel.y, kickUp);
  bestBody.grounded = false;

  return { pushed: true, name: bestBody.obj.nombre, hasDynamicObjects: true };
}

export function resolveThirdPersonCameraPosition(
  pivot: THREE.Vector3,
  yaw: number,
  pitch: number,
  desiredDist: number,
  colliders: THREE.Object3D[]
): THREE.Vector3 {
  const cp = Math.cos(pitch);
  const dirX = Math.sin(yaw) * cp;
  const dirY = -Math.sin(pitch);
  const dirZ = Math.cos(yaw) * cp;
  _dir.set(dirX, dirY, dirZ).normalize();

  let actualDist = desiredDist;
  if (colliders.length) {
    _raycaster.near = 0.05;
    _raycaster.far = desiredDist + 0.15;
    _raycaster.set(pivot, _dir);
    const hits = _raycaster.intersectObjects(colliders, true);
    if (hits.length) {
      actualDist = Math.max(0.45, hits[0].distance - 0.18);
    }
  }

  const out = pivot.clone().addScaledVector(_dir, actualDist);
  if (out.y < 0.18) out.y = 0.18;
  return out;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x >= edge1 ? 1 : 0;
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

const BONE_LEG_L = 1;
const BONE_LEG_R = 2;
const BONE_ARM_L = 3;
const BONE_ARM_R = 4;
const BONE_HEAD = 5;

type CustomPartRole = 'legL' | 'legR' | 'armL' | 'armR' | 'head' | 'torso';

function classifyCustomSubMesh(
  name: string,
  box: THREE.Box3,
  size: THREE.Vector3,
  center: THREE.Vector3,
  totalH: number,
  totalW: number
): CustomPartRole {
  const clean = (name || '').toLowerCase();
  const isLeftName = /(left|izq|izquierd|_l\b|\.l\b|-l\b|\bl_|\bl-)/i.test(clean);
  const isRightName = /(right|der|derech|_r\b|\.r\b|-r\b|\br_|\br-)/i.test(clean);
  const side: 'L' | 'R' = isLeftName
    ? 'L'
    : isRightName
    ? 'R'
    : center.x < 0
    ? 'L'
    : 'R';

  if (/(torso|body|cuerpo|chest|pecho|trunk|tronco|pelvis|hip|cadera|waist|cintura|cape|capa|pack|mochila)/i.test(clean)) {
    return 'torso';
  }
  if (/(head|cabeza|skull|craneo|helm|helmet|casco|face|cara|hat|sombrero|cap|gorra|visor|hair|pelo)/i.test(clean)) {
    return 'head';
  }
  if (/(leg|pierna|foot|feet|pie|pies|boot|bota|thigh|muslo|shin|espinilla|calf|pantorrilla|shoe|zapato|knee|rodilla)/i.test(clean)) {
    return side === 'L' ? 'legL' : 'legR';
  }
  if (/(arm|brazo|hand|mano|forearm|antebrazo|shoulder|hombro|sleeve|manga|glove|guante|wrist|muneca|muñeca|elbow|codo)/i.test(clean)) {
    return side === 'L' ? 'armL' : 'armR';
  }

  // Spatial heuristic for unnamed parts (e.g. Cubo 1, Box01, Object_03)
  const absCx = Math.abs(center.x);
  if (
    box.min.y >= totalH * 0.65 &&
    absCx <= Math.max(0.18, totalW * 0.28) &&
    size.y <= totalH * 0.42
  ) {
    return 'head';
  }
  if (
    box.max.y <= totalH * 0.58 &&
    center.y <= totalH * 0.46 &&
    absCx >= Math.max(0.025, totalW * 0.06) &&
    size.x <= totalW * 0.55
  ) {
    return center.x < 0 ? 'legL' : 'legR';
  }
  if (
    box.min.y >= totalH * 0.32 &&
    box.max.y <= totalH * 0.9 &&
    absCx >= Math.max(0.13, totalW * 0.22) &&
    size.x <= totalW * 0.48
  ) {
    return center.x < 0 ? 'armL' : 'armR';
  }

  return 'torso';
}

function buildSkinnedBindingForMesh(
  mesh: THREE.Mesh,
  totalH: number,
  totalW: number,
  skipLegs: boolean,
  skipArms: boolean,
  skipHead: boolean
): CustomSkinnedMeshBinding | null {
  const geo = mesh.geometry as THREE.BufferGeometry;
  const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr || posAttr.count < 3 || posAttr.count > 65000) return null;
  if (totalH < 0.45 || totalH / Math.max(totalW, 0.001) < 0.58) return null;

  const normAttr = geo.attributes.normal as THREE.BufferAttribute | undefined;
  const vCount = posAttr.count;
  const posArr = posAttr.array as Float32Array;
  const restPositions = new Float32Array(posArr);
  const restNormals = normAttr ? new Float32Array(normAttr.array as Float32Array) : null;

  // Detect crotch/hip split height automatically by scanning horizontal center gap
  const sliceCount = 12;
  const sliceMinY = totalH * 0.1;
  const sliceMaxY = totalH * 0.58;
  const sliceStep = (sliceMaxY - sliceMinY) / sliceCount;
  const sideCountL = new Int32Array(sliceCount);
  const sideCountR = new Int32Array(sliceCount);
  const centerCount = new Int32Array(sliceCount);
  const centerBand = Math.max(0.018, totalW * 0.036);

  // Also gather arm bounds to detect T-pose vs arms-down
  const wideT = totalW > totalH * 0.55;
  const armThresh = wideT ? totalW * 0.19 : Math.max(0.135, totalW * 0.235);
  let armVertCount = 0;
  let armYSum = 0;
  let armMaxAbsX = 0;

  for (let i = 0; i < vCount; i++) {
    const vx = restPositions[i * 3];
    const vy = restPositions[i * 3 + 1];
    if (vy >= sliceMinY && vy < sliceMaxY) {
      const si = Math.min(sliceCount - 1, Math.floor((vy - sliceMinY) / sliceStep));
      if (Math.abs(vx) < centerBand) centerCount[si]++;
      else if (vx < -centerBand) sideCountL[si]++;
      else sideCountR[si]++;
    }
    const avx = Math.abs(vx);
    if (avx > armThresh && vy >= totalH * 0.38 && vy <= totalH * 0.85) {
      armVertCount++;
      armYSum += vy;
      if (avx > armMaxAbsX) armMaxAbsX = avx;
    }
  }

  let hipY = totalH * 0.45;
  let highestGapSlice = -1;
  for (let si = 1; si < sliceCount - 1; si++) {
    const sideTotal = sideCountL[si] + sideCountR[si];
    if (
      sideCountL[si] > 0 &&
      sideCountR[si] > 0 &&
      centerCount[si] <= Math.max(1, Math.floor(sideTotal * 0.12))
    ) {
      highestGapSlice = si;
    }
  }
  if (highestGapSlice >= 1) {
    hipY = THREE.MathUtils.clamp(
      sliceMinY + (highestGapSlice + 1) * sliceStep,
      totalH * 0.36,
      totalH * 0.52
    );
  }

  const shoulderY = totalH * 0.73;
  const headY = totalH * 0.8;
  const avgArmY = armVertCount > 0 ? armYSum / armVertCount : 0;
  const tPoseArms =
    armVertCount >= 3 && avgArmY >= shoulderY - totalH * 0.12 && armMaxAbsX >= totalH * 0.33;

  const tmpIndices: number[] = [];
  const tmpBones: number[] = [];
  const tmpWeights: number[] = [];

  const legBlendEdge = Math.max(0.035, totalW * 0.065);
  const armBlendEdge = Math.max(0.035, totalW * 0.065);

  for (let i = 0; i < vCount; i++) {
    const vx = restPositions[i * 3];
    const vy = restPositions[i * 3 + 1];
    const avx = Math.abs(vx);

    if (!skipLegs && vy < hipY + totalH * 0.04) {
      const band = smoothstep(hipY + totalH * 0.04, hipY - totalH * 0.09, vy);
      const sideW = smoothstep(0.004, legBlendEdge, avx);
      const w = band * sideW;
      if (w > 0.01) {
        tmpIndices.push(i);
        tmpBones.push(vx < 0 ? BONE_LEG_L : BONE_LEG_R);
        tmpWeights.push(w);
        continue;
      }
    }

    if (
      !skipArms &&
      avx > armThresh &&
      vy >= hipY - totalH * 0.03 &&
      vy <= totalH * 0.85
    ) {
      const lat = smoothstep(armThresh, armThresh + armBlendEdge, avx);
      const vert =
        smoothstep(hipY - totalH * 0.04, hipY + totalH * 0.05, vy) *
        smoothstep(totalH * 0.86, totalH * 0.78, vy);
      const w = lat * vert;
      if (w > 0.01) {
        tmpIndices.push(i);
        tmpBones.push(vx < 0 ? BONE_ARM_L : BONE_ARM_R);
        tmpWeights.push(w);
        continue;
      }
    }

    if (!skipHead && vy > totalH * 0.77 && avx < armThresh * 1.15) {
      const w = smoothstep(totalH * 0.77, totalH * 0.84, vy);
      if (w > 0.01) {
        tmpIndices.push(i);
        tmpBones.push(BONE_HEAD);
        tmpWeights.push(w);
      }
    }
  }

  if (tmpIndices.length === 0) return null;

  return {
    mesh,
    geometry: geo,
    restPositions,
    restNormals,
    indices: Uint32Array.from(tmpIndices),
    bones: Uint8Array.from(tmpBones),
    weights: Float32Array.from(tmpWeights),
    hipY,
    shoulderY,
    headY,
    armPivotX: armThresh,
    tPoseArms,
    atRest: true,
  };
}

function updateSkinnedBindingPose(
  b: CustomSkinnedMeshBinding,
  legLAngle: number,
  legRAngle: number,
  armLAngle: number,
  armRAngle: number,
  headPitch: number,
  forceRest = false
): void {
  const posAttr = b.geometry.attributes.position as THREE.BufferAttribute;
  const posArr = posAttr.array as Float32Array;
  const normAttr = b.geometry.attributes.normal as THREE.BufferAttribute | undefined;
  const normArr = normAttr ? (normAttr.array as Float32Array) : null;

  const isZeroPose =
    forceRest ||
    (Math.abs(legLAngle) < 0.002 &&
      Math.abs(legRAngle) < 0.002 &&
      Math.abs(armLAngle) < 0.002 &&
      Math.abs(armRAngle) < 0.002 &&
      Math.abs(headPitch) < 0.002 &&
      !b.tPoseArms);

  if (isZeroPose) {
    if (b.atRest) return;
    posArr.set(b.restPositions);
    posAttr.needsUpdate = true;
    if (normArr && b.restNormals) {
      normArr.set(b.restNormals);
      normAttr!.needsUpdate = true;
    }
    b.atRest = true;
    return;
  }

  const restP = b.restPositions;
  const restN = b.restNormals;
  const { indices, bones, weights, hipY, shoulderY, headY, armPivotX, tPoseArms } = b;
  const n = indices.length;

  for (let k = 0; k < n; k++) {
    const idx = indices[k];
    const p3 = idx * 3;
    const vx = restP[p3];
    const vy = restP[p3 + 1];
    const vz = restP[p3 + 2];
    const bone = bones[k];
    const w = weights[k];

    if (bone === BONE_ARM_L || bone === BONE_ARM_R) {
      const ang = (bone === BONE_ARM_L ? armLAngle : armRAngle) * w;
      if (tPoseArms) {
        // First droop horizontal arm toward natural A-pose around shoulder Z, then swing forward/back around shoulder Y
        const sign = bone === BONE_ARM_L ? -1 : 1;
        const px = sign * armPivotX;
        const dx0 = vx - px;
        const dy0 = vy - shoulderY;
        const droop = -sign * 0.52 * w;
        const cd = Math.cos(droop);
        const sd = Math.sin(droop);
        const rx1 = dx0 * cd - dy0 * sd;
        const ry1 = dx0 * sd + dy0 * cd;

        const yaw = sign * ang;
        const cy = Math.cos(yaw);
        const sy = Math.sin(yaw);
        posArr[p3] = px + rx1 * cy + vz * sy;
        posArr[p3 + 1] = shoulderY + ry1;
        posArr[p3 + 2] = -rx1 * sy + vz * cy;

        if (normArr && restN) {
          const nx = restN[p3];
          const ny = restN[p3 + 1];
          const nz = restN[p3 + 2];
          const nrx1 = nx * cd - ny * sd;
          const nry1 = nx * sd + ny * cd;
          normArr[p3] = nrx1 * cy + nz * sy;
          normArr[p3 + 1] = nry1;
          normArr[p3 + 2] = -nrx1 * sy + nz * cy;
        }
        continue;
      }

      const dy = vy - shoulderY;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      posArr[p3] = vx;
      posArr[p3 + 1] = shoulderY + dy * c - vz * s;
      posArr[p3 + 2] = dy * s + vz * c;
      if (normArr && restN) {
        const ny = restN[p3 + 1];
        const nz = restN[p3 + 2];
        normArr[p3] = restN[p3];
        normArr[p3 + 1] = ny * c - nz * s;
        normArr[p3 + 2] = ny * s + nz * c;
      }
      continue;
    }

    const pivotY = bone === BONE_HEAD ? headY : hipY;
    const rawAngle =
      bone === BONE_LEG_L
        ? legLAngle
        : bone === BONE_LEG_R
        ? legRAngle
        : headPitch;
    const ang = rawAngle * w;
    const dy = vy - pivotY;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    posArr[p3] = vx;
    posArr[p3 + 1] = pivotY + dy * c - vz * s;
    posArr[p3 + 2] = dy * s + vz * c;
    if (normArr && restN) {
      const ny = restN[p3 + 1];
      const nz = restN[p3 + 2];
      normArr[p3] = restN[p3];
      normArr[p3 + 1] = ny * c - nz * s;
      normArr[p3 + 2] = ny * s + nz * c;
    }
  }

  posAttr.needsUpdate = true;
  if (normArr) normAttr!.needsUpdate = true;
  b.atRest = false;
}

function buildCustomRigFromParsedObj(
  parsedObj: THREE.Group,
  yawDeg: number,
  animMode: 'walk' | 'bob',
  legL: THREE.Group,
  legR: THREE.Group,
  armL: THREE.Group,
  armR: THREE.Group,
  head: THREE.Group
): {
  customHolder: THREE.Group;
  skinnedMeshes: CustomSkinnedMeshBinding[];
} {
  parsedObj.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(parsedObj);
  const rawSize = rawBox.getSize(new THREE.Vector3());
  const rawCenter = rawBox.getCenter(new THREE.Vector3());
  const scaleByHeight = DEFAULT_PLAY_CONFIG.height / Math.max(rawSize.y, 0.001);
  const maxHoriz = Math.max(rawSize.x, rawSize.z, 0.001);
  const scale = Math.min(scaleByHeight, 1.45 / maxHoriz);

  // Map raw OBJ space directly into canonical avatar space (-Z forward, Y=0 at feet, X centered)
  const translateM = new THREE.Matrix4().makeTranslation(
    -rawCenter.x,
    -rawBox.min.y,
    -rawCenter.z
  );
  const scaleM = new THREE.Matrix4().makeScale(scale, scale, scale);
  const rotM = new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(yawDeg || 0));
  const avatarMat = new THREE.Matrix4()
    .multiply(rotM)
    .multiply(scaleM)
    .multiply(translateM);

  const normalizedParts: {
    mesh: THREE.Mesh;
    box: THREE.Box3;
    size: THREE.Vector3;
    center: THREE.Vector3;
  }[] = [];
  const totalAvatarBox = new THREE.Box3();

  parsedObj.traverse((ch) => {
    const me = ch as THREE.Mesh;
    if (!me.isMesh || !me.geometry?.attributes.position?.count) return;
    const bakedGeo = me.geometry.clone();
    const mMat = new THREE.Matrix4().multiplyMatrices(avatarMat, me.matrixWorld);
    bakedGeo.applyMatrix4(mMat);
    bakedGeo.computeBoundingBox();
    const b = bakedGeo.boundingBox ? bakedGeo.boundingBox.clone() : new THREE.Box3();
    if (b.isEmpty()) {
      bakedGeo.dispose();
      return;
    }
    const bakedMesh = new THREE.Mesh(bakedGeo, me.material);
    bakedMesh.name = me.name;
    bakedMesh.castShadow = true;
    bakedMesh.receiveShadow = false;
    totalAvatarBox.union(b);
    normalizedParts.push({
      mesh: bakedMesh,
      box: b,
      size: b.getSize(new THREE.Vector3()),
      center: b.getCenter(new THREE.Vector3()),
    });
  });

  const customHolder = new THREE.Group();
  const totalSize = totalAvatarBox.getSize(new THREE.Vector3());
  const totalH = Math.max(totalSize.y, 0.1);
  const totalW = Math.max(totalSize.x, 0.1);
  const skinnedMeshes: CustomSkinnedMeshBinding[] = [];

  if (animMode === 'bob') {
    normalizedParts.forEach((p) => customHolder.add(p.mesh));
    return { customHolder, skinnedMeshes };
  }

  // Multi-part limb separation (if >= 2 meshes)
  const buckets: Record<CustomPartRole, typeof normalizedParts> = {
    legL: [],
    legR: [],
    armL: [],
    armR: [],
    head: [],
    torso: [],
  };

  if (normalizedParts.length >= 2) {
    normalizedParts.forEach((p) => {
      const role = classifyCustomSubMesh(
        p.mesh.name,
        p.box,
        p.size,
        p.center,
        totalH,
        totalW
      );
      buckets[role].push(p);
    });
  } else {
    normalizedParts.forEach((p) => buckets.torso.push(p));
  }

  const attachLimbBucket = (
    parts: typeof normalizedParts,
    targetGroup: THREE.Group,
    pivotFn: (box: THREE.Box3, size: THREE.Vector3, center: THREE.Vector3) => THREE.Vector3
  ) => {
    if (!parts.length) return;
    const aggBox = new THREE.Box3();
    parts.forEach((p) => aggBox.union(p.box));
    const aggSize = aggBox.getSize(new THREE.Vector3());
    const aggCenter = aggBox.getCenter(new THREE.Vector3());
    const pivot = pivotFn(aggBox, aggSize, aggCenter);
    targetGroup.position.copy(pivot);
    parts.forEach((p) => {
      p.mesh.geometry.translate(-pivot.x, -pivot.y, -pivot.z);
      targetGroup.add(p.mesh);
    });
    customHolder.add(targetGroup);
  };

  attachLimbBucket(buckets.legL, legL, (b, s, c) => new THREE.Vector3(c.x, b.max.y - s.y * 0.08, c.z));
  attachLimbBucket(buckets.legR, legR, (b, s, c) => new THREE.Vector3(c.x, b.max.y - s.y * 0.08, c.z));
  attachLimbBucket(buckets.armL, armL, (b, s, c) => new THREE.Vector3(c.x, b.max.y - s.y * 0.12, c.z));
  attachLimbBucket(buckets.armR, armR, (b, s, c) => new THREE.Vector3(c.x, b.max.y - s.y * 0.12, c.z));
  attachLimbBucket(buckets.head, head, (b, _s, c) => new THREE.Vector3(c.x, b.min.y, c.z));

  const hasSeparatedLegs = buckets.legL.length > 0 || buckets.legR.length > 0;
  const hasSeparatedArms = buckets.armL.length > 0 || buckets.armR.length > 0;
  const hasSeparatedHead = buckets.head.length > 0;

  buckets.torso.forEach((p) => {
    customHolder.add(p.mesh);
    const binding = buildSkinnedBindingForMesh(
      p.mesh,
      totalH,
      totalW,
      hasSeparatedLegs,
      hasSeparatedArms,
      hasSeparatedHead
    );
    if (binding) {
      skinnedMeshes.push(binding);
    }
  });

  // Dispose unused original geometries? Caller keeps parsedObj temporary.
  return { customHolder, skinnedMeshes };
}

function safeHexColor(val: string | undefined, fallback: number): THREE.Color {
  try {
    if (val && typeof val === 'string') {
      return new THREE.Color(val);
    }
  } catch {
    // ignore invalid css color
  }
  return new THREE.Color(fallback);
}

/**
 * Procedural composite 3D character rig pivoted at bottom-center (0, 0, 0),
 * facing -Z (forward), ~1.55m total height. Supports 5 built-in presets or
 * auto-rigs / vertex-skins a custom .obj THREE.Group so it animates while walking.
 */
export function createPlayAvatarRig(
  config: PlayAvatarConfig = DEFAULT_PLAY_AVATAR_CONFIG,
  customGroup?: THREE.Group | null
): PlayAvatarRig {
  const root = new THREE.Group();
  root.name = 'PlayPlayerAvatar';

  const legL = new THREE.Group();
  const legR = new THREE.Group();
  const armL = new THREE.Group();
  const armR = new THREE.Group();
  const head = new THREE.Group();

  if (config.preset === 'custom' && customGroup) {
    const animMode = config.customAnim === 'bob' ? 'bob' : 'walk';
    const { customHolder, skinnedMeshes } = buildCustomRigFromParsedObj(
      customGroup,
      config.customYawDeg ?? 0,
      animMode,
      legL,
      legR,
      armL,
      armR,
      head
    );
    root.add(customHolder);
    const rig: PlayAvatarRig = {
      root,
      legL,
      legR,
      armL,
      armR,
      head,
      customModel: customHolder,
      customSkinnedMeshes: skinnedMeshes,
      customLegLAngle: 0,
      customLegRAngle: 0,
      customArmLAngle: 0,
      customArmRAngle: 0,
      customHeadPitch: 0,
      walkPhase: 0,
      idleTime: 0,
    };
    // Initialize T-pose droop if applicable
    skinnedMeshes.forEach((b) => updateSkinnedBindingPose(b, 0, 0, 0, 0, 0, false));
    return rig;
  }

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'PlayAvatarBody';
  root.add(bodyGroup);

  const preset = config.preset === 'custom' ? 'explorer' : config.preset;
  const primary = safeHexColor(config.primaryColor, 0x0284c7);
  const secondary = safeHexColor(config.secondaryColor, 0xe2e8f0);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: primary,
    roughness: preset === 'robot' || preset === 'knight' ? 0.34 : 0.6,
    metalness: preset === 'robot' ? 0.58 : preset === 'knight' ? 0.72 : 0.1,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: secondary,
    roughness: preset === 'robot' || preset === 'knight' ? 0.28 : 0.45,
    metalness: preset === 'robot' ? 0.42 : preset === 'knight' ? 0.55 : 0.15,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: preset === 'casual' ? 0x1e3a5f : 0x1e293b,
    roughness: 0.78,
    metalness: preset === 'robot' ? 0.35 : 0.06,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: preset === 'astronaut' ? 0x38bdf8 : 0xf59e0b,
    roughness: 0.38,
    metalness: 0.24,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: preset === 'astronaut' ? 0x0f172a : 0x0f172a,
    emissive: preset === 'robot' ? secondary : new THREE.Color(0x000000),
    emissiveIntensity: preset === 'robot' ? 0.75 : 0,
    roughness: 0.15,
    metalness: 0.65,
  });

  // Legs (0 .. 0.68m)
  const makeLeg = (xOffset: number, group: THREE.Group) => {
    group.position.set(xOffset, 0.68, 0);
    const thighMat = preset === 'knight' || preset === 'astronaut' ? primaryMat : darkMat;
    const thighW = preset === 'astronaut' ? 0.165 : preset === 'robot' ? 0.135 : 0.14;
    const thigh = new THREE.Mesh(
      new THREE.BoxGeometry(thighW, 0.52, thighW + 0.02),
      thighMat
    );
    thigh.position.set(0, -0.26, 0);
    thigh.castShadow = true;
    group.add(thigh);

    if (preset === 'knight') {
      const knee = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.09, 0.19),
        secondaryMat
      );
      knee.position.set(0, -0.28, -0.01);
      knee.castShadow = true;
      group.add(knee);
    }

    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(thighW + 0.01, 0.16, 0.22),
      preset === 'robot' ? primaryMat : secondaryMat
    );
    boot.position.set(0, -0.6, -0.02);
    boot.castShadow = true;
    group.add(boot);
  };

  makeLeg(-0.1, legL);
  makeLeg(0.1, legR);
  bodyGroup.add(legL, legR);

  // Torso (0.68 .. 1.18m)
  const torsoW = preset === 'astronaut' ? 0.4 : preset === 'knight' ? 0.39 : 0.36;
  const torsoD = preset === 'astronaut' ? 0.26 : 0.22;
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(torsoW, 0.5, torsoD),
    primaryMat
  );
  torso.position.set(0, 0.93, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(torsoW + 0.02, 0.07, torsoD + 0.02),
    preset === 'knight' ? secondaryMat : darkMat
  );
  belt.position.set(0, 0.71, 0);
  bodyGroup.add(belt);

  if (preset === 'explorer') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.12), accentMat);
    pack.position.set(0, 0.94, 0.16);
    pack.castShadow = true;
    bodyGroup.add(pack);
  } else if (preset === 'robot') {
    const chestCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.04, 16),
      secondaryMat
    );
    chestCore.rotation.x = Math.PI / 2;
    chestCore.position.set(0, 0.98, -torsoD * 0.5 - 0.01);
    bodyGroup.add(chestCore);

    [-0.08, 0.08].forEach((tx) => {
      const thruster = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.06, 0.26, 12),
        darkMat
      );
      thruster.position.set(tx, 0.94, 0.15);
      thruster.castShadow = true;
      bodyGroup.add(thruster);
    });
  } else if (preset === 'knight') {
    const chestCrest = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.22, 0.04),
      secondaryMat
    );
    chestCrest.position.set(0, 0.97, -torsoD * 0.5 - 0.01);
    bodyGroup.add(chestCrest);

    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.56, 0.035),
      new THREE.MeshStandardMaterial({
        color: 0x991b1b,
        roughness: 0.8,
        metalness: 0.05,
      })
    );
    cape.position.set(0, 0.84, 0.13);
    cape.rotation.x = 0.08;
    cape.castShadow = true;
    bodyGroup.add(cape);
  } else if (preset === 'astronaut') {
    const chestPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.16, 0.04),
      secondaryMat
    );
    chestPanel.position.set(0, 0.97, -torsoD * 0.5 - 0.015);
    bodyGroup.add(chestPanel);

    [-0.09, 0.09].forEach((tx) => {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.38, 14),
        secondaryMat
      );
      tank.position.set(tx, 0.95, 0.17);
      tank.castShadow = true;
      bodyGroup.add(tank);
    });
  } else if (preset === 'casual') {
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.12, 0.03),
      secondaryMat
    );
    pocket.position.set(0, 0.8, -torsoD * 0.5 - 0.008);
    bodyGroup.add(pocket);

    const daypack = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.32, 0.11),
      darkMat
    );
    daypack.position.set(0, 0.93, 0.15);
    daypack.castShadow = true;
    bodyGroup.add(daypack);
  }

  // Arms
  const makeArm = (xOffset: number, group: THREE.Group) => {
    group.position.set(xOffset, 1.13, 0);

    if (preset === 'knight') {
      const pauldron = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.14, 0.17),
        secondaryMat
      );
      pauldron.position.set(0, -0.02, 0);
      pauldron.castShadow = true;
      group.add(pauldron);
    }

    const armW = preset === 'astronaut' ? 0.13 : 0.11;
    const sleeve = new THREE.Mesh(
      new THREE.BoxGeometry(armW, 0.36, armW + 0.01),
      primaryMat
    );
    sleeve.position.set(0, -0.18, 0);
    sleeve.castShadow = true;
    group.add(sleeve);

    const glove = new THREE.Mesh(
      new THREE.BoxGeometry(armW, 0.12, armW + 0.01),
      preset === 'casual'
        ? new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.72 })
        : secondaryMat
    );
    glove.position.set(0, -0.41, 0);
    glove.castShadow = true;
    group.add(glove);
  };

  const armX = preset === 'astronaut' ? 0.27 : preset === 'knight' ? 0.26 : 0.245;
  makeArm(-armX, armL);
  makeArm(armX, armR);
  bodyGroup.add(armL, armR);

  // Head
  head.position.set(0, 1.21, 0);

  if (preset === 'explorer') {
    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), secondaryMat);
    helmet.position.set(0, 0.15, 0);
    helmet.castShadow = true;
    head.add(helmet);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.05), visorMat);
    visor.position.set(0, 0.16, -0.125);
    head.add(visor);
  } else if (preset === 'robot') {
    const roboHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.24), primaryMat);
    roboHead.position.set(0, 0.15, 0);
    roboHead.castShadow = true;
    head.add(roboHead);

    const eyeBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.065, 0.04), visorMat);
    eyeBar.position.set(0, 0.16, -0.115);
    head.add(eyeBar);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.018, 0.12, 8),
      darkMat
    );
    stem.position.set(0, 0.32, 0);
    head.add(stem);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), secondaryMat);
    tip.position.set(0, 0.39, 0);
    head.add(tip);
  } else if (preset === 'knight') {
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.28, 0.28), primaryMat);
    helm.position.set(0, 0.15, 0);
    helm.castShadow = true;
    head.add(helm);

    const tHoriz = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.045, 0.04), visorMat);
    tHoriz.position.set(0, 0.18, -0.13);
    head.add(tHoriz);

    const tVert = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, 0.04), visorMat);
    tVert.position.set(0, 0.12, -0.13);
    head.add(tVert);

    const plume = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.12, 0.24),
      secondaryMat
    );
    plume.position.set(0, 0.33, 0.01);
    plume.castShadow = true;
    head.add(plume);
  } else if (preset === 'astronaut') {
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.165, 0.05, 16),
      secondaryMat
    );
    collar.position.set(0, 0.025, 0);
    head.add(collar);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 18, 14),
      primaryMat
    );
    dome.position.set(0, 0.17, 0);
    dome.castShadow = true;
    head.add(dome);

    const bubbleVisor = new THREE.Mesh(
      new THREE.SphereGeometry(0.135, 16, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        roughness: 0.12,
        metalness: 0.82,
      })
    );
    bubbleVisor.scale.set(1.05, 0.85, 0.72);
    bubbleVisor.position.set(0, 0.17, -0.07);
    head.add(bubbleVisor);
  } else if (preset === 'casual') {
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf1c27d,
      roughness: 0.7,
      metalness: 0.02,
    });
    const faceHead = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.23, 0.23), skinMat);
    faceHead.position.set(0, 0.13, 0);
    faceHead.castShadow = true;
    head.add(faceHead);

    [-0.05, 0.05].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.02), visorMat);
      eye.position.set(ex, 0.145, -0.116);
      head.add(eye);
    });

    const capCrown = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.09, 0.25),
      primaryMat
    );
    capCrown.position.set(0, 0.25, 0);
    capCrown.castShadow = true;
    head.add(capCrown);

    const capBrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.025, 0.13),
      secondaryMat
    );
    capBrim.position.set(0, 0.215, -0.16);
    head.add(capBrim);
  }

  bodyGroup.add(head);

  return {
    root,
    bodyGroup,
    legL,
    legR,
    armL,
    armR,
    head,
    customModel: null,
    walkPhase: 0,
    idleTime: 0,
  };
}

export function animatePlayAvatarRig(
  rig: PlayAvatarRig,
  dt: number,
  speedOrState: number | PlayAvatarAnimState,
  groundedArg = true,
  climbingArg = false
): void {
  const anim: PlayAvatarAnimState =
    typeof speedOrState === 'number'
      ? {
          speed: speedOrState,
          grounded: groundedArg,
          climbing: climbingArg,
        }
      : speedOrState;

  const speed = anim.speed;
  const grounded = anim.grounded;
  const climbing = anim.climbing;
  const velY = anim.velY ?? 0;
  const sprinting = !!anim.sprinting;
  const inWater = anim.liquidState === 'water';
  const submerged = !!anim.submerged;
  const landSquash = THREE.MathUtils.clamp(anim.landImpact ?? 0, 0, 1);
  const pickupArc =
    (anim.pickupPulse ?? 0) > 0
      ? Math.sin(THREE.MathUtils.clamp(anim.pickupPulse ?? 0, 0, 1) * Math.PI)
      : 0;

  const idleTime = (rig.idleTime ?? 0) + dt;
  rig.idleTime = idleTime;

  const vehiclePhase = anim.vehiclePhase ?? 'none';
  const vehicleKind = anim.vehicleKind ?? 'auto';
  const mountP = THREE.MathUtils.clamp(anim.vehicleMountProgress ?? 0, 0, 1);
  const vSteer = THREE.MathUtils.clamp(anim.vehicleSteer ?? 0, -1, 1);
  const vSpeed = Math.abs(anim.vehicleSpeed ?? speed);
  const isTwoWheeler = vehicleKind === 'bici' || vehicleKind === 'moto';

  if (rig.customModel) {
    let targetLegL = 0;
    let targetLegR = 0;
    let targetArmL = 0;
    let targetArmR = 0;
    let targetHeadPitch = 0;
    let targetPosY = 0;
    let targetRotX = 0;
    let targetRotZ = 0;
    let targetRotY = 0;
    let targetScaleY = 1;
    let targetScaleXZ = 1;
    let instantLimbSnap = false;

    if (vehiclePhase === 'mounting' || vehiclePhase === 'dismounting') {
      const p = vehiclePhase === 'mounting' ? mountP : 1 - mountP;
      const swingLeg = Math.sin(p * Math.PI);
      const sitBlend = THREE.MathUtils.smoothstep(p, 0.3, 1.0);
      if (isTwoWheeler) {
        targetLegL = 0.54 * sitBlend;
        targetLegR = 0.54 * sitBlend - swingLeg * 0.45;
        targetArmL = 1.05 * sitBlend;
        targetArmR = 1.05 * sitBlend;
        targetRotX = -0.2 * sitBlend;
        targetPosY = swingLeg * 0.1;
      } else {
        targetLegL = 1.28 * sitBlend + swingLeg * 0.22;
        targetLegR = 1.28 * sitBlend - swingLeg * 0.15;
        targetArmL = 1.12 * sitBlend;
        targetArmR = 1.12 * sitBlend;
        targetRotX = 0.05 * sitBlend;
        targetPosY = swingLeg * 0.08;
      }
      targetHeadPitch = -0.05 * swingLeg;
    } else if (vehiclePhase === 'riding') {
      if (vehicleKind === 'bici') {
        rig.walkPhase += dt * (2.5 + vSpeed * 2.1);
        const pedal = vSpeed > 0.25 ? Math.sin(rig.walkPhase) * 0.42 : 0.08;
        targetLegL = 0.56 + pedal;
        targetLegR = 0.56 - pedal;
        targetArmL = 1.08 + vSteer * 0.14;
        targetArmR = 1.08 - vSteer * 0.14;
        targetRotX = -0.24;
        targetRotZ = -vSteer * Math.min(1, vSpeed / 7) * 0.12;
        targetHeadPitch = 0.08;
        targetPosY = vSpeed > 0.25 ? Math.abs(Math.sin(rig.walkPhase)) * 0.02 : 0;
        instantLimbSnap = vSpeed > 0.35;
      } else if (vehicleKind === 'moto') {
        targetLegL = 0.58;
        targetLegR = 0.58;
        targetArmL = 1.05 + vSteer * 0.16;
        targetArmR = 1.05 - vSteer * 0.16;
        targetRotX = -0.2;
        targetRotZ = -vSteer * Math.min(1, vSpeed / 10) * 0.15;
        targetHeadPitch = 0.06;
        targetPosY = Math.sin(idleTime * 20) * 0.003;
      } else {
        targetLegL = 1.32;
        targetLegR = 1.32;
        targetArmL = 1.14 + vSteer * 0.22;
        targetArmR = 1.14 - vSteer * 0.22;
        targetRotX = 0.05;
        targetRotY = vSteer * 0.06;
        targetHeadPitch = -0.02;
        targetPosY = Math.sin(idleTime * 22) * (vSpeed < 0.4 ? 0.004 : 0.002);
      }
    } else if (climbing) {
      rig.walkPhase += dt * 9.0;
      const reach = Math.sin(rig.walkPhase) * 0.52;
      targetArmL = -1.35 + reach;
      targetArmR = -1.35 - reach;
      targetLegL = -0.35 - reach * 0.65;
      targetLegR = -0.35 + reach * 0.65;
      targetHeadPitch = -0.12;
      targetPosY = Math.abs(Math.sin(rig.walkPhase)) * 0.04;
      targetRotX = -0.1;
      targetRotZ = Math.sin(rig.walkPhase) * 0.05;
    } else if (inWater && (!grounded || submerged)) {
      rig.walkPhase += dt * (speed > 0.35 ? 8.2 : 4.2);
      const kick = Math.sin(rig.walkPhase) * 0.42;
      const stroke = Math.cos(rig.walkPhase) * 0.55;
      targetLegL = kick;
      targetLegR = -kick;
      targetArmL = -0.95 + stroke;
      targetArmR = -0.95 - stroke;
      targetHeadPitch = -0.1;
      targetPosY = Math.sin(rig.walkPhase * 2) * 0.035;
      targetRotX = submerged && speed > 0.3 ? -0.34 : -0.14;
      targetRotZ = Math.sin(rig.walkPhase) * 0.04;
    } else if (!grounded) {
      if (velY > 0.45) {
        targetLegL = 0.42;
        targetLegR = -0.26;
        targetArmL = -0.85;
        targetArmR = -0.58;
        targetHeadPitch = -0.1;
        targetScaleY = 1.05;
        targetScaleXZ = 0.96;
        targetPosY = 0.04;
        targetRotX = -0.06;
      } else {
        const flap = Math.sin(idleTime * 9.0) * 0.14;
        targetLegL = 0.22 + flap;
        targetLegR = -0.18 - flap;
        targetArmL = -0.45 + flap;
        targetArmR = -0.45 - flap;
        targetHeadPitch = 0.08;
        targetScaleY = velY < -2.2 ? 1.04 : 1;
        targetScaleXZ = velY < -2.2 ? 0.97 : 1;
        targetPosY = 0.02;
        targetRotX = -0.1;
      }
    } else if (speed > 0.15) {
      rig.walkPhase += dt * (4.5 + speed * 1.45);
      const amp = THREE.MathUtils.clamp(speed / 5.5, 0.22, sprinting ? 0.84 : 0.72);
      const swing = Math.sin(rig.walkPhase) * amp;
      targetLegL = swing;
      targetLegR = -swing;
      targetArmL = -swing * 0.85;
      targetArmR = swing * 0.85;
      targetHeadPitch = Math.abs(Math.sin(rig.walkPhase)) * 0.06 * amp;
      instantLimbSnap = true;
      targetPosY = Math.abs(Math.sin(rig.walkPhase)) * 0.045 * amp;
      targetRotZ = Math.sin(rig.walkPhase) * 0.04 * amp;
      targetRotY = Math.sin(rig.walkPhase) * 0.055 * amp;
      targetRotX = sprinting ? -0.14 : -0.05 * amp;
    } else {
      const breath = Math.sin(idleTime * 2.2);
      targetPosY = breath * 0.012;
      targetScaleY = 1 + breath * 0.014;
      targetScaleXZ = 1 - breath * 0.007;
      targetHeadPitch = Math.sin(idleTime * 1.4) * 0.03;
    }

    if (vehiclePhase === 'none' && landSquash > 0.01) {
      targetScaleY *= 1 - 0.16 * landSquash;
      targetScaleXZ *= 1 + 0.09 * landSquash;
      targetRotX -= 0.18 * landSquash;
    }
    if (pickupArc > 0.01) {
      targetArmR = THREE.MathUtils.lerp(targetArmR, -1.9, pickupArc);
      targetPosY += pickupArc * 0.06;
      targetHeadPitch -= pickupArc * 0.12;
      instantLimbSnap = false;
    }

    rig.customModel.position.y = THREE.MathUtils.damp(rig.customModel.position.y, targetPosY, 14, dt);
    rig.customModel.rotation.x = THREE.MathUtils.damp(rig.customModel.rotation.x, targetRotX, 13, dt);
    rig.customModel.rotation.z = THREE.MathUtils.damp(rig.customModel.rotation.z, targetRotZ, 13, dt);
    rig.customModel.rotation.y = THREE.MathUtils.damp(rig.customModel.rotation.y, targetRotY, 13, dt);
    rig.customModel.scale.set(
      THREE.MathUtils.damp(rig.customModel.scale.x, targetScaleXZ, 16, dt),
      THREE.MathUtils.damp(rig.customModel.scale.y, targetScaleY, 16, dt),
      THREE.MathUtils.damp(rig.customModel.scale.z, targetScaleXZ, 16, dt)
    );

    const rate = instantLimbSnap ? 24 : 13;
    rig.customLegLAngle = instantLimbSnap
      ? targetLegL
      : THREE.MathUtils.damp(rig.customLegLAngle ?? 0, targetLegL, rate, dt);
    rig.customLegRAngle = instantLimbSnap
      ? targetLegR
      : THREE.MathUtils.damp(rig.customLegRAngle ?? 0, targetLegR, rate, dt);
    rig.customArmLAngle = instantLimbSnap
      ? targetArmL
      : THREE.MathUtils.damp(rig.customArmLAngle ?? 0, targetArmL, rate, dt);
    rig.customArmRAngle = instantLimbSnap
      ? targetArmR
      : THREE.MathUtils.damp(rig.customArmRAngle ?? 0, targetArmR, rate, dt);
    rig.customHeadPitch = THREE.MathUtils.damp(rig.customHeadPitch ?? 0, targetHeadPitch, 12, dt);

    if (rig.legL.children.length) rig.legL.rotation.x = rig.customLegLAngle;
    if (rig.legR.children.length) rig.legR.rotation.x = rig.customLegRAngle;
    if (rig.armL.children.length) rig.armL.rotation.x = rig.customArmLAngle;
    if (rig.armR.children.length) rig.armR.rotation.x = rig.customArmRAngle;
    if (rig.head.children.length) rig.head.rotation.x = rig.customHeadPitch;

    if (rig.customSkinnedMeshes?.length) {
      for (const b of rig.customSkinnedMeshes) {
        updateSkinnedBindingPose(
          b,
          rig.customLegLAngle,
          rig.customLegRAngle,
          rig.customArmLAngle,
          rig.customArmRAngle,
          rig.customHeadPitch
        );
      }
    }
    return;
  }

  let targetLegLX = 0;
  let targetLegRX = 0;
  let targetLegLZ = 0;
  let targetLegRZ = 0;
  let targetArmLX = 0;
  let targetArmRX = 0;
  let targetArmLZ = 0;
  let targetArmRZ = 0;
  let targetHeadX = 0;
  let targetHeadY = 0;
  let targetBodyY = 0;
  let targetBodyRotX = 0;
  let targetBodyRotZ = 0;
  let targetScaleY = 1;
  let targetScaleXZ = 1;
  let snapMoveLimbs = false;

  if (vehiclePhase === 'mounting' || vehiclePhase === 'dismounting') {
    const p = vehiclePhase === 'mounting' ? mountP : 1 - mountP;
    const legLiftArc = Math.sin(p * Math.PI);
    const sitBlend = THREE.MathUtils.smoothstep(p, 0.25, 1.0);
    if (isTwoWheeler) {
      const straddle = vehicleKind === 'moto' ? 0.34 : 0.23;
      targetLegLX = 0.56 * sitBlend;
      targetLegRX = 0.56 * sitBlend - 0.36 * legLiftArc;
      targetLegLZ = -straddle * sitBlend;
      targetLegRZ = straddle * sitBlend + 1.15 * legLiftArc;
      targetArmLX = 1.06 * sitBlend;
      targetArmRX = 1.06 * sitBlend;
      targetArmLZ = -0.22 * sitBlend;
      targetArmRZ = 0.22 * sitBlend;
      targetBodyRotX = -0.22 * sitBlend;
      targetBodyRotZ = -0.14 * legLiftArc;
      targetBodyY = 0.08 * legLiftArc;
      targetHeadX = 0.08 * legLiftArc;
    } else {
      targetLegLX = 1.32 * sitBlend + 0.25 * legLiftArc;
      targetLegRX = 1.32 * sitBlend - 0.1 * legLiftArc;
      targetLegLZ = -0.12 * sitBlend;
      targetLegRZ = 0.12 * sitBlend + 0.22 * legLiftArc;
      targetArmLX = 1.14 * sitBlend;
      targetArmRX = 1.14 * sitBlend;
      targetArmLZ = -0.14 * sitBlend;
      targetArmRZ = 0.14 * sitBlend;
      targetBodyRotX = 0.06 * sitBlend - 0.1 * legLiftArc;
      targetBodyY = 0.06 * legLiftArc;
      targetHeadX = -0.05 * legLiftArc;
    }
  } else if (vehiclePhase === 'riding') {
    if (vehicleKind === 'bici') {
      rig.walkPhase += dt * (2.6 + vSpeed * 2.15);
      const pedal = vSpeed > 0.2 ? Math.sin(rig.walkPhase) * 0.42 : 0.08;
      targetLegLX = 0.54 + pedal;
      targetLegRX = 0.54 - pedal;
      targetLegLZ = -0.22;
      targetLegRZ = 0.22;
      targetArmLX = 1.08 + vSteer * 0.16;
      targetArmRX = 1.08 - vSteer * 0.16;
      targetArmLZ = -0.18;
      targetArmRZ = 0.18;
      targetBodyRotX = -0.26;
      targetBodyRotZ = -vSteer * Math.min(1, vSpeed / 7) * 0.14 + Math.sin(rig.walkPhase) * (vSpeed > 0.4 ? 0.03 : 0);
      targetBodyY = vSpeed > 0.2 ? Math.abs(Math.sin(rig.walkPhase)) * 0.018 : 0;
      targetHeadX = 0.12;
      targetHeadY = vSteer * 0.2;
      snapMoveLimbs = vSpeed > 0.3;
    } else if (vehicleKind === 'moto') {
      targetLegLX = 0.58;
      targetLegRX = 0.58;
      targetLegLZ = -0.34;
      targetLegRZ = 0.34;
      targetArmLX = 1.05 + vSteer * 0.18;
      targetArmRX = 1.05 - vSteer * 0.18;
      targetArmLZ = -0.26;
      targetArmRZ = 0.26;
      targetBodyRotX = -0.22;
      targetBodyRotZ = -vSteer * Math.min(1, vSpeed / 10) * 0.16;
      targetBodyY = Math.sin(idleTime * 20) * 0.004;
      targetHeadX = 0.1;
      targetHeadY = vSteer * 0.24;
    } else {
      targetLegLX = 1.32;
      targetLegRX = 1.32;
      targetLegLZ = -0.12;
      targetLegRZ = 0.12;
      targetArmLX = 1.14 + vSteer * 0.24;
      targetArmRX = 1.14 - vSteer * 0.24;
      targetArmLZ = -0.14;
      targetArmRZ = 0.14;
      targetBodyRotX = 0.06;
      targetBodyRotZ = -vSteer * Math.min(1, vSpeed / 12) * 0.04;
      targetBodyY = Math.sin(idleTime * 22) * (vSpeed < 0.4 ? 0.005 : 0.0025);
      targetHeadX = -0.02;
      targetHeadY = vSteer * 0.26;
    }
  } else if (climbing) {
    rig.walkPhase += dt * 9.0;
    const reach = Math.sin(rig.walkPhase) * 0.54;
    targetArmLX = -1.55 + reach;
    targetArmRX = -1.55 - reach;
    targetArmLZ = -0.16;
    targetArmRZ = 0.16;
    targetLegLX = -0.35 - reach * 0.72;
    targetLegRX = -0.35 + reach * 0.72;
    targetHeadX = -0.14;
    targetBodyY = Math.abs(Math.sin(rig.walkPhase)) * 0.035;
    targetBodyRotX = -0.12;
    targetBodyRotZ = Math.sin(rig.walkPhase) * 0.05;
  } else if (inWater && (!grounded || submerged)) {
    rig.walkPhase += dt * (speed > 0.3 ? 8.2 : 4.2);
    const kick = Math.sin(rig.walkPhase) * (speed > 0.3 ? 0.45 : 0.25);
    const sweep = Math.cos(rig.walkPhase) * (speed > 0.3 ? 0.55 : 0.3);
    targetLegLX = kick;
    targetLegRX = -kick;
    targetArmLX = -1.05 + sweep;
    targetArmRX = -1.05 - sweep;
    targetArmLZ = -0.38 - Math.sin(rig.walkPhase) * 0.28;
    targetArmRZ = 0.38 + Math.sin(rig.walkPhase) * 0.28;
    targetHeadX = -0.1;
    targetBodyY = Math.sin(rig.walkPhase * 2) * 0.04;
    targetBodyRotX = submerged && speed > 0.3 ? -0.38 : -0.15;
    targetBodyRotZ = Math.sin(rig.walkPhase) * 0.04;
  } else if (!grounded) {
    if (velY > 0.45) {
      targetLegLX = 0.46;
      targetLegRX = -0.26;
      targetArmLX = -0.92;
      targetArmRX = -0.58;
      targetArmLZ = -0.22;
      targetArmRZ = 0.22;
      targetHeadX = -0.09;
      targetScaleY = 1.06;
      targetScaleXZ = 0.96;
      targetBodyRotX = -0.05;
    } else {
      const wave = Math.sin(idleTime * 9.5) * 0.16;
      targetLegLX = 0.22 + wave;
      targetLegRX = -0.2 - wave;
      targetArmLX = -0.4 + wave;
      targetArmRX = -0.4 - wave;
      targetArmLZ = -0.56 - Math.cos(idleTime * 8) * 0.08;
      targetArmRZ = 0.56 + Math.cos(idleTime * 8) * 0.08;
      targetHeadX = 0.1;
      targetScaleY = velY < -2.2 ? 1.04 : 1;
      targetScaleXZ = velY < -2.2 ? 0.97 : 1;
      targetBodyRotX = -0.11;
    }
  } else if (speed > 0.15) {
    rig.walkPhase += dt * (4.6 + speed * 1.45);
    const amp = THREE.MathUtils.clamp(speed / 5.4, 0.2, sprinting ? 0.88 : 0.72);
    const swing = Math.sin(rig.walkPhase) * amp;
    targetLegLX = swing;
    targetLegRX = -swing;
    targetArmLX = -swing * 0.88;
    targetArmRX = swing * 0.88;
    targetArmLZ = sprinting ? -0.14 : -0.06;
    targetArmRZ = sprinting ? 0.14 : 0.06;
    targetHeadX = Math.abs(Math.sin(rig.walkPhase)) * 0.05 * amp;
    targetBodyY = Math.abs(Math.sin(rig.walkPhase)) * 0.045 * amp;
    targetBodyRotX = sprinting ? -0.16 : -0.06 * amp;
    targetBodyRotZ = Math.sin(rig.walkPhase) * 0.035 * amp;
    snapMoveLimbs = true;
  } else {
    const breath = Math.sin(idleTime * 2.3);
    targetBodyY = breath * 0.014;
    targetScaleY = 1 + breath * 0.015;
    targetScaleXZ = 1 - breath * 0.008;
    targetArmLZ = -0.05 - breath * 0.03;
    targetArmRZ = 0.05 + breath * 0.03;
    targetHeadY = Math.sin(idleTime * 0.75) * 0.12;
    targetHeadX = Math.sin(idleTime * 1.5) * 0.03;
  }

  if (vehiclePhase === 'none' && landSquash > 0.01) {
    targetScaleY *= 1 - 0.18 * landSquash;
    targetScaleXZ *= 1 + 0.1 * landSquash;
    targetBodyRotX -= 0.22 * landSquash;
    targetLegLX += 0.22 * landSquash;
    targetLegRX -= 0.16 * landSquash;
    targetArmLZ -= 0.28 * landSquash;
    targetArmRZ += 0.28 * landSquash;
    snapMoveLimbs = false;
  }

  if (pickupArc > 0.01) {
    targetArmRX = THREE.MathUtils.lerp(targetArmRX, -2.15, pickupArc);
    targetArmRZ = THREE.MathUtils.lerp(targetArmRZ, 0.34, pickupArc);
    targetBodyY += pickupArc * 0.075;
    targetHeadX -= pickupArc * 0.14;
    snapMoveLimbs = false;
  }

  if (snapMoveLimbs) {
    rig.legL.rotation.x = targetLegLX;
    rig.legR.rotation.x = targetLegRX;
    rig.armL.rotation.x = targetArmLX;
    rig.armR.rotation.x = targetArmRX;
  } else {
    const limbRate = climbing || inWater || vehiclePhase !== 'none' ? 16 : 13;
    rig.legL.rotation.x = THREE.MathUtils.damp(rig.legL.rotation.x, targetLegLX, limbRate, dt);
    rig.legR.rotation.x = THREE.MathUtils.damp(rig.legR.rotation.x, targetLegRX, limbRate, dt);
    rig.armL.rotation.x = THREE.MathUtils.damp(rig.armL.rotation.x, targetArmLX, limbRate, dt);
    rig.armR.rotation.x = THREE.MathUtils.damp(rig.armR.rotation.x, targetArmRX, limbRate, dt);
  }

  rig.legL.rotation.z = THREE.MathUtils.damp(rig.legL.rotation.z, targetLegLZ, 16, dt);
  rig.legR.rotation.z = THREE.MathUtils.damp(rig.legR.rotation.z, targetLegRZ, 16, dt);
  rig.armL.rotation.z = THREE.MathUtils.damp(rig.armL.rotation.z, targetArmLZ, 14, dt);
  rig.armR.rotation.z = THREE.MathUtils.damp(rig.armR.rotation.z, targetArmRZ, 14, dt);
  rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, targetHeadX, 12, dt);
  rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, targetHeadY, 10, dt);

  if (rig.bodyGroup) {
    rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, targetBodyY, 15, dt);
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, targetBodyRotX, 14, dt);
    rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, targetBodyRotZ, 14, dt);
    rig.bodyGroup.scale.set(
      THREE.MathUtils.damp(rig.bodyGroup.scale.x, targetScaleXZ, 18, dt),
      THREE.MathUtils.damp(rig.bodyGroup.scale.y, targetScaleY, 18, dt),
      THREE.MathUtils.damp(rig.bodyGroup.scale.z, targetScaleXZ, 18, dt)
    );
  }
}

export function disposePlayAvatarRig(rig: PlayAvatarRig): void {
  rig.customSkinnedMeshes = undefined;
  rig.root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material;
    if (Array.isArray(mat)) mat.forEach((m) => m?.dispose());
    else if (mat) mat.dispose();
  });
}

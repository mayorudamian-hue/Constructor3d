import * as THREE from 'three';
import type {
  PlayAvatarPreset,
  ResourceNodeConfig,
  RtsBuildingId,
  RtsResourcePool,
  RtsResourceType,
  RtsUnitKind,
  RtsUnitOrder,
  Vec3,
} from '../types/scene';

export interface RtsResourceMeta {
  id: RtsResourceType;
  label: string;
  nodeLabel: string;
  actionVerb: string;
  colorHex: string;
  dims: Vec3;
  defaultMaxAmount: number;
  defaultYieldPerHit: number;
  defaultRespawnSec: number;
}

export const RTS_RESOURCE_TYPES: readonly RtsResourceType[] = [
  'wood',
  'stone',
  'gold',
  'food',
];

export const RTS_RESOURCE_META: Record<RtsResourceType, RtsResourceMeta> = {
  wood: {
    id: 'wood',
    label: 'Madera',
    nodeLabel: 'Árbol',
    actionVerb: 'Talar',
    colorHex: '#2f7d32',
    dims: { x: 1.5, y: 1.5, z: 3.1 },
    defaultMaxAmount: 30,
    defaultYieldPerHit: 3,
    defaultRespawnSec: 0,
  },
  stone: {
    id: 'stone',
    label: 'Piedra',
    nodeLabel: 'Roca',
    actionVerb: 'Picar',
    colorHex: '#78716c',
    dims: { x: 1.65, y: 1.45, z: 1.25 },
    defaultMaxAmount: 25,
    defaultYieldPerHit: 3,
    defaultRespawnSec: 0,
  },
  gold: {
    id: 'gold',
    label: 'Oro',
    nodeLabel: 'Mina de oro',
    actionVerb: 'Minar',
    colorHex: '#eab308',
    dims: { x: 1.75, y: 1.55, z: 1.35 },
    defaultMaxAmount: 20,
    defaultYieldPerHit: 2,
    defaultRespawnSec: 0,
  },
  food: {
    id: 'food',
    label: 'Frutos',
    nodeLabel: 'Arbusto',
    actionVerb: 'Recolectar',
    colorHex: '#e11d48',
    dims: { x: 1.35, y: 1.35, z: 1.05 },
    defaultMaxAmount: 15,
    defaultYieldPerHit: 3,
    defaultRespawnSec: 25,
  },
};

export interface RtsBuildingDef {
  id: RtsBuildingId;
  label: string;
  shortDesc: string;
  dims: Vec3;
  cost: Partial<RtsResourcePool>;
  accentHex: string;
}

export const RTS_BUILDINGS: readonly RtsBuildingDef[] = [
  {
    id: 'casa',
    label: 'Casa',
    shortDesc: 'Vivienda de aldea',
    dims: { x: 2.6, y: 2.2, z: 2.5 },
    cost: { wood: 10 },
    accentHex: '#c2603d',
  },
  {
    id: 'muro',
    label: 'Muro',
    shortDesc: 'Muralla defensiva',
    dims: { x: 3.0, y: 0.75, z: 2.2 },
    cost: { stone: 6 },
    accentHex: '#78716c',
  },
  {
    id: 'torre',
    label: 'Torre',
    shortDesc: 'Vigilancia elevada',
    dims: { x: 1.9, y: 1.9, z: 4.3 },
    cost: { wood: 10, stone: 10 },
    accentHex: '#0284c7',
  },
  {
    id: 'molino',
    label: 'Molino',
    shortDesc: 'Granja y víveres',
    dims: { x: 2.2, y: 2.2, z: 3.8 },
    cost: { wood: 10, food: 6 },
    accentHex: '#16a34a',
  },
  {
    id: 'cuartel',
    label: 'Cuartel',
    shortDesc: 'Sala de tropas',
    dims: { x: 3.4, y: 2.8, z: 2.9 },
    cost: { wood: 15, stone: 10, gold: 6 },
    accentHex: '#b45309',
  },
  {
    id: 'centro',
    label: 'Centro Urbano',
    shortDesc: 'Corazón del reino',
    dims: { x: 4.0, y: 3.4, z: 4.2 },
    cost: { wood: 24, stone: 16, gold: 10 },
    accentHex: '#2563eb',
  },
];

export function getRtsBuildingDef(id: RtsBuildingId): RtsBuildingDef {
  return RTS_BUILDINGS.find((b) => b.id === id) ?? RTS_BUILDINGS[0];
}

export function createEmptyRtsPool(): RtsResourcePool {
  return { wood: 0, stone: 0, gold: 0, food: 0 };
}

export function makeDefaultResourceNodeConfig(
  resourceType: RtsResourceType = 'wood'
): ResourceNodeConfig {
  const m = RTS_RESOURCE_META[resourceType];
  return {
    enabled: true,
    resourceType,
    maxAmount: m.defaultMaxAmount,
    yieldPerHit: m.defaultYieldPerHit,
    respawnSec: m.defaultRespawnSec,
  };
}

export function cloneResourceNodeConfig(
  src?: ResourceNodeConfig | null
): ResourceNodeConfig | null {
  if (!src) return null;
  const rt: RtsResourceType = RTS_RESOURCE_TYPES.includes(src.resourceType)
    ? src.resourceType
    : 'wood';
  const m = RTS_RESOURCE_META[rt];
  const maxAmount =
    typeof src.maxAmount === 'number' && Number.isFinite(src.maxAmount)
      ? Math.max(1, Math.min(9999, Math.round(src.maxAmount)))
      : m.defaultMaxAmount;
  const yieldPerHit =
    typeof src.yieldPerHit === 'number' && Number.isFinite(src.yieldPerHit)
      ? Math.max(1, Math.min(maxAmount, Math.round(src.yieldPerHit)))
      : m.defaultYieldPerHit;
  const respawnSec =
    typeof src.respawnSec === 'number' && Number.isFinite(src.respawnSec)
      ? Math.max(0, Math.min(600, Math.round(src.respawnSec)))
      : m.defaultRespawnSec;
  return {
    enabled: !!src.enabled,
    resourceType: rt,
    maxAmount,
    yieldPerHit,
    respawnSec,
  };
}

export function canAffordRtsCost(
  pool: RtsResourcePool,
  cost: Partial<RtsResourcePool>
): boolean {
  if ((cost.wood ?? 0) > pool.wood) return false;
  if ((cost.stone ?? 0) > pool.stone) return false;
  if ((cost.gold ?? 0) > pool.gold) return false;
  if ((cost.food ?? 0) > pool.food) return false;
  return true;
}

export function spendRtsCost(
  pool: RtsResourcePool,
  cost: Partial<RtsResourcePool>
): RtsResourcePool {
  return {
    wood: Math.max(0, pool.wood - (cost.wood ?? 0)),
    stone: Math.max(0, pool.stone - (cost.stone ?? 0)),
    gold: Math.max(0, pool.gold - (cost.gold ?? 0)),
    food: Math.max(0, pool.food - (cost.food ?? 0)),
  };
}

export function formatRtsCostText(cost: Partial<RtsResourcePool>): string {
  const parts: string[] = [];
  if (cost.wood) parts.push(`${cost.wood} Mad`);
  if (cost.stone) parts.push(`${cost.stone} Pie`);
  if (cost.gold) parts.push(`${cost.gold} Oro`);
  if (cost.food) parts.push(`${cost.food} Fru`);
  return parts.join(' · ') || 'Gratis';
}

function makeMat(
  color: number,
  roughness = 0.85,
  metalness = 0.04,
  emissive = 0x000000,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

function shadowize(group: THREE.Object3D, cast = true, receive = true): void {
  group.traverse((ch) => {
    if ((ch as THREE.Mesh).isMesh) {
      ch.castShadow = cast;
      ch.receiveShadow = receive;
    }
  });
}

export function disposeObject3DDeep(obj: THREE.Object3D): void {
  obj.traverse((ch) => {
    const m = ch as THREE.Mesh;
    if (m.isMesh) {
      m.geometry?.dispose();
      const mat = m.material;
      if (Array.isArray(mat)) mat.forEach((x) => x?.dispose());
      else mat?.dispose();
    }
  });
}

/**
 * Builds a low-poly RTS resource node centered on X/Z with base at y = 0.
 */
export function buildResourceNodeRig(type: RtsResourceType): THREE.Group {
  const g = new THREE.Group();
  g.name = `rts_node_${type}`;

  if (type === 'wood') {
    const trunkMat = makeMat(0x6b4423, 0.92, 0.02);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.28, 1.35, 7),
      trunkMat
    );
    trunk.position.set(0, 0.675, 0);
    g.add(trunk);

    const greens = [0x246b2c, 0x2e8234, 0x3b9940];
    const layers = [
      { r: 0.92, h: 1.15, y: 1.55 },
      { r: 0.72, h: 1.05, y: 2.15 },
      { r: 0.48, h: 0.9, y: 2.7 },
    ];
    layers.forEach((ly, i) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(ly.r, ly.h, 7),
        makeMat(greens[i], 0.88, 0.01)
      );
      cone.position.set(0, ly.y, 0);
      cone.rotation.y = i * 0.42;
      g.add(cone);
    });

    const stumpRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.16, 7),
      makeMat(0x52341a, 0.95, 0)
    );
    stumpRing.position.set(0, 0.08, 0);
    g.add(stumpRing);
  } else if (type === 'stone') {
    const rockDark = makeMat(0x6e7175, 0.92, 0.06);
    const rockLight = makeMat(0x8e9296, 0.88, 0.06);
    const mossMat = makeMat(0x547a44, 0.95, 0.0);

    const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 0), rockDark);
    main.scale.set(1.12, 0.82, 0.98);
    main.position.set(-0.08, 0.56, 0);
    main.rotation.set(0.25, 0.6, 0.18);
    g.add(main);

    const sub1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), rockLight);
    sub1.scale.set(1.05, 0.72, 0.9);
    sub1.position.set(0.55, 0.28, 0.24);
    sub1.rotation.set(0.4, 1.1, 0.1);
    g.add(sub1);

    const sub2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), rockLight);
    sub2.scale.set(1.1, 0.7, 0.95);
    sub2.position.set(-0.48, 0.22, -0.34);
    sub2.rotation.set(0.1, 2.2, 0.3);
    g.add(sub2);

    const moss = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.52, 0.14, 6), mossMat);
    moss.position.set(-0.08, 1.07, 0.02);
    moss.rotation.set(0.15, 0.5, -0.1);
    g.add(moss);
  } else if (type === 'gold') {
    const baseRock = makeMat(0x4b4640, 0.9, 0.12);
    const goldMat = makeMat(0xf5c518, 0.28, 0.82, 0xd99b00, 0.28);

    const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), baseRock);
    core.scale.set(1.15, 0.84, 1.0);
    core.position.set(0, 0.58, 0);
    core.rotation.set(0.2, 0.4, -0.15);
    g.add(core);

    const side = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), baseRock);
    side.scale.set(1.0, 0.72, 0.92);
    side.position.set(-0.56, 0.3, 0.26);
    g.add(side);

    const veinCoords: [number, number, number, number, number, number][] = [
      [0.36, 0.78, 0.42, 0.26, 0.45, 0.2],
      [-0.28, 0.92, 0.28, 0.24, 0.2, -0.35],
      [0.12, 0.98, -0.38, 0.22, -0.3, 0.15],
      [0.58, 0.42, -0.22, 0.2, 0.5, -0.25],
      [-0.58, 0.48, 0.24, 0.19, -0.4, -0.2],
      [0.02, 0.62, 0.62, 0.18, 0.35, 0.4],
    ];
    veinCoords.forEach(([x, y, z, s, rx, rz]) => {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), goldMat);
      crystal.scale.set(0.95, 1.35, 0.95);
      crystal.position.set(x, y, z);
      crystal.rotation.set(rx, x * 2, rz);
      g.add(crystal);
    });
  } else {
    // Berry bush (food)
    const leafDark = makeMat(0x276f2a, 0.88, 0.02);
    const leafMid = makeMat(0x3a943c, 0.85, 0.02);
    const berryMat = makeMat(0xe11d48, 0.35, 0.08, 0x9f1239, 0.16);

    const puffs: [number, number, number, number, THREE.Material][] = [
      [0, 0.46, 0, 0.52, leafDark],
      [0.42, 0.35, 0.18, 0.38, leafMid],
      [-0.4, 0.34, 0.2, 0.37, leafMid],
      [0.18, 0.33, -0.4, 0.36, leafMid],
      [-0.22, 0.32, -0.35, 0.35, leafDark],
      [0.02, 0.72, -0.04, 0.34, leafMid],
    ];
    puffs.forEach(([x, y, z, r, mat]) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
      puff.position.set(x, y, z);
      g.add(puff);
    });

    const berries: [number, number, number][] = [
      [0.34, 0.62, 0.38],
      [-0.28, 0.64, 0.36],
      [0.04, 0.98, 0.18],
      [0.58, 0.48, 0.08],
      [-0.56, 0.48, 0.16],
      [0.24, 0.58, -0.46],
      [-0.26, 0.54, -0.44],
      [0.18, 0.76, -0.2],
      [-0.14, 0.78, 0.14],
    ];
    berries.forEach(([x, y, z]) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), berryMat);
      b.position.set(x, y, z);
      g.add(b);
    });
  }

  shadowize(g, true, false);
  return g;
}

/**
 * Builds a low-poly medieval RTS building centered on X/Z with base at y = 0.
 */
export function buildRtsBuildingMesh(id: RtsBuildingId): THREE.Group {
  const g = new THREE.Group();
  g.name = `rts_building_${id}`;

  const plaster = makeMat(0xe7dec8, 0.9, 0.02);
  const stone = makeMat(0x888d92, 0.92, 0.05);
  const stoneDark = makeMat(0x5f6368, 0.94, 0.06);
  const wood = makeMat(0x6c4625, 0.88, 0.03);
  const woodLight = makeMat(0x9a6b3d, 0.85, 0.02);
  const roofRed = makeMat(0xb84e32, 0.82, 0.04);
  const roofBlue = makeMat(0x28568f, 0.78, 0.08);
  const bannerBlue = makeMat(0x0284c7, 0.7, 0.08, 0x0369a1, 0.14);
  const windowGlow = makeMat(0xfde68a, 0.35, 0.1, 0xf59e0b, 0.45);
  const goldMat = makeMat(0xfbbf24, 0.28, 0.82);

  if (id === 'casa') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.28, 2.05), stoneDark);
    base.position.set(0, 0.14, 0);
    g.add(base);

    const wall = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.32, 1.9), plaster);
    wall.position.set(0, 0.94, 0);
    g.add(wall);

    // Timber corner posts
    for (const sx of [-1.14, 1.14]) {
      for (const sz of [-0.94, 0.94]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.38, 0.12), wood);
        post.position.set(sx, 0.95, sz);
        g.add(post);
      }
    }

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.88, 1.18, 4), roofRed);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.06, 1, 0.88);
    roof.position.set(0, 2.15, 0);
    g.add(roof);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.92, 0.08), wood);
    door.position.set(0, 0.74, 0.96);
    g.add(door);

    for (const wx of [-0.72, 0.72]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.08), windowGlow);
      win.position.set(wx, 1.04, 0.96);
      g.add(win);
    }

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.32), stone);
    chimney.position.set(0.68, 2.28, -0.35);
    g.add(chimney);
  } else if (id === 'muro') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.96, 1.72, 0.68), stone);
    body.position.set(0, 0.86, 0);
    g.add(body);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.16, 0.8), stoneDark);
    trim.position.set(0, 1.72, 0);
    g.add(trim);

    for (let i = -2; i <= 2; i += 1) {
      if (Math.abs(i) === 1) continue;
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.78), stone);
      merlon.position.set(i * 0.62, 2.02, 0);
      g.add(merlon);
    }

    const base = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 0.82), stoneDark);
    base.position.set(0, 0.12, 0);
    g.add(base);
  } else if (id === 'torre') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.35, 1.9), stoneDark);
    base.position.set(0, 0.175, 0);
    g.add(base);

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.55, 1.48), stone);
    shaft.position.set(0, 1.62, 0);
    g.add(shaft);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.62, 1.92), wood);
    deck.position.set(0, 3.06, 0);
    g.add(deck);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.58, 1.05, 4), roofBlue);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 3.88, 0);
    g.add(roof);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 6), wood);
    pole.position.set(0, 4.65, 0);
    g.add(pole);

    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.04), bannerBlue);
    flag.position.set(0.28, 4.86, 0);
    g.add(flag);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.9, 0.08), wood);
    door.position.set(0, 0.8, 0.76);
    g.add(door);

    for (const wx of [-0.45, 0.45]) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.08), windowGlow);
      slit.position.set(wx, 2.1, 0.75);
      g.add(slit);
    }
  } else if (id === 'molino') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 1.08, 2.55, 8),
      stone
    );
    base.position.set(0, 1.275, 0);
    g.add(base);

    const topRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.84, 0.38, 8),
      wood
    );
    topRing.position.set(0, 2.66, 0);
    g.add(topRing);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.85, 8), roofRed);
    cap.position.set(0, 3.26, 0);
    g.add(cap);

    const hub = new THREE.Group();
    hub.name = 'windmill_sails';
    hub.position.set(0, 2.48, 0.95);
    const axle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.25, 8),
      wood
    );
    axle.rotation.x = Math.PI / 2;
    hub.add(axle);

    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2 + Math.PI / 4;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.55, 0.05), wood);
      spar.position.set(0, 0.78, 0.05);
      arm.add(spar);
      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.25, 0.025), plaster);
      sail.position.set(0.2, 0.86, 0.08);
      arm.add(sail);
      hub.add(arm);
    }
    g.add(hub);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.88, 0.12), wood);
    door.position.set(0, 0.44, 0.98);
    g.add(door);
  } else if (id === 'cuartel') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 2.75), stoneDark);
    base.position.set(0, 0.14, 0);
    g.add(base);

    const hall = new THREE.Mesh(new THREE.BoxGeometry(3.15, 1.58, 2.45), stone);
    hall.position.set(0, 1.07, 0);
    g.add(hall);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.45, 1.2, 4), roofRed);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.06, 1, 0.86);
    roof.position.set(0, 2.42, 0);
    g.add(roof);

    const gate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.2, 0.12), wood);
    gate.position.set(0, 0.88, 1.24);
    g.add(gate);

    const bannerL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, 0.04), bannerBlue);
    bannerL.position.set(-0.88, 1.16, 1.28);
    g.add(bannerL);
    const bannerR = bannerL.clone();
    bannerR.position.x = 0.88;
    g.add(bannerR);

    for (const sx of [-1.2, 1.2]) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.4), woodLight);
      rack.position.set(sx, 0.45, 1.48);
      g.add(rack);
    }
  } else {
    // Town Center ('centro')
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.34, 3.35), stoneDark);
    base.position.set(0, 0.17, 0);
    g.add(base);

    const mainHall = new THREE.Mesh(new THREE.BoxGeometry(3.65, 1.75, 2.85), plaster);
    mainHall.position.set(0, 1.2, 0);
    g.add(mainHall);

    const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(2.85, 1.15, 4), roofBlue);
    mainRoof.rotation.y = Math.PI / 4;
    mainRoof.scale.set(1.05, 1, 0.82);
    mainRoof.position.set(0, 2.6, 0);
    g.add(mainRoof);

    // Central keep tower
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 1.5), stone);
    tower.position.set(0, 2.2, -0.35);
    g.add(tower);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.22, 1.25, 4), roofBlue);
    spire.rotation.y = Math.PI / 4;
    spire.position.set(0, 3.85, -0.35);
    g.add(spire);

    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), goldMat);
    finial.position.set(0, 4.62, -0.35);
    g.add(finial);

    const gate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.32, 0.12), wood);
    gate.position.set(0, 0.98, 1.44);
    g.add(gate);

    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.05, 0.05), bannerBlue);
    b1.position.set(-1.15, 1.3, 1.46);
    g.add(b1);
    const b2 = b1.clone();
    b2.position.x = 1.15;
    g.add(b2);
  }

  shadowize(g, true, true);
  return g;
}

export function applyGhostMaterialTint(group: THREE.Object3D, valid: boolean): void {
  const color = valid ? 0x22c55e : 0xef4444;
  group.traverse((ch) => {
    const m = ch as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = false;
      m.receiveShadow = false;
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.45,
        roughness: 0.5,
        metalness: 0.0,
        depthWrite: false,
      });
      const prev = m.material;
      m.material = mat;
      if (Array.isArray(prev)) prev.forEach((x) => x?.dispose());
      else prev?.dispose();
    }
  });
}

export interface FirstPersonToolRig {
  root: THREE.Group;
  pivot: THREE.Group;
  axe: THREE.Group;
  pickaxe: THREE.Group;
  basket: THREE.Group;
  hammer: THREE.Group;
}

export function buildFirstPersonToolRig(): FirstPersonToolRig {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  const woodMat = makeMat(0x7c4f28, 0.85, 0.04);
  const ironMat = makeMat(0xcbd5e1, 0.3, 0.82);
  const darkIron = makeMat(0x64748b, 0.42, 0.72);
  const basketMat = makeMat(0xc59a5b, 0.9, 0.02);

  // Axe (wood)
  const axe = new THREE.Group();
  const axeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.52, 7), woodMat);
  axeHandle.position.set(0, 0.22, 0);
  axe.add(axeHandle);
  const axeCollar = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.09, 0.052), darkIron);
  axeCollar.position.set(0, 0.44, 0);
  axe.add(axeCollar);
  const axeNeck = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.075, 0.032), darkIron);
  axeNeck.position.set(-0.055, 0.44, 0);
  axe.add(axeNeck);
  const axeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.145, 0.02), ironMat);
  axeBlade.position.set(-0.125, 0.44, 0);
  axe.add(axeBlade);
  const axeEdge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.155, 0.01), makeMat(0xe2e8f0, 0.18, 0.92));
  axeEdge.position.set(-0.162, 0.44, 0);
  axe.add(axeEdge);
  const axeCap = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.068, 0.04), darkIron);
  axeCap.position.set(0.042, 0.44, 0);
  axe.add(axeCap);
  pivot.add(axe);

  // Pickaxe (stone / gold)
  const pickaxe = new THREE.Group();
  const pickHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.023, 0.54, 7), woodMat);
  pickHandle.position.set(0, 0.22, 0);
  pickaxe.add(pickHandle);
  const pickCollar = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.085, 0.054), darkIron);
  pickCollar.position.set(0, 0.45, 0);
  pickaxe.add(pickCollar);
  const pickBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.038), darkIron);
  pickBar.position.set(0, 0.45, 0);
  pickaxe.add(pickBar);
  const pickTipL = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.115, 4), ironMat);
  pickTipL.rotation.z = Math.PI / 2 + 0.24;
  pickTipL.position.set(-0.18, 0.43, 0);
  pickaxe.add(pickTipL);
  const pickTipR = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.115, 4), ironMat);
  pickTipR.rotation.z = -Math.PI / 2 - 0.24;
  pickTipR.position.set(0.18, 0.43, 0);
  pickaxe.add(pickTipR);
  pickaxe.visible = false;
  pivot.add(pickaxe);

  // Basket / Hand (food)
  const basket = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.085, 0.14, 8), basketMat);
  bowl.position.set(0, 0.2, 0);
  basket.add(bowl);
  const berryDot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), makeMat(0xe11d48, 0.4, 0.05));
  berryDot.position.set(-0.03, 0.28, 0.02);
  basket.add(berryDot);
  const berryDot2 = berryDot.clone();
  berryDot2.position.set(0.04, 0.27, -0.02);
  basket.add(berryDot2);
  basket.visible = false;
  pivot.add(basket);

  // Hammer (building)
  const hammer = new THREE.Group();
  const hamHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.023, 0.48, 7), woodMat);
  hamHandle.position.set(0, 0.21, 0);
  hammer.add(hamHandle);
  const hamCollar = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.075, 0.056), ironMat);
  hamCollar.position.set(0, 0.41, 0);
  hammer.add(hamCollar);
  const hamHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.105, 0.105), darkIron);
  hamHead.position.set(0, 0.42, 0);
  hammer.add(hamHead);
  hammer.visible = false;
  pivot.add(hammer);

  // Never cast/receive shadows or depth-conflict badly
  root.traverse((ch) => {
    const m = ch as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = false;
      m.receiveShadow = false;
      m.raycast = () => {};
    }
  });
  root.visible = false;
  return { root, pivot, axe, pickaxe, basket, hammer };
}

export interface RtsUnitDef {
  kind: RtsUnitKind;
  label: string;
  shortDesc: string;
  cost: Partial<RtsResourcePool>;
  trainTimeSec: number;
  trainedAt: RtsBuildingId[];
  preset: Exclude<PlayAvatarPreset, 'custom'>;
  primaryColor: string;
  secondaryColor: string;
  moveSpeed: number;
  gatherAmount: number;
  gatherIntervalSec: number;
}

export const RTS_UNIT_DEFS: readonly RtsUnitDef[] = [
  {
    kind: 'aldeano',
    label: 'Aldeano',
    shortDesc: 'Recolecta y construye',
    cost: { food: 6 },
    trainTimeSec: 4,
    trainedAt: ['centro'],
    preset: 'casual',
    primaryColor: '#0284c7',
    secondaryColor: '#e2e8f0',
    moveSpeed: 3.1,
    gatherAmount: 2,
    gatherIntervalSec: 1.5,
  },
  {
    kind: 'soldado',
    label: 'Soldado',
    shortDesc: 'Defensa cuerpo a cuerpo',
    cost: { food: 8, gold: 4 },
    trainTimeSec: 5,
    trainedAt: ['cuartel'],
    preset: 'knight',
    primaryColor: '#b45309',
    secondaryColor: '#e2e8f0',
    moveSpeed: 3.4,
    gatherAmount: 1,
    gatherIntervalSec: 2.2,
  },
  {
    kind: 'arquero',
    label: 'Arquero',
    shortDesc: 'Vigilancia y apoyo',
    cost: { wood: 8, gold: 6 },
    trainTimeSec: 6,
    trainedAt: ['cuartel'],
    preset: 'explorer',
    primaryColor: '#15803d',
    secondaryColor: '#fde68a',
    moveSpeed: 3.6,
    gatherAmount: 1,
    gatherIntervalSec: 2.2,
  },
];

export function getRtsUnitDef(kind: RtsUnitKind): RtsUnitDef {
  return RTS_UNIT_DEFS.find((u) => u.kind === kind) ?? RTS_UNIT_DEFS[0];
}

export function getTrainableUnitsForBuilding(id: RtsBuildingId): RtsUnitKind[] {
  return RTS_UNIT_DEFS.filter((u) => u.trainedAt.includes(id)).map((u) => u.kind);
}

export interface RtsOrderMeta {
  id: Exclude<RtsUnitOrder, 'idle'>;
  keyNum: number;
  label: string;
  shortDesc: string;
  ringHex: number;
  statusVerb: string;
}

export const RTS_ORDER_META: readonly RtsOrderMeta[] = [
  {
    id: 'gather',
    keyNum: 1,
    label: 'Recolectar',
    shortDesc: 'Buscar recursos cercanos',
    ringHex: 0x22c55e,
    statusVerb: 'Recolectando',
  },
  {
    id: 'build',
    keyNum: 2,
    label: 'Construir',
    shortDesc: 'Ayudar en obras',
    ringHex: 0xf59e0b,
    statusVerb: 'Construyendo',
  },
  {
    id: 'follow',
    keyNum: 3,
    label: 'Seguir',
    shortDesc: 'Venir conmigo',
    ringHex: 0x38bdf8,
    statusVerb: 'Siguiendo',
  },
  {
    id: 'defend',
    keyNum: 4,
    label: 'Defender',
    shortDesc: 'Proteger esta zona',
    ringHex: 0xf43f5e,
    statusVerb: 'Defendiendo',
  },
];

export function getRtsOrderRingHex(order: RtsUnitOrder): number {
  const m = RTS_ORDER_META.find((o) => o.id === order);
  return m ? m.ringHex : 0x94a3b8;
}

export function getRtsOrderLabel(order: RtsUnitOrder): string {
  const m = RTS_ORDER_META.find((o) => o.id === order);
  return m ? m.statusVerb : 'En espera';
}

export function buildRtsOrderRingMesh(order: RtsUnitOrder): THREE.Mesh {
  const geo = new THREE.RingGeometry(0.46, 0.58, 24);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: getRtsOrderRingHex(order),
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0.04, 0);
  mesh.raycast = () => {};
  return mesh;
}

export function buildRtsUnitGearGroup(kind: RtsUnitKind): THREE.Group {
  const g = new THREE.Group();
  const woodMat = makeMat(0x7c4f28, 0.85, 0.04);
  const ironMat = makeMat(0xcbd5e1, 0.3, 0.82);
  const darkIron = makeMat(0x64748b, 0.42, 0.72);
  const shieldWood = makeMat(0x92400e, 0.82, 0.08);
  const goldMat = makeMat(0xfbbf24, 0.32, 0.75);

  if (kind === 'aldeano') {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.46, 6), woodMat);
    h.position.set(0.32, 0.92, 0.16);
    h.rotation.x = Math.PI / 3;
    g.add(h);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.11), ironMat);
    blade.position.set(0.32, 1.04, 0.36);
    g.add(blade);
  } else if (kind === 'soldado') {
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.03), goldMat);
    hilt.position.set(0.34, 0.86, 0.16);
    g.add(hilt);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.52, 0.02), ironMat);
    blade.position.set(0.34, 1.12, 0.16);
    g.add(blade);
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.05), shieldWood);
    shield.position.set(-0.32, 0.95, 0.22);
    shield.rotation.y = 0.25;
    g.add(shield);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 0.06), darkIron);
    rim.position.set(-0.32, 0.95, 0.22);
    rim.rotation.y = 0.25;
    g.add(rim);
  } else {
    // Bow for arquero
    const bow = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.02, 6, 12, Math.PI),
      woodMat
    );
    bow.position.set(-0.3, 1.02, 0.26);
    bow.rotation.y = Math.PI / 2;
    bow.rotation.z = -Math.PI / 2;
    g.add(bow);
    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.34, 6), shieldWood);
    quiver.position.set(0.08, 1.18, -0.2);
    quiver.rotation.z = 0.35;
    g.add(quiver);
  }
  g.traverse((ch) => {
    const m = ch as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = false;
      m.raycast = () => {};
    }
  });
  return g;
}

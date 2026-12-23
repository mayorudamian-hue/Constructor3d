import * as THREE from 'three';

const MAX_PARTICLES = 180;
const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

interface ParticleSlot {
  active: boolean;
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  age: number;
  life: number;
  gravity: number;
  drag: number;
  baseScale: number;
  r: number;
  g: number;
  b: number;
}

export interface BurstOptions {
  x: number;
  y: number;
  z: number;
  colors: readonly (string | number)[];
  count?: number;
  minSpeed?: number;
  maxSpeed?: number;
  upBias?: number;
  gravity?: number;
  drag?: number;
  minScale?: number;
  maxScale?: number;
  minLife?: number;
  maxLife?: number;
  ringOnly?: boolean;
}

export class PlayParticleBurstSystem {
  public readonly mesh: THREE.InstancedMesh;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.MeshBasicMaterial;
  private readonly slots: ParticleSlot[];
  private cursor = 0;

  constructor() {
    this.geometry = new THREE.OctahedronGeometry(0.055, 0);
    this.material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(this.geometry, this.material, MAX_PARTICLES);
    this.mesh.name = 'PlayFeedbackParticles';
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mesh.count = 0;
    this.mesh.visible = false;

    this.slots = [];
    _tmpColor.setHex(0xffffff);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.mesh.setColorAt(i, _tmpColor);
      this.slots.push({
        active: false,
        px: 0,
        py: 0,
        pz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        age: 0,
        life: 0.5,
        gravity: 9.8,
        drag: 2.2,
        baseScale: 1,
        r: 1,
        g: 1,
        b: 1,
      });
    }
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  public spawnBurst(opts: BurstOptions): void {
    const count = Math.max(1, Math.min(48, Math.round(opts.count ?? 16)));
    const minSpeed = opts.minSpeed ?? 1.4;
    const maxSpeed = opts.maxSpeed ?? 3.6;
    const upBias = opts.upBias ?? 2.4;
    const gravity = opts.gravity ?? 7.5;
    const drag = opts.drag ?? 2.2;
    const minScale = opts.minScale ?? 0.65;
    const maxScale = opts.maxScale ?? 1.35;
    const minLife = opts.minLife ?? 0.36;
    const maxLife = opts.maxLife ?? 0.65;
    const palette = opts.colors.length ? opts.colors : [0xfacc15, 0xffffff];

    for (let k = 0; k < count; k++) {
      const slot = this.slots[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;

      const angle =
        ((k + Math.random() * 0.65) / count) * Math.PI * 2;
      const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
      const elev = opts.ringOnly
        ? 0.25 + Math.random() * 0.45
        : 0.25 + Math.random() * 0.95;

      slot.active = true;
      slot.px = opts.x + (Math.random() - 0.5) * 0.14;
      slot.py = opts.y + (Math.random() - 0.5) * 0.12;
      slot.pz = opts.z + (Math.random() - 0.5) * 0.14;
      slot.vx = Math.cos(angle) * speed * (opts.ringOnly ? 1.15 : 0.85);
      slot.vy = elev * speed * 0.65 + upBias;
      slot.vz = Math.sin(angle) * speed * (opts.ringOnly ? 1.15 : 0.85);
      slot.rx = Math.random() * Math.PI * 2;
      slot.ry = Math.random() * Math.PI * 2;
      slot.rz = Math.random() * Math.PI * 2;
      slot.vrx = (Math.random() - 0.5) * 14;
      slot.vry = (Math.random() - 0.5) * 14;
      slot.age = 0;
      slot.life = minLife + Math.random() * (maxLife - minLife);
      slot.gravity = gravity;
      slot.drag = drag;
      slot.baseScale = minScale + Math.random() * (maxScale - minScale);

      const rawCol = palette[k % palette.length];
      try {
        _tmpColor.set(rawCol as THREE.ColorRepresentation);
      } catch {
        _tmpColor.setHex(0xffffff);
      }
      slot.r = _tmpColor.r;
      slot.g = _tmpColor.g;
      slot.b = _tmpColor.b;
    }
    this.syncInstances();
  }

  public spawnPickupBurst(
    kind: 'coin' | 'key' | 'gem' | 'custom',
    x: number,
    y: number,
    z: number,
    customHex?: string
  ): void {
    if (kind === 'coin') {
      this.spawnBurst({
        x,
        y,
        z,
        colors: ['#facc15', '#fde047', '#f59e0b', '#ffffff'],
        count: 16,
        minSpeed: 1.5,
        maxSpeed: 3.2,
        upBias: 2.5,
        gravity: 7.2,
        minScale: 0.7,
        maxScale: 1.35,
        minLife: 0.36,
        maxLife: 0.62,
      });
    } else if (kind === 'key') {
      this.spawnBurst({
        x,
        y,
        z,
        colors: ['#f59e0b', '#fcd34d', '#fef3c7', '#ffffff'],
        count: 18,
        minSpeed: 1.7,
        maxSpeed: 3.6,
        upBias: 2.7,
        gravity: 6.4,
        minScale: 0.75,
        maxScale: 1.45,
        minLife: 0.4,
        maxLife: 0.7,
      });
    } else if (kind === 'gem') {
      this.spawnBurst({
        x,
        y,
        z,
        colors: ['#06b6d4', '#38bdf8', '#bae6fd', '#ffffff'],
        count: 20,
        minSpeed: 1.8,
        maxSpeed: 3.9,
        upBias: 2.9,
        gravity: 6.0,
        minScale: 0.8,
        maxScale: 1.5,
        minLife: 0.42,
        maxLife: 0.74,
      });
    } else {
      this.spawnBurst({
        x,
        y,
        z,
        colors: [customHex || '#a855f7', '#e9d5ff', '#ffffff'],
        count: 16,
        minSpeed: 1.5,
        maxSpeed: 3.3,
        upBias: 2.4,
        gravity: 7.0,
      });
    }
  }

  public spawnLandingBurst(
    x: number,
    y: number,
    z: number,
    intensity: number,
    inWater = false
  ): void {
    const clamped = THREE.MathUtils.clamp(intensity, 0.2, 1);
    this.spawnBurst({
      x,
      y: y + 0.06,
      z,
      colors: inWater
        ? ['#38bdf8', '#7dd3fc', '#e0f2fe', '#ffffff']
        : ['#e2e8f0', '#cbd5e1', '#94a3b8'],
      count: Math.round(7 + clamped * 9),
      minSpeed: 1.2 + clamped * 0.9,
      maxSpeed: 2.4 + clamped * 1.8,
      upBias: inWater ? 2.2 + clamped * 1.4 : 0.7 + clamped * 0.9,
      gravity: inWater ? 8.5 : 4.2,
      drag: inWater ? 2.5 : 3.6,
      minScale: 0.45 + clamped * 0.25,
      maxScale: 0.8 + clamped * 0.55,
      minLife: 0.24,
      maxLife: 0.44 + clamped * 0.14,
      ringOnly: true,
    });
  }

  public spawnMilestoneBurst(x: number, y: number, z: number, isGoal = false): void {
    this.spawnBurst({
      x,
      y,
      z,
      colors: isGoal
        ? ['#fbbf24', '#fde047', '#38bdf8', '#ffffff']
        : ['#22c55e', '#86efac', '#dcfce7', '#ffffff'],
      count: isGoal ? 26 : 18,
      minSpeed: 1.9,
      maxSpeed: 4.3,
      upBias: 3.4,
      gravity: 6.2,
      minScale: 0.8,
      maxScale: 1.55,
      minLife: 0.45,
      maxLife: 0.85,
    });
  }

  public step(dt: number): void {
    if (!this.mesh.visible && !this.slots.some((s) => s.active)) return;
    const damp = Math.exp(-2.2 * dt);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        continue;
      }
      const dragFactor = s.drag === 2.2 ? damp : Math.exp(-s.drag * dt);
      s.vx *= dragFactor;
      s.vz *= dragFactor;
      s.vy = s.vy * dragFactor - s.gravity * dt;
      s.px += s.vx * dt;
      s.py += s.vy * dt;
      s.pz += s.vz * dt;
      s.rx += s.vrx * dt;
      s.ry += s.vry * dt;
    }
    this.syncInstances();
  }

  private syncInstances(): void {
    let activeCount = 0;
    let colorDirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      const t = THREE.MathUtils.clamp(s.age / Math.max(0.001, s.life), 0, 1);
      const pop = t < 0.14 ? t / 0.14 : 1;
      const fade = 1 - Math.pow(t, 1.35);
      const scale = Math.max(0.001, s.baseScale * pop * fade);

      _dummy.position.set(s.px, s.py, s.pz);
      _dummy.rotation.set(s.rx, s.ry, s.rz);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(activeCount, _dummy.matrix);

      _tmpColor.setRGB(s.r, s.g, s.b);
      this.mesh.setColorAt(activeCount, _tmpColor);
      colorDirty = true;
      activeCount++;
    }
    this.mesh.count = activeCount;
    this.mesh.visible = activeCount > 0;
    if (activeCount > 0) {
      this.mesh.instanceMatrix.needsUpdate = true;
      if (colorDirty && this.mesh.instanceColor) {
        this.mesh.instanceColor.needsUpdate = true;
      }
    }
  }

  public clear(): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.slots[i].active = false;
    }
    this.mesh.count = 0;
    this.mesh.visible = false;
  }

  public dispose(): void {
    this.clear();
    this.geometry.dispose();
    this.material.dispose();
  }
}

export interface CameraShakeOutput {
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  pitchOffset: number;
  rollOffset: number;
}

export class PlayCameraShake {
  private trauma = 0;
  private time = 0;
  private dipOffset = 0;
  private dipVel = 0;
  private readonly out: CameraShakeOutput = {
    offsetX: 0,
    offsetY: 0,
    offsetZ: 0,
    pitchOffset: 0,
    rollOffset: 0,
  };

  public addImpact(intensity: number, kind: 'land' | 'water' | 'damage' = 'land'): void {
    const amt = THREE.MathUtils.clamp(intensity, 0.08, 1.0);
    if (kind === 'damage') {
      this.trauma = Math.min(1, Math.max(this.trauma, amt * 0.9));
      this.dipVel -= amt * 1.4;
    } else if (kind === 'water') {
      this.trauma = Math.min(1, Math.max(this.trauma, amt * 0.45));
      this.dipVel -= amt * 1.3;
    } else {
      this.trauma = Math.min(1, Math.max(this.trauma, amt * 0.78));
      this.dipVel -= amt * 2.5;
    }
  }

  public step(dt: number): CameraShakeOutput {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.time += safeDt;
    this.trauma = Math.max(0, this.trauma - safeDt * 2.6);

    // Second-order spring for physical landing weight dip
    const stiffness = 190;
    const damping = 18;
    const force = -stiffness * this.dipOffset - damping * this.dipVel;
    this.dipVel += force * safeDt;
    this.dipOffset += this.dipVel * safeDt;
    if (Math.abs(this.dipOffset) < 1e-4 && Math.abs(this.dipVel) < 1e-3) {
      this.dipOffset = 0;
      this.dipVel = 0;
    }

    const shake = this.trauma * this.trauma;
    if (shake < 1e-4 && this.dipOffset === 0) {
      this.out.offsetX = 0;
      this.out.offsetY = 0;
      this.out.offsetZ = 0;
      this.out.pitchOffset = 0;
      this.out.rollOffset = 0;
      return this.out;
    }

    const t = this.time;
    this.out.offsetX = Math.sin(t * 43.0) * 0.075 * shake;
    this.out.offsetY =
      this.dipOffset + (Math.cos(t * 53.0) * 0.065 + Math.sin(t * 29.0) * 0.03) * shake;
    this.out.offsetZ = Math.sin(t * 37.0 + 1.1) * 0.055 * shake;
    this.out.pitchOffset = Math.sin(t * 47.0) * 0.022 * shake + this.dipOffset * 0.16;
    this.out.rollOffset = Math.cos(t * 61.0) * 0.028 * shake;
    return this.out;
  }

  public reset(): void {
    this.trauma = 0;
    this.time = 0;
    this.dipOffset = 0;
    this.dipVel = 0;
    this.out.offsetX = 0;
    this.out.offsetY = 0;
    this.out.offsetZ = 0;
    this.out.pitchOffset = 0;
    this.out.rollOffset = 0;
  }
}

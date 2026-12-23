import * as THREE from 'three';
import type { SceneEnvironmentConfig } from '../types/scene';

const RAIN_MAX_COUNT = 1200;
const RAIN_SPAN_XZ = 16;
const RAIN_SPAN_Y = 12;

const SNOW_MAX_COUNT = 950;
const SNOW_SPAN_XZ = 16;
const SNOW_SPAN_Y = 11;

const MIST_PUFF_COUNT = 10;

const _tmpColor = new THREE.Color();
const _brightTint = new THREE.Color(0xf4f8ff);

function wrapCentered(val: number, span: number): number {
  const half = span * 0.5;
  let r = (val + half) % span;
  if (r < 0) r += span;
  return r - half;
}

function makeSeededRand(seedInit: number): () => number {
  let seed = seedInit;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function createSnowflakeTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const grad = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.28, 'rgba(245, 250, 255, 0.92)');
    grad.addColorStop(0.62, 'rgba(225, 238, 255, 0.35)');
    grad.addColorStop(1.0, 'rgba(220, 235, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMistPuffTexture(): THREE.CanvasTexture {
  const size = 192;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const rand = makeSeededRand(9187);
    const cx = size / 2;
    const cy = size / 2;
    for (let i = 0; i < 10; i++) {
      const dx = (rand() - 0.5) * size * 0.24;
      const dy = (rand() - 0.5) * size * 0.14;
      const r = size * (0.18 + rand() * 0.14);
      const grad = ctx.createRadialGradient(
        cx + dx,
        cy + dy,
        0,
        cx + dx,
        cy + dy,
        r
      );
      grad.addColorStop(0, 'rgba(255,255,255,0.34)');
      grad.addColorStop(0.55, 'rgba(244,248,255,0.14)');
      grad.addColorStop(1, 'rgba(244,248,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Enforce strictly zero alpha before all 4 texture edges so zero straight borders ever appear
    ctx.globalCompositeOperation = 'destination-in';
    const mask = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.45);
    mask.addColorStop(0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.62, 'rgba(255,255,255,0.65)');
    mask.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'source-over';
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface MistPuffEntry {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  angle: number;
  dist: number;
  heightRatio: number;
  speed: number;
  baseScaleX: number;
  baseScaleY: number;
  phase: number;
  tierMul: number;
}

export class AtmosphereEffectsRig {
  public readonly group = new THREE.Group();

  // Rain
  private rainLines: THREE.LineSegments;
  private rainGeo: THREE.BufferGeometry;
  private rainMat: THREE.LineBasicMaterial;
  private rainOffsets: Float32Array;
  private rainSpeeds: Float32Array;
  private rainLengths: Float32Array;

  // Snow
  private snowPoints: THREE.Points;
  private snowGeo: THREE.BufferGeometry;
  private snowMat: THREE.PointsMaterial;
  private snowTex: THREE.CanvasTexture;
  private snowOffsets: Float32Array;
  private snowSpeeds: Float32Array;
  private snowPhases: Float32Array;

  // Volumetric Fog / Ground Mist (lightweight radial-masked drifting sprites)
  private mistGroup = new THREE.Group();
  private mistPuffTex: THREE.CanvasTexture;
  private mistPuffs: MistPuffEntry[] = [];

  private simTime = 0;

  constructor() {
    this.group.name = 'AtmosphereEffectsRig';
    this.group.frustumCulled = false;
    this.group.raycast = () => {};

    // ---- Rain Setup ----
    const randRain = makeSeededRand(4021);
    this.rainOffsets = new Float32Array(RAIN_MAX_COUNT * 3);
    this.rainSpeeds = new Float32Array(RAIN_MAX_COUNT);
    this.rainLengths = new Float32Array(RAIN_MAX_COUNT);
    const rainVerts = new Float32Array(RAIN_MAX_COUNT * 2 * 3);
    for (let i = 0; i < RAIN_MAX_COUNT; i++) {
      this.rainOffsets[i * 3] = (randRain() - 0.5) * RAIN_SPAN_XZ;
      this.rainOffsets[i * 3 + 1] = (randRain() - 0.5) * RAIN_SPAN_Y;
      this.rainOffsets[i * 3 + 2] = (randRain() - 0.5) * RAIN_SPAN_XZ;
      this.rainSpeeds[i] = 15.5 + randRain() * 8.5;
      this.rainLengths[i] = 0.55 + randRain() * 0.55;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(rainVerts, 3)
    );
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xcbe2ff,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      fog: false,
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.rainLines.renderOrder = 12;
    this.rainLines.raycast = () => {};
    this.group.add(this.rainLines);

    // ---- Snow Setup ----
    const randSnow = makeSeededRand(7331);
    this.snowOffsets = new Float32Array(SNOW_MAX_COUNT * 3);
    this.snowSpeeds = new Float32Array(SNOW_MAX_COUNT);
    this.snowPhases = new Float32Array(SNOW_MAX_COUNT);
    const snowVerts = new Float32Array(SNOW_MAX_COUNT * 3);
    for (let i = 0; i < SNOW_MAX_COUNT; i++) {
      this.snowOffsets[i * 3] = (randSnow() - 0.5) * SNOW_SPAN_XZ;
      this.snowOffsets[i * 3 + 1] = (randSnow() - 0.5) * SNOW_SPAN_Y;
      this.snowOffsets[i * 3 + 2] = (randSnow() - 0.5) * SNOW_SPAN_XZ;
      this.snowSpeeds[i] = 1.15 + randSnow() * 1.15;
      this.snowPhases[i] = randSnow() * Math.PI * 2;
    }
    this.snowGeo = new THREE.BufferGeometry();
    this.snowGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(snowVerts, 3)
    );
    this.snowTex = createSnowflakeTexture();
    this.snowMat = new THREE.PointsMaterial({
      map: this.snowTex,
      color: 0xffffff,
      size: 0.14,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      alphaTest: 0.02,
      fog: false,
    });
    this.snowPoints = new THREE.Points(this.snowGeo, this.snowMat);
    this.snowPoints.visible = false;
    this.snowPoints.frustumCulled = false;
    this.snowPoints.renderOrder = 12;
    this.snowPoints.raycast = () => {};
    this.group.add(this.snowPoints);

    // ---- Volumetric Fog / Ground Mist Setup ----
    this.mistGroup.visible = false;
    this.mistGroup.frustumCulled = false;
    this.mistGroup.raycast = () => {};
    this.group.add(this.mistGroup);

    const randMist = makeSeededRand(5501);
    this.mistPuffTex = createMistPuffTexture();
    const mistCount = 10;
    for (let i = 0; i < mistCount; i++) {
      const innerRing = i < 4;
      const ringCount = innerRing ? 4 : mistCount - 4;
      const ringIdx = innerRing ? i : i - 4;
      const angle =
        (ringIdx / ringCount) * Math.PI * 2 + (randMist() - 0.5) * 0.4;
      const dist = innerRing ? 1.8 + randMist() * 2.4 : 4.2 + randMist() * 4.8;
      const mat = new THREE.SpriteMaterial({
        map: this.mistPuffTex,
        color: 0xe6f0fa,
        transparent: true,
        opacity: innerRing ? 0.2 : 0.28,
        depthWrite: false,
        fog: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.frustumCulled = false;
      sprite.renderOrder = innerRing ? 8 : 7;
      sprite.raycast = () => {};
      this.mistGroup.add(sprite);
      this.mistPuffs.push({
        sprite,
        mat,
        angle,
        dist,
        heightRatio: innerRing ? 0.14 + randMist() * 0.24 : 0.18 + randMist() * 0.44,
        speed: (randMist() * 0.04 + 0.015) * (randMist() > 0.5 ? 1 : -1),
        baseScaleX: innerRing ? 4.6 + randMist() * 2.4 : 6.8 + randMist() * 3.4,
        baseScaleY: innerRing ? 2.2 + randMist() * 1.1 : 3.2 + randMist() * 1.8,
        phase: randMist() * Math.PI * 2,
        tierMul: innerRing ? 0.85 : 1.0,
      });
    }
  }

  public update(
    dt: number,
    cameraPos: THREE.Vector3,
    focusPos: THREE.Vector3,
    groundBaseY: number,
    env: SceneEnvironmentConfig,
    fogColorHex: number,
    is3D: boolean,
    isDarkSky: boolean,
    perfScale: number,
    paused: boolean
  ): void {
    const rainActive = is3D && env.weatherEffect === 'rain';
    const snowActive = is3D && env.weatherEffect === 'snow';
    const mistActive = is3D && env.volumetricFogEnabled;

    this.rainLines.visible = rainActive;
    this.snowPoints.visible = snowActive;
    this.mistGroup.visible = mistActive;

    if (!rainActive && !snowActive && !mistActive) return;

    const stepDt = paused ? 0 : Math.min(0.08, Math.max(0, dt));
    this.simTime += stepDt;

    const intensity = Math.max(0.05, Math.min(1, env.weatherIntensity));
    const wind = Math.max(-1, Math.min(1, env.weatherWind));
    const qualityMul = Math.max(0.45, Math.min(1, perfScale));

    // ---- Rain Update ----
    if (rainActive) {
      const count = Math.max(
        180,
        Math.round(RAIN_MAX_COUNT * (0.35 + 0.65 * intensity) * qualityMul)
      );
      const posAttr = this.rainGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const windX = wind * 6.5;
      const windZ = wind * 2.2;
      const slantX = windX * 0.05;
      const slantZ = windZ * 0.05;
      const cx = focusPos.x;
      const cy = focusPos.y + 1.8;
      const cz = focusPos.z;

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const speed = this.rainSpeeds[i] * (0.85 + intensity * 0.35);
        this.rainOffsets[i3] += windX * stepDt;
        this.rainOffsets[i3 + 1] -= speed * stepDt;
        this.rainOffsets[i3 + 2] += windZ * stepDt;

        const rx = wrapCentered(this.rainOffsets[i3], RAIN_SPAN_XZ);
        const ry = wrapCentered(this.rainOffsets[i3 + 1], RAIN_SPAN_Y);
        const rz = wrapCentered(this.rainOffsets[i3 + 2], RAIN_SPAN_XZ);
        this.rainOffsets[i3] = rx;
        this.rainOffsets[i3 + 1] = ry;
        this.rainOffsets[i3 + 2] = rz;

        const x0 = cx + rx;
        const y0 = cy + ry;
        const z0 = cz + rz;
        const len = this.rainLengths[i] * (0.75 + intensity * 0.55);

        const v = i * 6;
        arr[v] = x0;
        arr[v + 1] = y0;
        arr[v + 2] = z0;
        arr[v + 3] = x0 - slantX * len * 1.4;
        arr[v + 4] = y0 + len;
        arr[v + 5] = z0 - slantZ * len * 1.4;
      }

      posAttr.needsUpdate = true;
      this.rainGeo.setDrawRange(0, count * 2);
      this.rainMat.color.setHex(isDarkSky ? 0xa5cbfb : 0xe4f1ff);
      this.rainMat.opacity =
        (isDarkSky ? 0.38 : 0.48) + intensity * (isDarkSky ? 0.32 : 0.32);
    }

    // ---- Snow Update ----
    if (snowActive) {
      const count = Math.max(
        160,
        Math.round(SNOW_MAX_COUNT * (0.35 + 0.65 * intensity) * qualityMul)
      );
      const posAttr = this.snowGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const windX = wind * 3.1;
      const windZ = wind * 1.2;
      const cx = focusPos.x;
      const cy = focusPos.y + 1.6;
      const cz = focusPos.z;
      const t = this.simTime;

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const phase = this.snowPhases[i];
        const speed = this.snowSpeeds[i] * (0.75 + intensity * 0.45);
        const swayX = Math.sin(t * 1.15 + phase) * 0.75;
        const swayZ = Math.cos(t * 0.92 + phase * 1.3) * 0.55;

        this.snowOffsets[i3] += (windX + swayX) * stepDt;
        this.snowOffsets[i3 + 1] -= speed * stepDt;
        this.snowOffsets[i3 + 2] += (windZ + swayZ) * stepDt;

        const rx = wrapCentered(this.snowOffsets[i3], SNOW_SPAN_XZ);
        const ry = wrapCentered(this.snowOffsets[i3 + 1], SNOW_SPAN_Y);
        const rz = wrapCentered(this.snowOffsets[i3 + 2], SNOW_SPAN_XZ);
        this.snowOffsets[i3] = rx;
        this.snowOffsets[i3 + 1] = ry;
        this.snowOffsets[i3 + 2] = rz;

        arr[i3] = cx + rx;
        arr[i3 + 1] = cy + ry;
        arr[i3 + 2] = cz + rz;
      }

      posAttr.needsUpdate = true;
      this.snowGeo.setDrawRange(0, count);
      this.snowMat.size = 0.11 + intensity * 0.06;
      this.snowMat.opacity = 0.78 + intensity * 0.2;
      this.snowMat.color.setHex(isDarkSky ? 0xe5f0ff : 0xffffff);
    }

    // ---- Volumetric Fog / Ground Mist Update ----
    if (mistActive) {
      const mInt = Math.max(0.05, Math.min(1, env.volumetricFogIntensity));
      const mHeight = Math.max(1, Math.min(18, env.volumetricFogHeight));

      _tmpColor.setHex(fogColorHex).lerp(_brightTint, isDarkSky ? 0.34 : 0.46);
      const puffLimit = Math.max(6, Math.round(MIST_PUFF_COUNT * qualityMul));
      const heightGap = Math.max(0, cameraPos.y - (groundBaseY + mHeight));
      const viewFade = Math.max(0.65, 1 - heightGap * 0.012);

      for (let i = 0; i < this.mistPuffs.length; i++) {
        const puff = this.mistPuffs[i];
        puff.sprite.visible = i < puffLimit;
        if (!puff.sprite.visible) continue;

        puff.angle += stepDt * (puff.speed + wind * 0.02);
        const bob = Math.sin(this.simTime * 0.45 + puff.phase) * 0.28;
        const px = focusPos.x + Math.cos(puff.angle) * puff.dist;
        const pz = focusPos.z + Math.sin(puff.angle) * puff.dist;
        const py = groundBaseY + mHeight * puff.heightRatio + bob + 0.2;
        puff.sprite.position.set(px, py, pz);
        puff.sprite.scale.set(
          puff.baseScaleX * (0.9 + mInt * 0.35),
          puff.baseScaleY * Math.max(0.65, mHeight / 4.2),
          1
        );
        puff.mat.color.copy(_tmpColor);
        puff.mat.opacity =
          (0.18 + mInt * 0.32) * puff.tierMul * viewFade * (isDarkSky ? 0.9 : 1.0);
      }
    }
  }

  public dispose(): void {
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.snowGeo.dispose();
    this.snowMat.dispose();
    this.snowTex.dispose();
    this.mistPuffTex.dispose();
    for (const p of this.mistPuffs) {
      p.mat.dispose();
    }
  }
}

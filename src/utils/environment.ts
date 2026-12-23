import * as THREE from 'three';
import type {
  SceneEnvironmentConfig,
  SkyPresetId,
  ThemeMode,
  WeatherEffectKind,
} from '../types/scene';
import { clampSunElevation } from './solarMath';

export const DEFAULT_ENVIRONMENT_CONFIG: SceneEnvironmentConfig = {
  skyEnabled: true,
  preset: 'dia',
  turbidity: 2.4,
  rayleigh: 1.3,
  mieCoefficient: 0.005,
  mieDirectionalG: 0.82,
  cloudCoverage: 0.36,
  cloudDensity: 0.42,
  exposure: 0.72,
  sunIntensity: 2.15,
  fogEnabled: true,
  fogDensity: 0.0085,
  fogColorAuto: true,
  fogColor: '#bdd6eb',
  groundExtension: true,
  weatherEffect: 'none',
  weatherIntensity: 0.6,
  weatherWind: 0.2,
  volumetricFogEnabled: false,
  volumetricFogIntensity: 0.55,
  volumetricFogHeight: 4.5,
};

export interface SkyPresetDefinition {
  id: SkyPresetId;
  label: string;
  shortDesc: string;
  suggestedElevationDeg?: number;
  suggestedAzimuthDeg?: number;
  config: SceneEnvironmentConfig;
}

export const SKY_PRESETS: SkyPresetDefinition[] = [
  {
    id: 'dia',
    label: 'Día claro',
    shortDesc: 'Cielo azul, nubes suaves y sol brillante',
    suggestedElevationDeg: 48,
    suggestedAzimuthDeg: 35,
    config: {
      ...DEFAULT_ENVIRONMENT_CONFIG,
      preset: 'dia',
    },
  },
  {
    id: 'atardecer',
    label: 'Atardecer',
    shortDesc: 'Sol bajo dorado y horizonte cálido',
    suggestedElevationDeg: 10,
    suggestedAzimuthDeg: 245,
    config: {
      ...DEFAULT_ENVIRONMENT_CONFIG,
      preset: 'atardecer',
      turbidity: 8.5,
      rayleigh: 2.6,
      mieCoefficient: 0.016,
      mieDirectionalG: 0.88,
      cloudCoverage: 0.44,
      cloudDensity: 0.48,
      exposure: 0.68,
      sunIntensity: 2.4,
      fogEnabled: true,
      fogDensity: 0.011,
      fogColorAuto: true,
      fogColor: '#e9b084',
      groundExtension: true,
    },
  },
  {
    id: 'amanecer',
    label: 'Amanecer',
    shortDesc: 'Luz suave de mañana con bruma fresca',
    suggestedElevationDeg: 16,
    suggestedAzimuthDeg: 75,
    config: {
      ...DEFAULT_ENVIRONMENT_CONFIG,
      preset: 'amanecer',
      turbidity: 5.5,
      rayleigh: 2.1,
      mieCoefficient: 0.012,
      mieDirectionalG: 0.84,
      cloudCoverage: 0.32,
      cloudDensity: 0.36,
      exposure: 0.72,
      sunIntensity: 2.0,
      fogEnabled: true,
      fogDensity: 0.0135,
      fogColorAuto: true,
      fogColor: '#d9c6cf',
      groundExtension: true,
    },
  },
  {
    id: 'nublado',
    label: 'Nublado',
    shortDesc: 'Cielo cubierto, luz difusa y niebla suave',
    suggestedElevationDeg: 40,
    suggestedAzimuthDeg: 20,
    config: {
      ...DEFAULT_ENVIRONMENT_CONFIG,
      preset: 'nublado',
      turbidity: 6.2,
      rayleigh: 0.85,
      mieCoefficient: 0.012,
      mieDirectionalG: 0.74,
      cloudCoverage: 0.86,
      cloudDensity: 0.76,
      exposure: 0.68,
      sunIntensity: 1.05,
      fogEnabled: true,
      fogDensity: 0.0155,
      fogColorAuto: true,
      fogColor: '#b7c4d1',
      groundExtension: true,
    },
  },
  {
    id: 'noche',
    label: 'Noche',
    shortDesc: 'Cielo estrellado con luz lunar fría',
    suggestedElevationDeg: 36,
    suggestedAzimuthDeg: 315,
    config: {
      ...DEFAULT_ENVIRONMENT_CONFIG,
      preset: 'noche',
      turbidity: 1.4,
      rayleigh: 0.25,
      mieCoefficient: 0.003,
      mieDirectionalG: 0.76,
      cloudCoverage: 0.22,
      cloudDensity: 0.32,
      exposure: 0.76,
      sunIntensity: 0.95,
      fogEnabled: true,
      fogDensity: 0.014,
      fogColorAuto: true,
      fogColor: '#0e1729',
      groundExtension: true,
    },
  },
  {
    id: 'estudio',
    label: 'Estudio CAD',
    shortDesc: 'Fondo sólido neutro sin cielo ni niebla',
    config: {
      ...DEFAULT_ENVIRONMENT_CONFIG,
      skyEnabled: false,
      preset: 'estudio',
      exposure: 1.0,
      sunIntensity: 1.0,
      fogEnabled: false,
      fogDensity: 0.008,
      fogColorAuto: true,
      fogColor: '#1c1c22',
      groundExtension: false,
    },
  },
];

const VALID_PRESETS = new Set<SkyPresetId>([
  'dia',
  'atardecer',
  'amanecer',
  'nublado',
  'noche',
  'estudio',
]);

const VALID_WEATHER_EFFECTS = new Set<WeatherEffectKind>([
  'none',
  'rain',
  'snow',
]);

function clampNum(v: unknown, fallback: number, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, v));
}

function normalizeHexColor(v: unknown, fallback: string): string {
  if (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim())) {
    return v.trim().toLowerCase();
  }
  return fallback;
}

export function normalizeEnvironmentConfig(
  input?: Partial<SceneEnvironmentConfig> | null
): SceneEnvironmentConfig {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_ENVIRONMENT_CONFIG };
  }
  const preset: SkyPresetId = VALID_PRESETS.has(input.preset as SkyPresetId)
    ? (input.preset as SkyPresetId)
    : DEFAULT_ENVIRONMENT_CONFIG.preset;
  const presetDefaults =
    SKY_PRESETS.find((p) => p.id === preset)?.config ?? DEFAULT_ENVIRONMENT_CONFIG;

  return {
    skyEnabled:
      typeof input.skyEnabled === 'boolean'
        ? input.skyEnabled
        : presetDefaults.skyEnabled,
    preset,
    turbidity: clampNum(input.turbidity, presetDefaults.turbidity, 0.5, 20),
    rayleigh: clampNum(input.rayleigh, presetDefaults.rayleigh, 0.05, 4),
    mieCoefficient: clampNum(
      input.mieCoefficient,
      presetDefaults.mieCoefficient,
      0.0005,
      0.05
    ),
    mieDirectionalG: clampNum(
      input.mieDirectionalG,
      presetDefaults.mieDirectionalG,
      0.4,
      0.99
    ),
    cloudCoverage: clampNum(
      input.cloudCoverage,
      presetDefaults.cloudCoverage,
      0,
      1
    ),
    cloudDensity: clampNum(
      input.cloudDensity,
      presetDefaults.cloudDensity,
      0,
      1
    ),
    exposure: clampNum(input.exposure, presetDefaults.exposure, 0.4, 1.6),
    sunIntensity: clampNum(
      input.sunIntensity,
      presetDefaults.sunIntensity,
      0,
      3.5
    ),
    fogEnabled:
      typeof input.fogEnabled === 'boolean'
        ? input.fogEnabled
        : presetDefaults.fogEnabled,
    fogDensity: clampNum(input.fogDensity, presetDefaults.fogDensity, 0, 0.08),
    fogColorAuto:
      typeof input.fogColorAuto === 'boolean'
        ? input.fogColorAuto
        : presetDefaults.fogColorAuto,
    fogColor: normalizeHexColor(input.fogColor, presetDefaults.fogColor),
    groundExtension:
      typeof input.groundExtension === 'boolean'
        ? input.groundExtension
        : presetDefaults.groundExtension,
    weatherEffect: VALID_WEATHER_EFFECTS.has(
      input.weatherEffect as WeatherEffectKind
    )
      ? (input.weatherEffect as WeatherEffectKind)
      : presetDefaults.weatherEffect,
    weatherIntensity: clampNum(
      input.weatherIntensity,
      presetDefaults.weatherIntensity,
      0.05,
      1
    ),
    weatherWind: clampNum(input.weatherWind, presetDefaults.weatherWind, -1, 1),
    volumetricFogEnabled:
      typeof input.volumetricFogEnabled === 'boolean'
        ? input.volumetricFogEnabled
        : presetDefaults.volumetricFogEnabled,
    volumetricFogIntensity: clampNum(
      input.volumetricFogIntensity,
      presetDefaults.volumetricFogIntensity,
      0.05,
      1
    ),
    volumetricFogHeight: clampNum(
      input.volumetricFogHeight,
      presetDefaults.volumetricFogHeight,
      1,
      18
    ),
  };
}

export function getSkyPresetDefinition(id: SkyPresetId): SkyPresetDefinition {
  return SKY_PRESETS.find((p) => p.id === id) ?? SKY_PRESETS[0];
}

export interface AtmosphereAppearance {
  sunLightColor: number;
  sunLightIntensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  hemiIntensity: number;
  ambientIntensity: number;
  fillD1Intensity: number;
  fillD2Intensity: number;
  fogColorHex: number;
  groundColorHex: number;
  envIntensity: number;
  starOpacity: number;
  shadowFloorOpacity: number;
}

const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _cC = new THREE.Color();

export function computeAtmosphereAppearance(
  env: SceneEnvironmentConfig,
  sunElevationDeg: number,
  theme: ThemeMode
): AtmosphereAppearance {
  const dark = theme === 'dark';

  if (!env.skyEnabled) {
    const bgHex = dark ? 0x1c1c22 : 0xeef2f6;
    const customFog = env.fogColorAuto
      ? bgHex
      : new THREE.Color(env.fogColor).getHex();
    return {
      sunLightColor: 0xfff7ed,
      sunLightIntensity: 0.9 * env.sunIntensity,
      hemiSkyColor: dark ? 0x94a3b8 : 0xe2e8f0,
      hemiGroundColor: dark ? 0x27272a : 0x94a3b8,
      hemiIntensity: 0.35,
      ambientIntensity: 0.8,
      fillD1Intensity: 1.1,
      fillD2Intensity: 0.4,
      fogColorHex: customFog,
      groundColorHex: dark ? 0x27272f : 0xcbd5e1,
      envIntensity: 1.0,
      starOpacity: 0,
      shadowFloorOpacity: dark ? 0.42 : 0.28,
    };
  }

  if (env.preset === 'noche') {
    const weather = env.weatherEffect;
    const wInt = weather === 'none' ? 0 : env.weatherIntensity;
    const fogTint =
      weather === 'snow' ? 0x1a263a : weather === 'rain' ? 0x0b1220 : 0x0e172a;
    const customFog = env.fogColorAuto
      ? fogTint
      : new THREE.Color(env.fogColor).getHex();
    return {
      sunLightColor: weather === 'snow' ? 0xbdd7ff : 0x9ec5ff,
      sunLightIntensity:
        Math.max(0.16, env.sunIntensity * 0.42) * (1 - wInt * 0.18),
      hemiSkyColor: weather === 'snow' ? 0x4b6a9e : 0x3b5998,
      hemiGroundColor: 0x0b101b,
      hemiIntensity: 0.3 + wInt * 0.08,
      ambientIntensity: 0.12 + wInt * 0.04,
      fillD1Intensity: 0.06,
      fillD2Intensity: 0.1,
      fogColorHex: customFog,
      groundColorHex: weather === 'snow' ? 0x263244 : 0x161f30,
      envIntensity: 0.2,
      starOpacity: weather === 'none' ? 0.9 : Math.max(0, 0.9 * (1 - wInt * 0.9)),
      shadowFloorOpacity: 0.46,
    };
  }

  const elev = clampSunElevation(sunElevationDeg);
  // 0 = low golden sun (5 deg), 1 = high midday sun (48+ deg)
  const dayMix = Math.min(1, Math.max(0, (elev - 5) / 40));

  // Sun color shifts from warm golden-orange at horizon to crisp warm daylight overhead
  _cA.setHex(0xff8444);
  _cB.setHex(0xfff6e5);
  _cA.lerp(_cB, Math.pow(dayMix, 0.72));
  if (env.preset === 'nublado') {
    _cC.setHex(0xdce6f2);
    _cA.lerp(_cC, 0.45);
  }
  const sunLightColor = _cA.getHex();

  // Hemi sky/ground colors
  _cA.setHex(0xfdba74);
  _cB.setHex(0x8ecdf8);
  _cA.lerp(_cB, dayMix);
  if (env.preset === 'nublado') {
    _cC.setHex(0xb4c2d1);
    _cA.lerp(_cC, 0.65);
  }
  const hemiSkyColor = _cA.getHex();

  _cA.setHex(0x4b382a);
  _cB.setHex(0x7c7b72);
  _cA.lerp(_cB, dayMix);
  const hemiGroundColor = _cA.getHex();

  // Fog / horizon color auto-matched to elevation + overcast/sunset
  _cA.setHex(0xe8a87c);
  _cB.setHex(0xc4dcf0);
  _cA.lerp(_cB, Math.pow(dayMix, 0.75));
  if (env.preset === 'nublado') {
    _cC.setHex(0xb9c5d1);
    _cA.lerp(_cC, 0.7);
  } else if (env.turbidity > 5) {
    _cC.setHex(0xe6be9a);
    const turbBlend = Math.min(0.4, (env.turbidity - 5) * 0.04);
    _cA.lerp(_cC, turbBlend);
  }
  const autoFogHex = _cA.getHex();
  const fogColorHex = env.fogColorAuto
    ? autoFogHex
    : new THREE.Color(env.fogColor).getHex();

  // Horizon terrain color: natural matte architectural earth/sage-slate
  _cA.setHex(0x6d6154);
  _cB.setHex(0x8f998a);
  _cA.lerp(_cB, dayMix);
  if (env.preset === 'nublado') {
    _cC.setHex(0x7d8882);
    _cA.lerp(_cC, 0.5);
  }
  const groundColorHex = _cA.getHex();

  const weather = env.weatherEffect;
  const wInt = weather === 'none' ? 0 : env.weatherIntensity;
  const rainOvercast = weather === 'rain' ? wInt * 0.42 : 0;
  const snowOvercast = weather === 'snow' ? wInt * 0.3 : 0;

  let finalSunColor = sunLightColor;
  let finalHemiSky = hemiSkyColor;
  let finalFogHex = fogColorHex;
  if (rainOvercast > 0) {
    _cA.setHex(finalSunColor);
    _cC.setHex(0xb8c7d9);
    _cA.lerp(_cC, rainOvercast);
    finalSunColor = _cA.getHex();
    _cA.setHex(finalHemiSky);
    _cC.setHex(0x8899ad);
    _cA.lerp(_cC, rainOvercast * 0.85);
    finalHemiSky = _cA.getHex();
    if (env.fogColorAuto) {
      _cA.setHex(finalFogHex);
      _cC.setHex(0x8c9cae);
      _cA.lerp(_cC, rainOvercast * 0.9);
      finalFogHex = _cA.getHex();
    }
  } else if (snowOvercast > 0) {
    _cA.setHex(finalSunColor);
    _cC.setHex(0xeaf2fc);
    _cA.lerp(_cC, snowOvercast);
    finalSunColor = _cA.getHex();
    _cA.setHex(finalHemiSky);
    _cC.setHex(0xc8d8ea);
    _cA.lerp(_cC, snowOvercast * 0.75);
    finalHemiSky = _cA.getHex();
    if (env.fogColorAuto) {
      _cA.setHex(finalFogHex);
      _cC.setHex(0xd6e2ef);
      _cA.lerp(_cC, snowOvercast * 0.85);
      finalFogHex = _cA.getHex();
    }
  }

  const cloudDamp = 1 - Math.max(0, env.cloudCoverage - 0.5) * 0.45;
  const weatherSunDamp =
    weather === 'rain'
      ? 1 - wInt * 0.34
      : weather === 'snow'
      ? 1 - wInt * 0.2
      : 1;
  const sunLightIntensity =
    env.sunIntensity * (0.65 + 0.45 * dayMix) * cloudDamp * weatherSunDamp;
  const hemiIntensity =
    (env.preset === 'nublado' ? 0.98 : 0.68 + 0.28 * dayMix) + wInt * 0.14;

  return {
    sunLightColor: finalSunColor,
    sunLightIntensity,
    hemiSkyColor: finalHemiSky,
    hemiGroundColor,
    hemiIntensity,
    ambientIntensity: 0.2 + wInt * 0.06,
    fillD1Intensity: 0.12,
    fillD2Intensity: 0.25,
    fogColorHex: finalFogHex,
    groundColorHex,
    envIntensity: (0.55 + 0.35 * dayMix) * (1 - rainOvercast * 0.25),
    starOpacity: 0,
    shadowFloorOpacity: (0.26 + (1 - dayMix) * 0.08) * (1 - wInt * 0.22),
  };
}

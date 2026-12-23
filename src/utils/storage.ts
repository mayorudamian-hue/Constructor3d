import { DEFAULT_SHORTCUTS } from '../constants/shortcuts';
import type {
  DefaultMeasureUnit,
  MeasureUnit,
  PlaySoundSettings,
  SerializedScene,
  ShortcutMap,
  SoundAmbiencePreset,
  ThemeMode,
  TransformGizmoMode,
} from '../types/scene';

function validarSingleScene(j: unknown): j is SerializedScene {
  if (!j || typeof j !== 'object') return false;
  const obj = j as Record<string, unknown>;
  if (!obj.dim || !obj.objs || !Array.isArray(obj.objs) || obj.objs.length > 1000) {
    return false;
  }
  const vec = (o: unknown) => {
    if (!o || typeof o !== 'object') return false;
    const v = o as Record<string, unknown>;
    return ['x', 'y', 'z'].every(
      (k) => typeof v[k] === 'number' && Number.isFinite(v[k])
    );
  };
  const dim = obj.dim as Record<string, unknown>;
  if (
    !['x', 'y', 'z'].every(
      (k) =>
        typeof dim[k] === 'number' &&
        Number.isFinite(dim[k]) &&
        (dim[k] as number) >= 0.1 &&
        (dim[k] as number) <= 1000
    )
  ) {
    return false;
  }
  if (obj.mediciones !== undefined) {
    if (
      !Array.isArray(obj.mediciones) ||
      obj.mediciones.length > 200 ||
      !obj.mediciones.every((m) => {
        if (!m || typeof m !== 'object') return false;
        const mm = m as Record<string, unknown>;
        if (!vec(mm.a) || !vec(mm.b)) return false;
        if (mm.c !== undefined && !vec(mm.c)) return false;
        return true;
      })
    ) {
      return false;
    }
  }
  if (obj.notas !== undefined) {
    if (
      !Array.isArray(obj.notas) ||
      obj.notas.length > 200 ||
      !obj.notas.every((n) => {
        if (!n || typeof n !== 'object') return false;
        const nn = n as Record<string, unknown>;
        return (
          typeof nn.targetObjIdx === 'number' &&
          Number.isInteger(nn.targetObjIdx) &&
          typeof nn.text === 'string' &&
          vec(nn.anchor) &&
          vec(nn.offset) &&
          (nn.minimized === undefined || typeof nn.minimized === 'boolean')
        );
      })
    ) {
      return false;
    }
  }
  if (obj.shadowDef !== undefined && typeof obj.shadowDef !== 'boolean') {
    return false;
  }
  if (
    obj.sunElevationDeg !== undefined &&
    (typeof obj.sunElevationDeg !== 'number' ||
      !Number.isFinite(obj.sunElevationDeg) ||
      obj.sunElevationDeg < 1 ||
      obj.sunElevationDeg > 90)
  ) {
    return false;
  }
  if (
    obj.sunAzimuthDeg !== undefined &&
    (typeof obj.sunAzimuthDeg !== 'number' ||
      !Number.isFinite(obj.sunAzimuthDeg) ||
      obj.sunAzimuthDeg < -360 ||
      obj.sunAzimuthDeg > 360)
  ) {
    return false;
  }
  if (obj.showSunGuide !== undefined && typeof obj.showSunGuide !== 'boolean') {
    return false;
  }
  if (obj.environment !== undefined) {
    if (!obj.environment || typeof obj.environment !== 'object') {
      return false;
    }
    const env = obj.environment as Record<string, unknown>;
    if (
      env.preset !== undefined &&
      !['dia', 'atardecer', 'amanecer', 'nublado', 'noche', 'estudio'].includes(
        String(env.preset)
      )
    ) {
      return false;
    }
    if (env.skyEnabled !== undefined && typeof env.skyEnabled !== 'boolean') {
      return false;
    }
    if (env.fogEnabled !== undefined && typeof env.fogEnabled !== 'boolean') {
      return false;
    }
  }
  if (obj.playSpawn !== undefined && obj.playSpawn !== null) {
    if (!vec(obj.playSpawn)) return false;
    const ps = obj.playSpawn as Record<string, unknown>;
    if (
      ps.yaw !== undefined &&
      (typeof ps.yaw !== 'number' || !Number.isFinite(ps.yaw))
    ) {
      return false;
    }
  }
  if (obj.playGoal !== undefined && obj.playGoal !== null) {
    if (!vec(obj.playGoal)) return false;
    const pg = obj.playGoal as Record<string, unknown>;
    if (
      pg.yaw !== undefined &&
      (typeof pg.yaw !== 'number' || !Number.isFinite(pg.yaw))
    ) {
      return false;
    }
  }
  if (obj.playMaxLives !== undefined) {
    if (
      typeof obj.playMaxLives !== 'number' ||
      !Number.isInteger(obj.playMaxLives) ||
      obj.playMaxLives < 1 ||
      obj.playMaxLives > 5
    ) {
      return false;
    }
  }
  if (obj.playAvatar !== undefined) {
    if (!obj.playAvatar || typeof obj.playAvatar !== 'object') return false;
    const pa = obj.playAvatar as Record<string, unknown>;
    const validPresets = ['explorer', 'robot', 'knight', 'astronaut', 'casual', 'custom'];
    if (typeof pa.preset !== 'string' || !validPresets.includes(pa.preset)) {
      return false;
    }
    if (
      typeof pa.primaryColor !== 'string' ||
      pa.primaryColor.length > 32 ||
      typeof pa.secondaryColor !== 'string' ||
      pa.secondaryColor.length > 32
    ) {
      return false;
    }
    if (
      pa.customMeshId !== undefined &&
      pa.customMeshId !== null &&
      (typeof pa.customMeshId !== 'string' || pa.customMeshId.length > 64)
    ) {
      return false;
    }
    if (
      pa.customName !== undefined &&
      pa.customName !== null &&
      (typeof pa.customName !== 'string' || pa.customName.length > 128)
    ) {
      return false;
    }
    if (
      pa.customYawDeg !== undefined &&
      pa.customYawDeg !== 0 &&
      pa.customYawDeg !== 90 &&
      pa.customYawDeg !== 180 &&
      pa.customYawDeg !== 270
    ) {
      return false;
    }
    if (
      pa.customAnim !== undefined &&
      pa.customAnim !== 'walk' &&
      pa.customAnim !== 'bob'
    ) {
      return false;
    }
  }
  if (obj.playCheckpoints !== undefined) {
    if (
      !Array.isArray(obj.playCheckpoints) ||
      obj.playCheckpoints.length > 50 ||
      !obj.playCheckpoints.every((cp) => {
        if (!cp || typeof cp !== 'object') return false;
        const c = cp as Record<string, unknown>;
        return (
          typeof c.id === 'string' &&
          typeof c.name === 'string' &&
          vec(c) &&
          (c.yaw === undefined ||
            (typeof c.yaw === 'number' && Number.isFinite(c.yaw)))
        );
      })
    ) {
      return false;
    }
  }
  if (obj.playHud !== undefined) {
    if (!obj.playHud || typeof obj.playHud !== 'object') return false;
    const ph = obj.playHud as Record<string, unknown>;
    if (
      ph.variables !== undefined &&
      (!Array.isArray(ph.variables) || ph.variables.length > 12)
    ) {
      return false;
    }
    if (
      ph.quests !== undefined &&
      (!Array.isArray(ph.quests) || ph.quests.length > 16)
    ) {
      return false;
    }
  }
  return obj.objs.every((raw) => {
    if (!raw || typeof raw !== 'object') return false;
    const o = raw as Record<string, unknown>;
    if (typeof o.tipo !== 'string' || !vec(o.p) || !vec(o.d)) return false;
    const d = o.d as { x: number; y: number; z: number };
    if (d.x <= 0 || d.y <= 0 || d.z <= 0) return false;
    if (o.base) {
      if (!vec(o.base)) return false;
      const b = o.base as { x: number; y: number; z: number };
      if (b.x <= 0 || b.y <= 0 || b.z <= 0) return false;
    }
    if (o.pts !== undefined && o.pts !== null) {
      if (
        !Array.isArray(o.pts) ||
        !o.pts.every(
          (p) =>
            Array.isArray(p) &&
            p.length >= 2 &&
            p.every((v) => typeof v === 'number' && Number.isFinite(v))
        )
      ) {
        return false;
      }
    }
    if (o.txt !== undefined && o.txt !== null && typeof o.txt !== 'object') return false;
    if (o.tex !== undefined && o.tex !== null && typeof o.tex !== 'object') return false;
    if (
      o.opacity !== undefined &&
      (typeof o.opacity !== 'number' ||
        !Number.isFinite(o.opacity) ||
        o.opacity < 0 ||
        o.opacity > 1)
    ) {
      return false;
    }
    if (
      o.id !== undefined &&
      (typeof o.id !== 'string' || o.id.length > 80)
    ) {
      return false;
    }
    if (
      o.isTriggerZone !== undefined &&
      typeof o.isTriggerZone !== 'boolean'
    ) {
      return false;
    }
    if (
      o.triggers !== undefined &&
      (!Array.isArray(o.triggers) || o.triggers.length > 20)
    ) {
      return false;
    }
    if (
      o.motion !== undefined &&
      o.motion !== null &&
      typeof o.motion !== 'object'
    ) {
      return false;
    }
    if (
      o.collectible !== undefined &&
      o.collectible !== null &&
      typeof o.collectible !== 'object'
    ) {
      return false;
    }
    if (
      o.shininess !== undefined &&
      (typeof o.shininess !== 'number' ||
        !Number.isFinite(o.shininess) ||
        o.shininess < 0 ||
        o.shininess > 100)
    ) {
      return false;
    }
    if (
      o.specularColor !== undefined &&
      (typeof o.specularColor !== 'string' || o.specularColor.length > 32)
    ) {
      return false;
    }
    if (o.pbr !== undefined && o.pbr !== null) {
      if (typeof o.pbr !== 'object') return false;
      const p = o.pbr as Record<string, unknown>;
      const validPbrPresets = ['skin', 'metal', 'wood', 'stone', 'plastic', 'fabric'];
      if (
        p.preset !== undefined &&
        p.preset !== null &&
        (typeof p.preset !== 'string' || !validPbrPresets.includes(p.preset))
      ) {
        return false;
      }
      const numCheck = (v: unknown, min: number, max: number) =>
        v === undefined ||
        (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max);
      if (
        !numCheck(p.metalness, 0, 1) ||
        !numCheck(p.roughness, 0, 1) ||
        !numCheck(p.normalScale, 0, 3) ||
        !numCheck(p.repeat, 0.1, 20) ||
        !numCheck(p.sheen, 0, 1) ||
        !numCheck(p.clearcoat, 0, 1)
      ) {
        return false;
      }
      for (const slot of [
        'albedoMap',
        'normalMap',
        'roughnessMap',
        'metalnessMap',
        'aoMap',
        'skinTone',
        'sheenColor',
      ]) {
        if (
          p[slot] !== undefined &&
          p[slot] !== null &&
          (typeof p[slot] !== 'string' || (p[slot] as string).length > 64)
        ) {
          return false;
        }
      }
    }
    if (o.showDims !== undefined && typeof o.showDims !== 'boolean') {
      return false;
    }
    if (o.castShadow !== undefined && typeof o.castShadow !== 'boolean') {
      return false;
    }
    if (o.showSunRay !== undefined && typeof o.showSunRay !== 'boolean') {
      return false;
    }
    return true;
  });
}

export function validarEscena(j: unknown): j is SerializedScene {
  if (!validarSingleScene(j)) return false;
  const obj = j as unknown as Record<string, unknown>;
  if (obj.mode !== undefined && obj.mode !== '2d' && obj.mode !== '3d') {
    return false;
  }
  if (
    obj.orientation !== undefined &&
    obj.orientation !== 'portrait' &&
    obj.orientation !== 'landscape'
  ) {
    return false;
  }
  if (
    obj.activeSheetIndex !== undefined &&
    (typeof obj.activeSheetIndex !== 'number' ||
      !Number.isInteger(obj.activeSheetIndex) ||
      obj.activeSheetIndex < 0)
  ) {
    return false;
  }
  if (obj.sheets !== undefined) {
    if (
      !Array.isArray(obj.sheets) ||
      obj.sheets.length > 30 ||
      !obj.sheets.every((s) => {
        if (!s || typeof s !== 'object') return false;
        const sh = s as Record<string, unknown>;
        return (
          typeof sh.id === 'string' &&
          typeof sh.name === 'string' &&
          (sh.orientation === 'portrait' || sh.orientation === 'landscape') &&
          validarSingleScene(sh.scene)
        );
      })
    ) {
      return false;
    }
  }
  if (
    obj.activeLevelIndex !== undefined &&
    (typeof obj.activeLevelIndex !== 'number' ||
      !Number.isInteger(obj.activeLevelIndex) ||
      obj.activeLevelIndex < 0)
  ) {
    return false;
  }
  if (obj.levels !== undefined) {
    if (
      !Array.isArray(obj.levels) ||
      obj.levels.length > 30 ||
      !obj.levels.every((lv) => {
        if (!lv || typeof lv !== 'object') return false;
        const l = lv as Record<string, unknown>;
        return (
          typeof l.id === 'string' &&
          typeof l.name === 'string' &&
          validarSingleScene(l.scene)
        );
      })
    ) {
      return false;
    }
  }
  if (obj.keyframes !== undefined) {
    const vec = (o: unknown) => {
      if (!o || typeof o !== 'object') return false;
      const v = o as Record<string, unknown>;
      return ['x', 'y', 'z'].every(
        (k) => typeof v[k] === 'number' && Number.isFinite(v[k])
      );
    };
    if (
      !Array.isArray(obj.keyframes) ||
      obj.keyframes.length > 12 ||
      !obj.keyframes.every((kf) => {
        if (!kf || typeof kf !== 'object') return false;
        const k = kf as Record<string, unknown>;
        return (
          typeof k.id === 'string' &&
          typeof k.label === 'string' &&
          vec(k.position) &&
          vec(k.target)
        );
      })
    ) {
      return false;
    }
  }
  return true;
}

let cachedDb: IDBDatabase | null = null;

function openAutoDB(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    if (cachedDb) return res(cachedDb);
    try {
      const r = indexedDB.open('constructor3d', 1);
      r.onupgradeneeded = () => {
        if (!r.result.objectStoreNames.contains('a')) {
          r.result.createObjectStore('a');
        }
      };
      r.onsuccess = () => {
        cachedDb = r.result;
        res(r.result);
      };
      r.onerror = () => rej(r.error);
    } catch (e) {
      rej(e);
    }
  });
}

export interface AutoSaveRecord {
  t: number;
  j: string;
}

export async function autoPut(v: AutoSaveRecord): Promise<void> {
  try {
    const d = await openAutoDB();
    d.transaction('a', 'readwrite').objectStore('a').put(v, 'escena');
  } catch {
    // Ignore IndexedDB quota/privacy errors
  }
}

export async function autoGet(): Promise<AutoSaveRecord | null> {
  try {
    const d = await openAutoDB();
    return await new Promise((res) => {
      const q = d.transaction('a').objectStore('a').get('escena');
      q.onsuccess = () => res((q.result as AutoSaveRecord) || null);
      q.onerror = () => res(null);
    });
  } catch {
    return null;
  }
}

export async function autoDel(): Promise<void> {
  try {
    const d = await openAutoDB();
    d.transaction('a', 'readwrite').objectStore('a').delete('escena');
  } catch {
    // Ignore
  }
}

const THEME_KEY = 'constructor3d_theme';
const SHORTCUTS_KEY = 'constructor3d_shortcuts';
const MEASURE_UNIT_KEY = 'constructor3d_measure_unit';
const DEFAULT_MEASURE_UNIT_KEY = 'constructor3d_default_measure_unit';
const MARKER_SCALE_2D_KEY = 'constructor3d_marker_scale_2d';
const TRANSFORM_GIZMO_ENABLED_KEY = 'constructor3d_transform_gizmo_enabled';
const TRANSFORM_GIZMO_MODE_KEY = 'constructor3d_transform_gizmo_mode';
const SOUND_SETTINGS_KEY = 'constructor3d_sound_settings';

export const DEFAULT_SOUND_SETTINGS: PlaySoundSettings = {
  enabled: true,
  masterVolume: 0.78,
  sfxVolume: 0.88,
  ambienceVolume: 0.55,
  ambiencePreset: 'auto',
};

export function loadLocalSoundSettings(): PlaySoundSettings {
  try {
    const raw = localStorage.getItem(SOUND_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SOUND_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<PlaySoundSettings>;
    const validPresets = new Set<SoundAmbiencePreset>([
      'auto',
      'brisa',
      'noche',
      'caverna',
      'estudio',
      'off',
    ]);
    const clamp01 = (v: unknown, fb: number) =>
      typeof v === 'number' && Number.isFinite(v)
        ? Math.min(1, Math.max(0, v))
        : fb;
    return {
      enabled: parsed.enabled !== false,
      masterVolume: clamp01(parsed.masterVolume, DEFAULT_SOUND_SETTINGS.masterVolume),
      sfxVolume: clamp01(parsed.sfxVolume, DEFAULT_SOUND_SETTINGS.sfxVolume),
      ambienceVolume: clamp01(parsed.ambienceVolume, DEFAULT_SOUND_SETTINGS.ambienceVolume),
      ambiencePreset: validPresets.has(parsed.ambiencePreset as SoundAmbiencePreset)
        ? (parsed.ambiencePreset as SoundAmbiencePreset)
        : 'auto',
    };
  } catch {
    return { ...DEFAULT_SOUND_SETTINGS };
  }
}

export function saveLocalSoundSettings(settings: PlaySoundSettings): void {
  try {
    localStorage.setItem(SOUND_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function loadLocalTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveLocalTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadLocalDefaultMeasureUnit(): DefaultMeasureUnit {
  try {
    const saved = localStorage.getItem(DEFAULT_MEASURE_UNIT_KEY);
    if (saved === 'mm' || saved === 'cm' || saved === 'm') return saved;
    return 'm';
  } catch {
    return 'm';
  }
}

export function saveLocalDefaultMeasureUnit(unit: DefaultMeasureUnit): void {
  try {
    localStorage.setItem(DEFAULT_MEASURE_UNIT_KEY, unit);
  } catch {
    // Ignore
  }
}

export function loadLocalMeasureUnit(): MeasureUnit {
  try {
    const saved = localStorage.getItem(MEASURE_UNIT_KEY);
    if (saved === 'mm' || saved === 'cm' || saved === 'ambos' || saved === 'm') return saved;
    return loadLocalDefaultMeasureUnit();
  } catch {
    return loadLocalDefaultMeasureUnit();
  }
}

export function saveLocalMeasureUnit(unit: MeasureUnit): void {
  try {
    localStorage.setItem(MEASURE_UNIT_KEY, unit);
  } catch {
    // Ignore
  }
}

export function loadLocalShortcuts(): ShortcutMap {
  try {
    const raw = localStorage.getItem(SHORTCUTS_KEY);
    if (!raw) return { ...DEFAULT_SHORTCUTS };
    const parsed = JSON.parse(raw) as Partial<ShortcutMap>;
    return { ...DEFAULT_SHORTCUTS, ...parsed };
  } catch {
    return { ...DEFAULT_SHORTCUTS };
  }
}

export function saveLocalShortcuts(shortcuts: ShortcutMap): void {
  try {
    localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(shortcuts));
  } catch {
    // Ignore
  }
}

export function loadLocalMarkerScale2D(): number {
  try {
    const raw = localStorage.getItem(MARKER_SCALE_2D_KEY);
    if (!raw) return 1;
    const v = Number(raw);
    if (!Number.isFinite(v)) return 1;
    return Math.min(3, Math.max(0.3, v));
  } catch {
    return 1;
  }
}

export function saveLocalMarkerScale2D(scale: number): void {
  try {
    const clamped = Math.min(3, Math.max(0.3, scale));
    localStorage.setItem(MARKER_SCALE_2D_KEY, String(clamped));
  } catch {
    // Ignore
  }
}

export function loadLocalTransformGizmoEnabled(): boolean {
  try {
    const raw = localStorage.getItem(TRANSFORM_GIZMO_ENABLED_KEY);
    if (raw === '0' || raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function saveLocalTransformGizmoEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(TRANSFORM_GIZMO_ENABLED_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore
  }
}

export function loadLocalTransformGizmoMode(): TransformGizmoMode {
  try {
    const raw = localStorage.getItem(TRANSFORM_GIZMO_MODE_KEY);
    if (
      raw === 'all' ||
      raw === 'translate' ||
      raw === 'rotate' ||
      raw === 'scale'
    ) {
      return raw;
    }
    return 'all';
  } catch {
    return 'all';
  }
}

export function saveLocalTransformGizmoMode(mode: TransformGizmoMode): void {
  try {
    localStorage.setItem(TRANSFORM_GIZMO_MODE_KEY, mode);
  } catch {
    // Ignore
  }
}

import { DEFAULT_SHORTCUTS } from '../constants/shortcuts';
import type {
  DefaultMeasureUnit,
  MeasureUnit,
  SerializedScene,
  ShortcutMap,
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
        (dim[k] as number) <= 100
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

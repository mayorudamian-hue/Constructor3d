import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_SHORTCUTS } from '../constants/shortcuts';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CameraKeyframe,
  CloudSceneSummary,
  DefaultMeasureUnit,
  MeshLibEntry,
  SerializedScene,
  SerializedSceneObject,
  SheetOrientation,
  SheetSerialized,
  ShortcutMap,
  StickyNoteColor,
  StickyNoteSerialized,
  ThemeMode,
  WorkspaceMode,
} from '../types/scene';

const MAX_DOC_BYTES = 900_000;

function estimateBytes(data: unknown): number {
  return new TextEncoder().encode(JSON.stringify(data)).length;
}

function generateId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function sanitizePtsForFirestore(
  pts: [number, number][] | null
): { x: number; y: number }[] | null {
  if (!pts) return null;
  return pts.map(([x, y]) => ({ x, y }));
}

function restorePtsFromFirestore(
  pts: unknown
): [number, number][] | null {
  if (!Array.isArray(pts)) return null;
  return pts.map((p) => {
    if (Array.isArray(p)) return [Number(p[0]) || 0, Number(p[1]) || 0];
    const obj = p as { x?: number; y?: number };
    return [Number(obj?.x) || 0, Number(obj?.y) || 0];
  });
}

function serializeObjectForFirestore(o: SerializedSceneObject) {
  const opacity =
    typeof o.opacity === 'number' && Number.isFinite(o.opacity)
      ? Math.max(0.05, Math.min(1, o.opacity))
      : 1;
  const shininess =
    typeof o.shininess === 'number' && Number.isFinite(o.shininess)
      ? Math.max(0, Math.min(100, o.shininess))
      : 40;
  const specularColor =
    typeof o.specularColor === 'string' && o.specularColor
      ? o.specularColor.slice(0, 16)
      : '#ffffff';

  return {
    tipo: o.tipo,
    nombre: o.nombre,
    p: { x: o.p.x, y: o.p.y, z: o.p.z },
    d: { x: o.d.x, y: o.d.y, z: o.d.z },
    base: { x: o.base.x, y: o.base.y, z: o.base.z },
    gi: o.gi ?? 0,
    inc: o.inc ?? 0,
    roll: o.roll ?? 0,
    co: o.co || '#9ca3af',
    wf: !!o.wf,
    opacity,
    shininess,
    specularColor,
    showDims: !!o.showDims,
    lk: !!o.lk,
    col: !!o.col,
    pts: sanitizePtsForFirestore(o.pts ?? null),
    f0: o.f0 ?? null,
    sg: o.sg ?? 1,
    exacto: !!o.exacto,
    txt: o.txt ? { ...o.txt } : null,
    tex: o.tex ? { ...o.tex } : null,
    mesh: o.mesh ?? null,
    g: o.g ?? null,
  };
}

function restoreObjectFromFirestore(raw: Record<string, unknown>): SerializedSceneObject {
  const o = raw as unknown as SerializedSceneObject & {
    pts: unknown;
  };
  return {
    ...o,
    opacity:
      typeof o.opacity === 'number' && Number.isFinite(o.opacity)
        ? Math.max(0.05, Math.min(1, o.opacity))
        : 1,
    shininess:
      typeof o.shininess === 'number' && Number.isFinite(o.shininess)
        ? Math.max(0, Math.min(100, o.shininess))
        : 40,
    specularColor:
      typeof o.specularColor === 'string' && o.specularColor ? o.specularColor : '#ffffff',
    showDims: !!o.showDims,
    pts: restorePtsFromFirestore(o.pts),
    txt: o.txt ?? null,
    tex: o.tex ?? null,
    mesh: o.mesh ?? null,
    g: o.g ?? null,
  };
}

export interface CloudWorkspacePrefs {
  theme: ThemeMode;
  shortcuts: ShortcutMap;
  defaultMeasureUnit: DefaultMeasureUnit;
}

function parseDefaultMeasureUnit(
  raw: unknown,
  fallback: DefaultMeasureUnit = 'm'
): DefaultMeasureUnit {
  if (raw === 'mm' || raw === 'cm' || raw === 'm') return raw;
  return fallback;
}

export async function ensureUserWorkspace(
  uid: string,
  fallbackTheme: ThemeMode,
  fallbackShortcuts: ShortcutMap,
  fallbackDefaultUnit: DefaultMeasureUnit = 'm'
): Promise<CloudWorkspacePrefs> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const theme: ThemeMode = data.theme === 'light' ? 'light' : 'dark';
      const shortcuts: ShortcutMap = {
        ...DEFAULT_SHORTCUTS,
        ...(data.shortcuts && typeof data.shortcuts === 'object'
          ? (data.shortcuts as Partial<ShortcutMap>)
          : {}),
      };
      const defaultMeasureUnit = parseDefaultMeasureUnit(
        data.defaultMeasureUnit,
        fallbackDefaultUnit
      );
      return { theme, shortcuts, defaultMeasureUnit };
    }
    const cleanShortcuts: Record<string, string> = {};
    for (const [k, v] of Object.entries(fallbackShortcuts)) {
      if (typeof v === 'string') cleanShortcuts[k] = v;
    }
    await setDoc(ref, {
      ownerId: uid,
      theme: fallbackTheme,
      shortcuts: cleanShortcuts,
      defaultMeasureUnit: fallbackDefaultUnit,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      theme: fallbackTheme,
      shortcuts: { ...fallbackShortcuts },
      defaultMeasureUnit: fallbackDefaultUnit,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserPreferences(
  uid: string,
  prefs: Partial<CloudWorkspacePrefs>
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await ensureUserWorkspace(
        uid,
        prefs.theme ?? 'dark',
        prefs.shortcuts ?? DEFAULT_SHORTCUTS,
        prefs.defaultMeasureUnit ?? 'm'
      );
      return;
    }
    const patch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (prefs.theme) {
      patch.theme = prefs.theme;
    }
    if (prefs.defaultMeasureUnit) {
      patch.defaultMeasureUnit = prefs.defaultMeasureUnit;
    }
    if (prefs.shortcuts) {
      const cleanShortcuts: Record<string, string> = {};
      for (const [k, v] of Object.entries(prefs.shortcuts)) {
        if (typeof v === 'string') cleanShortcuts[k] = v;
      }
      patch.shortcuts = cleanShortcuts;
    }
    await updateDoc(ref, patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listCloudScenes(uid: string): Promise<CloudSceneSummary[]> {
  const path = `users/${uid}/scenes`;
  try {
    const q = query(
      collection(db, 'users', uid, 'scenes'),
      where('ownerId', '==', uid)
    );
    const snaps = await getDocs(q);
    const items: CloudSceneSummary[] = [];
    snaps.forEach((d) => {
      const data = d.data();
      const ts = data.updatedAt;
      const updatedMs =
        ts instanceof Timestamp
          ? ts.toMillis()
          : typeof ts?.toMillis === 'function'
          ? ts.toMillis()
          : Date.now();
      items.push({
        id: d.id,
        name: String(data.name || 'Escena sin nombre'),
        mode: data.mode === '2d' ? '2d' : '3d',
        sheetCount: Array.isArray(data.sheets) ? data.sheets.length : undefined,
        objectCount: Number(data.objectCount || 0),
        measureCount: Number(data.measureCount || 0),
        hasAssets: !!data.hasAssets,
        dim: (data.dim as { x: number; y: number; z: number }) || {
          x: 4,
          y: 3,
          z: 2.5,
        },
        updatedAt: updatedMs,
      });
    });
    items.sort((a, b) => b.updatedAt - a.updatedAt);
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudScene(
  uid: string,
  rawName: string,
  scene: SerializedScene,
  existingSceneId?: string | null
): Promise<string> {
  const sceneId = existingSceneId || generateId('scn');
  const cleanName = String(rawName || 'Escena sin título').trim().slice(0, 120) || 'Escena sin título';
  const scenePath = `users/${uid}/scenes/${sceneId}`;

  // Ensure parent user workspace doc exists (Master Gate requirement)
  await ensureUserWorkspace(uid, 'dark', DEFAULT_SHORTCUTS);

  const validColors = new Set<StickyNoteColor>(['amber', 'sky', 'emerald', 'rose', 'violet']);
  const sanitizeCore = (sc: SerializedScene) => {
    const objs = (sc.objs || []).slice(0, 500).map(serializeObjectForFirestore);
    const grupos = (sc.grupos || []).slice(0, 200).map((g) => ({
      id: g.id,
      nombre: String(g.nombre || 'Grupo'),
      lk: !!g.lk,
      gi: g.gi ?? 0,
      inc: g.inc ?? 0,
    }));
    const mediciones = (sc.mediciones || []).slice(0, 200).map((m) => ({
      ...(m.kind ? { kind: m.kind } : {}),
      a: { x: m.a.x, y: m.a.y, z: m.a.z },
      b: { x: m.b.x, y: m.b.y, z: m.b.z },
      ...(m.c ? { c: { x: m.c.x, y: m.c.y, z: m.c.z } } : {}),
    }));
    const notas: StickyNoteSerialized[] = (sc.notas || [])
      .slice(0, 200)
      .filter(
        (n) =>
          Number.isInteger(n.targetObjIdx) &&
          n.targetObjIdx >= 0 &&
          n.targetObjIdx < objs.length
      )
      .map((n) => ({
        id: String(n.id || generateId('note')).slice(0, 64),
        targetObjIdx: n.targetObjIdx,
        text: String(n.text || '').slice(0, 500),
        anchor: { x: Number(n.anchor.x) || 0, y: Number(n.anchor.y) || 0, z: Number(n.anchor.z) || 0 },
        offset: { x: Number(n.offset.x) || 0, y: Number(n.offset.y) || 0, z: Number(n.offset.z) || 0 },
        color: validColors.has(n.color) ? n.color : 'amber',
        ...(n.minimized ? { minimized: true } : {}),
      }));
    return {
      dim: {
        x: sc.dim.x,
        y: sc.dim.y,
        z: sc.dim.z,
      },
      colDef: !!sc.colDef,
      grupos,
      objs,
      mediciones,
      notas,
    };
  };

  const rootCore = sanitizeCore(scene);
  const firestoreObjs = rootCore.objs;
  const firestoreGrupos = rootCore.grupos;
  const firestoreMediciones = rootCore.mediciones;
  const firestoreNotas = rootCore.notas;
  const workspaceMode: WorkspaceMode = scene.mode === '2d' ? '2d' : '3d';
  const sheetOrientation: SheetOrientation =
    scene.orientation === 'landscape' ? 'landscape' : 'portrait';
  const firestoreSheets =
    workspaceMode === '2d' && Array.isArray(scene.sheets)
      ? scene.sheets.slice(0, 30).map((sh, idx) => ({
          id: String(sh.id || `sheet_${idx + 1}`).slice(0, 64),
          name: String(sh.name || `Hoja ${idx + 1}`).slice(0, 64),
          orientation: (sh.orientation === 'landscape' ? 'landscape' : 'portrait') as SheetOrientation,
          scene: sanitizeCore(sh.scene),
        }))
      : null;

  const assetEntries: {
    id: string;
    assetKey: string;
    kind: 'image' | 'mesh';
    payload: Record<string, unknown>;
  }[] = [];

  if (scene.imagenes) {
    for (const [key, img] of Object.entries(scene.imagenes)) {
      assetEntries.push({
        id: `img_${key.replace(/[^a-zA-Z0-9_-]/g, '_')}`.slice(0, 120),
        assetKey: key,
        kind: 'image',
        payload: { src: img.src, name: img.name || 'imagen' },
      });
    }
  }

  if (scene.mallas) {
    for (const [key, mesh] of Object.entries(scene.mallas)) {
      const cleanTex: Record<string, { name: string; src: string }> = {};
      Object.entries(mesh.texturas || {}).forEach(([tk, tv]) => {
        if (tv.src) cleanTex[tk] = { name: tv.name, src: tv.src };
      });
      assetEntries.push({
        id: `mesh_${key.replace(/[^a-zA-Z0-9_-]/g, '_')}`.slice(0, 120),
        assetKey: key,
        kind: 'mesh',
        payload: {
          obj: mesh.obj,
          mtl: mesh.mtl || null,
          texturas: cleanTex,
        },
      });
    }
  }

  const firestoreKeyframes: CameraKeyframe[] = (scene.keyframes || [])
    .slice(0, 12)
    .filter(
      (kf) =>
        kf &&
        typeof kf.id === 'string' &&
        kf.position &&
        kf.target &&
        Number.isFinite(kf.position.x) &&
        Number.isFinite(kf.position.y) &&
        Number.isFinite(kf.position.z) &&
        Number.isFinite(kf.target.x) &&
        Number.isFinite(kf.target.y) &&
        Number.isFinite(kf.target.z)
    )
    .map((kf, idx) => ({
      id: String(kf.id).slice(0, 64),
      label: String(kf.label || `Vista ${idx + 1}`).slice(0, 64),
      position: { x: kf.position.x, y: kf.position.y, z: kf.position.z },
      target: { x: kf.target.x, y: kf.target.y, z: kf.target.z },
    }));

  const basePayload: Record<string, unknown> = {
    ownerId: uid,
    name: cleanName,
    version: 2,
    mode: workspaceMode,
    orientation: sheetOrientation,
    activeSheetIndex:
      workspaceMode === '2d'
        ? Math.max(0, Math.min(29, Number(scene.activeSheetIndex ?? 0) || 0))
        : 0,
    ...(firestoreSheets ? { sheets: firestoreSheets } : {}),
    dim: rootCore.dim,
    colDef: rootCore.colDef,
    grupos: firestoreGrupos,
    objs: firestoreObjs,
    mediciones: firestoreMediciones,
    notas: firestoreNotas,
    keyframes: firestoreKeyframes,
    objectCount: firestoreObjs.length,
    measureCount: firestoreMediciones.length,
    hasAssets: assetEntries.length > 0,
  };

  if (estimateBytes(basePayload) > MAX_DOC_BYTES) {
    throw new Error(
      'La geometría de la escena supera el límite de 1 MB por documento en la nube. Exportala como archivo .json local.'
    );
  }

  for (const asset of assetEntries) {
    if (estimateBytes(asset) > MAX_DOC_BYTES) {
      throw new Error(
        `El recurso «${asset.assetKey}» supera el límite de 1 MB de la nube. Guardá la escena como archivo .json local.`
      );
    }
  }

  try {
    const sceneRef = doc(db, 'users', uid, 'scenes', sceneId);
    const existingSnap = existingSceneId ? await getDoc(sceneRef) : null;
    const isUpdate = !!(existingSnap && existingSnap.exists());

    const batch = writeBatch(db);

    if (isUpdate) {
      batch.update(sceneRef, {
        name: basePayload.name,
        version: basePayload.version,
        mode: basePayload.mode,
        orientation: basePayload.orientation,
        activeSheetIndex: basePayload.activeSheetIndex,
        sheets: firestoreSheets ?? [],
        dim: basePayload.dim,
        colDef: basePayload.colDef,
        grupos: basePayload.grupos,
        objs: basePayload.objs,
        mediciones: basePayload.mediciones,
        notas: basePayload.notas,
        keyframes: firestoreKeyframes,
        objectCount: basePayload.objectCount,
        measureCount: basePayload.measureCount,
        hasAssets: basePayload.hasAssets,
        updatedAt: serverTimestamp(),
      });

      const oldAssetsSnap = await getDocs(
        query(
          collection(db, 'users', uid, 'scenes', sceneId, 'assets'),
          where('ownerId', '==', uid)
        )
      );
      const keepIds = new Set(assetEntries.map((a) => a.id));
      oldAssetsSnap.forEach((oldDoc) => {
        if (!keepIds.has(oldDoc.id)) {
          batch.delete(oldDoc.ref);
        }
      });
    } else {
      batch.set(sceneRef, {
        ...basePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const asset of assetEntries) {
      const assetRef = doc(db, 'users', uid, 'scenes', sceneId, 'assets', asset.id);
      const existingAsset = isUpdate ? await getDoc(assetRef) : null;
      if (existingAsset && existingAsset.exists()) {
        batch.update(assetRef, {
          assetKey: asset.assetKey,
          kind: asset.kind,
          payload: asset.payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(assetRef, {
          ownerId: uid,
          sceneId,
          assetKey: asset.assetKey,
          kind: asset.kind,
          payload: asset.payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
    return sceneId;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('supera el límite')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, scenePath);
  }
}

export async function loadCloudScene(
  uid: string,
  sceneId: string
): Promise<{ name: string; scene: SerializedScene }> {
  const scenePath = `users/${uid}/scenes/${sceneId}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'scenes', sceneId));
    if (!snap.exists()) {
      throw new Error('La escena solicitada ya no existe en la nube.');
    }
    const data = snap.data();

    const imagenes: Record<string, { src: string; name: string }> = {};
    const mallas: Record<string, MeshLibEntry> = {};

    if (data.hasAssets) {
      const assetsSnap = await getDocs(
        query(
          collection(db, 'users', uid, 'scenes', sceneId, 'assets'),
          where('ownerId', '==', uid)
        )
      );
      assetsSnap.forEach((aDoc) => {
        const aData = aDoc.data();
        const key = String(aData.assetKey || '');
        const payload = (aData.payload || {}) as Record<string, unknown>;
        if (aData.kind === 'image' && key) {
          imagenes[key] = {
            src: String(payload.src || ''),
            name: String(payload.name || 'imagen'),
          };
        } else if (aData.kind === 'mesh' && key) {
          const texMap: Record<string, { name: string; src: string; url: string | null }> = {};
          const rawTex = (payload.texturas || {}) as Record<
            string,
            { name?: string; src?: string }
          >;
          Object.entries(rawTex).forEach(([tk, tv]) => {
            if (tv?.src) {
              texMap[tk] = {
                name: String(tv.name || tk),
                src: tv.src,
                url: null,
              };
            }
          });
          mallas[key] = {
            obj: String(payload.obj || ''),
            mtl: payload.mtl ? String(payload.mtl) : null,
            texturas: texMap,
          };
        }
      });
    }

    const restoreCore = (rawCore: Record<string, unknown>): SerializedScene => ({
      v: 2,
      dim: (rawCore.dim as { x: number; y: number; z: number }) || {
        x: 4,
        y: 3,
        z: 2.5,
      },
      colDef: !!rawCore.colDef,
      mediciones: Array.isArray(rawCore.mediciones) ? rawCore.mediciones : [],
      notas: Array.isArray(rawCore.notas) ? rawCore.notas : [],
      grupos: Array.isArray(rawCore.grupos) ? rawCore.grupos : [],
      objs: Array.isArray(rawCore.objs)
        ? rawCore.objs.map((o) => restoreObjectFromFirestore(o as Record<string, unknown>))
        : [],
    });

    const loadedMode: WorkspaceMode = data.mode === '2d' ? '2d' : '3d';
    const loadedOrientation: SheetOrientation =
      data.orientation === 'landscape' ? 'landscape' : 'portrait';
    const loadedSheets: SheetSerialized[] | undefined =
      loadedMode === '2d' && Array.isArray(data.sheets) && data.sheets.length > 0
        ? data.sheets.map((rawSh, idx) => {
            const sh = (rawSh || {}) as Record<string, unknown>;
            const shOrient: SheetOrientation =
              sh.orientation === 'landscape' ? 'landscape' : 'portrait';
            return {
              id: String(sh.id || `sheet_${idx + 1}`),
              name: String(sh.name || `Hoja ${idx + 1}`),
              orientation: shOrient,
              scene: {
                ...restoreCore((sh.scene || {}) as Record<string, unknown>),
                imagenes,
                mallas,
              },
            };
          })
        : undefined;

    const scene: SerializedScene = {
      ...restoreCore(data),
      mode: loadedMode,
      orientation: loadedOrientation,
      activeSheetIndex:
        typeof data.activeSheetIndex === 'number' ? data.activeSheetIndex : 0,
      ...(loadedSheets ? { sheets: loadedSheets } : {}),
      ...(Array.isArray(data.keyframes) ? { keyframes: data.keyframes as CameraKeyframe[] } : {}),
      imagenes,
      mallas,
    };

    return {
      name: String(data.name || 'Escena'),
      scene,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('ya no existe')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, scenePath);
  }
}

export async function deleteCloudScene(
  uid: string,
  sceneId: string
): Promise<void> {
  const scenePath = `users/${uid}/scenes/${sceneId}`;
  try {
    const assetsSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'scenes', sceneId, 'assets'),
        where('ownerId', '==', uid)
      )
    );
    const batch = writeBatch(db);
    assetsSnap.forEach((aDoc) => batch.delete(aDoc.ref));
    batch.delete(doc(db, 'users', uid, 'scenes', sceneId));
    await batch.commit();
  } catch (error) {
    // Fallback single delete if batch fails on missing subcollection
    try {
      await deleteDoc(doc(db, 'users', uid, 'scenes', sceneId));
    } catch (innerErr) {
      handleFirestoreError(innerErr ?? error, OperationType.DELETE, scenePath);
    }
  }
}

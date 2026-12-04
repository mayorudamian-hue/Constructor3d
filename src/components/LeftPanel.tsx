import {
  ArrowLeftRight,
  BoxSelect,
  Camera,
  ChevronDown,
  ChevronRight,
  Copy,
  DraftingCompass,
  Eye,
  EyeOff,
  Footprints,
  FolderPlus,
  GitCommitHorizontal,
  Lock,
  Magnet,
  MapPin,
  MoveHorizontal,
  Plane,
  Ruler,
  Sparkles,
  Spline,
  StickyNote,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  CAMERA_HELP,
  PRIMITIVES_2D,
  PRIMITIVES_3D,
  SNAP_OPTIONS,
  SNAP_OPTIONS_2D,
} from '../constants/shapes';
import type {
  CameraMode,
  EngineSnapshot,
  MeasureUnit,
  ShapeType,
  SheetOrientation,
  TransformGizmoMode,
  Vec3,
  ViewPreset,
  WorkspaceDim,
} from '../types/scene';
import { fmt, num } from '../utils/math';
import {
  MAX_SUN_AZIMUTH_DEG,
  MAX_SUN_ELEVATION_DEG,
  MIN_SUN_AZIMUTH_DEG,
  MIN_SUN_ELEVATION_DEG,
} from '../utils/solarMath';

interface LeftPanelProps {
  snapshot: EngineSnapshot;
  onChangeDim: (axis: keyof WorkspaceDim, val: number) => void;
  onChangeSheetOrientation: (orientation: SheetOrientation) => void;
  onChangeMarkerScale2D: (scale: number) => void;
  onAddPrimitive: (t: ShapeType) => void;
  onAddPuntoCoords: (coords: Vec3) => void;
  onStartSegmentMode: () => void;
  onConnectMarkedPuntos: () => void;
  onAutocomplete: () => void;
  onImportObj: (files: FileList) => void;
  onSelectObject: (uid: number) => void;
  onSelectGroup: (gid: number) => void;
  onToggleMarked: (uid: number, checked: boolean) => void;
  onClearMarked: () => void;
  onToggleMarqueeMode: () => void;
  onGroupMarked: (name: string) => boolean;
  onDuplicateMarked: () => void;
  onDeleteMarked: () => void;
  onCameraMode: (m: CameraMode) => void;
  onWalkHere: () => void;
  onSetAllCollisions: (col: boolean) => void;
  onChangeSunElevation: (deg: number, commit?: boolean) => void;
  onChangeSunAzimuth: (deg: number, commit?: boolean) => void;
  onSetShowSunGuide: (show: boolean) => void;
  onSetAllShadows: (enabled: boolean) => void;
  onSetAllSunRays: (enabled: boolean) => void;
  onViewPreset: (v: ViewPreset) => void;
  onChangeSnap: (val: number) => void;
  onToggleVertexSnap: () => void;
  onSetTransformGizmoEnabled: (enabled: boolean) => void;
  onChangeTransformGizmoMode: (mode: TransformGizmoMode) => void;
  onChangeMeasureUnit: (unit: MeasureUnit) => void;
  onToggleMeasure: () => void;
  onToggleMeasureParallel: () => void;
  onToggleMeasureCota: () => void;
  onToggleMeasureAngle: () => void;
  onCancelMeasurePoint: () => void;
  onClearMeasures: () => void;
  onToggleNoteMode: () => void;
  onToggleNotesVisible: () => void;
  rightNotesOpen: boolean;
  onOpenNotesPanel: () => void;
  onCapturePng: () => void;
}

const SectionHeader: React.FC<{
  title: string;
  open: boolean;
  onToggle: () => void;
}> = ({ title, open, onToggle }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-expanded={open}
    className="w-full flex items-center gap-1.5 py-2 text-left text-[12.5px] font-semibold text-sky-700 dark:text-sky-400 hover:text-sky-600 dark:hover:text-sky-300 border-b border-zinc-200/70 dark:border-zinc-800/80"
  >
    {open ? (
      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
    ) : (
      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
    )}
    <span>{title}</span>
  </button>
);

export const LeftPanel: React.FC<LeftPanelProps> = ({
  snapshot,
  onChangeDim,
  onChangeSheetOrientation,
  onChangeMarkerScale2D,
  onAddPrimitive,
  onAddPuntoCoords,
  onStartSegmentMode,
  onConnectMarkedPuntos,
  onAutocomplete,
  onImportObj,
  onSelectObject,
  onSelectGroup,
  onToggleMarked,
  onClearMarked,
  onToggleMarqueeMode,
  onGroupMarked,
  onDuplicateMarked,
  onDeleteMarked,
  onCameraMode,
  onWalkHere,
  onSetAllCollisions,
  onChangeSunElevation,
  onChangeSunAzimuth,
  onSetShowSunGuide,
  onSetAllShadows,
  onSetAllSunRays,
  onViewPreset,
  onChangeSnap,
  onToggleVertexSnap,
  onSetTransformGizmoEnabled,
  onChangeTransformGizmoMode,
  onChangeMeasureUnit,
  onToggleMeasure,
  onToggleMeasureParallel,
  onToggleMeasureCota,
  onToggleMeasureAngle,
  onCancelMeasurePoint,
  onClearMeasures,
  onToggleNoteMode,
  onToggleNotesVisible,
  rightNotesOpen,
  onOpenNotesPanel,
  onCapturePng,
}) => {
  const is2D = snapshot.workspaceMode === '2d';
  const unitMul = is2D ? 100 : 1;
  const unitSuffix = is2D ? 'cm' : 'm';
  const snapList = is2D ? SNAP_OPTIONS_2D : SNAP_OPTIONS;

  const [sec, setSec] = useState({
    dim: true,
    add: true,
    objs: true,
    cam: true,
    light: true,
    view: true,
  });

  const [dimText, setDimText] = useState({
    x: fmt(snapshot.dim.x * unitMul),
    y: fmt(snapshot.dim.y * unitMul),
    z: fmt(snapshot.dim.z * unitMul),
  });
  const [ptCoords, setPtCoords] = useState({ x: '1', y: '1', z: '0' });
  const [focusedAxis, setFocusedAxis] = useState<keyof WorkspaceDim | null>(null);
  const [groupName, setGroupName] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setPtCoords(is2D ? { x: '5', y: '5', z: '0' } : { x: '1', y: '1', z: '0' });
  }, [is2D]);

  const toggleGroupCollapse = (gid: number) =>
    setCollapsedGroups((prev) => ({ ...prev, [gid]: !prev[gid] }));

  const handleCreatePointAtCoords = () => {
    const x = num(ptCoords.x) / unitMul;
    const y = num(ptCoords.y) / unitMul;
    const z = is2D ? 0 : num(ptCoords.z);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
    onAddPuntoCoords({ x, y, z });
  };

  useEffect(() => {
    setDimText((prev) => {
      const nx = focusedAxis === 'x' ? prev.x : fmt(snapshot.dim.x * unitMul);
      const ny = focusedAxis === 'y' ? prev.y : fmt(snapshot.dim.y * unitMul);
      const nz = focusedAxis === 'z' ? prev.z : fmt(snapshot.dim.z * unitMul);
      if (nx === prev.x && ny === prev.y && nz === prev.z) return prev;
      return { x: nx, y: ny, z: nz };
    });
  }, [snapshot.dim.x, snapshot.dim.y, snapshot.dim.z, focusedAxis, unitMul]);

  const handleDimInput = (axis: keyof WorkspaceDim, raw: string) => {
    setDimText((prev) => ({ ...prev, [axis]: raw }));
    const v = num(raw);
    const meters = v / unitMul;
    const minM = is2D ? 0.1 : 0.5;
    if (meters >= minM && meters <= 100) {
      onChangeDim(axis, meters);
    }
  };

  const toggle = (k: keyof typeof sec) =>
    setSec((prev) => ({ ...prev, [k]: !prev[k] }));

  const markedCount = snapshot.markedUids.length;
  const markedSet = new Set(snapshot.markedUids);
  const shadowEligibleCount = snapshot.objects.filter(
    (o) => o.tipo !== 'Punto'
  ).length;

  const renderObjectRow = (
    o: EngineSnapshot['objects'][number],
    indented: boolean
  ) => {
    const isSelected = snapshot.selectedUid === o.uid;
    const objNoteCount = snapshot.notes.filter((n) => n.targetUid === o.uid).length;
    return (
      <div
        key={o.uid}
        className={`flex items-center gap-1.5 my-0.5 ${indented ? 'pl-3.5' : ''}`}
      >
        <input
          type="checkbox"
          checked={markedSet.has(o.uid)}
          onChange={(e) => onToggleMarked(o.uid, e.target.checked)}
          title="Marcar para agrupar o editar juntos"
          className="rounded border-zinc-300 dark:border-zinc-600 accent-sky-500 cursor-pointer"
        />
        <button
          type="button"
          onClick={() => onSelectObject(o.uid)}
          className={`flex-1 flex items-center justify-between gap-1 px-2 py-1 rounded text-xs text-left truncate border transition-colors ${
            isSelected
              ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-zinc-900 dark:text-amber-100 font-medium'
              : 'border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/70 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
          }`}
        >
          <span className="truncate">{o.nombre}</span>
          <span className="flex items-center gap-1 shrink-0 text-[11px]">
            {objNoteCount > 0 && (
              <span
                title={`${objNoteCount} nota${objNoteCount > 1 ? 's' : ''} (tocá el objeto para expandir)`}
                className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-mono-num"
              >
                <StickyNote className="w-3 h-3" />
                {objNoteCount > 1 && <span>{objNoteCount}</span>}
              </span>
            )}
            {o.lk && <Lock className="w-3 h-3 text-amber-500" />}
            {o.col && <span title="Con colisión">🧱</span>}
          </span>
        </button>
      </div>
    );
  };

  return (
    <aside className="w-[276px] shrink-0 h-full border-r border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 text-zinc-800 dark:text-zinc-100 overflow-y-auto cad-scroll px-3 pb-6 pt-1 text-[12.5px] z-10">
      {/* 1. Workspace Dimensions */}
      <SectionHeader
        title={is2D ? '1. Hoja A4 (cm)' : '1. Espacio de trabajo (metros)'}
        open={sec.dim}
        onToggle={() => toggle('dim')}
      />
      {sec.dim && (
        <div className="py-2 space-y-2">
          {is2D && (
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onChangeSheetOrientation('portrait')}
                className={`px-2 py-1 rounded text-[11px] font-medium border flex items-center justify-center gap-1.5 transition-colors ${
                  snapshot.sheetOrientation === 'portrait'
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <span className="inline-block w-2 h-3 border border-current rounded-[1px]" />
                <span>Vertical</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeSheetOrientation('landscape')}
                className={`px-2 py-1 rounded text-[11px] font-medium border flex items-center justify-center gap-1.5 transition-colors ${
                  snapshot.sheetOrientation === 'landscape'
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <span className="inline-block w-3 h-2 border border-current rounded-[1px]" />
                <span>Horizontal</span>
              </button>
            </div>
          )}

          <div className={`grid ${is2D ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
            {(is2D ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((axis) => (
              <label key={axis} className="block">
                <span className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-0.5">
                  {is2D
                    ? axis === 'x'
                      ? 'Ancho X (cm)'
                      : 'Largo Y (cm)'
                    : axis === 'x'
                    ? 'Largo X'
                    : axis === 'y'
                    ? 'Ancho Y'
                    : 'Alto Z'}
                </span>
                <input
                  type="text"
                  value={dimText[axis]}
                  onFocus={() => setFocusedAxis(axis)}
                  onBlur={() => setFocusedAxis(null)}
                  onChange={(e) => handleDimInput(axis, e.target.value)}
                  className="w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </label>
            ))}
          </div>
          {is2D && (
            <div className="pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-zinc-600 dark:text-zinc-300 font-medium">
                  Escala visual de puntos
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono-num text-sky-600 dark:text-sky-400 font-semibold">
                    {fmt(snapshot.markerScale2D, 2)}×
                  </span>
                  {Math.abs(snapshot.markerScale2D - 1) > 0.02 && (
                    <button
                      type="button"
                      onClick={() => onChangeMarkerScale2D(1)}
                      title="Restablecer escala visual a 1×"
                      className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-[10px] text-zinc-700 dark:text-zinc-200"
                    >
                      1×
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={0.3}
                max={3}
                step={0.05}
                value={snapshot.markerScale2D}
                onChange={(e) => onChangeMarkerScale2D(Number(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
              <p className="text-[10.5px] leading-snug text-zinc-500 dark:text-zinc-400">
                Ajusta el tamaño visual de puntos, vértices e imán sin alterar las medidas en cm.
              </p>
            </div>
          )}
          <p className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
            {is2D ? (
              <>
                Origen (0 ; 0) en el rincón inferior izquierdo de la hoja.{' '}
                <span className="text-red-500 font-semibold">X</span> derecha,{' '}
                <span className="text-emerald-500 font-semibold">Y</span> arriba.
              </>
            ) : (
              <>
                Origen (0 ; 0 ; 0) en el rincón frontal izquierdo.{' '}
                <span className="text-red-500 font-semibold">X</span> derecha,{' '}
                <span className="text-emerald-500 font-semibold">Y</span> fondo,{' '}
                <span className="text-blue-500 font-semibold">Z</span> arriba.
              </>
            )}
          </p>
        </div>
      )}

      {/* 2. Add Objects */}
      <SectionHeader
        title={is2D ? '2. Agregar a la hoja' : '2. Agregar objeto'}
        open={sec.add}
        onToggle={() => toggle('add')}
      />
      {sec.add && (
        <div className="py-2 space-y-2">
          {!is2D && (
            <div>
              <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Cuerpos (3D)
              </div>
              <div className="grid grid-cols-2 gap-1">
                {PRIMITIVES_3D.map((shape) => {
                  const active =
                    snapshot.pendingPlacement?.kind === 'prim' &&
                    snapshot.pendingPlacement.tipo === shape;
                  return (
                    <button
                      key={shape}
                      type="button"
                      onClick={() => onAddPrimitive(shape)}
                      className={`px-2 py-1.5 rounded text-xs font-medium border text-left truncate transition-colors ${
                        active
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                          : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      + {shape}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              Figuras planas (2D)
            </div>
            <div className="grid grid-cols-3 gap-1">
              {PRIMITIVES_2D.map((shape) => {
                const active =
                  snapshot.pendingPlacement?.kind === 'prim' &&
                  snapshot.pendingPlacement.tipo === shape;
                return (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => onAddPrimitive(shape)}
                    className={`px-1.5 py-1.5 rounded text-[11.5px] font-medium border text-center truncate transition-colors ${
                      active
                        ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {shape}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              Puntos y segmentos
            </div>
            <div className="grid grid-cols-2 gap-1 mb-1.5">
              <button
                type="button"
                onClick={() => onAddPrimitive('Punto')}
                title="Colocar un punto 3D haciendo clic en la escena (con ajuste a vértices y aristas)"
                className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center gap-1.5 transition-colors ${
                  snapshot.pendingPlacement?.kind === 'prim' &&
                  snapshot.pendingPlacement.tipo === 'Punto'
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                <span>+ Punto</span>
              </button>
              <button
                type="button"
                onClick={onStartSegmentMode}
                title="Trazar segmentos uniendo dos puntos, vértices o aristas en 2D o 3D"
                className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center gap-1.5 transition-colors ${
                  snapshot.segmentMode
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <Spline className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{snapshot.segmentMode ? 'Trazando…' : '+ Segmento'}</span>
              </button>
            </div>

            <div className="p-2 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/80 dark:bg-zinc-800/40 space-y-1.5 mb-1.5">
              <div className="text-[10.5px] font-medium text-zinc-500 dark:text-zinc-400">
                Ubicar punto por coordenadas ({unitSuffix})
              </div>
              <div className={`grid ${is2D ? 'grid-cols-2' : 'grid-cols-3'} gap-1`}>
                {(is2D ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((ax) => (
                  <label key={ax} className="flex items-center gap-1">
                    <span className="text-[10.5px] text-zinc-500">{ax}=</span>
                    <input
                      type="text"
                      value={ptCoords[ax]}
                      onChange={(e) =>
                        setPtCoords((prev) => ({ ...prev, [ax]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCreatePointAtCoords();
                      }}
                      className="w-full min-w-0 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11.5px]"
                    />
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCreatePointAtCoords}
                className="w-full px-2 py-1 rounded border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/50 text-sky-700 dark:text-sky-300 text-[11.5px] font-medium"
              >
                Crear punto en coordenadas
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={onConnectMarkedPuntos}
                title="Unir los puntos marcados con ☑ usando segmentos"
                className="px-2 py-1.5 rounded text-[11px] font-medium border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center gap-1"
              >
                <GitCommitHorizontal className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">Unir puntos</span>
              </button>
              <button
                type="button"
                onClick={onAutocomplete}
                title={
                  is2D
                    ? 'Cierra segmentos y forma una figura plana 2D en la hoja'
                    : 'Cierra segmentos y forma una figura plana (2D) o cuerpo poliédrico (3D) a partir de los puntos y segmentos marcados o de la escena'
                }
                className="px-2 py-1.5 rounded text-[11px] font-semibold border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Autocompletar</span>
              </button>
            </div>
          </div>

          {!is2D && (
            <label className="flex items-center justify-center gap-1.5 w-full px-2.5 py-1.5 rounded border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer text-xs font-medium text-zinc-700 dark:text-zinc-300">
              <Upload className="w-3.5 h-3.5" />
              <span>Importar .obj / .mtl / imagen</span>
              <input
                type="file"
                multiple
                accept=".obj,.mtl,.jpg,.jpeg,.png,.bmp,.webp"
                hidden
                onChange={(e) => {
                  if (e.target.files?.length) onImportObj(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
          )}
        </div>
      )}

      {/* 3. Scene Objects & Grouping */}
      <SectionHeader
        title={`3. Objetos en la escena (${snapshot.totalObjects})`}
        open={sec.objs}
        onToggle={() => toggle('objs')}
      />
      {sec.objs && (
        <div className="py-2 space-y-2">
          <p className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
            Marcá ☑, hacé <b>Ctrl + clic</b> o usá <b>Selección por recuadro</b> (también <b>Mayús + arrastrar</b>) para editar o agrupar varios juntos:
          </p>

          <div className="flex gap-1">
            <button
              type="button"
              onClick={onToggleMarqueeMode}
              title="Arrastrá un rectángulo en el lienzo para marcar varios objetos"
              className={`flex-1 px-2 py-1.5 rounded border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                snapshot.marqueeMode
                  ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                  : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200'
              }`}
            >
              <BoxSelect className="w-3.5 h-3.5 shrink-0" />
              <span>
                {snapshot.marqueeMode ? 'Recuadro activo' : 'Selección por recuadro'}
              </span>
            </button>
            {markedCount > 0 && (
              <button
                type="button"
                onClick={onClearMarked}
                title="Quitar selección múltiple"
                className="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11px] shrink-0"
              >
                Limpiar
              </button>
            )}
          </div>

          <div className="flex gap-1">
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Nombre del grupo"
              className="flex-1 min-w-0 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="button"
              disabled={markedCount < 2}
              onClick={() => {
                if (onGroupMarked(groupName)) setGroupName('');
              }}
              className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-40 text-xs font-medium flex items-center gap-1 shrink-0"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>({markedCount})</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              disabled={markedCount < 1}
              onClick={onDuplicateMarked}
              className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 text-[11.5px] flex items-center justify-center gap-1"
            >
              <Copy className="w-3 h-3" />
              <span>Duplicar ({markedCount})</span>
            </button>
            <button
              type="button"
              disabled={markedCount < 1}
              onClick={onDeleteMarked}
              className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 disabled:opacity-40 text-[11.5px] flex items-center justify-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              <span>Borrar ({markedCount})</span>
            </button>
          </div>

          <div className="max-h-48 overflow-y-auto cad-scroll pr-0.5">
            {snapshot.objects.length === 0 ? (
              <div className="text-[11px] text-zinc-400 dark:text-zinc-500 py-2 text-center">
                Todavía no hay objetos.
              </div>
            ) : (
              <>
                {snapshot.groups.map((g) => {
                  const members = snapshot.objects.filter(
                    (o) => o.groupId === g.id
                  );
                  const isSelG = snapshot.selectedGroupId === g.id;
                  const isCollapsed = !!collapsedGroups[g.id];
                  return (
                    <div key={g.id} className="my-1">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleGroupCollapse(g.id)}
                          aria-expanded={!isCollapsed}
                          title={
                            isCollapsed
                              ? 'Expandir objetos del grupo'
                              : 'Contraer objetos del grupo'
                          }
                          className="p-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 shrink-0"
                        >
                          {isCollapsed ? (
                            <ChevronRight className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectGroup(g.id)}
                          className={`flex-1 min-w-0 flex items-center justify-between px-2 py-1 rounded text-xs font-semibold border transition-colors ${
                            isSelG
                              ? 'border-cyan-400 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-200'
                              : 'border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-zinc-700/70'
                          }`}
                        >
                          <span className="truncate">
                            📦 {g.nombre || '(sin nombre)'} ({members.length})
                          </span>
                          {g.lk && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
                        </button>
                      </div>
                      {!isCollapsed && members.map((o) => renderObjectRow(o, true))}
                    </div>
                  );
                })}
                {snapshot.objects
                  .filter((o) => !o.groupId)
                  .map((o) => renderObjectRow(o, false))}
              </>
            )}
          </div>
        </div>
      )}

      {/* 4. Camera & Collisions (3D only) */}
      {!is2D && (
        <>
          <SectionHeader
            title="4. Cámara y colisiones"
            open={sec.cam}
            onToggle={() => toggle('cam')}
          />
          {sec.cam && (
            <div className="py-2 space-y-2">
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['o', 'Órbita'],
                    ['c', 'Caminar'],
                    ['v', 'Vuelo'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onCameraMode(mode)}
                    className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 transition-colors ${
                      snapshot.cameraMode === mode
                        ? 'border-amber-400 bg-amber-50 dark:bg-zinc-800 text-amber-700 dark:text-amber-300'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {mode === 'c' && <Footprints className="w-3 h-3" />}
                    {mode === 'v' && <Plane className="w-3 h-3" />}
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              <p className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                {CAMERA_HELP[snapshot.cameraMode]}
              </p>

              <button
                type="button"
                onClick={onWalkHere}
                className="w-full px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <Footprints className="w-3.5 h-3.5" />
                <span>Empezar a caminar aquí</span>
              </button>

              <div className="pt-1">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                  Colisiones al caminar (todos los objetos)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => onSetAllCollisions(true)}
                    className={`px-2 py-1 rounded text-[11.5px] border ${
                      snapshot.totalObjects > 0 &&
                      snapshot.collisionCount === snapshot.totalObjects
                        ? 'border-amber-400 bg-amber-50 dark:bg-zinc-800'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70'
                    }`}
                  >
                    🧱 Con colisión
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetAllCollisions(false)}
                    className={`px-2 py-1 rounded text-[11.5px] border ${
                      snapshot.totalObjects > 0 && snapshot.collisionCount === 0
                        ? 'border-amber-400 bg-amber-50 dark:bg-zinc-800'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70'
                    }`}
                  >
                    👻 Sin colisión
                  </button>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
                  {snapshot.totalObjects
                    ? `${snapshot.collisionCount} de ${snapshot.totalObjects} con colisión. `
                    : ''}
                  Nuevos: {snapshot.colDef ? 'con colisión' : 'sin colisión'}.
                </p>
              </div>
            </div>
          )}

          {/* 5. Lighting & Sun Configuration (3D only) */}
          <SectionHeader
            title="5. Configuración de iluminación"
            open={sec.light}
            onToggle={() => toggle('light')}
          />
          {sec.light && (
            <div className="py-2 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Sun className="w-3.5 h-3.5 shrink-0" />
                  <span>Sol, sombras y trigonometría</span>
                </span>
                <span className="font-mono-num text-[11px] text-zinc-500 dark:text-zinc-400">
                  {fmt(snapshot.sunElevationDeg, 1)}° · {fmt(snapshot.sunAzimuthDeg, 0)}°
                </span>
              </div>

              {/* Sun Elevation */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                  <span>Elevación del sol (°)</span>
                  <input
                    type="number"
                    min={MIN_SUN_ELEVATION_DEG}
                    max={MAX_SUN_ELEVATION_DEG}
                    step={1}
                    aria-label="Ángulo de elevación del sol en grados"
                    value={Math.round(snapshot.sunElevationDeg * 10) / 10}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) onChangeSunElevation(v, true);
                    }}
                    className="w-16 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-[11px] text-right"
                  />
                </div>
                <input
                  type="range"
                  min={MIN_SUN_ELEVATION_DEG}
                  max={MAX_SUN_ELEVATION_DEG}
                  step={1}
                  value={snapshot.sunElevationDeg}
                  onChange={(e) =>
                    onChangeSunElevation(Number(e.target.value), false)
                  }
                  onMouseUp={(e) =>
                    onChangeSunElevation(
                      Number((e.target as HTMLInputElement).value),
                      true
                    )
                  }
                  onTouchEnd={(e) =>
                    onChangeSunElevation(
                      Number((e.target as HTMLInputElement).value),
                      true
                    )
                  }
                  className="w-full accent-amber-500 cursor-pointer h-1.5"
                />
                <div className="grid grid-cols-3 gap-1">
                  {[30, 45, 60].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => onChangeSunElevation(deg, true)}
                      className={`px-1.5 py-0.5 rounded text-[11px] font-mono-num border transition-colors ${
                        Math.abs(snapshot.sunElevationDeg - deg) < 0.2
                          ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 font-semibold'
                          : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>

              {/* Sun Azimuth */}
              <div className="space-y-1 pt-1 border-t border-zinc-200/70 dark:border-zinc-800/80">
                <div className="flex items-center justify-between gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                  <span>Dirección / Azimut (°)</span>
                  <input
                    type="number"
                    min={MIN_SUN_AZIMUTH_DEG}
                    max={MAX_SUN_AZIMUTH_DEG}
                    step={5}
                    aria-label="Dirección de la luz o azimut en grados"
                    value={Math.round(snapshot.sunAzimuthDeg * 10) / 10}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) onChangeSunAzimuth(v, true);
                    }}
                    className="w-16 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-[11px] text-right"
                  />
                </div>
                <input
                  type="range"
                  min={MIN_SUN_AZIMUTH_DEG}
                  max={MAX_SUN_AZIMUTH_DEG}
                  step={1}
                  value={snapshot.sunAzimuthDeg}
                  onChange={(e) =>
                    onChangeSunAzimuth(Number(e.target.value), false)
                  }
                  onMouseUp={(e) =>
                    onChangeSunAzimuth(
                      Number((e.target as HTMLInputElement).value),
                      true
                    )
                  }
                  onTouchEnd={(e) =>
                    onChangeSunAzimuth(
                      Number((e.target as HTMLInputElement).value),
                      true
                    )
                  }
                  className="w-full accent-amber-500 cursor-pointer h-1.5"
                />
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      [0, '0° +Y'],
                      [90, '90° +X'],
                      [180, '180° -Y'],
                      [270, '270° -X'],
                    ] as const
                  ).map(([deg, lbl]) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => onChangeSunAzimuth(deg, true)}
                      title={`Proyectar sombras hacia ${lbl}`}
                      className={`px-1 py-0.5 rounded text-[10.5px] font-mono-num border transition-colors ${
                        Math.abs(snapshot.sunAzimuthDeg - deg) < 0.2 ||
                        (deg === 0 && Math.abs(snapshot.sunAzimuthDeg - 360) < 0.2)
                          ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 font-semibold'
                          : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Shadow-direction vector guide checkbox */}
              <label className="flex items-center gap-2 px-2 py-1.5 rounded border border-amber-400/40 bg-amber-50/50 dark:bg-amber-950/25 text-[11.5px] cursor-pointer hover:bg-amber-50 dark:hover:bg-amber-950/40">
                <input
                  type="checkbox"
                  checked={snapshot.showSunGuide}
                  onChange={(e) => onSetShowSunGuide(e.target.checked)}
                  className="accent-amber-500 cursor-pointer"
                />
                <span className="leading-snug">
                  Vector guía de dirección de sombra
                </span>
              </label>

              {/* Global shadows (GPU optimized) */}
              <div className="pt-1 border-t border-zinc-200/70 dark:border-zinc-800/80">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                  Sombras en todos los objetos (optimiza GPU)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => onSetAllShadows(true)}
                    className={`px-2 py-1 rounded text-[11.5px] border ${
                      shadowEligibleCount > 0 &&
                      snapshot.shadowCount === shadowEligibleCount
                        ? 'border-amber-400 bg-amber-50 dark:bg-zinc-800 text-amber-700 dark:text-amber-300 font-medium'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    ☀ Sombra a todos
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetAllShadows(false)}
                    className={`px-2 py-1 rounded text-[11.5px] border ${
                      snapshot.shadowCount === 0 && !snapshot.shadowDef
                        ? 'border-amber-400 bg-amber-50 dark:bg-zinc-800'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    Sin sombra
                  </button>
                </div>
                <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 mt-1">
                  {shadowEligibleCount
                    ? `${snapshot.shadowCount} de ${shadowEligibleCount} con sombra. `
                    : ''}
                  Nuevos: {snapshot.shadowDef ? 'con sombra' : 'apagada (GPU libre)'}.
                </p>
              </div>

              <label className="flex items-center gap-2 px-2 py-1.5 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/80 dark:bg-zinc-800/50 text-[11.5px] cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800">
                <input
                  type="checkbox"
                  disabled={shadowEligibleCount === 0}
                  checked={
                    shadowEligibleCount > 0 &&
                    snapshot.sunRayCount === shadowEligibleCount
                  }
                  ref={(el) => {
                    if (el) {
                      el.indeterminate =
                        snapshot.sunRayCount > 0 &&
                        snapshot.sunRayCount < shadowEligibleCount;
                    }
                  }}
                  onChange={(e) => onSetAllSunRays(e.target.checked)}
                  className="accent-amber-500 cursor-pointer"
                />
                <span className="truncate">
                  Línea desde punto más alto (todos)
                </span>
              </label>
            </div>
          )}
        </>
      )}

      {/* 6. View & Measure */}
      <SectionHeader
        title={is2D ? '4. Vista, medición y captura' : '6. Vista, medición y captura'}
        open={sec.view}
        onToggle={() => toggle('view')}
      />
      {sec.view && (
        <div className="py-2 space-y-2">
          {is2D ? (
            <button
              type="button"
              onClick={() => onViewPreset('t')}
              title="Centrar y encuadrar la hoja A4 completa"
              className="w-full px-2.5 py-1.5 rounded text-xs font-medium border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              Encuadrar hoja A4
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  [
                    'p',
                    'Perspectiva',
                    'Vista perspectiva del objeto/grupo elegido o de toda la escena',
                  ],
                  [
                    't',
                    'Planta',
                    'Vista superior (planta) del objeto/grupo elegido o de toda la escena',
                  ],
                  [
                    'f',
                    'Frente',
                    'Vista frontal del objeto/grupo elegido o de toda la escena',
                  ],
                  [
                    'l',
                    'Lateral',
                    'Vista lateral del objeto/grupo elegido o de la escena (volvé a tocar para rotar entre los 4 lados)',
                  ],
                ] as const
              ).map(([v, label, tip]) => (
                <button
                  key={v}
                  type="button"
                  title={tip}
                  onClick={() => onViewPreset(v)}
                  className="px-2 py-1 rounded text-xs border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <label className="flex items-center justify-between gap-2 text-xs">
            <span className="text-zinc-600 dark:text-zinc-400">Salto al arrastrar</span>
            <select
              value={snapshot.paso}
              onChange={(e) => onChangeSnap(Number(e.target.value))}
              className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 font-mono-num text-xs"
            >
              {snapList.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={onToggleVertexSnap}
            title="Hacer coincidir vértices, puntos y aristas automáticamente al mover, ubicar o medir (mantené Alt para desactivar momentáneamente)"
            className={`w-full px-2.5 py-1.5 rounded border text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
              snapshot.vertexSnap
                ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 text-zinc-600 dark:text-zinc-300'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Magnet className="w-3.5 h-3.5" />
              <span>Imán vértices / aristas</span>
            </span>
            <span className="font-semibold">
              {snapshot.vertexSnap ? 'Activo' : 'No'}
            </span>
          </button>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() =>
                onSetTransformGizmoEnabled(!snapshot.transformGizmoEnabled)
              }
              title="Mostrar flechas y aros sobre el objeto para mover, rotar y escalar (X rojo, Y verde, Z azul)"
              className={`w-full px-2.5 py-1.5 rounded border text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                snapshot.transformGizmoEnabled
                  ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                  : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span className="inline-flex items-center gap-0.5 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                </span>
                <span className="truncate">Ejes 3D (X · Y · Z)</span>
              </span>
              <span className="font-semibold shrink-0">
                {snapshot.transformGizmoEnabled ? 'Activo' : 'No'}
              </span>
            </button>
            {snapshot.transformGizmoEnabled && (
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ['all', 'Todo', 'Mover, rotar y escalar'],
                    ['translate', 'Mover', 'Solo flechas para mover'],
                    ['rotate', 'Rotar', 'Solo aros para rotar'],
                    ['scale', 'Escalar', 'Solo tiradores para escalar'],
                  ] as const
                ).map(([modeKey, lbl, tip]) => (
                  <button
                    key={modeKey}
                    type="button"
                    title={tip}
                    onClick={() => onChangeTransformGizmoMode(modeKey)}
                    className={`px-1.5 py-1 rounded text-[11px] font-medium border transition-colors ${
                      snapshot.transformGizmoMode === modeKey
                        ? 'border-sky-500 bg-sky-600 text-white'
                        : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="flex items-center justify-between gap-2 text-xs">
            <span className="text-zinc-600 dark:text-zinc-400">Unidad de medida</span>
            <select
              value={snapshot.measureUnit}
              onChange={(e) => onChangeMeasureUnit(e.target.value as MeasureUnit)}
              className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs"
            >
              <option value="mm">Milímetros (mm)</option>
              <option value="cm">Centímetros (cm)</option>
              <option value="m">Metros (m)</option>
              <option value="ambos">Ambos (cm · m)</option>
            </select>
          </label>

          <div className="space-y-1">
            <div className={`grid ${is2D ? 'grid-cols-3' : 'grid-cols-2'} gap-1`}>
              <button
                type="button"
                onClick={onToggleMeasure}
                title={
                  is2D
                    ? 'Medir distancia en el plano 2D entre dos puntos'
                    : 'Medir distancia directa en 3D entre dos puntos'
                }
                className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 ${
                  snapshot.measureMode &&
                  snapshot.measureKind === 'dist' &&
                  !snapshot.measureParallel
                    ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <Ruler className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {snapshot.measureMode &&
                  snapshot.measureKind === 'dist' &&
                  !snapshot.measureParallel
                    ? 'Listo'
                    : is2D
                    ? 'Medir'
                    : 'Medir 3D'}
                </span>
              </button>
              {!is2D && (
                <button
                  type="button"
                  onClick={onToggleMeasureParallel}
                  title="Medir con línea horizontal paralela al piso entre dos objetos"
                  className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 ${
                    snapshot.measureMode &&
                    snapshot.measureKind === 'dist' &&
                    snapshot.measureParallel
                      ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                      : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <MoveHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {snapshot.measureMode &&
                    snapshot.measureKind === 'dist' &&
                    snapshot.measureParallel
                      ? 'Terminar piso'
                      : 'Paralela piso'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onToggleMeasureCota}
                title="Cota arquitectónica sobre el plano (sin requerir objetos)"
                className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 ${
                  snapshot.measureMode && snapshot.measureKind === 'cota'
                    ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {snapshot.measureMode && snapshot.measureKind === 'cota'
                    ? is2D
                      ? 'Listo'
                      : 'Terminar cota'
                    : is2D
                    ? 'Cota'
                    : 'Cota plano'}
                </span>
              </button>
              <button
                type="button"
                onClick={onToggleMeasureAngle}
                title="Medir ángulo entre 3 puntos (lado 1 → vértice → lado 2)"
                className={`px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 ${
                  snapshot.measureMode && snapshot.measureKind === 'ang'
                    ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <DraftingCompass className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {snapshot.measureMode && snapshot.measureKind === 'ang'
                    ? is2D
                      ? 'Listo'
                      : 'Terminar áng.'
                    : 'Ángulo'}
                </span>
              </button>
            </div>
            {(snapshot.measureHasStart || snapshot.measureCount > 0) && (
              <div className="flex gap-1">
                {snapshot.measureHasStart && (
                  <button
                    type="button"
                    onClick={onCancelMeasurePoint}
                    className="flex-1 px-2 py-1 rounded text-xs border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    Cancelar punto
                  </button>
                )}
                <button
                  type="button"
                  disabled={!snapshot.measureCount && !snapshot.measureHasStart}
                  onClick={onClearMeasures}
                  className="flex-1 px-2 py-1 rounded text-xs border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40"
                >
                  Borrar medidas ({snapshot.measureCount})
                </button>
              </div>
            )}
          </div>

          <div className="flex items-stretch gap-1">
            <button
              type="button"
              onClick={onToggleNoteMode}
              title="Colocar una nota adhesiva vinculada a una figura"
              className={`flex-1 min-w-0 px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 ${
                snapshot.noteMode
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <StickyNote className="w-3.5 h-3.5 shrink-0 text-amber-500" />
              <span className="truncate">
                {snapshot.noteMode ? 'Cancelar nota' : is2D ? '+ Nota' : '+ Nota 3D'}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenNotesPanel}
              title="Ver todas las notas de los objetos en el panel derecho"
              className={`flex-1 min-w-0 px-2 py-1.5 rounded text-xs font-medium border flex items-center justify-center gap-1 transition-colors ${
                rightNotesOpen
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <span className="truncate">Notas ({snapshot.noteCount})</span>
            </button>
            <button
              type="button"
              onClick={onToggleNotesVisible}
              title={
                snapshot.notesVisible
                  ? 'Ocultar notas en la vista 3D'
                  : 'Mostrar notas en la vista 3D'
              }
              className={`px-2 py-1.5 rounded border flex items-center justify-center shrink-0 ${
                snapshot.notesVisible
                  ? 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  : 'border-zinc-300 dark:border-zinc-600 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {snapshot.notesVisible ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onCapturePng}
            className="w-full px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium flex items-center justify-center gap-1.5"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Guardar captura (PNG)</span>
          </button>
        </div>
      )}
    </aside>
  );
};

import { Crosshair, GitCommitHorizontal, Trash2, X } from 'lucide-react';
import React from 'react';
import type {
  CameraMode,
  MeasureKind,
  MeasureLabelView,
  MeasureUnit,
  MeasureView,
  PendingPlacement,
  PlacementTagView,
  SelectionBoxView,
  TransformGizmoMode,
} from '../types/scene';

interface MeasureOverlayProps {
  measureLabels: MeasureLabelView[];
  placementTag: PlacementTagView;
  selectionBox: SelectionBoxView;
  marqueeMode: boolean;
  pendingPlacement: PendingPlacement | null;
  placingPlaySpawn?: boolean;
  placingPlayCheckpoint?: boolean;
  placingPlayGoal?: boolean;
  placingNpcWaypoint?: { name: string; nextNum: number } | null;
  measureMode: boolean;
  measureKind: MeasureKind;
  measureParallel: boolean;
  measureUnit: MeasureUnit;
  angleFloorSnap: boolean;
  measureHasStart: boolean;
  measureStep: 0 | 1 | 2;
  selectedMeasure: MeasureView | null;
  selectedMeasureVertexIdx: 0 | 1 | 2 | null;
  relocatingMeasureVertex: { id: string; vertexIdx: 0 | 1 | 2 } | null;
  segmentMode: boolean;
  segmentChain: boolean;
  segmentHasStart: boolean;
  snapInfo: { kind: 'point' | 'vertex' | 'midpoint' | 'edge'; label: string } | null;
  cameraMode: CameraMode;
  onCancelMarquee: () => void;
  onCancelPlacement: () => void;
  onCancelPlacePlaySpawn?: () => void;
  onCancelPlacePlayCheckpoint?: () => void;
  onCancelPlacePlayGoal?: () => void;
  onCancelPlaceNpcWaypoint?: () => void;
  onCancelSegment: () => void;
  onToggleSegmentChain: () => void;
  onCancelMeasure: () => void;
  onToggleParallel: () => void;
  onToggleCota: () => void;
  onToggleAngle: () => void;
  onChangeMeasureUnit: (unit: MeasureUnit) => void;
  onToggleAngleFloorSnap: () => void;
  onSelectMeasure: (id: string | null, vIdx?: 0 | 1 | 2 | null) => void;
  onStartRelocateMeasureVertex: (id: string, vIdx: 0 | 1 | 2) => void;
  onCancelRelocateMeasureVertex: () => void;
  onDeleteSelectedMeasure: () => void;
  onMoveKey: (key: string, pressed: boolean) => void;
  transformGizmoEnabled: boolean;
  transformGizmoMode: TransformGizmoMode;
  hasGizmoTarget: boolean;
  onChangeTransformGizmoMode: (mode: TransformGizmoMode) => void;
  onDisableTransformGizmo: () => void;
  meshEditActive?: boolean;
  canEnterMeshEdit?: boolean;
  onEnterMeshEdit?: () => void;
}

export const MeasureOverlay: React.FC<MeasureOverlayProps> = ({
  measureLabels,
  placementTag,
  selectionBox,
  marqueeMode,
  pendingPlacement,
  placingPlaySpawn = false,
  placingPlayCheckpoint = false,
  placingPlayGoal = false,
  placingNpcWaypoint = null,
  measureMode,
  measureKind,
  measureParallel,
  measureUnit,
  angleFloorSnap,
  measureHasStart,
  measureStep,
  selectedMeasure,
  selectedMeasureVertexIdx,
  relocatingMeasureVertex,
  segmentMode,
  segmentChain,
  segmentHasStart,
  snapInfo,
  cameraMode,
  onCancelMarquee,
  onCancelPlacement,
  onCancelPlacePlaySpawn,
  onCancelPlacePlayCheckpoint,
  onCancelPlacePlayGoal,
  onCancelPlaceNpcWaypoint,
  onCancelSegment,
  onToggleSegmentChain,
  onCancelMeasure,
  onToggleParallel,
  onToggleCota,
  onToggleAngle,
  onChangeMeasureUnit,
  onToggleAngleFloorSnap,
  onSelectMeasure,
  onStartRelocateMeasureVertex,
  onCancelRelocateMeasureVertex,
  onDeleteSelectedMeasure,
  onMoveKey,
  transformGizmoEnabled,
  transformGizmoMode,
  hasGizmoTarget,
  onChangeTransformGizmoMode,
  onDisableTransformGizmo,
  meshEditActive = false,
  canEnterMeshEdit = false,
  onEnterMeshEdit,
}) => {
  const bindMoveBtn = (key: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onMoveKey(key, true);
    },
    onPointerUp: () => onMoveKey(key, false),
    onPointerLeave: () => onMoveKey(key, false),
    onPointerCancel: () => onMoveKey(key, false),
  });

  const measurePrompt =
    measureKind === 'ang'
      ? measureStep === 0
        ? 'Medir ángulo: hacé clic en el 1.º punto (primer lado, sobre objeto o piso).'
        : measureStep === 1
        ? '1.º punto marcado. Hacé clic en el vértice del ángulo.'
        : angleFloorSnap
        ? 'Vértice marcado. Hacé clic en el piso (z = 0) para el 3.º punto.'
        : 'Vértice marcado. Hacé clic en el 3.º punto (objeto, vértice o piso; Mayús fija al piso).'
      : measureKind === 'cota'
      ? measureHasStart
        ? '1.º punto marcado. Hacé clic en el 2.º punto (Mayús alinea ortogonal).'
        : 'Cota de plano: hacé clic en dos puntos del piso o de objetos.'
      : measureHasStart
      ? measureParallel
        ? 'Primer punto marcado. Hacé clic en el segundo objeto (línea paralela al piso).'
        : 'Primer punto marcado. Hacé clic en otro objeto para medir.'
      : measureParallel
      ? 'Medición paralela al piso: hacé clic en dos objetos.'
      : 'Modo medición 3D: hacé clic en dos puntos sobre objetos.';

  return (
    <>
      {/* Projected 3D measurement & figure dimension labels */}
      {measureLabels.map((m) => {
        if (!m.visible) return null;
        const isDim = m.kind === 'dim';
        const isAng = m.kind === 'ang';
        const isSun = m.kind === 'sun';
        const canClickLabel =
          !isDim &&
          !isSun &&
          !m.isPreview &&
          !measureMode &&
          !pendingPlacement &&
          !placingPlaySpawn &&
          !placingPlayCheckpoint &&
          !placingPlayGoal &&
          !placingNpcWaypoint &&
          !segmentMode &&
          !relocatingMeasureVertex;
        return (
          <button
            key={m.id}
            type="button"
            disabled={!canClickLabel}
            onClick={(e) => {
              e.stopPropagation();
              if (canClickLabel) onSelectMeasure(m.id, null);
            }}
            title={canClickLabel ? 'Hacé clic para editar o borrar esta medición' : undefined}
            style={{
              left: `${m.x}px`,
              top: `${m.y}px`,
              ...((isAng || isSun) && m.fontSizePx
                ? { fontSize: `${m.fontSizePx}px`, lineHeight: 1.15 }
                : {}),
            }}
            className={`fixed -translate-x-1/2 -translate-y-1/2 z-20 font-bold font-mono-num whitespace-nowrap border transition-transform ${
              isAng
                ? 'px-1 py-0 rounded shadow-sm'
                : isDim || isSun
                ? 'px-1.5 py-0.5 text-[10.5px] rounded shadow'
                : 'px-2 py-0.5 text-[11px] shadow-md'
            } ${
              canClickLabel
                ? 'pointer-events-auto cursor-pointer hover:scale-105'
                : 'pointer-events-none'
            } ${m.selected ? 'ring-2 ring-white scale-105' : ''} ${
              isAng
                ? m.isPreview
                  ? 'bg-white/80 dark:bg-zinc-900/80 text-emerald-700 dark:text-emerald-300 border-emerald-500/50'
                  : 'bg-white/85 dark:bg-zinc-900/85 text-emerald-700 dark:text-emerald-300 border-emerald-500/65'
                : isSun
                ? 'bg-amber-950/90 text-amber-200 border-amber-400/80'
                : isDim
                ? 'bg-zinc-900/90 text-sky-200 border-sky-400/75'
                : m.kind === 'cota'
                ? m.isPreview
                  ? 'rounded bg-sky-950/90 text-sky-200 border-sky-400/75'
                  : 'rounded bg-sky-950/95 text-sky-200 border-sky-400'
                : m.isPreview
                ? 'rounded-full bg-zinc-900/90 text-amber-300 border-amber-400/70'
                : 'rounded-full bg-zinc-900/95 text-amber-400 border-amber-400'
            }`}
          >
            {m.text}
          </button>
        );
      })}

      {/* Placement cursor coordinates near mouse */}
      {placementTag.visible && !measureMode && (
        <div
          style={{ left: `${placementTag.x}px`, top: `${placementTag.y}px` }}
          className="absolute pointer-events-none z-20 px-2 py-0.5 rounded bg-zinc-950/85 text-cyan-300 border border-cyan-400/60 text-[11px] font-mono-num whitespace-nowrap shadow"
        >
          {placementTag.text}
        </div>
      )}

      {/* Marquee selection rectangle */}
      {selectionBox.visible && (
        <div
          style={{
            left: `${selectionBox.x}px`,
            top: `${selectionBox.y}px`,
            width: `${selectionBox.width}px`,
            height: `${selectionBox.height}px`,
          }}
          className="absolute pointer-events-none z-30 border-2 border-dashed border-sky-400 bg-sky-400/15 rounded-xs"
        >
          {selectionBox.width > 18 && selectionBox.height > 18 && (
            <span className="absolute -bottom-6 right-0 px-1.5 py-0.5 rounded bg-zinc-950/90 border border-sky-400/70 text-sky-200 text-[10.5px] font-mono-num whitespace-nowrap shadow">
              {selectionBox.count}{' '}
              {selectionBox.count === 1 ? 'objeto' : 'objetos'}
            </span>
          )}
        </div>
      )}

      {/* Marquee selection active banner */}
      {marqueeMode && !pendingPlacement && !segmentMode && !measureMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-zinc-950/90 text-sky-200 border border-sky-400/75 shadow-lg text-xs max-w-[95vw]">
          <span>
            Selección por recuadro: arrastrá un rectángulo para marcar varios objetos (Ctrl/Mayús suma).
          </span>
          <button
            type="button"
            onClick={onCancelMarquee}
            className="px-2 py-0.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 text-[11px] flex items-center gap-1 shrink-0"
          >
            <X className="w-3 h-3" />
            <span>Salir</span>
          </button>
        </div>
      )}

      {/* Pending placement banner */}
      {pendingPlacement && (
        <div
          data-testid="pending-placement-banner"
          className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-zinc-950/90 text-zinc-100 border border-cyan-400/70 shadow-lg text-xs"
        >
          <span>
            {pendingPlacement.tipo === 'Punto' ? (
              'Hacé clic en el piso, vértice o arista para ubicar el Punto'
            ) : pendingPlacement.kind === 'collectible' ||
              pendingPlacement.kind === 'trigger_zone' ||
              pendingPlacement.kind === 'vehicle' ||
              pendingPlacement.kind === 'npc' ? (
              <>
                Hacé clic en el piso, plataforma o vértice para colocar{' '}
                <b>«{pendingPlacement.tipo}»</b>
              </>
            ) : (
              <>
                Hacé clic en el piso o vértice para colocar{' '}
                <b>«{pendingPlacement.tipo}»</b>
              </>
            )}
          </span>
          <button
            type="button"
            onClick={onCancelPlacement}
            className="px-2 py-0.5 rounded-full bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-[11px] flex items-center gap-1"
          >
            <X className="w-3 h-3" />
            <span>Cancelar</span>
          </button>
        </div>
      )}

      {/* Player spawn placement banner */}
      {placingPlaySpawn && !pendingPlacement && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-zinc-950/90 text-emerald-200 border border-emerald-400/80 shadow-lg text-xs max-w-[95vw]">
          <span>
            Inicio del jugador (Modo Jugar): hacé clic en el piso o sobre una plataforma para ubicar dónde empieza.
          </span>
          {onCancelPlacePlaySpawn && (
            <button
              type="button"
              onClick={onCancelPlacePlaySpawn}
              className="px-2 py-0.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 text-[11px] flex items-center gap-1 shrink-0"
            >
              <X className="w-3 h-3" />
              <span>Cancelar</span>
            </button>
          )}
        </div>
      )}

      {/* Play checkpoint placement banner */}
      {placingPlayCheckpoint && !pendingPlacement && !placingPlaySpawn && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-zinc-950/90 text-sky-200 border border-sky-400/80 shadow-lg text-xs max-w-[95vw]">
          <span>
            Punto de control (Modo Jugar): hacé clic en el piso o sobre una plataforma para guardar el progreso ahí.
          </span>
          {onCancelPlacePlayCheckpoint && (
            <button
              type="button"
              onClick={onCancelPlacePlayCheckpoint}
              className="px-2 py-0.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 text-[11px] flex items-center gap-1 shrink-0"
            >
              <X className="w-3 h-3" />
              <span>Cancelar</span>
            </button>
          )}
        </div>
      )}

      {/* Play goal placement banner */}
      {placingPlayGoal &&
        !pendingPlacement &&
        !placingPlaySpawn &&
        !placingPlayCheckpoint && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-zinc-950/90 text-amber-200 border border-amber-400/80 shadow-lg text-xs max-w-[95vw]">
            <span>
              Meta del nivel (Modo Jugar): hacé clic en el piso o sobre una plataforma para pasar al siguiente nivel.
            </span>
            {onCancelPlacePlayGoal && (
              <button
                type="button"
                onClick={onCancelPlacePlayGoal}
                className="px-2 py-0.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 text-[11px] flex items-center gap-1 shrink-0"
              >
                <X className="w-3 h-3" />
                <span>Cancelar</span>
              </button>
            )}
          </div>
        )}

      {/* NPC waypoint chain placement banner */}
      {placingNpcWaypoint &&
        !pendingPlacement &&
        !placingPlaySpawn &&
        !placingPlayCheckpoint &&
        !placingPlayGoal && (
          <div
            data-testid="npc-waypoint-placement-banner"
            className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-zinc-950/90 text-emerald-200 border border-emerald-400/80 shadow-lg text-xs max-w-[95vw]"
          >
            <span>
              Recorrido de <b>«{placingNpcWaypoint.name}»</b>: hacé clic en el piso o plataforma para agregar el{' '}
              <b>Punto #{placingNpcWaypoint.nextNum}</b> (podés seguir agregando varios).
            </span>
            {onCancelPlaceNpcWaypoint && (
              <button
                type="button"
                data-testid="npc-waypoint-placement-done"
                onClick={onCancelPlaceNpcWaypoint}
                className="px-2 py-0.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-100 border border-emerald-400/60 text-[11px] font-semibold flex items-center gap-1 shrink-0"
              >
                <X className="w-3 h-3" />
                <span>Listo</span>
              </button>
            )}
          </div>
        )}

      {/* Segment drawing banner */}
      {segmentMode && !pendingPlacement && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-950/90 text-amber-200 border border-amber-400/70 shadow-lg text-xs max-w-[95vw]">
          <span>
            {segmentHasStart
              ? '1.º punto marcado. Hacé clic en el 2.º punto (engancha a vértices, puntos y aristas).'
              : 'Dibujar segmento: hacé clic en el 1.º punto (vértice, punto, arista o piso).'}
          </span>
          <button
            type="button"
            onClick={onToggleSegmentChain}
            className={`px-2 py-0.5 rounded-full border text-[11px] font-medium transition-colors ${
              segmentChain
                ? 'bg-amber-400 text-zinc-950 border-amber-300'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-600'
            }`}
          >
            {segmentChain ? 'Cadena continua ✓' : 'Un solo tramo'}
          </button>
          <button
            type="button"
            onClick={onCancelSegment}
            className="px-2 py-0.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 text-[11px] flex items-center gap-1"
          >
            <X className="w-3 h-3" />
            <span>Terminar</span>
          </button>
        </div>
      )}

      {/* Active snap badge */}
      {snapInfo && (
        <div
          className={`absolute left-3 z-20 pointer-events-none px-2.5 py-1 rounded bg-zinc-950/90 border border-sky-400/70 text-[11px] font-medium text-sky-200 shadow ${
            cameraMode !== 'o' &&
            hasGizmoTarget &&
            (transformGizmoEnabled || canEnterMeshEdit) &&
            !meshEditActive
              ? 'bottom-12'
              : 'bottom-3'
          }`}
        >
          Imán: <span className="text-amber-300 font-semibold">{snapInfo.label}</span>
        </div>
      )}

      {/* Relocating measurement vertex banner */}
      {relocatingMeasureVertex && !pendingPlacement && !segmentMode && !measureMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-zinc-950/90 text-sky-200 border border-sky-400/80 shadow-lg text-xs max-w-[95vw]">
          <span>
            Hacé clic en el nuevo punto para mover el{' '}
            <b>
              Vértice{' '}
              {relocatingMeasureVertex.vertexIdx === 0
                ? 'A'
                : relocatingMeasureVertex.vertexIdx === 1
                ? 'B'
                : 'C'}
            </b>{' '}
            (engancha a vértices, aristas o piso).
          </span>
          <button
            type="button"
            onClick={onCancelRelocateMeasureVertex}
            className="px-2 py-0.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 text-[11px] flex items-center gap-1"
          >
            <X className="w-3 h-3" />
            <span>Cancelar</span>
          </button>
        </div>
      )}

      {/* Selected measurement quick-edit banner */}
      {selectedMeasure &&
        !relocatingMeasureVertex &&
        !pendingPlacement &&
        !segmentMode &&
        !measureMode && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-950/90 text-zinc-100 border border-sky-400/75 shadow-lg text-xs max-w-[95vw]">
            <span className="font-semibold text-sky-300">
              {selectedMeasure.kind === 'ang'
                ? 'Ángulo'
                : selectedMeasure.kind === 'cota'
                ? 'Cota'
                : 'Medición'}{' '}
              · <span className="font-mono-num text-white">{selectedMeasure.valueLabel}</span>
            </span>
            {selectedMeasureVertexIdx !== null && (
              <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/60 text-sky-200 text-[11px] font-medium">
                Vértice{' '}
                {selectedMeasureVertexIdx === 0
                  ? 'A'
                  : selectedMeasureVertexIdx === 1
                  ? 'B'
                  : 'C'}
              </span>
            )}
            <span className="text-zinc-300 hidden md:inline">
              Arrastrá un vértice en la escena para desplazarlo
            </span>
            {selectedMeasureVertexIdx !== null && (
              <button
                type="button"
                onClick={() =>
                  onStartRelocateMeasureVertex(
                    selectedMeasure.id,
                    selectedMeasureVertexIdx
                  )
                }
                className="px-2 py-0.5 rounded-full bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-[11px] flex items-center gap-1 text-sky-200"
              >
                <Crosshair className="w-3 h-3" />
                <span>Reubicar vértice</span>
              </button>
            )}
            <button
              type="button"
              onClick={onDeleteSelectedMeasure}
              title="Borrar esta medición (Supr)"
              className="px-2 py-0.5 rounded-full bg-red-950/80 hover:bg-red-900 border border-red-500/60 text-[11px] flex items-center gap-1 text-red-200"
            >
              <Trash2 className="w-3 h-3" />
              <span>Borrar</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectMeasure(null)}
              className="px-2 py-0.5 rounded-full bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-[11px] flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              <span>Listo</span>
            </button>
          </div>
        )}

      {/* Active measure instruction pill */}
      {measureMode && !pendingPlacement && !segmentMode && (
        <div
          className={`absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-950/90 shadow-lg text-xs max-w-[95vw] border ${
            measureKind === 'ang'
              ? 'text-emerald-200 border-emerald-400/70'
              : measureKind === 'cota'
              ? 'text-sky-200 border-sky-400/70'
              : 'text-amber-200 border-amber-400/70'
          }`}
        >
          <span>{measurePrompt}</span>
          {measureKind === 'dist' && (
            <button
              type="button"
              onClick={onToggleParallel}
              className={`px-2 py-0.5 rounded-full border text-[11px] font-medium transition-colors ${
                measureParallel
                  ? 'bg-amber-400 text-zinc-950 border-amber-300'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-600'
              }`}
            >
              {measureParallel ? 'Paralela al piso ✓' : 'Hacer paralela al piso'}
            </button>
          )}
          {measureKind !== 'ang' && (
            <div className="inline-flex rounded-full border border-zinc-600 overflow-hidden bg-zinc-900">
              {(
                [
                  ['mm', 'mm'],
                  ['cm', 'cm'],
                  ['m', 'm'],
                  ['ambos', 'm·cm'],
                ] as const
              ).map(([u, lbl]) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onChangeMeasureUnit(u)}
                  title={
                    u === 'mm'
                      ? 'Mostrar cotas y distancias en milímetros'
                      : u === 'm'
                      ? 'Mostrar cotas y distancias en metros'
                      : u === 'cm'
                      ? 'Mostrar cotas y distancias en centímetros'
                      : 'Mostrar en centímetros y metros'
                  }
                  className={`px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    measureUnit === u
                      ? measureKind === 'cota'
                        ? 'bg-sky-400 text-zinc-950'
                        : 'bg-amber-400 text-zinc-950'
                      : 'text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
          {measureKind === 'ang' && measureStep === 2 && (
            <button
              type="button"
              onClick={onToggleAngleFloorSnap}
              title="Fijar el 3.º punto directamente sobre el piso (z = 0)"
              className={`px-2 py-0.5 rounded-full border text-[11px] font-medium transition-colors ${
                angleFloorSnap
                  ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-600'
              }`}
            >
              {angleFloorSnap ? '3.º punto al piso ✓' : '3.º punto al piso'}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleCota}
            className={`px-2 py-0.5 rounded-full border text-[11px] font-medium transition-colors ${
              measureKind === 'cota'
                ? 'bg-sky-400 text-zinc-950 border-sky-300'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-600'
            }`}
          >
            {measureKind === 'cota' ? 'Cota plano ✓' : 'Cota plano'}
          </button>
          <button
            type="button"
            onClick={onToggleAngle}
            className={`px-2 py-0.5 rounded-full border text-[11px] font-medium transition-colors ${
              measureKind === 'ang'
                ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-600'
            }`}
          >
            {measureKind === 'ang' ? 'Modo ángulo ✓' : 'Medir ángulo'}
          </button>
          <button
            type="button"
            onClick={onCancelMeasure}
            className="px-2 py-0.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-600 text-[11px]"
          >
            Terminar
          </button>
        </div>
      )}

      {/* Quick transform gizmo mode selector + direct Edit Mode entry */}
      {hasGizmoTarget &&
        (transformGizmoEnabled || canEnterMeshEdit) &&
        !meshEditActive &&
        !marqueeMode &&
        !pendingPlacement &&
        !placingNpcWaypoint &&
        !segmentMode &&
        !measureMode &&
        !relocatingMeasureVertex && (
          <div
            className={`absolute bottom-3 z-20 flex items-center gap-1 px-2.5 py-1 rounded-xl bg-zinc-950/90 backdrop-blur-sm border border-zinc-700/85 text-zinc-100 shadow-lg text-[11px] ${
              cameraMode !== 'o'
                ? 'left-3 max-w-[calc(100%-184px)] overflow-x-auto'
                : 'left-1/2 -translate-x-1/2 max-w-[95vw]'
            }`}
          >
            {transformGizmoEnabled && (
              <>
                <span className="hidden sm:inline-flex items-center gap-1 pr-1.5 mr-0.5 border-r border-zinc-700 font-bold">
                  <span className="text-red-400">X</span>
                  <span className="text-emerald-400">Y</span>
                  <span className="text-blue-400">Z</span>
                </span>
                {(
                  [
                    ['all', 'Todo'],
                    ['translate', 'Mover'],
                    ['rotate', 'Rotar'],
                    ['scale', 'Escalar'],
                  ] as const
                ).map(([modeKey, lbl]) => (
                  <button
                    key={modeKey}
                    type="button"
                    onClick={() => onChangeTransformGizmoMode(modeKey)}
                    className={`px-2 py-0.5 rounded-lg font-medium whitespace-nowrap transition-colors ${
                      transformGizmoMode === modeKey
                        ? 'bg-sky-500 text-zinc-950 font-semibold'
                        : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
                <span className="hidden md:inline pl-1.5 ml-0.5 border-l border-zinc-700 text-[10px] text-zinc-400 whitespace-nowrap">
                  Ctrl: 15°/10% · Alt: libre
                </span>
              </>
            )}
            {canEnterMeshEdit && onEnterMeshEdit && (
              <button
                type="button"
                onClick={onEnterMeshEdit}
                title="Entrar al Modo Edición 3D para mover vértices, aristas o caras (Atajo Tab)"
                className={`px-2.5 py-0.5 rounded-lg border border-sky-400/60 bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                  transformGizmoEnabled ? 'ml-1' : ''
                }`}
              >
                <GitCommitHorizontal className="w-3 h-3 shrink-0" />
                <span>Editar nodos (Tab)</span>
              </button>
            )}
            {transformGizmoEnabled && (
              <button
                type="button"
                onClick={onDisableTransformGizmo}
                title="Ocultar ejes de transformación (podés reactivarlos en Configuración)"
                className="ml-0.5 p-0.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

      {/* Walk / Fly on-screen controls */}
      {cameraMode !== 'o' && (
        <div className="absolute right-4 bottom-4 z-20 select-none flex flex-col gap-1.5 items-center bg-zinc-950/70 backdrop-blur-xs p-2.5 rounded-xl border border-zinc-700/80 shadow-xl">
          <div className="grid grid-cols-3 gap-1 w-[144px]">
            <div />
            <button
              type="button"
              {...bindMoveBtn('w')}
              className="h-10 rounded-lg border border-zinc-600 bg-zinc-800/90 active:bg-sky-600 text-zinc-100 font-bold text-sm"
            >
              ↑
            </button>
            <div />
            <button
              type="button"
              {...bindMoveBtn('a')}
              className="h-10 rounded-lg border border-zinc-600 bg-zinc-800/90 active:bg-sky-600 text-zinc-100 font-bold text-sm"
            >
              ←
            </button>
            <button
              type="button"
              {...bindMoveBtn('s')}
              className="h-10 rounded-lg border border-zinc-600 bg-zinc-800/90 active:bg-sky-600 text-zinc-100 font-bold text-sm"
            >
              ↓
            </button>
            <button
              type="button"
              {...bindMoveBtn('d')}
              className="h-10 rounded-lg border border-zinc-600 bg-zinc-800/90 active:bg-sky-600 text-zinc-100 font-bold text-sm"
            >
              →
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1 w-[144px]">
            <button
              type="button"
              {...bindMoveBtn('up')}
              title={
                cameraMode === 'c'
                  ? 'Subir altura o piso (R)'
                  : 'Subir altura (R)'
              }
              className="h-8 rounded-lg border border-zinc-600 bg-zinc-800/90 active:bg-sky-600 text-zinc-100 text-xs font-medium"
            >
              Subir
            </button>
            <button
              type="button"
              {...bindMoveBtn('dn')}
              title={
                cameraMode === 'c'
                  ? 'Bajar altura o piso (F)'
                  : 'Bajar altura (F)'
              }
              className="h-8 rounded-lg border border-zinc-600 bg-zinc-800/90 active:bg-sky-600 text-zinc-100 text-xs font-medium"
            >
              Bajar
            </button>
          </div>
        </div>
      )}
    </>
  );
};

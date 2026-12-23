import {
  Check,
  Crosshair,
  Eye,
  GitCommitHorizontal,
  Grid2x2,
  Keyboard,
  Layers,
  Minus,
  PenTool,
  Plus,
  PlusSquare,
  Redo2,
  RotateCcw,
  Scissors,
  Sparkles,
  Split,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { SNAP_OPTIONS } from '../constants/shapes';
import type {
  MeasureUnit,
  MeshEditStateView,
  MeshEditSubMode,
  Vec3,
} from '../types/scene';
import { fmt, formatoDistancia, num } from '../utils/math';

interface MeshEditOverlayProps {
  meshEdit: MeshEditStateView;
  paso: number;
  measureUnit: MeasureUnit;
  onSetSubMode: (mode: MeshEditSubMode) => void;
  onUndo: () => void;
  onRedo: () => void;
  onExit: (commit: boolean) => void;
  onSubdivide: (cuts?: number) => void;
  onDissolve: () => void;
  onDeleteFaces: () => void;
  onMergeCoplanar: () => void;
  onPushFaces: (offsetMeters: number) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onToggleXRay: () => void;
  onFocusTarget: () => void;
  onChangeSnap: (val: number) => void;
  onSetVertexCoord: (axis: keyof Vec3, val: number) => void;
  onToggleDrawEdge: () => void;
  onCreateFace: () => void;
  onConnectEdge: () => void;
  onFillHoles: () => void;
}

interface CommandRow {
  keys: string;
  label: string;
  accent?: 'sky' | 'amber' | 'emerald' | 'red';
}

export const MeshEditOverlay: React.FC<MeshEditOverlayProps> = ({
  meshEdit,
  paso,
  measureUnit,
  onSetSubMode,
  onUndo,
  onRedo,
  onExit,
  onSubdivide,
  onDissolve,
  onDeleteFaces,
  onMergeCoplanar,
  onPushFaces,
  onSelectAll,
  onClearSelection,
  onToggleXRay,
  onFocusTarget,
  onChangeSnap,
  onSetVertexCoord,
  onToggleDrawEdge,
  onCreateFace,
  onConnectEdge,
  onFillHoles,
}) => {
  const [commandsOpen, setCommandsOpen] = useState(true);
  const [focusedAxis, setFocusedAxis] = useState<'x' | 'y' | 'z' | null>(null);
  const [coordDrafts, setCoordDrafts] = useState<Record<'x' | 'y' | 'z', string>>({
    x: '',
    y: '',
    z: '',
  });

  const stepMeters = paso > 0 ? paso : 0.1;
  const stepLabel = formatoDistancia(stepMeters, measureUnit);

  const selectionCount =
    meshEdit.subMode === 'vertex'
      ? meshEdit.selectedVertices.length
      : meshEdit.subMode === 'edge'
      ? meshEdit.selectedEdges.length
      : meshEdit.selectedFaces.length;

  const modeMeta = useMemo(() => {
    if (meshEdit.drawEdgeMode) {
      return {
        title: 'Dibujar arista',
        accentText: 'text-emerald-300',
        selectionLabel: meshEdit.drawEdgeHasStart
          ? 'Elegí el punto final'
          : 'Elegí el punto inicial',
      };
    }
    if (meshEdit.subMode === 'vertex') {
      return {
        title: 'Modo Vértice',
        accentText: 'text-sky-300',
        selectionLabel:
          selectionCount === 0
            ? 'Sin selección'
            : selectionCount === 1
            ? '1 nodo elegido'
            : `${selectionCount} nodos elegidos`,
      };
    }
    if (meshEdit.subMode === 'edge') {
      return {
        title: 'Modo Arista',
        accentText: 'text-amber-300',
        selectionLabel:
          selectionCount === 0
            ? 'Sin selección'
            : selectionCount === 1
            ? '1 arista elegida'
            : `${selectionCount} aristas elegidas`,
      };
    }
    return {
      title: 'Modo Cara',
      accentText: 'text-emerald-300',
      selectionLabel:
        selectionCount === 0
          ? 'Sin selección'
          : selectionCount === 1
          ? '1 cara elegida'
          : `${selectionCount} caras elegidas`,
    };
  }, [meshEdit.drawEdgeHasStart, meshEdit.drawEdgeMode, meshEdit.subMode, selectionCount]);

  const contextCommands = useMemo<CommandRow[]>(() => {
    if (meshEdit.drawEdgeMode) {
      return [
        {
          keys: 'Clic 1 · Clic 2',
          label: meshEdit.drawEdgeHasStart
            ? 'Completar arista hasta nodo/arista'
            : 'Elegir nodo o punto de arista',
          accent: 'emerald',
        },
        { keys: 'K', label: 'Salir de Dibujar arista' },
        { keys: 'Esc', label: meshEdit.drawEdgeHasStart ? 'Cancelar trazo actual' : 'Volver a selección', accent: 'red' },
      ];
    }
    if (meshEdit.dragDelta) {
      return [
        { keys: 'Arrastrar', label: 'Desplazar geometría en vivo', accent: 'amber' },
        { keys: 'Alt', label: 'Mantener para mover sin salto' },
        { keys: 'Esc', label: 'Cancelar movimiento actual', accent: 'red' },
      ];
    }

    if (meshEdit.subMode === 'vertex') {
      if (selectionCount === 0) {
        return [
          { keys: 'Clic', label: 'Elegir nodo sobre el sólido', accent: 'sky' },
          { keys: 'Mayús + clic', label: 'Sumar o quitar nodos' },
          { keys: 'Ctrl + A', label: 'Seleccionar todos los nodos' },
          { keys: 'X', label: meshEdit.xray ? 'Apagar Rayos X' : 'Ver nodos ocultos (Rayos X)' },
        ];
      }
      if (selectionCount === 1) {
        return [
          { keys: 'Ejes / esfera', label: 'Arrastrar nodo en 3D', accent: 'sky' },
          { keys: 'X · Y · Z', label: 'Editar posición exacta abajo' },
          { keys: 'Alt + arrastre', label: 'Mover libre sin salto de imán' },
          ...(meshEdit.canDissolve
            ? [{ keys: 'Supr', label: 'Quitar nodo sin abrir hueco', accent: 'red' as const }]
            : [{ keys: 'Mayús + clic', label: 'Sumar otro nodo para dividir' }]),
        ];
      }
      return [
        { keys: 'Ejes / esfera', label: 'Mover nodos elegidos', accent: 'sky' },
        ...(meshEdit.canConnectEdge
          ? [{ keys: 'J', label: 'Conectar 2 nodos con arista', accent: 'emerald' as const }]
          : []),
        ...(meshEdit.canCreateFace
          ? [{ keys: 'F', label: 'Crear cara con nodos elegidos', accent: 'emerald' as const }]
          : [{ keys: 'Dividir arista', label: 'Crear nodo medio entre pares', accent: 'amber' as const }]),
        ...(meshEdit.canDissolve
          ? [{ keys: 'Supr', label: 'Quitar nodos elegidos', accent: 'red' as const }]
          : []),
      ];
    }

    if (meshEdit.subMode === 'edge') {
      if (selectionCount === 0) {
        return [
          { keys: 'Clic', label: 'Elegir arista del sólido', accent: 'amber' },
          { keys: 'K', label: 'Dibujar arista entre bordes/nodos', accent: 'emerald' },
          { keys: 'Mayús + clic', label: 'Sumar o quitar aristas' },
          { keys: 'X', label: meshEdit.xray ? 'Apagar Rayos X' : 'Ver aristas ocultas (Rayos X)' },
        ];
      }
      return [
        { keys: 'Ejes / plano', label: 'Desplazar arista en 3D', accent: 'sky' },
        ...(meshEdit.canCreateFace
          ? [{ keys: 'F', label: 'Crear cara con estas aristas', accent: 'emerald' as const }]
          : [{ keys: 'Subdividir', label: 'Insertar nodo en punto medio', accent: 'amber' as const }]),
        { keys: 'K', label: 'Dibujar arista sobre caras/huecos' },
        { keys: 'Mayús + clic', label: 'Sumar otra arista' },
      ];
    }

    if (selectionCount === 0) {
      return [
        { keys: 'Clic', label: 'Elegir una cara del sólido', accent: 'emerald' },
        ...(meshEdit.openHoleCount > 0
          ? [{ keys: 'Cerrar huecos', label: 'Restaurar caras faltantes', accent: 'emerald' as const }]
          : [{ keys: 'K', label: 'Dibujar arista para dividir cara', accent: 'amber' as const }]),
        { keys: 'Mayús + clic', label: 'Sumar o quitar caras' },
        { keys: 'X', label: meshEdit.xray ? 'Apagar Rayos X' : 'Activar vista Rayos X' },
      ];
    }

    return [
      { keys: 'Flecha naranja', label: 'Empujar o hundir sobre normal', accent: 'amber' },
      { keys: 'Ejes X · Y · Z', label: 'Mover cara sobre los ejes', accent: 'sky' },
      { keys: 'Subdividir ×4', label: 'Dividir cara en 4 facetas' },
      ...(meshEdit.canDeleteFaces
        ? [{ keys: 'Supr', label: 'Borrar cara(s) elegidas', accent: 'red' as const }]
        : meshEdit.canMergeCoplanar
        ? [{ keys: 'Unir planas', label: 'Combinar caras coplanares' }]
        : [{ keys: 'Alt + arrastre', label: 'Empuje libre sin salto' }]),
    ];
  }, [
    meshEdit.canConnectEdge,
    meshEdit.canCreateFace,
    meshEdit.canDeleteFaces,
    meshEdit.canDissolve,
    meshEdit.canMergeCoplanar,
    meshEdit.dragDelta,
    meshEdit.drawEdgeHasStart,
    meshEdit.drawEdgeMode,
    meshEdit.openHoleCount,
    meshEdit.subMode,
    meshEdit.xray,
    selectionCount,
  ]);

  const snapLabel = useMemo(() => {
    const found = SNAP_OPTIONS.find((o) => Math.abs(o.value - paso) < 1e-6);
    return found ? found.label : `${fmt(paso)} m`;
  }, [paso]);

  const defaultHint = meshEdit.drawEdgeMode
    ? meshEdit.drawEdgeHasStart
      ? 'Hacé clic en otro vértice o arista para cerrar el trazo · Esc cancela'
      : 'Hacé clic en un vértice o sobre una arista para empezar a trazar · Esc sale'
    : meshEdit.subMode === 'vertex'
    ? 'Clic en un nodo · Elegí 2 para arista (J) o 3+ para cara (F)'
    : meshEdit.subMode === 'edge'
    ? 'Clic en una arista · Elegí 2+ para cara (F) o activá Dibujar (K)'
    : 'Clic en una cara · Borrá con Supr o recuperá con Cerrar huecos';

  const hasMatchingSnapOption = SNAP_OPTIONS.some(
    (o) => Math.abs(o.value - paso) < 1e-6
  );

  return (
    <>
      {/* Zone 1: Top-Center Mode & Viewport Tools Bar */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-950/88 backdrop-blur-sm border border-zinc-700/80 text-zinc-100 shadow-xl max-w-[96vw] text-xs">
        <div className="flex items-center gap-1.5 pr-2 border-r border-zinc-800 whitespace-nowrap">
          <span className={`font-semibold ${modeMeta.accentText}`}>
            {modeMeta.title}
          </span>
          <span className="text-zinc-500 hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-zinc-200 font-medium max-w-[110px] truncate hidden sm:inline">
            {meshEdit.objectName}
          </span>
          <span className="text-[10.5px] text-zinc-400 font-mono-num hidden lg:inline">
            {meshEdit.vertexCount}V · {meshEdit.edgeCount}A · {meshEdit.faceCount}C
          </span>
        </div>

        {/* Sub-mode switcher + Draw Edge */}
        <div className="inline-flex rounded-lg bg-zinc-900 border border-zinc-700/80 p-0.5 shrink-0">
          {(
            [
              { id: 'vertex' as const, label: 'Vértices', key: '1', Icon: GitCommitHorizontal },
              { id: 'edge' as const, label: 'Aristas', key: '2', Icon: Scissors },
              { id: 'face' as const, label: 'Caras', key: '3', Icon: Layers },
            ] as const
          ).map(({ id, label, key, Icon }) => {
            const active = !meshEdit.drawEdgeMode && meshEdit.subMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSetSubMode(id)}
                title={`${label} (Atajo ${key})`}
                className={`px-2 py-1 rounded-md text-[11.5px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-sky-500 text-zinc-950 font-semibold'
                    : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
                <span
                  className={`text-[10px] font-mono-num px-1 rounded hidden sm:inline ${
                    active ? 'bg-sky-700/25 text-zinc-950' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {key}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-testid="mesh-draw-edge-btn"
          aria-pressed={meshEdit.drawEdgeMode}
          onClick={onToggleDrawEdge}
          title="Dibujar arista haciendo clic entre vértices o aristas (Atajo K)"
          className={`px-2 py-1 rounded-lg border text-[11.5px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
            meshEdit.drawEdgeMode
              ? 'border-emerald-400 bg-emerald-500 text-zinc-950 font-semibold'
              : 'border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-zinc-200'
          }`}
        >
          <PenTool className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden md:inline">Dibujar arista</span>
          <span
            className={`text-[10px] font-mono-num px-1 rounded hidden sm:inline ${
              meshEdit.drawEdgeMode ? 'bg-emerald-700/25 text-zinc-950' : 'bg-zinc-800 text-zinc-400'
            }`}
          >
            K
          </span>
        </button>

        {/* Viewport Assist Controls (X-Ray, Focus, Snap Step, Commands HUD toggle) */}
        <div className="flex items-center gap-1 pl-1 border-l border-zinc-800 shrink-0">
          <button
            type="button"
            onClick={onToggleXRay}
            aria-pressed={meshEdit.xray}
            title="Ver y elegir nodos/aristas detrás del sólido (Atajo X)"
            className={`px-2 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
              meshEdit.xray
                ? 'border-sky-400/75 bg-sky-500/20 text-sky-200'
                : 'border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-zinc-300'
            }`}
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">Rayos X</span>
          </button>

          <button
            type="button"
            onClick={onFocusTarget}
            title="Centrar cámara en la selección o el objeto"
            className="p-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white shrink-0 transition-colors"
          >
            <Crosshair className="w-3.5 h-3.5" />
          </button>

          <label
            className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg border border-zinc-700/80 bg-zinc-900 text-[11px] text-zinc-300 shrink-0"
            title="Salto de precisión al arrastrar (Atajo G para alternar, Alt para mover libre)"
          >
            <span className="text-zinc-400 hidden lg:inline whitespace-nowrap">Paso</span>
            <select
              aria-label="Salto de imán al editar"
              value={String(paso)}
              onChange={(e) => onChangeSnap(Number(e.target.value))}
              className="bg-transparent text-zinc-100 font-mono-num text-[11px] focus:outline-none cursor-pointer"
            >
              {!hasMatchingSnapOption && (
                <option value={String(paso)} className="bg-zinc-900 text-zinc-100">
                  {snapLabel}
                </option>
              )}
              {SNAP_OPTIONS.map((opt) => (
                <option
                  key={opt.label}
                  value={String(opt.value)}
                  className="bg-zinc-900 text-zinc-100"
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => setCommandsOpen((o) => !o)}
            aria-pressed={commandsOpen}
            title={commandsOpen ? 'Ocultar HUD de comandos' : 'Mostrar HUD de comandos'}
            className={`px-2 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
              commandsOpen
                ? 'border-zinc-600 bg-zinc-800 text-white'
                : 'border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-zinc-300'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden xl:inline">Comandos</span>
          </button>
        </div>

        {/* Undo / Redo */}
        <div className="flex items-center gap-1 pl-1 border-l border-zinc-800 shrink-0">
          <button
            type="button"
            disabled={!meshEdit.canUndoEdit}
            onClick={onUndo}
            title="Deshacer edición (Ctrl+Z)"
            className="p-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 disabled:opacity-35 disabled:pointer-events-none"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!meshEdit.canRedoEdit}
            onClick={onRedo}
            title="Rehacer edición (Ctrl+Y)"
            className="p-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 disabled:opacity-35 disabled:pointer-events-none"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Discard & Done */}
        <div className="flex items-center gap-1 pl-1 border-l border-zinc-800 shrink-0">
          {meshEdit.dirty && (
            <button
              type="button"
              onClick={() => onExit(false)}
              title="Descartar cambios de esta sesión de edición"
              className="px-2 py-1 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-red-950/70 hover:border-red-500/60 text-zinc-300 hover:text-red-200 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              <span className="hidden sm:inline">Descartar</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onExit(true)}
            title="Aplicar y salir del modo edición (Tab o Esc)"
            className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-[11.5px] flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>Listo</span>
            <span className="text-[10px] font-mono-num opacity-75 hidden sm:inline">
              (Tab)
            </span>
          </button>
        </div>
      </div>

      {/* Zone 2: Top-Left Contextual Active Commands HUD */}
      {commandsOpen && (
        <div className="hidden sm:block absolute top-16 left-3 z-20 pointer-events-auto w-[256px] rounded-xl bg-zinc-950/88 backdrop-blur-sm border border-zinc-700/80 text-zinc-100 shadow-xl p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-zinc-800">
            <div className="min-w-0">
              <div className={`text-[11.5px] font-semibold leading-tight ${modeMeta.accentText}`}>
                {modeMeta.title}
              </div>
              <div className="text-[10.5px] text-zinc-400 font-mono-num truncate">
                {modeMeta.selectionLabel}
                {meshEdit.xray ? ' · Rayos X' : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCommandsOpen(false)}
              title="Ocultar HUD de comandos"
              className="p-1 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5">
            {contextCommands.map((cmd) => (
              <div
                key={`${cmd.keys}-${cmd.label}`}
                className="flex items-center justify-between gap-2 text-[11px]"
              >
                <kbd
                  className={`px-1.5 py-0.5 rounded border font-mono-num text-[10px] whitespace-nowrap shrink-0 ${
                    cmd.accent === 'sky'
                      ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                      : cmd.accent === 'amber'
                      ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                      : cmd.accent === 'emerald'
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                      : cmd.accent === 'red'
                      ? 'bg-red-950/70 border-red-500/50 text-red-200'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                  }`}
                >
                  {cmd.keys}
                </kbd>
                <span className="text-zinc-300 text-right leading-tight">
                  {cmd.label}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-1.5 border-t border-zinc-800 flex items-center justify-between text-[10px] text-zinc-400">
            <span>1 · 2 · 3 cambiar modo</span>
            <span className="font-mono-num">
              {paso > 0 ? `Imán ${snapLabel}` : 'Movimiento libre'}
            </span>
          </div>
          <div className="text-[10px] text-zinc-500 leading-tight">
            Afuera: orbitar · Clic der.: mover · Rueda: zoom
          </div>
        </div>
      )}

      {/* Zone 3: Bottom-Center Contextual Action & Precision Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-950/88 backdrop-blur-sm border border-zinc-700/80 text-zinc-100 shadow-xl max-w-[96vw] text-[11.5px]">
        {/* Readout */}
        <div className="pr-2 border-r border-zinc-800 font-mono-num whitespace-nowrap">
          {meshEdit.dragDelta ? (
            <span className="text-amber-300 font-semibold">
              Δ {meshEdit.dragDelta.x >= 0 ? '+' : ''}
              {fmt(meshEdit.dragDelta.x, 2)}, {meshEdit.dragDelta.y >= 0 ? '+' : ''}
              {fmt(meshEdit.dragDelta.y, 2)}, {meshEdit.dragDelta.z >= 0 ? '+' : ''}
              {fmt(meshEdit.dragDelta.z, 2)} m
            </span>
          ) : meshEdit.activeMetricLabel ? (
            <span className="text-sky-300 font-medium">
              {meshEdit.activeMetricLabel}
            </span>
          ) : meshEdit.hoveredInfo ? (
            <span className="text-zinc-200">{meshEdit.hoveredInfo.label}</span>
          ) : (
            <span className="font-sans text-zinc-400">{defaultHint}</span>
          )}
        </div>

        {/* Inline XYZ Precision Inputs (edit coordinates without touching RightPanel) */}
        {meshEdit.selectedVertexCoord && !meshEdit.dragDelta && (
          <div className="flex items-center gap-1 pr-2 border-r border-zinc-800">
            {(['x', 'y', 'z'] as const).map((ax) => {
              const displayVal =
                focusedAxis === ax
                  ? coordDrafts[ax]
                  : fmt(meshEdit.selectedVertexCoord![ax]);
              return (
                <label
                  key={ax}
                  className="flex items-center gap-0.5 text-[10.5px]"
                  title={`Coordenada ${ax.toUpperCase()} de la selección (m)`}
                >
                  <span
                    className={`font-semibold uppercase ${
                      ax === 'x'
                        ? 'text-red-400'
                        : ax === 'y'
                        ? 'text-emerald-400'
                        : 'text-sky-400'
                    }`}
                  >
                    {ax}
                  </span>
                  <input
                    type="text"
                    value={displayVal}
                    onFocus={() => {
                      setCoordDrafts((prev) => ({
                        ...prev,
                        [ax]: fmt(meshEdit.selectedVertexCoord![ax]),
                      }));
                      setFocusedAxis(ax);
                    }}
                    onBlur={() => setFocusedAxis(null)}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setCoordDrafts((prev) => ({ ...prev, [ax]: raw }));
                      const parsed = num(raw);
                      if (Number.isFinite(parsed)) {
                        onSetVertexCoord(ax, parsed);
                      }
                    }}
                    className="w-12 px-1 py-0.5 rounded border border-zinc-700 bg-zinc-900 focus:border-sky-400 focus:outline-none text-zinc-100 font-mono-num text-[11px] text-right"
                  />
                </label>
              );
            })}
            <span className="text-[10px] text-zinc-500 font-mono-num">m</span>
          </div>
        )}

        {/* Sub-mode contextual tools */}
        {!meshEdit.drawEdgeMode && meshEdit.subMode === 'vertex' && (
          <>
            {meshEdit.selectedVertices.length === 2 && (
              <button
                type="button"
                data-testid="mesh-connect-edge-btn"
                disabled={!meshEdit.canConnectEdge}
                onClick={onConnectEdge}
                title="Trazar una arista entre los 2 vértices elegidos (Atajo J)"
                className="px-2 py-1 rounded-lg border border-emerald-500/60 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-medium flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-35 disabled:pointer-events-none"
              >
                <PenTool className="w-3.5 h-3.5 shrink-0" />
                <span>Conectar arista (J)</span>
              </button>
            )}
            {meshEdit.selectedVertices.length >= 3 && (
              <button
                type="button"
                data-testid="mesh-create-face-btn"
                disabled={!meshEdit.canCreateFace}
                onClick={onCreateFace}
                title="Crear una cara cerrando los vértices seleccionados (Atajo F)"
                className="px-2 py-1 rounded-lg border border-emerald-500/60 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-medium flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-35 disabled:pointer-events-none"
              >
                <PlusSquare className="w-3.5 h-3.5 shrink-0" />
                <span>Crear cara (F)</span>
              </button>
            )}
            <button
              type="button"
              disabled={meshEdit.selectedVertices.length < 2}
              onClick={() => onSubdivide(1)}
              title="Divide la arista entre los vértices seleccionados creando un nodo en el punto medio"
              className="px-2 py-1 rounded-lg border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 font-medium flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-35 disabled:pointer-events-none"
            >
              <Split className="w-3.5 h-3.5 shrink-0" />
              <span>Dividir arista</span>
            </button>
            <button
              type="button"
              disabled={!meshEdit.canDissolve}
              onClick={onDissolve}
              title="Quitar nodo(s) seleccionados manteniendo el volumen cerrado (Supr)"
              className="px-2 py-1 rounded-lg border border-red-500/50 bg-red-950/60 hover:bg-red-900/70 text-red-200 font-medium flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-35 disabled:pointer-events-none"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>Quitar nodo</span>
            </button>
          </>
        )}

        {!meshEdit.drawEdgeMode && meshEdit.subMode === 'edge' && (
          <>
            <button
              type="button"
              data-testid="mesh-create-face-btn"
              disabled={!meshEdit.canCreateFace}
              onClick={onCreateFace}
              title="Crear una cara nueva a partir de las aristas seleccionadas (Atajo F)"
              className="px-2 py-1 rounded-lg border border-emerald-500/60 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-medium flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-35 disabled:pointer-events-none"
            >
              <PlusSquare className="w-3.5 h-3.5 shrink-0" />
              <span>Crear cara (F)</span>
            </button>
            <button
              type="button"
              disabled={meshEdit.selectedEdges.length === 0}
              onClick={() => onSubdivide(1)}
              title="Inserta un vértice en el punto medio de las aristas seleccionadas"
              className="px-2 py-1 rounded-lg border border-amber-500/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 font-medium flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-35 disabled:pointer-events-none"
            >
              <Split className="w-3.5 h-3.5 shrink-0" />
              <span>Subdividir arista</span>
            </button>
          </>
        )}

        {!meshEdit.drawEdgeMode && meshEdit.subMode === 'face' && (
          <>
            <button
              type="button"
              onClick={() => onSubdivide(1)}
              title={
                meshEdit.selectedFaces.length > 0
                  ? 'Dividir en 4 las caras seleccionadas'
                  : 'Dividir en 4 todas las caras del sólido'
              }
              className="px-2 py-1 rounded-lg border border-amber-500/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 font-medium flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Grid2x2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                {meshEdit.selectedFaces.length > 0
                  ? 'Subdividir cara (×4)'
                  : 'Subdividir todo (×4)'}
              </span>
            </button>
            {meshEdit.selectedFaces.length > 0 && (
              <div className="inline-flex items-center gap-1 pl-1 border-l border-zinc-800 shrink-0">
                <button
                  type="button"
                  onClick={() => onPushFaces(-stepMeters)}
                  title={`Hundir cara ${stepLabel} hacia adentro`}
                  className="px-2 py-1 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-mono-num flex items-center gap-0.5 whitespace-nowrap shrink-0"
                >
                  <Minus className="w-3 h-3 shrink-0" />
                  <span>{stepLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onPushFaces(stepMeters)}
                  title={`Empujar cara ${stepLabel} hacia afuera`}
                  className="px-2 py-1 rounded-lg border border-sky-500/50 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 font-mono-num flex items-center gap-0.5 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3 h-3 shrink-0" />
                  <span>{stepLabel}</span>
                </button>
              </div>
            )}
            {meshEdit.canMergeCoplanar && (
              <button
                type="button"
                onClick={onMergeCoplanar}
                title="Unir caras planas contiguas que tengan la misma orientación"
                className="px-2 py-1 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-medium whitespace-nowrap shrink-0"
              >
                Unir planas
              </button>
            )}
            <button
              type="button"
              disabled={!meshEdit.canDeleteFaces}
              onClick={onDeleteFaces}
              title={
                meshEdit.selectedFaces.length > 0 && !meshEdit.canDeleteFaces
                  ? 'Tiene que quedar al menos 1 cara en la figura'
                  : 'Borrar cara(s) seleccionadas (Supr)'
              }
              className="px-2 py-1 rounded-lg border border-red-500/50 bg-red-950/60 hover:bg-red-900/70 text-red-200 font-medium flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-35 disabled:pointer-events-none"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>Borrar cara(s)</span>
            </button>
          </>
        )}

        {meshEdit.openHoleCount > 0 && (
          <button
            type="button"
            data-testid="mesh-fill-holes-btn"
            onClick={onFillHoles}
            title="Cerrar los huecos abiertos reconstruyendo las caras faltantes"
            className="px-2 py-1 rounded-lg border border-rose-400/70 bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0 text-rose-300" />
            <span>
              {meshEdit.openHoleCount === 1
                ? 'Cerrar hueco'
                : `Cerrar huecos (${meshEdit.openHoleCount})`}
            </span>
          </button>
        )}

        {/* Selection helpers */}
        <div className="flex items-center gap-1 pl-1 border-l border-zinc-800 shrink-0">
          <button
            type="button"
            onClick={onSelectAll}
            title="Seleccionar todos los elementos del modo actual (Ctrl+A)"
            className="px-2 py-1 rounded-lg border border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 whitespace-nowrap shrink-0"
          >
            Todo
          </button>
          {selectionCount > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              title="Limpiar selección"
              className="px-1.5 py-1 rounded-lg border border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 flex items-center gap-0.5 whitespace-nowrap shrink-0"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </>
  );
};

import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDownToLine,
  Box,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  Crosshair,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  FolderOpen,
  Gamepad2,
  GitCommitHorizontal,
  Grid2x2,
  Layers,
  Link2,
  Lock,
  Maximize2,
  Minimize2,
  Minus,
  Palette,
  Pause,
  PenTool,
  Play,
  Plus,
  PlusSquare,
  RotateCcw,
  RotateCw,
  Scissors,
  Sparkles,
  Split,
  Square,
  StickyNote,
  Sun,
  Trash2,
  Type,
  Unlock,
  Upload,
  Video,
  Waves,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  CollectibleBehaviorPanel,
  MotionBehaviorPanel,
  NpcBehaviorPanel,
  TriggersBehaviorPanel,
  VehicleBehaviorPanel,
} from './GameBehaviorPanels';
import { IndeterminateCheckbox } from './IndeterminateCheckbox';
import { PATTERNS, SHAPE_DEFS } from '../constants/shapes';
import type {
  AlignKind,
  AlignReference,
  EngineSnapshot,
  MeshEditSubMode,
  ObjectCollectibleConfig,
  ObjectMotionConfig,
  ObjectNpcConfig,
  ObjectTriggerRule,
  ObjectVehicleConfig,
  PatternName,
  PbrMaterialConfig,
  PbrPresetId,
  PbrTextureSlot,
  ResourceNodeConfig,
  RtsResourceType,
  SceneObjectView,
  StickyNoteColor,
  SurfaceEffect,
  Vec3,
} from '../types/scene';
import { areaP, cruza, fmt, num, perimP } from '../utils/math';
import {
  getPbrPresetDef,
  PBR_PRESETS,
  PBR_TEXTURE_SLOTS,
  SKIN_TONES,
} from '../utils/pbrTextures';
import {
  MAX_SUN_AZIMUTH_DEG,
  MAX_SUN_ELEVATION_DEG,
  MIN_SUN_AZIMUTH_DEG,
  MIN_SUN_ELEVATION_DEG,
} from '../utils/solarMath';
import { STICKY_NOTE_COLORS } from './StickyNotesOverlay';
import { RTS_RESOURCE_META, RTS_RESOURCE_TYPES } from '../utils/rts';

interface RightPanelProps {
  snapshot: EngineSnapshot;
  onUpdateObjPos: (axis: keyof Vec3, val: number) => void;
  onUpdateObjSize: (axis: keyof Vec3, val: number) => void;
  onUpdateObjRadius: (r: number) => void;
  onUpdateObjScale: (pct: number) => void;
  onUpdateObjRot: (field: 'gi' | 'inc', val: number) => void;
  onUpdateObjAppearance: (patch: { co?: string; wf?: boolean }) => void;
  onUpdateObjMaterial: (patch: {
    opacity?: number;
    shininess?: number;
    specularColor?: string;
    surfaceEffect?: SurfaceEffect;
    co?: string;
    col?: boolean;
  }) => void;
  onApplyPbrPreset: (preset: PbrPresetId | null, skinTone?: string) => void;
  onUpdateObjPbr: (patch: Partial<PbrMaterialConfig>) => void;
  onUploadPbrMap: (slot: PbrTextureSlot, file: File) => void;
  onSetPbrMapId: (slot: PbrTextureSlot, imgId: string | null) => void;
  onClearObjPbr: () => void;
  onToggleObjectShowDims: (uid: number, show: boolean) => void;
  onSetObjShadow: (enabled: boolean) => void;
  onSetObjSunRay: (enabled: boolean) => void;
  onToggleLock: () => void;
  onSetObjCollision: (col: boolean) => void;
  onSetObjDynamic: (dyn: boolean) => void;
  onSetObjClimbable: (climbable: boolean) => void;
  onSetObjHazard: (hazard: boolean) => void;
  onUpdateObjPhysics: (patch: { mass?: number; bounce?: number }) => void;
  onSetObjTriggerZone: (enabled: boolean) => void;
  onSetObjTriggers: (rules: ObjectTriggerRule[]) => void;
  onSetObjCollectible: (config: ObjectCollectibleConfig | null) => void;
  onSetObjVehicle: (config: ObjectVehicleConfig | null) => void;
  onSetObjNpc: (config: ObjectNpcConfig | null) => void;
  onAddNpcWaypointHere: () => void;
  onToggleNpcPlaceWaypoint: (uid?: number) => void;
  onToggleNpcPreview: (uid?: number) => void;
  onReplaceObjCollectibleMesh: (files: FileList) => void;
  onSetObjMotionPreset: (presetId: string) => void;
  onSetObjMotion: (motion: ObjectMotionConfig | null) => void;
  onCaptureObjMotionKeyframe: (slotId?: string) => void;
  onGoToObjMotionKeyframe: (kfId: string) => void;
  onDeleteObjMotionKeyframe: (kfId: string) => void;
  onToggleObjMotionPreview: (uid?: number) => void;
  onPlaceOnFloor: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onAlignObj: (kind: AlignKind) => void;
  onAlignGroup: (kind: AlignKind) => void;
  onAlignMarked: (kind: AlignKind, reference: AlignReference) => void;
  onRemoveFromGroup: () => void;
  onExtrude: (sg: 1 | -1, thickness: number) => void;
  onInvertExtrude: () => void;
  onFlattenExtrude: () => void;
  onOpenVertexEditor: (uid: number) => void;
  onSubdivideFaces: (uid: number, cuts?: number) => void;
  onOpenTextEditor: (uid: number) => void;
  onSetTextureMode: (mode: '' | PatternName | 'img') => boolean;
  onUpdatePattern: (patch: { c1?: string; c2?: string; s?: number }) => void;
  onSetImageId: (imgId: string) => void;
  onUploadImageTexture: (file: File) => void;
  onRenameGroup: (name: string) => void;
  onUpdateGroupPos: (axis: keyof Vec3, val: number) => void;
  onUpdateGroupSize: (axis: keyof Vec3, val: number) => void;
  onScaleGroupPercent: (pct: number, resetAfter?: boolean) => void;
  onUpdateGroupRot: (field: 'gi' | 'inc', val: number) => void;
  onRotateGroupRelative: (deltaDeg: Partial<Vec3>) => void;
  onUpdateGroupAppearance: (patch: { co?: string; wf?: boolean }) => void;
  onSetGroupCollision: (col: boolean) => void;
  onSetGroupDynamic: (dyn: boolean) => void;
  onSetGroupClimbable: (climbable: boolean) => void;
  onSetGroupHazard: (hazard: boolean) => void;
  onSetGroupShadow: (enabled: boolean) => void;
  onSetGroupSunRay: (enabled: boolean) => void;
  onToggleGroupLock: () => void;
  onDuplicateGroup: () => void;
  onPlaceGroupOnFloor: () => void;
  onDeleteGroup: () => void;
  onUngroup: () => void;
  onSetGroupTriggerZone: (enabled: boolean) => void;
  onSetGroupTriggers: (rules: ObjectTriggerRule[]) => void;
  onSetGroupCollectible: (config: ObjectCollectibleConfig | null) => void;
  onSetGroupVehicle: (config: ObjectVehicleConfig | null) => void;
  onSetGroupMotionPreset: (presetId: string) => void;
  onSetGroupMotion: (motion: ObjectMotionConfig | null) => void;
  onCaptureGroupMotionKeyframe: (slotId?: string) => void;
  onGoToGroupMotionKeyframe: (kfId: string) => void;
  onDeleteGroupMotionKeyframe: (kfId: string) => void;
  onToggleGroupMotionPreview: (gid?: number) => void;
  onSelectGroupById: (gid: number) => void;
  onUpdateMarkedPos: (axis: keyof Vec3, val: number) => void;
  onUpdateMarkedSize: (axis: keyof Vec3, val: number) => void;
  onScaleMarkedPercent: (pct: number, resetAfter?: boolean) => void;
  onUpdateMarkedRot: (field: 'gi' | 'inc', val: number) => void;
  onUpdateMarkedAppearance: (patch: { co?: string; wf?: boolean }) => void;
  onSetMarkedCollision: (col: boolean) => void;
  onSetMarkedDynamic: (dyn: boolean) => void;
  onSetMarkedClimbable: (climbable: boolean) => void;
  onSetMarkedHazard: (hazard: boolean) => void;
  onSetMarkedShadow: (enabled: boolean) => void;
  onSetMarkedSunRay: (enabled: boolean) => void;
  onChangeSunElevation: (deg: number, commit?: boolean) => void;
  onChangeSunAzimuth: (deg: number, commit?: boolean) => void;
  onSetMarkedLock: (locked: boolean) => void;
  onPlaceMarkedOnFloor: () => void;
  onDuplicateMarked: () => void;
  onDeleteMarked: () => void;
  onGroupMarked: () => void;
  onClearMarked: () => void;
  onEndScaleSession: () => void;
  onUpdateSegmentEndpoints: (uid: number, a: Vec3, b: Vec3) => void;
  onAutocomplete: () => void;
  onSelectMeasureVertex: (id: string, vIdx: 0 | 1 | 2 | null) => void;
  onUpdateMeasureVertex: (id: string, vIdx: 0 | 1 | 2, coords: Vec3) => void;
  onStartRelocateMeasureVertex: (id: string, vIdx: 0 | 1 | 2) => void;
  onDeleteMeasure: (id: string) => void;
  onAddNoteToObject: (uid: number) => void;
  onSelectNote: (id: string | null) => void;
  onUpdateNote: (
    id: string,
    patch: { text?: string; color?: StickyNoteColor; offset?: Vec3 }
  ) => void;
  onDeleteNote: (id: string) => void;
  onFocusNoteTarget: (id: string) => void;
  onSetNoteMinimized: (id: string, minimized: boolean) => void;
  onSetAllNotesMinimized: (minimized: boolean) => void;
  rightNotesOpen: boolean;
  onOpenNotesPanel: () => void;
  onCloseNotesPanel: () => void;
  onToggleNotesVisible: () => void;
  onToggleNoteMode: () => void;
  onSelectObjectByUid: (uid: number) => void;
  onClearSelection?: () => void;
  onCaptureKeyframe: (slotId?: string) => void;
  onRenameKeyframe: (id: string, label: string) => void;
  onMoveKeyframe: (id: string, dir: -1 | 1) => void;
  onDeleteKeyframe: (id: string) => void;
  onClearKeyframes: () => void;
  onGoToKeyframe: (id: string) => void;
  onPlayKeyframes: () => void;
  onPauseKeyframes: () => void;
  onStopKeyframes: () => void;
  onSetKeyframeLoop: (loop: boolean) => void;
  onSetKeyframeDuration: (sec: number) => void;
  onSeekKeyframes: (progress: number) => void;
  onSetKeyframeSubtitle: (id: string, subtitle: string) => void;
  onSetKeyframeItemDuration: (id: string, sec: number | null) => void;
  onSetIntroEnabled: (enabled: boolean) => void;
  onSetIntroTitle: (title: string) => void;
  onPreviewIntro: () => void;
  onEnterMeshEdit: (uid?: number) => void;
  onExitMeshEdit: (commit: boolean) => void;
  onSetMeshEditSubMode: (mode: MeshEditSubMode) => void;
  onSetMeshVertexCoord: (axis: keyof Vec3, val: number) => void;
  onSubdivideMeshEdit: (cuts?: number) => void;
  onDissolveMeshEdit: () => void;
  onDeleteMeshEditFaces: () => void;
  onMergeCoplanarMeshEdit: () => void;
  onPushMeshEditFaces: (offsetMeters: number) => void;
  onSelectAllMeshEdit: () => void;
  onClearMeshEditSelection: () => void;
  onToggleMeshEditDrawEdge: () => void;
  onCreateMeshEditFace: () => void;
  onConnectMeshEditEdge: () => void;
  onFillMeshEditHoles: () => void;
  onUpdateObjResourceNode: (patch: Partial<ResourceNodeConfig>) => void;
  onClearObjResourceNode: () => void;
}

const MathMetricsBox: React.FC<{ obj: SceneObjectView; is2DMode: boolean }> = ({
  obj,
  is2DMode,
}) => {
  const def = SHAPE_DEFS[obj.tipo];
  const pl2 = !!def?.is2D;
  const ex = obj.tipo === 'Extruido';
  const dx = obj.d.x;
  const dy = obj.d.y;
  const dz = obj.d.z;
  const mul = is2DMode ? 100 : 1;
  const mul2 = mul * mul;
  const u1 = is2DMode ? 'cm' : 'm';
  const u2 = is2DMode ? 'cm²' : 'm²';
  const crosses = !!(obj.pts && cruza(obj.pts));

  const lines: { label: string; value: string }[] = [];
  if (ex) {
    const t0 = SHAPE_DEFS[obj.f0 || 'Rectángulo'];
    if (obj.exacto && t0) {
      if (t0 === SHAPE_DEFS['Círculo'] && Math.abs(dx - dy) < 1e-4) {
        lines.push({
          label: 'Radio base (r)',
          value: `${fmt((dx / 2) * mul)} ${u1}`,
        });
      }
      lines.push({
        label: `Área de la base (${t0.formula})`,
        value: `${fmt(t0.volFactor * dx * dy * mul2)} ${u2}`,
      });
      if (t0.perimFn) {
        lines.push({
          label: `Perímetro base (${t0.perimFormula})`,
          value: `${fmt(t0.perimFn(dx, dy) * mul)} ${u1}`,
        });
      }
      lines.push({
        label: 'Volumen (área · Z)',
        value: `${fmt(t0.volFactor * dx * dy * dz)} m³`,
      });
    } else if (obj.pts) {
      const A = areaP(obj.pts) * dx * dy;
      lines.push({
        label: 'Área base (polígono)',
        value: `${fmt(A * mul2)} ${u2}`,
      });
      lines.push({
        label: 'Perímetro base',
        value: `${fmt(perimP(obj.pts, dx, dy) * mul)} ${u1}`,
      });
      lines.push({
        label: 'Volumen (área · Z)',
        value: `${fmt(A * dz)} m³`,
      });
    }
  } else if (pl2 && obj.pts) {
    lines.push({
      label: 'Área = ½·|Σ(xᵢ·yᵢ₊₁ − xᵢ₊₁·yᵢ)|',
      value: `${fmt(areaP(obj.pts) * dx * dy * mul2)} ${u2}`,
    });
    lines.push({
      label: 'Perímetro (suma de lados)',
      value: `${fmt(perimP(obj.pts, dx, dy) * mul)} ${u1}`,
    });
  } else if (pl2 && def) {
    if (obj.tipo === 'Círculo' && Math.abs(dx - dy) < 1e-4) {
      lines.push({
        label: 'Radio (r)',
        value: `${fmt((dx / 2) * mul)} ${u1}`,
      });
    }
    lines.push({
      label: `Área (${def.formula})`,
      value: `${fmt(def.volFactor * dx * dy * mul2)} ${u2}`,
    });
    if (def.perimFn) {
      lines.push({
        label: `Perímetro (${def.perimFormula})`,
        value: `${fmt(def.perimFn(dx, dy) * mul)} ${u1}`,
      });
    }
  } else if (def && def.volFactor > 0) {
    if (
      (obj.tipo === 'Esfera' &&
        Math.abs(dx - dy) < 1e-4 &&
        Math.abs(dx - dz) < 1e-4) ||
      ((obj.tipo === 'Cilindro' || obj.tipo === 'Cono') &&
        Math.abs(dx - dy) < 1e-4)
    ) {
      lines.push({
        label: 'Radio (r)',
        value: `${fmt((dx / 2) * mul)} ${u1}`,
      });
    }
    lines.push({
      label: `Volumen (${def.formula})`,
      value: `${fmt(def.volFactor * dx * dy * dz)} m³`,
    });
  } else if (obj.tipo === 'Segmento' && obj.endpoints) {
    const { a, b } = obj.endpoints;
    const ddx = b.x - a.x;
    const ddy = b.y - a.y;
    const ddz = b.z - a.z;
    const len = Math.hypot(ddx, ddy, ddz);
    lines.push({ label: 'Longitud (L)', value: `${fmt(len * mul)} ${u1}` });
    lines.push({ label: 'ΔX', value: `${fmt(ddx * mul)} ${u1}` });
    lines.push({ label: 'ΔY', value: `${fmt(ddy * mul)} ${u1}` });
    if (!is2DMode) {
      lines.push({ label: 'ΔZ', value: `${fmt(ddz * mul)} ${u1}` });
    }
  } else if (obj.tipo === 'Punto') {
    lines.push({
      label: is2DMode ? 'Coordenada (x ; y)' : 'Coordenada (x ; y ; z)',
      value: is2DMode
        ? `(${fmt(obj.p.x * mul)} ; ${fmt(obj.p.y * mul)}) ${u1}`
        : `(${fmt(obj.p.x)} ; ${fmt(obj.p.y)} ; ${fmt(obj.p.z)})`,
    });
  } else if (obj.tipo === 'Malla' && obj.meshMetrics) {
    lines.push({
      label: 'Volumen aproximado',
      value: `${fmt(obj.meshMetrics.volume)} m³`,
    });
    lines.push({
      label: 'Superficie total',
      value: `${fmt(obj.meshMetrics.surfaceArea * mul2)} ${u2}`,
    });
    if (obj.meshMetrics.faceCount) {
      lines.push({
        label: 'Caras / Vértices',
        value: `${obj.meshMetrics.faceCount} / ${obj.meshMetrics.vertexCount ?? '—'}`,
      });
    }
  }

  return (
    <div className="rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/50 p-2.5 space-y-1.5 text-xs">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        Métricas matemáticas
      </div>
      {lines.map((l) => (
        <div key={l.label} className="flex items-baseline justify-between gap-2">
          <span className="text-[11.5px] text-zinc-600 dark:text-zinc-400 leading-tight">
            {l.label}
          </span>
          <span className="font-mono-num font-semibold text-zinc-900 dark:text-zinc-100 shrink-0">
            {l.value}
          </span>
        </div>
      ))}
      {crosses && (
        <div className="text-[11px] font-medium text-red-600 dark:text-red-400">
          ⚠ Los lados del polígono se cruzan.
        </div>
      )}
      <div
        className={`text-[11px] font-medium pt-0.5 ${
          obj.outOfBounds
            ? 'text-red-600 dark:text-red-400'
            : 'text-emerald-600 dark:text-emerald-400'
        }`}
      >
        {obj.outOfBounds
          ? is2DMode
            ? '⚠ Sale de la hoja A4'
            : '⚠ Sale del espacio de trabajo'
          : is2DMode
          ? '✓ Dentro de la hoja A4'
          : '✓ Dentro del espacio de trabajo'}
      </div>
    </div>
  );
};

interface AlignmentSectionProps {
  is2DMode: boolean;
  disabled: boolean;
  allowSelectionRef?: boolean;
  onAlign: (kind: AlignKind, reference: AlignReference) => void;
}

const AlignmentSection: React.FC<AlignmentSectionProps> = ({
  is2DMode,
  disabled,
  allowSelectionRef = false,
  onAlign,
}) => {
  const [reference, setReference] = useState<AlignReference>('workspace');
  const effectiveRef: AlignReference = allowSelectionRef ? reference : 'workspace';
  const refLabel =
    effectiveRef === 'selection'
      ? 'selección'
      : is2DMode
      ? 'hoja A4'
      : 'área de trabajo';

  return (
    <div className="rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/70 dark:bg-zinc-800/40 p-2 space-y-1.5">
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
          Alineación
        </span>
        {allowSelectionRef ? (
          <div className="inline-flex rounded border border-zinc-200 dark:border-zinc-700 overflow-hidden text-[10px]">
            <button
              type="button"
              onClick={() => setReference('workspace')}
              className={`px-1.5 py-0.5 ${
                effectiveRef === 'workspace'
                  ? 'bg-sky-600 text-white font-medium'
                  : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              Área
            </button>
            <button
              type="button"
              onClick={() => setReference('selection')}
              className={`px-1.5 py-0.5 border-l border-zinc-200 dark:border-zinc-700 ${
                effectiveRef === 'selection'
                  ? 'bg-sky-600 text-white font-medium'
                  : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              Entre sí
            </button>
          </div>
        ) : (
          <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
            {is2DMode ? 'Hoja A4' : 'Área de trabajo'}
          </span>
        )}
      </div>

      {/* Horizontal X alignment */}
      <div className="grid grid-cols-3 gap-1">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onAlign('left', effectiveRef)}
          title={`Alinear al borde izquierdo (${refLabel})`}
          className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10.5px] flex items-center justify-center gap-1 disabled:opacity-40"
        >
          <AlignStartVertical className="w-3 h-3 shrink-0" />
          <span>Izq.</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onAlign('centerX', effectiveRef)}
          title={`Centrar en X (${refLabel})`}
          className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10.5px] flex items-center justify-center gap-1 disabled:opacity-40"
        >
          <AlignCenterVertical className="w-3 h-3 shrink-0" />
          <span>Centro X</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onAlign('right', effectiveRef)}
          title={`Alinear al borde derecho (${refLabel})`}
          className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10.5px] flex items-center justify-center gap-1 disabled:opacity-40"
        >
          <AlignEndVertical className="w-3 h-3 shrink-0" />
          <span>Der.</span>
        </button>
      </div>

      {/* Vertical / Depth Y alignment */}
      <div className="grid grid-cols-3 gap-1">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onAlign('top', effectiveRef)}
          title={
            is2DMode
              ? `Alinear al borde superior (${refLabel})`
              : `Alinear al borde posterior / fondo (${refLabel})`
          }
          className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10.5px] flex items-center justify-center gap-1 disabled:opacity-40"
        >
          <AlignStartHorizontal className="w-3 h-3 shrink-0" />
          <span>{is2DMode ? 'Arriba' : 'Fondo'}</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onAlign('centerY', effectiveRef)}
          title={`Centrar en Y (${refLabel})`}
          className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10.5px] flex items-center justify-center gap-1 disabled:opacity-40"
        >
          <AlignCenterHorizontal className="w-3 h-3 shrink-0" />
          <span>Centro Y</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onAlign('bottom', effectiveRef)}
          title={
            is2DMode
              ? `Alinear al borde inferior (${refLabel})`
              : `Alinear al borde frontal (${refLabel})`
          }
          className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10.5px] flex items-center justify-center gap-1 disabled:opacity-40"
        >
          <AlignEndHorizontal className="w-3 h-3 shrink-0" />
          <span>{is2DMode ? 'Abajo' : 'Frente'}</span>
        </button>
      </div>

      {/* Height Z alignment (3D only) */}
      {!is2DMode && (
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAlign('floor', effectiveRef)}
            title={`Apoyar en el borde inferior Z / piso (${refLabel})`}
            className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10.5px] flex items-center justify-center gap-1 disabled:opacity-40"
          >
            <AlignEndHorizontal className="w-3 h-3 shrink-0" />
            <span>Piso</span>
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAlign('centerZ', effectiveRef)}
            title={`Centrar en altura Z (${refLabel})`}
            className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10.5px] flex items-center justify-center gap-1 disabled:opacity-40"
          >
            <AlignCenterHorizontal className="w-3 h-3 shrink-0" />
            <span>Centro Z</span>
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAlign('ceiling', effectiveRef)}
            title={`Alinear al borde superior Z / techo (${refLabel})`}
            className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10.5px] flex items-center justify-center gap-1 disabled:opacity-40"
          >
            <AlignStartHorizontal className="w-3 h-3 shrink-0" />
            <span>Techo</span>
          </button>
        </div>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => onAlign('centerXY', effectiveRef)}
        title={`Centrar en X e Y (${refLabel})`}
        className="w-full px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-40"
      >
        <AlignCenter className="w-3 h-3 shrink-0" />
        <span>
          {effectiveRef === 'selection'
            ? 'Centrar entre sí (X, Y)'
            : is2DMode
            ? 'Centrar en la hoja'
            : 'Centrar en el área (X, Y)'}
        </span>
      </button>
    </div>
  );
};

export const RightPanel: React.FC<RightPanelProps> = (props) => {
  const { snapshot } = props;
  const obj = snapshot.selectedObject;
  const grp = snapshot.selectedGroup;
  const multi = snapshot.multiSelection;
  const meas = snapshot.selectedMeasure;
  const note = snapshot.selectedNote;
  const is2DMode = snapshot.workspaceMode === '2d';
  const unitMul = is2DMode ? 100 : 1;
  const unitSuffix = is2DMode ? 'cm' : 'm';

  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState<string>('');
  const [relRotState, setRelRotState] = useState<{
    grpId?: number;
    x: string;
    y: string;
    z: string;
  }>({
    x: '0',
    y: '0',
    z: '0',
  });
  const [extrudeThickness, setExtrudeThickness] = useState('0,5');
  const [facePushAmount, setFacePushAmount] = useState('0,5');
  const [keyframesOpen, setKeyframesOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<'forma' | 'aspecto' | 'juego' | 'notas'>('forma');
  const [groupTab, setGroupTab] = useState<'forma' | 'aspecto' | 'juego'>('forma');

  // Saltos desde el buscador de herramientas
  useEffect(() => {
    const onJump = (e: Event) => {
      const next = (e as CustomEvent<'forma' | 'aspecto' | 'juego' | 'notas'>).detail;
      setInspectorTab(next);
      if (next !== 'notas') setGroupTab(next);
    };
    window.addEventListener('c3d:inspector-tab', onJump);
    return () => window.removeEventListener('c3d:inspector-tab', onJump);
  }, []);
  const lastObjTabUidRef = React.useRef<number | null>(null);
  const lastGrpTabIdRef = React.useRef<number | null>(null);
  const imgFileRef = React.useRef<HTMLInputElement>(null);
  const meshEdit = snapshot.meshEdit;

  React.useEffect(() => {
    if (!obj) {
      lastObjTabUidRef.current = null;
      return;
    }
    if (lastObjTabUidRef.current === obj.uid) return;
    lastObjTabUidRef.current = obj.uid;
    const isPSLocal = obj.tipo === 'Punto' || obj.tipo === 'Segmento';
    const isGameEntity =
      !is2DMode &&
      !isPSLocal &&
      (obj.isTriggerZone ||
        !!obj.npc?.enabled ||
        !!obj.vehicle?.enabled ||
        !!obj.collectible ||
        obj.triggers.length > 0);
    if (isGameEntity) {
      setInspectorTab('juego');
    } else if (isPSLocal || is2DMode) {
      setInspectorTab((cur) => (cur === 'juego' ? 'forma' : cur));
    }
  }, [obj, is2DMode]);

  React.useEffect(() => {
    if (!grp) {
      lastGrpTabIdRef.current = null;
      return;
    }
    if (lastGrpTabIdRef.current === grp.id) return;
    lastGrpTabIdRef.current = grp.id;
    const isGameGroup =
      !is2DMode &&
      (grp.isTriggerZone ||
        grp.triggers.length > 0 ||
        !!grp.vehicle?.enabled ||
        !!grp.collectible);
    if (isGameGroup) {
      setGroupTab('juego');
    } else if (is2DMode) {
      setGroupTab((cur) => (cur === 'juego' ? 'forma' : cur));
    }
  }, [grp, is2DMode]);

  const relRot =
    relRotState.grpId === grp?.id
      ? relRotState
      : { grpId: grp?.id, x: '0', y: '0', z: '0' };

  const applyGroupRelativeInput = () => {
    if (grpBlocked) return;
    const dx = is2DMode ? 0 : num(relRot.x);
    const dy = is2DMode ? 0 : num(relRot.y);
    const dz = num(relRot.z);
    const validX = Number.isFinite(dx) ? dx : 0;
    const validY = Number.isFinite(dy) ? dy : 0;
    const validZ = Number.isFinite(dz) ? dz : 0;
    if (!validX && !validY && !validZ) return;
    props.onRotateGroupRelative({ x: validX, y: validY, z: validZ });
    setRelRotState({ grpId: grp?.id, x: '0', y: '0', z: '0' });
  };

  const syncedInputs: Record<string, string> = {};
  if (obj) {
    syncedInputs.px = fmt(obj.p.x * unitMul);
    syncedInputs.py = fmt(obj.p.y * unitMul);
    syncedInputs.pz = fmt(obj.p.z * unitMul);
    syncedInputs.dx = fmt(obj.d.x * unitMul);
    syncedInputs.dy = fmt(obj.d.y * unitMul);
    syncedInputs.dz = fmt(obj.d.z * unitMul);
    syncedInputs.gi = fmt(obj.gi);
    syncedInputs.inc = fmt(obj.inc);

    const pl2 = !!SHAPE_DEFS[obj.tipo]?.is2D;
    const r = obj.d.x / obj.base.x;
    const uniform =
      Math.abs(obj.d.y / obj.base.y - r) < 1e-6 &&
      (pl2 || Math.abs(obj.d.z / obj.base.z - r) < 1e-6);
    syncedInputs.pc = uniform ? fmt(r * 100) : '';

    const hasRadialShape =
      obj.tipo === 'Esfera' ||
      obj.tipo === 'Cilindro' ||
      obj.tipo === 'Cono' ||
      (obj.tipo === 'Círculo' && !obj.pts);
    if (hasRadialShape) {
      const isCircular =
        Math.abs(obj.d.x - obj.d.y) < 1e-4 &&
        (obj.tipo !== 'Esfera' || Math.abs(obj.d.x - obj.d.z) < 1e-4);
      syncedInputs.rad = isCircular ? fmt((obj.d.x / 2) * unitMul) : '';
    }

    if (obj.tex && obj.tex.k === 'pat') {
      syncedInputs.tps = fmt(obj.tex.s * unitMul);
    }

    if (obj.tipo === 'Segmento' && obj.endpoints) {
      syncedInputs.sax = fmt(obj.endpoints.a.x * unitMul);
      syncedInputs.say = fmt(obj.endpoints.a.y * unitMul);
      syncedInputs.saz = fmt(obj.endpoints.a.z * unitMul);
      syncedInputs.sbx = fmt(obj.endpoints.b.x * unitMul);
      syncedInputs.sby = fmt(obj.endpoints.b.y * unitMul);
      syncedInputs.sbz = fmt(obj.endpoints.b.z * unitMul);
    }
  }
  if (grp) {
    syncedInputs.gnm = grp.nombre;
    syncedInputs.gx = fmt(grp.center.x * unitMul);
    syncedInputs.gy = fmt(grp.center.y * unitMul);
    syncedInputs.gz = fmt(grp.center.z * unitMul);
    syncedInputs.gdx = fmt(grp.size.x * unitMul);
    syncedInputs.gdy = fmt(grp.size.y * unitMul);
    syncedInputs.gdz = fmt(grp.size.z * unitMul);
    syncedInputs.gpc = '100';
    syncedInputs.ggi = fmt(grp.gi);
    syncedInputs.ginc = fmt(grp.inc);
  }
  if (multi) {
    syncedInputs.mx = fmt(multi.center.x * unitMul);
    syncedInputs.my = fmt(multi.center.y * unitMul);
    syncedInputs.mz = fmt(multi.center.z * unitMul);
    syncedInputs.mdx = fmt(multi.size.x * unitMul);
    syncedInputs.mdy = fmt(multi.size.y * unitMul);
    syncedInputs.mdz = fmt(multi.size.z * unitMul);
    syncedInputs.mpc = '100';
    syncedInputs.mgi = fmt(multi.gi);
    syncedInputs.minc = fmt(multi.inc);
  }
  if (meas) {
    syncedInputs.ma_x = fmt(meas.a.x * unitMul);
    syncedInputs.ma_y = fmt(meas.a.y * unitMul);
    syncedInputs.ma_z = fmt(meas.a.z * unitMul);
    syncedInputs.mb_x = fmt(meas.b.x * unitMul);
    syncedInputs.mb_y = fmt(meas.b.y * unitMul);
    syncedInputs.mb_z = fmt(meas.b.z * unitMul);
    if (meas.c) {
      syncedInputs.mc_x = fmt(meas.c.x * unitMul);
      syncedInputs.mc_y = fmt(meas.c.y * unitMul);
      syncedInputs.mc_z = fmt(meas.c.z * unitMul);
    }
  }
  if (note) {
    syncedInputs.nox = fmt(note.offset.x * unitMul);
    syncedInputs.noy = fmt(note.offset.y * unitMul);
    syncedInputs.noz = fmt(note.offset.z * unitMul);
  }
  if (meshEdit?.active && meshEdit.selectedVertexCoord) {
    syncedInputs.mex = fmt(meshEdit.selectedVertexCoord.x * unitMul);
    syncedInputs.mey = fmt(meshEdit.selectedVertexCoord.y * unitMul);
    syncedInputs.mez = fmt(meshEdit.selectedVertexCoord.z * unitMul);
  }

  const numField = (
    key: string,
    disabled: boolean,
    onValid: (v: number) => void,
    onBlurExtra?: () => void
  ) => ({
    value: focusedField === key ? draftValue : (syncedInputs[key] ?? ''),
    disabled,
    onFocus: () => {
      setFocusedField(key);
      setDraftValue(syncedInputs[key] ?? '');
    },
    onBlur: () => {
      setFocusedField((cur) => (cur === key ? null : cur));
      onBlurExtra?.();
    },
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      setDraftValue(raw);
      const v = num(raw);
      if (Number.isFinite(v)) onValid(v);
    },
  });

  const objBlocked = !!(obj && (obj.lk || obj.groupLocked));
  const grpBlocked = !!(grp && (grp.lk || grp.anyMemberLocked));
  const multiBlocked = !!(multi && multi.anyLocked);
  const pl2 = !!(obj && SHAPE_DEFS[obj.tipo]?.is2D);
  const isEx = obj?.tipo === 'Extruido';
  const isPunto = obj?.tipo === 'Punto';
  const isSegmento = obj?.tipo === 'Segmento';
  const isPS = isPunto || isSegmento;
  const isMeshEditingThis = !!(meshEdit?.active && obj && meshEdit.uid === obj.uid);

  const notesByObject = React.useMemo(() => {
    const map = new Map<
      number,
      {
        targetUid: number;
        targetName: string;
        targetTipo: string;
        notes: typeof snapshot.notes;
      }
    >();
    const tipoByUid = new Map(snapshot.objects.map((o) => [o.uid, o.tipo]));
    const orderByUid = new Map(snapshot.objects.map((o, idx) => [o.uid, idx]));
    snapshot.notes.forEach((n) => {
      let entry = map.get(n.targetUid);
      if (!entry) {
        entry = {
          targetUid: n.targetUid,
          targetName: n.targetName,
          targetTipo: tipoByUid.get(n.targetUid) || 'Objeto',
          notes: [],
        };
        map.set(n.targetUid, entry);
      }
      entry.notes.push(n);
    });
    return [...map.values()].sort(
      (a, b) =>
        (orderByUid.get(a.targetUid) ?? 9999) -
        (orderByUid.get(b.targetUid) ?? 9999)
    );
  }, [snapshot.notes, snapshot.objects]);

  const anyNoteExpanded = snapshot.notes.some((n) => !n.minimized);
  const anyNoteMinimized = snapshot.notes.some((n) => n.minimized);

  const keyframes = snapshot.keyframes;
  const kfPlayback = snapshot.keyframePlayback;
  const missingQuickSlots = (['A', 'B', 'C'] as const).filter(
    (slot) => !keyframes.some((k) => k.id === slot)
  );
  const hasSelection = !!(grp || multi || obj || meas || note);
  const showKeyframesExpanded = !hasSelection || keyframesOpen;

  const keyframesContent = (
    <div className="space-y-2.5">
      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
        Guardá puntos de vista (A, B, C…) desde la cámara actual y animá recorridos suaves para presentar tu proyecto.
      </p>

      {/* Quick capture slots A, B, C when missing */}
      {missingQuickSlots.length > 0 && (
        <div className="flex items-center gap-1.5">
          {missingQuickSlots.map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => props.onCaptureKeyframe(slot)}
              title={`Capturar vista ${slot} desde la cámara actual`}
              className="flex-1 px-2 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-[11px] font-medium flex items-center justify-center gap-1 transition-colors"
            >
              <Camera className="w-3 h-3 shrink-0" />
              <span>Vista {slot}</span>
            </button>
          ))}
        </div>
      )}

      {/* Extra point button once A, B, C exist */}
      {missingQuickSlots.length === 0 && keyframes.length < 12 && (
        <button
          type="button"
          onClick={() => props.onCaptureKeyframe()}
          className="w-full px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11.5px] font-medium flex items-center justify-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Agregar otro punto de vista</span>
        </button>
      )}

      {/* Ordered list of captured keyframes */}
      {keyframes.length > 0 && (
        <div className="space-y-1.5">
          {keyframes.map((kf, idx) => {
            const isActive =
              (kfPlayback.playing || kfPlayback.paused) &&
              kfPlayback.activeIndex === idx;
            return (
              <div
                key={kf.id}
                className={`rounded border px-2 py-1.5 space-y-1.5 transition-colors ${
                  isActive
                    ? 'border-sky-400 dark:border-sky-500 bg-sky-50/80 dark:bg-sky-950/40'
                    : 'border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/70 dark:bg-zinc-800/50'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded bg-sky-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {kf.id}
                  </span>
                  <input
                    type="text"
                    value={kf.label}
                    maxLength={40}
                    onChange={(e) => props.onRenameKeyframe(kf.id, e.target.value)}
                    placeholder={`Vista ${kf.id}`}
                    className="flex-1 min-w-0 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11.5px] text-zinc-800 dark:text-zinc-100 focus:outline-none focus:border-sky-500"
                  />
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => props.onMoveKeyframe(kf.id, -1)}
                      title="Subir en la secuencia"
                      className="p-0.5 rounded hover:bg-zinc-200/70 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-300 disabled:opacity-30"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === keyframes.length - 1}
                      onClick={() => props.onMoveKeyframe(kf.id, 1)}
                      title="Bajar en la secuencia"
                      className="p-0.5 rounded hover:bg-zinc-200/70 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-300 disabled:opacity-30"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => props.onGoToKeyframe(kf.id)}
                    title="Mover cámara a este punto de vista"
                    className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11px] font-medium flex items-center justify-center gap-1"
                  >
                    <Crosshair className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                    <span>Ir</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onCaptureKeyframe(kf.id)}
                    title="Sobrescribir con la posición actual de la cámara"
                    className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11px] font-medium flex items-center justify-center gap-1"
                  >
                    <Camera className="w-3 h-3" />
                    <span>Fijar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onDeleteKeyframe(kf.id)}
                    title="Eliminar punto de vista"
                    className="px-1.5 py-1 rounded border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/60 text-red-600 dark:text-red-400 text-[11px] font-medium flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Quitar</span>
                  </button>
                </div>

                {/* Story subtitle & optional per-shot duration for Play Mode intro */}
                <div className="space-y-1 pt-0.5">
                  <textarea
                    rows={2}
                    maxLength={260}
                    data-testid={`kf-subtitle-${kf.id}`}
                    value={kf.subtitle || ''}
                    onChange={(e) => props.onSetKeyframeSubtitle(kf.id, e.target.value)}
                    placeholder="Texto de historia / subtítulo en esta vista…"
                    className="w-full px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] text-zinc-800 dark:text-zinc-100 leading-snug resize-none focus:outline-none focus:border-sky-500"
                  />
                  <div className="flex items-center justify-between gap-2 text-[10.5px] text-zinc-500 dark:text-zinc-400">
                    <span>Duración de esta vista (opcional)</span>
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="number"
                        min={0.5}
                        max={20}
                        step={0.5}
                        data-testid={`kf-dur-${kf.id}`}
                        value={typeof kf.durationSec === 'number' ? kf.durationSec : ''}
                        placeholder={String(kfPlayback.durationSec)}
                        onChange={(e) => {
                          const raw = e.target.value;
                          props.onSetKeyframeItemDuration(
                            kf.id,
                            raw === '' ? null : Number(raw)
                          );
                        }}
                        className="w-12 px-1 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px] text-right tabular-nums text-zinc-800 dark:text-zinc-100 focus:outline-none focus:border-sky-500"
                      />
                      <span>s</span>
                    </label>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Playback controls */}
      {keyframes.length >= 1 && (
        <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          {keyframes.length < 2 && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400">
              Definí al menos 2 puntos de vista (por ejemplo A y B) para animar la cámara.
            </p>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={keyframes.length < 2}
              onClick={
                kfPlayback.playing
                  ? props.onPauseKeyframes
                  : props.onPlayKeyframes
              }
              className={`flex-1 px-2.5 py-1.5 rounded border text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40 ${
                kfPlayback.playing
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  : 'border-sky-500 bg-sky-600 hover:bg-sky-700 text-white'
              }`}
            >
              {kfPlayback.playing ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>{kfPlayback.paused ? 'Continuar' : 'Reproducir'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={keyframes.length < 2}
              onClick={props.onStopKeyframes}
              title="Detener animación y volver al primer punto"
              className="px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium flex items-center justify-center gap-1 disabled:opacity-40"
            >
              <Square className="w-3 h-3" />
              <span>Detener</span>
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>Línea de tiempo</span>
              <span className="tabular-nums font-medium">
                {Math.round(kfPlayback.progress * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1000}
              disabled={keyframes.length < 2}
              value={Math.round(kfPlayback.progress * 1000)}
              onChange={(e) =>
                props.onSeekKeyframes(Number(e.target.value) / 1000)
              }
              className="w-full accent-sky-600 disabled:opacity-40"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>Duración por tramo</span>
              <span className="tabular-nums font-medium">
                {fmt(kfPlayback.durationSec)} s
                {keyframes.length >= 2
                  ? ` (total ${fmt(kfPlayback.durationSec * (keyframes.length - 1))} s)`
                  : ''}
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={10}
              step={0.5}
              value={kfPlayback.durationSec}
              onChange={(e) =>
                props.onSetKeyframeDuration(Number(e.target.value))
              }
              className="w-full accent-sky-600"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <label className="flex items-center gap-1.5 text-[11.5px] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={kfPlayback.loop}
                onChange={(e) => props.onSetKeyframeLoop(e.target.checked)}
                className="accent-sky-600"
              />
              <span>Repetir en bucle</span>
            </label>
            <button
              type="button"
              onClick={props.onClearKeyframes}
              className="text-[11px] text-red-600 dark:text-red-400 hover:underline"
            >
              Limpiar todos
            </button>
          </div>

          {/* Cinematic story intro configuration for Play Mode */}
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
            <label className="flex items-start gap-2 text-[11.5px] cursor-pointer select-none">
              <input
                type="checkbox"
                data-testid="kf-intro-toggle"
                checked={!!kfPlayback.playIntroOnStart}
                onChange={(e) => props.onSetIntroEnabled(e.target.checked)}
                className="accent-emerald-600 mt-0.5 shrink-0"
              />
              <span className="leading-snug">
                <strong className="font-semibold text-zinc-800 dark:text-zinc-100">
                  Intro al iniciar Jugar
                </strong>
                <span className="block text-[10.5px] text-zinc-500 dark:text-zinc-400">
                  Reproduce estas vistas y sus textos antes de empezar a caminar.
                </span>
              </span>
            </label>
            <input
              type="text"
              maxLength={60}
              data-testid="kf-intro-title"
              value={kfPlayback.introTitle || ''}
              onChange={(e) => props.onSetIntroTitle(e.target.value)}
              placeholder="Título de la historia (opcional)"
              className="w-full px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11.5px] text-zinc-800 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              data-testid="kf-preview-intro-btn"
              disabled={keyframes.length < 1}
              onClick={props.onPreviewIntro}
              className="w-full px-2.5 py-1.5 rounded border border-emerald-500/80 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40 transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Probar intro en Jugar</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <aside className="w-[292px] shrink-0 h-full border-l border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 text-zinc-800 dark:text-zinc-100 overflow-y-auto cad-scroll px-3.5 py-3 text-[12.5px] z-10 space-y-4">
      {/* All Sticky Notes Overview */}
      {props.rightNotesOpen && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5 min-w-0">
              <StickyNote className="w-4 h-4 shrink-0" />
              <span className="truncate">
                Notas de los objetos ({snapshot.notes.length})
              </span>
            </h3>
            <button
              type="button"
              onClick={props.onCloseNotesPanel}
              title="Cerrar lista de notas"
              className="p-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={props.onToggleNoteMode}
              className={`px-2 py-1.5 rounded border text-[11.5px] font-medium flex items-center justify-center gap-1 ${
                snapshot.noteMode
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700'
              }`}
            >
              <Plus className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="truncate">
                {snapshot.noteMode ? 'Cancelar' : 'Nueva nota 3D'}
              </span>
            </button>
            <button
              type="button"
              onClick={props.onToggleNotesVisible}
              className="px-2 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11.5px] font-medium flex items-center justify-center gap-1"
            >
              {snapshot.notesVisible ? (
                <Eye className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
              )}
              <span className="truncate">
                {snapshot.notesVisible ? 'Visibles en 3D' : 'Ocultas en 3D'}
              </span>
            </button>
          </div>

          {snapshot.notes.length > 0 && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={!anyNoteExpanded}
                onClick={() => props.onSetAllNotesMinimized(true)}
                className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] flex items-center justify-center gap-1 disabled:opacity-40"
              >
                <Minimize2 className="w-3 h-3 shrink-0" />
                <span>Minimizar todas</span>
              </button>
              <button
                type="button"
                disabled={!anyNoteMinimized}
                onClick={() => props.onSetAllNotesMinimized(false)}
                className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] flex items-center justify-center gap-1 disabled:opacity-40"
              >
                <Maximize2 className="w-3 h-3 shrink-0" />
                <span>Expandir todas</span>
              </button>
            </div>
          )}

          {notesByObject.length === 0 ? (
            <div className="py-4 text-center space-y-2 border-t border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Todavía no hay notas adhesivas 3D en ningún objeto.
              </p>
              {obj && (
                <button
                  type="button"
                  onClick={() => props.onAddNoteToObject(obj.uid)}
                  className="px-2.5 py-1.5 rounded border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar nota a {obj.nombre}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3 pt-1 border-t border-zinc-200 dark:border-zinc-800">
              {notesByObject.map((group) => (
                <div key={group.targetUid} className="space-y-1.5 pb-2.5 border-b border-zinc-200/70 dark:border-zinc-800/80 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => props.onSelectObjectByUid(group.targetUid)}
                      title="Seleccionar objeto y expandir sus notas"
                      className="min-w-0 text-left hover:underline"
                    >
                      <span className="text-xs font-semibold text-sky-700 dark:text-sky-400 truncate block">
                        {group.targetName}
                      </span>
                      <span className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                        {group.targetTipo} · {group.notes.length}{' '}
                        {group.notes.length === 1 ? 'nota' : 'notas'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onAddNoteToObject(group.targetUid)}
                      title={`Agregar otra nota a ${group.targetName}`}
                      className="px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[10.5px] flex items-center gap-0.5 shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Nota</span>
                    </button>
                  </div>

                  <div className="space-y-1">
                    {group.notes.map((n) => {
                      const swatch =
                        STICKY_NOTE_COLORS.find((c) => c.id === n.color)?.swatch ??
                        'bg-amber-400';
                      return (
                        <div
                          key={n.id}
                          className="flex items-start gap-2 px-2 py-1.5 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/80 dark:bg-zinc-800/50"
                        >
                          <span className={`w-2 h-2 rounded-full shrink-0 mt-1 ${swatch}`} />
                          <button
                            type="button"
                            onClick={() => props.onSelectNote(n.id)}
                            className="flex-1 min-w-0 text-left space-y-0.5"
                            title="Clic para abrir y editar esta nota"
                          >
                            <div className="text-[11.5px] leading-snug text-zinc-800 dark:text-zinc-100 break-words line-clamp-3">
                              {n.text.trim() ? (
                                n.text
                              ) : (
                                <span className="italic text-zinc-400 dark:text-zinc-500">
                                  Nota vacía (clic para escribir)
                                </span>
                              )}
                            </div>
                            <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                              {n.minimized ? 'Oculta dentro de la figura' : 'Visible en 3D'}
                            </div>
                          </button>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                props.onSetNoteMinimized(n.id, !n.minimized)
                              }
                              title={
                                n.minimized
                                  ? 'Expandir nota en la escena 3D'
                                  : 'Minimizar y ocultar dentro del objeto'
                              }
                              className="p-1 rounded hover:bg-zinc-200/70 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-300"
                            >
                              {n.minimized ? (
                                <Maximize2 className="w-3 h-3" />
                              ) : (
                                <Minimize2 className="w-3 h-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => props.onDeleteNote(n.id)}
                              title="Eliminar nota"
                              className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/50 text-zinc-400 hover:text-red-600 dark:hover:text-red-400"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Selected Group Inspector */}
      {!props.rightNotesOpen && grp && (
        <div className="space-y-2.5 pb-3 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-bold text-cyan-600 dark:text-cyan-400">
              Grupo elegido
            </h3>
            {props.onClearSelection && (
              <button
                type="button"
                onClick={props.onClearSelection}
                title="Deseleccionar (Esc)"
                className="px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[10.5px] text-zinc-600 dark:text-zinc-300"
              >
                Deseleccionar
              </button>
            )}
          </div>
          <label className="block">
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Nombre del grupo
            </span>
            <input
              type="text"
              value={focusedField === 'gnm' ? draftValue : grp.nombre}
              onFocus={() => {
                setFocusedField('gnm');
                setDraftValue(grp.nombre);
              }}
              onBlur={() => setFocusedField((cur) => (cur === 'gnm' ? null : cur))}
              onChange={(e) => {
                setDraftValue(e.target.value);
                props.onRenameGroup(e.target.value);
              }}
              className="mt-0.5 w-full px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs"
            />
          </label>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
            {grp.memberCount} objetos: {grp.memberNames.join(', ')}
          </p>
          {!grp.lk && grp.anyMemberLocked && (
            <p className="text-[11px] text-red-500">
              ⚠ Un objeto del grupo tiene candado: el grupo no se puede mover ni escalar.
            </p>
          )}
          {(() => {
            const grpGameCount =
              (grp.triggers.length > 0 ? grp.triggers.length : grp.isTriggerZone ? 1 : 0) +
              (grp.collectible ? 1 : 0) +
              (grp.vehicle?.enabled ? 1 : 0) +
              (grp.motion && grp.motion.mode !== 'none' ? 1 : 0) +
              (grp.hazardState !== 'none' ? 1 : 0) +
              (grp.dynamicState !== 'none' ? 1 : 0) +
              (grp.climbableState !== 'none' ? 1 : 0);
            const gTabs: { id: 'forma' | 'aspecto' | 'juego'; label: string; Icon: React.FC<{ className?: string }>; badge?: number }[] = [
              { id: 'forma', label: 'Forma', Icon: Box },
              { id: 'aspecto', label: 'Aspecto', Icon: Palette },
              ...(!is2DMode
                ? [{ id: 'juego' as const, label: 'Juego', Icon: Gamepad2, badge: grpGameCount }]
                : []),
            ];
            return (
              <div
                role="tablist"
                aria-label="Secciones del grupo"
                data-testid="group-inspector-tabs"
                className="grid gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                style={{ gridTemplateColumns: `repeat(${gTabs.length}, minmax(0, 1fr))` }}
              >
                {gTabs.map(({ id, label, Icon, badge }) => {
                  const active = groupTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`group-tab-${id}`}
                      onClick={() => setGroupTab(id)}
                      className={`h-7 px-1.5 rounded-md text-[11px] font-medium flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white dark:bg-zinc-800 text-cyan-700 dark:text-cyan-300 font-semibold shadow-xs border border-zinc-200/80 dark:border-zinc-700'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-white/60 dark:hover:bg-zinc-800/60 border border-transparent'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{label}</span>
                      {typeof badge === 'number' && badge > 0 && (
                        <span className="ml-0.5 px-1 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[9.5px] font-mono-num font-bold leading-tight">
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {groupTab === 'forma' && (
            <div className="space-y-2.5">
          <div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
              Posición centro{is2DMode ? '' : ' base'} ({unitSuffix})
            </div>
            <div className={`grid ${is2DMode ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
              {(is2DMode ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((ax) => (
                <label key={ax} className="flex items-center gap-1">
                  <span className="text-[11px] font-medium text-zinc-500">{ax}=</span>
                  <input
                    type="text"
                    {...numField(`g${ax}`, grpBlocked, (v) =>
                      props.onUpdateGroupPos(ax, v / unitMul)
                    )}
                    className="w-full min-w-0 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Group Bounding Box Size */}
          <div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
              Tamaño total ({unitSuffix})
            </div>
            <div className={`grid ${is2DMode ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
              {(is2DMode ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((ax) => (
                <label key={ax} className="flex items-center gap-1">
                  <span className="text-[11px] font-medium text-zinc-500">
                    {ax.toUpperCase()}=
                  </span>
                  <input
                    type="text"
                    {...numField(
                      `gd${ax}`,
                      grpBlocked || (grp.has2DOnly && ax === 'z'),
                      (v) => {
                        if (v > 0) props.onUpdateGroupSize(ax, v / unitMul);
                      },
                      props.onEndScaleSession
                    )}
                    className="w-full min-w-0 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Group Uniform Scale */}
          <div className="space-y-1">
            <div className="flex items-end gap-1.5">
              <label className="flex-1 block">
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Escalar conjunto (%)
                </span>
                <input
                  type="text"
                  {...numField(
                    'gpc',
                    grpBlocked,
                    (v) => {
                      if (v > 0) props.onScaleGroupPercent(v);
                    },
                    props.onEndScaleSession
                  )}
                  className="mt-0.5 w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                />
              </label>
              {[50, 150, 200].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  disabled={grpBlocked}
                  onClick={() => props.onScaleGroupPercent(pct, true)}
                  title={`Escalar todo el grupo al ${pct}%`}
                  className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11px] font-mono-num disabled:opacity-40"
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className={`grid ${is2DMode ? 'grid-cols-1' : 'grid-cols-2'} gap-2`}>
              <label className="block">
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Giro del grupo (°)
                </span>
                <input
                  type="text"
                  {...numField('ggi', grpBlocked, (v) =>
                    props.onUpdateGroupRot('gi', v)
                  )}
                  className="mt-0.5 w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                />
              </label>
              {!is2DMode && (
                <label className="block">
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Inclinación (°)
                  </span>
                  <input
                    type="text"
                    {...numField('ginc', grpBlocked, (v) =>
                      props.onUpdateGroupRot('inc', v)
                    )}
                    className="mt-0.5 w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                  />
                </label>
              )}
            </div>
            {!is2DMode && (
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  disabled={grpBlocked}
                  onClick={() => props.onUpdateGroupRot('inc', 0)}
                  title="Volver inclinación del grupo a 0°"
                  className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px] disabled:opacity-40"
                >
                  0° Derecho
                </button>
                <button
                  type="button"
                  disabled={grpBlocked}
                  onClick={() => props.onUpdateGroupRot('inc', 90)}
                  title="Inclinar todo el grupo 90°"
                  className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px] disabled:opacity-40"
                >
                  90° Acostado
                </button>
              </div>
            )}

            {/* Relative X, Y, Z Rotation around Geometric Center */}
            <div className="rounded-lg border border-cyan-200/80 dark:border-cyan-900/60 bg-cyan-50/40 dark:bg-cyan-950/20 p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 flex items-center gap-1">
                  <RotateCw className="w-3 h-3 shrink-0" />
                  <span>Rotación relativa (°)</span>
                </span>
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  Centro geométrico
                </span>
              </div>

              <div className="flex items-end gap-1">
                <div
                  className={`flex-1 grid ${
                    is2DMode ? 'grid-cols-1' : 'grid-cols-3'
                  } gap-1`}
                >
                  {(is2DMode
                    ? (['z'] as const)
                    : (['x', 'y', 'z'] as const)
                  ).map((ax) => (
                    <label key={ax} className="block">
                      <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                        Δ{ax.toUpperCase()}
                      </span>
                      <input
                        type="text"
                        disabled={grpBlocked}
                        value={relRot[ax]}
                        onChange={(e) =>
                          setRelRotState({
                            grpId: grp?.id,
                            x: relRot.x,
                            y: relRot.y,
                            z: relRot.z,
                            [ax]: e.target.value,
                          })
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            applyGroupRelativeInput();
                          }
                        }}
                        className="mt-0.5 w-full min-w-0 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11.5px] disabled:opacity-50"
                      />
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={
                    grpBlocked ||
                    ((is2DMode ? 0 : num(relRot.x) || 0) === 0 &&
                      (is2DMode ? 0 : num(relRot.y) || 0) === 0 &&
                      (num(relRot.z) || 0) === 0)
                  }
                  onClick={applyGroupRelativeInput}
                  title="Aplicar rotación relativa respecto al centro geométrico del grupo"
                  className="px-2 py-1 rounded border border-cyan-400 dark:border-cyan-700 bg-cyan-600 hover:bg-cyan-700 text-white text-[11px] font-medium disabled:opacity-40 shrink-0"
                >
                  Aplicar
                </button>
              </div>

              <div className="space-y-1 pt-0.5">
                {(is2DMode
                  ? (['z'] as const)
                  : (['x', 'y', 'z'] as const)
                ).map((ax) => (
                  <div key={ax} className="flex items-center gap-1">
                    <span
                      className={`w-4 text-[10.5px] font-bold shrink-0 ${
                        ax === 'x'
                          ? 'text-rose-600 dark:text-rose-400'
                          : ax === 'y'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-sky-600 dark:text-sky-400'
                      }`}
                    >
                      {ax.toUpperCase()}
                    </span>
                    <div className="flex-1 grid grid-cols-4 gap-1">
                      {([-90, -15, 15, 90] as const).map((deg) => (
                        <button
                          key={deg}
                          type="button"
                          disabled={grpBlocked}
                          onClick={() => props.onRotateGroupRelative({ [ax]: deg })}
                          title={`Rotar grupo ${deg > 0 ? `+${deg}` : deg}° en eje ${ax.toUpperCase()} sobre su centro geométrico`}
                          className="px-1 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10.5px] font-mono-num disabled:opacity-40"
                        >
                          {deg > 0 ? `+${deg}°` : `${deg}°`}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <AlignmentSection
            is2DMode={is2DMode}
            disabled={grpBlocked}
            onAlign={(kind) => props.onAlignGroup(kind)}
          />
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
            Arrastrá cualquier objeto para mover el grupo; con Mayús movés solo ese objeto.
          </p>
            </div>
          )}

          {groupTab === 'aspecto' && (
            <div className="space-y-2.5">
              {/* Group Color & Wireframe */}
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="color"
                    value={grp.commonColor}
                    onChange={(e) =>
                      props.onUpdateGroupAppearance({ co: e.target.value })
                    }
                    className="w-8 h-6 rounded border border-zinc-300 dark:border-zinc-700 cursor-pointer"
                  />
                  <span className="text-zinc-600 dark:text-zinc-300">Color</span>
                </label>
                {grp.hasFaces && (
                  <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                    <IndeterminateCheckbox
                      checked={grp.wireframeState === 'all'}
                      indeterminate={grp.wireframeState === 'mixed'}
                      onChange={(e) =>
                        props.onUpdateGroupAppearance({ wf: e.target.checked })
                      }
                      className="accent-sky-500"
                    />
                    <span>Ver alambre</span>
                  </label>
                )}
              </div>
              {!is2DMode && (
                <div className="space-y-1.5 pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800/80">
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <IndeterminateCheckbox
                      checked={grp.shadowState === 'all'}
                      indeterminate={grp.shadowState === 'mixed'}
                      onChange={(e) => props.onSetGroupShadow(e.target.checked)}
                      className="accent-amber-500"
                    />
                    <span>☀ Proyectar sombra en el grupo</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <IndeterminateCheckbox
                      checked={grp.sunRayState === 'all'}
                      indeterminate={grp.sunRayState === 'mixed'}
                      onChange={(e) => props.onSetGroupSunRay(e.target.checked)}
                      className="accent-amber-500"
                    />
                    <span>📐 Línea del ángulo del sol</span>
                  </label>
                </div>
              )}
            </div>
          )}

          {!is2DMode && groupTab === 'juego' && (
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <IndeterminateCheckbox
                  checked={grp.collisionState === 'all'}
                  indeterminate={grp.collisionState === 'mixed'}
                  onChange={(e) => props.onSetGroupCollision(e.target.checked)}
                  className="accent-sky-500"
                />
                <span>🧱 Colisión de todo el grupo</span>
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <IndeterminateCheckbox
                  checked={grp.dynamicState === 'all'}
                  indeterminate={grp.dynamicState === 'mixed'}
                  onChange={(e) => props.onSetGroupDynamic(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>⚽ Grupo empujable (en Jugar)</span>
              </label>
              <label
                className="flex items-center gap-2 text-xs cursor-pointer"
                title="En Modo Jugar, al acercarte a sus caras verticales (90°) el personaje trepa automáticamente"
              >
                <IndeterminateCheckbox
                  checked={grp.climbableState === 'all'}
                  indeterminate={grp.climbableState === 'mixed'}
                  onChange={(e) => props.onSetGroupClimbable(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>🪜 Escalable / Escalera vertical</span>
              </label>
              <label
                className="flex items-center gap-2 text-xs cursor-pointer"
                title="En Modo Jugar, tocar este objeto quita 1 corazón al jugador"
              >
                <IndeterminateCheckbox
                  checked={grp.hazardState === 'all'}
                  indeterminate={grp.hazardState === 'mixed'}
                  onChange={(e) => props.onSetGroupHazard(e.target.checked)}
                  className="accent-rose-500"
                />
                <span>💔 Quita 1 corazón al tocar (Trampa)</span>
              </label>

              <div className="pt-1.5 space-y-2">
                <CollectibleBehaviorPanel
                  target={{ kind: 'group', grp }}
                  blocked={grpBlocked}
                  snapshot={snapshot}
                  onSetCollectible={props.onSetGroupCollectible}
                />
                <MotionBehaviorPanel
                  target={{ kind: 'group', grp }}
                  blocked={grpBlocked}
                  snapshot={snapshot}
                  onSetMotionPreset={props.onSetGroupMotionPreset}
                  onSetMotion={props.onSetGroupMotion}
                  onCaptureKeyframe={props.onCaptureGroupMotionKeyframe}
                  onGoToKeyframe={props.onGoToGroupMotionKeyframe}
                  onDeleteKeyframe={props.onDeleteGroupMotionKeyframe}
                  onTogglePreview={() => props.onToggleGroupMotionPreview(grp.id)}
                  onSelectObjectByUid={props.onSelectObjectByUid}
                  onSelectGroupById={props.onSelectGroupById}
                />
                <TriggersBehaviorPanel
                  target={{ kind: 'group', grp }}
                  blocked={grpBlocked}
                  snapshot={snapshot}
                  onSetTriggerZone={props.onSetGroupTriggerZone}
                  onSetTriggers={props.onSetGroupTriggers}
                  onSelectObjectByUid={props.onSelectObjectByUid}
                  onSelectGroupById={props.onSelectGroupById}
                />
                <VehicleBehaviorPanel
                  target={{ kind: 'group', grp }}
                  blocked={grpBlocked}
                  snapshot={snapshot}
                  onSetVehicle={props.onSetGroupVehicle}
                />
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5">
          <button
            type="button"
            onClick={props.onToggleGroupLock}
            className="w-full px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium flex items-center justify-center gap-1.5"
          >
            {grp.lk ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <Unlock className="w-3.5 h-3.5" />}
            <span>{grp.lk ? 'Quitar candado al grupo' : 'Poner candado al grupo'}</span>
          </button>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={props.onDuplicateGroup}
              className="px-2 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11.5px] flex items-center justify-center gap-1"
            >
              <Copy className="w-3 h-3" />
              <span>Copiar</span>
            </button>
            {!is2DMode && (
              <button
                type="button"
                disabled={grpBlocked}
                onClick={props.onPlaceGroupOnFloor}
                className="px-2 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11.5px] flex items-center justify-center gap-1 disabled:opacity-40"
              >
                <ArrowDownToLine className="w-3 h-3" />
                <span>Al piso</span>
              </button>
            )}
            <button
              type="button"
              disabled={grp.lk}
              onClick={props.onUngroup}
              className="px-2 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11.5px] disabled:opacity-40"
            >
              Desagrupar
            </button>
            <button
              type="button"
              disabled={grp.lk}
              onClick={props.onDeleteGroup}
              className="px-2 py-1.5 rounded border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/60 text-red-600 dark:text-red-400 text-[11.5px] flex items-center justify-center gap-1 disabled:opacity-40"
            >
              <Trash2 className="w-3 h-3" />
              <span>Borrar</span>
            </button>
          </div>
          </div>
        </div>
      )}

      {/* Multi-Selection Inspector (Marquee / Ctrl+Click / Checked objects) */}
      {!props.rightNotesOpen && !grp && multi && (
        <div className="space-y-2.5 pb-3 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-bold text-orange-500 dark:text-orange-400">
              {multi.count} objetos seleccionados
            </h3>
            <button
              type="button"
              onClick={props.onClearMarked}
              title="Deseleccionar todos (Esc)"
              className="px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[10.5px] text-zinc-600 dark:text-zinc-300"
            >
              Deseleccionar
            </button>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug line-clamp-2">
            {multi.names.join(', ')}
          </p>
          {multi.anyLocked && (
            <p className="text-[11px] text-red-500">
              ⚠ Hay al menos un objeto con candado: quitalo para mover, escalar o rotar.
            </p>
          )}

          {/* Position */}
          <div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
              Posición centro{is2DMode ? '' : ' base'} ({unitSuffix})
            </div>
            <div className={`grid ${is2DMode ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
              {(is2DMode ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((ax) => (
                <label key={ax} className="flex items-center gap-1">
                  <span className="text-[11px] font-medium text-zinc-500">{ax}=</span>
                  <input
                    type="text"
                    {...numField(`m${ax}`, multiBlocked, (v) =>
                      props.onUpdateMarkedPos(ax, v / unitMul)
                    )}
                    className="w-full min-w-0 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Bounding Box Size */}
          <div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
              Tamaño total ({unitSuffix})
            </div>
            <div className={`grid ${is2DMode ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
              {(is2DMode ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((ax) => (
                <label key={ax} className="flex items-center gap-1">
                  <span className="text-[11px] font-medium text-zinc-500">
                    {ax.toUpperCase()}=
                  </span>
                  <input
                    type="text"
                    {...numField(
                      `md${ax}`,
                      multiBlocked || (multi.has2DOnly && ax === 'z'),
                      (v) => {
                        if (v > 0) props.onUpdateMarkedSize(ax, v / unitMul);
                      },
                      props.onEndScaleSession
                    )}
                    className="w-full min-w-0 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Uniform Scale */}
          <div className="space-y-1">
            <div className="flex items-end gap-1.5">
              <label className="flex-1 block">
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Escalar selección (%)
                </span>
                <input
                  type="text"
                  {...numField(
                    'mpc',
                    multiBlocked,
                    (v) => {
                      if (v > 0) props.onScaleMarkedPercent(v);
                    },
                    props.onEndScaleSession
                  )}
                  className="mt-0.5 w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                />
              </label>
              {[50, 150, 200].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  disabled={multiBlocked}
                  onClick={() => props.onScaleMarkedPercent(pct, true)}
                  title={`Escalar toda la selección al ${pct}%`}
                  className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11px] font-mono-num disabled:opacity-40"
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          {/* Rotation */}
          <div className="space-y-1.5">
            <div className={`grid ${is2DMode ? 'grid-cols-1' : 'grid-cols-2'} gap-2`}>
              <label className="block">
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Giro conjunto (°)
                </span>
                <input
                  type="text"
                  {...numField('mgi', multiBlocked, (v) =>
                    props.onUpdateMarkedRot('gi', v)
                  )}
                  className="mt-0.5 w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                />
              </label>
              {!is2DMode && (
                <label className="block">
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Inclinación (°)
                  </span>
                  <input
                    type="text"
                    {...numField('minc', multiBlocked, (v) =>
                      props.onUpdateMarkedRot('inc', v)
                    )}
                    className="mt-0.5 w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                  />
                </label>
              )}
            </div>
            {!is2DMode && (
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  disabled={multiBlocked}
                  onClick={() => props.onUpdateMarkedRot('inc', 0)}
                  title="Volver inclinación a 0°"
                  className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px] disabled:opacity-40"
                >
                  0° Derecho
                </button>
                <button
                  type="button"
                  disabled={multiBlocked}
                  onClick={() => props.onUpdateMarkedRot('inc', 90)}
                  title="Inclinar toda la selección 90°"
                  className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px] disabled:opacity-40"
                >
                  90° Acostado
                </button>
              </div>
            )}
          </div>

          <AlignmentSection
            is2DMode={is2DMode}
            disabled={multiBlocked}
            allowSelectionRef
            onAlign={(kind, ref) => props.onAlignMarked(kind, ref)}
          />

          {/* Color & Wireframe */}
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-zinc-200/70 dark:border-zinc-800/80">
            <label className="flex items-center gap-2 text-xs">
              <input
                type="color"
                value={multi.commonColor}
                onChange={(e) =>
                  props.onUpdateMarkedAppearance({ co: e.target.value })
                }
                className="w-8 h-6 rounded border border-zinc-300 dark:border-zinc-700 cursor-pointer"
              />
              <span className="text-zinc-600 dark:text-zinc-300">Color</span>
            </label>
            {multi.hasFaces && (
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <IndeterminateCheckbox
                  checked={multi.wireframeState === 'all'}
                  indeterminate={multi.wireframeState === 'mixed'}
                  onChange={(e) =>
                    props.onUpdateMarkedAppearance({ wf: e.target.checked })
                  }
                  className="accent-sky-500"
                />
                <span>Ver alambre</span>
              </label>
            )}
          </div>

          {!is2DMode && (
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <IndeterminateCheckbox
                  checked={multi.collisionState === 'all'}
                  indeterminate={multi.collisionState === 'mixed'}
                  onChange={(e) => props.onSetMarkedCollision(e.target.checked)}
                  className="accent-sky-500"
                />
                <span>🧱 Colisión en todos</span>
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <IndeterminateCheckbox
                  checked={multi.dynamicState === 'all'}
                  indeterminate={multi.dynamicState === 'mixed'}
                  onChange={(e) => props.onSetMarkedDynamic(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>⚽ Empujable en todos (en Jugar)</span>
              </label>
              <label
                className="flex items-center gap-2 text-xs cursor-pointer"
                title="En Modo Jugar, al acercarte a sus caras verticales (90°) el personaje trepa automáticamente"
              >
                <IndeterminateCheckbox
                  checked={multi.climbableState === 'all'}
                  indeterminate={multi.climbableState === 'mixed'}
                  onChange={(e) => props.onSetMarkedClimbable(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>🪜 Escalable / Escalera vertical</span>
              </label>
              <label
                className="flex items-center gap-2 text-xs cursor-pointer"
                title="En Modo Jugar, tocar cualquiera de estos objetos quita 1 corazón al jugador"
              >
                <IndeterminateCheckbox
                  checked={multi.hazardState === 'all'}
                  indeterminate={multi.hazardState === 'mixed'}
                  onChange={(e) => props.onSetMarkedHazard(e.target.checked)}
                  className="accent-rose-500"
                />
                <span>💔 Quita 1 corazón al tocar (Trampa)</span>
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <IndeterminateCheckbox
                  checked={multi.shadowState === 'all'}
                  indeterminate={multi.shadowState === 'mixed'}
                  onChange={(e) => props.onSetMarkedShadow(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>☀ Proyectar sombra en todos</span>
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <IndeterminateCheckbox
                  checked={multi.sunRayState === 'all'}
                  indeterminate={multi.sunRayState === 'mixed'}
                  onChange={(e) => props.onSetMarkedSunRay(e.target.checked)}
                  className="accent-amber-500"
                />
                <span>📐 Línea del ángulo del sol</span>
              </label>
            </div>
          )}

          <button
            type="button"
            onClick={() => props.onSetMarkedLock(multi.lockState !== 'all')}
            className="w-full px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium flex items-center justify-center gap-1.5"
          >
            {multi.lockState === 'all' ? (
              <Lock className="w-3.5 h-3.5 text-amber-500" />
            ) : (
              <Unlock className="w-3.5 h-3.5" />
            )}
            <span>
              {multi.lockState === 'all'
                ? 'Quitar candado a todos'
                : 'Poner candado a todos'}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={props.onDuplicateMarked}
              className="px-2 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11.5px] flex items-center justify-center gap-1"
            >
              <Copy className="w-3 h-3" />
              <span>Copiar</span>
            </button>
            {!is2DMode && (
              <button
                type="button"
                disabled={multiBlocked}
                onClick={props.onPlaceMarkedOnFloor}
                className="px-2 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11.5px] flex items-center justify-center gap-1 disabled:opacity-40"
              >
                <ArrowDownToLine className="w-3 h-3" />
                <span>Al piso</span>
              </button>
            )}
            <button
              type="button"
              disabled={!multi.canGroup}
              onClick={props.onGroupMarked}
              className="px-2 py-1.5 rounded border border-cyan-300 dark:border-cyan-800 bg-cyan-50/70 dark:bg-cyan-950/30 hover:bg-cyan-100 dark:hover:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 text-[11.5px] font-medium disabled:opacity-40"
            >
              Agrupar ({multi.count})
            </button>
            <button
              type="button"
              onClick={props.onDeleteMarked}
              className="px-2 py-1.5 rounded border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/60 text-red-600 dark:text-red-400 text-[11.5px] flex items-center justify-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              <span>Borrar</span>
            </button>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
            Arrastrá cualquiera de los objetos marcados para mover todos juntos.
          </p>
        </div>
      )}

      {/* Selected Measurement Inspector */}
      {!props.rightNotesOpen && !grp && !multi && !obj && meas && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-bold text-sky-700 dark:text-sky-400">
                {meas.kind === 'ang'
                  ? 'Ángulo elegido'
                  : meas.kind === 'cota'
                  ? 'Cota elegida'
                  : 'Medición elegida'}
              </h3>
              <div className="text-sm font-mono-num font-bold text-zinc-900 dark:text-zinc-100">
                {meas.valueLabel}
              </div>
            </div>
            {props.onClearSelection && (
              <button
                type="button"
                onClick={props.onClearSelection}
                title="Deseleccionar (Esc)"
                className="px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[10.5px] text-zinc-600 dark:text-zinc-300"
              >
                Listo
              </button>
            )}
          </div>

          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
            Tocá cualquier vértice en la escena 3D para arrastrarlo (mantené <b>Alt</b> para desactivar imán, o <b>Mayús</b> para apoyar en caras/piso).
          </p>

          {(
            [
              { idx: 0 as const, key: 'ma', label: 'Vértice A', vec: meas.a },
              {
                idx: 1 as const,
                key: 'mb',
                label: meas.kind === 'ang' ? 'Vértice B (centro ángulo)' : 'Vértice B',
                vec: meas.b,
              },
              ...(meas.kind === 'ang' && meas.c
                ? [{ idx: 2 as const, key: 'mc', label: 'Vértice C', vec: meas.c }]
                : []),
            ]
          ).map((v) => {
            const isActiveV = snapshot.selectedMeasureVertexIdx === v.idx;
            const isRelocating =
              snapshot.relocatingMeasureVertex?.id === meas.id &&
              snapshot.relocatingMeasureVertex.vertexIdx === v.idx;
            return (
              <div
                key={v.key}
                onClick={() => props.onSelectMeasureVertex(meas.id, v.idx)}
                className={`p-2 rounded-lg border space-y-1.5 cursor-pointer transition-colors ${
                  isActiveV
                    ? 'border-sky-400 bg-sky-50/70 dark:bg-sky-950/30'
                    : 'border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/70 dark:bg-zinc-800/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
                    {v.label}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      props.onStartRelocateMeasureVertex(meas.id, v.idx);
                    }}
                    className={`px-1.5 py-0.5 rounded border text-[10.5px] flex items-center gap-1 ${
                      isRelocating
                        ? 'border-sky-500 bg-sky-500 text-white'
                        : 'border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200'
                    }`}
                  >
                    <Crosshair className="w-3 h-3" />
                    <span>{isRelocating ? 'Hacé clic…' : 'Reubicar'}</span>
                  </button>
                </div>
                <div className={`grid ${is2DMode ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
                  {(is2DMode ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((ax) => (
                    <label key={ax} className="flex items-center gap-1">
                      <span className="text-[10.5px] font-medium text-zinc-500">
                        {ax}=
                      </span>
                      <input
                        type="text"
                        {...numField(
                          `${v.key}_${ax}`,
                          meas.kind === 'cota' && ax === 'z',
                          (val) => {
                            const nextVec = { ...v.vec, [ax]: val / unitMul };
                            props.onUpdateMeasureVertex(meas.id, v.idx, nextVec);
                          }
                        )}
                        className="w-full min-w-0 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs disabled:opacity-50"
                      />
                    </label>
                  ))}
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => props.onDeleteMeasure(meas.id)}
            className="w-full px-2.5 py-1.5 rounded border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/60 text-red-600 dark:text-red-400 text-xs font-medium flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              Borrar{' '}
              {meas.kind === 'ang'
                ? 'ángulo'
                : meas.kind === 'cota'
                ? 'cota'
                : 'medición'}
            </span>
          </button>
        </div>
      )}

      {/* Selected 3D Sticky Note Inspector */}
      {!props.rightNotesOpen && !grp && !multi && !obj && !meas && note && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <StickyNote className="w-4 h-4 shrink-0" />
              <span>Nota adhesiva 3D</span>
            </h3>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={props.onOpenNotesPanel}
                title="Ver todas las notas de los objetos"
                className="px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[10.5px] text-zinc-600 dark:text-zinc-300"
              >
                Todas
              </button>
              {props.onClearSelection && (
                <button
                  type="button"
                  onClick={props.onClearSelection}
                  title="Deseleccionar (Esc)"
                  className="px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[10.5px] text-zinc-600 dark:text-zinc-300"
                >
                  Listo
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => props.onFocusNoteTarget(note.id)}
            className="w-full px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-1.5 min-w-0 truncate">
              <Link2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span className="truncate">Vinculada a: <b>{note.targetName}</b></span>
            </span>
            <span className="text-[10.5px] text-sky-600 dark:text-sky-400 shrink-0">
              Ir al objeto
            </span>
          </button>

          <div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
              Color de etiqueta
            </div>
            <div className="flex items-center gap-2">
              {STICKY_NOTE_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => props.onUpdateNote(note.id, { color: c.id })}
                  title={c.label}
                  className={`w-5 h-5 rounded-full ${c.swatch} ${
                    note.color === c.id
                      ? 'ring-2 ring-offset-2 ring-sky-500 dark:ring-offset-zinc-900'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          <label className="block">
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Contenido de la nota
            </span>
            <textarea
              rows={4}
              value={note.text}
              placeholder="Escribí detalles de diseño, materiales o recordatorios técnicos…"
              onChange={(e) => props.onUpdateNote(note.id, { text: e.target.value })}
              className="mt-1 w-full rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2.5 py-1.5 text-xs leading-snug focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </label>

          <div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
              Desplazamiento desde el anclaje ({unitSuffix})
            </div>
            <div className={`grid ${is2DMode ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
              {(is2DMode ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((ax) => (
                <label key={ax} className="flex items-center gap-1">
                  <span className="text-[11px] font-medium text-zinc-500">{ax}=</span>
                  <input
                    type="text"
                    {...numField(`no${ax}`, false, (v) =>
                      props.onUpdateNote(note.id, {
                        offset: { ...note.offset, [ax]: v / unitMul },
                      })
                    )}
                    className="w-full min-w-0 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs"
                  />
                </label>
              ))}
            </div>
            <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 mt-1">
              También podés arrastrar el encabezado de la nota o su pin en el objeto.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => props.onSetNoteMinimized(note.id, true)}
              className="px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium flex items-center justify-center gap-1.5"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Ocultar en figura</span>
            </button>
            <button
              type="button"
              onClick={() => props.onDeleteNote(note.id)}
              className="px-2.5 py-1.5 rounded border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/60 text-red-600 dark:text-red-400 text-xs font-medium flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar</span>
            </button>
          </div>
        </div>
      )}

      {/* Selected Object Inspector */}
      {!props.rightNotesOpen && (!grp || obj) && !multi && !meas && !note && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-bold text-sky-700 dark:text-sky-400 truncate">
              {obj ? obj.nombre : 'Objeto elegido'}
            </h3>
            {obj && (
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  {obj.tipo}
                </span>
                {props.onClearSelection && !grp && (
                  <button
                    type="button"
                    onClick={props.onClearSelection}
                    title="Deseleccionar (Esc)"
                    className="px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[10.5px] text-zinc-600 dark:text-zinc-300"
                  >
                    Deseleccionar
                  </button>
                )}
              </div>
            )}
          </div>

          {!obj ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Agregá un objeto desde el panel o hacé clic sobre uno en la escena 3D. También podés tocar los vértices de cualquier cota, ángulo o medición para moverlos o borrarlos.
            </p>
          ) : (
            <>
              {obj.groupName && (
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/60 text-xs">
                  <span className="truncate">
                    📦 Grupo «{obj.groupName}»{obj.groupLocked ? ' 🔒' : ''}
                  </span>
                  <button
                    type="button"
                    disabled={obj.groupLocked}
                    onClick={props.onRemoveFromGroup}
                    className="px-2 py-0.5 rounded bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-[11px] disabled:opacity-40 shrink-0"
                  >
                    Sacar
                  </button>
                </div>
              )}

              {isMeshEditingThis && meshEdit && (
                <div className="p-2.5 rounded-lg border border-sky-400/70 bg-sky-50/70 dark:bg-sky-950/35 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-bold text-sky-700 dark:text-sky-300">
                      Edición 3D directa activa
                    </span>
                    <span className="text-[10.5px] font-mono-num text-zinc-500 dark:text-zinc-400">
                      {meshEdit.vertexCount}V · {meshEdit.edgeCount}A · {meshEdit.faceCount}C
                    </span>
                  </div>

                  {/* Sub-mode tabs */}
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'vertex' as const, label: 'Vértices', Icon: GitCommitHorizontal },
                        { id: 'edge' as const, label: 'Aristas', Icon: Scissors },
                        { id: 'face' as const, label: 'Caras', Icon: Layers },
                      ] as const
                    ).map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => props.onSetMeshEditSubMode(id)}
                        className={`px-1.5 py-1 rounded border text-[11px] font-medium flex items-center justify-center gap-1 transition-colors ${
                          !meshEdit.drawEdgeMode && meshEdit.subMode === id
                            ? 'bg-sky-500 border-sky-500 text-white font-semibold'
                            : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <Icon className="w-3 h-3 shrink-0" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Draw Edge + Fill Holes quick row */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={props.onToggleMeshEditDrawEdge}
                      className={`px-2 py-1 rounded border text-[11px] font-medium flex items-center justify-center gap-1 transition-colors ${
                        meshEdit.drawEdgeMode
                          ? 'border-emerald-500 bg-emerald-500 text-zinc-950 font-semibold'
                          : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
                      }`}
                    >
                      <PenTool className="w-3 h-3 shrink-0" />
                      <span>Dibujar arista (K)</span>
                    </button>
                    <button
                      type="button"
                      disabled={meshEdit.openHoleCount === 0}
                      onClick={props.onFillMeshEditHoles}
                      className={`px-2 py-1 rounded border text-[11px] font-medium flex items-center justify-center gap-1 transition-colors disabled:opacity-40 ${
                        meshEdit.openHoleCount > 0
                          ? 'border-rose-400 bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 font-semibold'
                          : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span>
                        {meshEdit.openHoleCount > 1
                          ? `Cerrar huecos (${meshEdit.openHoleCount})`
                          : 'Cerrar hueco'}
                      </span>
                    </button>
                  </div>

                  {meshEdit.activeMetricLabel && (
                    <div className="text-[11px] font-mono-num text-sky-700 dark:text-sky-300 bg-white/75 dark:bg-zinc-900/75 px-2 py-1 rounded border border-sky-200 dark:border-sky-800/60">
                      {meshEdit.activeMetricLabel}
                    </div>
                  )}

                  {/* Selected Vertex / Centroid XYZ */}
                  {meshEdit.selectedVertexCoord ? (
                    <div>
                      <div className="text-[10.5px] text-zinc-600 dark:text-zinc-400 mb-1">
                        Posición de la selección ({unitSuffix})
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['x', 'y', 'z'] as const).map((ax) => (
                          <label key={ax} className="flex items-center gap-1">
                            <span className="text-[11px] font-medium text-zinc-500">
                              {ax}=
                            </span>
                            <input
                              type="text"
                              {...numField(`me${ax}`, false, (v) =>
                                props.onSetMeshVertexCoord(ax, v / unitMul)
                              )}
                              className="w-full min-w-0 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug">
                      Hacé clic directo sobre un vértice, arista o cara del sólido en el visor 3D para moverlo o dividirlo.
                    </p>
                  )}

                  {/* Contextual actions */}
                  {meshEdit.subMode === 'vertex' && (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={!meshEdit.canConnectEdge}
                          onClick={props.onConnectMeshEditEdge}
                          className="px-2 py-1 rounded border border-emerald-500/60 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-[11px] font-medium flex items-center justify-center gap-1 disabled:opacity-40"
                        >
                          <PenTool className="w-3 h-3 shrink-0" />
                          <span>Conectar arista (J)</span>
                        </button>
                        <button
                          type="button"
                          disabled={meshEdit.selectedVertices.length < 3}
                          onClick={props.onCreateMeshEditFace}
                          className="px-2 py-1 rounded border border-emerald-500/60 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-[11px] font-medium flex items-center justify-center gap-1 disabled:opacity-40"
                        >
                          <PlusSquare className="w-3 h-3 shrink-0" />
                          <span>Crear cara (F)</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={meshEdit.selectedVertices.length < 2}
                          onClick={() => props.onSubdivideMeshEdit(1)}
                          className="px-2 py-1 rounded border border-amber-400/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-[11px] font-medium flex items-center justify-center gap-1 disabled:opacity-40"
                        >
                          <Split className="w-3 h-3 shrink-0" />
                          <span>Dividir arista</span>
                        </button>
                        <button
                          type="button"
                          disabled={!meshEdit.canDissolve}
                          onClick={props.onDissolveMeshEdit}
                          className="px-2 py-1 rounded border border-red-300 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 text-red-700 dark:text-red-300 text-[11px] font-medium flex items-center justify-center gap-1 disabled:opacity-40"
                        >
                          <Trash2 className="w-3 h-3 shrink-0" />
                          <span>Quitar nodo</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {meshEdit.subMode === 'edge' && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={!meshEdit.canCreateFace}
                        onClick={props.onCreateMeshEditFace}
                        className="px-2 py-1.5 rounded border border-emerald-500/60 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-[11px] font-medium flex items-center justify-center gap-1 disabled:opacity-40"
                      >
                        <PlusSquare className="w-3.5 h-3.5 shrink-0" />
                        <span>Crear cara (F)</span>
                      </button>
                      <button
                        type="button"
                        disabled={meshEdit.selectedEdges.length === 0}
                        onClick={() => props.onSubdivideMeshEdit(1)}
                        className="px-2 py-1.5 rounded border border-amber-400/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-[11px] font-medium flex items-center justify-center gap-1 disabled:opacity-40"
                      >
                        <Split className="w-3.5 h-3.5 shrink-0" />
                        <span>Subdividir arista</span>
                      </button>
                    </div>
                  )}

                  {meshEdit.subMode === 'face' && (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => props.onSubdivideMeshEdit(1)}
                          className="px-2 py-1 rounded border border-amber-400/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-[11px] font-medium flex items-center justify-center gap-1"
                        >
                          <Grid2x2 className="w-3 h-3 shrink-0" />
                          <span>
                            {meshEdit.selectedFaces.length > 0 ? 'Dividir cara' : 'Dividir todo'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={!meshEdit.canMergeCoplanar}
                          onClick={props.onMergeCoplanarMeshEdit}
                          className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] font-medium disabled:opacity-40"
                        >
                          Unir planas
                        </button>
                      </div>

                      {meshEdit.selectedFaces.length > 0 && (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={facePushAmount}
                            onChange={(e) => setFacePushAmount(e.target.value)}
                            className="w-14 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
                            title="Distancia en metros para empujar o hundir la cara"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              props.onPushMeshEditFaces(-(Math.abs(num(facePushAmount)) || 0.5))
                            }
                            className="flex-1 px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] flex items-center justify-center gap-0.5"
                          >
                            <Minus className="w-3 h-3" />
                            <span>Hundir</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              props.onPushMeshEditFaces(Math.abs(num(facePushAmount)) || 0.5)
                            }
                            className="flex-1 px-1.5 py-1 rounded border border-sky-400/60 bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 text-[11px] font-medium flex items-center justify-center gap-0.5"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Empujar</span>
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={!meshEdit.canDeleteFaces}
                        onClick={props.onDeleteMeshEditFaces}
                        title={
                          meshEdit.selectedFaces.length > 0 && !meshEdit.canDeleteFaces
                            ? 'Tiene que quedar al menos 1 cara en la figura'
                            : 'Borrar cara(s) seleccionadas (Supr)'
                        }
                        className="w-full px-2 py-1 rounded border border-red-300 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 text-red-700 dark:text-red-300 text-[11px] font-medium flex items-center justify-center gap-1 disabled:opacity-40"
                      >
                        <Trash2 className="w-3 h-3 shrink-0" />
                        <span>Borrar cara(s)</span>
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 pt-1 border-t border-sky-200 dark:border-sky-800/60">
                    {meshEdit.dirty && (
                      <button
                        type="button"
                        onClick={() => props.onExitMeshEdit(false)}
                        className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-red-50 dark:hover:bg-red-950/40 text-[11px] text-zinc-700 dark:text-zinc-300 flex items-center justify-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Descartar</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => props.onExitMeshEdit(true)}
                      className="flex-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11.5px] font-semibold flex items-center justify-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Terminar edición (Tab)</span>
                    </button>
                  </div>
                </div>
              )}

              {(() => {
                const linkedNotesCount = snapshot.notes.filter((n) => n.targetUid === obj.uid).length;
                const objGameCount =
                  (obj.triggers.length > 0 ? obj.triggers.length : obj.isTriggerZone ? 1 : 0) +
                  (obj.npc?.enabled ? 1 : 0) +
                  (obj.vehicle?.enabled ? 1 : 0) +
                  (obj.collectible ? 1 : 0) +
                  (obj.motion && obj.motion.mode !== 'none' ? 1 : 0) +
                  (obj.hazard ? 1 : 0) +
                  (obj.dyn ? 1 : 0) +
                  (obj.climbable ? 1 : 0);
                const tabs: { id: 'forma' | 'aspecto' | 'juego' | 'notas'; label: string; Icon: React.FC<{ className?: string }>; badge?: number }[] = [
                  { id: 'forma', label: 'Forma', Icon: Box },
                  { id: 'aspecto', label: 'Aspecto', Icon: Palette },
                  ...(!is2DMode && !isPS
                    ? [{ id: 'juego' as const, label: 'Juego', Icon: Gamepad2, badge: objGameCount }]
                    : []),
                  { id: 'notas', label: 'Notas', Icon: StickyNote, badge: linkedNotesCount },
                ];
                return (
                  <div
                    role="tablist"
                    aria-label="Secciones del objeto"
                    data-testid="object-inspector-tabs"
                    className="grid gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 sticky top-0 z-10"
                    style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
                  >
                    {tabs.map(({ id, label, Icon, badge }) => {
                      const active = inspectorTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          data-testid={`inspector-tab-${id}`}
                          onClick={() => setInspectorTab(id)}
                          className={`h-7 px-1 rounded-md text-[10.5px] font-medium flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-white dark:bg-zinc-800 text-sky-700 dark:text-sky-300 font-semibold shadow-xs border border-zinc-200/80 dark:border-zinc-700'
                              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-white/60 dark:hover:bg-zinc-800/60 border border-transparent'
                          }`}
                        >
                          <Icon className="w-3 h-3 shrink-0" />
                          <span>{label}</span>
                          {typeof badge === 'number' && badge > 0 && (
                            <span
                              className={`px-1 rounded-full text-[9.5px] font-mono-num font-bold leading-tight ${
                                id === 'juego'
                                  ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                                  : 'bg-sky-500/20 text-sky-700 dark:text-sky-300'
                              }`}
                            >
                              {badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })()}

              {/* TAB: FORMA */}
              {inspectorTab === 'forma' && (
                <div className="space-y-3">
              {/* Punto coordinates OR Segmento endpoints OR Standard Pos/Size/Rot */}
              {isPunto ? (
                <div className="space-y-2">
                  <div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                      Coordenadas del punto ({unitSuffix})
                    </div>
                    <div className={`grid ${is2DMode ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
                      {(is2DMode ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((ax) => (
                        <label key={ax} className="flex items-center gap-1">
                          <span className="text-[11px] font-medium text-zinc-500">
                            {ax}=
                          </span>
                          <input
                            type="text"
                            {...numField(`p${ax}`, objBlocked, (v) =>
                              props.onUpdateObjPos(ax, v / unitMul)
                            )}
                            className="w-full min-w-0 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={props.onAutocomplete}
                    className="w-full px-2.5 py-1.5 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {is2DMode
                        ? 'Autocompletar figura plana'
                        : 'Autocompletar figura (2D / 3D)'}
                    </span>
                  </button>
                </div>
              ) : isSegmento && obj.endpoints ? (
                <div className="space-y-2">
                  {(['a', 'b'] as const).map((endKey) => (
                    <div key={endKey}>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                        Extremo {endKey.toUpperCase()} ({unitSuffix})
                      </div>
                      <div className={`grid ${is2DMode ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
                        {(is2DMode ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((ax) => (
                          <label key={ax} className="flex items-center gap-1">
                            <span className="text-[11px] font-medium text-zinc-500">
                              {ax}=
                            </span>
                            <input
                              type="text"
                              {...numField(`s${endKey}${ax}`, objBlocked, (v) => {
                                const ep = obj.endpoints!;
                                const meters = v / unitMul;
                                const nextA =
                                  endKey === 'a' ? { ...ep.a, [ax]: meters } : ep.a;
                                const nextB =
                                  endKey === 'b' ? { ...ep.b, [ax]: meters } : ep.b;
                                props.onUpdateSegmentEndpoints(
                                  obj.uid,
                                  nextA,
                                  nextB
                                );
                              })}
                              className="w-full min-w-0 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={props.onAutocomplete}
                    className="w-full px-2.5 py-1.5 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {is2DMode
                        ? 'Autocompletar figura plana'
                        : 'Autocompletar figura (2D / 3D)'}
                    </span>
                  </button>
                </div>
              ) : (
                <>
                  {/* Position */}
                  <div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                      {is2DMode
                        ? 'Posición en la hoja (cm)'
                        : 'Posición base (m) · z = 0 apoya en el piso'}
                    </div>
                    <div className={`grid ${is2DMode ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
                      {(is2DMode ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((ax) => (
                        <label key={ax} className="flex items-center gap-1">
                          <span className="text-[11px] font-medium text-zinc-500">{ax}=</span>
                          <input
                            type="text"
                            {...numField(`p${ax}`, objBlocked, (v) =>
                              props.onUpdateObjPos(ax, v / unitMul)
                            )}
                            className="w-full min-w-0 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Dimensions */}
                  <div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">
                      {is2DMode ? 'Tamaño en centímetros' : 'Tamaño en metros'}
                    </div>
                    <div className={`grid ${is2DMode ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
                      {(is2DMode ? (['x', 'y'] as const) : (['x', 'y', 'z'] as const)).map((ax) => (
                        <label key={ax} className="flex items-center gap-1">
                          <span className="text-[11px] font-medium text-zinc-500">
                            {ax.toUpperCase()}=
                          </span>
                          <input
                            type="text"
                            {...numField(
                              `d${ax}`,
                              objBlocked || (pl2 && ax === 'z'),
                              (v) => {
                                if (v > 0) props.onUpdateObjSize(ax, v / unitMul);
                              }
                            )}
                            className="w-full min-w-0 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Radius for Esfera, Cilindro, Cono, Círculo */}
                  {(obj.tipo === 'Esfera' ||
                    obj.tipo === 'Cilindro' ||
                    obj.tipo === 'Cono' ||
                    (obj.tipo === 'Círculo' && !obj.pts)) && (
                    <label className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Radio ({unitSuffix})
                      </span>
                      <input
                        type="text"
                        placeholder="—"
                        {...numField('rad', objBlocked, (v) => {
                          if (v > 0) props.onUpdateObjRadius(v / unitMul);
                        })}
                        className="w-28 font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                      />
                    </label>
                  )}

                  {/* Uniform Scale & Rotation */}
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Proporción (%)
                      </span>
                      <input
                        type="text"
                        {...numField('pc', objBlocked, (v) => {
                          if (v > 0) props.onUpdateObjScale(v);
                        })}
                        className="mt-0.5 w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Giro (°)
                      </span>
                      <input
                        type="text"
                        {...numField('gi', objBlocked, (v) =>
                          props.onUpdateObjRot('gi', v)
                        )}
                        className="mt-0.5 w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                      />
                    </label>
                  </div>

                  {/* Inclination (3D only) */}
                  {!is2DMode && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11.5px] text-zinc-600 dark:text-zinc-400 shrink-0">
                          Inclinación
                        </span>
                        <input
                          type="text"
                          {...numField('inc', objBlocked, (v) =>
                            props.onUpdateObjRot('inc', v)
                          )}
                          className="w-16 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                        />
                        <button
                          type="button"
                          disabled={objBlocked}
                          onClick={() => props.onUpdateObjRot('inc', 0)}
                          title="0°"
                          className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px] disabled:opacity-40"
                        >
                          {!pl2 && !isEx ? 'Derecho' : 'Acostada'}
                        </button>
                        <button
                          type="button"
                          disabled={objBlocked}
                          onClick={() => props.onUpdateObjRot('inc', 90)}
                          title="90°"
                          className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px] disabled:opacity-40"
                        >
                          {!pl2 && !isEx ? 'Acostado' : 'Parada'}
                        </button>
                      </div>
                      {!isEx && (
                        <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 leading-snug">
                          {pl2
                            ? '0° = acostada en el piso, 90° = parada como cartel (su alto es Y).'
                            : '0° = derecho en su base. Al inclinarlo se tumba hacia el frente.'}
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}

              <AlignmentSection
                is2DMode={is2DMode}
                disabled={objBlocked}
                onAlign={(kind) => props.onAlignObj(kind)}
              />

              {/* Vertices & Extrusion (2D, Extruded, 3D primitives, or Malla) */}
              {!obj.npc?.enabled &&
                (pl2 ||
                  (isEx && !is2DMode) ||
                  (!is2DMode && obj.tipo !== 'Punto' && obj.tipo !== 'Segmento')) && (
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5">
                  <div className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                    {is2DMode ? 'Nodos y división' : 'Nodos, caras y división'}
                  </div>

                  {!is2DMode && !pl2 && obj.tipo !== 'Punto' && obj.tipo !== 'Segmento' && !isMeshEditingThis && (
                    <button
                      type="button"
                      disabled={objBlocked}
                      onClick={() => props.onEnterMeshEdit(obj.uid)}
                      className="w-full px-2.5 py-1.5 rounded border border-sky-500/70 bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"
                      title="Editá vértices, aristas y caras directamente sobre el modelo 3D (Atajo Tab)"
                    >
                      <GitCommitHorizontal className="w-3.5 h-3.5 shrink-0" />
                      <span>Editar en 3D (nodos · aristas · caras)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={objBlocked}
                    onClick={() => props.onOpenVertexEditor(obj.uid)}
                    className="w-full px-2.5 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-40"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{is2DMode ? 'Editar nodos y dividir' : 'Editor plano / dividir 2D'}</span>
                  </button>

                  {!is2DMode && !pl2 && obj.tipo !== 'Punto' && obj.tipo !== 'Segmento' && !isMeshEditingThis && (
                    <button
                      type="button"
                      disabled={objBlocked}
                      onClick={() => props.onSubdivideFaces(obj.uid, 1)}
                      className="w-full px-2.5 py-1.5 rounded border border-amber-400/60 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-40"
                      title="Inserta puntos medios en las aristas y divide cada cara en facetas más pequeñas"
                    >
                      <Grid2x2 className="w-3.5 h-3.5" />
                      <span>Subdividir caras (×4)</span>
                    </button>
                  )}

                  {pl2 && !is2DMode && (
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-2 text-xs">
                        <span className="text-zinc-500 dark:text-zinc-400">Espesor (m):</span>
                        <input
                          type="text"
                          value={extrudeThickness}
                          disabled={objBlocked}
                          onChange={(e) => setExtrudeThickness(e.target.value)}
                          className="w-16 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs"
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          disabled={objBlocked}
                          onClick={() =>
                            props.onExtrude(1, num(extrudeThickness) || 0.5)
                          }
                          className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px] disabled:opacity-40"
                        >
                          ⬆ Extruir afuera
                        </button>
                        <button
                          type="button"
                          disabled={objBlocked}
                          onClick={() =>
                            props.onExtrude(-1, num(extrudeThickness) || 0.5)
                          }
                          className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px] disabled:opacity-40"
                        >
                          ⬇ Extruir adentro
                        </button>
                      </div>
                    </div>
                  )}

                  {isEx && !is2DMode && (
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        disabled={objBlocked}
                        onClick={props.onInvertExtrude}
                        className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px] disabled:opacity-40"
                      >
                        ⇅ Invertir sentido
                      </button>
                      <button
                        type="button"
                        disabled={objBlocked}
                        onClick={props.onFlattenExtrude}
                        className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px] disabled:opacity-40"
                      >
                        Volver a plana
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Text inside 2D figure */}
              {pl2 && (
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  <button
                    type="button"
                    disabled={objBlocked}
                    onClick={() => props.onOpenTextEditor(obj.uid)}
                    className="w-full px-2.5 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium flex items-center justify-center gap-1.5 disabled:opacity-40"
                  >
                    <Type className="w-3.5 h-3.5" />
                    <span>{obj.txt?.s ? 'Editar texto' : 'Agregar texto'}</span>
                  </button>
                </div>
              )}

              <MathMetricsBox obj={obj} is2DMode={is2DMode} />
                </div>
              )}

              {/* TAB: ASPECTO */}
              {inspectorTab === 'aspecto' && (
                <div className="space-y-2.5">
              {/* Surface Fill (Patterns & Images) */}
              {obj.hasFaces && !obj.npc?.enabled && (
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                    Relleno de superficie
                  </div>
                  <select
                    disabled={objBlocked}
                    value={
                      obj.tex
                        ? obj.tex.k === 'img'
                          ? 'img'
                          : obj.tex.n
                        : ''
                    }
                    onChange={(e) => {
                      const needPicker = props.onSetTextureMode(
                        e.target.value as '' | PatternName | 'img'
                      );
                      if (needPicker) imgFileRef.current?.click();
                    }}
                    className="w-full px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs disabled:opacity-50"
                  >
                    <option value="">Color liso</option>
                    {Object.entries(PATTERNS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                    <option value="img">🖼 Imagen…</option>
                  </select>

                  {obj.tex?.k === 'pat' && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        type="color"
                        disabled={objBlocked}
                        value={obj.tex.c1}
                        onChange={(e) =>
                          props.onUpdatePattern({ c1: e.target.value })
                        }
                        className="w-7 h-6 rounded border border-zinc-300 dark:border-zinc-700 cursor-pointer"
                      />
                      <input
                        type="color"
                        disabled={objBlocked}
                        value={obj.tex.c2}
                        onChange={(e) =>
                          props.onUpdatePattern({ c2: e.target.value })
                        }
                        className="w-7 h-6 rounded border border-zinc-300 dark:border-zinc-700 cursor-pointer"
                      />
                      <label className="flex items-center gap-1 text-xs">
                        <span className="text-zinc-500">Celda</span>
                        <input
                          type="text"
                          {...numField('tps', objBlocked, (v) => {
                            const meters = v / unitMul;
                            if (meters >= (is2DMode ? 0.002 : 0.01)) {
                              props.onUpdatePattern({ s: meters });
                            }
                          })}
                          className="w-14 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs"
                        />
                        <span>{unitSuffix}</span>
                      </label>
                    </div>
                  )}

                  {obj.tex?.k === 'img' && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-1">
                        <select
                          disabled={objBlocked}
                          value={obj.tex.img}
                          onChange={(e) => props.onSetImageId(e.target.value)}
                          className="flex-1 min-w-0 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs"
                        >
                          {snapshot.images.map((im) => (
                            <option key={im.id} value={im.id}>
                              {im.name.slice(0, 22)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={objBlocked}
                          onClick={() => imgFileRef.current?.click()}
                          className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs flex items-center gap-1 shrink-0"
                        >
                          <FolderOpen className="w-3 h-3" />
                          <span>Otra</span>
                        </button>
                      </div>
                      <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                        {!pl2
                          ? 'La imagen cubre cada superficie del cuerpo.'
                          : 'Para recortarla con la forma que quieras: Editar vértices.'}
                      </p>
                    </div>
                  )}

                  <input
                    ref={imgFileRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) props.onUploadImageTexture(f);
                    }}
                  />
                </div>
              )}

              {/* Color, Wireframe, Show dims, Shadow, Material & PBR */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="color"
                      value={obj.co}
                      onChange={(e) =>
                        props.onUpdateObjAppearance({ co: e.target.value })
                      }
                      className="w-8 h-6 rounded border border-zinc-300 dark:border-zinc-700 cursor-pointer"
                    />
                    <span className="text-zinc-600 dark:text-zinc-300">Color</span>
                  </label>
                  {!isPS && (
                    <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={obj.wf}
                        onChange={(e) =>
                          props.onUpdateObjAppearance({ wf: e.target.checked })
                        }
                        className="accent-sky-500"
                      />
                      <span>Ver alambre</span>
                    </label>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!obj.showDims}
                    onChange={(e) =>
                      props.onToggleObjectShowDims(obj.uid, e.target.checked)
                    }
                    className="accent-sky-500"
                  />
                  <span>Mostrar medidas en la escena</span>
                </label>

                {!is2DMode && !isPunto && (
                  <div className="p-2 rounded border border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 space-y-1.5">
                    <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1">
                      <Sun className="w-3.5 h-3.5 shrink-0" />
                      <span>Sombra y trigonometría solar</span>
                    </div>
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!obj.castShadow}
                        onChange={(e) => props.onSetObjShadow(e.target.checked)}
                        className="accent-amber-500 cursor-pointer"
                      />
                      <span>Proyectar sombra</span>
                    </label>
                    <label className="flex items-center gap-2 px-1.5 py-1 rounded border border-amber-400/35 bg-white/70 dark:bg-zinc-900/60 text-xs cursor-pointer hover:bg-amber-50/70 dark:hover:bg-amber-950/40">
                      <input
                        type="checkbox"
                        checked={!!obj.showSunRay}
                        onChange={(e) => props.onSetObjSunRay(e.target.checked)}
                        className="accent-amber-500 cursor-pointer"
                      />
                      <span className="font-medium">
                        Mostrar línea del ángulo del sol
                      </span>
                    </label>

                    {obj.showSunRay && (
                      <div className="pt-1 border-t border-amber-500/25 space-y-1 text-[11px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-zinc-600 dark:text-zinc-300">
                            Elevación solar (α)
                          </span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={MIN_SUN_ELEVATION_DEG}
                              max={MAX_SUN_ELEVATION_DEG}
                              step={1}
                              value={Math.round(snapshot.sunElevationDeg * 10) / 10}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                if (Number.isFinite(v)) {
                                  props.onChangeSunElevation(v, true);
                                }
                              }}
                              className="w-14 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-right text-[11px]"
                            />
                            <span className="text-zinc-500">°</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-zinc-600 dark:text-zinc-300">
                            Azimut (dirección)
                          </span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={MIN_SUN_AZIMUTH_DEG}
                              max={MAX_SUN_AZIMUTH_DEG}
                              step={5}
                              value={Math.round(snapshot.sunAzimuthDeg * 10) / 10}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                if (Number.isFinite(v)) {
                                  props.onChangeSunAzimuth(v, true);
                                }
                              }}
                              className="w-14 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-right text-[11px]"
                            />
                            <span className="text-zinc-500">°</span>
                          </div>
                        </div>
                        {obj.solarTriangle && obj.solarTriangle.height >= 0.002 ? (
                          <div className="space-y-0.5 font-mono-num text-[11px] pt-0.5">
                            <div className="flex justify-between gap-2">
                              <span className="text-sky-700 dark:text-sky-300 font-sans">
                                Altura máx. (h):
                              </span>
                              <span className="font-semibold">
                                {fmt(obj.solarTriangle.height)} m
                              </span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-emerald-700 dark:text-emerald-300 font-sans">
                                Sombra (h / tan α):
                              </span>
                              <span className="font-semibold">
                                {fmt(obj.solarTriangle.shadowLength)} m
                              </span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-amber-700 dark:text-amber-300 font-sans">
                                Rayo (√(h² + L²)):
                              </span>
                              <span className="font-semibold">
                                {fmt(obj.solarTriangle.rayLength)} m
                              </span>
                            </div>
                          </div>
                        ) : (
                          <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                            El objeto no tiene altura sobre el piso (z = 0) para trazar el triángulo.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {!is2DMode && !isPS && obj.hasFaces && !obj.npc?.enabled && (
                  <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                        Material 3D
                      </span>
                      {(obj.surfaceEffect !== 'none' ||
                        !!obj.pbr ||
                        Math.abs((obj.opacity ?? 1) - 1) > 0.005 ||
                        Math.round(obj.shininess ?? 40) !== 40 ||
                        (obj.specularColor || '#ffffff').toLowerCase() !== '#ffffff') && (
                        <button
                          type="button"
                          onClick={() => {
                            props.onClearObjPbr();
                            props.onUpdateObjMaterial({
                              opacity: 1,
                              shininess: 40,
                              specularColor: '#ffffff',
                              surfaceEffect: 'none',
                            });
                          }}
                          className="text-[10.5px] text-sky-600 dark:text-sky-400 hover:underline"
                        >
                          Restablecer
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-4 gap-1">
                      {[
                        { label: 'Mate', opacity: 1, shininess: 5, specularColor: '#ffffff' },
                        { label: 'Estándar', opacity: 1, shininess: 40, specularColor: '#ffffff' },
                        { label: 'Pulido', opacity: 1, shininess: 90, specularColor: '#ffffff' },
                        { label: 'Vidrio', opacity: 0.35, shininess: 95, specularColor: '#e0f2fe' },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            props.onUpdateObjMaterial({
                              opacity: preset.opacity,
                              shininess: preset.shininess,
                              specularColor: preset.specularColor,
                              surfaceEffect: 'none',
                            })
                          }
                          className="px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[10.5px] font-medium truncate"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10.5px] font-medium text-zinc-500 dark:text-zinc-400">
                        Superficie animada (Modo Jugar)
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          data-testid="surface-effect-water-btn"
                          onClick={() =>
                            props.onUpdateObjMaterial({
                              surfaceEffect: 'water',
                              opacity: 0.65,
                              shininess: 95,
                              specularColor: '#bae6fd',
                              co: '#0ea5e9',
                              col: false,
                            })
                          }
                          className={`px-2 py-1.5 rounded border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                            obj.surfaceEffect === 'water'
                              ? 'border-sky-500 bg-sky-500/20 text-sky-700 dark:text-sky-300'
                              : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-sky-50 dark:hover:bg-sky-950/40 text-zinc-700 dark:text-zinc-200'
                          }`}
                        >
                          <Waves className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                          <span>Agua</span>
                        </button>
                        <button
                          type="button"
                          data-testid="surface-effect-lava-btn"
                          onClick={() =>
                            props.onUpdateObjMaterial({
                              surfaceEffect: 'lava',
                              opacity: 1,
                              shininess: 35,
                              specularColor: '#fde047',
                              co: '#ea580c',
                              col: false,
                            })
                          }
                          className={`px-2 py-1.5 rounded border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                            obj.surfaceEffect === 'lava'
                              ? 'border-orange-500 bg-orange-500/20 text-orange-700 dark:text-orange-300'
                              : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-orange-50 dark:hover:bg-orange-950/40 text-zinc-700 dark:text-zinc-200'
                          }`}
                        >
                          <Flame className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                          <span>Lava</span>
                        </button>
                      </div>
                      {obj.surfaceEffect === 'water' && (
                        <p className="text-[10.5px] text-sky-700 dark:text-sky-300">
                          Podés entrar al agua y nadar manteniendo Espacio en Modo Jugar.
                        </p>
                      )}
                      {obj.surfaceEffect === 'lava' && (
                        <p className="text-[10.5px] text-orange-700 dark:text-orange-300">
                          Si tocás la lava en Modo Jugar te quemarás y volverás al inicio.
                        </p>
                      )}
                    </div>

                    <label className="block space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-zinc-600 dark:text-zinc-300">Opacidad</span>
                        <span className="font-mono-num text-[11px] text-zinc-500 dark:text-zinc-400">
                          {Math.round((obj.opacity ?? 1) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={5}
                        max={100}
                        step={5}
                        value={Math.round((obj.opacity ?? 1) * 100)}
                        onChange={(e) =>
                          props.onUpdateObjMaterial({
                            opacity: Number(e.target.value) / 100,
                          })
                        }
                        className="w-full accent-sky-500 cursor-pointer h-1.5"
                      />
                    </label>

                    <label className="block space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-zinc-600 dark:text-zinc-300">Brillo</span>
                        <span className="font-mono-num text-[11px] text-zinc-500 dark:text-zinc-400">
                          {Math.round(obj.shininess ?? 40)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={Math.round(obj.shininess ?? 40)}
                        onChange={(e) =>
                          props.onUpdateObjMaterial({
                            shininess: Number(e.target.value),
                          })
                        }
                        className="w-full accent-sky-500 cursor-pointer h-1.5"
                      />
                    </label>

                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="color"
                          value={obj.specularColor || '#ffffff'}
                          onChange={(e) =>
                            props.onUpdateObjMaterial({
                              specularColor: e.target.value,
                            })
                          }
                          className="w-8 h-6 rounded border border-zinc-300 dark:border-zinc-700 cursor-pointer"
                        />
                        <span className="text-zinc-600 dark:text-zinc-300">
                          Color reflectante
                        </span>
                      </label>
                      <span className="font-mono-num text-[11px] uppercase text-zinc-500 dark:text-zinc-400">
                        {obj.specularColor || '#ffffff'}
                      </span>
                    </div>

                    {/* PBR Textures & Physical Materials */}
                    <div
                      data-testid="pbr-section"
                      className="pt-2 border-t border-zinc-200/80 dark:border-zinc-800 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                          Texturas y materiales PBR
                        </span>
                        {obj.pbr && (
                          <button
                            type="button"
                            data-testid="pbr-clear-btn"
                            onClick={props.onClearObjPbr}
                            className="text-[10.5px] text-zinc-500 hover:text-red-500 hover:underline"
                          >
                            Quitar PBR
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-1">
                        {PBR_PRESETS.map((preset) => {
                          const active = obj.pbr?.preset === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              data-testid={`pbr-preset-${preset.id}`}
                              disabled={objBlocked}
                              onClick={() => props.onApplyPbrPreset(preset.id)}
                              className={`px-1.5 py-1 rounded border text-[10.5px] font-medium flex items-center gap-1 transition-colors disabled:opacity-45 ${
                                active
                                  ? 'border-sky-400 bg-sky-50 dark:bg-sky-950/45 text-sky-700 dark:text-sky-300 font-semibold'
                                  : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200'
                              }`}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/20 dark:border-white/25 shrink-0"
                                style={{ backgroundColor: preset.swatch }}
                              />
                              <span className="truncate">{preset.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {obj.pbr?.preset === 'skin' && (
                        <div className="p-1.5 rounded border border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 space-y-1">
                          <div className="text-[10.5px] font-medium text-amber-800 dark:text-amber-300">
                            Tono de piel humana
                          </div>
                          <div className="grid grid-cols-6 gap-1">
                            {SKIN_TONES.map((tone) => {
                              const selected =
                                (obj.pbr?.skinTone || obj.co).toLowerCase() ===
                                tone.color.toLowerCase();
                              return (
                                <button
                                  key={tone.id}
                                  type="button"
                                  data-testid={`skin-tone-${tone.id}`}
                                  title={tone.label}
                                  onClick={() =>
                                    props.onUpdateObjPbr({
                                      preset: 'skin',
                                      skinTone: tone.color,
                                    })
                                  }
                                  className={`h-5 rounded border transition-transform ${
                                    selected
                                      ? 'border-sky-500 ring-2 ring-sky-400/50 scale-105'
                                      : 'border-black/20 dark:border-white/25 hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: tone.color }}
                                />
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {(() => {
                        const presetDef = getPbrPresetDef(obj.pbr?.preset);
                        const metalVal =
                          obj.pbr?.metalness ?? presetDef?.metalness ?? 0;
                        const roughVal =
                          obj.pbr?.roughness ??
                          presetDef?.roughness ??
                          Math.max(0.04, 1 - ((obj.shininess ?? 40) / 100) * 0.94);
                        const normScaleVal =
                          obj.pbr?.normalScale ?? presetDef?.normalScale ?? 1;
                        const repeatVal =
                          obj.pbr?.repeat ?? presetDef?.repeat ?? 1;

                        return (
                          <div className="space-y-1.5">
                            <label className="block space-y-0.5">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-zinc-600 dark:text-zinc-300">
                                  Metalicidad
                                </span>
                                <span className="font-mono-num text-zinc-500 dark:text-zinc-400">
                                  {Math.round(metalVal * 100)}%
                                </span>
                              </div>
                              <input
                                type="range"
                                data-testid="pbr-metalness-slider"
                                min={0}
                                max={100}
                                step={2}
                                value={Math.round(metalVal * 100)}
                                onChange={(e) =>
                                  props.onUpdateObjPbr({
                                    metalness: Number(e.target.value) / 100,
                                  })
                                }
                                className="w-full accent-sky-500 cursor-pointer h-1.5"
                              />
                            </label>

                            <label className="block space-y-0.5">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-zinc-600 dark:text-zinc-300">
                                  Rugosidad (Roughness)
                                </span>
                                <span className="font-mono-num text-zinc-500 dark:text-zinc-400">
                                  {Math.round(roughVal * 100)}%
                                </span>
                              </div>
                              <input
                                type="range"
                                data-testid="pbr-roughness-slider"
                                min={4}
                                max={100}
                                step={2}
                                value={Math.round(roughVal * 100)}
                                onChange={(e) =>
                                  props.onUpdateObjPbr({
                                    roughness: Number(e.target.value) / 100,
                                  })
                                }
                                className="w-full accent-sky-500 cursor-pointer h-1.5"
                              />
                            </label>

                            <div className="grid grid-cols-2 gap-2">
                              <label className="block space-y-0.5">
                                <div className="flex items-center justify-between text-[10.5px]">
                                  <span className="text-zinc-500 dark:text-zinc-400">
                                    Relieve
                                  </span>
                                  <span className="font-mono-num text-zinc-500 dark:text-zinc-400">
                                    {Math.round(normScaleVal * 100)}%
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  data-testid="pbr-normalscale-slider"
                                  min={0}
                                  max={200}
                                  step={10}
                                  value={Math.round(normScaleVal * 100)}
                                  onChange={(e) =>
                                    props.onUpdateObjPbr({
                                      normalScale: Number(e.target.value) / 100,
                                    })
                                  }
                                  className="w-full accent-sky-500 cursor-pointer h-1.5"
                                />
                              </label>
                              <label className="block space-y-0.5">
                                <div className="flex items-center justify-between text-[10.5px]">
                                  <span className="text-zinc-500 dark:text-zinc-400">
                                    Escala UV
                                  </span>
                                  <span className="font-mono-num text-zinc-500 dark:text-zinc-400">
                                    {repeatVal.toFixed(1)}x
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  data-testid="pbr-repeat-slider"
                                  min={0.5}
                                  max={8}
                                  step={0.5}
                                  value={repeatVal}
                                  onChange={(e) =>
                                    props.onUpdateObjPbr({
                                      repeat: Number(e.target.value),
                                    })
                                  }
                                  className="w-full accent-sky-500 cursor-pointer h-1.5"
                                />
                              </label>
                            </div>
                          </div>
                        );
                      })()}

                      <div className="space-y-1 pt-1">
                        <div className="text-[10.5px] font-medium text-zinc-500 dark:text-zinc-400">
                          Mapas PBR propios (PNG / JPG)
                        </div>
                        {PBR_TEXTURE_SLOTS.map(({ slot, label, hint }) => {
                          const assignedId = obj.pbr?.[slot] || null;
                          const assignedName = assignedId
                            ? snapshot.images.find((im) => im.id === assignedId)?.name ||
                              'Cargado'
                            : null;
                          return (
                            <div
                              key={slot}
                              className="flex items-center justify-between gap-1.5 px-1.5 py-1 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50/70 dark:bg-zinc-800/50 text-[10.5px]"
                              title={hint}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="font-medium text-zinc-700 dark:text-zinc-200 truncate">
                                  {label}
                                </div>
                                {assignedName && (
                                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 truncate">
                                    {assignedName}
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {snapshot.images.length > 0 && (
                                  <select
                                    aria-label={`Elegir mapa ${label}`}
                                    value={assignedId || ''}
                                    onChange={(e) =>
                                      props.onSetPbrMapId(
                                        slot,
                                        e.target.value || null
                                      )
                                    }
                                    className="max-w-[74px] px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10px]"
                                  >
                                    <option value="">Auto</option>
                                    {snapshot.images.map((im) => (
                                      <option key={im.id} value={im.id}>
                                        {im.name.slice(0, 14)}
                                      </option>
                                    ))}
                                  </select>
                                )}
                                <label className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 flex items-center gap-1 cursor-pointer">
                                  <Upload className="w-2.5 h-2.5 text-sky-500" />
                                  <span>Subir</span>
                                  <input
                                    type="file"
                                    data-testid={`pbr-upload-${slot}`}
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      e.target.value = '';
                                      if (f) props.onUploadPbrMap(slot, f);
                                    }}
                                  />
                                </label>
                                {assignedId && (
                                  <button
                                    type="button"
                                    title={`Quitar ${label}`}
                                    onClick={() => props.onSetPbrMapId(slot, null)}
                                    className="p-0.5 rounded text-zinc-400 hover:text-red-500"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

              </div>
                </div>
              )}

              {/* TAB: JUEGO */}
              {inspectorTab === 'juego' && !isPS && !is2DMode && (
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={obj.col}
                        onChange={(e) => props.onSetObjCollision(e.target.checked)}
                        className="accent-sky-500"
                      />
                      <span>🧱 Tiene colisión (al caminar)</span>
                    </label>
                    <label
                      className="flex items-center gap-2 text-xs cursor-pointer"
                      title="Al acercarte en Modo Jugar a una superficie a 90°, el personaje trepa automáticamente hacia arriba"
                    >
                      <input
                        type="checkbox"
                        checked={!!obj.climbable}
                        onChange={(e) => props.onSetObjClimbable(e.target.checked)}
                        className="accent-amber-500"
                      />
                      <span>🪜 Escalable / Escalera vertical</span>
                    </label>
                    <label
                      className="flex items-center gap-2 text-xs cursor-pointer"
                      title="En Modo Jugar, si el jugador toca este objeto pierde 1 corazón"
                    >
                      <input
                        type="checkbox"
                        checked={!!obj.hazard}
                        onChange={(e) => props.onSetObjHazard(e.target.checked)}
                        className="accent-rose-500"
                      />
                      <span>💔 Quita 1 corazón al tocar (Trampa / Daño)</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!obj.dyn}
                        onChange={(e) => props.onSetObjDynamic(e.target.checked)}
                        className="accent-emerald-500"
                      />
                      <span>⚽ Empujable / Física dinámica (en Jugar)</span>
                    </label>
                    {obj.dyn && (
                      <div className="p-2 rounded border border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-950/20 space-y-2">
                        <label className="block space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
                            <span>Masa</span>
                            <span className="font-mono-num">{fmt(obj.mass ?? 1, 1)} kg</span>
                          </div>
                          <input
                            type="range"
                            min={0.2}
                            max={25}
                            step={0.2}
                            value={obj.mass ?? 1}
                            onChange={(e) =>
                              props.onUpdateObjPhysics({
                                mass: Number(e.target.value),
                              })
                            }
                            className="w-full accent-emerald-500 cursor-pointer h-1.5"
                          />
                        </label>
                        <label className="block space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
                            <span>Rebote</span>
                            <span className="font-mono-num">
                              {Math.round((obj.bounce ?? 0.35) * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={0.9}
                            step={0.05}
                            value={obj.bounce ?? (obj.tipo === 'Esfera' ? 0.45 : 0.15)}
                            onChange={(e) =>
                              props.onUpdateObjPhysics({
                                bounce: Number(e.target.value),
                              })
                            }
                            className="w-full accent-emerald-500 cursor-pointer h-1.5"
                          />
                        </label>
                        <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 leading-snug">
                          Caminá contra el objeto o presioná{' '}
                          <span className="font-mono-num font-semibold">F</span> en Jugar para empujarlo.
                        </p>
                      </div>
                    )}

                    {/* Animated Walking & Talking NPC Behavior (shown first for NPCs) */}
                    {obj.npc?.enabled && (
                      <NpcBehaviorPanel
                        obj={obj}
                        blocked={objBlocked}
                        snapshot={snapshot}
                        onSetNpc={props.onSetObjNpc}
                        onAddWaypointHere={props.onAddNpcWaypointHere}
                        onTogglePlaceWaypoint={props.onToggleNpcPlaceWaypoint}
                        onTogglePreview={props.onToggleNpcPreview}
                      />
                    )}

                    {/* Collectible Item (Coin, Key, Gem, Custom) */}
                    {!obj.npc?.enabled && (
                      <CollectibleBehaviorPanel
                        target={{ kind: 'obj', obj }}
                        blocked={objBlocked}
                        snapshot={snapshot}
                        onSetCollectible={props.onSetObjCollectible}
                        onReplaceObjMesh={props.onReplaceObjCollectibleMesh}
                      />
                    )}

                    {/* RTS Gatherable Resource Node */}
                    {!obj.npc?.enabled && (
                      <div className="p-2.5 rounded-lg border border-emerald-200/90 dark:border-emerald-900/70 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="flex items-center gap-1.5 text-[11.5px] font-semibold text-emerald-800 dark:text-emerald-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={!!obj.resourceNode?.enabled}
                              disabled={objBlocked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  props.onUpdateObjResourceNode({
                                    enabled: true,
                                    resourceType: obj.resourceNode?.resourceType || 'wood',
                                  });
                                } else {
                                  props.onClearObjResourceNode();
                                }
                              }}
                              className="accent-emerald-600"
                            />
                            <span>Recurso recolectable (RTS)</span>
                          </label>
                          {obj.resourceNode?.enabled && (
                            <button
                              type="button"
                              disabled={objBlocked}
                              onClick={props.onClearObjResourceNode}
                              className="text-[10px] text-rose-600 dark:text-rose-400 hover:underline"
                            >
                              Quitar
                            </button>
                          )}
                        </div>
                        {obj.resourceNode?.enabled && (
                          <div className="space-y-2">
                            <div className="grid grid-cols-4 gap-1">
                              {RTS_RESOURCE_TYPES.map((rt: RtsResourceType) => {
                                const m = RTS_RESOURCE_META[rt];
                                const active = obj.resourceNode?.resourceType === rt;
                                return (
                                  <button
                                    key={rt}
                                    type="button"
                                    disabled={objBlocked}
                                    onClick={() => props.onUpdateObjResourceNode({ resourceType: rt })}
                                    className={`px-1 py-1 rounded text-[10.5px] font-medium border transition-colors ${
                                      active
                                        ? 'border-emerald-500 bg-emerald-600 text-white'
                                        : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
                                    }`}
                                  >
                                    {m.label}
                                  </button>
                                );
                              })}
                            </div>
                            <div className="grid grid-cols-3 gap-1.5 text-[10.5px]">
                              <label className="space-y-0.5">
                                <span className="text-zinc-500 dark:text-zinc-400">Stock máx</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={9999}
                                  disabled={objBlocked}
                                  value={obj.resourceNode.maxAmount}
                                  onChange={(e) =>
                                    props.onUpdateObjResourceNode({
                                      maxAmount: Math.max(1, Number(e.target.value) || 1),
                                    })
                                  }
                                  className="w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                                />
                              </label>
                              <label className="space-y-0.5">
                                <span className="text-zinc-500 dark:text-zinc-400">Por golpe</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={obj.resourceNode.maxAmount}
                                  disabled={objBlocked}
                                  value={obj.resourceNode.yieldPerHit}
                                  onChange={(e) =>
                                    props.onUpdateObjResourceNode({
                                      yieldPerHit: Math.max(1, Number(e.target.value) || 1),
                                    })
                                  }
                                  className="w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                                />
                              </label>
                              <label className="space-y-0.5">
                                <span className="text-zinc-500 dark:text-zinc-400">Reapar. (s)</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={600}
                                  disabled={objBlocked}
                                  value={obj.resourceNode.respawnSec}
                                  onChange={(e) =>
                                    props.onUpdateObjResourceNode({
                                      respawnSec: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                  className="w-full font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                                />
                              </label>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Object Motion & Keyframes */}
                    <MotionBehaviorPanel
                      target={{ kind: 'obj', obj }}
                      blocked={objBlocked}
                      snapshot={snapshot}
                      onSetMotionPreset={props.onSetObjMotionPreset}
                      onSetMotion={props.onSetObjMotion}
                      onCaptureKeyframe={props.onCaptureObjMotionKeyframe}
                      onGoToKeyframe={props.onGoToObjMotionKeyframe}
                      onDeleteKeyframe={props.onDeleteObjMotionKeyframe}
                      onTogglePreview={() => props.onToggleObjMotionPreview(obj.uid)}
                      onSelectObjectByUid={props.onSelectObjectByUid}
                      onSelectGroupById={props.onSelectGroupById}
                    />

                    {/* Triggers & Actions (Godot signals / Scratch events) */}
                    <TriggersBehaviorPanel
                      target={{ kind: 'obj', obj }}
                      blocked={objBlocked}
                      snapshot={snapshot}
                      onSetTriggerZone={props.onSetObjTriggerZone}
                      onSetTriggers={props.onSetObjTriggers}
                      onSelectObjectByUid={props.onSelectObjectByUid}
                      onSelectGroupById={props.onSelectGroupById}
                    />

                    {/* Driveable Vehicle Behavior */}
                    {!obj.npc?.enabled && (
                      <VehicleBehaviorPanel
                        target={{ kind: 'obj', obj }}
                        blocked={objBlocked}
                        snapshot={snapshot}
                        onSetVehicle={props.onSetObjVehicle}
                      />
                    )}

                    {/* Animated Walking & Talking NPC Behavior (toggle when not yet enabled) */}
                    {!obj.npc?.enabled && (
                      <NpcBehaviorPanel
                        obj={obj}
                        blocked={objBlocked}
                        snapshot={snapshot}
                        onSetNpc={props.onSetObjNpc}
                        onAddWaypointHere={props.onAddNpcWaypointHere}
                        onTogglePlaceWaypoint={props.onToggleNpcPlaceWaypoint}
                        onTogglePreview={props.onToggleNpcPreview}
                      />
                    )}
                  </div>
              )}

              {/* TAB: NOTAS */}
              {inspectorTab === 'notas' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                      <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                      <span>Notas adhesivas 3D</span>
                    </span>
                    <div className="flex items-center gap-1">
                      {snapshot.noteCount > 0 && (
                        <button
                          type="button"
                          onClick={props.onOpenNotesPanel}
                          className="px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[10.5px]"
                        >
                          Todas
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => props.onAddNoteToObject(obj.uid)}
                        className="px-2 py-0.5 rounded border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 text-[11px] font-medium flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Agregar nota</span>
                      </button>
                    </div>
                  </div>
                  {snapshot.notes.filter((n) => n.targetUid === obj.uid).length === 0 ? (
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 py-2">
                      Este objeto todavía no tiene notas vinculadas. Podés agregar una para dejar indicaciones o medidas.
                    </p>
                  ) : (
                    snapshot.notes
                      .filter((n) => n.targetUid === obj.uid)
                      .map((n) => {
                        const swatch =
                          STICKY_NOTE_COLORS.find((c) => c.id === n.color)?.swatch ??
                          'bg-amber-400';
                        return (
                          <div
                            key={n.id}
                            className="flex items-center gap-1.5 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/60"
                          >
                            <span className={`w-2 h-2 rounded-full shrink-0 ${swatch}`} />
                            <button
                              type="button"
                              onClick={() => props.onSelectNote(n.id)}
                              className="flex-1 min-w-0 text-left text-[11.5px] truncate hover:underline"
                            >
                              {n.text.trim() || 'Nota vacía (clic para editar)'}
                            </button>
                            <button
                              type="button"
                              onClick={() => props.onSetNoteMinimized(n.id, !n.minimized)}
                              title={
                                n.minimized
                                  ? 'Expandir nota en la escena 3D'
                                  : 'Minimizar y ocultar dentro del objeto'
                              }
                              className="p-0.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 shrink-0"
                            >
                              {n.minimized ? (
                                <Maximize2 className="w-3 h-3" />
                              ) : (
                                <Minimize2 className="w-3 h-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => props.onDeleteNote(n.id)}
                              title="Eliminar nota"
                              className="p-0.5 text-zinc-400 hover:text-red-500 shrink-0"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })
                  )}
                </div>
              )}

              {/* Pinned object quick actions */}
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <button
                  type="button"
                  onClick={props.onToggleLock}
                  className="w-full px-2.5 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium flex items-center justify-center gap-1.5"
                >
                  {obj.lk ? (
                    <Lock className="w-3.5 h-3.5 text-amber-500" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {obj.lk ? 'Candado puesto (quitar)' : 'Poner candado'}
                  </span>
                </button>

                <div className={`grid ${is2DMode ? 'grid-cols-2' : 'grid-cols-3'} gap-1`}>
                  <button
                    type="button"
                    onClick={props.onDuplicate}
                    className="px-2 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs flex items-center justify-center gap-1"
                    title="Duplicar"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copiar</span>
                  </button>
                  {!is2DMode && (
                    <button
                      type="button"
                      disabled={objBlocked}
                      onClick={props.onPlaceOnFloor}
                      className="px-2 py-1.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs flex items-center justify-center gap-1 disabled:opacity-40"
                      title="Apoyar en piso (z=0)"
                    >
                      <ArrowDownToLine className="w-3 h-3" />
                      <span>Piso</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={objBlocked}
                    onClick={props.onDelete}
                    className="px-2 py-1.5 rounded border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/60 text-red-600 dark:text-red-400 text-xs flex items-center justify-center gap-1 disabled:opacity-40"
                    title="Eliminar"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Borrar</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Camera Keyframes Presentation System */}
      {!props.rightNotesOpen && (
        <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
          {hasSelection ? (
            <button
              type="button"
              onClick={() => setKeyframesOpen((v) => !v)}
              className="w-full flex items-center justify-between gap-2 text-left py-0.5"
            >
              <span className="text-[12.5px] font-bold text-sky-700 dark:text-sky-400 flex items-center gap-1.5">
                <Video className="w-4 h-4 shrink-0" />
                <span>Keyframes de cámara</span>
                {keyframes.length > 0 && (
                  <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    ({keyframes.length})
                  </span>
                )}
              </span>
              {showKeyframesExpanded ? (
                <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
              )}
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-bold text-sky-700 dark:text-sky-400 flex items-center gap-1.5">
                <Video className="w-4 h-4 shrink-0" />
                <span>Keyframes de cámara</span>
              </h3>
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                {keyframes.length}/12
              </span>
            </div>
          )}
          {showKeyframesExpanded && keyframesContent}
        </div>
      )}
    </aside>
  );
};

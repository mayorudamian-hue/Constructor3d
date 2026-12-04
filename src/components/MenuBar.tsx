import type { User } from 'firebase/auth';
import {
  ArrowLeftRight,
  Box,
  BoxSelect,
  ChevronDown,
  Cloud,
  Columns2,
  DraftingCompass,
  FolderOpen,
  Keyboard,
  Magnet,
  Moon,
  MoveHorizontal,
  Redo2,
  Ruler,
  Save,
  StickyNote,
  Sun,
  Undo2,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import {
  PRIMITIVES_2D,
  PRIMITIVES_3D,
  SNAP_OPTIONS,
  SNAP_OPTIONS_2D,
} from '../constants/shapes';
import { formatComboDisplay } from '../constants/shortcuts';
import type {
  CameraMode,
  DefaultMeasureUnit,
  EngineSnapshot,
  MeasureUnit,
  ShapeType,
  ShortcutMap,
  ThemeMode,
  TransformGizmoMode,
  ViewPreset,
} from '../types/scene';
import {
  MAX_SUN_AZIMUTH_DEG,
  MAX_SUN_ELEVATION_DEG,
  MIN_SUN_AZIMUTH_DEG,
  MIN_SUN_ELEVATION_DEG,
} from '../utils/solarMath';

type MenuKey =
  | 'archivo'
  | 'edicion'
  | 'insertar'
  | 'vista'
  | 'herramientas'
  | 'configuracion'
  | 'nube';

interface MenuBarProps {
  snapshot: EngineSnapshot;
  theme: ThemeMode;
  shortcuts: ShortcutMap;
  panelsOpen: boolean;
  user: User | null;
  activeCloudSceneName: string | null;
  onNewScene: () => void;
  onOpenFilePicker: () => void;
  onOpenSaveModal: () => void;
  onExportPdf: () => void;
  onCapturePng: () => void;
  onOpenCloudModal: () => void;
  onQuickCloudSave: () => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onGroupSelected: () => void;
  onUngroup: () => void;
  onToggleLock: () => void;
  onPlaceOnFloor: () => void;
  onOpenShortcutsModal: () => void;
  onAddPrimitive: (t: ShapeType) => void;
  onStartSegmentMode: () => void;
  onConnectMarkedPuntos: () => void;
  onAutocomplete: () => void;
  onOpenObjImport: () => void;
  onViewPreset: (v: ViewPreset) => void;
  onCameraMode: (m: CameraMode) => void;
  onWalkHere: () => void;
  onToggleTheme: () => void;
  onTogglePanels: () => void;
  onToggleMeasure: () => void;
  onToggleMeasureParallel: () => void;
  onToggleMeasureCota: () => void;
  onToggleMeasureAngle: () => void;
  onChangeMeasureUnit: (unit: MeasureUnit) => void;
  onChangeDefaultMeasureUnit: (unit: DefaultMeasureUnit) => void;
  onChangeMarkerScale2D: (scale: number) => void;
  onCancelMeasurePoint: () => void;
  onClearMeasures: () => void;
  onChangeSnap: (val: number) => void;
  onToggleVertexSnap: () => void;
  onSetTransformGizmoEnabled: (enabled: boolean) => void;
  onChangeTransformGizmoMode: (mode: TransformGizmoMode) => void;
  onSetAllCollisions: (col: boolean) => void;
  onChangeSunElevation: (deg: number, commit?: boolean) => void;
  onChangeSunAzimuth: (deg: number, commit?: boolean) => void;
  onSetShowSunGuide: (show: boolean) => void;
  onSetAllShadows: (enabled: boolean) => void;
  onSetAllSunRays: (enabled: boolean) => void;
  onToggleMarqueeMode: () => void;
  onToggleNoteMode: () => void;
  onToggleNotesVisible: () => void;
  rightNotesOpen: boolean;
  onOpenNotesPanel: () => void;
}

interface MenuItemProps {
  label: string;
  shortcut?: string;
  disabled?: boolean;
  checked?: boolean;
  danger?: boolean;
  onClick: () => void;
}

const MenuItem: React.FC<MenuItemProps> = ({
  label,
  shortcut,
  disabled,
  checked,
  danger,
  onClick,
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className={`w-full flex items-center justify-between gap-5 px-3 py-1.5 text-left text-[12.5px] rounded transition-colors ${
      disabled
        ? 'opacity-40 cursor-not-allowed text-zinc-500'
        : danger
        ? 'text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50'
        : 'text-zinc-800 dark:text-zinc-100 hover:bg-sky-50 dark:hover:bg-zinc-800'
    }`}
  >
    <span className="flex items-center gap-2 truncate">
      <span className="w-3 text-center text-sky-600 dark:text-sky-400 font-bold">
        {checked ? '✓' : ''}
      </span>
      <span className="truncate">{label}</span>
    </span>
    {shortcut && (
      <span className="text-[11px] font-mono-num text-zinc-400 dark:text-zinc-500 shrink-0">
        {shortcut}
      </span>
    )}
  </button>
);

const MenuDivider = () => (
  <div className="my-1 border-t border-zinc-200 dark:border-zinc-700/80" />
);

export const MenuBar: React.FC<MenuBarProps> = (props) => {
  const {
    snapshot,
    theme,
    shortcuts,
    panelsOpen,
    user,
    activeCloudSceneName,
  } = props;
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('mousedown', handleDown);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const act = (fn: () => void) => {
    setOpenMenu(null);
    fn();
  };

  const is2D = snapshot.workspaceMode === '2d';
  const snapList = is2D ? SNAP_OPTIONS_2D : SNAP_OPTIONS;

  const hasSelection =
    !!snapshot.selectedObject ||
    !!snapshot.selectedGroup ||
    snapshot.markedUids.length > 0;
  const shadowEligibleCount = snapshot.objects.filter(
    (o) => o.tipo !== 'Punto'
  ).length;

  const menus: { key: MenuKey; label: string }[] = [
    { key: 'archivo', label: 'Archivo' },
    { key: 'edicion', label: 'Edición' },
    { key: 'insertar', label: 'Insertar' },
    { key: 'vista', label: 'Vista' },
    { key: 'herramientas', label: 'Herramientas' },
    { key: 'configuracion', label: 'Configuración' },
    { key: 'nube', label: 'Nube' },
  ];

  return (
    <header
      ref={barRef}
      className="h-10 shrink-0 z-30 flex items-center justify-between px-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 text-zinc-900 dark:text-zinc-100 select-none"
    >
      {/* Left: Brand + Desktop Menu Items */}
      <div className="flex items-center gap-1 min-w-0">
        <div className="flex items-center gap-2 pr-2.5 mr-1 border-r border-zinc-200 dark:border-zinc-800">
          <div className="w-6 h-6 rounded bg-sky-600 dark:bg-sky-500 text-white flex items-center justify-center shrink-0">
            <Box className="w-3.5 h-3.5" />
          </div>
          <span className="font-semibold text-[13px] tracking-tight hidden sm:inline truncate">
            Constructor 3D
          </span>
        </div>

        <nav className="flex items-center gap-0.5 relative" aria-label="Menú principal">
          {menus.map((m) => {
            const active = openMenu === m.key;
            return (
              <div key={m.key} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(active ? null : m.key)}
                  onMouseEnter={() => {
                    if (openMenu) setOpenMenu(m.key);
                  }}
                  className={`px-2.5 py-1 rounded text-[12.5px] font-medium transition-colors flex items-center gap-1 ${
                    active
                      ? 'bg-sky-100 text-sky-900 dark:bg-zinc-800 dark:text-sky-300'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  {m.label}
                </button>

                {active && (
                  <div className="absolute left-0 top-full mt-1 min-w-[260px] p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl z-50">
                    {m.key === 'archivo' && (
                      <>
                        <MenuItem
                          label="Nueva escena"
                          shortcut={formatComboDisplay(shortcuts.newScene)}
                          onClick={() => act(props.onNewScene)}
                        />
                        <MenuItem
                          label="Abrir escena (.json)…"
                          shortcut={formatComboDisplay(shortcuts.openScene)}
                          onClick={() => act(props.onOpenFilePicker)}
                        />
                        <MenuItem
                          label="Guardar / Exportar…"
                          shortcut={formatComboDisplay(shortcuts.saveScene)}
                          onClick={() => act(props.onOpenSaveModal)}
                        />
                        <MenuItem
                          label={
                            is2D
                              ? `Exportar hojas a PDF (${snapshot.sheets.length})…`
                              : 'Exportar plano a PDF…'
                          }
                          onClick={() => act(props.onExportPdf)}
                        />
                        <MenuDivider />
                        <MenuItem
                          label="Guardar captura (PNG)"
                          shortcut={formatComboDisplay(shortcuts.capturePng)}
                          onClick={() => act(props.onCapturePng)}
                        />
                        <MenuDivider />
                        <MenuItem
                          label={
                            activeCloudSceneName
                              ? `Actualizar «${activeCloudSceneName}» en la nube`
                              : 'Guardar en la nube'
                          }
                          onClick={() => act(props.onQuickCloudSave)}
                        />
                        <MenuItem
                          label="Gestor de escenas en la nube…"
                          shortcut={formatComboDisplay(shortcuts.cloudSync)}
                          onClick={() => act(props.onOpenCloudModal)}
                        />
                      </>
                    )}

                    {m.key === 'edicion' && (
                      <>
                        <MenuItem
                          label={`Deshacer${snapshot.historyCount ? ` (${snapshot.historyCount})` : ''}`}
                          shortcut={formatComboDisplay(shortcuts.undo)}
                          disabled={!snapshot.historyCount}
                          onClick={() => act(props.onUndo)}
                        />
                        <MenuItem
                          label={`Rehacer${snapshot.redoCount ? ` (${snapshot.redoCount})` : ''}`}
                          shortcut={formatComboDisplay(shortcuts.redo)}
                          disabled={!snapshot.redoCount}
                          onClick={() => act(props.onRedo)}
                        />
                        <MenuDivider />
                        <MenuItem
                          label="Selección por recuadro"
                          checked={snapshot.marqueeMode}
                          onClick={() => act(props.onToggleMarqueeMode)}
                        />
                        <MenuDivider />
                        <MenuItem
                          label="Duplicar selección"
                          shortcut={formatComboDisplay(shortcuts.duplicate)}
                          disabled={!hasSelection}
                          onClick={() => act(props.onDuplicate)}
                        />
                        <MenuItem
                          label="Apoyar en el piso (z = 0)"
                          shortcut={formatComboDisplay(shortcuts.placeOnFloor)}
                          disabled={
                            !snapshot.selectedObject &&
                            !snapshot.selectedGroup &&
                            !snapshot.multiSelection
                          }
                          onClick={() => act(props.onPlaceOnFloor)}
                        />
                        <MenuItem
                          label={
                            snapshot.selectedObject?.lk ||
                            snapshot.selectedGroup?.lk ||
                            snapshot.multiSelection?.lockState === 'all'
                              ? 'Quitar candado'
                              : 'Poner candado'
                          }
                          shortcut={formatComboDisplay(shortcuts.toggleLock)}
                          disabled={
                            !snapshot.selectedObject &&
                            !snapshot.selectedGroup &&
                            !snapshot.multiSelection
                          }
                          onClick={() => act(props.onToggleLock)}
                        />
                        <MenuDivider />
                        <MenuItem
                          label={`Agrupar marcados (${snapshot.markedUids.length})`}
                          shortcut={formatComboDisplay(shortcuts.groupSelected)}
                          disabled={snapshot.markedUids.length < 2}
                          onClick={() => act(props.onGroupSelected)}
                        />
                        <MenuItem
                          label="Desagrupar grupo elegido"
                          shortcut={formatComboDisplay(shortcuts.ungroupSelected)}
                          disabled={!snapshot.selectedGroup || snapshot.selectedGroup.lk}
                          onClick={() => act(props.onUngroup)}
                        />
                        <MenuDivider />
                        <MenuItem
                          label="Eliminar selección"
                          shortcut={formatComboDisplay(shortcuts.delete)}
                          disabled={!hasSelection && !snapshot.selectedMeasure && !snapshot.selectedNote}
                          danger
                          onClick={() => act(props.onDelete)}
                        />
                        <MenuDivider />
                        <MenuItem
                          label="Configurar atajos de teclado…"
                          shortcut={formatComboDisplay(shortcuts.openShortcuts)}
                          onClick={() => act(props.onOpenShortcutsModal)}
                        />
                      </>
                    )}

                    {m.key === 'insertar' && (
                      <>
                        {!is2D && (
                          <>
                            <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                              Cuerpos (3D)
                            </div>
                            {PRIMITIVES_3D.map((shape) => (
                              <MenuItem
                                key={shape}
                                label={shape}
                                onClick={() => act(() => props.onAddPrimitive(shape))}
                              />
                            ))}
                            <MenuDivider />
                          </>
                        )}
                        <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                          Figuras planas (2D)
                        </div>
                        {PRIMITIVES_2D.map((shape) => (
                          <MenuItem
                            key={shape}
                            label={shape}
                            onClick={() => act(() => props.onAddPrimitive(shape))}
                          />
                        ))}
                        <MenuDivider />
                        <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                          Puntos y segmentos
                        </div>
                        <MenuItem
                          label={is2D ? 'Punto (2D)' : 'Punto 3D'}
                          onClick={() => act(() => props.onAddPrimitive('Punto'))}
                        />
                        <MenuItem
                          label="Segmento (2 puntos)"
                          checked={snapshot.segmentMode}
                          onClick={() => act(props.onStartSegmentMode)}
                        />
                        <MenuItem
                          label="Unir puntos marcados"
                          onClick={() => act(props.onConnectMarkedPuntos)}
                        />
                        <MenuItem
                          label={
                            is2D
                              ? 'Autocompletar figura plana'
                              : 'Autocompletar espacio (2D / 3D)'
                          }
                          onClick={() => act(props.onAutocomplete)}
                        />
                        <MenuDivider />
                        <MenuItem
                          label={
                            snapshot.noteMode
                              ? 'Cancelar colocación de nota'
                              : is2D
                              ? 'Nota adhesiva (vincular a figura)'
                              : 'Nota adhesiva 3D (vincular a objeto)'
                          }
                          checked={snapshot.noteMode}
                          onClick={() => act(props.onToggleNoteMode)}
                        />
                        {!is2D && (
                          <>
                            <MenuDivider />
                            <MenuItem
                              label="Importar modelo 3D (.obj / .mtl)…"
                              onClick={() => act(props.onOpenObjImport)}
                            />
                          </>
                        )}
                      </>
                    )}

                    {m.key === 'vista' && (
                      <>
                        {is2D ? (
                          <MenuItem
                            label="Encuadrar hoja A4"
                            shortcut={formatComboDisplay(shortcuts.viewTop)}
                            onClick={() => act(() => props.onViewPreset('t'))}
                          />
                        ) : (
                          <>
                            <MenuItem
                              label="Perspectiva"
                              shortcut={formatComboDisplay(shortcuts.viewPerspective)}
                              onClick={() => act(() => props.onViewPreset('p'))}
                            />
                            <MenuItem
                              label="Planta (superior)"
                              shortcut={formatComboDisplay(shortcuts.viewTop)}
                              onClick={() => act(() => props.onViewPreset('t'))}
                            />
                            <MenuItem
                              label="Frente"
                              shortcut={formatComboDisplay(shortcuts.viewFront)}
                              onClick={() => act(() => props.onViewPreset('f'))}
                            />
                            <MenuItem
                              label="Lateral (rotar 4 lados)"
                              shortcut={formatComboDisplay(shortcuts.viewLeft)}
                              onClick={() => act(() => props.onViewPreset('l'))}
                            />
                            <MenuDivider />
                            <MenuItem
                              label="Modo Órbita"
                              shortcut={formatComboDisplay(shortcuts.modeOrbit)}
                              checked={snapshot.cameraMode === 'o'}
                              onClick={() => act(() => props.onCameraMode('o'))}
                            />
                            <MenuItem
                              label="Modo Caminar"
                              shortcut={formatComboDisplay(shortcuts.modeWalk)}
                              checked={snapshot.cameraMode === 'c'}
                              onClick={() => act(() => props.onCameraMode('c'))}
                            />
                            <MenuItem
                              label="Modo Vuelo"
                              shortcut={formatComboDisplay(shortcuts.modeFly)}
                              checked={snapshot.cameraMode === 'v'}
                              onClick={() => act(() => props.onCameraMode('v'))}
                            />
                            <MenuItem
                              label="Empezar a caminar aquí"
                              onClick={() => act(props.onWalkHere)}
                            />
                          </>
                        )}
                        <MenuDivider />
                        <MenuItem
                          label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
                          shortcut={formatComboDisplay(shortcuts.toggleTheme)}
                          onClick={() => act(props.onToggleTheme)}
                        />
                        <MenuItem
                          label={panelsOpen ? 'Ocultar paneles laterales' : 'Mostrar paneles laterales'}
                          shortcut={formatComboDisplay(shortcuts.togglePanels)}
                          checked={!panelsOpen}
                          onClick={() => act(props.onTogglePanels)}
                        />
                        <MenuItem
                          label={`Mostrar notas adhesivas (${snapshot.noteCount})`}
                          checked={snapshot.notesVisible}
                          onClick={() => act(props.onToggleNotesVisible)}
                        />
                        <MenuItem
                          label="Ver todas las notas en panel derecho"
                          checked={props.rightNotesOpen}
                          onClick={() => act(props.onOpenNotesPanel)}
                        />
                      </>
                    )}

                    {m.key === 'herramientas' && (
                      <>
                        <MenuItem
                          label={
                            snapshot.measureMode &&
                            snapshot.measureKind === 'dist' &&
                            !snapshot.measureParallel
                              ? 'Terminar medición'
                              : is2D
                              ? 'Medir distancia (2D)'
                              : 'Medir distancia (3D)'
                          }
                          shortcut={formatComboDisplay(shortcuts.toggleMeasure)}
                          checked={
                            snapshot.measureMode &&
                            snapshot.measureKind === 'dist' &&
                            !snapshot.measureParallel
                          }
                          onClick={() => act(props.onToggleMeasure)}
                        />
                        {!is2D && (
                          <MenuItem
                            label={
                              snapshot.measureMode &&
                              snapshot.measureKind === 'dist' &&
                              snapshot.measureParallel
                                ? 'Terminar medición paralela al piso'
                                : 'Medir distancia paralela al piso'
                            }
                            shortcut={formatComboDisplay(shortcuts.toggleMeasureFlat)}
                            checked={
                              snapshot.measureMode &&
                              snapshot.measureKind === 'dist' &&
                              snapshot.measureParallel
                            }
                            onClick={() => act(props.onToggleMeasureParallel)}
                          />
                        )}
                        <MenuItem
                          label={
                            snapshot.measureMode && snapshot.measureKind === 'cota'
                              ? 'Terminar cota de plano'
                              : 'Cota de plano (arquitectura)'
                          }
                          shortcut={formatComboDisplay(shortcuts.toggleMeasureCota)}
                          checked={snapshot.measureMode && snapshot.measureKind === 'cota'}
                          onClick={() => act(props.onToggleMeasureCota)}
                        />
                        <MenuItem
                          label={
                            snapshot.measureMode && snapshot.measureKind === 'ang'
                              ? 'Terminar medición de ángulo'
                              : 'Medir ángulo (3 puntos)'
                          }
                          shortcut={formatComboDisplay(shortcuts.toggleMeasureAngle)}
                          checked={snapshot.measureMode && snapshot.measureKind === 'ang'}
                          onClick={() => act(props.onToggleMeasureAngle)}
                        />
                        {snapshot.measureHasStart && (
                          <MenuItem
                            label="Cancelar punto actual"
                            onClick={() => act(props.onCancelMeasurePoint)}
                          />
                        )}
                        <MenuItem
                          label={`Borrar medidas (${snapshot.measureCount})`}
                          disabled={!snapshot.measureCount && !snapshot.measureHasStart}
                          onClick={() => act(props.onClearMeasures)}
                        />
                        <MenuDivider />
                        <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                          Unidad de medida
                        </div>
                        {(
                          [
                            ['mm', 'Milímetros (mm)'],
                            ['cm', 'Centímetros (cm)'],
                            ['m', 'Metros (m)'],
                            ['ambos', 'Ambos (cm · m)'],
                          ] as const
                        ).map(([unit, label]) => (
                          <MenuItem
                            key={unit}
                            label={label}
                            checked={snapshot.measureUnit === unit}
                            onClick={() => act(() => props.onChangeMeasureUnit(unit))}
                          />
                        ))}
                        <MenuDivider />
                        <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                          Salto de cuadrícula
                        </div>
                        {snapList.map((opt) => (
                          <MenuItem
                            key={opt.value}
                            label={opt.label}
                            checked={snapshot.paso === opt.value}
                            onClick={() => act(() => props.onChangeSnap(opt.value))}
                          />
                        ))}
                        <MenuItem
                          label="Imán a vértices y aristas"
                          shortcut={formatComboDisplay(shortcuts.toggleVertexSnap)}
                          checked={snapshot.vertexSnap}
                          onClick={() => act(props.onToggleVertexSnap)}
                        />
                        {!is2D && (
                          <>
                            <MenuDivider />
                            <MenuItem
                              label="Activar colisión en todos los objetos"
                              onClick={() => act(() => props.onSetAllCollisions(true))}
                            />
                            <MenuItem
                              label="Desactivar colisión en todos"
                              onClick={() => act(() => props.onSetAllCollisions(false))}
                            />
                          </>
                        )}
                      </>
                    )}

                    {m.key === 'configuracion' && (
                      <>
                        <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                          Unidad por defecto (nuevos proyectos)
                        </div>
                        {(
                          [
                            ['mm', 'Milímetros (mm)'],
                            ['cm', 'Centímetros (cm)'],
                            ['m', 'Metros (m)'],
                          ] as const
                        ).map(([unit, label]) => (
                          <MenuItem
                            key={unit}
                            label={label}
                            checked={snapshot.defaultMeasureUnit === unit}
                            onClick={() => act(() => props.onChangeDefaultMeasureUnit(unit))}
                          />
                        ))}
                        {is2D && (
                          <>
                            <MenuDivider />
                            <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                              Escala visual de puntos (2D)
                            </div>
                            {[0.5, 0.75, 1, 1.5, 2].map((sc) => (
                              <MenuItem
                                key={sc}
                                label={`${String(sc).replace('.', ',')}×${sc === 1 ? ' (Normal)' : ''}`}
                                checked={Math.abs(snapshot.markerScale2D - sc) < 0.03}
                                onClick={() => act(() => props.onChangeMarkerScale2D(sc))}
                              />
                            ))}
                          </>
                        )}
                        {!is2D && (
                          <>
                            <MenuDivider />
                            <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                              Iluminación y sol (3D)
                            </div>
                            <div
                              className="px-3 py-1.5 space-y-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-center justify-between gap-2 text-[12px]">
                                <span className="text-zinc-700 dark:text-zinc-300">
                                  Elevación (°)
                                </span>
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
                                  className="w-16 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-right text-xs"
                                />
                              </div>
                              <div className="flex items-center justify-between gap-2 text-[12px]">
                                <span className="text-zinc-700 dark:text-zinc-300">
                                  Azimut (°)
                                </span>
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
                                  className="w-16 font-mono-num px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-right text-xs"
                                />
                              </div>
                              <label className="flex items-center gap-2 pt-0.5 text-[12px] cursor-pointer text-zinc-800 dark:text-zinc-100">
                                <input
                                  type="checkbox"
                                  checked={snapshot.showSunGuide}
                                  onChange={(e) =>
                                    props.onSetShowSunGuide(e.target.checked)
                                  }
                                  className="accent-amber-500 cursor-pointer"
                                />
                                <span>Vector guía de sombra</span>
                              </label>
                            </div>
                            <MenuItem
                              label="Activar sombra en todos los objetos"
                              checked={
                                shadowEligibleCount > 0 &&
                                snapshot.shadowCount === shadowEligibleCount
                              }
                              onClick={() => act(() => props.onSetAllShadows(true))}
                            />
                            <MenuItem
                              label="Quitar sombra a todos (optimizar GPU)"
                              checked={snapshot.shadowCount === 0 && !snapshot.shadowDef}
                              onClick={() => act(() => props.onSetAllShadows(false))}
                            />
                            <MenuItem
                              label="Línea desde punto más alto (todos)"
                              disabled={shadowEligibleCount === 0}
                              checked={
                                shadowEligibleCount > 0 &&
                                snapshot.sunRayCount === shadowEligibleCount
                              }
                              onClick={() =>
                                act(() =>
                                  props.onSetAllSunRays(
                                    !(
                                      shadowEligibleCount > 0 &&
                                      snapshot.sunRayCount === shadowEligibleCount
                                    )
                                  )
                                )
                              }
                            />
                          </>
                        )}
                        <MenuDivider />
                        <MenuItem
                          label="Imán a vértices y aristas"
                          shortcut={formatComboDisplay(shortcuts.toggleVertexSnap)}
                          checked={snapshot.vertexSnap}
                          onClick={() => act(props.onToggleVertexSnap)}
                        />
                        <MenuDivider />
                        <MenuItem
                          label="Ejes de transformación (X rojo · Y verde · Z azul)"
                          checked={snapshot.transformGizmoEnabled}
                          onClick={() =>
                            act(() =>
                              props.onSetTransformGizmoEnabled(
                                !snapshot.transformGizmoEnabled
                              )
                            )
                          }
                        />
                        {snapshot.transformGizmoEnabled && (
                          <>
                            <MenuItem
                              label="Modo ejes: Todo (Mover + Rotar + Escalar)"
                              checked={snapshot.transformGizmoMode === 'all'}
                              onClick={() =>
                                act(() => props.onChangeTransformGizmoMode('all'))
                              }
                            />
                            <MenuItem
                              label="Modo ejes: Solo Mover"
                              checked={snapshot.transformGizmoMode === 'translate'}
                              onClick={() =>
                                act(() => props.onChangeTransformGizmoMode('translate'))
                              }
                            />
                            <MenuItem
                              label="Modo ejes: Solo Rotar"
                              checked={snapshot.transformGizmoMode === 'rotate'}
                              onClick={() =>
                                act(() => props.onChangeTransformGizmoMode('rotate'))
                              }
                            />
                            <MenuItem
                              label="Modo ejes: Solo Escalar"
                              checked={snapshot.transformGizmoMode === 'scale'}
                              onClick={() =>
                                act(() => props.onChangeTransformGizmoMode('scale'))
                              }
                            />
                          </>
                        )}
                        <MenuDivider />
                        <MenuItem
                          label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
                          shortcut={formatComboDisplay(shortcuts.toggleTheme)}
                          onClick={() => act(props.onToggleTheme)}
                        />
                        <MenuDivider />
                        <MenuItem
                          label="Configurar atajos de teclado…"
                          shortcut={formatComboDisplay(shortcuts.openShortcuts)}
                          onClick={() => act(props.onOpenShortcutsModal)}
                        />
                      </>
                    )}

                    {m.key === 'nube' && (
                      <>
                        {user ? (
                          <>
                            <div className="px-3 py-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                              Conectado como <b className="text-zinc-900 dark:text-zinc-100">{user.displayName || user.email}</b>
                            </div>
                            <MenuDivider />
                            <MenuItem
                              label="Guardar escena actual en la nube"
                              onClick={() => act(props.onQuickCloudSave)}
                            />
                            <MenuItem
                              label="Explorar escenas en la nube…"
                              shortcut={formatComboDisplay(shortcuts.cloudSync)}
                              onClick={() => act(props.onOpenCloudModal)}
                            />
                            <MenuDivider />
                            <MenuItem
                              label="Cerrar sesión de Google"
                              danger
                              onClick={() => act(props.onSignOutGoogle)}
                            />
                          </>
                        ) : (
                          <>
                            <MenuItem
                              label="Iniciar sesión con Google"
                              onClick={() => act(props.onSignInGoogle)}
                            />
                            <MenuItem
                              label="Abrir gestor de nube…"
                              shortcut={formatComboDisplay(shortcuts.cloudSync)}
                              onClick={() => act(props.onOpenCloudModal)}
                            />
                          </>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Right: High-Frequency Quick Toolbar */}
      <div className="flex items-center gap-1.5">
        {snapshot.cameraMode === 'o' && (
          <div className="hidden md:flex items-center gap-1 pr-1.5 border-r border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              disabled={!snapshot.historyCount}
              onClick={props.onUndo}
              title={`Deshacer (${formatComboDisplay(shortcuts.undo)})`}
              className="p-1.5 rounded text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-35 transition-colors flex items-center gap-1 text-xs"
            >
              <Undo2 className="w-3.5 h-3.5" />
              {snapshot.historyCount > 0 && (
                <span className="font-mono-num text-[11px]">{snapshot.historyCount}</span>
              )}
            </button>
            <button
              type="button"
              disabled={!snapshot.redoCount}
              onClick={props.onRedo}
              title={`Rehacer (${formatComboDisplay(shortcuts.redo)})`}
              className="p-1.5 rounded text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-35 transition-colors flex items-center gap-1 text-xs"
            >
              <Redo2 className="w-3.5 h-3.5" />
              {snapshot.redoCount > 0 && (
                <span className="font-mono-num text-[11px]">{snapshot.redoCount}</span>
              )}
            </button>
          </div>
        )}

        <div className="hidden lg:flex items-center gap-1 pr-1.5 border-r border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={props.onOpenFilePicker}
            title={`Abrir (.json) — ${formatComboDisplay(shortcuts.openScene)}`}
            className="p-1.5 rounded text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <FolderOpen className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={props.onOpenSaveModal}
            title={`Guardar / Exportar — ${formatComboDisplay(shortcuts.saveScene)}`}
            className="p-1.5 rounded text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors relative"
          >
            <Save className="w-3.5 h-3.5" />
            {snapshot.dirty && (
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-500" />
            )}
          </button>
          <button
            type="button"
            onClick={props.onToggleMarqueeMode}
            title="Selección por recuadro (también podés mantener Mayús y arrastrar en un espacio vacío)"
            className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors ${
              snapshot.marqueeMode
                ? 'bg-sky-400/20 text-sky-700 dark:text-sky-300 border border-sky-400/60'
                : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <BoxSelect className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Recuadro</span>
          </button>
          <button
            type="button"
            onClick={props.onToggleMeasure}
            title={`Medir distancia 3D (${formatComboDisplay(shortcuts.toggleMeasure)})`}
            className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors ${
              snapshot.measureMode &&
              snapshot.measureKind === 'dist' &&
              !snapshot.measureParallel
                ? 'bg-amber-400/20 text-amber-700 dark:text-amber-300 border border-amber-400/60'
                : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Medir</span>
          </button>
          {!is2D && (
            <button
              type="button"
              onClick={props.onToggleMeasureParallel}
              title={`Medir paralelo al piso (${formatComboDisplay(shortcuts.toggleMeasureFlat)})`}
              className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors ${
                snapshot.measureMode &&
                snapshot.measureKind === 'dist' &&
                snapshot.measureParallel
                  ? 'bg-amber-400/20 text-amber-700 dark:text-amber-300 border border-amber-400/60'
                  : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <MoveHorizontal className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Paralela piso</span>
            </button>
          )}
          <button
            type="button"
            onClick={props.onToggleMeasureCota}
            title={`Cota de plano (${formatComboDisplay(shortcuts.toggleMeasureCota)})`}
            className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors ${
              snapshot.measureMode && snapshot.measureKind === 'cota'
                ? 'bg-sky-400/20 text-sky-700 dark:text-sky-300 border border-sky-400/60'
                : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Cota</span>
          </button>
          <button
            type="button"
            onClick={props.onToggleMeasureAngle}
            title={`Medir ángulo 3 puntos (${formatComboDisplay(shortcuts.toggleMeasureAngle)})`}
            className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors ${
              snapshot.measureMode && snapshot.measureKind === 'ang'
                ? 'bg-emerald-400/20 text-emerald-700 dark:text-emerald-300 border border-emerald-400/60'
                : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <DraftingCompass className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Ángulo</span>
          </button>
          <button
            type="button"
            onClick={props.onToggleVertexSnap}
            title={`Imán a vértices y aristas (${formatComboDisplay(shortcuts.toggleVertexSnap)} — mantené Alt para desactivar temporalmente)`}
            className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors ${
              snapshot.vertexSnap
                ? 'bg-sky-400/20 text-sky-700 dark:text-sky-300 border border-sky-400/60'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Imán</span>
          </button>
          <button
            type="button"
            onClick={props.onToggleNoteMode}
            title="Colocar nota adhesiva vinculada a una figura"
            className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors ${
              snapshot.noteMode
                ? 'bg-amber-400/20 text-amber-700 dark:text-amber-300 border border-amber-400/60'
                : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">{is2D ? 'Nota' : 'Nota 3D'}</span>
          </button>
          <button
            type="button"
            onClick={props.onOpenNotesPanel}
            title="Ver todas las notas de los objetos en el panel derecho"
            className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors ${
              props.rightNotesOpen
                ? 'bg-amber-400/20 text-amber-700 dark:text-amber-300 border border-amber-400/60'
                : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            <span className="whitespace-nowrap">Notas ({snapshot.noteCount})</span>
          </button>
          <div className="flex items-center gap-1 pl-1">
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Salto:</span>
            <div className="relative">
              <select
                value={snapshot.paso}
                onChange={(e) => props.onChangeSnap(Number(e.target.value))}
                className="appearance-none bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded pl-2 pr-5 py-0.5 text-[11.5px] font-mono-num text-zinc-800 dark:text-zinc-200 cursor-pointer"
                title={`Salto de cuadrícula (${formatComboDisplay(shortcuts.toggleSnap)})`}
              >
                {snapList.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-zinc-500" />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={props.onOpenCloudModal}
          title={`Sincronización en la nube (${formatComboDisplay(shortcuts.cloudSync)})`}
          className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1.5 transition-colors border ${
            user
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
              : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
          }`}
        >
          <Cloud className="w-3.5 h-3.5" />
          <span className="hidden sm:inline max-w-[120px] truncate">
            {activeCloudSceneName || (user ? 'Nube conectada' : 'Nube')}
          </span>
        </button>

        <button
          type="button"
          onClick={props.onOpenShortcutsModal}
          title={`Atajos de teclado (${formatComboDisplay(shortcuts.openShortcuts)})`}
          className="p-1.5 rounded text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <Keyboard className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={props.onToggleTheme}
          title={`Tema ${theme === 'dark' ? 'claro' : 'oscuro'} (${formatComboDisplay(shortcuts.toggleTheme)})`}
          className="p-1.5 rounded text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-sky-700" />
          )}
        </button>

        <button
          type="button"
          onClick={props.onTogglePanels}
          title={`${panelsOpen ? 'Ocultar' : 'Mostrar'} paneles (${formatComboDisplay(shortcuts.togglePanels)})`}
          className={`p-1.5 rounded transition-colors ${
            !panelsOpen
              ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
              : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
          }`}
        >
          <Columns2 className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};

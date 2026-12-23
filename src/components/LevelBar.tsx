import React, { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crosshair,
  Layers,
  MapPin,
  Pencil,
  Play,
  Plus,
  ScrollText,
  Target,
  Trash2,
  Workflow,
} from 'lucide-react';
import type { LevelSummaryView } from '../types/scene';

interface LevelBarProps {
  levels: LevelSummaryView[];
  activeLevelIndex: number;
  onSelectLevel: (index: number) => void;
  onAddLevel: () => void;
  onDuplicateLevel: (index: number) => void;
  onRenameLevel: (index: number, name: string) => void;
  onDeleteLevel: (index: number) => void;
  onMoveLevel: (index: number, dir: -1 | 1) => void;
  onPlayFromStart: () => void;
  onPlayFromLevel: (index: number) => void;
  onPlayFromCamera: () => void;
  rulesCount?: number;
  onOpenRules?: () => void;
  logicCount?: number;
  onOpenLogic?: () => void;
}

export const LevelBar: React.FC<LevelBarProps> = ({
  levels,
  activeLevelIndex,
  onSelectLevel,
  onAddLevel,
  onDuplicateLevel,
  onRenameLevel,
  onDeleteLevel,
  onMoveLevel,
  onPlayFromStart,
  onPlayFromLevel,
  onPlayFromCamera,
  rulesCount = 0,
  onOpenRules,
  logicCount = 0,
  onOpenLogic,
}) => {
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [draftName, setDraftName] = useState('');

  const beginEdit = (idx: number, currentName: string) => {
    setEditingIdx(idx);
    setDraftName(currentName);
  };

  const commitEdit = () => {
    if (editingIdx === null) return;
    const trimmed = draftName.trim();
    if (trimmed) {
      onRenameLevel(editingIdx, trimmed);
    }
    setEditingIdx(null);
  };

  const showTestCurrent = levels.length > 1 && activeLevelIndex > 0;

  return (
    <div
      data-testid="level-bar"
      className="h-10 shrink-0 bg-slate-100 dark:bg-[#191b22] border-t border-slate-200 dark:border-white/10 px-2.5 flex items-center justify-between gap-2 select-none"
    >
      {/* Left: Level Tabs + Add */}
      <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto py-1">
        <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 pr-1.5 shrink-0">
          <Layers className="w-3.5 h-3.5 text-amber-500" />
          <span className="hidden sm:inline whitespace-nowrap">Niveles</span>
        </div>

        {levels.map((level, idx) => {
          const isActive = idx === activeLevelIndex;
          const isEditing = editingIdx === idx;
          return (
            <div
              key={level.id}
              data-testid={`level-tab-${idx}`}
              className={`group flex items-center gap-1 h-7 rounded-lg border px-2 text-xs shrink-0 transition-colors ${
                isActive
                  ? 'bg-white dark:bg-[#2a2e38] border-amber-500 text-slate-900 dark:text-slate-100 font-semibold shadow-xs'
                  : 'bg-slate-50 dark:bg-[#22252d] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-[#262a34]'
              }`}
            >
              {isEditing ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={draftName}
                    autoFocus
                    onChange={(e) => setDraftName(e.target.value)}
                    onBlur={commitEdit}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitEdit();
                      if (e.key === 'Escape') setEditingIdx(null);
                    }}
                    className="w-24 h-5 px-1 text-xs rounded border border-amber-500 bg-white dark:bg-[#191b22] text-slate-900 dark:text-slate-100 outline-none"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      commitEdit();
                    }}
                    className="text-emerald-500 hover:text-emerald-400"
                    title="Confirmar nombre"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onSelectLevel(idx)}
                    onDoubleClick={() => beginEdit(idx, level.name)}
                    className="flex items-center gap-1.5 text-left truncate max-w-[155px]"
                    title={`${level.name} · ${level.objectCount} objeto${
                      level.objectCount === 1 ? '' : 's'
                    }${level.hasSpawn ? ' · Inicio' : ''}${
                      level.hasGoal ? ' · Meta' : ''
                    } — Doble clic para renombrar`}
                  >
                    <span className="font-mono-num text-[10.5px] opacity-60 tabular-nums">
                      {idx + 1}.
                    </span>
                    <span className="truncate">{level.name}</span>
                    {level.hasSpawn && (
                      <MapPin
                        className="w-3 h-3 text-emerald-500 shrink-0"
                        aria-label="Tiene inicio"
                      />
                    )}
                    {level.hasGoal && (
                      <Target
                        className="w-3 h-3 text-amber-500 shrink-0"
                        aria-label="Tiene meta"
                      />
                    )}
                  </button>

                  {isActive && (
                    <div className="flex items-center gap-0.5 pl-1 border-l border-slate-200 dark:border-white/10 ml-0.5">
                      {levels.length > 1 && (
                        <>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onMoveLevel(idx, -1)}
                            className="p-0.5 rounded text-slate-400 hover:text-amber-500 disabled:opacity-30 disabled:pointer-events-none"
                            title="Mover nivel antes"
                          >
                            <ChevronLeft className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === levels.length - 1}
                            onClick={() => onMoveLevel(idx, 1)}
                            className="p-0.5 rounded text-slate-400 hover:text-amber-500 disabled:opacity-30 disabled:pointer-events-none"
                            title="Mover nivel después"
                          >
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => beginEdit(idx, level.name)}
                        className="p-0.5 rounded text-slate-400 hover:text-amber-500"
                        title="Renombrar nivel"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateLevel(idx)}
                        className="p-0.5 rounded text-slate-400 hover:text-amber-500"
                        title="Duplicar nivel"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      {levels.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteLevel(idx)}
                          className="p-0.5 rounded text-slate-400 hover:text-rose-500"
                          title="Eliminar nivel"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}

        <button
          type="button"
          data-testid="add-level-btn"
          onClick={onAddLevel}
          className="h-7 px-2 rounded-lg border border-dashed border-slate-300 dark:border-white/20 hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1 shrink-0 transition-colors whitespace-nowrap"
          title="Agregar un nuevo nivel o pantalla 3D"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Nuevo nivel</span>
        </button>
      </div>

      {/* Right: Quick Play Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {showTestCurrent && (
          <button
            type="button"
            data-testid="play-current-level-btn"
            onClick={() => onPlayFromLevel(activeLevelIndex)}
            className="h-7 px-2.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#22252d] hover:bg-slate-50 dark:hover:bg-[#2a2e38] text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap"
            title="Probar directamente este nivel en Modo Jugar"
          >
            <Play className="w-3 h-3 text-emerald-500 fill-current" />
            <span className="hidden md:inline">Probar este nivel</span>
            <span className="md:hidden">Probar</span>
          </button>
        )}
        {onOpenRules && (
          <button
            type="button"
            data-testid="open-global-rules-btn"
            onClick={onOpenRules}
            className="h-7 px-2.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#22252d] hover:border-sky-400 hover:bg-sky-500/10 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap"
            title="Resumen global para ver y editar todas las reglas juntas"
          >
            <ScrollText className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            <span className="hidden md:inline">Reglas</span>
            {rulesCount > 0 && (
              <span className="text-[10px] font-mono-num px-1 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300">
                {rulesCount}
              </span>
            )}
          </button>
        )}
        {onOpenLogic && (
          <button
            type="button"
            data-testid="open-logic-editor-btn"
            onClick={onOpenLogic}
            className="h-7 px-2.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#22252d] hover:border-violet-400 hover:bg-violet-500/10 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap"
            title="Editor visual de lógica para conectar bloques sin programar"
          >
            <Workflow className="w-3.5 h-3.5 text-violet-500 shrink-0" />
            <span className="hidden md:inline">Lógica</span>
            {logicCount > 0 && (
              <span className="text-[10px] font-mono-num px-1 rounded bg-violet-500/15 text-violet-700 dark:text-violet-300">
                {logicCount}
              </span>
            )}
          </button>
        )}
        <button
          type="button"
          data-testid="play-from-camera-btn"
          onClick={onPlayFromCamera}
          className="h-7 px-2.5 rounded-lg border border-sky-400/60 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap"
          title="Probar en Modo Jugar empezando desde donde estás mirando ahora"
        >
          <Crosshair className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden md:inline">Jugar aquí</span>
        </button>
        <button
          type="button"
          data-testid="play-from-start-btn"
          onClick={onPlayFromStart}
          className="h-7 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap"
          title={
            levels.length > 1
              ? `Jugar en secuencia desde el Nivel 1 (${levels.length} niveles)`
              : 'Probar la escena en Modo Jugar'
          }
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>
            {levels.length > 1
              ? `Jugar desde Nivel 1 (${levels.length})`
              : 'Jugar'}
          </span>
        </button>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  Check,
  Copy,
  FileDown,
  FileText,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type { SheetOrientation, SheetSummaryView } from '../types/scene';

interface SheetBarProps {
  sheets: SheetSummaryView[];
  activeSheetIndex: number;
  orientation: SheetOrientation;
  onSelectSheet: (index: number) => void;
  onAddSheet: () => void;
  onDuplicateSheet: (index: number) => void;
  onRenameSheet: (index: number, name: string) => void;
  onDeleteSheet: (index: number) => void;
  onChangeOrientation: (orientation: SheetOrientation) => void;
  onExportPdf: () => void;
}

export const SheetBar: React.FC<SheetBarProps> = ({
  sheets,
  activeSheetIndex,
  orientation,
  onSelectSheet,
  onAddSheet,
  onDuplicateSheet,
  onRenameSheet,
  onDeleteSheet,
  onChangeOrientation,
  onExportPdf,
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
      onRenameSheet(editingIdx, trimmed);
    }
    setEditingIdx(null);
  };

  return (
    <div className="h-10 shrink-0 bg-slate-100 dark:bg-[#191b22] border-t border-slate-200 dark:border-white/10 px-2.5 flex items-center justify-between gap-2 select-none">
      {/* Left: Sheet Tabs + Add */}
      <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto py-1">
        <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 pr-1.5 shrink-0">
          <FileText className="w-3.5 h-3.5 text-sky-500" />
          <span className="hidden sm:inline">Hojas A4</span>
        </div>

        {sheets.map((sheet, idx) => {
          const isActive = idx === activeSheetIndex;
          const isEditing = editingIdx === idx;
          return (
            <div
              key={sheet.id}
              className={`group flex items-center gap-1 h-7 rounded-lg border px-2 text-xs shrink-0 transition-colors ${
                isActive
                  ? 'bg-white dark:bg-[#2a2e38] border-sky-500 text-slate-900 dark:text-slate-100 font-semibold shadow-xs'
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
                    className="w-24 h-5 px-1 text-xs rounded border border-sky-500 bg-white dark:bg-[#191b22] text-slate-900 dark:text-slate-100 outline-none"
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
                    onClick={() => onSelectSheet(idx)}
                    onDoubleClick={() => beginEdit(idx, sheet.name)}
                    className="flex items-center gap-1.5 text-left truncate max-w-[130px]"
                    title={`${sheet.name} (${sheet.orientation === 'landscape' ? 'Horizontal' : 'Vertical'}) — Doble clic para renombrar`}
                  >
                    <span className="truncate">{sheet.name}</span>
                    <span className="text-[10px] opacity-60 font-normal">
                      {sheet.orientation === 'landscape' ? 'H' : 'V'}
                    </span>
                  </button>

                  {isActive && (
                    <div className="flex items-center gap-0.5 pl-0.5 border-l border-slate-200 dark:border-white/10 ml-0.5">
                      <button
                        type="button"
                        onClick={() => beginEdit(idx, sheet.name)}
                        className="p-0.5 rounded text-slate-400 hover:text-sky-500"
                        title="Renombrar hoja"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateSheet(idx)}
                        className="p-0.5 rounded text-slate-400 hover:text-sky-500"
                        title="Duplicar hoja"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      {sheets.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteSheet(idx)}
                          className="p-0.5 rounded text-slate-400 hover:text-rose-500"
                          title="Eliminar hoja"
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
          onClick={onAddSheet}
          className="h-7 px-2 rounded-lg border border-dashed border-slate-300 dark:border-white/20 hover:border-sky-500 hover:text-sky-600 dark:hover:text-sky-400 text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1 shrink-0 transition-colors"
          title="Agregar nueva hoja A4"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Nueva hoja</span>
        </button>
      </div>

      {/* Right: Sheet orientation + Export PDF */}
      <div className="flex items-center gap-2 shrink-0">
        <div
          className="hidden md:flex items-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#22252d] p-0.5"
          title="Orientación de la hoja activa"
        >
          <button
            type="button"
            onClick={() => onChangeOrientation('portrait')}
            className={`h-6 px-2 rounded-md text-[11px] font-medium transition-colors ${
              orientation === 'portrait'
                ? 'bg-sky-500 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Vertical
          </button>
          <button
            type="button"
            onClick={() => onChangeOrientation('landscape')}
            className={`h-6 px-2 rounded-md text-[11px] font-medium transition-colors ${
              orientation === 'landscape'
                ? 'bg-sky-500 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Horizontal
          </button>
        </div>

        <button
          type="button"
          onClick={onExportPdf}
          className="h-7 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
          title="Exportar todas las hojas A4 en un único archivo PDF"
        >
          <FileDown className="w-3.5 h-3.5" />
          <span>Exportar PDF ({sheets.length})</span>
        </button>
      </div>
    </div>
  );
};

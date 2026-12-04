import React, { useState } from 'react';
import { Box, FileSpreadsheet, Layers, X } from 'lucide-react';
import type { SheetOrientation, WorkspaceMode } from '../types/scene';

interface NewSceneModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (mode: WorkspaceMode, orientation: SheetOrientation) => void;
}

export const NewSceneModal: React.FC<NewSceneModalProps> = ({
  open,
  onClose,
  onConfirm,
}) => {
  const [selectedMode, setSelectedMode] = useState<WorkspaceMode>('3d');
  const [orientation, setOrientation] = useState<SheetOrientation>('portrait');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[440px] bg-white dark:bg-[#22252d] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl p-5 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Nueva escena
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Elegí el tipo de espacio de trabajo para empezar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setSelectedMode('3d')}
            className={`text-left p-3.5 rounded-xl border transition-all flex flex-col gap-2 ${
              selectedMode === '3d'
                ? 'border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/40'
                : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 bg-slate-50/70 dark:bg-[#191b22]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                  selectedMode === '3d'
                    ? 'bg-sky-500 text-white'
                    : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Box className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                4 × 3 × 2,5 m
              </span>
            </div>
            <div>
              <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                Escena 3D
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                Espacio tridimensional completo con cuerpos, extrusiones y vistas en perspectiva.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSelectedMode('2d')}
            className={`text-left p-3.5 rounded-xl border transition-all flex flex-col gap-2 ${
              selectedMode === '2d'
                ? 'border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/40'
                : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 bg-slate-50/70 dark:bg-[#191b22]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                  selectedMode === '2d'
                    ? 'bg-sky-500 text-white'
                    : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                }`}
              >
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Hoja A4 (cm)
              </span>
            </div>
            <div>
              <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                Plano 2D (Hoja A4)
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                Láminas A4 listas para imprimir con varias hojas de trabajo y exportación a PDF.
              </p>
            </div>
          </button>
        </div>

        {selectedMode === '2d' && (
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#191b22] border border-slate-200 dark:border-white/10 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <Layers className="w-3.5 h-3.5 text-sky-500" />
              <span>Orientación inicial de la hoja A4</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOrientation('portrait')}
                className={`h-9 px-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
                  orientation === 'portrait'
                    ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <span className="inline-block w-2.5 h-3.5 border border-current rounded-[2px]" />
                Vertical (21 × 29,7 cm)
              </button>
              <button
                type="button"
                onClick={() => setOrientation('landscape')}
                className={`h-9 px-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
                  orientation === 'landscape'
                    ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <span className="inline-block w-3.5 h-2.5 border border-current rounded-[2px]" />
                Horizontal (29,7 × 21 cm)
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#2a2e38] hover:bg-slate-100 dark:hover:bg-[#323743] text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onConfirm(selectedMode, orientation)}
            className="h-9 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-white transition-colors"
          >
            {selectedMode === '2d' ? 'Crear plano 2D (A4)' : 'Crear escena 3D'}
          </button>
        </div>
      </div>
    </div>
  );
};

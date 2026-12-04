import { Box, FileDown, FileJson, Package, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { nombreArch } from '../utils/exporters';

interface SaveModalProps {
  defaultName?: string;
  is2DMode?: boolean;
  sheetCount?: number;
  onSaveJson: (name: string) => void;
  onExportPdf: (name: string) => void;
  onExportObjZip: (name: string) => void;
  onExportObjOnly: (name: string) => void;
  onClose: () => void;
}

export const SaveModal: React.FC<SaveModalProps> = ({
  defaultName = 'escena',
  is2DMode = false,
  sheetCount = 1,
  onSaveJson,
  onExportPdf,
  onExportObjZip,
  onExportObjOnly,
  onClose,
}) => {
  const [name, setName] = useState(defaultName);
  const inputRef = useRef<HTMLInputElement>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const clean = () => nombreArch(name);

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-[min(360px,94vw)] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-sky-600 dark:text-sky-400">
            Guardar o exportar
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <label className="block text-xs space-y-1">
          <span className="text-zinc-500 dark:text-zinc-400">Nombre del archivo</span>
          <input
            ref={inputRef}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </label>

        <div className="space-y-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSaveJson(clean());
            }}
            className="w-full px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-2"
          >
            <FileJson className="w-4 h-4 shrink-0" />
            <span>{is2DMode ? 'Proyecto 2D (.json)' : 'Escena (.json)'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onExportPdf(clean());
            }}
            className="w-full px-3 py-2 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-semibold flex items-center gap-2"
          >
            <FileDown className="w-4 h-4 shrink-0" />
            <span>
              {is2DMode
                ? `Exportar PDF A4 (${sheetCount} ${sheetCount === 1 ? 'hoja' : 'hojas'})`
                : 'Exportar plano A4 (.pdf)'}
            </span>
          </button>
          {!is2DMode && (
            <>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onExportObjZip(clean());
                }}
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium flex items-center gap-2"
              >
                <Package className="w-4 h-4 shrink-0 text-amber-500" />
                <span>Modelo 3D (.obj + .mtl + imágenes en .zip)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onExportObjOnly(clean());
                }}
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium flex items-center gap-2"
              >
                <Box className="w-4 h-4 shrink-0 text-zinc-500" />
                <span>Solo .obj (sin colores)</span>
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
};

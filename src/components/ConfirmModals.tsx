import { AlertTriangle, History } from 'lucide-react';
import React from 'react';

interface RecoveryModalProps {
  timestamp: number;
  onRecover: () => void;
  onDiscard: () => void;
}

export const RecoveryModal: React.FC<RecoveryModalProps> = ({
  timestamp,
  onRecover,
  onDiscard,
}) => (
  <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
    <div className="w-[min(360px,94vw)] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-2xl p-4 space-y-3">
      <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400">
        <History className="w-4 h-4" />
        <h3 className="text-sm font-bold">Se encontró una escena sin guardar</h3>
      </div>
      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
        Guardada automáticamente el{' '}
        <span className="font-mono-num font-semibold text-zinc-800 dark:text-zinc-200">
          {new Date(timestamp).toLocaleString('es-AR')}
        </span>
        .
      </p>
      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          type="button"
          onClick={onRecover}
          className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
        >
          Recuperarla
        </button>
        <button
          type="button"
          onClick={onDiscard}
          className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium"
        >
          Descartarla
        </button>
      </div>
    </div>
  </div>
);

interface UnsavedModalProps {
  onSaveFirst: () => void;
  onDiscardAndContinue: () => void;
  onCancel: () => void;
}

export const UnsavedModal: React.FC<UnsavedModalProps> = ({
  onSaveFirst,
  onDiscardAndContinue,
  onCancel,
}) => (
  <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
    <div className="w-[min(360px,94vw)] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-2xl p-4 space-y-3">
      <div className="flex items-center gap-2 text-amber-500">
        <AlertTriangle className="w-4 h-4" />
        <h3 className="text-sm font-bold">
          ¿Guardar los cambios de esta zona de trabajo?
        </h3>
      </div>
      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
        Si no guardás, se perderán los cambios sin guardar.
      </p>
      <div className="grid grid-cols-3 gap-2 pt-1">
        <button
          type="button"
          onClick={onSaveFirst}
          className="px-2.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
        >
          Sí, guardar
        </button>
        <button
          type="button"
          onClick={onDiscardAndContinue}
          className="px-2.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium"
        >
          No
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          Cancelar
        </button>
      </div>
    </div>
  </div>
);

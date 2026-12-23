import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import React from 'react';
import type { ToastItem } from '../types/scene';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  playModeActive?: boolean;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
  playModeActive = false,
}) => {
  if (!toasts.length) return null;

  return (
    <div
      className={`fixed z-[60] flex flex-col gap-2 pointer-events-none ${
        playModeActive
          ? 'top-12 left-1/2 -translate-x-1/2 items-center'
          : 'bottom-4 left-1/2 -translate-x-1/2 items-center'
      }`}
    >
      {toasts.map((t) => {
        const colors =
          t.type === 'error'
            ? 'border-red-500/70 bg-red-950/95 text-red-100'
            : t.type === 'warning'
            ? 'border-amber-500/70 bg-amber-950/95 text-amber-100'
            : t.type === 'success'
            ? 'border-emerald-500/70 bg-emerald-950/95 text-emerald-100'
            : 'border-sky-500/70 bg-zinc-900/95 text-zinc-100';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-lg border shadow-xl text-xs font-medium ${
              playModeActive ? 'max-w-[min(320px,85vw)]' : 'max-w-[90vw]'
            } ${colors}`}
          >
            {t.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : t.type === 'error' || t.type === 'warning' ? (
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-sky-400 shrink-0" />
            )}
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="ml-1 opacity-70 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

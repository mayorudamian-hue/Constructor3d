import { Keyboard, RotateCcw, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_SHORTCUTS,
  eventToCombo,
  formatComboDisplay,
  SHORTCUT_DEFINITIONS,
} from '../constants/shortcuts';
import type { ShortcutActionId, ShortcutMap } from '../types/scene';

interface ShortcutsModalProps {
  shortcuts: ShortcutMap;
  onSave: (next: ShortcutMap) => void;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  shortcuts,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<ShortcutMap>({ ...shortcuts });
  const [listeningId, setListeningId] = useState<ShortcutActionId | null>(null);
  const [conflictMsg, setConflictMsg] = useState<string | null>(null);

  const draftRef = useRef(draft);
  draftRef.current = draft;
  const listeningIdRef = useRef(listeningId);
  listeningIdRef.current = listeningId;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeListeningId = listeningIdRef.current;
      if (activeListeningId) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape') {
          setListeningId(null);
          return;
        }
        if (e.key === 'Backspace' && e.shiftKey) {
          setDraft((prev) => ({ ...prev, [activeListeningId]: '' }));
          setListeningId(null);
          setConflictMsg(null);
          return;
        }
        const combo = eventToCombo(e);
        if (!combo) return;

        // Reserved movement keys check in single-key mode
        if (['W', 'A', 'S', 'D'].includes(combo)) {
          setConflictMsg(
            `La tecla «${combo}» está reservada para mover la cámara en modo Caminar/Vuelo. Probá combinarla con Ctrl o Alt.`
          );
          return;
        }

        const currentDraft = draftRef.current;
        const existingConflict = SHORTCUT_DEFINITIONS.find(
          (def) =>
            def.id !== activeListeningId &&
            currentDraft[def.id].toLowerCase() === combo.toLowerCase()
        );

        setDraft((prev) => {
          const next = { ...prev, [activeListeningId]: combo };
          if (existingConflict) {
            next[existingConflict.id] = prev[activeListeningId] || '';
          }
          return next;
        });

        if (existingConflict) {
          setConflictMsg(
            `Se intercambió el atajo «${formatComboDisplay(combo)}» que estaba asignado a «${existingConflict.label}».`
          );
        } else {
          setConflictMsg(null);
        }
        setListeningId(null);
        return;
      }

      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  const categories = ['Archivo', 'Edición', 'Cámara y Vista', 'Herramientas'] as const;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-[min(680px,96vw)] max-h-[88vh] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h2 className="text-sm font-bold">Atajos de teclado personalizados</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2 bg-sky-50/70 dark:bg-sky-950/30 border-b border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-300">
          Hacé clic en cualquier botón de atajo y presioná la nueva combinación (por ejemplo <b className="font-mono-num">Ctrl+B</b> o una letra). Esc cancela la captura; Mayús+Retroceso limpia.
        </div>

        {conflictMsg && (
          <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
            {conflictMsg}
          </div>
        )}

        <div className="flex-1 overflow-y-auto cad-scroll p-4 space-y-5">
          {categories.map((cat) => {
            const items = SHORTCUT_DEFINITIONS.filter((d) => d.category === cat);
            return (
              <div key={cat}>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-2">
                  {cat}
                </h3>
                <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
                  {items.map((item) => {
                    const isListening = listeningId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                      >
                        <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                          {item.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setConflictMsg(null);
                            setListeningId(isListening ? null : item.id);
                          }}
                          className={`min-w-[130px] px-2.5 py-1 rounded text-xs font-mono-num border transition-colors ${
                            isListening
                              ? 'border-sky-500 bg-sky-500 text-white animate-pulse'
                              : 'border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:border-sky-400'
                          }`}
                        >
                          {isListening
                            ? 'Presioná teclas…'
                            : formatComboDisplay(draft[item.id])}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50">
          <button
            type="button"
            onClick={() => {
              setDraft({ ...DEFAULT_SHORTCUTS });
              setListeningId(null);
              setConflictMsg('Atajos restaurados a los valores predeterminados.');
            }}
            className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar predeterminados</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
            >
              Guardar atajos
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

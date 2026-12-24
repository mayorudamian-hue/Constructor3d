import { Search } from 'lucide-react';
import React, { useState } from 'react';
import { normalizeText, SECTION_TAB, TAB_LABEL, TOOL_INDEX, type ToolEntry } from '../constants/toolIndex';

interface Props {
  is2D: boolean;
  hasSelection: boolean;
  onPick: (entry: ToolEntry) => void;
  onClose: () => void;
}

export const ToolSearch: React.FC<Props> = ({ is2D, hasSelection, onPick, onClose }) => {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const words = normalizeText(query).split(/\s+/).filter(Boolean);
  const results = TOOL_INDEX.filter((e) => {
    if (is2D && e.only3D) return false;
    const hay = normalizeText(`${e.label} ${e.keywords}`);
    return words.every((w) => hay.includes(w));
  });
  const active = Math.min(index, results.length - 1);
  const disabled = (e: ToolEntry) => !!e.inspector && !hasSelection;

  const pick = (e?: ToolEntry) => {
    if (!e || disabled(e)) return;
    onClose();
    onPick(e);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-center items-start pt-[12vh] bg-black/50 p-3" onPointerDown={onClose}>
      <div
        role="dialog"
        aria-label="Buscar herramienta"
        className="w-full max-w-md rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 shadow-2xl overflow-hidden"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-3 border-b border-zinc-200 dark:border-zinc-800">
          <Search className="w-4 h-4 text-zinc-400" />
          <input
            autoFocus
            data-testid="tool-search-input"
            value={query}
            placeholder="¿Qué herramienta buscás?"
            className="flex-1 bg-transparent py-2.5 text-sm outline-none"
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setIndex(Math.min(results.length - 1, active + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setIndex(Math.max(0, active - 1));
              } else if (e.key === 'Enter') pick(results[active]);
            }}
          />
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-1">
          {results.length === 0 && (
            <p className="px-3 py-4 text-xs text-zinc-500">No hay herramientas con ese nombre. Probá con otra palabra.</p>
          )}
          {results.map((e, i) => (
            <button
              key={e.label}
              type="button"
              ref={i === active ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
              onClick={() => pick(e)}
              onMouseEnter={() => setIndex(i)}
              className={`w-full flex justify-between gap-3 text-left px-3 py-1.5 rounded-lg text-[13px] ${
                i === active ? 'bg-sky-100 dark:bg-sky-900/50' : ''
              } ${disabled(e) ? 'opacity-50' : ''}`}
            >
              <span>{e.label}</span>
              <span className="text-[11px] text-zinc-500 shrink-0">
                {e.inspector
                  ? disabled(e) ? 'Seleccioná un objeto' : 'Panel derecho'
                  : TAB_LABEL[SECTION_TAB[e.section!]]}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

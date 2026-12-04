import { GripHorizontal, Link2, Minus, StickyNote, Trash2, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type {
  CameraMode,
  StickyNoteColor,
  StickyNoteOverlayView,
} from '../types/scene';

export const STICKY_NOTE_COLORS: {
  id: StickyNoteColor;
  label: string;
  swatch: string;
  cardClass: string;
  headerClass: string;
}[] = [
  {
    id: 'amber',
    label: 'Ámbar',
    swatch: 'bg-amber-400',
    cardClass:
      'bg-amber-50/95 dark:bg-zinc-900/95 border-amber-300 dark:border-amber-600/70 text-zinc-900 dark:text-amber-50',
    headerClass:
      'bg-amber-100/80 dark:bg-amber-950/60 border-b border-amber-200/80 dark:border-amber-800/50 text-amber-900 dark:text-amber-200',
  },
  {
    id: 'sky',
    label: 'Celeste',
    swatch: 'bg-sky-400',
    cardClass:
      'bg-sky-50/95 dark:bg-zinc-900/95 border-sky-300 dark:border-sky-600/70 text-zinc-900 dark:text-sky-50',
    headerClass:
      'bg-sky-100/80 dark:bg-sky-950/60 border-b border-sky-200/80 dark:border-sky-800/50 text-sky-900 dark:text-sky-200',
  },
  {
    id: 'emerald',
    label: 'Verde',
    swatch: 'bg-emerald-400',
    cardClass:
      'bg-emerald-50/95 dark:bg-zinc-900/95 border-emerald-300 dark:border-emerald-600/70 text-zinc-900 dark:text-emerald-50',
    headerClass:
      'bg-emerald-100/80 dark:bg-emerald-950/60 border-b border-emerald-200/80 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200',
  },
  {
    id: 'rose',
    label: 'Rosa',
    swatch: 'bg-rose-400',
    cardClass:
      'bg-rose-50/95 dark:bg-zinc-900/95 border-rose-300 dark:border-rose-600/70 text-zinc-900 dark:text-rose-50',
    headerClass:
      'bg-rose-100/80 dark:bg-rose-950/60 border-b border-rose-200/80 dark:border-rose-800/50 text-rose-900 dark:text-rose-200',
  },
  {
    id: 'violet',
    label: 'Violeta',
    swatch: 'bg-violet-400',
    cardClass:
      'bg-violet-50/95 dark:bg-zinc-900/95 border-violet-300 dark:border-violet-600/70 text-zinc-900 dark:text-violet-50',
    headerClass:
      'bg-violet-100/80 dark:bg-violet-950/60 border-b border-violet-200/80 dark:border-violet-800/50 text-violet-900 dark:text-violet-200',
  },
];

const COLOR_MAP = Object.fromEntries(
  STICKY_NOTE_COLORS.map((c) => [c.id, c])
) as Record<StickyNoteColor, (typeof STICKY_NOTE_COLORS)[number]>;

interface StickyNotesOverlayProps {
  notes: StickyNoteOverlayView[];
  noteMode: boolean;
  notesVisible: boolean;
  cameraMode: CameraMode;
  editingNoteId: string | null;
  onSetEditingNoteId: (id: string | null) => void;
  onSelectNote: (id: string | null) => void;
  onFocusTarget: (id: string) => void;
  onUpdateNoteText: (id: string, text: string) => void;
  onUpdateNoteColor: (id: string, color: StickyNoteColor) => void;
  onMoveNoteDelta: (id: string, dx: number, dy: number) => void;
  onCommitNoteMove: () => void;
  onMinimizeNote: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onCancelNoteMode: () => void;
}

export const StickyNotesOverlay: React.FC<StickyNotesOverlayProps> = ({
  notes,
  noteMode,
  notesVisible,
  cameraMode,
  editingNoteId,
  onSetEditingNoteId,
  onSelectNote,
  onFocusTarget,
  onUpdateNoteText,
  onUpdateNoteColor,
  onMoveNoteDelta,
  onCommitNoteMove,
  onMinimizeNote,
  onDeleteNote,
  onCancelNoteMode,
}) => {
  const [dragState, setDragState] = useState<{
    id: string;
    pointerId: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (editingNoteId && textareaRef.current) {
      textareaRef.current.focus();
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [editingNoteId]);

  return (
    <>
      {noteMode && cameraMode === 'o' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 px-3.5 py-2 rounded-lg border border-amber-400/70 bg-white/95 dark:bg-zinc-900/95 text-zinc-900 dark:text-zinc-100 shadow-lg text-xs pointer-events-auto">
          <StickyNote className="w-4 h-4 text-amber-500 shrink-0" />
          <span>
            Modo nota adhesiva 3D: hacé clic sobre cualquier objeto para fijar una nota vinculada.
          </span>
          <button
            type="button"
            onClick={onCancelNoteMode}
            className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] font-medium flex items-center gap-1 shrink-0"
          >
            <X className="w-3 h-3" />
            <span>Cancelar</span>
          </button>
        </div>
      )}

      {notesVisible &&
        notes.map((note) => {
          if (!note.visible || note.minimized) return null;
          const style = COLOR_MAP[note.color] ?? COLOR_MAP.amber;
          const isEditing = editingNoteId === note.id;

          return (
            <div
              key={note.id}
              style={{
                left: `${note.x}px`,
                top: `${note.y}px`,
                transform: 'translate(-12px, -100%)',
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                if (!note.selected) onSelectNote(note.id);
              }}
              className={`absolute w-[224px] rounded-lg border shadow-md backdrop-blur-sm transition-shadow pointer-events-auto ${
                style.cardClass
              } ${
                note.selected || isEditing
                  ? 'z-[25] ring-2 ring-sky-500/80 shadow-lg'
                  : 'z-20 opacity-95 hover:opacity-100'
              }`}
            >
              {/* Draggable Header */}
              <div
                onPointerDown={(e) => {
                  if ((e.target as HTMLElement).closest('button')) return;
                  e.stopPropagation();
                  e.preventDefault();
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                  onSelectNote(note.id);
                  setDragState({
                    id: note.id,
                    pointerId: e.pointerId,
                    lastX: e.clientX,
                    lastY: e.clientY,
                    moved: false,
                  });
                }}
                onPointerMove={(e) => {
                  if (!dragState || dragState.id !== note.id || dragState.pointerId !== e.pointerId) {
                    return;
                  }
                  const dx = e.clientX - dragState.lastX;
                  const dy = e.clientY - dragState.lastY;
                  if (Math.abs(dx) > 0 || Math.abs(dy) > 0) {
                    onMoveNoteDelta(note.id, dx, dy);
                    setDragState((prev) =>
                      prev
                        ? {
                            ...prev,
                            lastX: e.clientX,
                            lastY: e.clientY,
                            moved: true,
                          }
                        : null
                    );
                  }
                }}
                onPointerUp={(e) => {
                  if (!dragState || dragState.id !== note.id || dragState.pointerId !== e.pointerId) {
                    return;
                  }
                  const moved = dragState.moved;
                  setDragState(null);
                  if (moved) onCommitNoteMove();
                }}
                onPointerCancel={() => setDragState(null)}
                title="Arrastrá para mover la nota en el espacio 3D"
                className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded-t-[7px] cursor-grab active:cursor-grabbing select-none ${style.headerClass}`}
              >
                <div className="flex items-center gap-1 min-w-0">
                  <GripHorizontal className="w-3.5 h-3.5 shrink-0 opacity-70" />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onFocusTarget(note.id);
                    }}
                    title={`Seleccionar objeto vinculado: ${note.targetName}`}
                    className="flex items-center gap-1 min-w-0 text-[11px] font-semibold hover:underline truncate"
                  >
                    <Link2 className="w-3 h-3 shrink-0 opacity-75" />
                    <span className="truncate">{note.targetName}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {STICKY_NOTE_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateNoteColor(note.id, c.id);
                      }}
                      title={`Color ${c.label}`}
                      className={`w-2.5 h-2.5 rounded-full ${c.swatch} ${
                        note.color === c.id
                          ? 'ring-1 ring-offset-1 ring-zinc-800 dark:ring-white'
                          : 'opacity-55 hover:opacity-100'
                      }`}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isEditing) onSetEditingNoteId(null);
                      onMinimizeNote(note.id);
                    }}
                    title="Minimizar y ocultar dentro del objeto"
                    className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteNote(note.id);
                    }}
                    title="Eliminar nota"
                    className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="p-2">
                {isEditing ? (
                  <textarea
                    ref={textareaRef}
                    value={note.text}
                    rows={3}
                    placeholder="Escribí un detalle de diseño o recordatorio técnico…"
                    onChange={(e) => onUpdateNoteText(note.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
                        e.preventDefault();
                        onSetEditingNoteId(null);
                      }
                    }}
                    onBlur={() => onSetEditingNoteId(null)}
                    className="w-full resize-none rounded border border-black/15 dark:border-white/15 bg-white/80 dark:bg-zinc-950/70 px-2 py-1 text-[11.5px] leading-snug text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectNote(note.id);
                      onSetEditingNoteId(note.id);
                    }}
                    className="w-full text-left text-[11.5px] leading-snug whitespace-pre-wrap break-words min-h-[24px] rounded px-1 py-0.5 hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    {note.text.trim() ? (
                      note.text
                    ) : (
                      <span className="italic opacity-60">
                        Hacé clic para escribir una nota…
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
    </>
  );
};

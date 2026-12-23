import {
  AlignCenter,
  Check,
  Maximize2,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SHAPE_DEFS } from '../constants/shapes';
import type { SceneEngine } from '../engine/SceneEngine';
import type { SceneObject, TextConfig, ThemeMode } from '../types/scene';
import { clamp, fmt, num, ptsDe } from '../utils/math';
import { drawTextOnContext, measureTextMeters } from '../utils/textures';

interface TextEditorModalProps {
  uid: number;
  engine: SceneEngine;
  theme: ThemeMode;
  onClose: () => void;
}

export const TextEditorModal: React.FC<TextEditorModalProps> = ({
  uid,
  engine,
  theme,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const objRef = useRef<SceneObject | null>(null);
  const s0Ref = useRef<TextConfig | null>(null);
  const tRef = useRef<TextConfig>({
    s: 'Texto',
    x: 0,
    y: 0,
    h: 0.2,
    r: 0,
    b: false,
    c: '#111111',
  });
  const vwRef = useRef<{ cx: number; cy: number; s: number }>({ cx: 0, cy: 0, s: 120 });
  const dragRef = useRef<{ ox: number; oy: number } | null>(null);
  const panRef = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);

  const is2D = engine.getSnapshot().workspaceMode === '2d';
  const unitMul = is2D ? 100 : 1;
  const unitSuffix = is2D ? 'cm' : 'm';

  const [textConfig, setTextConfig] = useState<TextConfig>(tRef.current);
  const [snap, setSnap] = useState(() => (is2D ? 0.005 : 0.05));
  const snapRef = useRef(snap);
  snapRef.current = snap;

  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [numInputs, setNumInputs] = useState({ h: '0,2', r: '0', x: '0', y: '0' });

  const syncNumInputs = useCallback(
    (t: TextConfig, active: string | null) => {
      setNumInputs((prev) => ({
        h: active === 'h' ? prev.h : fmt(t.h * unitMul),
        r: active === 'r' ? prev.r : fmt(t.r || 0),
        x: active === 'x' ? prev.x : fmt(t.x * unitMul),
        y: active === 'y' ? prev.y : fmt(t.y * unitMul),
      }));
    },
    [unitMul]
  );

  const draw = useCallback(() => {
    const c = canvasRef.current;
    const o = objRef.current;
    if (!c || !o) return;
    const W = c.clientWidth;
    const H = c.clientHeight;
    if (!W || !H) return;
    const dpr = window.devicePixelRatio || 1;
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    const { cx, cy, s } = vwRef.current;
    const X = (x: number) => W / 2 + (x - cx) * s;
    const Y = (y: number) => H / 2 - (y - cy) * s;
    const t = tRef.current;
    const st = [0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 50].find((q) => q * s >= 28) || 100;
    const isDark = theme === 'dark';

    g.lineWidth = 1;
    g.font = '10px system-ui';
    for (let k = Math.ceil((cx - W / 2 / s) / st); k * st <= cx + W / 2 / s; k++) {
      const px = Math.round(X(k * st)) + 0.5;
      g.strokeStyle = k ? (isDark ? '#2b2b33' : '#cbd5e1') : isDark ? '#8b8b96' : '#64748b';
      g.beginPath();
      g.moveTo(px, 0);
      g.lineTo(px, H);
      g.stroke();
      if (k) {
        g.fillStyle = isDark ? '#71717a' : '#64748b';
        g.fillText(fmt(k * st * unitMul), px + 2, H - 3);
      }
    }
    for (let k = Math.ceil((cy - H / 2 / s) / st); k * st <= cy + H / 2 / s; k++) {
      const py = Math.round(Y(k * st)) + 0.5;
      g.strokeStyle = k ? (isDark ? '#2b2b33' : '#cbd5e1') : isDark ? '#8b8b96' : '#64748b';
      g.beginPath();
      g.moveTo(0, py);
      g.lineTo(W, py);
      g.stroke();
      if (k) {
        g.fillStyle = isDark ? '#71717a' : '#64748b';
        g.fillText(fmt(k * st * unitMul), 3, py - 2);
      }
    }

    const q = (o.pts || ptsDe(o.tipo, 64)).map((a) => [a[0] * o.d.x, a[1] * o.d.y]);
    g.beginPath();
    q.forEach((a, i) => (i ? g.lineTo(X(a[0]), Y(a[1])) : g.moveTo(X(a[0]), Y(a[1]))));
    g.closePath();
    g.fillStyle = o.co;
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = isDark ? '#e4e4e7' : '#1e293b';
    g.stroke();

    g.save();
    g.setLineDash([3, 4]);
    g.lineWidth = 1;
    g.strokeStyle = '#71717a';
    g.strokeRect(X(-o.d.x / 2), Y(o.d.y / 2), o.d.x * s, o.d.y * s);
    g.restore();

    if (String(t.s).trim()) {
      g.save();
      g.translate(X(t.x), Y(t.y));
      drawTextOnContext(g, t, s);
      g.restore();

      const m = measureTextMeters(t);
      g.save();
      g.translate(X(t.x), Y(t.y));
      g.rotate((-(t.r || 0) * Math.PI) / 180);
      g.strokeStyle = '#facc15';
      g.setLineDash([4, 3]);
      g.lineWidth = 1.5;
      g.strokeRect((-m.w * s) / 2 - 3, (-m.h * s) / 2 - 3, m.w * s + 6, m.h * s + 6);
      g.restore();
    }

    g.beginPath();
    g.arc(X(t.x), Y(t.y), 4, 0, Math.PI * 2);
    g.fillStyle = '#facc15';
    g.fill();
    g.lineWidth = 1.5;
    g.strokeStyle = '#18181b';
    g.stroke();

    g.fillStyle = isDark ? '#a1a1aa' : '#475569';
    g.font = '11px system-ui';
    g.fillText(`Plano de la figura (x ; y) · cuadrícula ${fmt(st * unitMul)} ${unitSuffix}`, 8, 14);
  }, [theme, unitMul, unitSuffix]);

  const applyToEngine = useCallback(() => {
    const o = objRef.current;
    if (!o) return;
    o.txt = { ...tRef.current };
    engine.txtDib(o);
    engine.notifyEditorChanged();
    setTextConfig({ ...tRef.current });
    syncNumInputs(tRef.current, focusedField);
    draw();
  }, [draw, engine, focusedField, syncNumInputs]);

  const fitView = useCallback(() => {
    const c = canvasRef.current;
    const o = objRef.current;
    if (!c || !o) return;
    const W = c.clientWidth || 500;
    const H = c.clientHeight || 380;
    vwRef.current = {
      cx: 0,
      cy: 0,
      s: clamp(Math.min(W / (o.d.x * 1.4), H / (o.d.y * 1.4)), 4, 4000),
    };
    draw();
  }, [draw]);

  const zoom = useCallback(
    (k: number) => {
      vwRef.current.s = clamp(vwRef.current.s * k, 4, 4000);
      draw();
    },
    [draw]
  );

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const fitViewRef = useRef(fitView);
  fitViewRef.current = fitView;
  const syncNumInputsRef = useRef(syncNumInputs);
  syncNumInputsRef.current = syncNumInputs;
  const is2DRef = useRef(is2D);
  is2DRef.current = is2D;

  useEffect(() => {
    const o = engine.getObjectByUid(uid);
    if (!o || !SHAPE_DEFS[o.tipo]?.is2D) {
      onCloseRef.current();
      return;
    }
    engine.setModalPaused(true);
    objRef.current = o;
    s0Ref.current = o.txt ? { ...o.txt } : null;

    const h = new THREE.Color(o.co).getHex();
    const lum = (0.299 * ((h >> 16) & 255) + 0.587 * ((h >> 8) & 255) + 0.114 * (h & 255)) / 255;
    const smallShape = is2DRef.current || o.d.y < 0.5 || o.d.x < 0.5;
    const initial: TextConfig = o.txt
      ? { ...o.txt }
      : {
          s: 'Texto',
          x: 0,
          y: 0,
          h: smallShape
            ? Math.max(0.005, +Math.min(0.3, o.d.y * 0.35, o.d.x / 6).toFixed(3))
            : Math.max(0.05, +Math.min(0.3, o.d.y * 0.4, o.d.x / 6).toFixed(2)),
          r: 0,
          b: false,
          c: lum > 0.6 ? '#111111' : '#ffffff',
        };
    tRef.current = initial;
    o.txt = { ...initial };
    engine.txtDib(o);
    setTextConfig(initial);
    syncNumInputsRef.current(initial, null);
    requestAnimationFrame(() => fitViewRef.current());

    return () => {
      engine.setModalPaused(false);
    };
  }, [engine, uid]);

  useEffect(() => {
    draw();
  }, [draw, textConfig, theme]);

  const handleCancel = useCallback(() => {
    const o = objRef.current;
    if (o) {
      o.txt = s0Ref.current ? { ...s0Ref.current } : null;
      engine.txtDib(o);
      engine.notifyEditorChanged();
    }
    onCloseRef.current();
  }, [engine]);

  const handleDone = useCallback(() => {
    const o = objRef.current;
    if (o) {
      o.txt = String(tRef.current.s).trim() ? { ...tRef.current } : null;
      engine.txtDib(o);
      engine.finishModalEdit();
    }
    onCloseRef.current();
  }, [engine]);

  const handleRemove = () => {
    const o = objRef.current;
    if (o) {
      o.txt = null;
      engine.txtDib(o);
      engine.finishModalEdit();
    }
    onCloseRef.current();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        handleCancel();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [handleCancel]);

  const pointerToMeters = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    const { cx, cy, s } = vwRef.current;
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    return {
      x: cx + (px - c.clientWidth / 2) / s,
      y: cy - (py - c.clientHeight / 2) / s,
    };
  };

  const hitText = (p: { x: number; y: number }) => {
    const t = tRef.current;
    const m = measureTextMeters(t);
    const a = ((t.r || 0) * Math.PI) / 180;
    const rx = p.x - t.x;
    const ry = p.y - t.y;
    const u = rx * Math.cos(a) + ry * Math.sin(a);
    const v = -rx * Math.sin(a) + ry * Math.cos(a);
    const pad = 10 / vwRef.current.s;
    return Math.abs(u) <= m.w / 2 + pad && Math.abs(v) <= m.h / 2 + pad;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const p = pointerToMeters(e);
    c.setPointerCapture(e.pointerId);
    if (hitText(p)) {
      dragRef.current = { ox: tRef.current.x - p.x, oy: tRef.current.y - p.y };
    } else {
      panRef.current = {
        x: e.clientX,
        y: e.clientY,
        cx: vwRef.current.cx,
        cy: vwRef.current.cy,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current) {
      const p = pointerToMeters(e);
      const sn = snapRef.current;
      let x = p.x + dragRef.current.ox;
      let y = p.y + dragRef.current.oy;
      if (sn) {
        x = +(Math.round(x / sn) * sn).toFixed(6);
        y = +(Math.round(y / sn) * sn).toFixed(6);
      }
      tRef.current = { ...tRef.current, x, y };
      applyToEngine();
    } else if (panRef.current) {
      vwRef.current.cx = panRef.current.cx - (e.clientX - panRef.current.x) / vwRef.current.s;
      vwRef.current.cy = panRef.current.cy + (e.clientY - panRef.current.y) / vwRef.current.s;
      draw();
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    panRef.current = null;
  };

  const handleNumChange = (field: 'h' | 'r' | 'x' | 'y', raw: string) => {
    setNumInputs((prev) => ({ ...prev, [field]: raw }));
    const v = num(raw);
    if (!Number.isFinite(v) || (field === 'h' && !(v > 0))) return;
    const stored = field === 'r' ? v : v / unitMul;
    tRef.current = { ...tRef.current, [field]: stored };
    applyToEngine();
  };

  const o = objRef.current;
  const metrics = measureTextMeters(textConfig);
  const angle = ((textConfig.r || 0) * Math.PI) / 180;
  const bw = Math.abs(metrics.w * Math.cos(angle)) + Math.abs(metrics.h * Math.sin(angle));
  const bh = Math.abs(metrics.w * Math.sin(angle)) + Math.abs(metrics.h * Math.cos(angle));
  const out = o
    ? Math.abs(textConfig.x) + bw / 2 > o.d.x / 2 + 1e-6 ||
      Math.abs(textConfig.y) + bh / 2 > o.d.y / 2 + 1e-6
    : false;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-[min(940px,96vw)] h-[min(640px,92vh)] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-sky-600 dark:text-sky-400">
              Texto dentro de la figura ({o?.nombre})
            </h2>
            <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400 truncate">
              Arrastrá el texto para moverlo dentro de la figura. Rueda: zoom.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCancel}
              className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancelar</span>
            </button>
            <button
              type="button"
              onClick={handleDone}
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Listo</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={(e) => {
              e.preventDefault();
              zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15);
            }}
            className="flex-1 min-w-0 min-h-0 bg-zinc-100 dark:bg-zinc-950 touch-none cursor-move"
          />

          <div className="w-full md:w-[272px] shrink-0 border-t md:border-t-0 md:border-l border-zinc-200 dark:border-zinc-800 p-3 flex flex-col gap-2.5 overflow-y-auto cad-scroll text-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => zoom(1.25)}
                className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => zoom(1 / 1.25)}
                className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={fitView}
                className="flex-1 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center gap-1"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Ver toda</span>
              </button>
            </div>

            <label className="flex items-center justify-between gap-2">
              <span className="text-zinc-500 dark:text-zinc-400">Salto</span>
              <select
                value={snap}
                onChange={(e) => setSnap(Number(e.target.value))}
                className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 font-mono-num"
              >
                {is2D ? (
                  <>
                    <option value={0.005}>0,5 cm</option>
                    <option value={0.01}>1 cm</option>
                    <option value={0.002}>2 mm</option>
                    <option value={0.001}>1 mm</option>
                    <option value={0}>libre</option>
                  </>
                ) : (
                  <>
                    <option value={0.05}>0,05 m</option>
                    <option value={0.1}>0,1 m</option>
                    <option value={0.01}>0,01 m</option>
                    <option value={0}>libre</option>
                  </>
                )}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-zinc-500 dark:text-zinc-400">Texto (acepta renglones)</span>
              <textarea
                rows={3}
                value={textConfig.s}
                onChange={(e) => {
                  tRef.current = { ...tRef.current, s: e.target.value };
                  applyToEngine();
                }}
                className="w-full p-2 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Alto ({unitSuffix})
                </span>
                <input
                  type="text"
                  value={numInputs.h}
                  onFocus={() => setFocusedField('h')}
                  onBlur={() => {
                    setFocusedField(null);
                    syncNumInputs(tRef.current, null);
                  }}
                  onChange={(e) => handleNumChange('h', e.target.value)}
                  className="mt-0.5 w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Giro (°)</span>
                <input
                  type="text"
                  value={numInputs.r}
                  onFocus={() => setFocusedField('r')}
                  onBlur={() => {
                    setFocusedField(null);
                    syncNumInputs(tRef.current, null);
                  }}
                  onChange={(e) => handleNumChange('r', e.target.value)}
                  className="mt-0.5 w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Posición x ({unitSuffix})
                </span>
                <input
                  type="text"
                  value={numInputs.x}
                  onFocus={() => setFocusedField('x')}
                  onBlur={() => {
                    setFocusedField(null);
                    syncNumInputs(tRef.current, null);
                  }}
                  onChange={(e) => handleNumChange('x', e.target.value)}
                  className="mt-0.5 w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Posición y ({unitSuffix})
                </span>
                <input
                  type="text"
                  value={numInputs.y}
                  onFocus={() => setFocusedField('y')}
                  onBlur={() => {
                    setFocusedField(null);
                    syncNumInputs(tRef.current, null);
                  }}
                  onChange={(e) => handleNumChange('y', e.target.value)}
                  className="mt-0.5 w-full font-mono-num px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2">
                <input
                  type="color"
                  value={textConfig.c}
                  onChange={(e) => {
                    tRef.current = { ...tRef.current, c: e.target.value };
                    applyToEngine();
                  }}
                  className="w-8 h-6 rounded border border-zinc-300 dark:border-zinc-700 cursor-pointer"
                />
                <span>Color</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!textConfig.b}
                  onChange={(e) => {
                    tRef.current = { ...tRef.current, b: e.target.checked };
                    applyToEngine();
                  }}
                  className="accent-sky-500"
                />
                <span>Negrita</span>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  tRef.current = { ...tRef.current, x: 0, y: 0 };
                  applyToEngine();
                }}
                className="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center gap-1"
              >
                <AlignCenter className="w-3.5 h-3.5" />
                <span>Centrar</span>
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="px-2 py-1.5 rounded border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-red-600 dark:text-red-400 flex items-center justify-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Quitar texto</span>
              </button>
            </div>

            {o && (
              <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 text-[11px] space-y-1">
                <div>
                  Figura de{' '}
                  <span className="font-mono-num">
                    {fmt(o.d.x * unitMul)} × {fmt(o.d.y * unitMul)} {unitSuffix}
                  </span>{' '}
                  · texto de ≈{' '}
                  <span className="font-mono-num">
                    {fmt(metrics.w * unitMul)} × {fmt(metrics.h * unitMul)} {unitSuffix}
                  </span>
                </div>
                <div className={out ? 'text-red-500 font-medium' : 'text-emerald-600 dark:text-emerald-400 font-medium'}>
                  {out
                    ? '⚠ El texto se sale del recuadro de la figura.'
                    : 'El texto entra en la figura.'}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

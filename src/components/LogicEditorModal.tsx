import {
  ArrowLeftRight,
  Award,
  Bell,
  Camera,
  Copy,
  DoorClosed,
  DoorOpen,
  Eye,
  EyeOff,
  Flag,
  Footprints,
  GitBranch,
  Heart,
  HelpCircle,
  KeyRound,
  Maximize2,
  MessageSquare,
  Package,
  Play,
  Plus,
  RotateCcw,
  ScrollText,
  Sparkles,
  Trash2,
  User,
  Variable,
  Volume2,
  Workflow,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
  AlertTriangle,
  CheckCircle2,
  Gift,
  HeartCrack,
  Hourglass,
  LogOut,
  Move,
  Navigation,
  Redo2,
  RefreshCw,
  Timer,
  Undo2,
  Unlock,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  CameraKeyframe,
  LogicGraphDef,
  LogicNodeCategory,
  LogicNodeConfig,
  LogicNodeDef,
  LogicNodeKind,
  LogicPortId,
  PlayQuestGoalKind,
  PlayVariableDef,
  SceneGroupView,
  SceneObjectView,
} from '../types/scene';
import {
  buildLogicEdgePath,
  cloneLogicGraphs,
  createDefaultLogicNode,
  getLogicNodeDef,
  getLogicNodeSummary,
  getLogicPortAnchor,
  getLogicWarnings,
  LOGIC_NODE_CATALOG,
  LOGIC_NODE_HEIGHT,
  LOGIC_NODE_WIDTH,
  LOGIC_TEMPLATES,
  makeLogicId,
  traceLogicPreview,
} from '../utils/logicGraph';

export interface LogicEditorModalProps {
  open: boolean;
  graphs: LogicGraphDef[];
  objects: SceneObjectView[];
  groups?: SceneGroupView[];
  variables: PlayVariableDef[];
  keyframes?: CameraKeyframe[];
  onSave: (graphs: LogicGraphDef[]) => void;
  onClose: () => void;
}

function getCategoryStyles(cat: LogicNodeCategory) {
  if (cat === 'event') {
    return {
      header: 'bg-emerald-600/25 border-emerald-500/45 text-emerald-200',
      border: 'border-emerald-500/45',
      badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      dot: 'bg-emerald-400',
      palette: 'border-emerald-500/30 bg-emerald-950/25 hover:bg-emerald-900/40 text-emerald-100',
    };
  }
  if (cat === 'condition') {
    return {
      header: 'bg-amber-600/25 border-amber-500/45 text-amber-200',
      border: 'border-amber-500/45',
      badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      dot: 'bg-amber-400',
      palette: 'border-amber-500/30 bg-amber-950/25 hover:bg-amber-900/40 text-amber-100',
    };
  }
  return {
    header: 'bg-sky-600/25 border-sky-500/45 text-sky-200',
    border: 'border-sky-500/45',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dot: 'bg-sky-400',
    palette: 'border-sky-500/30 bg-sky-950/25 hover:bg-sky-900/40 text-sky-100',
  };
}

function NodeIcon({ kind, className }: { kind: LogicNodeKind; className?: string }) {
  const cls = className || 'w-3.5 h-3.5 shrink-0';
  switch (kind) {
    case 'event_exit_zone':
      return <LogOut className={cls} />;
    case 'event_timer':
      return <Timer className={cls} />;
    case 'event_quest_done':
      return <CheckCircle2 className={cls} />;
    case 'event_lose_life':
      return <HeartCrack className={cls} />;
    case 'cond_is_unlocked':
      return <Unlock className={cls} />;
    case 'act_teleport':
      return <Navigation className={cls} />;
    case 'act_move_obj':
      return <Move className={cls} />;
    case 'act_damage':
      return <HeartCrack className={cls} />;
    case 'act_heal':
      return <Heart className={cls} />;
    case 'act_give_item':
      return <Gift className={cls} />;
    case 'act_complete_quest':
      return <CheckCircle2 className={cls} />;
    case 'act_unlock':
      return <Unlock className={cls} />;
    case 'act_restart':
      return <RefreshCw className={cls} />;
    case 'act_wait':
      return <Hourglass className={cls} />;
    case 'event_npc_talk':
      return <User className={cls} />;
    case 'event_enter_zone':
      return <Sparkles className={cls} />;
    case 'event_collect_item':
      return <KeyRound className={cls} />;
    case 'event_key_press':
      return <Zap className={cls} />;
    case 'event_play_start':
      return <Play className={cls} />;
    case 'cond_has_key':
      return <KeyRound className={cls} />;
    case 'cond_has_item':
      return <Package className={cls} />;
    case 'cond_score_gte':
    case 'cond_coins_gte':
    case 'cond_lives_gte':
    case 'cond_var_compare':
    case 'cond_quest_done':
    case 'cond_once':
      return <GitBranch className={cls} />;
    case 'act_open_door':
      return <DoorOpen className={cls} />;
    case 'act_close_door':
      return <DoorClosed className={cls} />;
    case 'act_show_obj':
      return <Eye className={cls} />;
    case 'act_hide_obj':
      return <EyeOff className={cls} />;
    case 'act_give_quest':
      return <ScrollText className={cls} />;
    case 'act_show_message':
      return <MessageSquare className={cls} />;
    case 'act_reward':
      return <Award className={cls} />;
    case 'act_set_var':
      return <Variable className={cls} />;
    case 'act_play_sound':
      return <Volume2 className={cls} />;
    case 'act_view_keyframe':
      return <Camera className={cls} />;
    case 'act_npc_hint':
      return <HelpCircle className={cls} />;
    case 'act_npc_chase':
      return <Footprints className={cls} />;
    case 'act_npc_trade':
      return <ArrowLeftRight className={cls} />;
    case 'act_npc_help':
      return <Heart className={cls} />;
    case 'act_finish_level':
      return <Flag className={cls} />;
    default:
      return <Bell className={cls} />;
  }
}

export const LogicEditorModal: React.FC<LogicEditorModalProps> = ({
  open,
  graphs,
  objects,
  groups = [],
  variables,
  keyframes = [],
  onSave,
  onClose,
}) => {
  const keyframesById = useMemo(() => {
    const m = new Map<string, string>();
    keyframes.forEach((kf) => m.set(kf.id, kf.label || `Vista ${kf.id}`));
    return m;
  }, [keyframes]);
  const [draft, setDraft] = useState<LogicGraphDef[]>([]);
  const [activeGraphId, setActiveGraphId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<{
    fromNodeId: string;
    fromPort: LogicPortId;
  } | null>(null);
  const [mouseWorld, setMouseWorld] = useState<{ x: number; y: number } | null>(null);
  const [pan, setPan] = useState({ x: 80, y: 24 });
  const [zoom, setZoom] = useState(1);
  const [draggingNode, setDraggingNode] = useState<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [panning, setPanning] = useState<{
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [simAnswers, setSimAnswers] = useState<Record<string, boolean>>({});
  const [simStartId, setSimStartId] = useState<string | null>(null);
  const [past, setPast] = useState<LogicGraphDef[][]>([]);
  const [future, setFuture] = useState<LogicGraphDef[][]>([]);
  const [savedJson, setSavedJson] = useState('[]');
  const [confirmClose, setConfirmClose] = useState(false);
  const [query, setQuery] = useState('');
  const lastEdit = useRef({ tag: '', at: 0 });
  const [previewActive, setPreviewActive] = useState(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!open) {
      initializedRef.current = false;
      setConnecting(null);
      setPreviewActive(false);
      return;
    }
    if (!initializedRef.current) {
      initializedRef.current = true;
      const cloned = cloneLogicGraphs(graphs);
      setDraft(cloned);
      setSavedJson(JSON.stringify(cloned));
      setActiveGraphId(cloned[0]?.id ?? null);
      setSelectedNodeId(cloned[0]?.nodes[0]?.id ?? null);
      setPast([]);
      setFuture([]);
      setConfirmClose(false);
      setSimAnswers({});
      setSimStartId(null);
      setPan({ x: 80, y: 24 });
      setZoom(1);
    }
  }, [open, graphs]);

  const activeGraph = useMemo(
    () => draft.find((g) => g.id === activeGraphId) ?? draft[0] ?? null,
    [draft, activeGraphId]
  );

  const objectsById = useMemo(() => {
    const map = new Map<string, string>();
    for (const o of objects) map.set(o.id, o.nombre);
    return map;
  }, [objects]);

  const npcObjects = useMemo(
    () => objects.filter((o) => !!o.npc?.enabled),
    [objects]
  );

  const selectedNode = useMemo(
    () => activeGraph?.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [activeGraph, selectedNodeId]
  );

  const previewTrace = useMemo(() => {
    if (!previewActive || !activeGraph) {
      return { nodeIds: new Set<string>(), edgeIds: new Set<string>() };
    }
    const res = traceLogicPreview(activeGraph, simStartId, simAnswers);
    return {
      nodeIds: new Set(res.nodeIds),
      edgeIds: new Set(res.edgeIds),
    };
  }, [previewActive, activeGraph, simStartId, simAnswers]);

  const dirty = JSON.stringify(draft) !== savedJson;
  const warnings = useMemo(
    () => (activeGraph ? getLogicWarnings(activeGraph, keyframes.length) : new Map<string, string>()),
    [activeGraph, keyframes.length]
  );
  const targetOptions = useMemo(
    () => [
      ...objects.map((o) => ({ id: o.id, nombre: o.nombre })),
      ...groups.map((g) => ({ id: `group:${g.id}`, nombre: `Grupo: ${g.nombre}` })),
    ],
    [objects, groups]
  );

  const remember = () => {
    setPast((p) => [...p.slice(-59), draft]);
    setFuture([]);
  };

  /** `tag` agrupa cambios seguidos del mismo campo en un solo paso de deshacer. */
  const commitDraft = (next: LogicGraphDef[], tag = '') => {
    const now = Date.now();
    if (!tag || tag !== lastEdit.current.tag || now - lastEdit.current.at > 900) remember();
    lastEdit.current = { tag, at: now };
    setDraft(next);
  };

  const undo = () => {
    const prev = past[past.length - 1];
    if (!prev) return;
    setPast(past.slice(0, -1));
    setFuture([draft, ...future]);
    setDraft(prev);
    lastEdit.current = { tag: '', at: 0 };
  };

  const redo = () => {
    const next = future[0];
    if (!next) return;
    setFuture(future.slice(1));
    setPast([...past, draft]);
    setDraft(next);
  };

  const save = () => {
    onSave(draft);
    setSavedJson(JSON.stringify(draft));
  };

  const requestClose = () => {
    if (dirty) setConfirmClose(true);
    else onClose();
  };

  const updateActiveGraph = (fn: (g: LogicGraphDef) => LogicGraphDef, tag = '') => {
    if (!activeGraph) return;
    commitDraft(
      draft.map((g) => (g.id === activeGraph.id ? fn(g) : g)),
      tag
    );
  };

  const screenToWorld = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  };

  useEffect(() => {
    if (!draggingNode && !panning && !connecting) return;

    const onMove = (e: PointerEvent) => {
      if (draggingNode && activeGraph) {
        const dx = (e.clientX - draggingNode.startClientX) / zoom;
        const dy = (e.clientY - draggingNode.startClientY) / zoom;
        const x = Math.round((draggingNode.origX + dx) / 10) * 10;
        const y = Math.round((draggingNode.origY + dy) / 10) * 10;
        const current = activeGraph.nodes.find((n) => n.id === draggingNode.id);
        if (current && (current.x !== x || current.y !== y)) updateActiveGraph((g) => ({
          ...g,
          nodes: g.nodes.map((n) =>
            n.id === draggingNode.id
              ? {
                  ...n,
                  x,
                  y,
                }
              : n
          ),
        }), `drag-${draggingNode.id}-${draggingNode.startClientX}`);
      } else if (panning) {
        setPan({
          x: panning.origX + (e.clientX - panning.startClientX),
          y: panning.origY + (e.clientY - panning.startClientY),
        });
      }
      if (connecting) {
        setMouseWorld(screenToWorld(e.clientX, e.clientY));
      }
    };

    const onUp = (e: PointerEvent) => {
      if (connecting) {
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-node]');
        const targetId = el?.getAttribute('data-node');
        if (targetId && targetId !== connecting.fromNodeId) handleConnectTo(targetId);
      }
      setDraggingNode(null);
      setPanning(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(el?.tagName);
      const ctrl = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (e.key === 'Escape') {
        if (connecting) setConnecting(null);
        else if (confirmClose) setConfirmClose(false);
        else requestClose();
      } else if (ctrl && k === 's') {
        e.preventDefault();
        save();
      } else if (typing) {
        return;
      } else if (ctrl && k === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (ctrl && (k === 'y' || k === 'z')) {
        e.preventDefault();
        redo();
      } else if (ctrl && k === 'd' && selectedNode) {
        e.preventDefault();
        handleDuplicateNode(selectedNode);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedNode) {
        e.preventDefault();
        handleDeleteNode(selectedNode.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    const el = canvasRef.current;
    if (!open || !el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const next = Math.min(1.5, Math.max(0.35, zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
      setPan({ x: mx - ((mx - pan.x) / zoom) * next, y: my - ((my - pan.y) / zoom) * next });
      setZoom(next);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [open, zoom, pan]);

  const fitView = () => {
    const el = canvasRef.current;
    if (!el || !activeGraph?.nodes.length) return;
    const xs = activeGraph.nodes.map((n) => n.x);
    const ys = activeGraph.nodes.map((n) => n.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const w = Math.max(...xs) - minX + LOGIC_NODE_WIDTH;
    const h = Math.max(...ys) - minY + LOGIC_NODE_HEIGHT;
    const z = Math.max(0.35, Math.min(1, (el.clientWidth - 80) / w, (el.clientHeight - 120) / h));
    setZoom(z);
    setPan({ x: (el.clientWidth - w * z) / 2 - minX * z, y: 60 - minY * z });
  };

  if (!open) return null;

  const handleAddNode = (kind: LogicNodeKind) => {
    if (!activeGraph) return;
    const anchor = activeGraph.nodes.find((n) => n.id === selectedNodeId);
    let worldX = anchor ? anchor.x : Math.max(40, Math.round((-pan.x + 280) / zoom));
    let worldY = anchor
      ? anchor.y + LOGIC_NODE_HEIGHT + 52
      : Math.max(30, Math.round((-pan.y + 80) / zoom));
    let guard = 0;
    while (
      guard < 16 &&
      activeGraph.nodes.some(
        (n) =>
          Math.abs(n.x - worldX) < LOGIC_NODE_WIDTH - 24 &&
          Math.abs(n.y - worldY) < LOGIC_NODE_HEIGHT + 16
      )
    ) {
      worldX += 36;
      worldY += 44;
      guard++;
    }
    const node = createDefaultLogicNode(kind, worldX, worldY);
    updateActiveGraph((g) => ({ ...g, nodes: [...g.nodes, node] }));
    setSelectedNodeId(node.id);
  };

  const handleDeleteNode = (nodeId: string) => {
    updateActiveGraph((g) => ({
      ...g,
      nodes: g.nodes.filter((n) => n.id !== nodeId),
      edges: g.edges.filter((e) => e.fromNodeId !== nodeId && e.toNodeId !== nodeId),
    }));
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
  };

  const handleDuplicateNode = (node: LogicNodeDef) => {
    const copy: LogicNodeDef = {
      ...node,
      id: makeLogicId('ln'),
      x: node.x + 36,
      y: node.y + 36,
      config: { ...node.config },
    };
    updateActiveGraph((g) => ({ ...g, nodes: [...g.nodes, copy] }));
    setSelectedNodeId(copy.id);
  };

  const handleConnectTo = (targetNodeId: string) => {
    if (!connecting || !activeGraph) return;
    if (connecting.fromNodeId === targetNodeId) {
      setConnecting(null);
      return;
    }
    const exists = activeGraph.edges.some(
      (e) =>
        e.fromNodeId === connecting.fromNodeId &&
        e.fromPort === connecting.fromPort &&
        e.toNodeId === targetNodeId
    );
    if (!exists) {
      const nextEdge = {
        id: makeLogicId('le'),
        fromNodeId: connecting.fromNodeId,
        fromPort: connecting.fromPort,
        toNodeId: targetNodeId,
      };
      updateActiveGraph((g) => ({ ...g, edges: [...g.edges, nextEdge] }));
    }
    setConnecting(null);
    setMouseWorld(null);
  };

  const handleDeleteEdge = (edgeId: string) => {
    updateActiveGraph((g) => ({
      ...g,
      edges: g.edges.filter((e) => e.id !== edgeId),
    }));
  };

  const handleAddTemplate = (templateId: string) => {
    const tpl = LOGIC_TEMPLATES.find((t) => t.id === templateId) ?? LOGIC_TEMPLATES[0];
    const g = tpl.build();
    commitDraft([...draft, g]);
    setActiveGraphId(g.id);
    setSelectedNodeId(g.nodes[0]?.id ?? null);
    setPan({ x: 80, y: 24 });
    setZoom(1);
  };

  const handleAddEmptyGraph = () => {
    const g: LogicGraphDef = {
      id: makeLogicId('lg'),
      name: `Flujo ${draft.length + 1}`,
      enabled: true,
      nodes: [createDefaultLogicNode('event_npc_talk', 280, 50)],
      edges: [],
    };
    commitDraft([...draft, g]);
    setActiveGraphId(g.id);
    setSelectedNodeId(g.nodes[0].id);
    setPan({ x: 80, y: 24 });
    setZoom(1);
  };

  const handleDeleteGraph = () => {
    if (!activeGraph) return;
    const remaining = draft.filter((g) => g.id !== activeGraph.id);
    commitDraft(remaining);
    setActiveGraphId(remaining[0]?.id ?? null);
    setSelectedNodeId(remaining[0]?.nodes[0]?.id ?? null);
  };

  const updateSelectedConfig = (patch: Partial<LogicNodeConfig>) => {
    if (!selectedNode) return;
    updateActiveGraph(
      (g) => ({
        ...g,
        nodes: g.nodes.map((n) =>
          n.id === selectedNode.id ? { ...n, config: { ...n.config, ...patch } } : n
        ),
      }),
      `cfg-${selectedNode.id}-${Object.keys(patch).join()}`
    );
  };

  const matches = LOGIC_NODE_CATALOG.filter((c) =>
    `${c.title} ${c.shortDesc}`.toLowerCase().includes(query.trim().toLowerCase())
  );
  const eventItems = matches.filter((c) => c.category === 'event');
  const condItems = matches.filter((c) => c.category === 'condition');
  const actItems = matches.filter((c) => c.category === 'action');
  const startNodes = activeGraph?.nodes.filter((n) => n.kind.startsWith('event_')) ?? [];

  return (
    <div
      data-testid="logic-editor-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4"
    >
      <div className="w-full max-w-[1440px] h-[90vh] max-h-[880px] rounded-2xl border border-white/15 bg-[#0f131a] text-zinc-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Toolbar */}
        <header className="px-4 py-2.5 border-b border-white/10 bg-[#141923] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0">
              <Workflow className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white truncate">
                Editor visual de lógica
              </h2>
              <p className="text-[11px] text-zinc-400 truncate">
                Conectá bloques para crear misiones, puertas, llaves y diálogos sin programar.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Simulate path */}
            <div className="flex items-center gap-1 px-1.5 py-1 rounded-lg bg-zinc-900/90 border border-white/10">
              <button
                type="button"
                data-testid="logic-preview-toggle"
                onClick={() => setPreviewActive((v) => !v)}
                className={`px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
                  previewActive
                    ? 'bg-emerald-600 text-white'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                }`}
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{previewActive ? 'Simulando' : 'Probar flujo'}</span>
              </button>
              {previewActive && (
                <>
                  <select
                    data-testid="logic-preview-start"
                    value={simStartId ?? startNodes[0]?.id ?? ''}
                    onChange={(e) => setSimStartId(e.target.value)}
                    className="bg-zinc-800 rounded text-[11px] text-zinc-100 px-1 py-0.5 max-w-44"
                    aria-label="Evento que inicia la simulación"
                  >
                    {startNodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label || getLogicNodeDef(n.kind).title}
                      </option>
                    ))}
                  </select>
                  <span className="text-[10.5px] text-zinc-400 px-1">
                    Tocá una condición para cambiar SÍ / NO
                  </span>
                </>
              )}
            </div>

            <button type="button" data-testid="logic-undo-btn" onClick={undo} disabled={!past.length}
              title="Deshacer (Ctrl+Z)" aria-label="Deshacer"
              className="p-1.5 rounded-lg border border-white/15 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35">
              <Undo2 className="w-4 h-4" />
            </button>
            <button type="button" data-testid="logic-redo-btn" onClick={redo} disabled={!future.length}
              title="Rehacer (Ctrl+Y)" aria-label="Rehacer"
              className="p-1.5 rounded-lg border border-white/15 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35">
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              data-testid="logic-save-btn"
              onClick={save}
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
            >
              {dirty ? 'Guardar cambios' : 'Guardado'}
            </button>
            <button
              type="button"
              data-testid="logic-close-btn"
              onClick={requestClose}
              className="p-1.5 rounded-lg border border-white/15 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white"
              title="Cerrar (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {confirmClose && (
          <div role="alertdialog" aria-label="Cambios sin guardar"
            className="px-4 py-2 bg-amber-500/15 border-b border-amber-500/40 flex flex-wrap items-center gap-2 text-xs">
            <span className="mr-auto">Hay cambios sin guardar.</span>
            <button type="button" data-testid="logic-confirm-save" onClick={() => { save(); onClose(); }}
              className="px-2.5 py-1 rounded-lg bg-sky-600 font-semibold">Guardar y cerrar</button>
            <button type="button" data-testid="logic-confirm-discard" onClick={onClose}
              className="px-2.5 py-1 rounded-lg border border-rose-400/50 text-rose-200">Descartar cambios</button>
            <button type="button" onClick={() => setConfirmClose(false)}
              className="px-2.5 py-1 rounded-lg border border-white/20">Seguir editando</button>
          </div>
        )}

        {/* Flow Tabs & Templates Bar */}
        <div className="px-4 py-1.5 border-b border-white/10 bg-[#121620] flex items-center gap-2 overflow-x-auto shrink-0">
          {draft.map((g) => {
            const active = g.id === activeGraph?.id;
            return (
              <button
                key={g.id}
                type="button"
                data-testid={`logic-tab-${g.id}`}
                onClick={() => {
                  setActiveGraphId(g.id);
                  setSelectedNodeId(g.nodes[0]?.id ?? null);
                  setConnecting(null);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 border shrink-0 whitespace-nowrap transition-colors ${
                  active
                    ? 'border-sky-400/70 bg-sky-500/20 text-white'
                    : 'border-white/10 bg-zinc-900/70 hover:bg-zinc-800 text-zinc-400'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${g.enabled ? 'bg-emerald-400' : 'bg-zinc-600'}`}
                />
                <span>{g.name}</span>
              </button>
            );
          })}
          <button
            type="button"
            data-testid="logic-new-graph-btn"
            onClick={handleAddEmptyGraph}
            className="px-2 py-1 rounded-lg border border-dashed border-white/20 hover:border-sky-400 text-[11px] text-zinc-300 hover:text-white flex items-center gap-1 shrink-0 whitespace-nowrap"
          >
            <Plus className="w-3 h-3" />
            <span>Vacío</span>
          </button>
          {activeGraph && (
            <button
              type="button"
              data-testid="logic-duplicate-graph-btn"
              onClick={() => {
                const ids = new Map(activeGraph.nodes.map((n) => [n.id, makeLogicId('ln')]));
                const copy: LogicGraphDef = {
                  ...cloneLogicGraphs([activeGraph])[0],
                  id: makeLogicId('lg'),
                  name: `${activeGraph.name} (copia)`,
                };
                copy.nodes = copy.nodes.map((n) => ({ ...n, id: ids.get(n.id)! }));
                copy.edges = copy.edges.map((e) => ({
                  ...e,
                  id: makeLogicId('le'),
                  fromNodeId: ids.get(e.fromNodeId)!,
                  toNodeId: ids.get(e.toNodeId)!,
                }));
                commitDraft([...draft, copy]);
                setActiveGraphId(copy.id);
                setSelectedNodeId(null);
              }}
              className="px-2 py-1 rounded-lg border border-white/15 text-[11px] text-zinc-300 flex items-center gap-1 shrink-0"
            >
              <Copy className="w-3 h-3" />
              <span>Duplicar flujo</span>
            </button>
          )}

          <div className="h-4 w-px bg-white/10 mx-1 shrink-0" />
          <span className="text-[10.5px] text-zinc-500 shrink-0 whitespace-nowrap">
            Plantillas:
          </span>
          {LOGIC_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              data-testid={`logic-template-${tpl.id}`}
              onClick={() => handleAddTemplate(tpl.id)}
              title={tpl.description}
              className="px-2 py-1 rounded-lg border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-[11px] font-medium shrink-0 whitespace-nowrap transition-colors"
            >
              + {tpl.name}
            </button>
          ))}
        </div>

        {/* Main Workspace: Left Palette | Center Canvas | Right Inspector */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Left Palette */}
          <aside className="w-56 border-r border-white/10 bg-[#121620] p-2.5 overflow-y-auto shrink-0 space-y-3">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar bloque…"
              aria-label="Buscar bloque"
              className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs outline-none focus:border-sky-400"
            />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400 mb-1.5">
                1 · Eventos (Inicio)
              </div>
              <div className="space-y-1">
                {eventItems.map((item) => (
                  <button
                    key={item.kind}
                    type="button"
                    data-testid={`logic-add-${item.kind}`}
                    onClick={() => handleAddNode(item.kind)}
                    className={`w-full px-2 py-1.5 rounded-lg border text-left transition-colors ${getCategoryStyles('event').palette}`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                      <NodeIcon kind={item.kind} />
                      <span className="truncate">{item.title}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-400 mb-1.5">
                2 · Condiciones (SÍ / NO)
              </div>
              <div className="space-y-1">
                {condItems.map((item) => (
                  <button
                    key={item.kind}
                    type="button"
                    data-testid={`logic-add-${item.kind}`}
                    onClick={() => handleAddNode(item.kind)}
                    className={`w-full px-2 py-1.5 rounded-lg border text-left transition-colors ${getCategoryStyles('condition').palette}`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                      <NodeIcon kind={item.kind} />
                      <span className="truncate">{item.title}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400 mb-1.5">
                3 · Acciones
              </div>
              <div className="space-y-1">
                {actItems.map((item) => (
                  <button
                    key={item.kind}
                    type="button"
                    data-testid={`logic-add-${item.kind}`}
                    onClick={() => handleAddNode(item.kind)}
                    className={`w-full px-2 py-1.5 rounded-lg border text-left transition-colors ${getCategoryStyles('action').palette}`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                      <NodeIcon kind={item.kind} />
                      <span className="truncate">{item.title}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Center Blueprint Canvas */}
          <div
            ref={canvasRef}
            data-testid="logic-canvas"
            className="relative flex-1 overflow-hidden touch-none bg-[#0c1017] select-none cursor-grab active:cursor-grabbing"
            style={{
              backgroundImage:
                'radial-gradient(rgba(148, 163, 184, 0.22) 1px, transparent 1px)',
              backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
              backgroundPosition: `${pan.x}px ${pan.y}px`,
            }}
            onPointerDown={(e) => {
              if (!(e.target as Element).closest('button,input,label,[data-node],[data-edge]')) {
                setConnecting(null);
                setSelectedNodeId(null);
                setPanning({
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  origX: pan.x,
                  origY: pan.y,
                });
              }
            }}
          >
            {connecting && (
              <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3 py-1 rounded-full bg-sky-600/90 text-white text-[11px] font-semibold shadow-lg">
                Arrastrá o tocá otro bloque para conectar · Esc cancela
              </div>
            )}

            {/* Graph name + enable toggle floating badge */}
            {activeGraph && (
              <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5 px-2 py-1 rounded-xl bg-[#141923]/92 border border-white/10 shadow-lg">
                <input
                  type="text"
                  value={activeGraph.name}
                  onChange={(e) =>
                    updateActiveGraph((g) => ({ ...g, name: e.target.value }), `name-${activeGraph.id}`)
                  }
                  className="bg-transparent text-xs font-semibold text-white outline-none w-36"
                  aria-label="Nombre del flujo lógico"
                />
                <label className="inline-flex items-center gap-1 text-[10.5px] text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeGraph.enabled}
                    onChange={(e) =>
                      updateActiveGraph((g) => ({ ...g, enabled: e.target.checked }))
                    }
                    className="accent-emerald-500"
                  />
                  <span>Activo</span>
                </label>
                <button
                  type="button"
                  onClick={handleDeleteGraph}
                  className="p-1 rounded hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300"
                  title="Borrar este flujo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Zoom Controls */}
            <div className="absolute bottom-3 left-3 z-20 flex items-center gap-1 px-1.5 py-1 rounded-xl bg-[#141923]/92 border border-white/10 shadow-lg text-xs">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.35, +(z - 0.1).toFixed(2)))}
                className="p-1 rounded hover:bg-zinc-800 text-zinc-300"
                title="Alejar"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono-num text-[11px] w-10 text-center text-zinc-200">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}
                className="p-1 rounded hover:bg-zinc-800 text-zinc-300"
                title="Acercar"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={fitView}
                className="p-1 rounded hover:bg-zinc-800 text-zinc-300"
                title="Ver todo el flujo"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {!activeGraph ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 gap-3">
                <Workflow className="w-10 h-10 text-sky-400/70" />
                <div className="text-sm font-semibold text-zinc-200">
                  No hay flujos lógicos todavía
                </div>
                <p className="text-xs text-zinc-400 max-w-sm">
                  Elegí una plantilla arriba (por ejemplo «NPC + Llave + Puerta») o creá un flujo vacío para conectar bloques.
                </p>
                <button
                  type="button"
                  onClick={() => handleAddTemplate('npc_key_door')}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
                >
                  + Cargar ejemplo «NPC + Llave + Puerta»
                </button>
              </div>
            ) : (
              <div
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: '0 0',
                  width: 1600,
                  height: 1200,
                  position: 'relative',
                }}
              >
                {/* Connections SVG Layer */}
                <svg
                  className="pointer-events-none absolute inset-0 overflow-visible"
                  width={1600}
                  height={1200}
                >
                  <defs>
                    <marker
                      id="logic-arrow-out"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
                    </marker>
                    <marker
                      id="logic-arrow-yes"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
                    </marker>
                    <marker
                      id="logic-arrow-no"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#fb7185" />
                    </marker>
                  </defs>

                  {activeGraph.edges.map((edge) => {
                    const fromNode = activeGraph.nodes.find((n) => n.id === edge.fromNodeId);
                    const toNode = activeGraph.nodes.find((n) => n.id === edge.toNodeId);
                    if (!fromNode || !toNode) return null;
                    const a = getLogicPortAnchor(fromNode, edge.fromPort);
                    const b = getLogicPortAnchor(toNode, 'in');
                    const d = buildLogicEdgePath(a.x, a.y, b.x, b.y);
                    const stroke =
                      edge.fromPort === 'yes'
                        ? '#34d399'
                        : edge.fromPort === 'no'
                        ? '#fb7185'
                        : '#38bdf8';
                    const marker =
                      edge.fromPort === 'yes'
                        ? 'url(#logic-arrow-yes)'
                        : edge.fromPort === 'no'
                        ? 'url(#logic-arrow-no)'
                        : 'url(#logic-arrow-out)';
                    const highlighted = previewTrace.edgeIds.has(edge.id);
                    const hovered = hoveredEdgeId === edge.id;
                    const midX = (a.x + b.x) / 2;
                    const midY = (a.y + b.y) / 2;
                    return (
                      <g key={edge.id}>
                        <path
                          d={d}
                          fill="none"
                          stroke={stroke}
                          strokeOpacity={previewActive ? (highlighted ? 1 : 0.22) : hovered ? 1 : 0.8}
                          strokeWidth={highlighted || hovered ? 3.5 : 2.5}
                          markerEnd={marker}
                        />
                        {/* Hit area to delete wire on click */}
                        <path
                          d={d}
                          fill="none"
                          stroke="transparent"
                          strokeWidth={16}
                          className="pointer-events-auto cursor-pointer"
                          data-edge={edge.id}
                          onMouseEnter={() => setHoveredEdgeId(edge.id)}
                          onMouseLeave={() => setHoveredEdgeId(null)}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteEdge(edge.id);
                          }}
                        />
                        {hovered && (
                          <g
                            transform={`translate(${midX}, ${midY})`}
                            className="pointer-events-none"
                          >
                            <circle r={9} fill="#ef4444" stroke="#0c1017" strokeWidth={2} />
                            <text
                              textAnchor="middle"
                              dominantBaseline="central"
                              fill="#ffffff"
                              fontSize="11"
                              fontWeight="bold"
                            >
                              ×
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}

                  {/* Active connecting wire */}
                  {connecting && mouseWorld && (() => {
                    const fromNode = activeGraph.nodes.find(
                      (n) => n.id === connecting.fromNodeId
                    );
                    if (!fromNode) return null;
                    const a = getLogicPortAnchor(fromNode, connecting.fromPort);
                    const stroke =
                      connecting.fromPort === 'yes'
                        ? '#34d399'
                        : connecting.fromPort === 'no'
                        ? '#fb7185'
                        : '#38bdf8';
                    return (
                      <path
                        d={buildLogicEdgePath(a.x, a.y, mouseWorld.x, mouseWorld.y)}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={2.5}
                        strokeDasharray="6 4"
                      />
                    );
                  })()}
                </svg>

                {/* Node Cards Layer */}
                {activeGraph.nodes.map((node) => {
                  const def = getLogicNodeDef(node.kind);
                  const st = getCategoryStyles(def.category);
                  const isSelected = node.id === selectedNodeId;
                  const isLit = previewTrace.nodeIds.has(node.id);
                  const dimmed = previewActive && !isLit;
                  return (
                    <div
                      key={node.id}
                      data-testid={`logic-node-${node.id}`}
                      data-node={def.hasInput ? node.id : undefined}
                      title={warnings.get(node.id)}
                      style={{
                        left: node.x,
                        top: node.y,
                        width: LOGIC_NODE_WIDTH,
                        height: LOGIC_NODE_HEIGHT,
                      }}
                      className={`absolute rounded-xl border bg-[#151b26] shadow-xl flex flex-col transition-opacity cursor-pointer ${
                        isSelected
                          ? 'ring-2 ring-white border-white/80 z-20'
                          : isLit
                          ? 'ring-2 ring-emerald-400 border-emerald-400 z-10'
                          : `${st.border} z-10`
                      } ${dimmed ? 'opacity-35' : 'opacity-100'}`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        // En pantallas táctiles, soltar fuera del bloque de origen conecta
                        (e.target as Element).releasePointerCapture?.(e.pointerId);
                        if (previewActive && node.kind.startsWith('cond_')) {
                          setSimAnswers((a) => ({ ...a, [node.id]: a[node.id] === false }));
                        }
                        if (connecting && connecting.fromNodeId !== node.id && def.hasInput) {
                          handleConnectTo(node.id);
                          return;
                        }
                        setSelectedNodeId(node.id);
                        setDraggingNode({
                          id: node.id,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          origX: node.x,
                          origY: node.y,
                        });
                      }}
                    >
                      {/* Input Port */}
                      {def.hasInput && (
                        <button
                          type="button"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            if (connecting) handleConnectTo(node.id);
                          }}
                          title="Entrada"
                          className={`absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full border-2 bg-[#0f131a] transition-transform hover:scale-125 ${
                            connecting
                              ? 'border-white bg-sky-500 animate-pulse'
                              : 'border-zinc-400'
                          }`}
                        />
                      )}

                      {/* Header */}
                      <div
                        className={`px-2.5 py-1.5 rounded-t-[10px] border-b flex items-center gap-1.5 text-[11.5px] font-semibold ${st.header}`}
                      >
                        <NodeIcon kind={node.kind} />
                        <span className="truncate">{node.label || def.title}</span>
                        {warnings.has(node.id) && (
                          <AlertTriangle className="w-3.5 h-3.5 ml-auto shrink-0 text-amber-300" aria-label="Revisar bloque" />
                        )}
                        {previewActive && node.kind.startsWith('cond_') && (
                          <span className="ml-auto text-[10px]">{simAnswers[node.id] === false ? 'NO' : 'SÍ'}</span>
                        )}
                      </div>

                      {/* Body summary */}
                      <div className="flex-1 px-2.5 py-1.5 flex items-center justify-between gap-1 text-[10.5px] text-zinc-300">
                        <span className="truncate">
                          {getLogicNodeSummary(node, objectsById, keyframesById)}
                        </span>
                      </div>

                      {/* Output Ports */}
                      {def.outputs.length > 0 && (
                        <div className="relative h-0">
                          {def.outputs.map((port) => {
                            const leftPct =
                              port.id === 'yes'
                                ? '28%'
                                : port.id === 'no'
                                ? '72%'
                                : '50%';
                            const portColor =
                              port.id === 'yes'
                                ? 'border-emerald-400 bg-emerald-950 text-emerald-200 hover:bg-emerald-600'
                                : port.id === 'no'
                                ? 'border-rose-400 bg-rose-950 text-rose-200 hover:bg-rose-600'
                                : 'border-sky-400 bg-sky-950 text-sky-200 hover:bg-sky-600';
                            const isActiveSource =
                              connecting?.fromNodeId === node.id &&
                              connecting.fromPort === port.id;
                            return (
                              <button
                                key={port.id}
                                type="button"
                                data-testid={`logic-port-${node.id}-${port.id}`}
                                style={{ left: leftPct }}
                                onPointerDown={(e) => {
                                  e.stopPropagation();
                                  (e.target as Element).releasePointerCapture?.(e.pointerId);
                                  setConnecting({ fromNodeId: node.id, fromPort: port.id });
                                  setMouseWorld(screenToWorld(e.clientX, e.clientY));
                                }}
                                title={`Conectar salida «${port.label}»`}
                                className={`absolute -bottom-3 -translate-x-1/2 px-2 py-0.5 rounded-full border text-[9px] font-bold shadow transition-transform hover:scale-110 whitespace-nowrap ${portColor} ${
                                  isActiveSource ? 'ring-2 ring-white scale-110' : ''
                                }`}
                              >
                                {port.id === 'out' ? '↓' : port.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Inspector */}
          <aside className="w-72 border-l border-white/10 bg-[#121620] p-3 overflow-y-auto shrink-0">
            {!selectedNode ? (
              <div className="h-full flex flex-col items-center justify-center text-center gap-2 text-zinc-400">
                <GitBranch className="w-6 h-6 opacity-50" />
                <div className="text-xs font-medium text-zinc-300">
                  Elegí un bloque
                </div>
                <p className="text-[11px] leading-relaxed">
                  Tocá cualquier nodo para editar su objetivo, condición o mensaje.
                  Para conectar bloques, tocá el puerto inferior (↓, SÍ o NO) y luego el bloque destino.
                </p>
              </div>
            ) : (() => {
              const def = getLogicNodeDef(selectedNode.kind);
              const c = selectedNode.config;
              const st = getCategoryStyles(def.category);
              return (
                <div className="space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] border font-semibold mb-1 ${st.badge}`}
                      >
                        {def.category === 'event'
                          ? 'Evento'
                          : def.category === 'condition'
                          ? 'Condición'
                          : 'Acción'}
                      </span>
                      <div className="text-sm font-semibold text-white">
                        {def.title}
                      </div>
                      <div className="text-[10.5px] text-zinc-400">
                        {def.shortDesc}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleDuplicateNode(selectedNode)}
                        className="p-1.5 rounded-lg border border-white/10 bg-zinc-900 hover:bg-zinc-800 text-zinc-300"
                        title="Duplicar bloque"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        data-testid="logic-delete-node-btn"
                        onClick={() => handleDeleteNode(selectedNode.id)}
                        className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-950/30 hover:bg-rose-900/50 text-rose-300"
                        title="Borrar bloque"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {warnings.has(selectedNode.id) && (
                    <p className="flex gap-1.5 text-[11px] text-amber-200 bg-amber-500/10 rounded-lg p-2">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      {warnings.get(selectedNode.id)}
                    </p>
                  )}

                  <div>
                    <label className="block text-[10.5px] text-zinc-400 mb-1">
                      Etiqueta visible
                    </label>
                    <input
                      type="text"
                      value={selectedNode.label ?? ''}
                      placeholder={def.title}
                      onChange={(e) =>
                        updateActiveGraph((g) => ({
                          ...g,
                          nodes: g.nodes.map((n) =>
                            n.id === selectedNode.id
                              ? { ...n, label: e.target.value }
                              : n
                          ),
                        }), `label-${selectedNode.id}`)
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                    />
                  </div>

                  {/* Target NPC or scene object selector */}
                  {(selectedNode.kind === 'event_npc_talk' ||
                    selectedNode.kind === 'event_enter_zone' ||
                    selectedNode.kind === 'event_key_press' ||
                    selectedNode.kind === 'act_open_door' ||
                    selectedNode.kind === 'act_close_door' ||
                    selectedNode.kind === 'act_show_obj' ||
                    selectedNode.kind === 'act_hide_obj' ||
                    ['event_exit_zone', 'cond_is_unlocked', 'act_teleport', 'act_move_obj', 'act_unlock'].includes(
                      selectedNode.kind
                    )) && (
                    <div>
                      <label className="block text-[10.5px] text-zinc-400 mb-1">
                        {selectedNode.kind === 'event_npc_talk'
                          ? 'NPC objetivo'
                          : 'Objeto de la escena'}
                      </label>
                      <select
                        value={c.targetObjId || ''}
                        onChange={(e) =>
                          updateSelectedConfig({ targetObjId: e.target.value })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                      >
                        <option value="">
                          {selectedNode.kind === 'event_npc_talk'
                            ? 'Cualquier NPC'
                            : selectedNode.kind === 'act_open_door' ||
                              selectedNode.kind === 'act_close_door'
                            ? 'Auto (detectar «Puerta»)'
                            : 'Cualquiera / elegir…'}
                        </option>
                        {(selectedNode.kind === 'event_npc_talk'
                          ? npcObjects
                          : targetOptions
                        ).map((obj) => (
                          <option key={obj.id} value={obj.id}>
                            {obj.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Name input for key / item / quest / variable */}
                  {(selectedNode.kind === 'event_collect_item' ||
                    selectedNode.kind === 'cond_has_key' ||
                    selectedNode.kind === 'cond_has_item' ||
                    selectedNode.kind === 'cond_quest_done' ||
                    selectedNode.kind === 'cond_var_compare' ||
                    selectedNode.kind === 'act_give_quest' ||
                    selectedNode.kind === 'act_set_var') && (
                    <div>
                      <label className="block text-[10.5px] text-zinc-400 mb-1">
                        {selectedNode.kind === 'cond_has_key'
                          ? 'Nombre de la llave (opcional)'
                          : selectedNode.kind === 'act_give_quest' ||
                            selectedNode.kind === 'cond_quest_done'
                          ? 'Nombre de la misión'
                          : selectedNode.kind === 'cond_var_compare' ||
                            selectedNode.kind === 'act_set_var'
                          ? 'Variable'
                          : 'Nombre del ítem / llave'}
                      </label>
                      {variables.length > 0 &&
                      (selectedNode.kind === 'cond_var_compare' ||
                        selectedNode.kind === 'act_set_var') ? (
                        <select
                          value={c.targetName || variables[0].name}
                          onChange={(e) =>
                            updateSelectedConfig({ targetName: e.target.value })
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        >
                          {variables.map((v) => (
                            <option key={v.id} value={v.name}>
                              {v.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={c.targetName || ''}
                          placeholder={
                            selectedNode.kind === 'cond_has_key'
                              ? 'Ej: Llave dorada (vacío = cualquiera)'
                              : selectedNode.kind === 'act_give_quest'
                              ? 'Ej: Buscar llave'
                              : 'Ej: Llave, Gema…'
                          }
                          onChange={(e) =>
                            updateSelectedConfig({ targetName: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        />
                      )}
                    </div>
                  )}

                  {/* Quest goal kind */}
                  {selectedNode.kind === 'act_give_quest' && (
                    <div>
                      <label className="block text-[10.5px] text-zinc-400 mb-1">
                        Tipo de objetivo
                      </label>
                      <select
                        value={c.goalKind || 'keys'}
                        onChange={(e) =>
                          updateSelectedConfig({
                            goalKind: e.target.value as PlayQuestGoalKind,
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                      >
                        <option value="keys">Recoger llave(s)</option>
                        <option value="coins">Juntar monedas</option>
                        <option value="score">Alcanzar puntaje</option>
                        <option value="item">Obtener objeto</option>
                        <option value="manual">Manual / narrativa</option>
                      </select>
                    </div>
                  )}

                  {/* Operator */}
                  {(selectedNode.kind === 'cond_var_compare' ||
                    selectedNode.kind === 'act_set_var') && (
                    <div>
                      <label className="block text-[10.5px] text-zinc-400 mb-1">
                        Operación
                      </label>
                      <select
                        value={
                          c.op ||
                          (selectedNode.kind === 'act_set_var' ? 'add' : 'gte')
                        }
                        onChange={(e) =>
                          updateSelectedConfig({
                            op: e.target.value as LogicNodeConfig['op'],
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                      >
                        {selectedNode.kind === 'act_set_var' ? (
                          <>
                            <option value="add">Sumar (+=)</option>
                            <option value="set">Fijar valor (=)</option>
                          </>
                        ) : (
                          <>
                            <option value="gte">Mayor o igual (≥)</option>
                            <option value="eq">Igual (=)</option>
                            <option value="lte">Menor o igual (≤)</option>
                          </>
                        )}
                      </select>
                    </div>
                  )}

                  {/* Numeric value */}
                  {(selectedNode.kind === 'cond_score_gte' ||
                    selectedNode.kind === 'cond_coins_gte' ||
                    selectedNode.kind === 'cond_var_compare' ||
                    selectedNode.kind === 'cond_lives_gte' ||
                    selectedNode.kind === 'act_open_door' ||
                    selectedNode.kind === 'act_give_quest' ||
                    selectedNode.kind === 'act_reward' ||
                    selectedNode.kind === 'act_set_var') && (
                    <div>
                      <label className="block text-[10.5px] text-zinc-400 mb-1">
                        {selectedNode.kind === 'act_open_door'
                          ? 'Altura de apertura (m)'
                          : selectedNode.kind === 'act_reward'
                          ? 'Puntos de recompensa'
                          : selectedNode.kind === 'act_give_quest'
                          ? 'Cantidad meta'
                          : 'Valor'}
                      </label>
                      <input
                        type="number"
                        step={selectedNode.kind === 'act_open_door' ? 0.5 : 1}
                        value={c.value ?? 0}
                        onChange={(e) =>
                          updateSelectedConfig({ value: Number(e.target.value) || 0 })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white font-mono-num outline-none focus:border-sky-400"
                      />
                    </div>
                  )}

                  {/* Reward coins + optional key */}
                  {selectedNode.kind === 'act_reward' && (
                    <>
                      <div>
                        <label className="block text-[10.5px] text-zinc-400 mb-1">
                          Monedas extra
                        </label>
                        <input
                          type="number"
                          value={c.secondaryValue ?? 0}
                          onChange={(e) =>
                            updateSelectedConfig({
                              secondaryValue: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white font-mono-num outline-none focus:border-sky-400"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-zinc-400 mb-1">
                          Entregar llave (opcional)
                        </label>
                        <input
                          type="text"
                          value={c.giveKeyName || ''}
                          placeholder="Ej: Llave secreta"
                          onChange={(e) =>
                            updateSelectedConfig({ giveKeyName: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        />
                      </div>
                    </>
                  )}

                  {/* Message / description */}
                  {(selectedNode.kind === 'act_show_message' ||
                    selectedNode.kind === 'act_give_quest' ||
                    selectedNode.kind === 'act_finish_level') && (
                    <div>
                      <label className="block text-[10.5px] text-zinc-400 mb-1">
                        {selectedNode.kind === 'act_give_quest'
                          ? 'Descripción breve'
                          : 'Texto en pantalla'}
                      </label>
                      <textarea
                        rows={3}
                        value={c.text || ''}
                        onChange={(e) =>
                          updateSelectedConfig({ text: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400 resize-none"
                      />
                    </div>
                  )}

                  {/* Message tone */}
                  {selectedNode.kind === 'act_show_message' && (
                    <div>
                      <label className="block text-[10.5px] text-zinc-400 mb-1">
                        Estilo del aviso
                      </label>
                      <select
                        value={c.tone || 'info'}
                        onChange={(e) =>
                          updateSelectedConfig({
                            tone: e.target.value as LogicNodeConfig['tone'],
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                      >
                        <option value="info">Info (azul)</option>
                        <option value="success">Éxito (verde)</option>
                        <option value="warning">Aviso (ámbar)</option>
                        <option value="error">Alerta (rojo)</option>
                      </select>
                    </div>
                  )}

                  {/* Sound kind */}
                  {selectedNode.kind === 'act_play_sound' && (
                    <div>
                      <label className="block text-[10.5px] text-zinc-400 mb-1">
                        Efecto
                      </label>
                      <select
                        value={c.soundKind || 'score'}
                        onChange={(e) =>
                          updateSelectedConfig({
                            soundKind: e.target.value as LogicNodeConfig['soundKind'],
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                      >
                        <option value="score">Puntos / Logro</option>
                        <option value="coin">Moneda</option>
                        <option value="key">Llave</option>
                        <option value="message">Mensaje</option>
                        <option value="hurt">Alerta / Daño</option>
                        <option value="victory">Victoria</option>
                      </select>
                    </div>
                  )}

                  {/* Camera keyframe selector */}
                  {selectedNode.kind === 'act_view_keyframe' && (
                    <>
                      <div>
                        <label className="block text-[10.5px] text-zinc-400 mb-1">
                          Keyframe inicial
                        </label>
                        <select
                          data-testid="logic-keyframe-select"
                          value={c.targetName || ''}
                          onChange={(e) =>
                            updateSelectedConfig({ targetName: e.target.value })
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        >
                          <option value="">Desde el primero (auto)</option>
                          {keyframes.map((kf) => (
                            <option key={kf.id} value={kf.id}>
                              {kf.label || `Vista ${kf.id}`}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-zinc-400 mb-1">
                          Keyframe final
                        </label>
                        <select
                          data-testid="logic-keyframe-end-select"
                          value={c.endKeyframeId || ''}
                          onChange={(e) =>
                            updateSelectedConfig({ endKeyframeId: e.target.value })
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        >
                          <option value="">
                            {c.targetName
                              ? 'Solo el keyframe inicial'
                              : 'Hasta el último (auto)'}
                          </option>
                          {keyframes.map((kf) => (
                            <option key={kf.id} value={kf.id}>
                              {kf.label || `Vista ${kf.id}`}
                            </option>
                          ))}
                        </select>
                        {keyframes.length === 0 && (
                          <p className="mt-1 text-[10.5px] text-amber-300/90 leading-snug">
                            Todavía no guardaste keyframes. Crealos en «Keyframes de cámara» en el panel derecho del editor.
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-zinc-400 mb-1">
                          Duración por vista (segundos)
                        </label>
                        <input
                          type="number"
                          min={0.5}
                          max={20}
                          step={0.5}
                          value={c.value ?? 3}
                          onChange={(e) =>
                            updateSelectedConfig({
                              value: Math.max(0.5, Math.min(20, Number(e.target.value) || 3)),
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-zinc-400 mb-1">
                          Título opcional en pantalla
                        </label>
                        <input
                          type="text"
                          value={c.text || ''}
                          onChange={(e) =>
                            updateSelectedConfig({ text: e.target.value })
                          }
                          placeholder="Ej: Mirá la entrada secreta"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        />
                      </div>
                    </>
                  )}

                  {/* NPC Role blocks: Hint / Chase / Trade / Help */}
                  {(selectedNode.kind === 'act_npc_hint' ||
                    selectedNode.kind === 'act_npc_chase' ||
                    selectedNode.kind === 'act_npc_trade' ||
                    selectedNode.kind === 'act_npc_help') && (
                    <div>
                      <label className="block text-[10.5px] text-zinc-400 mb-1">
                        NPC destino
                      </label>
                      <select
                        value={c.targetObjId || ''}
                        onChange={(e) =>
                          updateSelectedConfig({ targetObjId: e.target.value })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                      >
                        <option value="">El mismo NPC del evento (auto)</option>
                        {objects
                          .filter((o) => o.npc?.enabled)
                          .map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.nombre}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}

                  {selectedNode.kind === 'act_npc_hint' && (
                    <div>
                      <label className="block text-[10.5px] text-zinc-400 mb-1">
                        Pista que dice el NPC
                      </label>
                      <textarea
                        rows={3}
                        value={c.text || ''}
                        onChange={(e) =>
                          updateSelectedConfig({ text: e.target.value })
                        }
                        placeholder="Ej: La llave está escondida detrás del árbol."
                        className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400 resize-none"
                      />
                    </div>
                  )}

                  {selectedNode.kind === 'act_npc_chase' && (
                    <>
                      <div>
                        <label className="block text-[10.5px] text-zinc-400 mb-1">
                          Comportamiento del NPC
                        </label>
                        <select
                          value={c.npcBehavior || 'chase'}
                          onChange={(e) =>
                            updateSelectedConfig({
                              npcBehavior: e.target.value as LogicNodeConfig['npcBehavior'],
                            })
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        >
                          <option value="chase">Perseguir al jugador</option>
                          <option value="follow">Acompañar / Ayudar (aliado)</option>
                          <option value="idle">Detenerse / Quedarse quieto</option>
                        </select>
                      </div>
                      {(c.npcBehavior || 'chase') !== 'idle' && (
                        <div>
                          <label className="block text-[10.5px] text-zinc-400 mb-1">
                            Velocidad (m/s)
                          </label>
                          <input
                            type="number"
                            min={0.5}
                            max={10}
                            step={0.2}
                            value={c.value ?? 2.6}
                            onChange={(e) =>
                              updateSelectedConfig({
                                value: Math.max(0.5, Math.min(10, Number(e.target.value) || 2.6)),
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                          />
                        </div>
                      )}
                      {(c.npcBehavior || 'chase') === 'chase' && (
                        <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={c.hurtOnTouch !== false}
                            onChange={(e) =>
                              updateSelectedConfig({ hurtOnTouch: e.target.checked })
                            }
                            className="accent-rose-500"
                          />
                          <span>Quitar 1 vida al atrapar</span>
                        </label>
                      )}
                      <div>
                        <label className="block text-[10.5px] text-zinc-400 mb-1">
                          Aviso opcional
                        </label>
                        <input
                          type="text"
                          value={c.text || ''}
                          onChange={(e) =>
                            updateSelectedConfig({ text: e.target.value })
                          }
                          placeholder="Ej: ¡Cuidado, te está persiguiendo!"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        />
                      </div>
                    </>
                  )}

                  {selectedNode.kind === 'act_npc_trade' && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10.5px] text-zinc-400 mb-1">
                            Pide
                          </label>
                          <select
                            value={c.paymentKind || 'coins'}
                            onChange={(e) =>
                              updateSelectedConfig({
                                paymentKind: e.target.value as LogicNodeConfig['paymentKind'],
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                          >
                            <option value="coins">Monedas</option>
                            <option value="points">Puntos</option>
                            <option value="item">Ítem</option>
                            <option value="var">Variable</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10.5px] text-zinc-400 mb-1">
                            Cantidad
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={c.value ?? 3}
                            onChange={(e) =>
                              updateSelectedConfig({
                                value: Math.max(1, Math.round(Number(e.target.value) || 1)),
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                          />
                        </div>
                      </div>
                      {(c.paymentKind === 'item' || c.paymentKind === 'var') && (
                        <div>
                          <label className="block text-[10.5px] text-zinc-400 mb-1">
                            {c.paymentKind === 'item' ? 'Nombre del ítem pedido' : 'Nombre de la variable'}
                          </label>
                          <input
                            type="text"
                            value={c.targetName || ''}
                            onChange={(e) =>
                              updateSelectedConfig({ targetName: e.target.value })
                            }
                            placeholder={c.paymentKind === 'item' ? 'Ej: Gema roja' : 'Ej: Energía'}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-[10.5px] text-zinc-400 mb-1">
                          Entrega llave (opcional)
                        </label>
                        <input
                          type="text"
                          value={c.giveKeyName || ''}
                          onChange={(e) =>
                            updateSelectedConfig({ giveKeyName: e.target.value })
                          }
                          placeholder="Ej: Llave del cofre"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-zinc-400 mb-1">
                          Puntos extra al cambiar
                        </label>
                        <input
                          type="number"
                          value={c.secondaryValue ?? 0}
                          onChange={(e) =>
                            updateSelectedConfig({
                              secondaryValue: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-zinc-400 mb-1">
                          Mensaje / pista entregada
                        </label>
                        <textarea
                          rows={2}
                          value={c.text || ''}
                          onChange={(e) =>
                            updateSelectedConfig({ text: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400 resize-none"
                        />
                      </div>
                    </>
                  )}

                  {selectedNode.kind === 'act_npc_help' && (
                    <>
                      <div>
                        <label className="block text-[10.5px] text-zinc-400 mb-1">
                          Vidas que cura
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={10}
                          value={c.value ?? 1}
                          onChange={(e) =>
                            updateSelectedConfig({
                              value: Math.max(0, Math.min(10, Math.round(Number(e.target.value) || 0))),
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={c.npcBehavior === 'follow'}
                          onChange={(e) =>
                            updateSelectedConfig({
                              npcBehavior: e.target.checked ? 'follow' : 'idle',
                            })
                          }
                          className="accent-emerald-500"
                        />
                        <span>Acompañar al jugador después</span>
                      </label>
                      <div>
                        <label className="block text-[10.5px] text-zinc-400 mb-1">
                          Mensaje de ayuda
                        </label>
                        <textarea
                          rows={3}
                          value={c.text || ''}
                          onChange={(e) =>
                            updateSelectedConfig({ text: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400 resize-none"
                        />
                      </div>
                    </>
                  )}

                  {(() => {
                    const field = 'w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400';
                    const lbl = 'block text-[10.5px] text-zinc-400 mb-1';
                    const kind = selectedNode.kind;
                    const num = (label: string, key: 'value' | 'moveX' | 'moveY' | 'moveZ', def: number, min?: number) => (
                      <label key={key} className="block">
                        <span className={lbl}>{label}</span>
                        <input type="number" step={0.5} min={min} className={field} value={c[key] ?? def}
                          onChange={(e) => updateSelectedConfig({ [key]: Number(e.target.value) || 0 })} />
                      </label>
                    );
                    const text = (label: string, key: 'targetName' | 'goalTargetName', ph: string) => (
                      <label className="block">
                        <span className={lbl}>{label}</span>
                        <input type="text" className={field} value={c[key] || ''} placeholder={ph}
                          onChange={(e) => updateSelectedConfig({ [key]: e.target.value })} />
                      </label>
                    );
                    if (kind === 'event_timer')
                      return (
                        <>
                          {num('Segundos', 'value', 10, 0.5)}
                          <label className="flex items-center gap-2">
                            <input type="checkbox" checked={!!c.repeat}
                              onChange={(e) => updateSelectedConfig({ repeat: e.target.checked })} />
                            <span>Repetir cada vez que pasa ese tiempo</span>
                          </label>
                        </>
                      );
                    if (kind === 'act_wait') return num('Segundos de espera', 'value', 2, 0.1);
                    if (kind === 'act_damage' || kind === 'act_heal') return num('Cantidad de vidas', 'value', 1, 1);
                    if (kind === 'event_quest_done' || kind === 'act_complete_quest')
                      return text('Nombre de la misión', 'targetName',
                        kind === 'event_quest_done' ? 'Vacío = cualquiera' : 'Vacío = la próxima pendiente');
                    if (kind === 'act_give_quest')
                      return text('Ítem o variable a conseguir (si corresponde)', 'goalTargetName', 'Ej: Gema');
                    if (kind === 'act_give_item')
                      return (
                        <>
                          {text('Nombre del objeto', 'targetName', 'Ej: Llave dorada')}
                          <label className="block">
                            <span className={lbl}>Tipo</span>
                            <select className={field} value={c.itemKind || 'key'}
                              onChange={(e) => updateSelectedConfig({ itemKind: e.target.value as LogicNodeConfig['itemKind'] })}>
                              <option value="key">Llave</option>
                              <option value="coin">Moneda</option>
                              <option value="gem">Gema</option>
                              <option value="custom">Objeto</option>
                            </select>
                          </label>
                          {num('Puntos que suma', 'value', 0)}
                        </>
                      );
                    if (kind === 'act_move_obj')
                      return (
                        <>
                          <div className="grid grid-cols-3 gap-1.5">
                            {num('X (m)', 'moveX', 0)}
                            {num('Y (m)', 'moveY', 0)}
                            {num('Altura (m)', 'moveZ', 2)}
                          </div>
                          <p className="text-[10.5px] text-zinc-400">
                            Con los tres en 0 usa la animación propia del objeto.
                          </p>
                          <label className="block">
                            <span className={lbl}>Al activarse</span>
                            <select className={field} value={c.moveOp || 'toggle'}
                              onChange={(e) => updateSelectedConfig({ moveOp: e.target.value as LogicNodeConfig['moveOp'] })}>
                              <option value="toggle">Ir y volver (alternar)</option>
                              <option value="activate">Ir al destino</option>
                              <option value="reverse">Volver al origen</option>
                              <option value="reset">Reiniciar posición</option>
                            </select>
                          </label>
                        </>
                      );
                    return null;
                  })()}

                  {/* Quick reset helper */}
                  <div className="pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveGraph((g) => ({
                          ...g,
                          edges: g.edges.filter(
                            (e) =>
                              e.fromNodeId !== selectedNode.id &&
                              e.toNodeId !== selectedNode.id
                          ),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-white/10 bg-zinc-900 hover:bg-zinc-800 text-[11px] text-zinc-300 flex items-center justify-center gap-1.5"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Quitar conexiones de este bloque</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </aside>
        </div>
      </div>
    </div>
  );
};

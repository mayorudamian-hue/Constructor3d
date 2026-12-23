import {
  Box,
  Check,
  Grid2x2,
  Hand,
  Maximize2,
  MousePointer2,
  RotateCcw,
  Scissors,
  Split,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { SHAPE_DEFS } from '../constants/shapes';
import type { SceneEngine } from '../engine/SceneEngine';
import type {
  SceneObject,
  ShapeType,
  TextureConfig,
  ThemeMode,
  Vec3,
  WorkspaceMode,
} from '../types/scene';
import { geomExt, geomPoly } from '../utils/geometry';
import { areaP, clamp, cruza, fmt, num, perimP, ptsDe } from '../utils/math';
import {
  buildGridCutsForPolygon,
  ensureCCW,
  mergeRemainingFaces,
  pointInPolygon,
  signedPolygonArea,
  splitPolygonByCuts,
  subdividePolygonEdges,
  type Vec2,
} from '../utils/polygonSplit';
import {
  computePolyhedronVolume,
  describeFaceFacing,
  dissolvePolyhedronVertices,
  ensurePlanarFaces,
  ensurePlanarFacesWithFaceIndex,
  mergeCoplanarFacePolygons,
  polyhedronFromBox,
  polyhedronFromCone,
  polyhedronFromCylinder,
  polyhedronFromExtruded,
  polyhedronFromObj,
  polyhedronFromPyramid,
  polyhedronFromSphere,
  polyhedronFromTriangularPrism,
  projectFaceTo2D,
  slicePolyhedronByCutsOnFace,
  splitPolyFaceEdge,
  subdividePolyFaceEdges,
  subdividePolyhedronFaces,
  type FaceBasis,
  type PolyhedronData,
  type Vec3Tuple,
} from '../utils/polyhedron';

interface VertexEditorModalProps {
  uid: number;
  engine: SceneEngine;
  theme: ThemeMode;
  workspaceMode: WorkspaceMode;
  onClose: () => void;
  onToast: (type: 'info' | 'success' | 'warning' | 'error', msg: string) => void;
}

interface InitialSnapshot {
  tipo: ShapeType;
  f0: ShapeType | null;
  sg: number;
  gi: number;
  inc: number;
  roll: number;
  mesh?: string;
  tex: TextureConfig | null;
  pts: [number, number][] | null;
  d: Vec3;
  p: Vec3;
  base: Vec3;
  exacto: boolean;
  geo: THREE.BufferGeometry | null;
}

type ToolMode = 'edit' | 'knife';

interface SnapTarget {
  pt: Vec2;
  kind: 'vertex' | 'midpoint' | 'edge' | 'free';
  label?: string;
}

interface DragMultiState {
  anchorIdx: number;
  anchorStart: Vec2;
  items: {
    idx: number;
    start: Vec2;
    vertIdx?: number;
    start3D?: Vec3Tuple;
  }[];
  startScreenX: number;
  startScreenY: number;
  moved: boolean;
  collapseToIdxOnClick: number | null;
}

const PART_COLORS = [
  '#38bdf8',
  '#34d399',
  '#fbbf24',
  '#a78bfa',
  '#fb7185',
  '#2dd4bf',
  '#818cf8',
  '#fb923c',
];

function distPointToSeg2D(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): { dist: number; t: number; proj: Vec2 } {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-12) {
    return { dist: Math.hypot(px - ax, py - ay), t: 0, proj: [ax, ay] };
  }
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
  const qx = ax + t * dx;
  const qy = ay + t * dy;
  return { dist: Math.hypot(px - qx, py - qy), t, proj: [qx, qy] };
}

function describeWorldDir(wVec: THREE.Vector3): {
  short: string;
  label: string;
  domAxis: 'X' | 'Y' | 'Z';
} {
  const ux = wVec.x;
  const uy = -wVec.z;
  const uz = wVec.y;
  const ax = Math.abs(ux);
  const ay = Math.abs(uy);
  const az = Math.abs(uz);

  if (ax >= ay && ax >= az) {
    const sign = ux >= 0 ? 1 : -1;
    const pure = ax > 0.92;
    return {
      short: sign > 0 ? '+X' : '-X',
      label: pure
        ? sign > 0
          ? 'Derecha (+X)'
          : 'Izquierda (-X)'
        : sign > 0
          ? 'hacia +X (inclinado)'
          : 'hacia -X (inclinado)',
      domAxis: 'X',
    };
  }
  if (ay >= ax && ay >= az) {
    const sign = uy >= 0 ? 1 : -1;
    const pure = ay > 0.92;
    return {
      short: sign > 0 ? '+Y' : '-Y',
      label: pure
        ? sign > 0
          ? 'Fondo (+Y)'
          : 'Frente (-Y)'
        : sign > 0
          ? 'hacia +Y (inclinado)'
          : 'hacia -Y (inclinado)',
      domAxis: 'Y',
    };
  }
  const sign = uz >= 0 ? 1 : -1;
  const pure = az > 0.92;
  return {
    short: sign > 0 ? '+Z' : '-Z',
    label: pure
      ? sign > 0
        ? 'Arriba (+Z)'
        : 'Abajo (-Z)'
      : sign > 0
        ? 'hacia +Z (inclinado)'
        : 'hacia -Z (inclinado)',
    domAxis: 'Z',
  };
}

function describeEditorAxes(
  o: Pick<SceneObject, 'gi' | 'inc' | 'roll'> | null,
  is2D: boolean,
  basis: FaceBasis | null
) {
  if (!o) {
    return {
      xLabel: 'Derecha (+X)',
      yLabel: is2D ? 'Arriba (+Y)' : 'Fondo (+Y)',
      nLabel: 'Arriba (+Z)',
      xShort: '+X',
      yShort: '+Y',
      planeTitle: is2D ? 'Plano 2D (X ; Y)' : 'Planta (X ; Y)',
    };
  }
  const euler = new THREE.Euler(
    (o.inc * Math.PI) / 180,
    (o.gi * Math.PI) / 180,
    ((o.roll || 0) * Math.PI) / 180,
    'YXZ'
  );
  const localU = basis ? basis.uAxis.clone() : new THREE.Vector3(1, 0, 0);
  const localV = basis ? basis.vAxis.clone() : new THREE.Vector3(0, 0, -1);
  const localN = basis ? basis.normal.clone() : new THREE.Vector3(0, 1, 0);

  const dx = describeWorldDir(localU.applyEuler(euler));
  const dy = describeWorldDir(localV.applyEuler(euler));
  const dn = describeWorldDir(localN.applyEuler(euler));

  let planeTitle = `Cara · ${dn.label}`;
  if (is2D) {
    planeTitle = 'Plano de figura 2D (X ; Y)';
  } else if (dn.domAxis === 'Z') {
    planeTitle = dn.short === '+Z' ? 'Planta / Cara superior' : 'Base / Cara inferior';
  } else if (dn.domAxis === 'Y') {
    planeTitle = dn.short === '-Y' ? 'Cara frontal (Frente)' : 'Cara posterior (Fondo)';
  } else {
    planeTitle = dn.short === '+X' ? 'Cara lateral derecha' : 'Cara lateral izquierda';
  }

  return {
    xLabel: dx.label,
    yLabel: dy.label,
    nLabel: dn.label,
    xShort: dx.short,
    yShort: dy.short,
    planeTitle,
  };
}

export const VertexEditorModal: React.FC<VertexEditorModalProps> = ({
  uid,
  engine,
  theme,
  workspaceMode,
  onClose,
  onToast,
}) => {
  const is2DMode = workspaceMode === '2d';
  const unitMul = is2DMode ? 100 : 1;
  const unitSuffix = is2DMode ? 'cm' : 'm';
  const areaSuffix = is2DMode ? 'cm²' : 'm²';

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const objRef = useRef<SceneObject | null>(null);
  const s0Ref = useRef<InitialSnapshot | null>(null);
  const vRef = useRef<Vec2[]>([]);
  const p0Ref = useRef<Vec3>({ x: 0, y: 0, z: 0 });
  const centerRef = useRef<Vec2>([0, 0]);
  const t0Ref = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const im0Ref = useRef<{ w: number; h: number } | null>(null);
  const vwRef = useRef<{ cx: number; cy: number; s: number }>({ cx: 0, cy: 0, s: 100 });
  const editedRef = useRef(false);
  const extractedCountRef = useRef(0);

  // 3D Polyhedron state (active when editing 3D Cubo, Extruido, or Malla)
  const polyRef = useRef<PolyhedronData | null>(null);
  const faceBasisRef = useRef<FaceBasis | null>(null);
  const polyDeformedRef = useRef(false);

  const dragMultiRef = useRef<DragMultiState | null>(null);
  const dragImgRef = useRef<{ ox: number; oy: number } | null>(null);
  const panRef = useRef<{ x: number; y: number; cx: number; cy: number; moved: boolean } | null>(
    null
  );
  const guidesRef = useRef<{
    vertices: Vec2[];
    edges: [Vec2, Vec2][];
  }>({ vertices: [], edges: [] });
  const activeSnapRef = useRef<{ pt: Vec2; kind: 'vertex' | 'edge' } | null>(null);
  const hoverEdgeRef = useRef<number | null>(null);
  const knifeStartRef = useRef<Vec2 | null>(null);
  const knifeHoverRef = useRef<SnapTarget | null>(null);
  const miniOrbitDragRef = useRef<{
    x: number;
    y: number;
    yaw: number;
    pitch: number;
    moved: boolean;
  } | null>(null);

  const [vertices, setVertices] = useState<Vec2[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([0]);
  const [selectedEdges, setSelectedEdges] = useState<number[]>([]);
  const [toolMode, setToolMode] = useState<ToolMode>('edit');
  const [faceSubdivCuts, setFaceSubdivCuts] = useState(1);
  const [subdivCount, setSubdivCount] = useState(2);
  const [cuts, setCuts] = useState<[Vec2, Vec2][]>([]);
  const [hasKnifeStart, setHasKnifeStart] = useState(false);
  const [gridCols, setGridCols] = useState(2);
  const [gridRows, setGridRows] = useState(2);
  const [rawSelectedPartIdx, setSelectedPartIdx] = useState(0);
  const [distinctColors, setDistinctColors] = useState(true);
  const [hasExtracted, setHasExtracted] = useState(false);

  const [isSolid3D, setIsSolid3D] = useState(false);
  const [activeFaceIdx, setActiveFaceIdx] = useState(0);
  const [polyVersion, setPolyVersion] = useState(0);
  const [miniOrbit, setMiniOrbit] = useState({ yaw: -0.62, pitch: 0.42 });

  const [snap, setSnap] = useState(() => (workspaceMode === '2d' ? 0.005 : 0.1));
  const [moveImg, setMoveImg] = useState(false);
  const [imgScaleInput, setImgScaleInput] = useState('100');
  const [hasImageTex, setHasImageTex] = useState(false);
  const [coordInputs, setCoordInputs] = useState<[string, string][]>([]);
  const [focusedCell, setFocusedCell] = useState<string | null>(null);
  const [snapToGuides, setSnapToGuides] = useState(true);

  const snapRef = useRef(snap);
  snapRef.current = snap;
  const snapToGuidesRef = useRef(snapToGuides);
  snapToGuidesRef.current = snapToGuides;
  const moveImgRef = useRef(moveImg);
  moveImgRef.current = moveImg;
  const toolModeRef = useRef(toolMode);
  toolModeRef.current = toolMode;
  const selectedIndicesRef = useRef(selectedIndices);
  selectedIndicesRef.current = selectedIndices;
  const selectedEdgesRef = useRef(selectedEdges);
  selectedEdgesRef.current = selectedEdges;
  const cutsRef = useRef(cuts);
  cutsRef.current = cuts;
  const selectedPartIdxRef = useRef(0);
  const activeFaceIdxRef = useRef(activeFaceIdx);
  activeFaceIdxRef.current = activeFaceIdx;
  const isSolid3DRef = useRef(isSolid3D);
  isSolid3DRef.current = isSolid3D;

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;
  const is2DModeRef = useRef(is2DMode);
  is2DModeRef.current = is2DMode;
  const unitMulRef = useRef(unitMul);
  unitMulRef.current = unitMul;

  const splitParts = useMemo(() => {
    if (!cuts.length || vertices.length < 3) return [];
    return splitPolygonByCuts(vertices, cuts);
  }, [vertices, cuts]);

  const splitPartsRef = useRef(splitParts);
  splitPartsRef.current = splitParts;

  const use3DBisect = useMemo(() => {
    if (!isSolid3D || !polyRef.current) return false;
    const o = objRef.current;
    return (
      activeFaceIdx >= 1 ||
      polyDeformedRef.current ||
      o?.tipo === 'Malla' ||
      o?.tipo === 'Pirámide' ||
      o?.tipo === 'Cono' ||
      o?.tipo === 'Esfera'
    );
  }, [isSolid3D, activeFaceIdx, polyVersion]);

  const slicedSolids = useMemo(() => {
    if (!use3DBisect || !cuts.length || !polyRef.current) return [];
    const res = slicePolyhedronByCutsOnFace(polyRef.current, activeFaceIdx, cuts);
    return res.length >= 2 ? res : [];
  }, [use3DBisect, cuts, activeFaceIdx, polyVersion]);

  const activePartCount = use3DBisect ? slicedSolids.length : splitParts.length;
  const selectedPartIdx =
    activePartCount > 0 && rawSelectedPartIdx >= activePartCount
      ? 0
      : rawSelectedPartIdx;
  selectedPartIdxRef.current = selectedPartIdx;

  const canExtractSelected = useMemo(() => {
    if (use3DBisect) return slicedSolids.length >= 2;
    if (splitParts.length < 2) return false;
    return mergeRemainingFaces(splitParts, selectedPartIdx) !== null;
  }, [use3DBisect, slicedSolids.length, splitParts, selectedPartIdx]);

  const syncCoordInputs = useCallback((v: Vec2[], activeKey: string | null) => {
    const mul = unitMulRef.current;
    setCoordInputs((prev) =>
      v.map((pt, i) => [
        activeKey === `${i}-0` ? prev[i]?.[0] ?? fmt(pt[0] * mul) : fmt(pt[0] * mul),
        activeKey === `${i}-1` ? prev[i]?.[1] ?? fmt(pt[1] * mul) : fmt(pt[1] * mul),
      ])
    );
  }, []);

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
    const v = vRef.current;
    const mul = unitMulRef.current;
    const st =
      [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 50].find(
        (q) => q * s >= 28
      ) || 100;
    const isDark = theme === 'dark';

    // Grid
    g.lineWidth = 1;
    g.font = '10px system-ui';
    for (let k = Math.ceil((cx - W / 2 / s) / st); k * st <= cx + W / 2 / s; k++) {
      const px = Math.round(X(k * st)) + 0.5;
      g.strokeStyle = k ? (isDark ? '#27272a' : '#cbd5e1') : isDark ? '#71717a' : '#64748b';
      g.beginPath();
      g.moveTo(px, 0);
      g.lineTo(px, H);
      g.stroke();
      if (k) {
        g.fillStyle = isDark ? '#71717a' : '#64748b';
        g.fillText(fmt(k * st * mul), px + 2, H - 3);
      }
    }
    for (let k = Math.ceil((cy - H / 2 / s) / st); k * st <= cy + H / 2 / s; k++) {
      const py = Math.round(Y(k * st)) + 0.5;
      g.strokeStyle = k ? (isDark ? '#27272a' : '#cbd5e1') : isDark ? '#71717a' : '#64748b';
      g.beginPath();
      g.moveTo(0, py);
      g.lineTo(W, py);
      g.stroke();
      if (k) {
        g.fillStyle = isDark ? '#71717a' : '#64748b';
        g.fillText(fmt(k * st * mul), 3, py - 2);
      }
    }

    // Scene snap guides (for flat / cap view)
    if (
      (!isSolid3DRef.current || activeFaceIdxRef.current === 0) &&
      (guidesRef.current.edges.length || guidesRef.current.vertices.length)
    ) {
      g.save();
      g.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(2, 132, 199, 0.35)';
      g.lineWidth = 1.25;
      g.setLineDash([4, 4]);
      guidesRef.current.edges.forEach(([a, b]) => {
        g.beginPath();
        g.moveTo(X(a[0]), Y(a[1]));
        g.lineTo(X(b[0]), Y(b[1]));
        g.stroke();
      });
      g.setLineDash([]);
      g.fillStyle = isDark ? 'rgba(250, 204, 21, 0.55)' : 'rgba(217, 119, 6, 0.6)';
      guidesRef.current.vertices.forEach(([vx, vy]) => {
        g.beginPath();
        g.arc(X(vx), Y(vy), 3.5, 0, Math.PI * 2);
        g.fill();
      });
      g.restore();
    }

    // Face polygon
    if (v.length >= 3) {
      g.beginPath();
      v.forEach((a, i) => (i ? g.lineTo(X(a[0]), Y(a[1])) : g.moveTo(X(a[0]), Y(a[1]))));
      g.closePath();

      const t = o.tex;
      const L =
        t && t.k === 'img' && t0Ref.current && !isSolid3DRef.current
          ? engine.imgLib[t.img]
          : null;
      const imgOk = !!(L && L.el.complete && L.el.naturalWidth);
      const mesh = o.inner as THREE.Mesh;
      const mp =
        !isSolid3DRef.current &&
        t &&
        t.k === 'pat' &&
        o.tx &&
        mesh.isMesh &&
        !Array.isArray(mesh.material)
          ? (mesh.material as THREE.MeshStandardMaterial).map
          : null;

      if (imgOk && t0Ref.current && L) {
        const a = t0Ref.current;
        const dib = () =>
          g.drawImage(L.el, X(a.x - a.w / 2), Y(a.y + a.h / 2), a.w * s, a.h * s);
        g.save();
        g.globalAlpha = 0.4;
        dib();
        g.restore();
        g.save();
        g.clip();
        dib();
        g.restore();
        g.save();
        g.strokeStyle = '#facc15';
        g.setLineDash([5, 4]);
        g.lineWidth = 1;
        g.strokeRect(X(a.x - a.w / 2), Y(a.y + a.h / 2), a.w * s, a.h * s);
        g.restore();
      } else if (mp && mp.image) {
        g.save();
        g.clip();
        g.drawImage(
          mp.image as CanvasImageSource,
          X(centerRef.current[0] - o.d.x / 2),
          Y(centerRef.current[1] + o.d.y / 2),
          o.d.x * s,
          o.d.y * s
        );
        g.restore();
      } else if (splitPartsRef.current.length < 2) {
        g.fillStyle = `${o.co}55`;
        g.fill();
      }

      // Preview sub-polygons when split
      const parts = splitPartsRef.current;
      if (parts.length >= 2) {
        parts.forEach((part, pIdx) => {
          const col = PART_COLORS[pIdx % PART_COLORS.length];
          const isChosen = pIdx === selectedPartIdxRef.current;
          g.save();
          g.beginPath();
          part.forEach((pt, j) => (j ? g.lineTo(X(pt[0]), Y(pt[1])) : g.moveTo(X(pt[0]), Y(pt[1]))));
          g.closePath();
          g.fillStyle = isChosen ? `${col}68` : `${col}32`;
          g.fill();
          if (isChosen) {
            g.lineWidth = 2.5;
            g.strokeStyle = '#facc15';
            g.stroke();
          }
          let cxP = 0;
          let cyP = 0;
          for (const pt of part) {
            cxP += pt[0];
            cyP += pt[1];
          }
          cxP /= part.length;
          cyP /= part.length;
          const lx = X(cxP);
          const ly = Y(cyP);
          g.font = 'bold 12px system-ui';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          const tag = `P${pIdx + 1}`;
          g.lineWidth = 3;
          g.strokeStyle = isDark ? 'rgba(9,9,11,0.85)' : 'rgba(255,255,255,0.9)';
          g.strokeText(tag, lx, ly);
          g.fillStyle = isChosen ? '#facc15' : isDark ? '#fafafa' : '#0f172a';
          g.fillText(tag, lx, ly);
          g.restore();
        });
      }

      // Main outline
      g.beginPath();
      v.forEach((a, i) => (i ? g.lineTo(X(a[0]), Y(a[1])) : g.moveTo(X(a[0]), Y(a[1]))));
      g.closePath();
      g.lineWidth = 2;
      g.strokeStyle = cruza(v) ? '#f87171' : isDark ? '#e4e4e7' : '#1e293b';
      g.stroke();

      // Selected & hovered edges highlight
      const selEdges = new Set(selectedEdgesRef.current);
      v.forEach((a, i) => {
        const b = v[(i + 1) % v.length];
        const isSelE = selEdges.has(i);
        const isHovE = hoverEdgeRef.current === i && toolModeRef.current === 'edit';
        if (isSelE || isHovE) {
          g.save();
          g.beginPath();
          g.moveTo(X(a[0]), Y(a[1]));
          g.lineTo(X(b[0]), Y(b[1]));
          g.strokeStyle = isSelE ? '#f59e0b' : '#38bdf8';
          g.lineWidth = isSelE ? 4.5 : 3;
          g.stroke();
          if (isSelE) {
            const mx = X((a[0] + b[0]) / 2);
            const my = Y((a[1] + b[1]) / 2);
            g.font = 'bold 10px system-ui';
            g.fillStyle = '#fbbf24';
            g.fillText(`L${i + 1}`, mx + 6, my - 6);
          }
          g.restore();
        }
      });

      // Cut segments overlay
      if (cutsRef.current.length > 0) {
        g.save();
        g.strokeStyle = '#f43f5e';
        g.lineWidth = 2;
        g.setLineDash([6, 4]);
        for (const [ca, cb] of cutsRef.current) {
          g.beginPath();
          g.moveTo(X(ca[0]), Y(ca[1]));
          g.lineTo(X(cb[0]), Y(cb[1]));
          g.stroke();
        }
        g.setLineDash([]);
        for (const [ca, cb] of cutsRef.current) {
          for (const ep of [ca, cb]) {
            g.beginPath();
            g.arc(X(ep[0]), Y(ep[1]), 3.5, 0, Math.PI * 2);
            g.fillStyle = '#f43f5e';
            g.fill();
          }
        }
        g.restore();
      }

      // Live knife segment preview
      if (toolModeRef.current === 'knife' && knifeStartRef.current) {
        const startPt = knifeStartRef.current;
        const endPt = knifeHoverRef.current?.pt || startPt;
        g.save();
        g.strokeStyle = '#fb7185';
        g.lineWidth = 2;
        g.setLineDash([4, 4]);
        g.beginPath();
        g.moveTo(X(startPt[0]), Y(startPt[1]));
        g.lineTo(X(endPt[0]), Y(endPt[1]));
        g.stroke();
        g.setLineDash([]);
        g.beginPath();
        g.arc(X(startPt[0]), Y(startPt[1]), 6, 0, Math.PI * 2);
        g.fillStyle = '#f43f5e';
        g.fill();
        g.lineWidth = 1.5;
        g.strokeStyle = '#ffffff';
        g.stroke();
        g.restore();
      }

      // Midpoint insertion diamonds
      if (toolModeRef.current === 'edit') {
        v.forEach((a, i) => {
          const b = v[(i + 1) % v.length];
          g.save();
          g.translate(X((a[0] + b[0]) / 2), Y((a[1] + b[1]) / 2));
          g.rotate(Math.PI / 4);
          g.fillStyle = '#0e7490';
          g.strokeStyle = '#22d3ee';
          g.lineWidth = 1.5;
          g.fillRect(-3.5, -3.5, 7, 7);
          g.strokeRect(-3.5, -3.5, 7, 7);
          g.restore();
        });
      }

      // Vertices / Nodes
      const selSet = new Set(selectedIndicesRef.current);
      v.forEach((a, i) => {
        const px = X(a[0]);
        const py = Y(a[1]);
        const isSel = selSet.has(i);
        g.beginPath();
        g.arc(px, py, isSel ? 7.5 : 6, 0, Math.PI * 2);
        g.fillStyle = isSel ? '#facc15' : '#38bdf8';
        g.fill();
        g.lineWidth = 1.5;
        g.strokeStyle = '#18181b';
        g.stroke();
        g.fillStyle = isDark ? '#fafafa' : '#0f172a';
        g.font = 'bold 11px system-ui';
        g.fillText(String(i + 1), px + 9, py - 9);
      });

      // Knife hover reticle
      if (toolModeRef.current === 'knife' && knifeHoverRef.current) {
        const kh = knifeHoverRef.current;
        const kx = X(kh.pt[0]);
        const ky = Y(kh.pt[1]);
        g.save();
        g.beginPath();
        g.arc(kx, ky, 9, 0, Math.PI * 2);
        g.strokeStyle =
          kh.kind === 'vertex'
            ? '#facc15'
            : kh.kind === 'midpoint'
              ? '#22d3ee'
              : kh.kind === 'edge'
                ? '#fb7185'
                : '#94a3b8';
        g.lineWidth = 2;
        g.stroke();
        g.restore();
      }

      if (activeSnapRef.current) {
        const sx = X(activeSnapRef.current.pt[0]);
        const sy = Y(activeSnapRef.current.pt[1]);
        g.save();
        g.beginPath();
        g.arc(sx, sy, 11, 0, Math.PI * 2);
        g.strokeStyle =
          activeSnapRef.current.kind === 'vertex' ? '#facc15' : '#22d3ee';
        g.lineWidth = 2;
        g.stroke();
        g.restore();
      }
    }

    const axisDesc = describeEditorAxes(o, is2DModeRef.current, faceBasisRef.current);

    // Directional axis arrows from (0, 0)
    const ox = X(0);
    const oy = Y(0);
    if (ox > -60 && ox < W + 60 && oy > -60 && oy < H + 60) {
      g.save();
      const drawArrow = (
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        color: string,
        label: string,
        lxOff: number,
        lyOff: number
      ) => {
        g.strokeStyle = color;
        g.fillStyle = color;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.stroke();
        const ang = Math.atan2(y2 - y1, x2 - x1);
        g.beginPath();
        g.moveTo(x2, y2);
        g.lineTo(x2 - 7 * Math.cos(ang - 0.4), y2 - 7 * Math.sin(ang - 0.4));
        g.lineTo(x2 - 7 * Math.cos(ang + 0.4), y2 - 7 * Math.sin(ang + 0.4));
        g.closePath();
        g.fill();
        g.font = 'bold 10px system-ui';
        g.fillText(label, x2 + lxOff, y2 + lyOff);
      };
      drawArrow(ox, oy, ox + 36, oy, '#ef4444', `x (${axisDesc.xShort})`, 4, 3);
      drawArrow(ox, oy, ox, oy - 36, '#22c55e', `y (${axisDesc.yShort})`, 5, 3);
      g.restore();
    }

    g.fillStyle = isDark ? '#a1a1aa' : '#475569';
    g.font = '11px system-ui';
    g.fillText(
      `${axisDesc.planeTitle} · cuadrícula ${fmt(st * mul)} ${is2DModeRef.current ? 'cm' : 'm'} · ${
        toolModeRef.current === 'knife'
          ? 'Modo cuchillo: marcá 2 puntos para cortar'
          : 'Ctrl/Mayús+clic: elegir varios nodos · clic en lado: elegir arista'
      }`,
      8,
      15
    );
  }, [engine, theme]);

  const edTexSync = useCallback(() => {
    const o = objRef.current;
    const a = t0Ref.current;
    if (!o || !o.tex || !a) return;
    o.tex.ix = a.x - centerRef.current[0];
    o.tex.iy = a.y - centerRef.current[1];
    if (o.tex.k === 'img') {
      o.tex.iw = a.w;
      o.tex.ih = a.h;
    }
    editedRef.current = true;
  }, []);

  const fitView = useCallback(() => {
    const c = canvasRef.current;
    const v = vRef.current;
    if (!c || !v.length) return;
    const W = c.clientWidth || 500;
    const H = c.clientHeight || 380;
    const xs = v.map((a) => a[0]);
    const ys = v.map((a) => a[1]);
    const a = Math.min(...xs);
    const b = Math.max(...xs);
    const d = Math.min(...ys);
    const e = Math.max(...ys);
    const minSpan = is2DModeRef.current ? 0.01 : 0.2;
    const w = Math.max(b - a, minSpan);
    const h = Math.max(e - d, minSpan);
    vwRef.current = {
      cx: (a + b) / 2,
      cy: (d + e) / 2,
      s: clamp(Math.min(W / (w * 1.65), H / (h * 1.65)), 4, 25000),
    };
    draw();
  }, [draw]);

  const fitViewRef = useRef(fitView);
  fitViewRef.current = fitView;

  const zoom = useCallback(
    (k: number, px?: number, py?: number) => {
      const c = canvasRef.current;
      const oldS = vwRef.current.s;
      const newS = clamp(oldS * k, 4, 25000);
      if (c && px !== undefined && py !== undefined) {
        const W = c.clientWidth;
        const H = c.clientHeight;
        const mx = vwRef.current.cx + (px - W / 2) / oldS;
        const my = vwRef.current.cy - (py - H / 2) / oldS;
        vwRef.current.cx = mx - (px - W / 2) / newS;
        vwRef.current.cy = my + (py - H / 2) / newS;
      }
      vwRef.current.s = newS;
      draw();
    },
    [draw]
  );

  // Sync flat/extruded prism edits (used for 2D shapes and un-deformed Top cap of Extruido/Cubo)
  const applyExtrudedCapToEngine = useCallback(() => {
    const o = objRef.current;
    const v = vRef.current;
    if (!o || v.length < 3) return;
    const xs = v.map((a) => a[0]);
    const ys = v.map((a) => a[1]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.min(...ys);
    const y1 = Math.max(...ys);
    const minDim = is2DModeRef.current ? 0.0005 : 0.001;
    const w = Math.max(x1 - x0, minDim);
    const h = Math.max(y1 - y0, minDim);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const pts: [number, number][] = v.map((a) => [(a[0] - cx) / w, (a[1] - cy) / h]);
    const t = new THREE.Vector3(cx, 0, -cy).applyEuler(
      new THREE.Euler(
        (o.inc * Math.PI) / 180,
        (o.gi * Math.PI) / 180,
        ((o.roll || 0) * Math.PI) / 180,
        'YXZ'
      )
    );

    if (
      o.tipo === 'Cubo' ||
      o.tipo === 'Prisma triangular' ||
      o.tipo === 'Cilindro'
    ) {
      o.f0 =
        o.tipo === 'Prisma triangular'
          ? 'Triángulo'
          : o.tipo === 'Cilindro'
            ? 'Círculo'
            : 'Rectángulo';
      o.tipo = 'Extruido';
      o.sg = o.sg || 1;
      engine.swapModalMaterial(o, 'Extruido');
    }

    let geo: THREE.BufferGeometry;
    try {
      geo = o.tipo === 'Extruido' ? geomExt(pts, o.sg || 1) : geomPoly(pts);
    } catch {
      onToastRef.current(
        'error',
        'No se pudo actualizar la figura. Revisá que los vértices formen un contorno válido.'
      );
      return;
    }

    const mesh = o.inner as THREE.Mesh;
    if (s0Ref.current && mesh.geometry !== s0Ref.current.geo) {
      mesh.geometry.dispose();
    }
    mesh.geometry = geo;
    engine.invalidateBoxGeomCache(o, s0Ref.current?.geo ?? undefined);
    o.pts = pts;
    o.d.x = w;
    o.d.y = h;
    o.exacto = false;
    o.p.x = p0Ref.current.x + t.x;
    o.p.y = p0Ref.current.y - t.z;
    o.p.z = p0Ref.current.z + t.y;
    centerRef.current = [cx, cy];

    // Keep polyRef synchronized in p0Ref meter-space if in 3D solid mode
    if (isSolid3DRef.current && o.tipo === 'Extruido') {
      const pLocal = polyhedronFromExtruded(pts, w, h, o.d.z, o.sg || 1);
      pLocal.verts.forEach((vt) => {
        vt[0] = +(vt[0] + cx).toFixed(6);
        vt[2] = +(vt[2] - cy).toFixed(6);
      });
      polyRef.current = pLocal;
      setPolyVersion((pv) => pv + 1);
    }

    edTexSync();
    editedRef.current = true;
    engine.ap(o);
    engine.notifyEditorChanged();
  }, [edTexSync, engine]);

  // Apply 3D polyhedron edits (used for lateral faces, deformed solids, or Malla)
  const applyPolyhedronChanges = useCallback(() => {
    const o = objRef.current;
    const poly = polyRef.current;
    if (!o || !poly) return;
    polyDeformedRef.current = true;
    editedRef.current = true;
    engine.applyPolyhedronToObject(uid, p0Ref.current, poly, {
      preserveGeo: s0Ref.current?.geo,
    });
    setPolyVersion((pv) => pv + 1);
  }, [engine, uid]);

  const loadFaceInto2D = useCallback(
    (faceIdx: number, fit = true) => {
      const poly = polyRef.current;
      if (!poly || faceIdx < 0 || faceIdx >= poly.faces.length) return;
      const { pts2d, basis } = projectFaceTo2D(poly, faceIdx);
      faceBasisRef.current = basis;
      vRef.current = pts2d;
      activeFaceIdxRef.current = faceIdx;
      setActiveFaceIdx(faceIdx);
      setVertices(pts2d.map((p) => [...p] as Vec2));
      setSelectedIndices([0]);
      selectedIndicesRef.current = [0];
      setSelectedEdges([]);
      selectedEdgesRef.current = [];
      setCuts([]);
      knifeStartRef.current = null;
      setHasKnifeStart(false);
      syncCoordInputs(pts2d, null);
      if (fit) fitViewRef.current();
      else draw();
    },
    [draw, syncCoordInputs]
  );

  const handleSelectFace = useCallback(
    (faceIdx: number) => {
      if (!polyRef.current) return;
      if (faceIdx < 0 || faceIdx >= polyRef.current.faces.length) return;
      let targetIdx = faceIdx;
      if (polyDeformedRef.current) {
        const mapped = ensurePlanarFacesWithFaceIndex(polyRef.current, faceIdx);
        polyRef.current = mapped.poly;
        targetIdx = mapped.faceIdx;
        setPolyVersion((pv) => pv + 1);
      }
      loadFaceInto2D(targetIdx, true);
    },
    [loadFaceInto2D]
  );

  const syncCoordInputsRef = useRef(syncCoordInputs);
  syncCoordInputsRef.current = syncCoordInputs;

  useEffect(() => {
    const o = engine.getObjectByUid(uid);
    if (!o || o.tipo === 'Punto' || o.tipo === 'Segmento') {
      onCloseRef.current();
      return;
    }

    const solidMode = !is2DModeRef.current && !SHAPE_DEFS[o.tipo]?.is2D;

    let initialPoly: PolyhedronData | null = null;
    let initialFaceIdx = 0;
    if (solidMode) {
      if (o.tipo === 'Cubo') {
        initialPoly = polyhedronFromBox(o.d.x, o.d.y, o.d.z);
      } else if (o.tipo === 'Extruido') {
        initialPoly = polyhedronFromExtruded(
          o.pts || ptsDe('Rectángulo'),
          o.d.x,
          o.d.y,
          o.d.z,
          o.sg || 1
        );
      } else if (o.tipo === 'Prisma triangular') {
        initialPoly = polyhedronFromTriangularPrism(o.d.x, o.d.y, o.d.z);
      } else if (o.tipo === 'Cilindro') {
        initialPoly = polyhedronFromCylinder(o.d.x, o.d.y, o.d.z);
      } else if (o.tipo === 'Pirámide') {
        initialPoly = polyhedronFromPyramid(o.d.x, o.d.y, o.d.z);
        initialFaceIdx = 1; // Frente triangular wall
      } else if (o.tipo === 'Cono') {
        initialPoly = polyhedronFromCone(o.d.x, o.d.y, o.d.z);
        initialFaceIdx = 19; // Front-facing lateral triangle
      } else if (o.tipo === 'Esfera') {
        initialPoly = polyhedronFromSphere(o.d.x, o.d.y, o.d.z);
        // Pick a front-facing equatorial quad facet
        const frontQuadIdx = initialPoly.faces.findIndex(
          (f) => f.label === 'Banda 4·10'
        );
        initialFaceIdx = frontQuadIdx >= 0 ? frontQuadIdx : 0;
      } else if (o.tipo === 'Malla') {
        const entry = o.mesh ? engine.meshLib[o.mesh] : null;
        initialPoly = entry ? polyhedronFromObj(entry.obj, o.d) : null;
        if (!initialPoly) {
          onToastRef.current(
            'warning',
            'Esta malla no contiene caras poligonales editables.'
          );
          onCloseRef.current();
          return;
        }
      }
    }

    editedRef.current = false;
    polyDeformedRef.current =
      o.tipo === 'Malla' ||
      o.tipo === 'Pirámide' ||
      o.tipo === 'Cono' ||
      o.tipo === 'Esfera';
    engine.setModalPaused(true);
    objRef.current = o;
    const asMesh = o.inner as THREE.Mesh;
    s0Ref.current = {
      tipo: o.tipo,
      f0: o.f0,
      sg: o.sg,
      gi: o.gi,
      inc: o.inc,
      roll: o.roll || 0,
      mesh: o.mesh ?? undefined,
      tex: o.tex ? { ...o.tex } : null,
      pts: o.pts ? o.pts.map((a) => [...a] as Vec2) : null,
      d: { ...o.d },
      p: { ...o.p },
      base: { ...o.base },
      exacto: o.exacto,
      geo: asMesh.isMesh ? asMesh.geometry : null,
    };

    if (!solidMode && o.tex && o.tex.k === 'img' && o.tex.modo !== 'libre') {
      o.tex = { ...o.tex, modo: 'libre', ix: 0, iy: 0, iw: o.d.x, ih: o.d.y };
    }
    if (!solidMode && o.tex) {
      if (o.tex.k === 'img') {
        t0Ref.current = {
          x: o.tex.ix || 0,
          y: o.tex.iy || 0,
          w: o.tex.iw,
          h: o.tex.ih,
        };
        im0Ref.current = { w: o.tex.iw, h: o.tex.ih };
        setHasImageTex(true);
        setImgScaleInput(fmt(100));
      } else {
        t0Ref.current = {
          x: o.tex.ix || 0,
          y: o.tex.iy || 0,
          w: o.d.x,
          h: o.d.y,
        };
        im0Ref.current = null;
        setHasImageTex(false);
      }
    } else {
      t0Ref.current = null;
      im0Ref.current = null;
      setHasImageTex(false);
    }

    p0Ref.current = { ...o.p };
    centerRef.current = [0, 0];
    guidesRef.current = engine.getSnapGuidesInPlane(
      uid,
      o.p,
      o.gi,
      o.inc,
      o.roll || 0
    );
    activeSnapRef.current = null;

    if (solidMode && initialPoly) {
      polyRef.current = initialPoly;
      setIsSolid3D(true);
      isSolid3DRef.current = true;
      setPolyVersion((pv) => pv + 1);
      const safeFaceIdx = clamp(initialFaceIdx, 0, initialPoly.faces.length - 1);
      const { pts2d, basis } = projectFaceTo2D(initialPoly, safeFaceIdx);
      faceBasisRef.current = basis;
      vRef.current = pts2d;
      setActiveFaceIdx(safeFaceIdx);
      activeFaceIdxRef.current = safeFaceIdx;
      setVertices(pts2d.map((p) => [...p] as Vec2));
      syncCoordInputsRef.current(pts2d, null);
    } else {
      polyRef.current = null;
      faceBasisRef.current = null;
      setIsSolid3D(false);
      isSolid3DRef.current = false;
      const basePts = o.pts || ptsDe(o.tipo);
      const vInit: Vec2[] = basePts.map((a) => [a[0] * o.d.x, a[1] * o.d.y]);
      vRef.current = vInit;
      setVertices(vInit.map((p) => [...p] as Vec2));
      syncCoordInputsRef.current(vInit, null);
    }

    setSelectedIndices([0]);
    setSelectedEdges([]);
    setCuts([]);

    requestAnimationFrame(() => fitViewRef.current());

    return () => {
      dragMultiRef.current = null;
      dragImgRef.current = null;
      panRef.current = null;
      knifeStartRef.current = null;
      activeSnapRef.current = null;
      hoverEdgeRef.current = null;
      engine.setModalPaused(false);
    };
  }, [engine, uid]);

  useEffect(() => {
    draw();
  }, [
    draw,
    vertices,
    selectedIndices,
    selectedEdges,
    cuts,
    toolMode,
    selectedPartIdx,
    activeFaceIdx,
    theme,
  ]);

  const handleCancel = useCallback(() => {
    if (hasExtracted) {
      if (editedRef.current && objRef.current) {
        objRef.current.base = { ...objRef.current.d };
        engine.finishModalEdit();
      }
      onCloseRef.current();
      return;
    }
    const o = objRef.current;
    const s0 = s0Ref.current;
    if (o && s0) {
      o.pts = s0.pts;
      o.d = { ...s0.d };
      o.p = { ...s0.p };
      o.base = { ...s0.base };
      o.gi = s0.gi;
      o.inc = s0.inc;
      o.roll = s0.roll;
      o.exacto = s0.exacto;
      o.tex = s0.tex ? { ...s0.tex } : null;
      o.tx = '';
      engine.restoreModalGeometry(o, s0.tipo, s0.f0, s0.sg, s0.geo, s0.mesh);
    }
    onCloseRef.current();
  }, [engine, hasExtracted]);

  const handleDone = useCallback(() => {
    const o = objRef.current;
    const s0 = s0Ref.current;
    if (o && s0) {
      const asMesh = o.inner as THREE.Mesh;
      if (editedRef.current) {
        o.base = { ...o.d };
        if (s0.geo && (!asMesh.isMesh || asMesh.geometry !== s0.geo)) {
          s0.geo.dispose();
        }
        engine.finishModalEdit();
      } else if (s0.tex && !hasExtracted) {
        o.tex = { ...s0.tex };
        engine.ap(o);
      }
    }
    onCloseRef.current();
  }, [engine, hasExtracted]);

  const removeSelectedVertsRef = useRef<() => void>(() => {});
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const handleCancelRef = useRef(handleCancel);
  handleCancelRef.current = handleCancel;

  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (knifeStartRef.current) {
          knifeStartRef.current = null;
          setHasKnifeStart(false);
          drawRef.current();
          return;
        }
        handleCancelRef.current();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !isTypingTarget(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        if (toolModeRef.current === 'knife') {
          if (knifeStartRef.current) {
            knifeStartRef.current = null;
            setHasKnifeStart(false);
            drawRef.current();
          } else if (cutsRef.current.length > 0) {
            setCuts((prev) => prev.slice(0, -1));
          }
          return;
        }
        removeSelectedVertsRef.current();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const findKnifeSnap = (
    mx: number,
    my: number,
    px: number,
    py: number,
    W: number,
    H: number,
    freeMode: boolean
  ): SnapTarget => {
    const { cx, cy, s } = vwRef.current;
    const X = (x: number) => W / 2 + (x - cx) * s;
    const Y = (y: number) => H / 2 - (y - cy) * s;
    const v = vRef.current;

    if (!freeMode) {
      let bestD = 15;
      let bestV: SnapTarget | null = null;
      v.forEach((pt, i) => {
        const d = Math.hypot(X(pt[0]) - px, Y(pt[1]) - py);
        if (d < bestD) {
          bestD = d;
          bestV = { pt: [pt[0], pt[1]], kind: 'vertex', label: `V${i + 1}` };
        }
      });
      if (bestV) return bestV;

      let bestMidD = 13;
      let bestMid: SnapTarget | null = null;
      v.forEach((a, i) => {
        const b = v[(i + 1) % v.length];
        const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const d = Math.hypot(X(mid[0]) - px, Y(mid[1]) - py);
        if (d < bestMidD) {
          bestMidD = d;
          bestMid = { pt: mid, kind: 'midpoint', label: `M${i + 1}` };
        }
      });
      if (bestMid) return bestMid;

      let bestEdgeD = 11;
      let bestEdge: SnapTarget | null = null;
      v.forEach((a, i) => {
        const b = v[(i + 1) % v.length];
        const pRes = distPointToSeg2D(mx, my, a[0], a[1], b[0], b[1]);
        const dPx = pRes.dist * s;
        if (dPx < bestEdgeD) {
          bestEdgeD = dPx;
          bestEdge = {
            pt: [+pRes.proj[0].toFixed(6), +pRes.proj[1].toFixed(6)],
            kind: 'edge',
          };
        }
      });
      if (bestEdge) return bestEdge;
    }

    const sn = snapRef.current;
    const x = sn ? +(Math.round(mx / sn) * sn).toFixed(6) : +mx.toFixed(6);
    const y = sn ? +(Math.round(my / sn) * sn).toFixed(6) : +my.toFixed(6);
    return { pt: [x, y], kind: 'free' };
  };

  const editingFaceDirectlyIn3D = () => {
    const o = objRef.current;
    return !!(
      isSolid3DRef.current &&
      polyRef.current &&
      (activeFaceIdxRef.current >= 1 ||
        polyDeformedRef.current ||
        o?.tipo === 'Malla')
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    const W = c.clientWidth;
    const H = c.clientHeight;
    const { cx, cy, s } = vwRef.current;
    const X = (x: number) => W / 2 + (x - cx) * s;
    const Y = (y: number) => H / 2 - (y - cy) * s;
    const mx = cx + (px - W / 2) / s;
    const my = cy - (py - H / 2) / s;

    if (e.pointerType === 'mouse' && e.button === 2) {
      if (knifeStartRef.current) {
        knifeStartRef.current = null;
        setHasKnifeStart(false);
        draw();
      }
      return;
    }
    if (e.pointerType === 'mouse' && e.button === 1) {
      c.setPointerCapture(e.pointerId);
      panRef.current = { x: e.clientX, y: e.clientY, cx, cy, moved: false };
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    c.setPointerCapture(e.pointerId);

    if (moveImgRef.current && t0Ref.current) {
      dragImgRef.current = { ox: t0Ref.current.x - mx, oy: t0Ref.current.y - my };
      return;
    }

    if (toolModeRef.current === 'knife') {
      const target = findKnifeSnap(mx, my, px, py, W, H, e.altKey);
      knifeHoverRef.current = target;
      if (!knifeStartRef.current) {
        knifeStartRef.current = target.pt;
        setHasKnifeStart(true);
      } else {
        const a = knifeStartRef.current;
        const b = target.pt;
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-5) {
          setCuts((prev) => [...prev, [a, b]]);
        }
        knifeStartRef.current = null;
        setHasKnifeStart(false);
      }
      draw();
      return;
    }

    const v = vRef.current;
    // 1. Hit test vertices
    let best = -1;
    let bd = 16;
    v.forEach((a, i) => {
      const d = Math.hypot(X(a[0]) - px, Y(a[1]) - py);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    if (best >= 0 && best < v.length && v[best]) {
      const multiKey = e.ctrlKey || e.metaKey || e.shiftKey;
      const curSel = selectedIndicesRef.current.filter((idx) => idx >= 0 && idx < v.length);
      let nextSel = curSel;
      let collapseOnClick: number | null = null;

      if (multiKey) {
        if (curSel.includes(best)) {
          if (curSel.length > 1) {
            nextSel = curSel.filter((idx) => idx !== best);
            setSelectedIndices(nextSel);
            selectedIndicesRef.current = nextSel;
            draw();
            return;
          }
        } else {
          nextSel = [...curSel, best];
        }
      } else if (curSel.includes(best) && curSel.length > 1) {
        nextSel = curSel;
        collapseOnClick = best;
      } else {
        nextSel = [best];
      }

      const poly = polyRef.current;
      const faceIndices = poly ? poly.faces[activeFaceIdxRef.current]?.indices : null;

      setSelectedIndices(nextSel);
      selectedIndicesRef.current = nextSel;
      dragMultiRef.current = {
        anchorIdx: best,
        anchorStart: [v[best][0], v[best][1]],
        items: nextSel
          .filter((idx) => idx >= 0 && idx < v.length && !!v[idx])
          .map((idx) => {
            const vi = faceIndices ? faceIndices[idx] : undefined;
            const v3 = poly && vi !== undefined ? poly.verts[vi] : undefined;
            const s3 = v3 ? ([...v3] as Vec3Tuple) : undefined;
            return {
              idx,
              start: [v[idx][0], v[idx][1]],
              vertIdx: v3 ? vi : undefined,
              start3D: s3,
            };
          }),
        startScreenX: e.clientX,
        startScreenY: e.clientY,
        moved: false,
        collapseToIdxOnClick: collapseOnClick,
      };
      draw();
      return;
    }

    // 2. Hit test midpoint diamond to insert vertex
    bd = 12;
    let midIdx = -1;
    v.forEach((a, i) => {
      const b = v[(i + 1) % v.length];
      if (!a || !b) return;
      const d = Math.hypot(X((a[0] + b[0]) / 2) - px, Y((a[1] + b[1]) / 2) - py);
      if (d < bd) {
        bd = d;
        midIdx = i;
      }
    });
    if (midIdx >= 0 && midIdx < v.length && v.length >= 2) {
      const a = v[midIdx];
      const b = v[(midIdx + 1) % v.length];
      if (!a || !b) return;
      const inserted: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

      if (editingFaceDirectlyIn3D() && polyRef.current && faceBasisRef.current) {
        const curPoly = polyRef.current;
        const curFaceIdx = clamp(
          activeFaceIdxRef.current,
          0,
          Math.max(0, curPoly.faces.length - 1)
        );
        const curFace = curPoly.faces[curFaceIdx];
        if (!curFace || curFace.indices.length !== v.length || curFace.indices.length < 2) {
          if (curPoly.faces.length > 0) loadFaceInto2D(curFaceIdx, false);
          return;
        }
        const fIndices = curFace.indices;
        const idxA = fIndices[midIdx];
        const idxB = fIndices[(midIdx + 1) % fIndices.length];
        const vA = idxA !== undefined ? curPoly.verts[idxA] : undefined;
        const vB = idxB !== undefined ? curPoly.verts[idxB] : undefined;
        if (!vA || !vB) {
          loadFaceInto2D(curFaceIdx, false);
          return;
        }
        const mid3D: Vec3Tuple = [
          (vA[0] + vB[0]) * 0.5,
          (vA[1] + vB[1]) * 0.5,
          (vA[2] + vB[2]) * 0.5,
        ];
        const res = splitPolyFaceEdge(curPoly, curFaceIdx, midIdx, mid3D);
        polyRef.current = res.poly;
        const { pts2d, basis: nextBasis } = projectFaceTo2D(res.poly, curFaceIdx);
        faceBasisRef.current = nextBasis;
        vRef.current = pts2d;
        activeFaceIdxRef.current = curFaceIdx;
        const updatedFace = res.poly.faces[curFaceIdx];
        const newLocalIdx = updatedFace ? updatedFace.indices.indexOf(res.newVertIdx) : -1;
        const selIdx =
          newLocalIdx >= 0 && newLocalIdx < pts2d.length
            ? newLocalIdx
            : Math.min(midIdx + 1, Math.max(0, pts2d.length - 1));
        const anchorPt = pts2d[selIdx];
        const vert3D = res.poly.verts[res.newVertIdx];
        setSelectedIndices(anchorPt ? [selIdx] : []);
        selectedIndicesRef.current = anchorPt ? [selIdx] : [];
        setSelectedEdges([]);
        dragMultiRef.current =
          anchorPt && vert3D
            ? {
                anchorIdx: selIdx,
                anchorStart: [anchorPt[0], anchorPt[1]],
                items: [
                  {
                    idx: selIdx,
                    start: [anchorPt[0], anchorPt[1]],
                    vertIdx: res.newVertIdx,
                    start3D: [...vert3D] as Vec3Tuple,
                  },
                ],
                startScreenX: e.clientX,
                startScreenY: e.clientY,
                moved: true,
                collapseToIdxOnClick: null,
              }
            : null;
        setVertices(pts2d.map((p) => [...p] as Vec2));
        syncCoordInputs(pts2d, null);
        applyPolyhedronChanges();
        draw();
        return;
      }

      v.splice(midIdx + 1, 0, inserted);
      const nextSel = [midIdx + 1];
      setSelectedIndices(nextSel);
      selectedIndicesRef.current = nextSel;
      setSelectedEdges([]);
      selectedEdgesRef.current = [];
      dragMultiRef.current = {
        anchorIdx: midIdx + 1,
        anchorStart: [...inserted],
        items: [{ idx: midIdx + 1, start: [...inserted] }],
        startScreenX: e.clientX,
        startScreenY: e.clientY,
        moved: true,
        collapseToIdxOnClick: null,
      };
      setVertices(v.map((p) => [...p] as Vec2));
      syncCoordInputs(v, null);
      applyExtrudedCapToEngine();
      draw();
      return;
    }

    // 3. Hit test edges
    let edgeHit = -1;
    let bestEdgePx = 8;
    v.forEach((a, i) => {
      const b = v[(i + 1) % v.length];
      const res = distPointToSeg2D(mx, my, a[0], a[1], b[0], b[1]);
      const dPx = res.dist * s;
      if (dPx < bestEdgePx) {
        bestEdgePx = dPx;
        edgeHit = i;
      }
    });
    if (edgeHit >= 0) {
      setSelectedEdges((prev) =>
        prev.includes(edgeHit) ? prev.filter((x) => x !== edgeHit) : [...prev, edgeHit]
      );
      draw();
      return;
    }

    // 4. Otherwise pan
    panRef.current = { x: e.clientX, y: e.clientY, cx, cy, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    const W = c.clientWidth;
    const H = c.clientHeight;
    const { cx, cy, s } = vwRef.current;
    const mx = cx + (px - W / 2) / s;
    const my = cy - (py - H / 2) / s;
    const sn = snapRef.current;

    if (dragImgRef.current && t0Ref.current && objRef.current) {
      let x = mx + dragImgRef.current.ox;
      let y = my + dragImgRef.current.oy;
      if (sn) {
        x = +(Math.round(x / sn) * sn).toFixed(6);
        y = +(Math.round(y / sn) * sn).toFixed(6);
      }
      t0Ref.current.x = x;
      t0Ref.current.y = y;
      edTexSync();
      engine.ap(objRef.current);
      engine.notifyEditorChanged();
      draw();
      return;
    }

    if (toolModeRef.current === 'knife' && !panRef.current) {
      knifeHoverRef.current = findKnifeSnap(mx, my, px, py, W, H, e.altKey);
      draw();
      return;
    }

    if (dragMultiRef.current) {
      const dm = dragMultiRef.current;
      if (
        !dm.moved &&
        Math.hypot(e.clientX - dm.startScreenX, e.clientY - dm.startScreenY) < 3
      ) {
        return;
      }
      dm.moved = true;

      let x = mx;
      let y = my;
      let snapped: { pt: Vec2; kind: 'vertex' | 'edge' } | null = null;

      if (
        snapToGuidesRef.current &&
        !e.altKey &&
        (!isSolid3DRef.current || activeFaceIdxRef.current === 0)
      ) {
        const X = (gx: number) => W / 2 + (gx - cx) * s;
        const Y = (gy: number) => H / 2 - (gy - cy) * s;
        let bestD = 12;
        for (const gv of guidesRef.current.vertices) {
          const d = Math.hypot(X(gv[0]) - px, Y(gv[1]) - py);
          if (d < bestD) {
            bestD = d;
            snapped = { pt: [gv[0], gv[1]], kind: 'vertex' };
          }
        }
        if (!snapped) {
          let bestEd = 10;
          for (const [a, b] of guidesRef.current.edges) {
            const dxE = b[0] - a[0];
            const dyE = b[1] - a[1];
            const lenSq = dxE * dxE + dyE * dyE;
            if (lenSq < 1e-8) continue;
            const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            const dMid = Math.hypot(X(mid[0]) - px, Y(mid[1]) - py);
            if (dMid < bestEd) {
              bestEd = dMid;
              snapped = { pt: mid, kind: 'edge' };
            }
            const t = clamp(((mx - a[0]) * dxE + (my - a[1]) * dyE) / lenSq, 0, 1);
            const proj: Vec2 = [
              +(a[0] + t * dxE).toFixed(6),
              +(a[1] + t * dyE).toFixed(6),
            ];
            const dEdge = Math.hypot(X(proj[0]) - px, Y(proj[1]) - py);
            if (dEdge < bestEd) {
              bestEd = dEdge;
              snapped = { pt: proj, kind: 'edge' };
            }
          }
        }
      }

      if (snapped) {
        x = snapped.pt[0];
        y = snapped.pt[1];
        activeSnapRef.current = snapped;
      } else {
        activeSnapRef.current = null;
        if (sn) {
          x = +(Math.round(x / sn) * sn).toFixed(6);
          y = +(Math.round(y / sn) * sn).toFixed(6);
        }
      }

      const dx = x - dm.anchorStart[0];
      const dy = y - dm.anchorStart[1];

      if (editingFaceDirectlyIn3D() && polyRef.current && faceBasisRef.current) {
        const basis = faceBasisRef.current;
        for (const item of dm.items) {
          if (item.idx < 0 || item.idx >= vRef.current.length) continue;
          vRef.current[item.idx] = [
            +(item.start[0] + dx).toFixed(6),
            +(item.start[1] + dy).toFixed(6),
          ];
          if (
            item.vertIdx !== undefined &&
            item.start3D &&
            item.vertIdx >= 0 &&
            item.vertIdx < polyRef.current.verts.length
          ) {
            polyRef.current.verts[item.vertIdx] = [
              +(
                item.start3D[0] +
                dx * basis.uAxis.x +
                dy * basis.vAxis.x
              ).toFixed(6),
              +(
                item.start3D[1] +
                dx * basis.uAxis.y +
                dy * basis.vAxis.y
              ).toFixed(6),
              +(
                item.start3D[2] +
                dx * basis.uAxis.z +
                dy * basis.vAxis.z
              ).toFixed(6),
            ];
          }
        }
        setVertices(vRef.current.map((p) => [...p] as Vec2));
        syncCoordInputs(vRef.current, focusedCell);
        applyPolyhedronChanges();
        draw();
        return;
      }

      for (const item of dm.items) {
        if (item.idx < 0 || item.idx >= vRef.current.length) continue;
        vRef.current[item.idx] = [
          +(item.start[0] + dx).toFixed(6),
          +(item.start[1] + dy).toFixed(6),
        ];
      }

      setVertices(vRef.current.map((p) => [...p] as Vec2));
      syncCoordInputs(vRef.current, focusedCell);
      applyExtrudedCapToEngine();
      draw();
      return;
    }

    if (panRef.current) {
      const dxP = e.clientX - panRef.current.x;
      const dyP = e.clientY - panRef.current.y;
      if (Math.hypot(dxP, dyP) >= 3) panRef.current.moved = true;
      vwRef.current.cx = panRef.current.cx - dxP / vwRef.current.s;
      vwRef.current.cy = panRef.current.cy + dyP / vwRef.current.s;
      draw();
      return;
    }

    if (toolModeRef.current === 'edit') {
      let nextHover: number | null = null;
      let bestEdgePx = 8;
      vRef.current.forEach((a, i) => {
        const b = vRef.current[(i + 1) % vRef.current.length];
        const res = distPointToSeg2D(mx, my, a[0], a[1], b[0], b[1]);
        const dPx = res.dist * s;
        if (dPx < bestEdgePx) {
          bestEdgePx = dPx;
          nextHover = i;
        }
      });
      if (nextHover !== hoverEdgeRef.current) {
        hoverEdgeRef.current = nextHover;
        draw();
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (
      dragMultiRef.current &&
      !dragMultiRef.current.moved &&
      dragMultiRef.current.collapseToIdxOnClick !== null
    ) {
      const sole = [dragMultiRef.current.collapseToIdxOnClick];
      setSelectedIndices(sole);
      selectedIndicesRef.current = sole;
      draw();
    }

    if (
      dragMultiRef.current &&
      dragMultiRef.current.moved &&
      editingFaceDirectlyIn3D() &&
      polyRef.current
    ) {
      // Ensure adjacent twisted quads become strictly planar faces after drag finishes,
      // and resynchronize the 2D projection, vertex indices, and activeFaceIdx.
      const prevPoly = polyRef.current;
      const prevFace = prevPoly.faces[activeFaceIdxRef.current];
      const prevSelVertIds = prevFace
        ? selectedIndicesRef.current
            .map((i) => prevFace.indices[i])
            .filter((vi): vi is number => vi !== undefined)
        : [];
      const { poly: planarPoly, faceIdx: nextFaceIdx } = ensurePlanarFacesWithFaceIndex(
        prevPoly,
        activeFaceIdxRef.current
      );
      const changedTopology =
        planarPoly.faces.length !== prevPoly.faces.length ||
        nextFaceIdx !== activeFaceIdxRef.current ||
        planarPoly.faces[nextFaceIdx]?.indices.length !== vRef.current.length;
      polyRef.current = planarPoly;
      if (changedTopology && planarPoly.faces[nextFaceIdx]) {
        const { pts2d, basis } = projectFaceTo2D(planarPoly, nextFaceIdx);
        faceBasisRef.current = basis;
        vRef.current = pts2d;
        activeFaceIdxRef.current = nextFaceIdx;
        setActiveFaceIdx(nextFaceIdx);
        setVertices(pts2d.map((p) => [...p] as Vec2));
        const nextFace = planarPoly.faces[nextFaceIdx];
        const preservedSel = prevSelVertIds
          .map((vi) => nextFace.indices.indexOf(vi))
          .filter((li) => li >= 0);
        const nextSel = preservedSel.length ? preservedSel : pts2d.length ? [0] : [];
        setSelectedIndices(nextSel);
        selectedIndicesRef.current = nextSel;
        setSelectedEdges([]);
        selectedEdgesRef.current = [];
        syncCoordInputs(pts2d, null);
        applyPolyhedronChanges();
        draw();
      } else {
        setPolyVersion((pv) => pv + 1);
      }
    }

    if (
      panRef.current &&
      !panRef.current.moved &&
      splitPartsRef.current.length >= 2 &&
      canvasRef.current
    ) {
      const r = canvasRef.current.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      const W = canvasRef.current.clientWidth;
      const H = canvasRef.current.clientHeight;
      const { cx, cy, s } = vwRef.current;
      const mx = cx + (px - W / 2) / s;
      const my = cy - (py - H / 2) / s;
      const hitIdx = splitPartsRef.current.findIndex((p) => pointInPolygon([mx, my], p));
      if (hitIdx >= 0) {
        setSelectedPartIdx(hitIdx);
      }
    }

    dragMultiRef.current = null;
    dragImgRef.current = null;
    panRef.current = null;
    if (activeSnapRef.current) {
      activeSnapRef.current = null;
      draw();
    }
  };

  const handleRemoveSelectedVertices = () => {
    const v = vRef.current;
    const toRemove = selectedIndicesRef.current;
    if (!toRemove.length) return;

    if (editingFaceDirectlyIn3D() && polyRef.current) {
      const poly = polyRef.current;
      const face = poly.faces[activeFaceIdxRef.current];
      if (!face) return;
      const rmVertIds = new Set(
        toRemove
          .map((i) => face.indices[i])
          .filter((vi): vi is number => vi !== undefined)
      );
      if (!rmVertIds.size) return;

      const dissolved = dissolvePolyhedronVertices(poly, rmVertIds);
      if (!dissolved.poly) {
        onToast(
          'warning',
          dissolved.reason ||
            'No se pudo quitar el nodo sin abrir o deformar la malla 3D.'
        );
        return;
      }

      polyRef.current = ensurePlanarFaces(dissolved.poly);
      polyDeformedRef.current = true;
      const nextFaceIdx = clamp(
        activeFaceIdxRef.current,
        0,
        polyRef.current.faces.length - 1
      );
      loadFaceInto2D(nextFaceIdx, false);
      applyPolyhedronChanges();
      onToast(
        'success',
        `Se disolvió ${rmVertIds.size === 1 ? 'el nodo' : `${rmVertIds.size} nodos`} manteniendo la malla cerrada.`
      );
      return;
    }

    if (v.length - toRemove.length < 3) {
      onToast('warning', 'La cara necesita al menos 3 vértices.');
      return;
    }

    const rmSet = new Set(toRemove);
    const nextV = v.filter((_, i) => !rmSet.has(i));
    vRef.current = nextV;
    const nextSel = [Math.min(toRemove[0], nextV.length - 1)];
    setSelectedIndices(nextSel);
    selectedIndicesRef.current = nextSel;
    setSelectedEdges([]);
    setVertices(nextV.map((p) => [...p] as Vec2));
    syncCoordInputs(nextV, null);
    applyExtrudedCapToEngine();
    draw();
  };
  removeSelectedVertsRef.current = handleRemoveSelectedVertices;

  const handleVertexInput = (idx: number, axis: 0 | 1, raw: string) => {
    setCoordInputs((prev) =>
      prev.map((row, i) =>
        i === idx ? (axis === 0 ? [raw, row[1]] : [row[0], raw]) : row
      )
    );
    const pt = vRef.current[idx];
    if (!pt) return;
    const val = num(raw);
    if (!Number.isFinite(val)) return;
    const targetVal = val / unitMulRef.current;
    const oldVal = pt[axis];
    const delta = targetVal - oldVal;
    pt[axis] = targetVal;
    setSelectedIndices([idx]);
    selectedIndicesRef.current = [idx];

    if (editingFaceDirectlyIn3D() && polyRef.current && faceBasisRef.current) {
      const basis = faceBasisRef.current;
      const face = polyRef.current.faces[activeFaceIdxRef.current];
      const vertIdx = face?.indices[idx];
      const p3 = vertIdx !== undefined ? polyRef.current.verts[vertIdx] : undefined;
      if (face && vertIdx !== undefined && p3) {
        const dir = axis === 0 ? basis.uAxis : basis.vAxis;
        polyRef.current.verts[vertIdx] = [
          +(p3[0] + delta * dir.x).toFixed(6),
          +(p3[1] + delta * dir.y).toFixed(6),
          +(p3[2] + delta * dir.z).toFixed(6),
        ];
        setVertices(vRef.current.map((p) => [...p] as Vec2));
        applyPolyhedronChanges();
        draw();
        return;
      }
    }

    setVertices(vRef.current.map((p) => [...p] as Vec2));
    applyExtrudedCapToEngine();
    draw();
  };

  const handleSubdivideFaces = (allFaces: boolean) => {
    const poly = polyRef.current;
    if (!isSolid3D || !poly) return;
    const cutsN = clamp(Math.round(faceSubdivCuts), 1, 4);
    const prevFaceCount = poly.faces.length;
    const prevVertCount = poly.verts.length;
    const targetList = allFaces ? 'all' : [activeFaceIdx];
    const nextPoly = subdividePolyhedronFaces(poly, targetList, cutsN);
    if (nextPoly.faces.length === prevFaceCount) return;

    polyRef.current = nextPoly;
    polyDeformedRef.current = true;

    let nextActive = activeFaceIdx;
    if (allFaces) {
      // Map approximately to the first child of the previously active face
      const approxRatio = prevFaceCount > 0 ? activeFaceIdx / prevFaceCount : 0;
      nextActive = clamp(
        Math.floor(approxRatio * nextPoly.faces.length),
        0,
        nextPoly.faces.length - 1
      );
    } else {
      nextActive = clamp(activeFaceIdx, 0, nextPoly.faces.length - 1);
    }

    loadFaceInto2D(nextActive, true);
    applyPolyhedronChanges();

    const addedFaces = nextPoly.faces.length - prevFaceCount;
    const addedVerts = nextPoly.verts.length - prevVertCount;
    onToast(
      'success',
      allFaces
        ? `Cuerpo subdividido: ${nextPoly.faces.length} caras totales (+${addedVerts} vértices).`
        : `Cara dividida en ${addedFaces + 1} facetas nuevas (+${addedVerts} vértices en aristas y centro).`
    );
  };

  const handleMergeCoplanarFaces = () => {
    const poly = polyRef.current;
    if (!isSolid3D || !poly) return;
    const prevCount = poly.faces.length;
    const merged = mergeCoplanarFacePolygons(poly);
    if (merged.faces.length >= prevCount) {
      onToast('info', 'No hay facetas coplanares adyacentes para unir.');
      return;
    }
    polyRef.current = merged;
    polyDeformedRef.current = true;
    loadFaceInto2D(0, true);
    applyPolyhedronChanges();
    onToast(
      'success',
      `Se unieron caras planas: ${prevCount} → ${merged.faces.length} caras.`
    );
  };

  const handleSubdivideEdges = () => {
    const k = clamp(Math.round(subdivCount), 2, 24);
    const v = vRef.current;
    if (v.length < 3) return;
    const edgeList = selectedEdges.length ? selectedEdges : 'all';
    const countAffected = edgeList === 'all' ? v.length : selectedEdges.length;

    if (editingFaceDirectlyIn3D() && polyRef.current) {
      polyRef.current = subdividePolyFaceEdges(
        polyRef.current,
        activeFaceIdx,
        edgeList,
        k
      );
      loadFaceInto2D(activeFaceIdx, false);
      applyPolyhedronChanges();
      onToast(
        'success',
        `Se subdividieron ${countAffected} lado${countAffected === 1 ? '' : 's'} en ${k} partes (malla 3D sincronizada).`
      );
      return;
    }

    const nextV = subdividePolygonEdges(v, edgeList, k);
    vRef.current = nextV;
    setVertices(nextV.map((p) => [...p] as Vec2));
    setSelectedEdges([]);
    setSelectedIndices([0]);
    syncCoordInputs(nextV, null);
    applyExtrudedCapToEngine();
    draw();
    onToast(
      'success',
      `Se subdividieron ${countAffected} lado${countAffected === 1 ? '' : 's'} en ${k} partes (${nextV.length} nodos totales).`
    );
  };

  const handleConnectTwoNodesCut = () => {
    if (selectedIndices.length !== 2) return;
    const [aIdx, bIdx] = selectedIndices;
    const a = vRef.current[aIdx];
    const b = vRef.current[bIdx];
    if (!a || !b) return;
    setCuts((prev) => [...prev, [[...a], [...b]]]);
    setSelectedPartIdx(0);
  };

  const handleGridSplit = () => {
    const cols = clamp(Math.round(gridCols), 1, 10);
    const rows = clamp(Math.round(gridRows), 1, 10);
    if (cols * rows < 2) {
      onToast('warning', 'Elegí al menos 2 columnas o 2 filas para dividir.');
      return;
    }
    const gridCuts = buildGridCutsForPolygon(vRef.current, cols, rows);
    setCuts(gridCuts);
    setSelectedPartIdx(0);
  };

  const handleExtractSelectedPart = () => {
    const o = objRef.current;
    if (!o) return;

    if (use3DBisect) {
      if (slicedSolids.length < 2) return;
      const piece = slicedSolids[selectedPartIdx];
      const remaining = slicedSolids.filter((_, i) => i !== selectedPartIdx);
      if (!piece || !remaining.length) return;

      const col = distinctColors
        ? '#' +
          new THREE.Color()
            .setHSL((0.56 + (extractedCountRef.current + 1) * 0.61803398875) % 1, 0.65, 0.54)
            .getHexString()
        : undefined;

      const { extractedUid, remainingSplit } = engine.extractPolyhedronPiece(
        uid,
        p0Ref.current,
        piece,
        remaining,
        { distinctColor: col }
      );
      if (!extractedUid) return;

      extractedCountRef.current += 1;
      setHasExtracted(true);

      if (remainingSplit) {
        onToast(
          'success',
          `Se extrajo el bloque S${selectedPartIdx + 1} y se separó el resto en objetos independientes.`
        );
        onCloseRef.current();
        return;
      }

      const entry = o.mesh ? engine.meshLib[o.mesh] : null;
      const nextPoly = entry ? polyhedronFromObj(entry.obj, o.d) : null;
      if (!nextPoly) {
        onCloseRef.current();
        return;
      }
      polyRef.current = nextPoly;
      polyDeformedRef.current = true;
      p0Ref.current = { ...o.p };
      centerRef.current = [0, 0];
      if (s0Ref.current) s0Ref.current.geo = null;
      setPolyVersion((pv) => pv + 1);
      loadFaceInto2D(0, true);
      editedRef.current = false;
      onToast(
        'success',
        `Se extrajo S${selectedPartIdx + 1} como cuerpo independiente; podés seguir editando sus caras.`
      );
      return;
    }

    if (splitParts.length < 2) return;
    const part = splitParts[selectedPartIdx];
    if (!part) return;
    const rem = mergeRemainingFaces(splitParts, selectedPartIdx);
    if (!rem || rem.length < 3) {
      onToast(
        'warning',
        'Esa parte dejaría el resto desconectado o con hueco. Usá "Separar todo" para obtener todas las piezas.'
      );
      return;
    }

    const col = distinctColors
      ? '#' +
        new THREE.Color()
          .setHSL((0.56 + (extractedCountRef.current + 1) * 0.61803398875) % 1, 0.65, 0.54)
          .getHexString()
      : undefined;

    const resUid = engine.extractPolygonPiece(uid, p0Ref.current, part, rem, {
      distinctColor: col,
    });
    if (!resUid) return;

    extractedCountRef.current += 1;
    setHasExtracted(true);

    const newV: Vec2[] = (o.pts || ptsDe(o.tipo === 'Cubo' ? 'Rectángulo' : o.tipo)).map(
      (a) => [a[0] * o.d.x, a[1] * o.d.y]
    );
    vRef.current = newV;
    p0Ref.current = { ...o.p };
    centerRef.current = [0, 0];
    if (s0Ref.current) {
      const m = o.inner as THREE.Mesh;
      s0Ref.current.geo = m.isMesh ? m.geometry : null;
    }
    if (isSolid3DRef.current && o.tipo === 'Extruido') {
      polyRef.current = polyhedronFromExtruded(
        o.pts || ensureCCW(newV),
        o.d.x,
        o.d.y,
        o.d.z,
        o.sg || 1
      );
      setPolyVersion((pv) => pv + 1);
    }
    guidesRef.current = engine.getSnapGuidesInPlane(
      uid,
      o.p,
      o.gi,
      o.inc,
      o.roll || 0
    );
    setCuts([]);
    knifeStartRef.current = null;
    setHasKnifeStart(false);
    setSelectedEdges([]);
    setSelectedIndices([0]);
    setSelectedPartIdx(0);
    setVertices(newV.map((p) => [...p] as Vec2));
    syncCoordInputs(newV, null);
    editedRef.current = false;
    fitView();
    onToast(
      'success',
      `Se extrajo P${selectedPartIdx + 1} como objeto independiente; podés seguir editando o dividiendo el resto.`
    );
  };

  const handleSplitAllParts = () => {
    if (use3DBisect) {
      if (slicedSolids.length < 2) return;
      const ids = engine.splitPolyhedronObject(uid, p0Ref.current, slicedSolids, {
        distinctColors,
      });
      if (ids.length >= 2) {
        onToast('success', `Cuerpo 3D separado en ${ids.length} objetos independientes.`);
        onCloseRef.current();
      }
      return;
    }

    if (splitParts.length < 2) return;
    const ids = engine.splitPolygonObject(uid, p0Ref.current, splitParts, {
      distinctColors,
    });
    if (ids.length >= 2) {
      onToast('success', `Polígono separado en ${ids.length} objetos independientes.`);
      onCloseRef.current();
    }
  };

  const handleDeleteSelectedPart = () => {
    const o = objRef.current;
    if (!o) return;

    if (use3DBisect) {
      if (slicedSolids.length < 2) return;
      const remaining = slicedSolids.filter((_, i) => i !== selectedPartIdx);
      if (!remaining.length) return;

      const { ok, remainingSplit } = engine.deletePolyhedronPiece(
        uid,
        p0Ref.current,
        remaining
      );
      if (!ok) return;

      setHasExtracted(true);
      if (remainingSplit) {
        onToast(
          'success',
          `Se borró el bloque S${selectedPartIdx + 1} y se conservó el resto en piezas separadas.`
        );
        onCloseRef.current();
        return;
      }

      const entry = o.mesh ? engine.meshLib[o.mesh] : null;
      const nextPoly = entry ? polyhedronFromObj(entry.obj, o.d) : null;
      if (!nextPoly) {
        onCloseRef.current();
        return;
      }
      polyRef.current = nextPoly;
      polyDeformedRef.current = true;
      p0Ref.current = { ...o.p };
      centerRef.current = [0, 0];
      if (s0Ref.current) s0Ref.current.geo = null;
      setPolyVersion((pv) => pv + 1);
      loadFaceInto2D(0, true);
      editedRef.current = false;
      onToast(
        'success',
        `Se borró el bloque S${selectedPartIdx + 1}; podés seguir editando o cortando el cuerpo.`
      );
      return;
    }

    if (splitParts.length < 2) return;
    const rem = mergeRemainingFaces(splitParts, selectedPartIdx);
    if (!rem || rem.length < 3) {
      onToast(
        'warning',
        'Borrar esa parte dejaría el resto desconectado o con hueco. Usá "Separar todo" y luego borrá la pieza.'
      );
      return;
    }

    const ok = engine.deletePolygonPiece(uid, p0Ref.current, rem);
    if (!ok) return;

    setHasExtracted(true);
    const newV: Vec2[] = (o.pts || ptsDe(o.tipo === 'Cubo' ? 'Rectángulo' : o.tipo)).map(
      (a) => [a[0] * o.d.x, a[1] * o.d.y]
    );
    vRef.current = newV;
    p0Ref.current = { ...o.p };
    centerRef.current = [0, 0];
    if (s0Ref.current) {
      const m = o.inner as THREE.Mesh;
      s0Ref.current.geo = m.isMesh ? m.geometry : null;
    }
    if (isSolid3DRef.current && o.tipo === 'Extruido') {
      polyRef.current = polyhedronFromExtruded(
        o.pts || ensureCCW(newV),
        o.d.x,
        o.d.y,
        o.d.z,
        o.sg || 1
      );
      setPolyVersion((pv) => pv + 1);
    }
    guidesRef.current = engine.getSnapGuidesInPlane(
      uid,
      o.p,
      o.gi,
      o.inc,
      o.roll || 0
    );
    setCuts([]);
    knifeStartRef.current = null;
    setHasKnifeStart(false);
    setSelectedEdges([]);
    setSelectedIndices([0]);
    setSelectedPartIdx(0);
    setVertices(newV.map((p) => [...p] as Vec2));
    syncCoordInputs(newV, null);
    editedRef.current = false;
    fitView();
    onToast(
      'success',
      `Se borró la parte P${selectedPartIdx + 1}; podés seguir editando el contorno restante.`
    );
  };

  const handleImageScale = (raw: string) => {
    setImgScaleInput(raw);
    const v = num(raw);
    if (!t0Ref.current || !im0Ref.current || !objRef.current || !(v > 0)) return;
    t0Ref.current.w = (im0Ref.current.w * v) / 100;
    t0Ref.current.h = (im0Ref.current.h * v) / 100;
    edTexSync();
    engine.ap(objRef.current);
    engine.notifyEditorChanged();
    draw();
  };

  const handleFitImage = () => {
    const o = objRef.current;
    if (!o || !t0Ref.current) return;
    t0Ref.current = { x: centerRef.current[0], y: centerRef.current[1], w: o.d.x, h: o.d.y };
    im0Ref.current = { w: o.d.x, h: o.d.y };
    setImgScaleInput(fmt(100));
    edTexSync();
    engine.ap(o);
    engine.notifyEditorChanged();
    draw();
  };

  const handleOriginalRatio = () => {
    const o = objRef.current;
    if (!o || !t0Ref.current || o.tex?.k !== 'img') return;
    const L = engine.imgLib[o.tex.img];
    if (L && L.w) t0Ref.current.h = (t0Ref.current.w * L.h) / L.w;
    im0Ref.current = { w: t0Ref.current.w, h: t0Ref.current.h };
    setImgScaleInput(fmt(100));
    edTexSync();
    engine.ap(o);
    engine.notifyEditorChanged();
    draw();
  };

  // Precompute interactive 3D mini-visor projection of polyRef.current
  const miniPreviewFaces = useMemo(() => {
    if (!isSolid3D || !polyRef.current) return [];
    const poly = polyRef.current;
    const oCur = objRef.current;
    if (!poly.verts.length) return [];

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const [x, y, z] of poly.verts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const radius = Math.max(Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) * 0.5, 0.1);
    const scale = 25 / radius;

    const rotY = new THREE.Matrix4().makeRotationY(miniOrbit.yaw);
    const rotX = new THREE.Matrix4().makeRotationX(miniOrbit.pitch);
    const mat = new THREE.Matrix4().multiplyMatrices(rotX, rotY);

    const objEuler = oCur
      ? new THREE.Euler(
          (oCur.inc * Math.PI) / 180,
          (oCur.gi * Math.PI) / 180,
          ((oCur.roll || 0) * Math.PI) / 180,
          'YXZ'
        )
      : undefined;

    const projectedVerts = poly.verts.map(([x, y, z]) => {
      const p = new THREE.Vector3(x - cx, y - cy, z - cz).applyMatrix4(mat);
      return {
        sx: 48 + p.x * scale,
        sy: 38 - p.y * scale,
        depth: p.z,
      };
    });

    return poly.faces
      .map((f, fi) => {
        const pts = f.indices.map((vi) => projectedVerts[vi]);
        const avgDepth = pts.reduce((sum, pt) => sum + pt.depth, 0) / (pts.length || 1);
        const pointsStr = pts.map((p) => `${p.sx.toFixed(1)},${p.sy.toFixed(1)}`).join(' ');
        // 2D screen-space signed area determines front-facing vs back-facing in mini preview
        let area2d = 0;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          area2d += a.sx * b.sy - b.sx * a.sy;
        }
        const facing = describeFaceFacing(poly, fi, objEuler);
        return {
          fi,
          pointsStr,
          avgDepth,
          frontFacing: area2d < 0,
          facing,
          vertCount: f.indices.length,
        };
      })
      .sort((a, b) => a.avgDepth - b.avgDepth);
  }, [isSolid3D, polyVersion, miniOrbit.yaw, miniOrbit.pitch]);

  const faceListMeta = useMemo(() => {
    if (!isSolid3D || !polyRef.current) return [];
    const poly = polyRef.current;
    const oCur = objRef.current;
    const objEuler = oCur
      ? new THREE.Euler(
          (oCur.inc * Math.PI) / 180,
          (oCur.gi * Math.PI) / 180,
          ((oCur.roll || 0) * Math.PI) / 180,
          'YXZ'
        )
      : undefined;
    return poly.faces.map((f, fi) => ({
      fi,
      label: f.label || (fi === 0 ? 'Tapa' : `Cara ${fi + 1}`),
      facing: describeFaceFacing(poly, fi, objEuler),
      vertCount: f.indices.length,
    }));
  }, [isSolid3D, polyVersion]);

  const o = objRef.current;
  const crosses = cruza(vertices);
  const area = areaP(vertices);
  const perim = perimP(vertices, 1, 1);
  const primaryIdx = selectedIndices[0] ?? 0;
  const axisInfo = describeEditorAxes(o, is2DMode, faceBasisRef.current);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3">
      <div className="w-[min(1100px,97vw)] h-[min(740px,93vh)] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-sky-600 dark:text-sky-400">
              Nodos, caras laterales y división ({o?.nombre})
            </h2>
            <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400 truncate">
              {toolMode === 'knife'
                ? 'Hacé clic en 2 puntos (vértices, medios o bordes) para trazar un corte. Clic derecho o Esc cancela el trazo.'
                : 'Arrastrá nodos (Ctrl/Mayús para varios). Elegí cualquier cara lateral en el visor 3D para editar sus nodos.'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!hasExtracted && (
              <button
                type="button"
                onClick={handleCancel}
                className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancelar</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDone}
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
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
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={(e) => {
              e.preventDefault();
              const r = e.currentTarget.getBoundingClientRect();
              zoom(
                e.deltaY < 0 ? 1.15 : 1 / 1.15,
                e.clientX - r.left,
                e.clientY - r.top
              );
            }}
            className="flex-1 min-w-0 min-h-0 bg-zinc-100 dark:bg-zinc-950 touch-none cursor-crosshair"
          />

          {/* Side Controls */}
          <div className="w-full md:w-[348px] shrink-0 border-t md:border-t-0 md:border-l border-zinc-200 dark:border-zinc-800 p-3 flex flex-col gap-2.5 overflow-y-auto cad-scroll text-xs">
            {/* 3D Interactive Face Selector & Orientation */}
            <div className="p-2.5 rounded-lg border border-sky-200/80 dark:border-sky-800/70 bg-sky-50/50 dark:bg-sky-950/20 space-y-2">
              <div className="flex items-center gap-2.5">
                {isSolid3D && (
                  <div className="shrink-0 space-y-1">
                    <svg
                      viewBox="0 0 96 76"
                      className="w-[96px] h-[76px] rounded border border-zinc-200 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/90 touch-none cursor-grab active:cursor-grabbing select-none"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        miniOrbitDragRef.current = {
                          x: e.clientX,
                          y: e.clientY,
                          yaw: miniOrbit.yaw,
                          pitch: miniOrbit.pitch,
                          moved: false,
                        };
                      }}
                      onPointerMove={(e) => {
                        const md = miniOrbitDragRef.current;
                        if (!md) return;
                        const dx = e.clientX - md.x;
                        const dy = e.clientY - md.y;
                        if (Math.hypot(dx, dy) >= 3) md.moved = true;
                        if (md.moved) {
                          setMiniOrbit({
                            yaw: md.yaw - dx * 0.015,
                            pitch: clamp(md.pitch + dy * 0.015, -1.45, 1.45),
                          });
                        }
                      }}
                      onPointerUp={(e) => {
                        const md = miniOrbitDragRef.current;
                        miniOrbitDragRef.current = null;
                        if (md && !md.moved) {
                          const target = e.target as SVGElement;
                          const fiAttr = target.getAttribute('data-face-idx');
                          if (fiAttr !== null) {
                            handleSelectFace(Number(fiAttr));
                          }
                        }
                      }}
                      aria-label="Selector 3D de caras del objeto"
                    >
                      {miniPreviewFaces.map((mf) => {
                        const isSel = mf.fi === activeFaceIdx;
                        return (
                          <polygon
                            key={mf.fi}
                            data-face-idx={mf.fi}
                            points={mf.pointsStr}
                            className={
                              isSel
                                ? 'fill-sky-500/80 stroke-amber-400 cursor-pointer'
                                : mf.frontFacing
                                  ? 'fill-zinc-300/75 dark:fill-zinc-700/80 hover:fill-sky-400/50 stroke-zinc-500 dark:stroke-zinc-500 cursor-pointer'
                                  : 'fill-zinc-200/20 dark:fill-zinc-800/25 stroke-zinc-400/40 dark:stroke-zinc-600/40 cursor-pointer'
                            }
                            strokeWidth={isSel ? 1.8 : 0.9}
                          />
                        );
                      })}
                    </svg>
                    <div className="flex justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => setMiniOrbit({ yaw: 0, pitch: 1.4 })}
                        className="px-1 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-[9px]"
                        title="Ver desde arriba"
                      >
                        Top
                      </button>
                      <button
                        type="button"
                        onClick={() => setMiniOrbit({ yaw: 0, pitch: 0.1 })}
                        className="px-1 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-[9px]"
                        title="Ver de frente"
                      >
                        Frente
                      </button>
                      <button
                        type="button"
                        onClick={() => setMiniOrbit({ yaw: -Math.PI / 2, pitch: 0.1 })}
                        className="px-1 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-[9px]"
                        title="Ver de costado"
                      >
                        Lat.
                      </button>
                    </div>
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-0.5 text-[11px]">
                  <div className="font-semibold text-sky-700 dark:text-sky-300 truncate flex items-center gap-1">
                    {isSolid3D && <Box className="w-3 h-3 shrink-0" />}
                    <span className="truncate">{axisInfo.planeTitle}</span>
                  </div>
                  <div className="text-zinc-600 dark:text-zinc-300 truncate">
                    <span className="font-semibold text-red-500">x</span> → {axisInfo.xLabel}
                  </div>
                  <div className="text-zinc-600 dark:text-zinc-300 truncate">
                    <span className="font-semibold text-emerald-500">y</span> → {axisInfo.yLabel}
                  </div>
                  {!is2DMode && o && (
                    <div className="text-zinc-500 dark:text-zinc-400 truncate">
                      Normal cara: {axisInfo.nLabel}
                    </div>
                  )}
                  {isSolid3D && (
                    <div className="text-[10px] text-zinc-400 leading-tight">
                      Arrastrá la figura 3D para girar y tocá una cara para editarla.
                    </div>
                  )}
                </div>
              </div>

              {isSolid3D && faceListMeta.length > 0 && (
                <label className="flex items-center justify-between gap-2 pt-1 border-t border-sky-200/60 dark:border-sky-800/40">
                  <span className="text-[10.5px] font-medium text-zinc-600 dark:text-zinc-300 shrink-0">
                    Cara ({faceListMeta.length}):
                  </span>
                  <select
                    value={activeFaceIdx}
                    onChange={(e) => handleSelectFace(Number(e.target.value))}
                    className="flex-1 min-w-0 px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[11px]"
                  >
                    {faceListMeta.map((fm) => (
                      <option key={fm.fi} value={fm.fi}>
                        C{fm.fi + 1} · {fm.label} ({fm.facing}) · {fm.vertCount}n
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            {/* Tool Mode Switch */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700">
              <button
                type="button"
                onClick={() => {
                  knifeStartRef.current = null;
                  setHasKnifeStart(false);
                  setToolMode('edit');
                }}
                className={`px-2 py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  toolMode === 'edit'
                    ? 'bg-white dark:bg-zinc-900 text-sky-600 dark:text-sky-400 shadow-xs border border-zinc-200 dark:border-zinc-700'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <MousePointer2 className="w-3.5 h-3.5" />
                <span>Editar nodos</span>
              </button>
              <button
                type="button"
                onClick={() => setToolMode('knife')}
                className={`px-2 py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  toolMode === 'knife'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Cuchillo</span>
              </button>
            </div>

            {/* Viewport & Snap */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => zoom(1.25)}
                className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                title="Acercar"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => zoom(1 / 1.25)}
                className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                title="Alejar"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={fitView}
                className="flex-1 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Ver toda</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 items-center">
              <label className="flex items-center justify-between gap-1">
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Salto</span>
                <select
                  value={snap}
                  onChange={(e) => setSnap(Number(e.target.value))}
                  className="px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 font-mono-num text-[11px]"
                >
                  {is2DMode ? (
                    <>
                      <option value={0.001}>0,1 cm</option>
                      <option value={0.0025}>0,25 cm</option>
                      <option value={0.005}>0,5 cm</option>
                      <option value={0.01}>1 cm</option>
                      <option value={0.02}>2 cm</option>
                      <option value={0.05}>5 cm</option>
                      <option value={0}>libre</option>
                    </>
                  ) : (
                    <>
                      <option value={0.1}>0,1 m</option>
                      <option value={0.05}>0,05 m</option>
                      <option value={0.25}>0,25 m</option>
                      <option value={0.5}>0,5 m</option>
                      <option value={0}>libre</option>
                    </>
                  )}
                </select>
              </label>

              {(!isSolid3D || activeFaceIdx === 0) && (
                <label className="flex items-center justify-end gap-1.5 cursor-pointer">
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Imán vecinos
                  </span>
                  <input
                    type="checkbox"
                    checked={snapToGuides}
                    onChange={(e) => setSnapToGuides(e.target.checked)}
                    className="accent-sky-500"
                  />
                </label>
              )}
            </div>

            {/* Blender-style Topological Face Subdivision (3D solids) */}
            {isSolid3D && (
              <div className="p-2.5 rounded-lg border border-sky-200/80 dark:border-sky-800/70 bg-sky-50/40 dark:bg-sky-950/20 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 flex items-center gap-1">
                    <Grid2x2 className="w-3.5 h-3.5" />
                    <span>Subdividir caras (crear facetas)</span>
                  </span>
                  <label className="flex items-center gap-1 text-[10.5px]">
                    <span className="text-zinc-500 dark:text-zinc-400">Cortes:</span>
                    <input
                      type="number"
                      min={1}
                      max={4}
                      value={faceSubdivCuts}
                      onChange={(e) =>
                        setFaceSubdivCuts(clamp(Number(e.target.value) || 1, 1, 4))
                      }
                      className="w-10 font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[11px]"
                    />
                  </label>
                </div>
                <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 leading-snug">
                  Agrega puntos medios en las aristas y divide la cara en{' '}
                  {(faceSubdivCuts + 1) ** 2} facetas editables (malla sellada).
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSubdivideFaces(false)}
                    className="px-2 py-1.5 rounded border border-sky-500/70 bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 font-semibold text-[11px] whitespace-nowrap"
                  >
                    Esta cara (×{(faceSubdivCuts + 1) ** 2})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubdivideFaces(true)}
                    className="px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 font-medium text-[11px] whitespace-nowrap"
                  >
                    Todo el cuerpo
                  </button>
                </div>
                {polyRef.current && polyRef.current.faces.length > 6 && (
                  <button
                    type="button"
                    onClick={handleMergeCoplanarFaces}
                    className="w-full px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[10.5px] font-medium text-zinc-600 dark:text-zinc-300"
                    title="Fusiona facetas vecinas que siguen en un mismo plano"
                  >
                    Unir facetas planas (limpiar división)
                  </button>
                )}
              </div>
            )}

            {/* Subdivide Edges Section */}
            <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/40 space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
                  Subdividir aristas (lados)
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedEdges(vertices.map((_, i) => i))}
                    className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[10px]"
                  >
                    Todos
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedEdges([])}
                    className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[10px]"
                  >
                    Ninguno
                  </button>
                </div>
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {selectedEdges.length === 0
                  ? `Se subdividirán todos los lados (${vertices.length}) de esta cara.`
                  : `Lados elegidos: ${selectedEdges
                      .slice()
                      .sort((a, b) => a - b)
                      .map((i) => `L${i + 1}`)
                      .join(', ')}`}
              </div>
              <div className="flex items-center gap-1.5">
                <label className="flex items-center gap-1 text-[11px] shrink-0">
                  <span className="text-zinc-500 dark:text-zinc-400">Partes:</span>
                  <input
                    type="number"
                    min={2}
                    max={24}
                    value={subdivCount}
                    onChange={(e) => setSubdivCount(clamp(Number(e.target.value) || 2, 2, 24))}
                    className="w-12 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleSubdivideEdges}
                  className="flex-1 px-2 py-1 rounded border border-amber-400/70 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 font-semibold text-[11px] whitespace-nowrap"
                >
                  Subdividir ({selectedEdges.length || vertices.length})
                </button>
              </div>
            </div>

            {/* Split / Knife / Grid Section */}
            <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/40 space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 flex items-center gap-1">
                  <Split className="w-3.5 h-3.5 text-rose-500" />
                  <span>
                    {use3DBisect ? 'Cortar cuerpo 3D desde esta cara' : 'Cortar y dividir en partes'}
                  </span>
                </span>
                {cuts.length > 0 && (
                  <span className="text-[10.5px] font-mono-num text-rose-500 font-semibold">
                    {cuts.length} corte{cuts.length === 1 ? '' : 's'}
                  </span>
                )}
              </div>

              {selectedIndices.length === 2 && (
                <button
                  type="button"
                  onClick={handleConnectTwoNodesCut}
                  className="w-full px-2 py-1 rounded border border-rose-400/70 bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 font-semibold text-[11px] flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <Scissors className="w-3 h-3" />
                  <span>
                    Cortar V{selectedIndices[0] + 1} → V{selectedIndices[1] + 1}
                  </span>
                </button>
              )}

              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={gridCols}
                  onChange={(e) => setGridCols(clamp(Number(e.target.value) || 1, 1, 10))}
                  className="w-11 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs"
                  title="Columnas"
                />
                <span className="text-zinc-400">×</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={gridRows}
                  onChange={(e) => setGridRows(clamp(Number(e.target.value) || 1, 1, 10))}
                  className="w-11 font-mono-num px-1.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs"
                  title="Filas"
                />
                <button
                  type="button"
                  onClick={handleGridSplit}
                  className="flex-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11px] font-medium flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <Grid2x2 className="w-3 h-3" />
                  <span>Grilla {gridCols}×{gridRows}</span>
                </button>
              </div>

              {hasKnifeStart && (
                <button
                  type="button"
                  onClick={() => {
                    knifeStartRef.current = null;
                    setHasKnifeStart(false);
                    draw();
                  }}
                  className="w-full px-2 py-1 rounded border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 text-[11px]"
                >
                  Cancelar trazo actual (Esc)
                </button>
              )}

              {cuts.length > 0 && (
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setCuts((prev) => prev.slice(0, -1))}
                    className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11px] flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Deshacer corte</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCuts([])}
                    className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[11px] whitespace-nowrap"
                  >
                    Limpiar cortes
                  </button>
                </div>
              )}

              {cuts.length > 0 && activePartCount < 2 && (
                <div className="text-[10.5px] text-amber-600 dark:text-amber-400 leading-snug">
                  El trazo todavía no cruza la cara de lado a lado (tocá dos bordes o nodos para dividirla).
                </div>
              )}

              {/* Split Preview, Extraction & Deletion */}
              {activePartCount >= 2 && (
                <div className="pt-1.5 border-t border-zinc-200 dark:border-zinc-700/70 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {activePartCount} {use3DBisect ? 'bloques 3D' : 'partes detectadas'}
                    </span>
                    <label className="flex items-center gap-1 text-[10.5px] text-zinc-500 dark:text-zinc-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={distinctColors}
                        onChange={(e) => setDistinctColors(e.target.checked)}
                        className="accent-sky-500"
                      />
                      <span>Colores distintos</span>
                    </label>
                  </div>

                  <div className="max-h-24 overflow-y-auto cad-scroll space-y-1 pr-0.5">
                    {use3DBisect
                      ? slicedSolids.map((solid, idx) => {
                          const vol = computePolyhedronVolume(solid);
                          const col = PART_COLORS[idx % PART_COLORS.length];
                          const active = idx === selectedPartIdx;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setSelectedPartIdx(idx)}
                              className={`w-full px-2 py-1 rounded border text-left flex items-center justify-between gap-2 text-[11px] ${
                                active
                                  ? 'border-amber-400 bg-amber-50/70 dark:bg-amber-950/30 font-semibold'
                                  : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800/70'
                              }`}
                            >
                              <span className="flex items-center gap-1.5">
                                <span
                                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                                  style={{ backgroundColor: col }}
                                />
                                <span>Bloque S{idx + 1}</span>
                                <span className="text-[10px] text-zinc-400">
                                  ({solid.faces.length} caras)
                                </span>
                              </span>
                              <span className="font-mono-num">{fmt(vol)} m³</span>
                            </button>
                          );
                        })
                      : splitParts.map((part, idx) => {
                          const pArea =
                            Math.abs(signedPolygonArea(part)) * unitMul * unitMul;
                          const col = PART_COLORS[idx % PART_COLORS.length];
                          const active = idx === selectedPartIdx;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setSelectedPartIdx(idx)}
                              className={`w-full px-2 py-1 rounded border text-left flex items-center justify-between gap-2 text-[11px] ${
                                active
                                  ? 'border-amber-400 bg-amber-50/70 dark:bg-amber-950/30 font-semibold'
                                  : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800/70'
                              }`}
                            >
                              <span className="flex items-center gap-1.5">
                                <span
                                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                                  style={{ backgroundColor: col }}
                                />
                                <span>Parte P{idx + 1}</span>
                                <span className="text-[10px] text-zinc-400">
                                  ({part.length} nodos)
                                </span>
                              </span>
                              <span className="font-mono-num">
                                {fmt(pArea)} {areaSuffix}
                              </span>
                            </button>
                          );
                        })}
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      disabled={!canExtractSelected}
                      onClick={handleExtractSelectedPart}
                      className="px-2 py-1.5 rounded border border-sky-500/70 bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 font-semibold text-[11px] disabled:opacity-40 whitespace-nowrap"
                    >
                      Extraer {use3DBisect ? `S${selectedPartIdx + 1}` : `P${selectedPartIdx + 1}`}
                    </button>
                    <button
                      type="button"
                      disabled={!canExtractSelected}
                      onClick={handleDeleteSelectedPart}
                      className="px-2 py-1.5 rounded border border-red-400/70 bg-red-500/15 hover:bg-red-500/25 text-red-700 dark:text-red-300 font-semibold text-[11px] disabled:opacity-40 flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Borrar {use3DBisect ? `S${selectedPartIdx + 1}` : `P${selectedPartIdx + 1}`}</span>
                    </button>
                  </div>
                  {!canExtractSelected && !use3DBisect && (
                    <div className="text-[10px] text-amber-600 dark:text-amber-400 leading-tight">
                      Esta pieza divide el resto en partes desconectadas o con hueco; usá
                      &ldquo;Separar todo&rdquo;.
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleSplitAllParts}
                    className="w-full px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] whitespace-nowrap"
                  >
                    Separar todo ({activePartCount} objetos)
                  </button>
                </div>
              )}
            </div>

            {hasImageTex && (
              <div className="p-2 rounded-lg border border-amber-300/60 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/20 space-y-1.5">
                <div className="font-semibold text-[11px] text-amber-700 dark:text-amber-300">
                  Imagen de fondo (recorte)
                </div>
                <button
                  type="button"
                  onClick={() => setMoveImg((v) => !v)}
                  className={`w-full px-2 py-1 rounded border text-xs flex items-center justify-center gap-1 ${
                    moveImg
                      ? 'border-amber-500 bg-amber-500 text-white font-semibold'
                      : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800'
                  }`}
                >
                  <Hand className="w-3 h-3" />
                  <span>Mover imagen: {moveImg ? 'sí' : 'no'}</span>
                </button>
                <label className="flex items-center justify-between gap-2">
                  <span>Tamaño (%)</span>
                  <input
                    type="text"
                    value={imgScaleInput}
                    onChange={(e) => handleImageScale(e.target.value)}
                    className="w-20 font-mono-num px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                  />
                </label>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={handleFitImage}
                    className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[11px]"
                  >
                    Encajar
                  </button>
                  <button
                    type="button"
                    onClick={handleOriginalRatio}
                    className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[11px]"
                  >
                    Proporción real
                  </button>
                </div>
              </div>
            )}

            {/* Vertices List */}
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                Nodos de la cara (x ; y en {is2DMode ? 'cm' : 'm'})
              </span>
              <span className="text-[10.5px] font-mono-num text-zinc-400">
                {selectedIndices.length > 1
                  ? `${selectedIndices.length} elegidos`
                  : `V${primaryIdx + 1}`}
              </span>
            </div>
            <div className="flex-1 min-h-[110px] max-h-[180px] overflow-y-auto cad-scroll space-y-1 pr-1">
              {vertices.map((_, i) => {
                const isSel = selectedIndices.includes(i);
                return (
                  <div
                    key={i}
                    className={`flex items-center gap-1 p-1 rounded border ${
                      isSel
                        ? 'border-amber-400 bg-amber-50/70 dark:bg-amber-950/30'
                        : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        if (e.ctrlKey || e.metaKey || e.shiftKey) {
                          setSelectedIndices((prev) =>
                            prev.includes(i)
                              ? prev.length > 1
                                ? prev.filter((x) => x !== i)
                                : prev
                              : [...prev, i]
                          );
                        } else {
                          setSelectedIndices([i]);
                        }
                      }}
                      className={`px-1.5 py-0.5 rounded text-[11px] font-mono-num font-bold shrink-0 ${
                        isSel
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-zinc-200 dark:bg-zinc-700'
                      }`}
                    >
                      V{i + 1}
                    </button>
                    <span className="text-[11px] text-zinc-500">x=</span>
                    <input
                      type="text"
                      value={coordInputs[i]?.[0] ?? ''}
                      onFocus={() => setFocusedCell(`${i}-0`)}
                      onBlur={() => {
                        setFocusedCell(null);
                        syncCoordInputs(vRef.current, null);
                      }}
                      onChange={(e) => handleVertexInput(i, 0, e.target.value)}
                      className="w-16 font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs"
                    />
                    <span className="text-[11px] text-zinc-500">y=</span>
                    <input
                      type="text"
                      value={coordInputs[i]?.[1] ?? ''}
                      onFocus={() => setFocusedCell(`${i}-1`)}
                      onBlur={() => {
                        setFocusedCell(null);
                        syncCoordInputs(vRef.current, null);
                      }}
                      onChange={(e) => handleVertexInput(i, 1, e.target.value)}
                      className="w-16 font-mono-num px-1 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs"
                    />
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={
                selectedIndices.length === 0 ||
                (!editingFaceDirectlyIn3D() &&
                  vertices.length - selectedIndices.length < 3) ||
                (editingFaceDirectlyIn3D() &&
                  (polyRef.current?.faces.length ?? 0) <= 4)
              }
              onClick={handleRemoveSelectedVertices}
              title="Quitar nodo o disolver vértice (Supr / Retroceso)"
              className="w-full px-2.5 py-1.5 rounded border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-red-600 dark:text-red-400 font-medium flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>
                {selectedIndices.length > 1
                  ? `Quitar ${selectedIndices.length} nodos elegidos`
                  : `Quitar nodo (V${primaryIdx + 1})`}
              </span>
            </button>

            <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 text-[11px] space-y-0.5">
              <div>
                {vertices.length} nodos · Área cara ={' '}
                <b className="font-mono-num">
                  {fmt(area * unitMul * unitMul)} {areaSuffix}
                </b>{' '}
                · Perím. ={' '}
                <b className="font-mono-num">
                  {fmt(perim * unitMul)} {unitSuffix}
                </b>
              </div>
              {crosses && (
                <div className="text-red-500 font-medium">
                  Los lados se cruzan: el área no es confiable.
                </div>
              )}
              {!o?.pts && o?.tipo === 'Círculo' && (
                <div className="text-zinc-500 dark:text-zinc-400">
                  Al editarlo, el círculo pasa a ser un polígono de 24 lados.
                </div>
              )}
              {!o?.pts && (o?.tipo === 'Cilindro' || o?.tipo === 'Cono') && (
                <div className="text-zinc-500 dark:text-zinc-400">
                  Esta figura se edita como un cuerpo poligonal de 24 lados.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import {
  A4_SIZE_M,
  CAMERA_FOV,
  PATTERNS,
  SHAPE_DEFS,
} from '../constants/shapes';
import type {
  AlignKind,
  AlignReference,
  CameraKeyframe,
  CameraMode,
  DefaultMeasureUnit,
  EngineSnapshot,
  ImageLibEntry,
  KeyframePlaybackState,
  MeasureKind,
  MeasureLabelView,
  MeasureUnit,
  MeasureView,
  MeasurementData,
  MeshEditStateView,
  MeshEditSubMode,
  MeshLibEntry,
  MultiSelectionView,
  PatternName,
  PendingPlacement,
  PlacementTagView,
  SceneGroup,
  SceneGroupView,
  SceneObject,
  SceneObjectView,
  SelectionBoxView,
  SerializedScene,
  ShapeType,
  SheetOrientation,
  SheetSerialized,
  SheetSummaryView,
  SolarTriangleMetrics,
  StickyNoteColor,
  StickyNoteItemView,
  StickyNoteOverlayView,
  StickyNoteSerialized,
  TextConfig,
  TextureConfig,
  ThemeMode,
  TransformGizmoMode,
  Vec3,
  ViewPreset,
  WorkspaceDim,
  WorkspaceMode,
} from '../types/scene';
import {
  buildObjExport,
  downloadBlob,
  exportPdfDocument,
  type PdfPageExportInput,
} from '../utils/exporters';
import {
  caras,
  ensureBoxUVAndGroups,
  geomExt,
  geomPoly,
  matForShape,
  unit,
  uvCuerpo,
} from '../utils/geometry';
import {
  buildConvexHullObj,
  buildPlanarFigureFromPoints,
  computeMeshMetrics,
  findBestDragSnap,
  findBestScreenSnap,
  getLocalSnapFeatures,
  segmentTransformFromEndpoints,
  type SnapKind,
  userToWorld,
  worldToUser,
} from '../utils/geometrySnap';
import { clamp, fmt, formatoAngulo, formatoDistancia, ptsDe } from '../utils/math';
import {
  computeRotationAngleOnPlane,
  computeScreenGizmoScale,
  GIZMO_AXIS_COLORS,
  getGizmoAxisWorld,
  getRotationPlaneBasis,
  type GizmoAxis,
  type GizmoHandleAxis,
  type GizmoOp,
  projectRayOntoAxisLine,
  snapGizmoRotationDeg,
  snapGizmoScaleFactor,
  wrapSignedAngleRad,
} from '../utils/gizmoMath';
import {
  buildEditAllEdgesGeometry,
  buildEditEdgeSubsetGeometry,
  buildEditFacePickGeometry,
  buildEditFacesOverlayGeometry,
  buildMeshEditGizmo,
  buildMeshEditTransform,
  type MeshEditGizmoAxis,
  type MeshEditGizmoHandle,
  type MeshEditTransform,
  pickMeshEditEdgeScreen,
  pickMeshEditVertexScreen,
  polyVertToWorld,
  worldVecToUser,
} from '../utils/meshEditHelpers';
import {
  buildBufferGeometryFromPolyhedron,
  buildPolygonEdgeGeometryFromPolyhedron,
  canonicalEdgeKey,
  clonePolyhedron,
  computeFaceNormal,
  computePolyFaceArea3D,
  computePolyhedronBounds,
  dissolvePolyhedronVertices,
  ensurePlanarFaces,
  extractUniquePolyEdges,
  mergeCoplanarFacePolygons,
  parseEdgeKey,
  polyhedronFromBox,
  polyhedronFromCone,
  polyhedronFromCylinder,
  polyhedronFromExtruded,
  polyhedronFromObj,
  polyhedronFromPyramid,
  polyhedronFromSphere,
  polyhedronFromTriangularPrism,
  polyhedronToObjAndBounds,
  subdividePolyhedronEdges,
  subdividePolyhedronFaces,
  type PolyhedronData,
  type Vec3Tuple,
} from '../utils/polyhedron';
import {
  buildUserAxisDeltaQuaternion,
  computeAlignmentDelta,
  computeRotatedLocalScaleFactors,
  rotateUserPoseAroundPivot,
  segmentIntersectsRect2D,
} from '../utils/selectionMath';
import { autoDel, autoPut, validarEscena } from '../utils/storage';
import {
  clampSunAzimuth,
  clampSunElevation,
  computeShadowHorizontalDirWorld,
  computeSolarTriangleFromWorldPoints,
  computeSunDirectionWorld,
  computeSunLightCameraParams,
  DEFAULT_SUN_AZIMUTH_DEG,
  DEFAULT_SUN_ELEVATION_DEG,
  type SolarTriangleData,
} from '../utils/solarMath';
import {
  drawTextOnContext,
  imageFileToResizedDataUrl,
  texCanvas,
} from '../utils/textures';

interface HistoryFrame {
  s: {
    dim: WorkspaceDim;
    colDef: boolean;
    shadowDef: boolean;
    sunElevationDeg: number;
    sunAzimuthDeg: number;
    showSunGuide: boolean;
    grupos: { g: SceneGroup; nombre: string; lk: boolean; gi: number; inc: number }[];
    objs: {
      o: SceneObject;
      tipo: ShapeType;
      nombre: string;
      p: Vec3;
      d: Vec3;
      base: Vec3;
      gi: number;
      inc: number;
      roll: number;
      co: string;
      wf: boolean;
      opacity: number;
      shininess: number;
      specularColor: string;
      showDims: boolean;
      castShadow: boolean;
      showSunRay: boolean;
      lk: boolean;
      col: boolean;
      pts: [number, number][] | null;
      f0: ShapeType | null;
      sg: number;
      mesh?: string | null;
      exacto: boolean;
      txt: TextConfig | null;
      tex: TextureConfig | null;
      g: SceneGroup | null;
    }[];
    mediciones: MeasurementData[];
    notas: {
      id: string;
      targetObj: SceneObject;
      text: string;
      anchor: Vec3;
      offset: Vec3;
      color: StickyNoteColor;
      minimized: boolean;
    }[];
  };
  k: string;
}

interface MeasureVisual {
  id: string;
  kind: MeasureKind;
  a: THREE.Vector3;
  b: THREE.Vector3;
  c?: THREE.Vector3;
  group: THREE.Group;
  line: THREE.Line | THREE.LineSegments;
  arc?: THREE.Line;
  points: THREE.Mesh[];
}

interface StickyNoteVisual {
  id: string;
  targetObj: SceneObject;
  text: string;
  anchor: Vec3;
  offset: Vec3;
  color: StickyNoteColor;
  minimized: boolean;
  group: THREE.Group;
  pin: THREE.Mesh;
  tip: THREE.Mesh;
  line: THREE.Line;
}

const STICKY_NOTE_HEX: Record<StickyNoteColor, number> = {
  amber: 0xfbbf24,
  sky: 0x38bdf8,
  emerald: 0x34d399,
  rose: 0xfb7185,
  violet: 0xa78bfa,
};

export interface EngineCallbacks {
  onStateChange: (snapshot: EngineSnapshot) => void;
  onMeasureLabelsChange: (labels: MeasureLabelView[]) => void;
  onStickyNotesChange: (notes: StickyNoteOverlayView[]) => void;
  onNoteCreated?: (noteId: string) => void;
  onUserSelection?: () => void;
  onPlacementTagChange: (tag: PlacementTagView) => void;
  onSelectionBoxChange?: (box: SelectionBoxView) => void;
  onToast: (type: 'info' | 'success' | 'warning' | 'error', message: string) => void;
}

const MAXH = 30;
const RAD = 0.25;

export class SceneEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private theme: ThemeMode;

  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private controls!: OrbitControls;
  private spaceGroup: THREE.Group | null = null;
  private shadowFloorMesh: THREE.Mesh | null = null;
  private sunRayGroup: THREE.Group | null = null;
  private sunRayLabels: {
    id: string;
    world: THREE.Vector3;
    text: string;
    fontSizePx?: number;
  }[] = [];
  private d1Light!: THREE.DirectionalLight;
  private sunLight!: THREE.DirectionalLight;
  private isSwGl = false;
  private placementMarker: THREE.Group | null = null;
  private snapMarker: THREE.Group | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private rafId = 0;
  private resizeObserver: ResizeObserver | null = null;
  private webglError: string | null = null;
  private isDisposed = false;

  // Scene state
  private workspaceMode: WorkspaceMode = '3d';
  private sheetOrientation: SheetOrientation = 'portrait';
  private sheets: SheetSerialized[] = [];
  private activeSheetIndex = 0;
  private sheetIdc = 1;
  private dim: WorkspaceDim = { x: 4, y: 3, z: 2.5 };
  private colDef = false;
  private shadowDef = false;
  private sunElevationDeg = DEFAULT_SUN_ELEVATION_DEG;
  private sunAzimuthDeg = DEFAULT_SUN_AZIMUTH_DEG;
  private showSunGuide = false;
  private paso = 0.5;
  private markerScale2D = 1;
  private transformGizmoEnabled = true;
  private transformGizmoMode: TransformGizmoMode = 'all';
  private vertexSnap = true;
  private snapInfo: { kind: SnapKind; label: string } | null = null;
  private dirty = false;
  private needsRender = true;

  private objs: SceneObject[] = [];
  private grupos: SceneGroup[] = [];
  private marc = new Set<SceneObject>();
  private sel: SceneObject | null = null;
  private selG: SceneGroup | null = null;

  private hl: THREE.BoxHelper | null = null;
  private hg: THREE.Box3Helper | null = null;
  private hm: THREE.BoxHelper[] = [];
  private hmBox: THREE.Box3Helper | null = null;

  private gizmoGroup: THREE.Group | null = null;
  private gizmoGuideGroup: THREE.Group | null = null;
  private gizmoHandles: {
    key: string;
    op: GizmoOp;
    axis: GizmoHandleAxis;
    collider: THREE.Mesh;
    materials: THREE.MeshBasicMaterial[];
    baseColor: number;
    hoverColor: number;
  }[] = [];
  private gizmoStructureSig = '';
  private hoveredGizmoKey: string | null = null;
  private gizmoDrag: {
    op: GizmoOp;
    axis: GizmoHandleAxis;
    key: string;
    pointerId: number;
    targets: SceneObject[];
    kind: 'obj' | 'group' | 'multi';
    pivotStartW: THREE.Vector3;
    basePivotScaleW: THREE.Vector3;
    baseSize: Vec3;
    gizmoScaleAtStart: number;
    startClientX: number;
    startClientY: number;
    axisWorld: THREE.Vector3;
    t0: number;
    lastT: number;
    uAxis: THREE.Vector3;
    vAxis: THREE.Vector3;
    lastAngleRad: number | null;
    accumAngleRad: number;
    screenPivot: { x: number; y: number } | null;
    prevClientX: number;
    prevClientY: number;
    startGroupRot: { gi: number; inc: number } | null;
    startMarcRot: { gi: number; inc: number } | null;
    items: {
      o: SceneObject;
      p: Vec3;
      d: Vec3;
      gi: number;
      inc: number;
      roll: number;
      endpoints?: { a: Vec3; b: Vec3 };
    }[];
    moved: boolean;
  } | null = null;

  // Direct 3D Mesh Edit Mode state
  private meshEditGroup: THREE.Group | null = null;
  private meshEditGizmoGroup: THREE.Group | null = null;
  private meshEditGizmoHandles: MeshEditGizmoHandle[] = [];
  private meshEditGizmoSig = '';
  private hoveredMeshEditGizmoKey: string | null = null;
  private meshEdit: {
    uid: number;
    o: SceneObject;
    baseP: Vec3;
    tr: MeshEditTransform;
    poly: PolyhedronData;
    subMode: MeshEditSubMode;
    selectedVerts: Set<number>;
    selectedEdges: Set<string>;
    selectedFaces: Set<number>;
    hoveredVert: number | null;
    hoveredEdge: string | null;
    hoveredFace: number | null;
    pickMesh: THREE.Mesh | null;
    triToFace: number[];
    vertInstanced: THREE.InstancedMesh | null;
    vertIndices: number[];
    selVertInstanced: THREE.InstancedMesh | null;
    selVertIndices: number[];
    undoStack: PolyhedronData[];
    redoStack: PolyhedronData[];
    dirty: boolean;
    xray: boolean;
    origState: {
      tipo: ShapeType;
      nombre: string;
      p: Vec3;
      d: Vec3;
      base: Vec3;
      f0: ShapeType | null;
      sg: number;
      pts: [number, number][] | null;
      exacto: boolean;
      tex: TextureConfig | null;
      tx: string;
      mesh: string | null | undefined;
    };
    dragDelta: Vec3 | null;
  } | null = null;
  private meshEditClickPending: {
    pointerId: number;
    x: number;
    y: number;
    additive: boolean;
  } | null = null;
  private meshEditDrag: {
    pointerId: number;
    axis: MeshEditGizmoAxis;
    key: string;
    pivotStartW: THREE.Vector3;
    axisWorld: THREE.Vector3;
    planeNormalW: THREE.Vector3;
    planeStartHitW: THREE.Vector3 | null;
    t0: number;
    lastT: number;
    startClientX: number;
    startClientY: number;
    startPoly: PolyhedronData;
    startVerts: Vec3Tuple[];
    targetVertIndices: number[];
    gizmoScaleAtStart: number;
    moved: boolean;
  } | null = null;

  private marcGi = 0;
  private marcInc = 0;
  private activeScaleSession: {
    key: string;
    mode: 'axis' | 'pct';
    baseSize: Vec3;
    basePivotW: THREE.Vector3;
    targetScale: Vec3;
    items: {
      o: SceneObject;
      p: Vec3;
      d: Vec3;
      gi: number;
      inc: number;
      roll: number;
      endpoints?: { a: Vec3; b: Vec3 };
    }[];
  } | null = null;

  private marqueeMode = false;
  private marqueeDrag: {
    pointerId: number;
    startX: number;
    startY: number;
    curX: number;
    curY: number;
    additive: boolean;
  } | null = null;

  private cnt = 0;
  private uidc = 0;
  private gcnt = 0;
  private imgc = 0;
  private meshc = 0;

  public imgLib: Record<string, ImageLibEntry> = {};
  public meshLib: Record<string, MeshLibEntry> = {};

  // Camera & Interaction
  private M: CameraMode = 'o';
  private yaw = 0;
  private pitch = 0;
  private eye = 1.6;
  private K: Record<string, boolean> = {};
  private orbitK: Record<string, boolean> = {};
  private emptyClickStart: { id: number; x: number; y: number } | null = null;
  private lateralIdx = 0;
  private lastVistaTargetKey: string | null = null;
  private lastVistaPreset: ViewPreset | null = null;
  private oPos = new THREE.Vector3();
  private oTgt = new THREE.Vector3();
  private camSaved: Partial<Record<CameraMode, { p: THREE.Vector3; yaw: number; pitch: number }>> = {};
  private walkStart: { x: number; y: number } | null = null;
  private lookDrag: { id: number; x: number; y: number; x0: number; y0: number } | null = null;
  private T0 = performance.now();

  // Drag / Placement / Measurement
  private pendingPlacement: PendingPlacement | null = null;
  private placementPos = { x: 2, y: 1.5 };
  private placementCursor3D: Vec3 = { x: 2, y: 1.5, z: 0 };
  private segmentMode = false;
  private segmentChain = true;
  private segmentStart: Vec3 | null = null;
  private segmentPreviewLine: THREE.Line | null = null;
  private drag: SceneObject | null = null;
  private dragM: SceneObject[] = [];
  private ray = new THREE.Raycaster();
  private m2 = new THREE.Vector2();
  private pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private pt = new THREE.Vector3();
  private off = new THREE.Vector3();
  private rc = new THREE.Raycaster();
  private _o = new THREE.Vector3();
  private _d = new THREE.Vector3();

  private measureMode = false;
  private measureKind: MeasureKind = 'dist';
  private measureParallel = false;
  private measureUnit: MeasureUnit = 'm';
  private defaultMeasureUnit: DefaultMeasureUnit = 'm';
  private angleAutoFloorSnap = false;
  private angleFloorOverride: boolean | null = null;
  private measurePoints: THREE.Vector3[] = [];
  private measurePreview: MeasureVisual | null = null;
  private measurements: MeasureVisual[] = [];
  private measIdc = 0;
  private selectedMeasureId: string | null = null;
  private selectedMeasureVertexIdx: 0 | 1 | 2 | null = null;
  private relocatingMeasureVertex: { id: string; vertexIdx: 0 | 1 | 2 } | null = null;
  private dragMeasure: {
    m: MeasureVisual;
    vIdx: 0 | 1 | 2;
    planeY: number;
    startClient: { x: number; y: number };
    moved: boolean;
  } | null = null;

  private noteMode = false;
  private notesVisible = true;
  private stickyNotes: StickyNoteVisual[] = [];
  private noteIdc = 0;
  private selectedNoteId: string | null = null;
  private dragNotePin: {
    note: StickyNoteVisual;
    startClient: { x: number; y: number };
    moved: boolean;
  } | null = null;
  private meshTexCache = new WeakMap<
    THREE.Mesh,
    {
      origGeom: THREE.BufferGeometry;
      boxGeom?: THREE.BufferGeometry;
      origMat: THREE.Material | THREE.Material[];
    }
  >();

  // History & Autosave
  private H: HistoryFrame[] = [];
  private R: HistoryFrame[] = [];
  private cur: HistoryFrame | null = null;
  private commitTimer: ReturnType<typeof setTimeout> | null = null;
  private autoTimer: ReturnType<typeof setTimeout> | null = null;
  private modalPauseCount = 0; // Pauses commit/canvas interaction when vertex/text editor open
  private lastMeasureLabelsSig = '__init__';
  private lastStickyNotesSig = '__init__';

  // Camera Keyframes (Presentación)
  private keyframes: CameraKeyframe[] = [];
  private kfPlayback: KeyframePlaybackState = {
    playing: false,
    paused: false,
    loop: false,
    durationSec: 2.5,
    progress: 0,
    activeIndex: 0,
  };
  private kfLastEmitTime = 0;
  private singleTween: {
    fromPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toPos: THREE.Vector3;
    toTarget: THREE.Vector3;
    elapsed: number;
    duration: number;
  } | null = null;

  constructor(
    container: HTMLElement,
    callbacks: EngineCallbacks,
    initialTheme: ThemeMode = 'dark',
    initialMeasureUnit: MeasureUnit = 'm',
    initialDefaultMeasureUnit: DefaultMeasureUnit = 'm',
    initialMarkerScale2D = 1,
    initialTransformGizmoEnabled = true,
    initialTransformGizmoMode: TransformGizmoMode = 'all'
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.theme = initialTheme;
    this.measureUnit = initialMeasureUnit;
    this.defaultMeasureUnit = initialDefaultMeasureUnit;
    this.markerScale2D = clamp(initialMarkerScale2D || 1, 0.3, 3.0);
    this.transformGizmoEnabled = initialTransformGizmoEnabled;
    this.transformGizmoMode = initialTransformGizmoMode;
    this.init();
  }

  private getWidth(): number {
    return Math.max(1, this.container.clientWidth || window.innerWidth);
  }

  private getHeight(): number {
    return Math.max(1, this.container.clientHeight || window.innerHeight);
  }

  private detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
    if (!gl) return true;
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const r = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      return /SwiftShader|llvmpipe|Software/i.test(r);
    } catch {
      return false;
    }
  }

  private init(): void {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(
      this.theme === 'dark' ? 0x1c1c22 : 0xeef2f6
    );

    const w = this.getWidth();
    const h = this.getHeight();
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 300);

    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      this.webglError = 'No se pudo inicializar WebGL en este navegador.';
      this.emitState();
      return;
    }

    const isSw = this.detectSoftwareGl(this.renderer.getContext());
    this.isSwGl = isSw;
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(
      isSw ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = false;
    this.renderer.shadowMap.type = isSw ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    const cv = this.renderer.domElement;
    cv.addEventListener('webglcontextlost', this.onContextLost);
    cv.addEventListener('webglcontextrestored', this.onContextRestored);

    this.controls = new OrbitControls(this.camera, cv);
    this.controls.enableDamping = true;
    this.controls.addEventListener('change', () => {
      this.needsRender = true;
    });
    this.controls.addEventListener('start', () => {
      this.interruptCameraAnimation();
    });

    // Three-point calibrated studio lighting + on-demand solar shadow light
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const d1 = new THREE.DirectionalLight(0xffffff, 1.1);
    d1.position.set(6, 10, 8);
    this.scene.add(d1);
    this.d1Light = d1;
    const d2 = new THREE.DirectionalLight(0xffffff, 0.4);
    d2.position.set(-6, 5, -6);
    this.scene.add(d2);

    const sun = new THREE.DirectionalLight(0xfff7ed, 0.9);
    sun.castShadow = false;
    sun.visible = false;
    const smSize = isSw ? 512 : 1024;
    sun.shadow.mapSize.set(smSize, smSize);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    sun.shadow.radius = isSw ? 1 : 2.5;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sunLight = sun;

    this.sunRayGroup = new THREE.Group();
    this.scene.add(this.sunRayGroup);

    this.gizmoGroup = new THREE.Group();
    this.gizmoGroup.visible = false;
    this.scene.add(this.gizmoGroup);

    this.gizmoGuideGroup = new THREE.Group();
    this.gizmoGuideGroup.visible = false;
    this.scene.add(this.gizmoGuideGroup);

    this.meshEditGroup = new THREE.Group();
    this.meshEditGroup.visible = false;
    this.scene.add(this.meshEditGroup);

    this.meshEditGizmoGroup = new THREE.Group();
    this.meshEditGizmoGroup.visible = false;
    this.scene.add(this.meshEditGizmoGroup);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      this.envRT = pmrem.fromScene(roomEnv, 0.04);
      roomEnv.dispose();
      pmrem.dispose();
      this.scene.environment = this.envRT.texture;
    } catch {
      this.envRT = null;
    }

    this.buildPlacementMarker();
    this.buildSnapMarker();
    this.applyWorkspaceControls();
    this.bindCanvasEvents(cv);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointermove', this.onWindowPointerMove);
    window.addEventListener('pointerup', this.onWindowPointerUp);
    window.addEventListener('pointercancel', this.onWindowPointerCancel);
    window.addEventListener('blur', this.onWindowBlur);

    this.rebuildSpace();
    this.vista('p');
    this.histReset();
    this.emitState();
    this.animate();
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.webglError = 'Se perdió el contexto gráfico WebGL. Intentando restaurar…';
    this.emitState();
  };

  private onContextRestored = () => {
    this.webglError = null;
    this.needsRender = true;
    this.emitState();
  };

  private handleResize = () => {
    if (this.isDisposed || !this.renderer) return;
    const w = this.getWidth();
    const h = this.getHeight();
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.needsRender = true;
    this.emitMeasureLabels();
  };

  private buildPlacementMarker(): void {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.34, 48),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        side: THREE.DoubleSide,
        depthTest: false,
        transparent: true,
        opacity: 0.95,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.012;
    g.add(ring);

    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.045, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, depthTest: false })
    );
    dot.rotation.x = -Math.PI / 2;
    dot.position.y = 0.014;
    g.add(dot);

    const crossH = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.018).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        depthTest: false,
        transparent: true,
        opacity: 0.8,
      })
    );
    crossH.position.y = 0.013;
    g.add(crossH);

    const crossV = new THREE.Mesh(
      new THREE.PlaneGeometry(0.018, 0.7).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        depthTest: false,
        transparent: true,
        opacity: 0.8,
      })
    );
    crossV.position.y = 0.013;
    g.add(crossV);

    g.renderOrder = 100;
    g.visible = false;
    this.placementMarker = g;
    this.scene.add(g);
  }

  private buildSnapMarker(): void {
    const g = new THREE.Group();
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.055, 0),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        depthTest: false,
        transparent: true,
        opacity: 0.95,
      })
    );
    g.add(diamond);

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.075, 0.105, 24),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        depthTest: false,
        transparent: true,
        opacity: 0.9,
      })
    );
    halo.rotation.x = -Math.PI / 2;
    g.add(halo);

    g.renderOrder = 1005;
    g.visible = false;
    this.snapMarker = g;
    this.scene.add(g);
  }

  private showSnapMarker(worldPt: THREE.Vector3, kind: SnapKind, objName?: string): void {
    if (this.snapMarker) {
      this.snapMarker.position.copy(worldPt);
      const dist = this.camera ? this.camera.position.distanceTo(worldPt) : 0.45;
      const sc =
        this.workspaceMode === '2d'
          ? clamp(dist * 0.085, 0.008, 0.055) * this.markerScale2D
          : clamp(dist * 0.11, 0.35, 1.4);
      this.snapMarker.scale.setScalar(sc);
      const col =
        kind === 'point' || kind === 'vertex'
          ? 0xfacc15
          : kind === 'midpoint'
          ? 0x34d399
          : 0x38bdf8;
      const first = this.snapMarker.children[0] as THREE.Mesh | undefined;
      if (first && first.material) {
        (first.material as THREE.MeshBasicMaterial).color.setHex(col);
      }
      this.snapMarker.visible = true;
      this.needsRender = true;
    }
    const kindLabel =
      kind === 'point'
        ? 'Punto'
        : kind === 'vertex'
        ? 'Vértice'
        : kind === 'midpoint'
        ? 'Punto medio'
        : 'Arista / lado';
    const nextLabel = objName ? `${kindLabel} (${objName})` : kindLabel;
    if (this.snapInfo?.kind !== kind || this.snapInfo?.label !== nextLabel) {
      this.snapInfo = { kind, label: nextLabel };
      this.emitState();
    }
  }

  private hideSnapMarker(): void {
    if (this.snapMarker && this.snapMarker.visible) {
      this.snapMarker.visible = false;
      this.needsRender = true;
    }
    if (this.snapInfo !== null) {
      this.snapInfo = null;
      this.emitState();
    }
  }

  private bindCanvasEvents(cv: HTMLCanvasElement): void {
    cv.addEventListener('pointerdown', this.onCanvasPointerDownCapture, true);
    cv.addEventListener('pointerdown', this.onCanvasPointerDownLook);
    cv.addEventListener('pointermove', this.onCanvasPointerMove);
    cv.addEventListener('pointerleave', this.onCanvasPointerLeave);
    cv.addEventListener('wheel', this.onCanvasWheel, { passive: false });
  }

  public dispose(): void {
    this.isDisposed = true;
    cancelAnimationFrame(this.rafId);
    if (this.commitTimer) clearTimeout(this.commitTimer);
    if (this.autoTimer) clearTimeout(this.autoTimer);

    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.onWindowPointerMove);
    window.removeEventListener('pointerup', this.onWindowPointerUp);
    window.removeEventListener('pointercancel', this.onWindowPointerCancel);
    window.removeEventListener('blur', this.onWindowBlur);

    const cv = this.renderer?.domElement;
    if (cv) {
      cv.removeEventListener('pointerdown', this.onCanvasPointerDownCapture, true);
      cv.removeEventListener('pointerdown', this.onCanvasPointerDownLook);
      cv.removeEventListener('pointermove', this.onCanvasPointerMove);
      cv.removeEventListener('pointerleave', this.onCanvasPointerLeave);
      cv.removeEventListener('wheel', this.onCanvasWheel);
      cv.removeEventListener('webglcontextlost', this.onContextLost);
      cv.removeEventListener('webglcontextrestored', this.onContextRestored);
    }

    this.borrarMediciones(true);
    this.borrarNotas(true);
    this.clearSegmentPreview();
    this.clearSunRayGroup();
    if (this.sunRayGroup) {
      this.scene.remove(this.sunRayGroup);
      this.sunRayGroup = null;
    }
    this.clearGizmoGroup();
    if (this.gizmoGroup) {
      this.scene.remove(this.gizmoGroup);
      this.gizmoGroup = null;
    }
    this.clearGizmoGuideGroup();
    if (this.gizmoGuideGroup) {
      this.scene.remove(this.gizmoGuideGroup);
      this.gizmoGuideGroup = null;
    }
    this.clearMeshEditVisuals();
    if (this.meshEditGroup) {
      this.scene.remove(this.meshEditGroup);
      this.meshEditGroup = null;
    }
    if (this.meshEditGizmoGroup) {
      this.scene.remove(this.meshEditGizmoGroup);
      this.meshEditGizmoGroup = null;
    }
    if (this.snapMarker) {
      this.snapMarker.traverse((c) => {
        const m = c as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) (m.material as THREE.Material).dispose();
      });
      this.scene.remove(this.snapMarker);
      this.snapMarker = null;
    }
    this.objs.forEach((o) => this.liberarObjeto(o));
    this.objs = [];
    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }
    this.scene.environment = null;
    this.controls?.dispose();
    this.renderer?.dispose();
    if (cv && cv.parentElement === this.container) {
      this.container.removeChild(cv);
    }
  }

  // ==================== Animation Loop ====================

  private animate = () => {
    if (this.isDisposed) return;
    this.rafId = requestAnimationFrame(this.animate);
    if (!this.renderer) return;

    const t = performance.now();
    const dt = Math.min(0.1, (t - this.T0) / 1000);
    this.T0 = t;

    let changed = this.needsRender;
    if (this.singleTween) {
      this.stepSingleTween(dt);
      changed = true;
    } else if (this.kfPlayback.playing) {
      this.stepKeyframeAnimation(dt);
      changed = true;
    }

    if (this.M === 'o') {
      const panned = this.panOrbit(dt);
      changed = this.controls.update() === true || panned || this.needsRender || changed;
    } else {
      this.mover(dt);
      changed = true;
    }

    if (this.hl) this.hl.update();
    this.hm.forEach((h) => h.update());
    if (this.hmBox) {
      const ms = this.getMarkedObjects();
      if (ms.length >= 2) this.getObjectsBox(ms, this.hmBox.box);
    }
    if (this.hg && this.selG) this.gbox(this.selG, this.hg.box);

    if (changed || this.M !== 'o') {
      this.refreshGizmo();
      if (this.meshEdit) {
        this.refreshMeshEditOverlayScales();
      }
      this.refreshStickyNotePositions();
      this.renderer.render(this.scene, this.camera);
      this.emitMeasureLabels();
      this.emitStickyNoteViews();
      this.needsRender = false;
    }
  };

  // ==================== Theme & Workspace ====================

  public setTheme(theme: ThemeMode): void {
    if (this.theme === theme) return;
    this.theme = theme;
    if (this.scene) {
      this.scene.background = new THREE.Color(
        theme === 'dark' ? 0x1c1c22 : 0xeef2f6
      );
      this.rebuildSpace();
    }
  }

  private applyWorkspaceControls(): void {
    const is2D = this.workspaceMode === '2d';
    if (this.scene) {
      this.scene.environment = is2D || !this.envRT ? null : this.envRT.texture;
    }
    if (this.camera) {
      this.camera.near = is2D ? 0.004 : 0.1;
      this.camera.updateProjectionMatrix();
    }
    if (this.controls) {
      this.controls.enableRotate = !is2D;
      this.controls.minDistance = is2D ? 0.04 : 0.05;
      this.controls.maxDistance = is2D ? 20 : Infinity;
      this.controls.mouseButtons = is2D
        ? {
            LEFT: THREE.MOUSE.PAN,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.PAN,
          }
        : {
            LEFT: THREE.MOUSE.ROTATE,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.PAN,
          };
      this.controls.update();
    }
    if (this.placementMarker) {
      this.placementMarker.scale.setScalar(is2D ? 0.024 * this.markerScale2D : 1);
    }
    if (this.snapMarker) {
      this.snapMarker.scale.setScalar(is2D ? 0.042 * this.markerScale2D : 1);
    }
    this.refresh2DMarkerScales();
    this.refreshLightingAndSunRays();
  }

  public rebuildSpace(): void {
    this.shadowFloorMesh = null;
    if (this.spaceGroup) {
      this.spaceGroup.traverse((c) => {
        const obj = c as THREE.Mesh | THREE.Line;
        if (obj.geometry) obj.geometry.dispose();
        const mat = obj.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      this.scene.remove(this.spaceGroup);
    }

    const space = new THREE.Group();
    const { x: L, y: W, z: H } = this.dim;
    const dark = this.theme === 'dark';

    if (this.workspaceMode === '2d') {
      // Crisp white printable A4 sheet sitting slightly below y=0 so 2D shapes at y=0 never z-fight
      const shadow = new THREE.Mesh(
        new THREE.BoxGeometry(L + 0.008, 0.004, W + 0.008),
        new THREE.MeshBasicMaterial({
          color: dark ? 0x090b10 : 0x94a3b8,
          transparent: true,
          opacity: dark ? 0.45 : 0.35,
        })
      );
      shadow.position.set(L / 2 + 0.004, -0.006, -W / 2 - 0.004);
      space.add(shadow);

      const paper = new THREE.Mesh(
        new THREE.BoxGeometry(L, 0.004, W),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.92,
          metalness: 0,
          envMapIntensity: 0,
          polygonOffset: true,
          polygonOffsetFactor: 2,
          polygonOffsetUnits: 2,
        })
      );
      paper.position.set(L / 2, -0.003, -W / 2);
      space.add(paper);

      // 1 cm minor grid + 5 cm major grid
      const minorP: number[] = [];
      const majorP: number[] = [];
      const step = 0.01;
      for (let i = 1; i * step < L - 1e-6; i++) {
        const x = +(i * step).toFixed(4);
        const arr = i % 5 === 0 ? majorP : minorP;
        arr.push(x, -0.0005, 0, x, -0.0005, -W);
      }
      for (let j = 1; j * step < W - 1e-6; j++) {
        const z = -+(j * step).toFixed(4);
        const arr = j % 5 === 0 ? majorP : minorP;
        arr.push(0, -0.0005, z, L, -0.0005, z);
      }
      if (minorP.length) {
        const gMinor = new THREE.BufferGeometry();
        gMinor.setAttribute('position', new THREE.Float32BufferAttribute(minorP, 3));
        space.add(
          new THREE.LineSegments(
            gMinor,
            new THREE.LineBasicMaterial({ color: 0xe2e8f0 })
          )
        );
      }
      if (majorP.length) {
        const gMajor = new THREE.BufferGeometry();
        gMajor.setAttribute('position', new THREE.Float32BufferAttribute(majorP, 3));
        space.add(
          new THREE.LineSegments(
            gMajor,
            new THREE.LineBasicMaterial({ color: 0xcbd5e1 })
          )
        );
      }

      // Sheet border outline
      const borderPts = [
        new THREE.Vector3(0, -0.0002, 0),
        new THREE.Vector3(L, -0.0002, 0),
        new THREE.Vector3(L, -0.0002, -W),
        new THREE.Vector3(0, -0.0002, -W),
        new THREE.Vector3(0, -0.0002, 0),
      ];
      space.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(borderPts),
          new THREE.LineBasicMaterial({ color: 0x64748b })
        )
      );

      // Subtle origin axes (4 cm)
      const axLen = 0.04;
      space.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0.0005, 0),
            new THREE.Vector3(axLen, 0.0005, 0),
          ]),
          new THREE.LineBasicMaterial({ color: 0xdc2626 })
        )
      );
      space.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0.0005, 0),
            new THREE.Vector3(0, 0.0005, -axLen),
          ]),
          new THREE.LineBasicMaterial({ color: 0x16a34a })
        )
      );
    } else {
      const fl = new THREE.Mesh(
        new THREE.BoxGeometry(L, 0.04, W),
        new THREE.MeshStandardMaterial({
          color: dark ? 0x34343c : 0xdbe3ee,
          roughness: 0.85,
          envMapIntensity: 0,
          polygonOffset: true,
          polygonOffsetFactor: 2,
          polygonOffsetUnits: 2,
        })
      );
      fl.position.set(L / 2, -0.02, -W / 2);
      space.add(fl);

      const groundSpan = Math.max(120, Math.max(L, W) * 6);
      const shadowFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(groundSpan, groundSpan).rotateX(-Math.PI / 2),
        new THREE.ShadowMaterial({
          color: 0x000000,
          opacity: dark ? 0.42 : 0.28,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      shadowFloor.position.set(L / 2, 0.0004, -W / 2);
      shadowFloor.receiveShadow = true;
      shadowFloor.castShadow = false;
      shadowFloor.visible = false;
      space.add(shadowFloor);
      this.shadowFloorMesh = shadowFloor;

      const P: number[] = [];
      for (let i = 0; i <= L + 1e-9; i++) P.push(i, 0.006, 0, i, 0.006, -W);
      for (let j = 0; j <= W + 1e-9; j++) P.push(0, 0.006, -j, L, 0.006, -j);
      const gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      space.add(
        new THREE.LineSegments(
          gg,
          new THREE.LineBasicMaterial({ color: dark ? 0x5b5b66 : 0x94a3b8 })
        )
      );

      const eg = new THREE.EdgesGeometry(new THREE.BoxGeometry(L, H, W));
      eg.translate(L / 2, H / 2, -W / 2);
      space.add(
        new THREE.LineSegments(
          eg,
          new THREE.LineBasicMaterial({ color: dark ? 0x38bdf8 : 0x0284c7 })
        )
      );

      const a = Math.max(1, Math.max(L, W, H) / 4);
      const axes: [number, number, number, number][] = [
        [a, 0, 0, dark ? 0xf87171 : 0xdc2626],
        [0, 0, -a, dark ? 0x4ade80 : 0x16a34a],
        [0, a, 0, dark ? 0x60a5fa : 0x2563eb],
      ];
      axes.forEach(([x, y, z, c]) => {
        const g = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(),
          new THREE.Vector3(x, y, z),
        ]);
        space.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: c })));
      });
    }

    this.spaceGroup = space;
    this.scene.add(space);
    this.placementPos.x = clamp(this.placementPos.x, 0, this.dim.x);
    this.placementPos.y = clamp(this.placementPos.y, 0, this.dim.y);
    if (this.placementMarker) {
      this.placementMarker.position.set(
        this.placementPos.x,
        this.workspaceMode === '2d' ? 0.0015 : 0.02,
        -this.placementPos.y
      );
      this.placementMarker.visible = this.M === 'o' && !this.measureMode;
    }
    this.refreshLightingAndSunRays();
    this.needsRender = true;
    this.emitState();
  }

  public setDimension(axis: keyof WorkspaceDim, val: number): void {
    if (!Number.isFinite(val) || val < 0.1 || val > 100) return;
    if (this.workspaceMode === '2d' && axis === 'z') return;
    this.dim[axis] = val;
    this.dirty = true;
    this.rebuildSpace();
    this.scheduleCommit();
  }

  public setSnap(val: number): void {
    this.paso = val;
    this.emitState();
  }

  public setMarkerScale2D(scale: number): void {
    if (!Number.isFinite(scale)) return;
    const next = clamp(Math.round(scale * 20) / 20, 0.3, 3.0);
    if (Math.abs(this.markerScale2D - next) < 1e-4) return;
    this.markerScale2D = next;
    this.refresh2DMarkerScales();
    this.emitState();
  }

  private refresh2DMarkerScales(): void {
    const is2D = this.workspaceMode === '2d';
    if (this.placementMarker) {
      this.placementMarker.scale.setScalar(is2D ? 0.024 * this.markerScale2D : 1);
    }
    if (this.snapMarker && !this.snapMarker.visible) {
      this.snapMarker.scale.setScalar(is2D ? 0.042 * this.markerScale2D : 1);
    }
    this.objs.forEach((o) => {
      if (o.tipo === 'Punto') {
        const ptScale = is2D ? this.markerScale2D : 1;
        o.h.scale.set(o.d.x * ptScale, o.d.z * ptScale, o.d.y * ptScale);
      }
    });
    this.measurements.forEach((m) => {
      if (m.kind === 'cota') {
        m.line.geometry.dispose();
        m.line.geometry = new THREE.BufferGeometry().setFromPoints(
          this.buildCotaSegments(m.a, m.b)
        );
      }
    });
    if (this.measurePreview?.kind === 'cota') {
      this.measurePreview.line.geometry.dispose();
      this.measurePreview.line.geometry = new THREE.BufferGeometry().setFromPoints(
        this.buildCotaSegments(this.measurePreview.a, this.measurePreview.b)
      );
    }
    this.refreshMeasureSelectionVisuals();
    this.refreshStickyNotePositions();
    this.needsRender = true;
  }

  public setVertexSnap(enabled: boolean): void {
    this.vertexSnap = enabled;
    if (!enabled) this.hideSnapMarker();
    this.emitState();
  }

  public toggleVertexSnap(): void {
    this.setVertexSnap(!this.vertexSnap);
  }

  public setMarqueeMode(active: boolean): void {
    if (this.marqueeMode === active) return;
    if (active) {
      if (this.M !== 'o') this.setCameraMode('o');
      this.pendingPlacement = null;
      this.cancelSegmentMode();
      this.terminarMedicion();
      this.cancelNoteMode();
      this.relocatingMeasureVertex = null;
      this.hideSnapMarker();
    } else {
      this.marqueeDrag = null;
      this.callbacks.onSelectionBoxChange?.({
        visible: false,
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        count: 0,
      });
    }
    this.marqueeMode = active;
    this.emitState();
  }

  public toggleMarqueeMode(): void {
    this.setMarqueeMode(!this.marqueeMode);
  }

  public setTransformGizmoEnabled(enabled: boolean): void {
    const next = !!enabled;
    if (this.transformGizmoEnabled === next) return;
    this.transformGizmoEnabled = next;
    if (!next && this.gizmoDrag) {
      this.gizmoDrag = null;
      this.clearGizmoGuideGroup();
      if (this.controls) this.controls.enabled = this.M === 'o';
      this.callbacks.onPlacementTagChange({ visible: false, x: 0, y: 0, text: '' });
    }
    this.hoveredGizmoKey = null;
    this.refreshGizmo();
    this.needsRender = true;
    this.emitState();
  }

  public setTransformGizmoMode(mode: TransformGizmoMode): void {
    if (this.transformGizmoMode === mode) return;
    this.transformGizmoMode = mode;
    this.hoveredGizmoKey = null;
    this.refreshGizmo();
    this.needsRender = true;
    this.emitState();
  }

  private clearGizmoGroup(): void {
    this.gizmoHandles = [];
    this.gizmoStructureSig = '';
    if (!this.gizmoGroup) return;
    while (this.gizmoGroup.children.length > 0) {
      const child = this.gizmoGroup.children.pop()!;
      child.traverse((c) => {
        const m = c as THREE.Mesh | THREE.LineSegments | THREE.Line;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) mat.dispose();
      });
      this.gizmoGroup.remove(child);
    }
  }

  private clearGizmoGuideGroup(): void {
    if (!this.gizmoGuideGroup) return;
    while (this.gizmoGuideGroup.children.length > 0) {
      const child = this.gizmoGuideGroup.children.pop()!;
      child.traverse((c) => {
        const m = c as THREE.Mesh | THREE.Line;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) mat.dispose();
      });
      this.gizmoGuideGroup.remove(child);
    }
    this.gizmoGuideGroup.visible = false;
  }

  private getGizmoTargetSet(): {
    targets: SceneObject[];
    kind: 'obj' | 'group' | 'multi';
    blocked: boolean;
  } | null {
    const mk = this.getMarkedObjects();
    if (mk.length >= 2) {
      return {
        targets: mk,
        kind: 'multi',
        blocked: mk.some((o) => this.bl(o)),
      };
    }
    if (this.selG) {
      const ms = this.miembros(this.selG);
      if (!ms.length) return null;
      return {
        targets: ms,
        kind: 'group',
        blocked: this.selG.lk || ms.some((o) => o.lk),
      };
    }
    if (this.sel && this.objs.includes(this.sel)) {
      return {
        targets: [this.sel],
        kind: 'obj',
        blocked: this.bl(this.sel),
      };
    }
    return null;
  }

  private shouldShowGizmo(): boolean {
    if (this.meshEdit) return false;
    if (!this.transformGizmoEnabled) return false;
    if (this.M !== 'o' || this.modalPauseCount > 0 || this.kfPlayback.playing) return false;
    if (
      this.measureMode ||
      this.segmentMode ||
      this.pendingPlacement ||
      this.noteMode ||
      this.relocatingMeasureVertex ||
      this.marqueeMode
    ) {
      return false;
    }
    const targetSet = this.getGizmoTargetSet();
    return !!targetSet && !targetSet.blocked;
  }

  private buildGizmoGeometry(
    mode: TransformGizmoMode,
    is2D: boolean,
    onlyPuntos: boolean,
    all2D: boolean
  ): void {
    this.clearGizmoGroup();
    if (!this.gizmoGroup) return;

    const showTranslate = mode === 'all' || mode === 'translate';
    const showRotate = !onlyPuntos && (mode === 'all' || mode === 'rotate');
    const showScale = !onlyPuntos && (mode === 'all' || mode === 'scale');

    const transAxes: GizmoAxis[] = is2D ? ['x', 'y'] : ['x', 'y', 'z'];
    const rotAxes: GizmoAxis[] = is2D ? ['z'] : ['x', 'y', 'z'];
    const scaleAxes: GizmoAxis[] = is2D || all2D ? ['x', 'y'] : ['x', 'y', 'z'];

    const mkVisMat = (color: number, opacity = 0.96) =>
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthTest: false,
        depthWrite: false,
      });
    const mkHitMat = () =>
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
      });

    const orientAxisGroup = (grp: THREE.Group, ax: GizmoAxis) => {
      if (ax === 'x') grp.rotation.z = -Math.PI / 2;
      else if (ax === 'y') grp.rotation.x = -Math.PI / 2;
    };

    // Origin dot or uniform scale center cube
    if (showScale) {
      const cSpec = GIZMO_AXIS_COLORS.xyz;
      const mat = mkVisMat(cSpec.base, 0.96);
      const cubeGeo = new THREE.BoxGeometry(0.115, 0.115, 0.115);
      const cube = new THREE.Mesh(cubeGeo, mat);
      cube.renderOrder = 960;
      const edgeLine = new THREE.LineSegments(
        new THREE.EdgesGeometry(cubeGeo),
        new THREE.LineBasicMaterial({
          color: 0x09090b,
          transparent: true,
          opacity: 0.85,
          depthTest: false,
          depthWrite: false,
        })
      );
      edgeLine.renderOrder = 961;
      const collider = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.22, 0.22),
        mkHitMat()
      );
      collider.renderOrder = 962;
      this.gizmoGroup.add(cube, edgeLine, collider);
      this.gizmoHandles.push({
        key: 'scale:xyz',
        op: 'scale',
        axis: 'xyz',
        collider,
        materials: [mat],
        baseColor: cSpec.base,
        hoverColor: cSpec.hover,
      });
    } else {
      const originDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 16, 12),
        mkVisMat(0xf8fafc, 0.9)
      );
      originDot.renderOrder = 955;
      this.gizmoGroup.add(originDot);
    }

    // Move arrows
    if (showTranslate) {
      for (const ax of transAxes) {
        const spec = GIZMO_AXIS_COLORS[ax];
        const mat = mkVisMat(spec.base);
        const grp = new THREE.Group();
        orientAxisGroup(grp, ax);

        const isCombined = mode === 'all' && !onlyPuntos;
        if (isCombined) {
          const innerShaft = new THREE.Mesh(
            new THREE.CylinderGeometry(0.015, 0.015, 0.34, 10),
            mat
          );
          innerShaft.position.y = 0.25;
          innerShaft.renderOrder = 950;
          grp.add(innerShaft);

          const outerShaft = new THREE.Mesh(
            new THREE.CylinderGeometry(0.018, 0.018, 0.2, 12),
            mat
          );
          outerShaft.position.y = 0.9;
          outerShaft.renderOrder = 950;
          grp.add(outerShaft);

          const cone = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.22, 18), mat);
          cone.position.y = 1.1;
          cone.renderOrder = 952;
          grp.add(cone);

          const collider = new THREE.Mesh(
            new THREE.CylinderGeometry(0.115, 0.115, 0.48, 12),
            mkHitMat()
          );
          collider.position.y = 1.02;
          collider.renderOrder = 953;
          grp.add(collider);

          this.gizmoHandles.push({
            key: `translate:${ax}`,
            op: 'translate',
            axis: ax,
            collider,
            materials: [mat],
            baseColor: spec.base,
            hoverColor: spec.hover,
          });
        } else {
          const shaft = new THREE.Mesh(
            new THREE.CylinderGeometry(0.019, 0.019, 0.88, 12),
            mat
          );
          shaft.position.y = 0.52;
          shaft.renderOrder = 950;
          grp.add(shaft);

          const cone = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.24, 18), mat);
          cone.position.y = 1.06;
          cone.renderOrder = 952;
          grp.add(cone);

          const collider = new THREE.Mesh(
            new THREE.CylinderGeometry(0.115, 0.115, 1.06, 12),
            mkHitMat()
          );
          collider.position.y = 0.67;
          collider.renderOrder = 953;
          grp.add(collider);

          this.gizmoHandles.push({
            key: `translate:${ax}`,
            op: 'translate',
            axis: ax,
            collider,
            materials: [mat],
            baseColor: spec.base,
            hoverColor: spec.hover,
          });
        }
        this.gizmoGroup.add(grp);
      }
    }

    // Scale handles (cubes + directional caps)
    if (showScale) {
      for (const ax of scaleAxes) {
        const spec = GIZMO_AXIS_COLORS[ax];
        const mat = mkVisMat(spec.base);
        const grp = new THREE.Group();
        orientAxisGroup(grp, ax);

        if (mode === 'all') {
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), mat);
          box.position.y = 0.5;
          box.renderOrder = 954;
          grp.add(box);

          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.065, 4), mat);
          tip.rotation.y = Math.PI / 4;
          tip.position.y = 0.59;
          tip.renderOrder = 954;
          grp.add(tip);

          const collider = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.11, 0.28, 12),
            mkHitMat()
          );
          collider.position.y = 0.52;
          collider.renderOrder = 955;
          grp.add(collider);

          this.gizmoHandles.push({
            key: `scale:${ax}`,
            op: 'scale',
            axis: ax,
            collider,
            materials: [mat],
            baseColor: spec.base,
            hoverColor: spec.hover,
          });
        } else {
          const shaft = new THREE.Mesh(
            new THREE.CylinderGeometry(0.019, 0.019, 0.84, 12),
            mat
          );
          shaft.position.y = 0.5;
          shaft.renderOrder = 950;
          grp.add(shaft);

          const box = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.125, 0.125), mat);
          box.position.y = 0.98;
          box.renderOrder = 954;
          grp.add(box);

          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.09, 4), mat);
          tip.rotation.y = Math.PI / 4;
          tip.position.y = 1.1;
          tip.renderOrder = 954;
          grp.add(tip);

          const collider = new THREE.Mesh(
            new THREE.CylinderGeometry(0.115, 0.115, 1.04, 12),
            mkHitMat()
          );
          collider.position.y = 0.66;
          collider.renderOrder = 955;
          grp.add(collider);

          this.gizmoHandles.push({
            key: `scale:${ax}`,
            op: 'scale',
            axis: ax,
            collider,
            materials: [mat],
            baseColor: spec.base,
            hoverColor: spec.hover,
          });
        }
        this.gizmoGroup.add(grp);
      }
    }

    // Rotation rings with directional tangent arrows
    if (showRotate) {
      const ringRadius = mode === 'all' ? 0.74 : 0.9;
      for (const ax of rotAxes) {
        const spec = GIZMO_AXIS_COLORS[ax];
        const mat = mkVisMat(spec.base, 0.92);
        const grp = new THREE.Group();
        if (ax === 'x') grp.rotation.y = Math.PI / 2;
        else if (ax === 'y') grp.rotation.y = Math.PI;
        else grp.rotation.x = -Math.PI / 2;

        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(ringRadius, 0.018, 12, 64),
          mat
        );
        torus.renderOrder = 951;
        grp.add(torus);

        // Two tangent directional cones to clarify rotation sense
        [Math.PI * 0.25, Math.PI * 1.25].forEach((theta) => {
          const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 12), mat);
          arrow.position.set(
            ringRadius * Math.cos(theta),
            ringRadius * Math.sin(theta),
            0
          );
          arrow.rotation.z = theta;
          arrow.renderOrder = 952;
          grp.add(arrow);
        });

        const collider = new THREE.Mesh(
          new THREE.TorusGeometry(ringRadius, 0.1, 8, 48),
          mkHitMat()
        );
        collider.renderOrder = 953;
        grp.add(collider);

        this.gizmoHandles.push({
          key: `rotate:${ax}`,
          op: 'rotate',
          axis: ax,
          collider,
          materials: [mat],
          baseColor: spec.base,
          hoverColor: spec.hover,
        });
        this.gizmoGroup.add(grp);
      }
    }
  }

  private refreshGizmoHandleAppearance(): void {
    const activeKey = this.gizmoDrag ? this.gizmoDrag.key : this.hoveredGizmoKey;
    for (const h of this.gizmoHandles) {
      const isHighlighted = activeKey === h.key;
      const isDimmed = !!this.gizmoDrag && !isHighlighted;
      const targetColor = isHighlighted ? h.hoverColor : h.baseColor;
      const targetOpacity = isDimmed ? 0.24 : h.op === 'rotate' && !isHighlighted ? 0.92 : 0.98;
      for (const mat of h.materials) {
        mat.color.setHex(targetColor);
        mat.opacity = targetOpacity;
      }
    }
  }

  private refreshGizmo(): void {
    if (!this.gizmoGroup) return;
    if (!this.shouldShowGizmo()) {
      this.gizmoGroup.visible = false;
      return;
    }
    const targetSet = this.getGizmoTargetSet();
    if (!targetSet) {
      this.gizmoGroup.visible = false;
      return;
    }

    const bb = this.getObjectsBox(targetSet.targets, new THREE.Box3());
    if (bb.isEmpty()) {
      this.gizmoGroup.visible = false;
      return;
    }

    const is2D = this.workspaceMode === '2d';
    const onlyPuntos = targetSet.targets.every((o) => o.tipo === 'Punto');
    const all2D = targetSet.targets.every((o) => !!SHAPE_DEFS[o.tipo]?.is2D);
    const sig = `${this.transformGizmoMode}|${is2D ? 1 : 0}|${onlyPuntos ? 1 : 0}|${all2D ? 1 : 0}`;
    if (sig !== this.gizmoStructureSig) {
      this.buildGizmoGeometry(this.transformGizmoMode, is2D, onlyPuntos, all2D);
      this.gizmoStructureSig = sig;
    }

    const center = bb.getCenter(new THREE.Vector3());
    if (is2D) center.y = 0.004;
    this.gizmoGroup.position.copy(center);
    const sc = computeScreenGizmoScale(this.camera.position, center, is2D);
    this.gizmoGroup.scale.setScalar(sc);
    this.gizmoGroup.visible = true;
    this.refreshGizmoHandleAppearance();
  }

  private pickGizmoHandle(e: PointerEvent): (typeof this.gizmoHandles)[number] | null {
    if (!this.gizmoGroup || !this.gizmoGroup.visible || !this.gizmoHandles.length) {
      return null;
    }
    this.camera.updateMatrixWorld(true);
    this.gizmoGroup.updateMatrixWorld(true);
    this.ptr(e);
    const colliders = this.gizmoHandles.map((h) => h.collider);
    const hits = this.ray.intersectObjects(colliders, false);
    if (!hits.length) return null;
    // Prefer smaller / tighter handles (e.g. uniform cube or scale cube) when rays cross multiple colliders within a tiny distance
    const first = hits[0];
    return this.gizmoHandles.find((h) => h.collider === first.object) || null;
  }

  private updateGizmoGuide(
    op: GizmoOp,
    axis: GizmoHandleAxis,
    originW: THREE.Vector3,
    gizmoScale: number,
    angleRad = 0
  ): void {
    this.clearGizmoGuideGroup();
    if (!this.gizmoGuideGroup) return;
    const color = GIZMO_AXIS_COLORS[axis].base;

    if (op === 'translate' || (op === 'scale' && axis !== 'xyz')) {
      const dir = getGizmoAxisWorld(axis as GizmoAxis);
      const span = Math.max(8, gizmoScale * 18);
      const p1 = originW.clone().addScaledVector(dir, -span);
      const p2 = originW.clone().addScaledVector(dir, span);
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([p1, p2]),
        new THREE.LineBasicMaterial({
          color,
          transparent: true,
          opacity: 0.78,
          depthTest: false,
          depthWrite: false,
        })
      );
      line.renderOrder = 945;
      this.gizmoGuideGroup.add(line);
      this.gizmoGuideGroup.visible = true;
      return;
    }

    if (op === 'rotate' && axis !== 'xyz' && Math.abs(angleRad) > 1e-3) {
      const basis = getRotationPlaneBasis(axis as GizmoAxis);
      const rad =
        gizmoScale * (this.transformGizmoMode === 'all' ? 0.74 : 0.9);
      const clampedAngle = clamp(angleRad, -Math.PI * 2, Math.PI * 2);
      const segs = Math.max(8, Math.ceil(Math.abs(clampedAngle) / (Math.PI / 24)));
      const pts: THREE.Vector3[] = [originW.clone()];
      for (let i = 0; i <= segs; i++) {
        const a = (clampedAngle * i) / segs;
        pts.push(
          originW
            .clone()
            .addScaledVector(basis.u, Math.cos(a) * rad)
            .addScaledVector(basis.v, Math.sin(a) * rad)
        );
      }
      pts.push(originW.clone());
      const outline = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({
          color,
          transparent: true,
          opacity: 0.9,
          depthTest: false,
          depthWrite: false,
        })
      );
      outline.renderOrder = 946;
      this.gizmoGuideGroup.add(outline);
      this.gizmoGuideGroup.visible = true;
    }
  }

  private worldToClientScreen(worldPt: THREE.Vector3): { x: number; y: number } | null {
    if (!this.renderer || !this.camera) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const p = worldPt.clone().project(this.camera);
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
    return {
      x: rect.left + (p.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-p.y * 0.5 + 0.5) * rect.height,
    };
  }

  private showGizmoTag(e: PointerEvent, text: string): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.callbacks.onPlacementTagChange({
      visible: true,
      x: clamp(e.clientX - rect.left + 14, 8, Math.max(8, rect.width - 190)),
      y: clamp(e.clientY - rect.top - 28, 8, Math.max(8, rect.height - 32)),
      text,
    });
  }

  // ==================== Helpers & Math ====================

  private bl(o: SceneObject): boolean {
    return o.lk || !!(o.g && o.g.lk);
  }

  private miembros(g: SceneGroup): SceneObject[] {
    return this.objs.filter((o) => o.g === g);
  }

  private gbox(g: SceneGroup, b: THREE.Box3): THREE.Box3 {
    b.makeEmpty();
    this.miembros(g).forEach((o) => b.expandByObject(o.h));
    return b;
  }

  private uidOf(o: SceneObject): number {
    if (!o.uid) o.uid = ++this.uidc;
    return o.uid;
  }

  private ptr(e: { clientX: number; clientY: number }): void {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.m2.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1
    );
    this.ray.setFromCamera(this.m2, this.camera);
  }

  private pick(e: { clientX: number; clientY: number }): SceneObject | null {
    this.ptr(e);
    const h = this.ray.intersectObjects(
      this.objs.map((o) => o.h),
      true
    )[0];
    if (!h) return null;
    let o: THREE.Object3D | null = h.object;
    let s: SceneObject | undefined;
    while (o && !(s = this.objs.find((v) => v.h === o))) {
      o = o.parent;
    }
    return s || null;
  }

  // ==================== Pointer & Keyboard Navigation ====================

  private onCanvasPointerMove = (e: PointerEvent) => {
    if (this.M === 'o' && this.relocatingMeasureVertex && !this.modalPauseCount) {
      const m = this.measurements.find((x) => x.id === this.relocatingMeasureVertex!.id);
      if (m) {
        const pt = this.pickMeasureVertexTarget(
          e,
          m,
          this.relocatingMeasureVertex.vertexIdx,
          null
        );
        if (pt) {
          this.applyMeasureVertexWorld(m, this.relocatingMeasureVertex.vertexIdx, pt);
          this.showPlacementTagForWorld(e, pt);
          this.emitMeasureLabels();
        }
      }
      return;
    }
    if (
      this.M === 'o' &&
      !this.modalPauseCount &&
      !this.drag &&
      !this.dragMeasure &&
      !this.dragNotePin &&
      !this.measureMode &&
      this.placementMarker
    ) {
      this.actualizarCursor(e);
    }
    if (this.M === 'o' && this.measureMode && !this.modalPauseCount) {
      this.actualizarMedicionPreview(e);
    }
    if (
      this.M === 'o' &&
      this.meshEdit &&
      !this.modalPauseCount &&
      !this.meshEditDrag &&
      this.renderer
    ) {
      this.handleMeshEditPointerMove(e);
      return;
    }
    if (
      this.M === 'o' &&
      !this.modalPauseCount &&
      !this.drag &&
      !this.gizmoDrag &&
      !this.dragMeasure &&
      !this.dragNotePin &&
      !this.measureMode &&
      !this.segmentMode &&
      !this.pendingPlacement &&
      !this.noteMode &&
      !this.relocatingMeasureVertex &&
      this.renderer
    ) {
      const hitGizmo = this.shouldShowGizmo() ? this.pickGizmoHandle(e) : null;
      const nextGizmoKey = hitGizmo ? hitGizmo.key : null;
      if (this.hoveredGizmoKey !== nextGizmoKey) {
        this.hoveredGizmoKey = nextGizmoKey;
        this.refreshGizmoHandleAppearance();
        this.needsRender = true;
      }
      if (hitGizmo) {
        this.renderer.domElement.style.cursor = 'grab';
      } else {
        const hitV = this.pickMeasureVertex(e);
        const hitPin = hitV ? null : this.pickStickyNotePin(e);
        this.renderer.domElement.style.cursor = hitV || hitPin ? 'grab' : '';
      }
    }
  };

  private onCanvasPointerLeave = () => {
    this.hideSnapMarker();
    if (this.hoveredGizmoKey !== null) {
      this.hoveredGizmoKey = null;
      this.refreshGizmoHandleAppearance();
      this.needsRender = true;
    }
    if (this.hoveredMeshEditGizmoKey !== null) {
      this.hoveredMeshEditGizmoKey = null;
      this.refreshMeshEditGizmoAppearance();
      this.needsRender = true;
    }
    if (this.meshEdit && !this.meshEditDrag) {
      const me = this.meshEdit;
      if (me.hoveredVert !== null || me.hoveredEdge !== null || me.hoveredFace !== null) {
        me.hoveredVert = null;
        me.hoveredEdge = null;
        me.hoveredFace = null;
        this.refreshMeshEditVisuals(false);
        this.emitState();
      }
    }
    if (this.renderer && !this.dragMeasure && !this.gizmoDrag && !this.meshEditDrag) {
      this.renderer.domElement.style.cursor = '';
    }
    this.callbacks.onPlacementTagChange({
      visible: false,
      x: 0,
      y: 0,
      text: '',
    });
  };

  private onCanvasPointerDownCapture = (e: PointerEvent) => {
    if (this.M === 'o' && this.relocatingMeasureVertex) {
      e.stopImmediatePropagation();
      e.preventDefault();
      const rel = this.relocatingMeasureVertex;
      const m = this.measurements.find((x) => x.id === rel.id);
      if (m) {
        const pt = this.pickMeasureVertexTarget(e, m, rel.vertexIdx, null);
        if (pt) {
          this.applyMeasureVertexWorld(m, rel.vertexIdx, pt);
          this.dirty = true;
          this.commit();
          this.planAutoSave();
          this.emitMeasureLabels();
        }
      }
      this.relocatingMeasureVertex = null;
      this.hideSnapMarker();
      this.callbacks.onPlacementTagChange({ visible: false, x: 0, y: 0, text: '' });
      this.emitState();
      return;
    }
    if (this.M === 'o' && this.segmentMode) {
      e.stopImmediatePropagation();
      e.preventDefault();
      this.registrarPuntoSegmento(e);
      return;
    }
    if (this.M === 'o' && this.pendingPlacement) {
      e.stopImmediatePropagation();
      e.preventDefault();
      this.actualizarCursor(e);
      this.colocarEnCursor();
      return;
    }
    if (this.M === 'o' && this.noteMode) {
      e.stopImmediatePropagation();
      e.preventDefault();
      this.colocarNotaEnEvento(e);
      return;
    }
    if (this.M === 'o' && this.measureMode) {
      e.stopImmediatePropagation();
      e.preventDefault();
      this.registrarPuntoMedicion(e);
      return;
    }
    if (this.M === 'c' || this.modalPauseCount > 0) return;

    if (this.M === 'o' && e.button === 0 && this.marqueeMode) {
      e.stopImmediatePropagation();
      e.preventDefault();
      const rect = this.renderer.domElement.getBoundingClientRect();
      const x = clamp(e.clientX - rect.left, 0, rect.width);
      const y = clamp(e.clientY - rect.top, 0, rect.height);
      this.marqueeDrag = {
        pointerId: e.pointerId,
        startX: x,
        startY: y,
        curX: x,
        curY: y,
        additive: e.ctrlKey || e.metaKey || e.shiftKey,
      };
      this.controls.enabled = false;
      this.emptyClickStart = null;
      return;
    }

    if (this.M === 'o' && e.button === 0 && this.meshEdit) {
      const hitEditGizmo = this.pickMeshEditGizmoHandle(e);
      if (hitEditGizmo) {
        e.stopImmediatePropagation();
        e.preventDefault();
        this.startMeshEditGizmoDrag(e, hitEditGizmo);
        return;
      }
      this.meshEditClickPending = {
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        additive: e.shiftKey || e.ctrlKey || e.metaKey,
      };
      // Leave OrbitControls enabled so user can orbit/zoom freely anywhere on the canvas!
      return;
    }

    if (this.M === 'o' && e.button === 0) {
      if (this.shouldShowGizmo()) {
        const hitGizmo = this.pickGizmoHandle(e);
        const targetSet = hitGizmo ? this.getGizmoTargetSet() : null;
        if (hitGizmo && targetSet && !targetSet.blocked) {
          e.stopImmediatePropagation();
          e.preventDefault();
          this.activeScaleSession = null;
          this.ptr(e);
          const bb = this.getObjectsBox(targetSet.targets, new THREE.Box3());
          const pivotStartW = bb.getCenter(new THREE.Vector3());
          if (this.workspaceMode === '2d') pivotStartW.y = 0.004;
          const basePivotScaleW = new THREE.Vector3(
            (bb.min.x + bb.max.x) / 2,
            bb.min.y,
            (bb.min.z + bb.max.z) / 2
          );
          const baseSize: Vec3 = {
            x: Math.max(1e-6, bb.max.x - bb.min.x),
            y: Math.max(1e-6, bb.max.z - bb.min.z),
            z: Math.max(1e-6, bb.max.y - bb.min.y),
          };
          const gizmoScaleAtStart = computeScreenGizmoScale(
            this.camera.position,
            pivotStartW,
            this.workspaceMode === '2d'
          );
          const ax3: GizmoAxis = hitGizmo.axis === 'xyz' ? 'z' : hitGizmo.axis;
          const basis = getRotationPlaneBasis(ax3);
          const axisWorld = getGizmoAxisWorld(ax3);
          const t0 = projectRayOntoAxisLine(
            this.ray.ray.origin,
            this.ray.ray.direction,
            pivotStartW,
            axisWorld,
            0
          );
          const angle0 =
            hitGizmo.op === 'rotate'
              ? computeRotationAngleOnPlane(
                  this.ray.ray.origin,
                  this.ray.ray.direction,
                  pivotStartW,
                  basis.axisWorld,
                  basis.u,
                  basis.v
                )
              : null;

          this.gizmoDrag = {
            op: hitGizmo.op,
            axis: hitGizmo.axis,
            key: hitGizmo.key,
            pointerId: e.pointerId,
            targets: targetSet.targets,
            kind: targetSet.kind,
            pivotStartW,
            basePivotScaleW,
            baseSize,
            gizmoScaleAtStart,
            startClientX: e.clientX,
            startClientY: e.clientY,
            axisWorld,
            t0,
            lastT: t0,
            uAxis: basis.u,
            vAxis: basis.v,
            lastAngleRad: angle0,
            accumAngleRad: 0,
            screenPivot: this.worldToClientScreen(pivotStartW),
            prevClientX: e.clientX,
            prevClientY: e.clientY,
            startGroupRot:
              targetSet.kind === 'group' && this.selG
                ? { gi: this.selG.gi ?? 0, inc: this.selG.inc ?? 0 }
                : null,
            startMarcRot:
              targetSet.kind === 'multi'
                ? { gi: this.marcGi, inc: this.marcInc }
                : null,
            items: targetSet.targets.map((o) => ({
              o,
              p: { ...o.p },
              d: { ...o.d },
              gi: o.gi,
              inc: o.inc,
              roll: o.roll || 0,
              ...(o.tipo === 'Segmento'
                ? { endpoints: this.getSegmentEndpoints(o) }
                : {}),
            })),
            moved: false,
          };
          this.hoveredGizmoKey = hitGizmo.key;
          this.refreshGizmoHandleAppearance();
          this.updateGizmoGuide(
            hitGizmo.op,
            hitGizmo.axis,
            pivotStartW,
            gizmoScaleAtStart,
            0
          );
          this.controls.enabled = false;
          this.renderer.domElement.style.cursor = 'grabbing';
          this.needsRender = true;
          return;
        }
      }

      const hitV = this.pickMeasureVertex(e);
      if (hitV) {
        e.stopImmediatePropagation();
        e.preventDefault();
        this.selectMeasure(hitV.m.id, hitV.vIdx);
        const ptPos =
          hitV.vIdx === 0 ? hitV.m.a : hitV.vIdx === 1 ? hitV.m.b : hitV.m.c!;
        this.dragMeasure = {
          m: hitV.m,
          vIdx: hitV.vIdx,
          planeY: ptPos.y,
          startClient: { x: e.clientX, y: e.clientY },
          moved: false,
        };
        this.controls.enabled = false;
        this.renderer.domElement.style.cursor = 'grabbing';
        return;
      }

      const hitPin = this.pickStickyNotePin(e);
      if (hitPin) {
        e.stopImmediatePropagation();
        e.preventDefault();
        this.selectNote(hitPin.id);
        this.dragNotePin = {
          note: hitPin,
          startClient: { x: e.clientX, y: e.clientY },
          moved: false,
        };
        this.controls.enabled = false;
        this.renderer.domElement.style.cursor = 'grabbing';
        return;
      }
    }

    const s = this.pick(e);
    if (!s) {
      if (this.M === 'o' && e.button === 0) {
        const hitLine = this.pickMeasureLine(e);
        if (hitLine) {
          e.stopImmediatePropagation();
          e.preventDefault();
          this.selectMeasure(hitLine.id, null);
          return;
        }
        if (e.shiftKey) {
          e.stopImmediatePropagation();
          e.preventDefault();
          const rect = this.renderer.domElement.getBoundingClientRect();
          const x = clamp(e.clientX - rect.left, 0, rect.width);
          const y = clamp(e.clientY - rect.top, 0, rect.height);
          this.marqueeDrag = {
            pointerId: e.pointerId,
            startX: x,
            startY: y,
            curX: x,
            curY: y,
            additive: e.ctrlKey || e.metaKey,
          };
          this.controls.enabled = false;
          this.emptyClickStart = null;
          return;
        }
      }
      if (
        this.M === 'o' &&
        e.button === 0 &&
        !this.modalPauseCount &&
        (this.sel || this.selG || this.marc.size || this.selectedMeasureId || this.selectedNoteId)
      ) {
        this.emptyClickStart = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }
      return;
    }
    this.emptyClickStart = null;

    if (e.ctrlKey || e.metaKey) {
      e.stopImmediatePropagation();
      e.preventDefault();
      const prim = !this.marc.size && this.sel;
      if (prim && this.sel) this.marc.add(this.sel);
      if (!(prim && s === this.sel)) {
        if (this.marc.has(s)) this.marc.delete(s);
        else this.marc.add(s);
      }
      this.resetMarcTransient();
      this.marcVis();
      if (this.marc.size >= 2 && (this.sel || this.selG)) {
        this.elegir(null);
      } else {
        this.emitState();
      }
      return;
    }

    if (this.marc.size && !this.marc.has(s)) {
      this.marc.clear();
      this.resetMarcTransient();
      this.marcVis();
    }
    const mk2 = this.getMarkedObjects();
    const multi = mk2.length >= 2 && this.marc.has(s);
    const solo = e.shiftKey || !s.g;
    let ms = solo ? [s] : this.miembros(s.g!);
    if (multi) {
      const u = new Set<SceneObject>();
      mk2.forEach((o) =>
        (e.shiftKey || !o.g ? [o] : this.miembros(o.g)).forEach((x) => u.add(x))
      );
      ms = [...u];
    }

    const blocked = multi
      ? ms.some((o) => this.bl(o))
      : solo
      ? this.bl(s)
      : s.g!.lk || ms.some((o) => o.lk);

    if (blocked) {
      if (multi) {
        if (this.sel || this.selG) this.elegir(null);
      } else {
        this.elegir(s, null, { expandNotes: true });
      }
      return;
    }

    e.stopImmediatePropagation();
    e.preventDefault();
    if (multi) {
      if (this.sel || this.selG) this.elegir(null);
      this.activeScaleSession = null;
    } else {
      this.elegir(s, null, { expandNotes: true });
    }
    this.dragM = ms;
    this.pl.constant = -s.p.z;
    this.ray.ray.intersectPlane(this.pl, this.pt);
    this.off.set(s.p.x - this.pt.x, 0, -s.p.y - this.pt.z);
    this.drag = s;
    this.controls.enabled = false;
  };

  private onCanvasPointerDownLook = (e: PointerEvent) => {
    if (this.M === 'o' || this.drag || this.lookDrag) return;
    this.lookDrag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      x0: e.clientX,
      y0: e.clientY,
    };
    this.renderer.domElement.setPointerCapture(e.pointerId);
  };

  private onWindowPointerMove = (e: PointerEvent) => {
    if (this.marqueeDrag && e.pointerId === this.marqueeDrag.pointerId) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.marqueeDrag.curX = clamp(e.clientX - rect.left, 0, rect.width);
      this.marqueeDrag.curY = clamp(e.clientY - rect.top, 0, rect.height);
      const minX = Math.min(this.marqueeDrag.startX, this.marqueeDrag.curX);
      const minY = Math.min(this.marqueeDrag.startY, this.marqueeDrag.curY);
      const maxX = Math.max(this.marqueeDrag.startX, this.marqueeDrag.curX);
      const maxY = Math.max(this.marqueeDrag.startY, this.marqueeDrag.curY);
      const width = maxX - minX;
      const height = maxY - minY;
      if (Math.hypot(width, height) >= 4) {
        const hits = this.findObjectsInScreenRect(minX, minY, maxX, maxY);
        this.callbacks.onSelectionBoxChange?.({
          visible: true,
          x: minX,
          y: minY,
          width,
          height,
          count: hits.length,
        });
      }
      return;
    }
    if (this.lookDrag && e.pointerId === this.lookDrag.id) {
      this.yaw += (e.clientX - this.lookDrag.x) * 0.005;
      this.pitch = clamp(
        this.pitch + (e.clientY - this.lookDrag.y) * 0.005,
        this.M === 'c' ? -1.5 : -Math.PI / 2,
        this.M === 'c' ? 1.5 : Math.PI / 2
      );
      this.lookDrag.x = e.clientX;
      this.lookDrag.y = e.clientY;
    }
    if (this.dragNotePin) {
      const dn = this.dragNotePin;
      const mv = Math.hypot(e.clientX - dn.startClient.x, e.clientY - dn.startClient.y);
      if (mv > 3) dn.moved = true;
      this.ptr(e);
      const hits = this.ray.intersectObject(dn.note.targetObj.h, true);
      if (hits.length) {
        dn.note.targetObj.h.updateMatrixWorld(true);
        const loc = dn.note.targetObj.h.worldToLocal(hits[0].point.clone());
        dn.note.anchor = { x: loc.x, y: loc.y, z: loc.z };
        this.refreshStickyNotePositions();
        this.emitStickyNoteViews();
        this.emitState();
      }
      return;
    }
    if (this.dragMeasure) {
      const dm = this.dragMeasure;
      const mv = Math.hypot(e.clientX - dm.startClient.x, e.clientY - dm.startClient.y);
      if (mv > 3) dm.moved = true;
      const pt = this.pickMeasureVertexTarget(e, dm.m, dm.vIdx, dm.planeY);
      if (pt) {
        this.applyMeasureVertexWorld(dm.m, dm.vIdx, pt);
        this.showPlacementTagForWorld(e, pt);
        this.emitMeasureLabels();
        this.emitState();
      }
      return;
    }
    if (this.meshEditDrag && e.pointerId === this.meshEditDrag.pointerId) {
      this.handleMeshEditDragMove(e);
      return;
    }
    if (this.gizmoDrag && e.pointerId === this.gizmoDrag.pointerId) {
      const gd = this.gizmoDrag;
      const mv = Math.hypot(e.clientX - gd.startClientX, e.clientY - gd.startClientY);
      if (mv > 2) gd.moved = true;

      this.ptr(e);
      const is2D = this.workspaceMode === '2d';
      const unit = is2D ? 'cm' : this.measureUnit;

      if (gd.op === 'translate' && gd.axis !== 'xyz') {
        const ax = gd.axis;
        const tNow = projectRayOntoAxisLine(
          this.ray.ray.origin,
          this.ray.ray.direction,
          gd.pivotStartW,
          gd.axisWorld,
          gd.lastT
        );
        gd.lastT = tNow;
        const rawDelta = tNow - gd.t0;
        const delta =
          this.paso && !e.altKey
            ? Math.round(rawDelta / this.paso) * this.paso
            : rawDelta;

        gd.items.forEach((it) => {
          it.o.p[ax] = +(it.p[ax] + delta).toFixed(6);
          this.ap(it.o);
        });
        const sign = delta >= 0 ? '+' : '-';
        this.showGizmoTag(
          e,
          `Mover ${ax.toUpperCase()}: ${sign}${formatoDistancia(
            Math.abs(delta),
            unit
          )}`
        );
        this.refreshGizmo();
        this.emitState();
      } else if (gd.op === 'rotate' && gd.axis !== 'xyz') {
        const ax = gd.axis;
        const ang = computeRotationAngleOnPlane(
          this.ray.ray.origin,
          this.ray.ray.direction,
          gd.pivotStartW,
          gd.axisWorld,
          gd.uAxis,
          gd.vAxis
        );
        if (ang !== null) {
          if (gd.lastAngleRad !== null) {
            gd.accumAngleRad += wrapSignedAngleRad(ang - gd.lastAngleRad);
          }
          gd.lastAngleRad = ang;
        } else {
          // Grazing fallback using screen-space drag
          const sp = gd.screenPivot;
          if (sp) {
            const v1x = gd.prevClientX - sp.x;
            const v1y = gd.prevClientY - sp.y;
            const v2x = e.clientX - sp.x;
            const v2y = e.clientY - sp.y;
            const l1 = Math.hypot(v1x, v1y);
            const l2 = Math.hypot(v2x, v2y);
            if (l1 > 10 && l2 > 10) {
              const dTheta = Math.atan2(
                v1x * v2y - v1y * v2x,
                v1x * v2x + v1y * v2y
              );
              gd.accumAngleRad += -dTheta;
            } else {
              gd.accumAngleRad += (e.clientX - gd.prevClientX) * 0.012;
            }
          } else {
            gd.accumAngleRad += (e.clientX - gd.prevClientX) * 0.012;
          }
          gd.lastAngleRad = null;
        }
        gd.prevClientX = e.clientX;
        gd.prevClientY = e.clientY;

        const rawDeg = THREE.MathUtils.radToDeg(gd.accumAngleRad);
        const deg = snapGizmoRotationDeg(
          rawDeg,
          e.ctrlKey || e.metaKey,
          e.shiftKey
        );
        const qDelta = buildUserAxisDeltaQuaternion({ [ax]: deg });
        gd.items.forEach((it) => {
          const nextPose = rotateUserPoseAroundPivot(
            it.p,
            it.gi,
            it.inc,
            it.roll,
            gd.pivotStartW,
            qDelta
          );
          it.o.p = nextPose.p;
          it.o.gi = nextPose.gi;
          it.o.inc = nextPose.inc;
          it.o.roll = nextPose.roll;
          this.ap(it.o);
        });
        if (gd.kind === 'group' && this.selG && gd.startGroupRot && ax === 'z') {
          this.selG.gi =
            Math.round((gd.startGroupRot.gi + deg) * 1e4) / 1e4;
        }
        if (gd.kind === 'multi' && gd.startMarcRot && ax === 'z') {
          this.marcGi = Math.round((gd.startMarcRot.gi + deg) * 1e4) / 1e4;
        }
        this.updateGizmoGuide(
          'rotate',
          ax,
          gd.pivotStartW,
          gd.gizmoScaleAtStart,
          THREE.MathUtils.degToRad(deg)
        );
        this.showGizmoTag(
          e,
          `Rotar ${ax.toUpperCase()}: ${deg >= 0 ? '+' : ''}${fmt(deg, 1)}°`
        );
        this.refreshGizmo();
        this.emitState();
      } else if (gd.op === 'scale') {
        let factor = 1;
        if (gd.axis === 'xyz') {
          const deltaPx =
            e.clientX - gd.startClientX - (e.clientY - gd.startClientY);
          factor = snapGizmoScaleFactor(
            1 + deltaPx / 140,
            e.ctrlKey || e.metaKey,
            e.shiftKey
          );
        } else {
          const tNow = projectRayOntoAxisLine(
            this.ray.ray.origin,
            this.ray.ray.direction,
            gd.pivotStartW,
            gd.axisWorld,
            gd.lastT
          );
          gd.lastT = tNow;
          const refSpan = Math.max(
            0.08 * gd.gizmoScaleAtStart,
            Math.abs(gd.t0)
          );
          factor = snapGizmoScaleFactor(
            1 + (tNow - gd.t0) / refSpan,
            e.ctrlKey || e.metaKey,
            e.shiftKey
          );
        }

        const sx = gd.axis === 'xyz' || gd.axis === 'x' ? factor : 1;
        const syUser = gd.axis === 'xyz' || gd.axis === 'y' ? factor : 1;
        const szUser = gd.axis === 'xyz' || gd.axis === 'z' ? factor : 1;
        const pv = gd.basePivotScaleW;

        gd.items.forEach((it) => {
          const o = it.o;
          if (o.tipo === 'Segmento' && it.endpoints) {
            const wa = userToWorld(it.endpoints.a);
            const wb = userToWorld(it.endpoints.b);
            wa.set(
              pv.x + (wa.x - pv.x) * sx,
              pv.y + (wa.y - pv.y) * szUser,
              pv.z + (wa.z - pv.z) * syUser
            );
            wb.set(
              pv.x + (wb.x - pv.x) * sx,
              pv.y + (wb.y - pv.y) * szUser,
              pv.z + (wb.z - pv.z) * syUser
            );
            const tr = segmentTransformFromEndpoints(
              worldToUser(wa),
              worldToUser(wb)
            );
            o.p = tr.p;
            o.d = tr.d;
            o.gi = tr.gi;
            o.inc = tr.inc;
            o.roll = tr.roll;
            this.ap(o);
            return;
          }

          const pw = new THREE.Vector3(it.p.x, it.p.z, -it.p.y);
          pw.set(
            pv.x + (pw.x - pv.x) * sx,
            pv.y + (pw.y - pv.y) * szUser,
            pv.z + (pw.z - pv.z) * syUser
          );
          o.p.x = Math.round(pw.x * 1e6) / 1e6;
          o.p.y = Math.round(-pw.z * 1e6) / 1e6;
          o.p.z = Math.round(pw.y * 1e6) / 1e6;

          if (o.tipo !== 'Punto') {
            const factors = computeRotatedLocalScaleFactors(
              it.gi,
              it.inc,
              it.roll,
              { x: sx, y: szUser, z: syUser }
            );
            o.d.x = Math.max(1e-4, Math.round(it.d.x * factors.x * 1e6) / 1e6);
            o.d.y = Math.max(1e-4, Math.round(it.d.y * factors.y * 1e6) / 1e6);
            if (!SHAPE_DEFS[o.tipo]?.is2D) {
              o.d.z = Math.max(
                1e-4,
                Math.round(it.d.z * factors.z * 1e6) / 1e6
              );
            }
          }
          this.ap(o);
        });

        const pct = Math.round(factor * 100);
        if (gd.axis === 'xyz') {
          this.showGizmoTag(e, `Escala uniforme: ${pct}%`);
        } else {
          this.showGizmoTag(
            e,
            `Escala ${gd.axis.toUpperCase()}: ${pct}% (${formatoDistancia(
              gd.baseSize[gd.axis] * factor,
              unit
            )})`
          );
        }
        this.refreshGizmo();
        this.emitState();
      }
      return;
    }
    if (this.drag) {
      this.ptr(e);
      if (!this.ray.ray.intersectPlane(this.pl, this.pt)) return;
      const sn = (v: number) => (this.paso ? Math.round(v / this.paso) * this.paso : v);
      const rawNx = this.pt.x + this.off.x;
      const rawNy = -(this.pt.z + this.off.z);
      let nx = sn(rawNx);
      let ny = sn(rawNy);

      if (this.vertexSnap && !e.altKey) {
        const camDist = this.camera.position.distanceTo(this.controls.target);
        const thr =
          this.workspaceMode === '2d'
            ? clamp(camDist * 0.02, 0.004, 0.02)
            : clamp(camDist * 0.025, 0.06, 0.28);
        const snap = findBestDragSnap(
          this.drag,
          this.dragM,
          rawNx,
          rawNy,
          this.objs,
          thr
        );
        if (snap) {
          nx = +(rawNx + snap.dx).toFixed(6);
          ny = +(rawNy + snap.dy).toFixed(6);
          this.showSnapMarker(snap.worldPoint, snap.kind, snap.targetObj.nombre);
        } else {
          this.hideSnapMarker();
        }
      } else {
        this.hideSnapMarker();
      }

      const dx = nx - this.drag.p.x;
      const dy = ny - this.drag.p.y;
      if (dx || dy) {
        this.dragM.forEach((o) => {
          o.p.x += dx;
          o.p.y += dy;
          this.ap(o);
        });
        this.drag.p.x = nx;
        this.drag.p.y = ny;
        this.ap(this.drag);
        this.emitState();
      }
    }
  };

  private onWindowPointerUp = (e: PointerEvent) => {
    if (this.marqueeDrag && e.pointerId === this.marqueeDrag.pointerId) {
      const md = this.marqueeDrag;
      this.marqueeDrag = null;
      this.controls.enabled = this.M === 'o';
      this.callbacks.onSelectionBoxChange?.({
        visible: false,
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        count: 0,
      });

      const minX = Math.min(md.startX, md.curX);
      const minY = Math.min(md.startY, md.curY);
      const maxX = Math.max(md.startX, md.curX);
      const maxY = Math.max(md.startY, md.curY);
      const mv = Math.hypot(maxX - minX, maxY - minY);

      if (mv < 5) {
        const s = this.pick(e);
        if (s) {
          if (e.ctrlKey || e.metaKey) {
            const prim = !this.marc.size && this.sel;
            if (prim && this.sel) this.marc.add(this.sel);
            if (!(prim && s === this.sel)) {
              if (this.marc.has(s)) this.marc.delete(s);
              else this.marc.add(s);
            }
            this.resetMarcTransient();
            this.marcVis();
            if (this.marc.size >= 2 && (this.sel || this.selG)) {
              this.elegir(null);
            } else {
              this.emitState();
            }
          } else {
            this.marc.clear();
            this.resetMarcTransient();
            this.marcVis();
            this.marqueeMode = false;
            this.elegir(s, null, { expandNotes: true });
          }
        } else if (!md.additive) {
          this.marc.clear();
          this.resetMarcTransient();
          this.marcVis();
          this.elegir(null);
        }
        return;
      }

      const hits = this.findObjectsInScreenRect(minX, minY, maxX, maxY);
      if (md.additive) {
        if (!this.marc.size && this.sel) this.marc.add(this.sel);
        hits.forEach((o) => this.marc.add(o));
        this.resetMarcTransient();
        const mk = this.getMarkedObjects();
        if (mk.length >= 2) {
          this.marcVis();
          this.marqueeMode = false;
          this.elegir(null);
          this.callbacks.onUserSelection?.();
        } else if (mk.length === 1) {
          this.marc.clear();
          this.marcVis();
          this.marqueeMode = false;
          this.elegir(mk[0], null, { expandNotes: true });
        } else {
          this.marcVis();
          this.emitState();
        }
        return;
      }

      this.marc.clear();
      this.resetMarcTransient();
      if (hits.length === 0) {
        this.marcVis();
        this.elegir(null);
        this.callbacks.onToast('info', 'No se encontraron objetos dentro del recuadro.');
      } else if (hits.length === 1) {
        this.marcVis();
        this.marqueeMode = false;
        this.elegir(hits[0], null, { expandNotes: true });
      } else {
        hits.forEach((o) => this.marc.add(o));
        this.marcVis();
        this.marqueeMode = false;
        this.elegir(null);
        this.callbacks.onUserSelection?.();
      }
      return;
    }
    if (this.meshEditDrag && e.pointerId === this.meshEditDrag.pointerId) {
      this.finishMeshEditGizmoDrag();
      return;
    }
    if (this.meshEditClickPending && e.pointerId === this.meshEditClickPending.pointerId) {
      const cp = this.meshEditClickPending;
      this.meshEditClickPending = null;
      const mv = Math.hypot(e.clientX - cp.x, e.clientY - cp.y);
      if (mv < 5 && this.meshEdit && this.M === 'o' && !this.modalPauseCount) {
        this.handleMeshEditClickSelect(e, cp.additive);
      }
      return;
    }
    if (this.gizmoDrag && e.pointerId === this.gizmoDrag.pointerId) {
      const wasMoved = this.gizmoDrag.moved;
      this.gizmoDrag = null;
      this.clearGizmoGuideGroup();
      this.hoveredGizmoKey = null;
      this.refreshGizmoHandleAppearance();
      if (this.renderer) this.renderer.domElement.style.cursor = '';
      this.callbacks.onPlacementTagChange({ visible: false, x: 0, y: 0, text: '' });
      this.controls.enabled = this.M === 'o';
      if (wasMoved) {
        this.dirty = true;
        this.commit();
        this.planAutoSave();
      }
      this.refreshGizmo();
      this.emitMeasureLabels();
      this.emitState();
      return;
    }
    if (this.dragNotePin) {
      const wasMoved = this.dragNotePin.moved;
      this.dragNotePin = null;
      if (this.renderer) this.renderer.domElement.style.cursor = '';
      this.controls.enabled = this.M === 'o';
      if (wasMoved) {
        this.dirty = true;
        this.commit();
        this.planAutoSave();
      }
      this.emitStickyNoteViews();
      this.emitState();
      return;
    }
    if (this.dragMeasure) {
      const wasMoved = this.dragMeasure.moved;
      this.dragMeasure = null;
      this.hideSnapMarker();
      if (this.renderer) this.renderer.domElement.style.cursor = '';
      this.callbacks.onPlacementTagChange({ visible: false, x: 0, y: 0, text: '' });
      this.controls.enabled = this.M === 'o';
      if (wasMoved) {
        this.dirty = true;
        this.commit();
        this.planAutoSave();
      }
      this.emitMeasureLabels();
      this.emitState();
      return;
    }
    if (this.emptyClickStart && e.pointerId === this.emptyClickStart.id) {
      const mv = Math.hypot(
        e.clientX - this.emptyClickStart.x,
        e.clientY - this.emptyClickStart.y
      );
      this.emptyClickStart = null;
      if (
        mv < 5 &&
        this.M === 'o' &&
        !this.modalPauseCount &&
        !this.pendingPlacement &&
        !this.segmentMode &&
        !this.measureMode &&
        !this.noteMode &&
        !this.relocatingMeasureVertex
      ) {
        if (this.marc.size) this.clearMarked();
        if (this.selectedMeasureId) this.selectMeasure(null);
        if (this.selectedNoteId) this.selectNote(null);
        this.elegir(null);
      }
    }
    if (this.lookDrag && e.pointerId === this.lookDrag.id) {
      const mv = Math.hypot(e.clientX - this.lookDrag.x0, e.clientY - this.lookDrag.y0);
      this.lookDrag = null;
      if (mv < 6 && this.M === 'c' && !this.modalPauseCount) {
        const s = this.pick(e);
        if (s) this.elegir(s, null, { expandNotes: true });
      }
    }
    if (this.drag) {
      this.drag = null;
      this.dragM = [];
      this.hideSnapMarker();
      this.controls.enabled = this.M === 'o';
      this.scheduleCommit();
      this.emitState();
    }
  };

  private onWindowPointerCancel = () => {
    this.emptyClickStart = null;
    this.lookDrag = null;
    if (this.marqueeDrag) {
      this.marqueeDrag = null;
      this.callbacks.onSelectionBoxChange?.({
        visible: false,
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        count: 0,
      });
      this.controls.enabled = this.M === 'o';
    }
    this.hideSnapMarker();
    if (this.dragNotePin) {
      this.dragNotePin = null;
      if (this.renderer) this.renderer.domElement.style.cursor = '';
      this.controls.enabled = this.M === 'o';
    }
    if (this.dragMeasure) {
      this.dragMeasure = null;
      if (this.renderer) this.renderer.domElement.style.cursor = '';
      this.callbacks.onPlacementTagChange({ visible: false, x: 0, y: 0, text: '' });
      this.controls.enabled = this.M === 'o';
    }
    this.meshEditClickPending = null;
    if (this.meshEditDrag) {
      this.cancelMeshEditGizmoDrag();
    }
    if (this.gizmoDrag) {
      this.gizmoDrag = null;
      this.clearGizmoGuideGroup();
      this.hoveredGizmoKey = null;
      this.refreshGizmoHandleAppearance();
      if (this.renderer) this.renderer.domElement.style.cursor = '';
      this.callbacks.onPlacementTagChange({ visible: false, x: 0, y: 0, text: '' });
      this.controls.enabled = this.M === 'o';
      this.refreshGizmo();
    }
    if (this.drag) {
      this.drag = null;
      this.dragM = [];
      this.controls.enabled = this.M === 'o';
    }
  };

  private onWindowBlur = () => {
    this.K = {};
    this.orbitK = {};
    this.emptyClickStart = null;
    this.meshEditClickPending = null;
    if (this.meshEditDrag) {
      this.cancelMeshEditGizmoDrag();
    }
    if (this.gizmoDrag) {
      this.gizmoDrag = null;
      this.clearGizmoGuideGroup();
      this.hoveredGizmoKey = null;
      this.refreshGizmoHandleAppearance();
      if (this.renderer) this.renderer.domElement.style.cursor = '';
      this.callbacks.onPlacementTagChange({ visible: false, x: 0, y: 0, text: '' });
      if (this.controls) this.controls.enabled = this.M === 'o';
      this.refreshGizmo();
    }
    if (this.marqueeDrag) {
      this.marqueeDrag = null;
      this.callbacks.onSelectionBoxChange?.({
        visible: false,
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        count: 0,
      });
      if (this.controls) this.controls.enabled = this.M === 'o';
    }
  };

  private onCanvasWheel = (e: WheelEvent) => {
    this.interruptCameraAnimation();
    if (this.M !== 'v') return;
    e.preventDefault();
    this.camera.position.y = clamp(
      this.camera.position.y * (1 + Math.sign(e.deltaY) * 0.1),
      0.3,
      60
    );
  };

  public setMoveKey(key: string, pressed: boolean): void {
    this.K[key] = pressed;
  }

  public clearMoveKeys(): void {
    this.K = {};
  }

  public setOrbitPanKey(key: string, pressed: boolean): void {
    this.orbitK[key] = pressed;
  }

  public clearOrbitPanKeys(): void {
    this.orbitK = {};
  }

  private panOrbit(dt: number): boolean {
    const f = (this.orbitK.up ? 1 : 0) - (this.orbitK.dn ? 1 : 0);
    const r = (this.orbitK.rt ? 1 : 0) - (this.orbitK.lt ? 1 : 0);
    if (!f && !r) return false;

    const fwd = new THREE.Vector3();
    this.camera.getWorldDirection(fwd);
    fwd.y = 0;
    if (fwd.lengthSq() < 1e-6) {
      fwd.set(0, 1, 0).applyQuaternion(this.camera.quaternion);
      fwd.y = 0;
    }
    if (fwd.lengthSq() < 1e-6) {
      fwd.set(0, 0, -1);
    } else {
      fwd.normalize();
    }

    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const move = new THREE.Vector3()
      .addScaledVector(fwd, f)
      .addScaledVector(right, r);
    if (move.lengthSq() < 1e-6) return false;
    move.normalize();

    const dist = this.camera.position.distanceTo(this.controls.target);
    const minSpeed = this.workspaceMode === '2d' ? 0.06 : 1.5;
    const speed = clamp(dist * 0.85, minSpeed, 16) * (this.orbitK.sh ? 2 : 1) * dt;
    move.multiplyScalar(speed);

    this.camera.position.add(move);
    this.controls.target.add(move);
    return true;
  }

  private choca(
    cl: THREE.Object3D[],
    p: THREE.Vector3,
    ax: number,
    az: number,
    dist: number
  ): boolean {
    this._d.set(ax, 0, az);
    this.rc.near = 0;
    this.rc.far = dist + RAD;
    for (const y of [0.2, this.eye * 0.5, this.eye - 0.1]) {
      for (const l of [-0.7 * RAD, 0, 0.7 * RAD]) {
        this._o.set(p.x + (az ? l : 0), y, p.z + (ax ? l : 0));
        this.rc.set(this._o, this._d);
        if (this.rc.intersectObjects(cl, true).length) return true;
      }
    }
    return false;
  }

  private mover(dt: number): void {
    const sp =
      (this.M === 'c' ? 1.6 : 2 + this.camera.position.y * 0.5) *
      (this.K.sh ? 2 : 1) *
      dt;
    const f = (this.K.w ? 1 : 0) - (this.K.s ? 1 : 0);
    const r = (this.K.d ? 1 : 0) - (this.K.a ? 1 : 0);
    const p = this.camera.position;

    if (f || r) {
      const sy = Math.sin(this.yaw);
      const cy = Math.cos(this.yaw);
      const dx = -sy * f + cy * r;
      const dz = -cy * f - sy * r;
      const n = Math.hypot(dx, dz);
      const mx = (dx / n) * sp;
      const mz = (dz / n) * sp;
      const cl = this.M === 'c' ? this.objs.filter((o) => o.col).map((o) => o.h) : [];

      if (cl.length) {
        cl.forEach((h) => h.updateMatrixWorld(true));
        if (mx && !this.choca(cl, p, Math.sign(mx), 0, Math.abs(mx))) p.x += mx;
        if (mz && !this.choca(cl, p, 0, Math.sign(mz), Math.abs(mz))) p.z += mz;
      } else {
        p.x += mx;
        p.z += mz;
      }
    }

    if (this.M === 'v') {
      p.y = clamp(p.y + ((this.K.up ? 1 : 0) - (this.K.dn ? 1 : 0)) * sp, 0.3, 60);
    } else {
      const { x: L, y: W } = this.dim;
      const m = Math.min(0.25, L / 2, W / 2);
      p.x = clamp(p.x, m, L - m);
      p.z = clamp(p.z, -W + m, -m);
      p.y = this.eye;
    }
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  // ==================== Camera & Views ====================

  public vista(v: ViewPreset): void {
    if (this.workspaceMode === '2d') {
      if (this.M !== 'o') this.setCameraMode('o');
      const { x: L, y: W } = this.dim;
      const aspect = this.getWidth() / this.getHeight();
      const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
      const dist = (Math.max(W, L / aspect) / (2 * Math.tan(fovRad / 2))) * 1.15;
      this.camera.position.set(L / 2, dist, -W / 2 + 0.0001);
      this.controls.target.set(L / 2, 0, -W / 2);
      this.controls.update();
      this.needsRender = true;
      return;
    }

    if (this.M !== 'o') {
      this.camSaved = {};
      this.colocarCam(this.M);
      return;
    }

    let targetKey = 'scene';
    let hasTarget = false;
    const box = new THREE.Box3();

    if (this.sel && this.objs.includes(this.sel)) {
      this.sel.h.updateMatrixWorld(true);
      box.setFromObject(this.sel.h);
      if (!box.isEmpty()) {
        hasTarget = true;
        targetKey = `obj:${this.uidOf(this.sel)}`;
      }
    } else if (this.selG && this.grupos.includes(this.selG)) {
      this.gbox(this.selG, box);
      if (!box.isEmpty()) {
        hasTarget = true;
        targetKey = `grp:${this.selG.id}`;
      }
    } else if (this.marc.size > 0) {
      const mk = [...this.marc].filter((o) => this.objs.includes(o));
      if (mk.length > 0) {
        mk.forEach((o) => {
          o.h.updateMatrixWorld(true);
          box.expandByObject(o.h);
        });
        if (!box.isEmpty()) {
          hasTarget = true;
          targetKey = `marc:${mk
            .map((o) => this.uidOf(o))
            .sort((a, b) => a - b)
            .join(',')}`;
        }
      }
    }

    let c: THREE.Vector3;
    let s: number;
    if (hasTarget) {
      const size = box.getSize(new THREE.Vector3());
      c = box.getCenter(new THREE.Vector3());
      s = Math.max(size.x, size.y, size.z, 0.35);
    } else {
      const { x: L, y: W, z: H } = this.dim;
      s = Math.max(L, W, H);
      c = new THREE.Vector3(L / 2, H / 2, -W / 2);
    }

    if (v === 'l') {
      if (this.lastVistaPreset === 'l' && this.lastVistaTargetKey === targetKey) {
        this.lateralIdx = (this.lateralIdx + 1) % 4;
      } else {
        this.lateralIdx = 0;
      }
    } else {
      this.lateralIdx = 0;
    }
    this.lastVistaPreset = v;
    this.lastVistaTargetKey = targetKey;

    const d = s * 2.6;
    const lateralOffsets: [number, number][] = [
      [d, 0],   // +X (Derecha)
      [0, -d],  // -Z (Atrás)
      [-d, 0],  // -X (Izquierda)
      [0, d],   // +Z (Frente)
    ];
    const [lx, lz] = lateralOffsets[this.lateralIdx];

    const presets: Record<ViewPreset, [number, number, number, THREE.Vector3]> = {
      p: [c.x + s * 1.1, c.y + s * 0.9, c.z + s * 1.5, c],
      t: [
        c.x,
        (hasTarget ? c.y : 0) + s * 2.4,
        c.z + 0.01,
        new THREE.Vector3(c.x, hasTarget ? c.y : 0, c.z),
      ],
      f: [c.x, c.y, c.z + d, c],
      l: [c.x + lx, c.y, c.z + lz, c],
    };
    const m = presets[v];
    this.camera.position.set(m[0], m[1], m[2]);
    this.controls.target.copy(m[3]);
    this.controls.update();
    this.needsRender = true;
  }

  // ==================== Camera Keyframes & Presentation Animation ====================

  private getCurrentCameraPose(): { position: Vec3; target: Vec3 } {
    const pos = this.camera.position;
    let tgt: THREE.Vector3;
    if (this.M === 'o') {
      tgt = this.controls.target.clone();
    } else {
      const fwd = new THREE.Vector3(0, 0, -1).applyEuler(this.camera.rotation);
      tgt = pos.clone().addScaledVector(fwd, 3);
    }
    return {
      position: {
        x: +pos.x.toFixed(4),
        y: +pos.y.toFixed(4),
        z: +pos.z.toFixed(4),
      },
      target: {
        x: +tgt.x.toFixed(4),
        y: +tgt.y.toFixed(4),
        z: +tgt.z.toFixed(4),
      },
    };
  }

  private interruptCameraAnimation(): void {
    let changed = false;
    if (this.singleTween) {
      this.singleTween = null;
      changed = true;
    }
    if (this.kfPlayback.playing) {
      this.kfPlayback = { ...this.kfPlayback, playing: false, paused: true };
      changed = true;
    }
    if (changed) {
      if (this.controls) this.controls.enableDamping = true;
      this.emitState();
    }
  }

  private applyCameraPoseSmooth(
    fromPos: THREE.Vector3,
    fromTarget: THREE.Vector3,
    toPos: THREE.Vector3,
    toTarget: THREE.Vector3,
    u: number
  ): void {
    const target = fromTarget.clone().lerp(toTarget, u);
    const offA = fromPos.clone().sub(fromTarget);
    const offB = toPos.clone().sub(toTarget);
    const lenA = offA.length();
    const lenB = offB.length();

    let pos: THREE.Vector3;
    if (lenA > 1e-4 && lenB > 1e-4) {
      const dirA = offA.clone().divideScalar(lenA);
      const dirB = offB.clone().divideScalar(lenB);
      const dot = clamp(dirA.dot(dirB), -1, 1);
      const len = lenA + (lenB - lenA) * u;
      if (dot < -0.995) {
        const rot = new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(0, 1, 0),
          Math.PI * u
        );
        pos = target.clone().addScaledVector(dirA.applyQuaternion(rot), len);
      } else {
        const qFull = new THREE.Quaternion().setFromUnitVectors(dirA, dirB);
        const qStep = new THREE.Quaternion().slerp(qFull, u);
        pos = target.clone().addScaledVector(dirA.applyQuaternion(qStep), len);
      }
    } else {
      pos = fromPos.clone().lerp(toPos, u);
    }

    this.camera.position.copy(pos);
    this.controls.target.copy(target);
    this.controls.update();
  }

  private stepSingleTween(dt: number): void {
    const tw = this.singleTween;
    if (!tw) return;
    tw.elapsed += dt;
    const raw = clamp(tw.elapsed / tw.duration, 0, 1);
    const u = raw * raw * raw * (raw * (raw * 6 - 15) + 10);
    this.controls.enableDamping = false;
    this.applyCameraPoseSmooth(tw.fromPos, tw.fromTarget, tw.toPos, tw.toTarget, u);
    if (raw >= 1) {
      this.singleTween = null;
      this.controls.enableDamping = true;
    }
    this.needsRender = true;
  }

  private evaluateKeyframePath(tRaw: number): void {
    const kfs = this.keyframes;
    if (kfs.length < 2) return;
    const t = clamp(tRaw, 0, 1);
    const loop = this.kfPlayback.loop;
    const n = kfs.length;
    const segCount = loop ? n : n - 1;
    const segFloat = t * segCount;
    const segIdx = Math.min(segCount - 1, Math.floor(segFloat));
    const localT = t >= 1 && !loop ? 1 : segFloat - segIdx;

    this.kfPlayback.activeIndex = segIdx % n;

    if (n === 2) {
      const a = kfs[segIdx % 2];
      const b = kfs[(segIdx + 1) % 2];
      const eased = localT * localT * (3 - 2 * localT);
      this.applyCameraPoseSmooth(
        new THREE.Vector3(a.position.x, a.position.y, a.position.z),
        new THREE.Vector3(a.target.x, a.target.y, a.target.z),
        new THREE.Vector3(b.position.x, b.position.y, b.position.z),
        new THREE.Vector3(b.target.x, b.target.y, b.target.z),
        eased
      );
      return;
    }

    const posPts = kfs.map((k) => new THREE.Vector3(k.position.x, k.position.y, k.position.z));
    const tgtPts = kfs.map((k) => new THREE.Vector3(k.target.x, k.target.y, k.target.z));

    const hasDistinctPts = posPts.some((p, i) => i > 0 && p.distanceTo(posPts[0]) > 1e-4);
    if (!hasDistinctPts) {
      const a = kfs[segIdx % n];
      const b = kfs[(segIdx + 1) % n];
      const eased = localT * localT * (3 - 2 * localT);
      this.applyCameraPoseSmooth(
        posPts[segIdx % n],
        tgtPts[segIdx % n],
        posPts[(segIdx + 1) % n],
        tgtPts[(segIdx + 1) % n],
        eased
      );
      void a;
      void b;
      return;
    }

    const smooth = localT * localT * (3 - 2 * localT);
    const easedLocal =
      !loop && (segIdx === 0 || segIdx === segCount - 1)
        ? 0.35 * localT + 0.65 * smooth
        : 0.65 * localT + 0.35 * smooth;
    const u = clamp((segIdx + easedLocal) / segCount, 0, 1);

    const posCurve = new THREE.CatmullRomCurve3(posPts, loop, 'centripetal', 0.5);
    const tgtCurve = new THREE.CatmullRomCurve3(tgtPts, loop, 'centripetal', 0.5);

    this.camera.position.copy(posCurve.getPoint(u));
    this.controls.target.copy(tgtCurve.getPoint(u));
    this.controls.update();
  }

  private stepKeyframeAnimation(dt: number): void {
    if (!this.kfPlayback.playing || this.keyframes.length < 2) {
      this.kfPlayback.playing = false;
      this.controls.enableDamping = true;
      return;
    }
    const segCount = this.kfPlayback.loop
      ? this.keyframes.length
      : this.keyframes.length - 1;
    const totalDur = Math.max(0.5, this.kfPlayback.durationSec * segCount);
    let nextP = this.kfPlayback.progress + dt / totalDur;

    this.controls.enableDamping = false;
    if (nextP >= 1) {
      if (this.kfPlayback.loop) {
        nextP = nextP % 1;
      } else {
        nextP = 1;
        this.kfPlayback.progress = 1;
        this.evaluateKeyframePath(1);
        this.kfPlayback = {
          ...this.kfPlayback,
          playing: false,
          paused: false,
          progress: 1,
        };
        this.controls.enableDamping = true;
        this.needsRender = true;
        this.emitState();
        return;
      }
    }

    this.kfPlayback.progress = nextP;
    this.evaluateKeyframePath(nextP);
    this.needsRender = true;

    const now = performance.now();
    if (now - this.kfLastEmitTime >= 80) {
      this.kfLastEmitTime = now;
      this.emitState();
    }
  }

  public captureKeyframe(slotId?: string, customLabel?: string): void {
    const letters = 'ABCDEFGHIJKL'.split('');
    let targetId = slotId?.trim().toUpperCase();
    if (!targetId) {
      targetId = letters.find((ch) => !this.keyframes.some((k) => k.id === ch));
      if (!targetId) {
        this.callbacks.onToast('warning', 'Máximo 12 puntos de vista (keyframes) por escena.');
        return;
      }
    }

    const pose = this.getCurrentCameraPose();
    const idx = this.keyframes.findIndex((k) => k.id === targetId);
    if (idx >= 0) {
      this.keyframes[idx] = {
        ...this.keyframes[idx],
        ...(customLabel !== undefined ? { label: customLabel.trim().slice(0, 40) } : {}),
        position: pose.position,
        target: pose.target,
      };
    } else {
      if (this.keyframes.length >= 12) {
        this.callbacks.onToast('warning', 'Máximo 12 puntos de vista (keyframes) por escena.');
        return;
      }
      const nextKf: CameraKeyframe = {
        id: targetId,
        label: (customLabel || `Vista ${targetId}`).trim().slice(0, 40),
        position: pose.position,
        target: pose.target,
      };
      // Keep canonical A, B, C... order when capturing quick slots
      const orderIdx = letters.indexOf(targetId);
      if (orderIdx >= 0) {
        const insertAt = this.keyframes.findIndex((k) => {
          const ki = letters.indexOf(k.id);
          return ki === -1 || ki > orderIdx;
        });
        if (insertAt === -1) this.keyframes.push(nextKf);
        else this.keyframes.splice(insertAt, 0, nextKf);
      } else {
        this.keyframes.push(nextKf);
      }
    }

    this.dirty = true;
    this.planAutoSave();
    this.emitState();
  }

  public renameKeyframe(id: string, label: string): void {
    const kf = this.keyframes.find((k) => k.id === id);
    if (!kf) return;
    kf.label = label.slice(0, 40);
    this.dirty = true;
    this.planAutoSave();
    this.emitState();
  }

  public moveKeyframe(id: string, dir: -1 | 1): void {
    const idx = this.keyframes.findIndex((k) => k.id === id);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= this.keyframes.length) return;
    this.stopKeyframeAnimation(true);
    const [item] = this.keyframes.splice(idx, 1);
    this.keyframes.splice(nextIdx, 0, item);
    this.dirty = true;
    this.planAutoSave();
    this.emitState();
  }

  public deleteKeyframe(id: string): void {
    const idx = this.keyframes.findIndex((k) => k.id === id);
    if (idx < 0) return;
    this.keyframes.splice(idx, 1);
    if (this.keyframes.length < 2) {
      this.kfPlayback = { ...this.kfPlayback, playing: false, paused: false, progress: 0, activeIndex: 0 };
      if (this.controls) this.controls.enableDamping = true;
    }
    this.dirty = true;
    this.planAutoSave();
    this.emitState();
  }

  public clearKeyframes(): void {
    if (!this.keyframes.length) return;
    this.keyframes = [];
    this.singleTween = null;
    this.kfPlayback = { ...this.kfPlayback, playing: false, paused: false, progress: 0, activeIndex: 0 };
    if (this.controls) this.controls.enableDamping = true;
    this.dirty = true;
    this.planAutoSave();
    this.emitState();
  }

  public goToKeyframe(id: string): void {
    const kf = this.keyframes.find((k) => k.id === id);
    if (!kf) return;
    if (this.M !== 'o') this.setCameraMode('o');
    this.kfPlayback = { ...this.kfPlayback, playing: false, paused: false };
    this.singleTween = {
      fromPos: this.camera.position.clone(),
      fromTarget: this.controls.target.clone(),
      toPos: new THREE.Vector3(kf.position.x, kf.position.y, kf.position.z),
      toTarget: new THREE.Vector3(kf.target.x, kf.target.y, kf.target.z),
      elapsed: 0,
      duration: 0.65,
    };
    this.needsRender = true;
    this.emitState();
  }

  public playKeyframeAnimation(): void {
    if (this.keyframes.length < 2) {
      this.callbacks.onToast('warning', 'Definí al menos 2 puntos de vista para animar.');
      return;
    }
    if (this.M !== 'o') this.setCameraMode('o');
    this.singleTween = null;
    const startProgress =
      this.kfPlayback.paused && this.kfPlayback.progress < 0.995
        ? this.kfPlayback.progress
        : 0;
    this.kfPlayback = {
      ...this.kfPlayback,
      playing: true,
      paused: false,
      progress: startProgress,
    };
    this.kfLastEmitTime = performance.now();
    this.controls.enableDamping = false;
    this.evaluateKeyframePath(startProgress);
    this.needsRender = true;
    this.emitState();
  }

  public pauseKeyframeAnimation(): void {
    if (!this.kfPlayback.playing) return;
    this.kfPlayback = { ...this.kfPlayback, playing: false, paused: true };
    if (this.controls) this.controls.enableDamping = true;
    this.emitState();
  }

  public stopKeyframeAnimation(keepCurrentPose = false): void {
    this.singleTween = null;
    const wasActive = this.kfPlayback.playing || this.kfPlayback.paused || this.kfPlayback.progress > 0;
    this.kfPlayback = {
      ...this.kfPlayback,
      playing: false,
      paused: false,
      progress: 0,
      activeIndex: 0,
    };
    if (this.controls) this.controls.enableDamping = true;
    if (!keepCurrentPose && this.keyframes.length > 0) {
      const first = this.keyframes[0];
      if (this.M !== 'o') this.setCameraMode('o');
      this.camera.position.set(first.position.x, first.position.y, first.position.z);
      this.controls.target.set(first.target.x, first.target.y, first.target.z);
      this.controls.update();
      this.needsRender = true;
    }
    if (wasActive) this.emitState();
  }

  public setKeyframeLoop(loop: boolean): void {
    this.kfPlayback = { ...this.kfPlayback, loop };
    this.emitState();
  }

  public setKeyframeDuration(durationSec: number): void {
    if (!Number.isFinite(durationSec)) return;
    this.kfPlayback = {
      ...this.kfPlayback,
      durationSec: clamp(durationSec, 0.5, 12),
    };
    this.emitState();
  }

  public seekKeyframeAnimation(progress: number): void {
    if (this.keyframes.length < 2 || !Number.isFinite(progress)) return;
    if (this.M !== 'o') this.setCameraMode('o');
    this.singleTween = null;
    const p = clamp(progress, 0, 1);
    this.kfPlayback = {
      ...this.kfPlayback,
      playing: false,
      paused: p > 0 && p < 1,
      progress: p,
    };
    if (this.controls) this.controls.enableDamping = true;
    this.evaluateKeyframePath(p);
    this.needsRender = true;
    this.emitState();
  }

  private colocarCam(m: CameraMode): void {
    const { x: L, y: W, z: H } = this.dim;
    this.camera.fov = CAMERA_FOV[m];
    if (m === 'c') {
      this.eye = Math.min(1.6, H * 0.65);
      this.camera.position.set(
        this.walkStart ? this.walkStart.x : L / 2,
        this.eye,
        this.walkStart ? -this.walkStart.y : -Math.min(0.6, W / 2)
      );
      this.yaw = 0;
      this.pitch = 0;
      this.walkStart = null;
    } else {
      const a = this.getWidth() / this.getHeight();
      const t = Math.tan(((CAMERA_FOV.v / 2) * Math.PI) / 180);
      const h = Math.max((1.15 * Math.max(W, L / a)) / (2 * t), H + 0.5);
      this.camera.position.set(L / 2, h, -W / 2);
      this.yaw = 0;
      this.pitch = -Math.PI / 2;
    }
    this.camera.updateProjectionMatrix();
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  public setCameraMode(m: CameraMode): void {
    if (this.workspaceMode === '2d' && m !== 'o') {
      return;
    }
    if (m === this.M) {
      if (m !== 'o') {
        this.colocarCam(m);
        this.K = {};
      }
      return;
    }
    if (m !== 'o' && this.measureMode) {
      this.cancelarPuntoMedicion();
      this.measureMode = false;
    }
    if (m !== 'o' && this.pendingPlacement) {
      this.pendingPlacement = null;
    }
    if (m !== 'o' && this.segmentMode) {
      this.cancelSegmentMode();
    }
    if (m !== 'o' && this.relocatingMeasureVertex) {
      this.relocatingMeasureVertex = null;
    }
    if (m !== 'o' && this.noteMode) {
      this.noteMode = false;
    }
    if (m !== 'o' && this.marqueeMode) {
      this.setMarqueeMode(false);
    }
    if (m !== 'o' && this.meshEdit) {
      this.exitMeshEditMode(true);
    }
    if (this.M === 'o') {
      this.oPos.copy(this.camera.position);
      this.oTgt.copy(this.controls.target);
    } else {
      this.camSaved[this.M] = {
        p: this.camera.position.clone(),
        yaw: this.yaw,
        pitch: this.pitch,
      };
    }

    this.M = m;
    this.K = {};
    this.orbitK = {};
    this.emptyClickStart = null;
    this.controls.enabled = m === 'o';
    if (m === 'o') {
      this.camera.fov = CAMERA_FOV.o;
      this.camera.updateProjectionMatrix();
      this.camera.position.copy(this.oPos);
      this.controls.target.copy(this.oTgt);
      this.controls.update();
    } else if (this.camSaved[m]) {
      const s = this.camSaved[m]!;
      this.camera.fov = CAMERA_FOV[m];
      this.camera.updateProjectionMatrix();
      this.camera.position.copy(s.p);
      this.yaw = s.yaw;
      this.pitch = s.pitch;
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    } else {
      this.colocarCam(m);
    }
    if (this.placementMarker) {
      this.placementMarker.visible = this.M === 'o' && !this.measureMode;
    }
    this.needsRender = true;
    this.emitState();
  }

  public walkHere(): void {
    this.walkStart = { x: this.placementPos.x, y: this.placementPos.y };
    this.setCameraMode('c');
  }

  // ==================== Placement Cursor ====================

  private pickSnapOrFloor(
    e: PointerEvent,
    allowObjSurface = false
  ): { user: Vec3; world: THREE.Vector3; snapKind: SnapKind | null; objName?: string } | null {
    this.ptr(e);
    const rect = this.renderer.domElement.getBoundingClientRect();

    if (this.vertexSnap && !e.altKey) {
      const snap = findBestScreenSnap(
        e.clientX,
        e.clientY,
        rect,
        this.camera,
        this.ray.ray,
        this.objs
      );
      if (snap) {
        return {
          user: worldToUser(snap.worldPoint),
          world: snap.worldPoint,
          snapKind: snap.kind,
          objName: snap.obj.nombre,
        };
      }
    }

    if (allowObjSurface) {
      const objHit = this.pickObjectHit(e);
      if (objHit) {
        return {
          user: worldToUser(objHit.point),
          world: objHit.point,
          snapKind: null,
        };
      }
    }

    const floorHit = this.pickFloorPlanePoint(e);
    if (!floorHit) return null;
    const sn = (v: number) => (this.paso ? Math.round(v / this.paso) * this.paso : v);
    const x = clamp(sn(floorHit.x), 0, this.dim.x);
    const y = clamp(sn(-floorHit.z), 0, this.dim.y);
    const u = { x: +x.toFixed(6), y: +y.toFixed(6), z: 0 };
    return {
      user: u,
      world: userToWorld(u),
      snapKind: null,
    };
  }

  private actualizarCursor(e: PointerEvent): void {
    if (
      this.M !== 'o' ||
      this.modalPauseCount > 0 ||
      this.drag ||
      this.measureMode ||
      !this.placementMarker
    ) {
      return;
    }

    const picked = this.pickSnapOrFloor(
      e,
      this.segmentMode || this.pendingPlacement?.tipo === 'Punto'
    );
    if (!picked) return;

    this.placementPos.x = picked.user.x;
    this.placementPos.y = picked.user.y;
    this.placementCursor3D = { ...picked.user };

    if (picked.snapKind) {
      this.showSnapMarker(picked.world, picked.snapKind, picked.objName);
    } else {
      this.hideSnapMarker();
    }

    this.placementMarker.position.set(
      picked.world.x,
      picked.world.y + (this.workspaceMode === '2d' ? 0.0015 : 0.02),
      picked.world.z
    );

    if (this.segmentMode && this.segmentStart) {
      this.updateSegmentPreview(this.segmentStart, picked.user);
    }

    const r = this.renderer.domElement.getBoundingClientRect();
    const coordStr =
      this.workspaceMode === '2d'
        ? `x ${fmt(picked.user.x * 100, 1)} · y ${fmt(picked.user.y * 100, 1)} cm`
        : Math.abs(picked.user.z) > 1e-4 || this.segmentMode || this.pendingPlacement?.tipo === 'Punto'
        ? `x ${fmt(picked.user.x)} · y ${fmt(picked.user.y)} · z ${fmt(picked.user.z)} m`
        : `x ${fmt(picked.user.x)} m · y ${fmt(picked.user.y)} m`;
    const prefix = picked.snapKind
      ? `${
          picked.snapKind === 'point'
            ? 'Punto'
            : picked.snapKind === 'vertex'
            ? 'Vértice'
            : picked.snapKind === 'midpoint'
            ? 'Medio'
            : 'Arista'
        } · `
      : '';
    this.callbacks.onPlacementTagChange({
      visible: true,
      x: e.clientX - r.left + 12,
      y: e.clientY - r.top + 12,
      text: `${prefix}${coordStr}`,
    });
    this.needsRender = true;
  }

  public startPlacePrimitive(tipo: ShapeType): void {
    if (this.M !== 'o') this.setCameraMode('o');
    if (this.measureMode) this.terminarMedicion();
    if (this.segmentMode) this.cancelSegmentMode();
    if (this.noteMode) this.noteMode = false;
    if (this.marqueeMode) this.setMarqueeMode(false);
    if (this.relocatingMeasureVertex) this.relocatingMeasureVertex = null;
    if (tipo === 'Segmento') {
      this.startSegmentMode();
      return;
    }
    this.pendingPlacement = { kind: 'prim', tipo };
    this.emitState();
  }

  public cancelarColocacion(): void {
    this.pendingPlacement = null;
    this.hideSnapMarker();
    this.emitState();
  }

  private colocarEnCursor(): void {
    const p = { ...this.placementCursor3D };
    if (this.pendingPlacement?.kind === 'prim') {
      if (this.pendingPlacement.tipo === 'Punto') {
        this.addPunto(p, { select: true, commit: true });
      } else {
        this.addPrim(this.pendingPlacement.tipo as ShapeType, { p });
        this.scheduleCommit();
      }
    } else if (this.pendingPlacement?.kind === 'malla' && this.pendingPlacement.id) {
      this.colocarMallaEnCursor(
        this.pendingPlacement.id,
        this.pendingPlacement.tipo || 'Modelo 3D',
        p
      );
    }
    this.pendingPlacement = null;
    this.hideSnapMarker();
    this.emitState();
  }

  // ==================== Objects & Materials ====================

  private liberarObjeto(o: SceneObject): void {
    if (!o || !o.h) return;
    const geometrias = new Set<THREE.BufferGeometry>();
    const materiales = new Set<THREE.Material>();
    const texturas = new Set<THREE.Texture>();
    o.h.traverse((c) => {
      const line = c as THREE.LineSegments;
      if (line.isLineSegments) {
        if (line.geometry) geometrias.add(line.geometry);
        const lm = Array.isArray(line.material) ? line.material : [line.material];
        lm.filter(Boolean).forEach((m) => materiales.add(m));
        return;
      }
      const mesh = c as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (mesh.geometry) geometrias.add(mesh.geometry);
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.filter(Boolean).forEach((m) => {
        materiales.add(m);
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) texturas.add(std.map);
      });
      const cache = this.meshTexCache.get(mesh);
      if (cache) {
        if (cache.origGeom) geometrias.add(cache.origGeom);
        if (cache.boxGeom) geometrias.add(cache.boxGeom);
        const origMats = Array.isArray(cache.origMat) ? cache.origMat : [cache.origMat];
        origMats.filter(Boolean).forEach((m) => {
          materiales.add(m);
          const std = m as THREE.MeshStandardMaterial;
          if (std.map) texturas.add(std.map);
        });
        this.meshTexCache.delete(mesh);
      }
    });
    texturas.forEach((t) => t.dispose());
    materiales.forEach((m) => m.dispose());
    geometrias.forEach((g) => g.dispose());
    this.scene.remove(o.h);
    this.needsRender = true;
  }

  private mk(
    tipo: ShapeType,
    inner: THREE.Object3D,
    base: Vec3,
    st: Partial<SceneObject> = {}
  ): SceneObject {
    const h = new THREE.Group();
    h.add(inner);
    this.scene.add(h);
    const k = this.objs.length;
    const spread = this.workspaceMode === '2d' ? 0.045 : 0.6;
    const o: SceneObject = Object.assign(
      {
        uid: ++this.uidc,
        tipo,
        inner,
        h,
        base,
        nombre: `${tipo} ${++this.cnt}`,
        p: {
          x: this.dim.x / 2 + ((k % 4) - 1.5) * spread,
          y: this.dim.y / 2 + ((Math.floor(k / 4) % 3) - 1) * spread,
          z: 0,
        },
        d: { ...base },
        lk: false,
        g: null,
        col: this.colDef,
        pts: null,
        f0: null,
        sg: 1,
        exacto: false,
        txt: null,
        tm: null,
        tk: '',
        tex: null,
        tx: '',
        inc: 0,
        gi: 0,
        roll: 0,
        co: '#' + new THREE.Color().setHSL(Math.random(), 0.55, 0.55).getHexString(),
        wf: false,
        opacity: 1,
        shininess: 40,
        specularColor: '#ffffff',
        showDims: false,
        castShadow: this.shadowDef && tipo !== 'Punto' && this.workspaceMode === '3d',
        showSunRay: false,
      },
      st
    );
    this.objs.push(o);
    this.syncObjectShadowFlags(o);
    this.ap(o);
    return o;
  }

  public addPrim(tipo: ShapeType, st?: Partial<SceneObject>): SceneObject | null {
    const ex = tipo === 'Extruido' && st && st.pts;
    const geoFactory = SHAPE_DEFS[tipo]?.geo;
    if (!ex && !geoFactory) return null;
    const isGeomSpecial = tipo === 'Punto' || tipo === 'Segmento';
    const geom = ex
      ? geomExt(st!.pts!, st!.sg || 1)
      : isGeomSpecial
      ? geoFactory!()
      : uvCuerpo(tipo, unit(geoFactory!()));
    const m = new THREE.Mesh(geom, matForShape(tipo));
    const is2DMode = this.workspaceMode === '2d';
    const defaultBase =
      tipo === 'Punto'
        ? is2DMode
          ? { x: 0.0035, y: 0.0035, z: 0.0035 }
          : { x: 0.1, y: 0.1, z: 0.1 }
        : tipo === 'Segmento'
        ? is2DMode
          ? { x: 1, y: 0.0014, z: 0.0014 }
          : { x: 1, y: 0.04, z: 0.04 }
        : is2DMode
        ? { x: 0.05, y: 0.05, z: 1 }
        : { x: 1, y: 1, z: 1 };
    const defaultCo =
      tipo === 'Punto' ? '#38bdf8' : tipo === 'Segmento' ? '#f59e0b' : undefined;
    const o = this.mk(tipo, m, defaultBase, {
      ...(defaultCo ? { co: defaultCo } : {}),
      ...st,
    });
    if (o.pts && SHAPE_DEFS[tipo]?.is2D) {
      m.geometry.dispose();
      m.geometry = geomPoly(o.pts);
    }
    this.paint(o, true);
    this.elegir(o);
    return o;
  }

  // ==================== Puntos, Segmentos & Autocompletar ====================

  public addPunto(
    coords?: Vec3,
    opts: { select?: boolean; commit?: boolean } = { select: true, commit: true }
  ): SceneObject | null {
    const p = coords
      ? {
          x: Math.round(coords.x * 1e6) / 1e6,
          y: Math.round(coords.y * 1e6) / 1e6,
          z: this.workspaceMode === '2d' ? 0 : Math.round(coords.z * 1e6) / 1e6,
        }
      : {
          ...this.placementCursor3D,
          ...(this.workspaceMode === '2d' ? { z: 0 } : {}),
        };
    const obj = this.addPrim('Punto', { p });
    if (obj && opts.select === false) {
      this.elegir(null);
    }
    if (obj && opts.commit !== false) {
      this.scheduleCommit();
    }
    return obj;
  }

  public addSegmento(
    a: Vec3,
    b: Vec3,
    opts: { select?: boolean; commit?: boolean; co?: string } = {}
  ): SceneObject | null {
    const thickness = this.workspaceMode === '2d' ? 0.0014 : 0.04;
    const tf = segmentTransformFromEndpoints(a, b, thickness);
    if (tf.length < 1e-4) return null;
    const obj = this.addPrim('Segmento', {
      p: tf.p,
      d: tf.d,
      base: { ...tf.d },
      gi: tf.gi,
      inc: tf.inc,
      roll: tf.roll,
      ...(opts.co ? { co: opts.co } : {}),
    });
    if (obj && opts.select === false) {
      this.elegir(null);
    }
    if (obj && opts.commit !== false) {
      this.scheduleCommit();
    }
    return obj;
  }

  public getSegmentEndpoints(o: SceneObject): { a: Vec3; b: Vec3 } {
    o.h.updateMatrixWorld(true);
    const bw = new THREE.Vector3(1, 0, 0).applyMatrix4(o.h.matrixWorld);
    return {
      a: { ...o.p },
      b: worldToUser(bw),
    };
  }

  public updateSegmentEndpoints(uid: number, a: Vec3, b: Vec3): void {
    const o = this.getObjectByUid(uid);
    if (!o || o.tipo !== 'Segmento' || this.bl(o)) return;
    const thickness = this.workspaceMode === '2d' ? 0.0014 : 0.04;
    const tf = segmentTransformFromEndpoints(a, b, thickness);
    if (tf.length < 1e-4) return;
    o.p = tf.p;
    o.d = tf.d;
    o.base = { ...tf.d };
    o.gi = tf.gi;
    o.inc = tf.inc;
    o.roll = tf.roll;
    this.ap(o);
    this.scheduleCommit();
    this.emitState();
  }

  private clearSegmentPreview(): void {
    if (this.segmentPreviewLine) {
      this.scene.remove(this.segmentPreviewLine);
      this.segmentPreviewLine.geometry.dispose();
      (this.segmentPreviewLine.material as THREE.Material).dispose();
      this.segmentPreviewLine = null;
      this.needsRender = true;
    }
  }

  private updateSegmentPreview(a: Vec3, b: Vec3): void {
    const wa = userToWorld(a);
    const wb = userToWorld(b);
    if (!this.segmentPreviewLine) {
      const geo = new THREE.BufferGeometry().setFromPoints([wa, wb]);
      const mat = new THREE.LineBasicMaterial({
        color: 0xf59e0b,
        depthTest: false,
        transparent: true,
        opacity: 0.95,
      });
      this.segmentPreviewLine = new THREE.Line(geo, mat);
      this.segmentPreviewLine.renderOrder = 1004;
      this.segmentPreviewLine.frustumCulled = false;
      this.scene.add(this.segmentPreviewLine);
    } else {
      this.segmentPreviewLine.geometry.dispose();
      this.segmentPreviewLine.geometry = new THREE.BufferGeometry().setFromPoints([
        wa,
        wb,
      ]);
    }
    this.needsRender = true;
  }

  public startSegmentMode(): void {
    if (this.M !== 'o') this.setCameraMode('o');
    if (this.measureMode) this.terminarMedicion();
    if (this.pendingPlacement) this.pendingPlacement = null;
    if (this.noteMode) this.noteMode = false;
    if (this.marqueeMode) this.setMarqueeMode(false);
    if (this.relocatingMeasureVertex) this.relocatingMeasureVertex = null;
    this.segmentMode = true;
    this.segmentStart = null;
    this.clearSegmentPreview();
    this.emitState();
  }

  public cancelSegmentMode(): void {
    this.segmentMode = false;
    this.segmentStart = null;
    this.clearSegmentPreview();
    this.hideSnapMarker();
    this.emitState();
  }

  public setSegmentChain(chain: boolean): void {
    this.segmentChain = chain;
    this.emitState();
  }

  private registrarPuntoSegmento(e: PointerEvent): void {
    const picked = this.pickSnapOrFloor(e, true);
    if (!picked) return;
    if (!this.segmentStart) {
      this.segmentStart = { ...picked.user };
      this.updateSegmentPreview(this.segmentStart, picked.user);
      this.emitState();
      return;
    }
    const dist = Math.hypot(
      picked.user.x - this.segmentStart.x,
      picked.user.y - this.segmentStart.y,
      picked.user.z - this.segmentStart.z
    );
    if (dist < 0.002) {
      this.callbacks.onToast('info', 'Elegí un segundo punto separado del primero.');
      return;
    }
    this.addSegmento(this.segmentStart, picked.user, {
      select: true,
      commit: true,
    });
    if (this.segmentChain) {
      this.segmentStart = { ...picked.user };
      this.updateSegmentPreview(this.segmentStart, picked.user);
    } else {
      this.segmentMode = false;
      this.segmentStart = null;
      this.clearSegmentPreview();
      this.hideSnapMarker();
    }
    this.emitState();
  }

  public connectMarkedPuntos(): void {
    const markedPuntos = [...this.marc].filter(
      (o) => this.objs.includes(o) && o.tipo === 'Punto'
    );
    if (markedPuntos.length < 2) {
      this.callbacks.onToast(
        'warning',
        'Marcá al menos 2 puntos con ☑ (o Ctrl + clic) para unirlos con segmentos.'
      );
      return;
    }
    let created = 0;
    for (let i = 0; i < markedPuntos.length - 1; i++) {
      const a = markedPuntos[i].p;
      const b = markedPuntos[i + 1].p;
      const seg = this.addSegmento(a, b, { select: false, commit: false });
      if (seg) created++;
    }
    if (created > 0) {
      this.scheduleCommit();
      this.emitState();
      this.callbacks.onToast(
        'success',
        created === 1
          ? 'Segmento creado uniendo los puntos.'
          : `${created} segmentos creados entre los puntos marcados.`
      );
    }
  }

  public autocompleteFromPointsAndSegments(): void {
    const markedPS = [...this.marc].filter(
      (o) => this.objs.includes(o) && (o.tipo === 'Punto' || o.tipo === 'Segmento')
    );
    const groupPS =
      !markedPS.length && this.selG
        ? this.miembros(this.selG).filter(
            (o) => o.tipo === 'Punto' || o.tipo === 'Segmento'
          )
        : [];
    const source = markedPS.length
      ? markedPS
      : groupPS.length
      ? groupPS
      : this.objs.filter((o) => o.tipo === 'Punto' || o.tipo === 'Segmento');

    const rawPoints: Vec3[] = [];
    const rawSegPairs: [Vec3, Vec3][] = [];

    source.forEach((o) => {
      if (o.tipo === 'Punto') {
        rawPoints.push({ ...o.p });
      } else if (o.tipo === 'Segmento') {
        const ep = this.getSegmentEndpoints(o);
        rawPoints.push(ep.a, ep.b);
        rawSegPairs.push([ep.a, ep.b]);
      }
    });

    // Deduplicate points within tolerance
    const dedupTol = this.workspaceMode === '2d' ? 0.003 : 0.015;
    const uniquePoints: Vec3[] = [];
    const findPointIdx = (p: Vec3): number => {
      for (let i = 0; i < uniquePoints.length; i++) {
        const q = uniquePoints[i];
        if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) <= dedupTol) return i;
      }
      uniquePoints.push({ ...p });
      return uniquePoints.length - 1;
    };

    rawPoints.forEach((p) => {
      findPointIdx(p);
    });

    if (uniquePoints.length < 3) {
      this.callbacks.onToast(
        'warning',
        'Necesitás al menos 3 puntos (o segmentos) para autocompletar una figura.'
      );
      return;
    }

    const existingEdges: [number, number][] = [];
    rawSegPairs.forEach(([a, b]) => {
      const ia = findPointIdx(a);
      const ib = findPointIdx(b);
      if (ia !== ib) existingEdges.push([ia, ib]);
    });

    // 1. Try 2D coplanar polygon first
    const planar = buildPlanarFigureFromPoints(uniquePoints, existingEdges);
    if (planar) {
      planar.missingEdges.forEach(([a, b]) => {
        this.addSegmento(a, b, { select: false, commit: false });
      });

      const polyType: ShapeType =
        planar.pts.length === 3 ? 'Triángulo' : 'Rectángulo';
      const created = this.addPrim(polyType, {
        nombre: `Figura plana ${++this.cnt}`,
        p: planar.p,
        d: planar.d,
        base: { ...planar.d },
        gi: planar.gi,
        inc: planar.inc,
        roll: planar.roll,
        pts: planar.pts,
      });
      if (created) this.elegir(created);
      this.scheduleCommit();
      this.emitState();
      this.callbacks.onToast(
        'success',
        planar.missingEdges.length
          ? `Figura plana de ${planar.pts.length} vértices creada (se cerraron ${planar.missingEdges.length} segmentos).`
          : `Figura plana de ${planar.pts.length} vértices creada.`
      );
      return;
    }

    if (this.workspaceMode === '2d') {
      this.callbacks.onToast(
        'warning',
        'No se pudo formar una figura plana con esos puntos (revisá que no estén alineados).'
      );
      return;
    }

    // 2. Otherwise build 3D Convex Hull Polyhedron
    if (uniquePoints.length < 4) {
      this.callbacks.onToast(
        'warning',
        'Los puntos no son coplanares ni suficientes para un cuerpo 3D (mínimo 4 puntos).'
      );
      return;
    }

    const hull = buildConvexHullObj(uniquePoints, existingEdges);
    if (!hull) {
      this.callbacks.onToast(
        'warning',
        'No se pudo formar una figura 3D válida con esos puntos (revisá que no estén alineados).'
      );
      return;
    }

    if (uniquePoints.length <= 24) {
      hull.missingEdges.forEach(([a, b]) => {
        this.addSegmento(a, b, { select: false, commit: false });
      });
    }

    const id = `m${++this.meshc}`;
    this.meshLib[id] = {
      obj: hull.objText,
      mtl: null,
      texturas: {},
    };

    try {
      const worldPts = uniquePoints.map(userToWorld);
      const box = new THREE.Box3();
      worldPts.forEach((wp) => box.expandByPoint(wp));
      const s = box.getSize(new THREE.Vector3());
      const c = box.getCenter(new THREE.Vector3());
      (['x', 'y', 'z'] as const).forEach((k) => {
        s[k] = Math.max(s[k], 0.001);
      });
      const exactP: Vec3 = {
        x: Math.round(c.x * 1e6) / 1e6,
        y: Math.round(-c.z * 1e6) / 1e6,
        z: Math.round(box.min.y * 1e6) / 1e6,
      };
      const exactD: Vec3 = {
        x: Math.round(s.x * 1e6) / 1e6,
        y: Math.round(s.z * 1e6) / 1e6,
        z: Math.round(s.y * 1e6) / 1e6,
      };
      const obj = this.crearMalla(hull.objText, null, id, {
        nombre: `Cuerpo 3D ${++this.cnt}`,
        p: exactP,
        d: exactD,
        base: { ...exactD },
        co: '#38bdf8',
      });
      this.paint(obj, true);
      this.elegir(obj);
      this.scheduleCommit();
      this.emitState();
      this.callbacks.onToast(
        'success',
        `Figura 3D formada (${hull.faceCount} caras · Vol = ${fmt(hull.volume)} m³).`
      );
    } catch {
      delete this.meshLib[id];
      this.callbacks.onToast('error', 'No se pudo generar la figura 3D.');
    }
  }

  public ap(o: SceneObject): void {
    this.dirty = true;
    o.h.position.set(o.p.x, o.p.z, -o.p.y);
    const ptScale = this.workspaceMode === '2d' && o.tipo === 'Punto' ? this.markerScale2D : 1;
    o.h.scale.set(o.d.x * ptScale, o.d.z * ptScale, o.d.y * ptScale);
    o.h.rotation.set(
      (o.inc * Math.PI) / 180,
      (o.gi * Math.PI) / 180,
      ((o.roll || 0) * Math.PI) / 180,
      'YXZ'
    );
    if (o.txt) this.txtDib(o);
    this.texDib(o);
    if (this.workspaceMode === '3d' && (o.castShadow || o.showSunRay)) {
      this.refreshLightingAndSunRays();
      this.emitMeasureLabels();
    }
    if (this.stickyNotes.some((n) => n.targetObj === o)) {
      this.refreshStickyNotePositions();
      this.emitStickyNoteViews();
    }
    this.needsRender = true;
  }

  private clearSunRayGroup(): void {
    this.sunRayLabels = [];
    if (!this.sunRayGroup) return;
    while (this.sunRayGroup.children.length > 0) {
      const child = this.sunRayGroup.children.pop()!;
      child.traverse((c) => {
        const m = c as THREE.Mesh | THREE.Line;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) mat.dispose();
      });
      this.sunRayGroup.remove(child);
    }
  }

  private syncObjectShadowFlags(o: SceneObject): void {
    const is3D = this.workspaceMode === '3d';
    const cast = is3D && !!o.castShadow && o.tipo !== 'Punto';
    const recv = is3D && o.tipo !== 'Punto' && o.tipo !== 'Segmento';
    const isFlat2D = !!SHAPE_DEFS[o.tipo]?.is2D;
    o.inner.traverse((c) => {
      const me = c as THREE.Mesh;
      if (!me.isMesh) return;
      me.castShadow = cast;
      me.receiveShadow = recv;
      if (isFlat2D) {
        const mats = Array.isArray(me.material) ? me.material : [me.material];
        mats.forEach((m) => {
          if (m && m.shadowSide !== THREE.DoubleSide) {
            m.shadowSide = THREE.DoubleSide;
          }
        });
      }
    });
    if (o.tm) {
      o.tm.castShadow = false;
      o.tm.receiveShadow = false;
    }
  }

  private computeObjectSolarTriangle(o: SceneObject): SolarTriangleData | null {
    if (this.workspaceMode !== '3d' || o.tipo === 'Punto') return null;
    o.h.updateMatrixWorld(true);
    const meshes = this.getInnerMeshes(o);
    if (!meshes.length) return null;

    const tmp = new THREE.Vector3();
    function* worldVertexIter() {
      for (const me of meshes) {
        const pos = me.geometry?.getAttribute('position');
        if (!pos) continue;
        const mw = me.matrixWorld;
        for (let i = 0; i < pos.count; i++) {
          tmp.fromBufferAttribute(pos, i).applyMatrix4(mw);
          yield tmp;
        }
      }
    }

    return computeSolarTriangleFromWorldPoints(
      worldVertexIter(),
      this.sunElevationDeg,
      this.sunAzimuthDeg
    );
  }

  private refreshLightingAndSunRays(): void {
    const is3D = this.workspaceMode === '3d';
    this.objs.forEach((o) => this.syncObjectShadowFlags(o));

    const casters = is3D
      ? this.objs.filter((o) => !!o.castShadow && o.tipo !== 'Punto')
      : [];
    const hasShadows = casters.length > 0;

    if (this.renderer) {
      const prev = this.renderer.shadowMap.enabled;
      this.renderer.shadowMap.enabled = hasShadows;
      this.renderer.shadowMap.type = this.isSwGl
        ? THREE.BasicShadowMap
        : THREE.PCFSoftShadowMap;
      if (hasShadows && !prev) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }

    if (this.sunLight && this.d1Light) {
      if (hasShadows) {
        const boxes = casters.map((o) => new THREE.Box3().setFromObject(o.h));
        const params = computeSunLightCameraParams(
          this.sunElevationDeg,
          this.sunAzimuthDeg,
          boxes,
          this.dim
        );
        this.sunLight.visible = true;
        this.sunLight.castShadow = true;
        this.sunLight.target.position.copy(params.target);
        this.sunLight.target.updateMatrixWorld();
        this.sunLight.position.copy(params.position);
        const cam = this.sunLight.shadow.camera;
        cam.left = params.left;
        cam.right = params.right;
        cam.top = params.top;
        cam.bottom = params.bottom;
        cam.near = params.near;
        cam.far = params.far;
        cam.updateProjectionMatrix();
        this.d1Light.intensity = 0.55;
      } else {
        this.sunLight.visible = false;
        this.sunLight.castShadow = false;
        this.d1Light.intensity = 1.1;
      }
    }

    if (this.shadowFloorMesh) {
      this.shadowFloorMesh.visible = hasShadows;
    }

    this.clearSunRayGroup();
    if (is3D && this.sunRayGroup) {
      const elevRad = THREE.MathUtils.degToRad(this.sunElevationDeg);
      const hDirWorld = computeShadowHorizontalDirWorld(this.sunAzimuthDeg);
      const sunDirWorld = computeSunDirectionWorld(
        this.sunElevationDeg,
        this.sunAzimuthDeg
      );
      const toSunDirWorld = sunDirWorld.clone().negate();
      const backToBaseDirWorld = hDirWorld.clone().negate();
      const upWorld = new THREE.Vector3(0, 1, 0);
      const floorY = 0.008;

      if (this.showSunGuide) {
        const guideGroup = new THREE.Group();
        const guideLen = clamp(Math.min(this.dim.x, this.dim.y) * 0.42, 0.85, 2.2);
        const guideY = 0.014;
        const guideStart = new THREE.Vector3(
          this.dim.x * 0.5,
          guideY,
          -this.dim.y * 0.5
        );
        const guideTip = guideStart.clone().addScaledVector(hDirWorld, guideLen);

        // Origin compass ring & tick on floor
        const ringPts: THREE.Vector3[] = [];
        const ringR = 0.14;
        for (let i = 0; i <= 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          ringPts.push(
            new THREE.Vector3(
              guideStart.x + Math.cos(a) * ringR,
              guideY,
              guideStart.z + Math.sin(a) * ringR
            )
          );
        }
        guideGroup.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(ringPts),
            new THREE.LineBasicMaterial({ color: 0xf59e0b })
          )
        );

        // Horizontal shadow-projection vector shaft + arrowhead
        const headLen = Math.min(0.24, guideLen * 0.22);
        const shaftEnd = guideTip.clone().addScaledVector(hDirWorld, -headLen * 0.85);
        guideGroup.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([guideStart, shaftEnd]),
            new THREE.LineBasicMaterial({ color: 0xf59e0b })
          )
        );
        const arrowHead = new THREE.Mesh(
          new THREE.ConeGeometry(0.065, headLen, 12),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b })
        );
        arrowHead.quaternion.setFromUnitVectors(upWorld, hDirWorld);
        arrowHead.position
          .copy(guideTip)
          .addScaledVector(hDirWorld, -headLen * 0.5);
        guideGroup.add(arrowHead);

        // Dashed incoming sun-ray line showing elevation descending onto arrow tip
        const sunSource = guideTip
          .clone()
          .addScaledVector(toSunDirWorld, guideLen * 0.85);
        const guideBeam = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([sunSource, guideTip]),
          new THREE.LineDashedMaterial({
            color: 0xfbbf24,
            dashSize: 0.08,
            gapSize: 0.05,
          })
        );
        guideBeam.computeLineDistances();
        guideGroup.add(guideBeam);

        const sunDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.045, 12, 10),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
        );
        sunDot.position.copy(sunSource);
        guideGroup.add(sunDot);

        this.sunRayGroup.add(guideGroup);
        this.sunRayLabels.push({
          id: 'sun_guide_dir',
          world: guideTip
            .clone()
            .addScaledVector(hDirWorld, 0.16)
            .add(new THREE.Vector3(0, 0.08, 0)),
          text: `Sombra → Az ${formatoAngulo(
            THREE.MathUtils.degToRad(this.sunAzimuthDeg)
          )} · Elev ${formatoAngulo(
            THREE.MathUtils.degToRad(this.sunElevationDeg)
          )}`,
          fontSizePx: 11,
        });
      }

      this.objs.forEach((o) => {
        if (!o.showSunRay || o.tipo === 'Punto') return;
        const tri = this.computeObjectSolarTriangle(o);
        if (!tri) return;

        const uid = this.uidOf(o);
        const aw = tri.apexWorld.clone();
        const bw = new THREE.Vector3(tri.baseWorld.x, floorY, tri.baseWorld.z);
        const cw = new THREE.Vector3(
          tri.shadowTipWorld.x,
          floorY,
          tri.shadowTipWorld.z
        );

        const grp = new THREE.Group();

        // 1. Main sun ray hypotenuse (A -> C)
        grp.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([aw, cw]),
            new THREE.LineBasicMaterial({ color: 0xf59e0b })
          )
        );

        // 2. Incoming sun beam extension above A
        const beamStart = aw.clone().addScaledVector(toSunDirWorld, 0.65);
        const beamLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([beamStart, aw]),
          new THREE.LineDashedMaterial({
            color: 0xfbbf24,
            dashSize: 0.07,
            gapSize: 0.05,
          })
        );
        beamLine.computeLineDistances();
        grp.add(beamLine);

        // 3. Vertical height drop (A -> B)
        const dropLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([aw, bw]),
          new THREE.LineDashedMaterial({
            color: 0x38bdf8,
            dashSize: 0.07,
            gapSize: 0.05,
          })
        );
        dropLine.computeLineDistances();
        grp.add(dropLine);

        // 4. Floor shadow leg (B -> C)
        grp.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([bw, cw]),
            new THREE.LineBasicMaterial({ color: 0x10b981 })
          )
        );

        // 5. Right-angle marker at B along hDirWorld & upWorld
        const sq = Math.min(
          0.16,
          tri.metrics.height * 0.25,
          tri.metrics.shadowLength * 0.25
        );
        if (sq > 0.03) {
          grp.add(
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([
                bw.clone().addScaledVector(upWorld, sq),
                bw
                  .clone()
                  .addScaledVector(upWorld, sq)
                  .addScaledVector(hDirWorld, sq),
                bw.clone().addScaledVector(hDirWorld, sq),
              ]),
              new THREE.LineBasicMaterial({ color: 0x38bdf8 })
            )
          );
        }

        // 6. Elevation angle arc at shadow tip C (from C->B to C->A)
        const arcR = clamp(
          Math.min(tri.metrics.height, tri.metrics.shadowLength) * 0.35,
          0.14,
          0.55
        );
        const arcPts: THREE.Vector3[] = [];
        const segs = 20;
        for (let i = 0; i <= segs; i++) {
          const t = (i / segs) * elevRad;
          arcPts.push(
            cw
              .clone()
              .addScaledVector(backToBaseDirWorld, Math.cos(t) * arcR)
              .addScaledVector(upWorld, Math.sin(t) * arcR)
          );
        }
        grp.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(arcPts),
            new THREE.LineBasicMaterial({ color: 0x10b981 })
          )
        );

        // 7. Endpoint markers (A, B, C)
        const dotSpecs: [THREE.Vector3, number][] = [
          [aw, 0xf59e0b],
          [bw, 0x38bdf8],
          [cw, 0x10b981],
        ];
        dotSpecs.forEach(([ptPos, hex]) => {
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.024, 10, 8),
            new THREE.MeshBasicMaterial({ color: hex })
          );
          dot.position.copy(ptPos);
          grp.add(dot);
        });

        this.sunRayGroup!.add(grp);

        const midAngle = elevRad * 0.5;
        const labelR = arcR * 0.65;
        this.sunRayLabels.push({
          id: `sun_ang_${uid}`,
          world: cw
            .clone()
            .addScaledVector(backToBaseDirWorld, Math.cos(midAngle) * labelR)
            .addScaledVector(upWorld, Math.sin(midAngle) * labelR),
          text: `☀ ${formatoAngulo(
            THREE.MathUtils.degToRad(tri.metrics.elevationDeg)
          )}`,
          fontSizePx: 11,
        });

        if (o.showDims) {
          this.sunRayLabels.push(
            {
              id: `sun_h_${uid}`,
              world: aw.clone().lerp(bw, 0.5),
              text: `h: ${formatoDistancia(tri.metrics.height, this.measureUnit)}`,
            },
            {
              id: `sun_l_${uid}`,
              world: bw.clone().lerp(cw, 0.5),
              text: `Sombra: ${formatoDistancia(tri.metrics.shadowLength, this.measureUnit)}`,
            },
            {
              id: `sun_r_${uid}`,
              world: aw.clone().lerp(cw, 0.5),
              text: `Rayo: ${formatoDistancia(tri.metrics.rayLength, this.measureUnit)}`,
            }
          );
        }
      });
    }

    this.needsRender = true;
  }

  public paint(o: SceneObject, col = false): void {
    const opacity = clamp(o.opacity ?? 1, 0.05, 1);
    const shininess = clamp(o.shininess ?? 40, 0, 100);
    const gloss = shininess / 100;
    const specHex = o.specularColor || '#ffffff';
    const isTransparent = opacity < 0.999;

    o.inner.traverse((c) => {
      const me = c as THREE.Mesh;
      if (me.isMesh) {
        const mats = Array.isArray(me.material) ? me.material : [me.material];
        mats.forEach((m) => {
          if (!m) return;
          if (m.userData.baseTransparent === undefined) {
            m.userData.baseTransparent = !!m.transparent;
          }
          const std = m as THREE.MeshStandardMaterial;
          if (col && std.color) std.color.set(o.tx ? '#ffffff' : o.co);
          if ('wireframe' in std) std.wireframe = o.wf;

          const nextTransparent = isTransparent || !!m.userData.baseTransparent;
          if (m.transparent !== nextTransparent) {
            m.transparent = nextTransparent;
            m.needsUpdate = true;
          }
          m.opacity = opacity;
          m.depthWrite = !isTransparent;

          if ('roughness' in std) {
            std.roughness = clamp(1 - gloss * 0.94, 0.05, 1);
            std.envMapIntensity = 0.2 + gloss * 1.45;
            if ('specularColor' in std) {
              const phys = std as THREE.MeshPhysicalMaterial;
              phys.specularColor.set(specHex);
              phys.specularIntensity = 0.15 + gloss * 0.85;
              phys.ior = 1.35 + gloss * 0.95;
            }
          } else if ('shininess' in (m as THREE.MeshPhongMaterial)) {
            const phong = m as THREE.MeshPhongMaterial;
            phong.shininess = Math.max(2, gloss * 120);
            phong.specular?.set(specHex);
          }
        });
      }
    });
    this.needsRender = true;
  }

  public invalidateBoxGeomCache(
    o: SceneObject,
    preserveGeom?: THREE.BufferGeometry
  ): void {
    o.inner.traverse((c) => {
      const me = c as THREE.Mesh;
      if (!me.isMesh) return;
      const cache = this.meshTexCache.get(me);
      if (cache) {
        if (
          cache.boxGeom &&
          cache.boxGeom !== me.geometry &&
          cache.boxGeom !== preserveGeom
        ) {
          cache.boxGeom.dispose();
        }
        if (
          cache.origGeom &&
          cache.origGeom !== me.geometry &&
          cache.origGeom !== preserveGeom
        ) {
          cache.origGeom.dispose();
        }
        this.meshTexCache.delete(me);
      }
    });
    o.tx = '';
  }

  private swapMat(o: SceneObject, t: ShapeType): void {
    this.invalidateBoxGeomCache(o);
    const meshes = this.getInnerMeshes(o);
    meshes.forEach((mesh) => {
      const old = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      old.forEach((x) => {
        if (!x) return;
        const std = x as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        x.dispose();
      });
      mesh.material = matForShape(t);
    });
    o.tx = '';
  }

  private clearPolyEdgeOverlay(root: THREE.Object3D): void {
    const toRemove: THREE.LineSegments[] = [];
    root.traverse((c) => {
      const l = c as THREE.LineSegments;
      if (l.isLineSegments && l.userData?.polyEdges) {
        toRemove.push(l);
      }
    });
    toRemove.forEach((l) => {
      l.parent?.remove(l);
      if (l.geometry) l.geometry.dispose();
      const mats = Array.isArray(l.material) ? l.material : [l.material];
      mats.forEach((m) => m?.dispose());
    });
  }

  private attachPolyEdgeOverlay(
    container: THREE.Object3D,
    edgeGeo: THREE.BufferGeometry | null
  ): void {
    this.clearPolyEdgeOverlay(container);
    if (!edgeGeo) return;
    const pos = edgeGeo.attributes.position;
    if (!pos || pos.count < 2) {
      edgeGeo.dispose();
      return;
    }
    const line = new THREE.LineSegments(
      edgeGeo,
      new THREE.LineBasicMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    line.userData.polyEdges = true;
    line.renderOrder = 2;
    line.raycast = () => {};
    container.add(line);
  }

  private replaceObjectInnerMesh(
    o: SceneObject,
    newGeo: THREE.BufferGeometry,
    targetTipo: ShapeType,
    preserveGeo?: THREE.BufferGeometry,
    edgeGeo?: THREE.BufferGeometry | null
  ): void {
    this.invalidateBoxGeomCache(o, preserveGeo);
    const asMesh = o.inner as THREE.Mesh;
    if (asMesh.isMesh) {
      this.clearPolyEdgeOverlay(asMesh);
      if (asMesh.geometry && asMesh.geometry !== preserveGeo) {
        asMesh.geometry.dispose();
      }
      asMesh.geometry = newGeo;
      this.swapMat(o, targetTipo);
      if (edgeGeo) this.attachPolyEdgeOverlay(asMesh, edgeGeo);
      return;
    }

    const oldGroup = o.inner;
    this.clearPolyEdgeOverlay(oldGroup);
    oldGroup.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh) return;
      if (m.geometry && m.geometry !== preserveGeo) m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mt) => {
        if (!mt) return;
        const std = mt as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        mt.dispose();
      });
    });
    o.h.remove(oldGroup);
    const nextMesh = new THREE.Mesh(newGeo, matForShape(targetTipo));
    o.inner = nextMesh;
    o.h.add(nextMesh);
    if (edgeGeo) this.attachPolyEdgeOverlay(nextMesh, edgeGeo);
    o.tx = '';
  }

  private getInnerMeshes(o: SceneObject): THREE.Mesh[] {
    const list: THREE.Mesh[] = [];
    o.inner.traverse((c) => {
      const me = c as THREE.Mesh;
      if (me.isMesh) list.push(me);
    });
    return list;
  }

  private quitarTex(o: SceneObject): void {
    const meshes = this.getInnerMeshes(o);
    const disposedTex = new Set<THREE.Texture>();
    const disposedMat = new Set<THREE.Material>();

    meshes.forEach((m) => {
      const cache = this.meshTexCache.get(m);
      const curMats = Array.isArray(m.material) ? m.material : [m.material];

      if (cache) {
        const keepMats = new Set(
          Array.isArray(cache.origMat) ? cache.origMat : [cache.origMat]
        );
        curMats.forEach((x) => {
          if (!keepMats.has(x)) {
            const std = x as THREE.MeshStandardMaterial;
            if (std.map) disposedTex.add(std.map);
            disposedMat.add(x);
          }
        });
        if (cache.origGeom && m.geometry !== cache.origGeom) {
          m.geometry = cache.origGeom;
        }
        if (cache.boxGeom && cache.boxGeom !== cache.origGeom) {
          cache.boxGeom.dispose();
        }
        m.material = cache.origMat;
        this.meshTexCache.delete(m);
      } else if (Array.isArray(m.material)) {
        curMats.forEach((x) => {
          const std = x as THREE.MeshStandardMaterial;
          if (std.map) disposedTex.add(std.map);
          disposedMat.add(x);
        });
        m.material =
          o.tipo === 'Malla'
            ? new THREE.MeshPhysicalMaterial({
                color: o.co,
                roughness: 0.6,
                side: THREE.DoubleSide,
              })
            : matForShape(o.tipo);
      } else {
        const std = m.material as THREE.MeshStandardMaterial;
        if (std.map) {
          disposedTex.add(std.map);
          std.map = null;
          std.needsUpdate = true;
        }
      }
    });

    disposedTex.forEach((tx) => tx.dispose());
    disposedMat.forEach((mt) => mt.dispose());
    o.tx = '';
    this.paint(o, true);
  }

  private texDib(o: SceneObject): void {
    if (!o.tex && !o.tx) return;
    const t = o.tex;
    const cr = t ? caras(o) : null;
    const meshes = this.getInnerMeshes(o);
    if (!meshes.length || !t || !(cr || SHAPE_DEFS[o.tipo]?.is2D)) {
      if (o.tx) this.quitarTex(o);
      return;
    }
    const key = JSON.stringify([
      o.tipo,
      o.d.x,
      o.d.y,
      cr ? o.d.z : 0,
      o.co,
      t,
    ]);
    if (o.tx === key) return;

    const bake = (w: number, h: number) => {
      const x = new THREE.CanvasTexture(
        texCanvas(o, w, h, !!cr, this.imgLib)
      );
      x.colorSpace = THREE.SRGBColorSpace;
      x.anisotropy = 4;
      return x;
    };

    const isBoxProjected = o.tipo === 'Malla' || o.tipo === 'Extruido';
    const disposedTex = new Set<THREE.Texture>();
    const ch: Record<string, THREE.CanvasTexture> = {};

    meshes.forEach((m) => {
      if (isBoxProjected) {
        let cache = this.meshTexCache.get(m);
        if (!cache) {
          cache = {
            origGeom: m.geometry,
            origMat: m.material,
          };
          this.meshTexCache.set(m, cache);
        }
        if (!cache.boxGeom) {
          cache.boxGeom = ensureBoxUVAndGroups(cache.origGeom);
        }
        if (m.geometry !== cache.boxGeom) {
          m.geometry = cache.boxGeom;
        }
      }

      const cache = this.meshTexCache.get(m);
      const keepMats = cache
        ? new Set(Array.isArray(cache.origMat) ? cache.origMat : [cache.origMat])
        : null;
      const old = Array.isArray(m.material) ? m.material : [m.material];
      old.forEach((x) => {
        const std = x as THREE.MeshStandardMaterial;
        if (std.map && (!keepMats || !keepMats.has(x))) {
          disposedTex.add(std.map);
        }
      });

      if (!cr) {
        const mt = m.material as THREE.MeshStandardMaterial;
        if (!ch['2d']) ch['2d'] = bake(o.d.x, o.d.y);
        mt.map = ch['2d'];
        mt.needsUpdate = true;
      } else if (cr.n === 1) {
        const mt = old[0] as THREE.MeshStandardMaterial;
        const k = `${cr.g[0][1]},${cr.g[0][2]}`;
        if (!ch[k]) ch[k] = bake(cr.g[0][1], cr.g[0][2]);
        mt.map = ch[k];
        mt.needsUpdate = true;
      } else {
        if (old.length !== cr.n || !Array.isArray(m.material) || (keepMats && old.some((x) => keepMats.has(x)))) {
          old.forEach((x) => {
            if (!keepMats || !keepMats.has(x)) x.dispose();
          });
          m.material = Array.from(
            { length: cr.n },
            () =>
              new THREE.MeshPhysicalMaterial({
                roughness: 0.6,
                side: THREE.DoubleSide,
              })
          );
        }
        const mats = m.material as THREE.MeshStandardMaterial[];
        mats.forEach((x) => {
          x.map = null;
          x.needsUpdate = true;
        });
        cr.g.forEach(([i, w, h]) => {
          const k = `${w},${h}`;
          if (!ch[k]) ch[k] = bake(w, h);
          mats[i].map = ch[k];
        });
      }
    });

    disposedTex.forEach((x) => x.dispose());
    o.tx = key;
    this.paint(o, true);
  }

  public txtDib(o: SceneObject): void {
    const t = o.txt;
    if (!t || !String(t.s).trim() || !SHAPE_DEFS[o.tipo]?.is2D) {
      if (o.tm) o.tm.visible = false;
      this.needsRender = true;
      return;
    }
    if (!o.tm) {
      o.tm = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -8,
          polygonOffsetUnits: -8,
        })
      );
      o.tm.position.y = 0.003;
      o.h.add(o.tm);
    }
    o.tm.visible = true;
    const dx = o.d.x;
    const dy = o.d.y;
    const key = JSON.stringify([dx, dy, t.s, t.x, t.y, t.h, t.r, t.c, t.b]);
    if (o.tk === key) return;
    o.tk = key;

    const k = 1024 / Math.max(dx, dy);
    const cw = Math.max(8, Math.round(dx * k));
    const ch = Math.max(8, Math.round(dy * k));
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d')!;
    g.translate(cw / 2 + t.x * k, ch / 2 - t.y * k);
    drawTextOnContext(g, t, k);

    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    const mat = o.tm.material as THREE.MeshBasicMaterial;
    if (mat.map) mat.map.dispose();
    mat.map = tx;
    mat.needsUpdate = true;
    this.needsRender = true;
  }

  // ==================== Selection & Grouping ====================

  public elegir(
    o: SceneObject | null,
    g?: SceneGroup | null,
    opts?: { expandNotes?: boolean }
  ): void {
    if (this.meshEdit && o !== this.meshEdit.o) {
      this.exitMeshEditMode(true);
    }
    if (o || g) {
      this.selectedMeasureId = null;
      this.selectedMeasureVertexIdx = null;
      this.relocatingMeasureVertex = null;
      this.selectedNoteId = null;
      this.refreshMeasureSelectionVisuals();
      this.refreshStickyNotePositions();
    }
    this.activeScaleSession = null;
    this.sel = o;
    this.selG = o ? o.g || null : g || null;
    if (this.hl) {
      this.scene.remove(this.hl);
      this.hl.dispose();
      this.hl = null;
    }
    if (this.hg) {
      this.scene.remove(this.hg);
      this.hg.dispose();
      this.hg = null;
    }
    if (o && (!this.meshEdit || this.meshEdit.o !== o)) {
      this.hl = new THREE.BoxHelper(o.h, 0xfacc15);
      this.scene.add(this.hl);
    }
    if (this.selG) {
      this.hg = new THREE.Box3Helper(
        this.gbox(this.selG, new THREE.Box3()),
        0x22d3ee
      );
      this.scene.add(this.hg);
    }
    if (opts?.expandNotes && o) {
      let expandedAny = false;
      this.stickyNotes.forEach((n) => {
        if (n.targetObj === o && n.minimized) {
          n.minimized = false;
          expandedAny = true;
        }
      });
      if (expandedAny) {
        this.notesVisible = true;
        this.refreshStickyNotePositions();
        this.emitStickyNoteViews();
        this.dirty = true;
        this.scheduleCommit();
      }
    }
    if (opts?.expandNotes && (o || g)) {
      this.callbacks.onUserSelection?.();
    }
    this.needsRender = true;
    this.emitMeasureLabels();
    this.emitState();
  }

  private getMarkedObjects(): SceneObject[] {
    return [...this.marc].filter((o) => this.objs.includes(o));
  }

  private resetMarcTransient(): void {
    this.marcGi = 0;
    this.marcInc = 0;
    this.activeScaleSession = null;
  }

  private getObjectsBox(objs: SceneObject[], out = new THREE.Box3()): THREE.Box3 {
    out.makeEmpty();
    objs.forEach((o) => {
      o.h.updateMatrixWorld(true);
      out.expandByObject(o.h);
    });
    return out;
  }

  private findObjectsInScreenRect(
    minX: number,
    minY: number,
    maxX: number,
    maxY: number
  ): SceneObject[] {
    if (!this.renderer || !this.camera) return [];
    const rect = this.renderer.domElement.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (w <= 0 || h <= 0) return [];

    this.camera.updateMatrixWorld(true);
    const proj = new THREE.Vector3();
    const toScreen = (worldPt: THREE.Vector3): { x: number; y: number } | null => {
      proj.copy(worldPt).project(this.camera);
      if (
        proj.z < -1 ||
        proj.z > 1 ||
        !Number.isFinite(proj.x) ||
        !Number.isFinite(proj.y)
      ) {
        return null;
      }
      return {
        x: (proj.x * 0.5 + 0.5) * w,
        y: (-proj.y * 0.5 + 0.5) * h,
      };
    };
    const inRect = (pt: { x: number; y: number } | null) =>
      !!pt && pt.x >= minX && pt.x <= maxX && pt.y >= minY && pt.y <= maxY;

    const matched: SceneObject[] = [];
    const v = new THREE.Vector3();

    for (const o of this.objs) {
      o.h.updateMatrixWorld(true);

      if (o.tipo === 'Segmento') {
        const ep = this.getSegmentEndpoints(o);
        const sa = toScreen(userToWorld(ep.a));
        const sb = toScreen(userToWorld(ep.b));
        if (
          inRect(sa) ||
          inRect(sb) ||
          (sa &&
            sb &&
            segmentIntersectsRect2D(sa.x, sa.y, sb.x, sb.y, minX, minY, maxX, maxY))
        ) {
          matched.push(o);
        }
        continue;
      }

      if (o.tipo === 'Punto') {
        if (inRect(toScreen(userToWorld(o.p)))) matched.push(o);
        continue;
      }

      const snapFeats = getLocalSnapFeatures(o);
      let hit = false;
      const featScreenPts: ({ x: number; y: number } | null)[] = [];
      for (let i = 0; i < snapFeats.vertices.length; i++) {
        v.copy(snapFeats.vertices[i]).applyMatrix4(o.h.matrixWorld);
        const sp = toScreen(v);
        featScreenPts.push(sp);
        if (inRect(sp)) {
          hit = true;
          break;
        }
      }
      if (!hit) {
        for (const [ia, ib] of snapFeats.edges) {
          const sa = featScreenPts[ia];
          const sb = featScreenPts[ib];
          if (
            sa &&
            sb &&
            segmentIntersectsRect2D(sa.x, sa.y, sb.x, sb.y, minX, minY, maxX, maxY)
          ) {
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        matched.push(o);
        continue;
      }

      const meshCorners: THREE.Vector3[] = [];
      o.inner.traverse((c) => {
        if (hit) return;
        const me = c as THREE.Mesh;
        if (!me.isMesh || !me.geometry) return;
        const posAttr = me.geometry.getAttribute('position');
        if (!posAttr || posAttr.count === 0) return;
        const step = Math.max(1, Math.floor(posAttr.count / 48));
        for (let i = 0; i < posAttr.count; i += step) {
          v.fromBufferAttribute(posAttr, i).applyMatrix4(me.matrixWorld);
          if (inRect(toScreen(v))) {
            hit = true;
            return;
          }
        }
        me.geometry.computeBoundingBox();
        const lbb = me.geometry.boundingBox;
        if (lbb) {
          for (let ix = 0; ix < 2; ix++) {
            for (let iy = 0; iy < 2; iy++) {
              for (let iz = 0; iz < 2; iz++) {
                meshCorners.push(
                  new THREE.Vector3(
                    ix ? lbb.max.x : lbb.min.x,
                    iy ? lbb.max.y : lbb.min.y,
                    iz ? lbb.max.z : lbb.min.z
                  ).applyMatrix4(me.matrixWorld)
                );
              }
            }
          }
        }
      });
      if (hit) {
        matched.push(o);
        continue;
      }

      if (meshCorners.length >= 8) {
        const boxEdgePairs = [
          [0, 1],
          [2, 3],
          [4, 5],
          [6, 7],
          [0, 2],
          [1, 3],
          [4, 6],
          [5, 7],
          [0, 4],
          [1, 5],
          [2, 6],
          [3, 7],
        ];
        const screenPts: ({ x: number; y: number } | null)[] = [];
        for (let base = 0; base + 7 < meshCorners.length && !hit; base += 8) {
          for (let k = 0; k < 8; k++) screenPts[k] = toScreen(meshCorners[base + k]);
          for (const [a, b] of boxEdgePairs) {
            const sa = screenPts[a];
            const sb = screenPts[b];
            if (
              sa &&
              sb &&
              segmentIntersectsRect2D(sa.x, sa.y, sb.x, sb.y, minX, minY, maxX, maxY)
            ) {
              hit = true;
              break;
            }
          }
          if (!hit) {
            let oMinX = Infinity;
            let oMinY = Infinity;
            let oMaxX = -Infinity;
            let oMaxY = -Infinity;
            let validCount = 0;
            for (let k = 0; k < 8; k++) {
              const sp = screenPts[k];
              if (sp) {
                validCount++;
                if (sp.x < oMinX) oMinX = sp.x;
                if (sp.y < oMinY) oMinY = sp.y;
                if (sp.x > oMaxX) oMaxX = sp.x;
                if (sp.y > oMaxY) oMaxY = sp.y;
              }
            }
            if (
              validCount >= 4 &&
              minX >= oMinX &&
              maxX <= oMaxX &&
              minY >= oMinY &&
              maxY <= oMaxY
            ) {
              const cx = ((minX + maxX) / 2 / w) * 2 - 1;
              const cy = -((minY + maxY) / 2 / h) * 2 + 1;
              this.ray.setFromCamera(new THREE.Vector2(cx, cy), this.camera);
              if (this.ray.intersectObject(o.h, true).length > 0) {
                hit = true;
              }
            }
          }
        }
      }
      if (hit) matched.push(o);
    }
    return matched;
  }

  public selectByUid(uid: number): void {
    const o = this.objs.find((x) => this.uidOf(x) === uid) || null;
    this.marc.clear();
    this.resetMarcTransient();
    this.marcVis();
    this.elegir(o, null, { expandNotes: true });
  }

  public selectGroupById(gid: number): void {
    const g = this.grupos.find((x) => x.id === gid) || null;
    if (g) {
      this.marc.clear();
      this.resetMarcTransient();
      this.marcVis();
      this.elegir(null, g, { expandNotes: true });
    }
  }

  public toggleMarked(uid: number, checked: boolean): void {
    const o = this.objs.find((x) => this.uidOf(x) === uid);
    if (!o) return;
    if (checked) this.marc.add(o);
    else this.marc.delete(o);
    this.resetMarcTransient();
    this.marcVis();
    if (this.marc.size >= 2 && (this.sel || this.selG)) {
      this.elegir(null);
    } else {
      this.emitState();
    }
  }

  public clearMarked(): void {
    if (!this.marc.size) return;
    this.marc.clear();
    this.resetMarcTransient();
    this.marcVis();
    this.emitState();
  }

  private marcVis(): void {
    this.hm.forEach((h) => {
      this.scene.remove(h);
      h.dispose();
    });
    this.hm = [];
    if (this.hmBox) {
      this.scene.remove(this.hmBox);
      this.hmBox.dispose();
      this.hmBox = null;
    }
    const valid = this.getMarkedObjects();
    valid.forEach((o) => {
      const h = new THREE.BoxHelper(o.h, 0xfb923c);
      this.scene.add(h);
      this.hm.push(h);
    });
    if (valid.length >= 2) {
      this.hmBox = new THREE.Box3Helper(
        this.getObjectsBox(valid, new THREE.Box3()),
        0xf97316
      );
      this.scene.add(this.hmBox);
    }
    this.needsRender = true;
  }

  private limpiarGrupos(): void {
    this.grupos = this.grupos.filter((g) => {
      const m = this.miembros(g);
      if (m.length >= 2) return true;
      m.forEach((o) => (o.g = null));
      return false;
    });
    if (this.selG && !this.grupos.includes(this.selG)) this.selG = null;
  }

  public agrupar(nombreInput: string): boolean {
    const ms = [...this.marc].filter((o) => this.objs.includes(o));
    if (ms.length < 2) return false;
    if (ms.some((o) => o.g && o.g.lk)) {
      this.callbacks.onToast(
        'warning',
        'Hay objetos de un grupo con candado: quitale el candado al grupo primero.'
      );
      return false;
    }
    const g: SceneGroup = {
      id: ++this.gcnt,
      nombre: nombreInput.trim() || `Grupo ${this.gcnt}`,
      lk: false,
      gi: 0,
      inc: 0,
    };
    this.grupos.push(g);
    ms.forEach((o) => (o.g = g));
    this.limpiarGrupos();
    this.marc.clear();
    this.marcVis();
    this.dirty = true;
    this.elegir(null, g);
    this.scheduleCommit();
    return true;
  }

  public desagrupar(g?: SceneGroup | null): void {
    const target = g ?? this.selG;
    if (!target || target.lk) return;
    this.objs.forEach((o) => {
      if (o.g === target) o.g = null;
    });
    this.grupos = this.grupos.filter((x) => x !== target);
    this.dirty = true;
    this.elegir(this.sel && this.sel.g ? this.sel : null);
    this.scheduleCommit();
  }

  public dupObj(o: SceneObject, dx: number): SceneObject {
    const i = o.inner.clone(true);
    i.traverse((c) => {
      const me = c as THREE.Mesh;
      if (me.isMesh) {
        if (o.tipo === 'Malla' || o.tipo === 'Extruido') {
          me.geometry = me.geometry.clone();
        }
        me.material = Array.isArray(me.material)
          ? me.material.map((x) => x.clone())
          : me.material.clone();
      }
    });
    return this.mk(o.tipo, i, { ...o.base }, {
      nombre: `${o.nombre} (copia)`,
      p: { ...o.p, x: o.p.x + dx },
      d: { ...o.d },
      gi: o.gi,
      inc: o.inc,
      roll: o.roll || 0,
      co: o.co,
      wf: o.wf,
      opacity: o.opacity ?? 1,
      shininess: o.shininess ?? 40,
      specularColor: o.specularColor || '#ffffff',
      showDims: !!o.showDims,
      castShadow: !!o.castShadow,
      showSunRay: !!o.showSunRay,
      col: o.col,
      pts: o.pts ? o.pts.map((a) => [...a] as [number, number]) : null,
      f0: o.f0,
      sg: o.sg,
      exacto: o.exacto,
      txt: o.txt ? { ...o.txt } : null,
      tex: o.tex ? { ...o.tex } : null,
      mesh: o.mesh,
    });
  }

  public duplicateSelectedObject(): void {
    if (!this.sel) return;
    const dx = this.workspaceMode === '2d' ? 0.02 : 0.5;
    this.marc.clear();
    this.resetMarcTransient();
    this.marcVis();
    if (this.marqueeMode) this.marqueeMode = false;
    this.elegir(this.dupObj(this.sel, dx));
    this.refreshLightingAndSunRays();
    this.scheduleCommit();
  }

  public duplicateActive(): void {
    const nm = this.getMarkedObjects();
    if (nm.length >= 2) {
      this.duplicarMarcados();
    } else if (this.selG) {
      this.dupG();
    } else if (this.sel) {
      this.duplicateSelectedObject();
    } else if (nm.length === 1) {
      this.duplicarMarcados();
    }
  }

  public duplicarMarcados(): void {
    const ms = this.getMarkedObjects();
    if (!ms.length) return;
    const dx = this.workspaceMode === '2d' ? 0.02 : 0.5;
    const nuevos = ms.map((o) => this.dupObj(o, dx));
    const mapa = new Map<SceneGroup, SceneObject[]>();
    ms.forEach((o, i) => {
      if (o.g) {
        const l = mapa.get(o.g) || [];
        l.push(nuevos[i]);
        mapa.set(o.g, l);
      }
    });
    mapa.forEach((l, g) => {
      if (l.length >= 2) {
        const ng: SceneGroup = {
          id: ++this.gcnt,
          nombre: `${g.nombre} (copia)`,
          lk: false,
          gi: g.gi ?? 0,
          inc: g.inc ?? 0,
        };
        this.grupos.push(ng);
        l.forEach((o) => (o.g = ng));
      }
    });
    this.marc.clear();
    this.resetMarcTransient();
    nuevos.forEach((o) => this.marc.add(o));
    this.marcVis();
    if (this.marqueeMode) this.marqueeMode = false;
    this.dirty = true;
    if (nuevos.length >= 2) {
      this.elegir(null);
    } else {
      this.elegir(nuevos[0]);
    }
    this.scheduleCommit();
  }

  public dupG(): void {
    if (!this.selG) return;
    const dx = this.workspaceMode === '2d' ? 0.02 : 0.5;
    const g: SceneGroup = {
      id: ++this.gcnt,
      nombre: `${this.selG.nombre} (copia)`,
      lk: false,
      gi: this.selG.gi ?? 0,
      inc: this.selG.inc ?? 0,
    };
    this.grupos.push(g);
    this.miembros(this.selG).forEach((o) => {
      this.dupObj(o, dx).g = g;
    });
    this.marc.clear();
    this.resetMarcTransient();
    this.marcVis();
    if (this.marqueeMode) this.marqueeMode = false;
    this.dirty = true;
    this.elegir(null, g);
    this.scheduleCommit();
  }

  public deleteActive(): void {
    if (this.meshEdit) {
      if (this.meshEdit.subMode === 'vertex') {
        this.dissolveMeshEditVertices();
      } else {
        this.callbacks.onToast(
          'info',
          'Cambiá a modo Vértices (1) para quitar nodos, o presioná Esc para salir de edición.'
        );
      }
      return;
    }
    const nm = this.getMarkedObjects();
    if (nm.length >= 2 || (nm.length === 1 && !this.sel && !this.selG)) {
      this.eliminarMarcados();
      return;
    }
    if (this.selG && !this.sel) {
      this.deleteSelectedGroup();
      return;
    }
    if (!this.sel && !this.selG && this.selectedMeasureId) {
      this.deleteMeasure(this.selectedMeasureId);
      return;
    }
    if (!this.sel && !this.selG && this.selectedNoteId) {
      this.deleteStickyNote(this.selectedNoteId);
      return;
    }
    if (!this.sel || this.bl(this.sel)) return;
    const target = this.sel;
    this.liberarObjeto(target);
    this.objs = this.objs.filter((o) => o !== target);
    this.marc.delete(target);
    this.resetMarcTransient();
    this.marcVis();
    this.limpiarGrupos();
    this.pruneOrphanStickyNotes();
    this.dirty = true;
    this.elegir(null);
    this.scheduleCommit();
  }

  public deleteSelectedGroup(): void {
    if (!this.selG) return;
    if (this.selG.lk) {
      this.callbacks.onToast('warning', 'El grupo tiene candado: quitale el candado para borrarlo.');
      return;
    }
    const ms = this.miembros(this.selG);
    const ok = ms.filter((o) => !o.lk);
    const bloq = ms.length - ok.length;
    ok.forEach((o) => {
      this.liberarObjeto(o);
      this.marc.delete(o);
    });
    this.objs = this.objs.filter((o) => !ok.includes(o));
    this.marcVis();
    this.limpiarGrupos();
    this.pruneOrphanStickyNotes();
    this.dirty = true;
    this.elegir(null);
    if (bloq) {
      this.callbacks.onToast(
        'warning',
        `${bloq} ${bloq === 1 ? 'objeto tiene candado y no se borró.' : 'objetos tienen candado y no se borraron.'}`
      );
    }
    this.scheduleCommit();
  }

  public eliminarMarcados(): void {
    const ms = [...this.marc].filter((o) => this.objs.includes(o));
    if (!ms.length) return;
    const ok = ms.filter((o) => !this.bl(o));
    const bloq = ms.length - ok.length;
    ok.forEach((o) => {
      this.liberarObjeto(o);
      this.marc.delete(o);
    });
    this.objs = this.objs.filter((o) => !ok.includes(o));
    this.resetMarcTransient();
    this.marcVis();
    this.limpiarGrupos();
    this.pruneOrphanStickyNotes();
    this.dirty = true;
    if (this.sel && this.objs.includes(this.sel)) this.elegir(this.sel);
    else if (this.selG && this.grupos.includes(this.selG)) this.elegir(null, this.selG);
    else this.elegir(null);

    if (bloq) {
      this.callbacks.onToast(
        'warning',
        `${bloq} ${
          bloq === 1
            ? 'objeto tiene candado y no se borró.'
            : 'objetos tienen candado y no se borraron.'
        }`
      );
    }
    this.scheduleCommit();
  }

  public nudgeSelection(dx: number, dy: number): void {
    this.activeScaleSession = null;
    const mk2 = [...this.marc].filter((o) => this.objs.includes(o));
    const base =
      mk2.length >= 2
        ? mk2
        : this.sel
        ? [this.sel]
        : this.selG
        ? this.miembros(this.selG)
        : [];
    const u = new Set<SceneObject>();
    base.forEach((o) =>
      (o.g ? this.miembros(o.g) : [o]).forEach((x) => u.add(x))
    );
    const ms = [...u];
    if (!ms.length) return;
    if (ms.some((o) => this.bl(o))) {
      this.callbacks.onToast(
        'warning',
        'Hay objetos con candado: no se pueden mover.'
      );
      return;
    }
    ms.forEach((o) => {
      o.p.x = +(o.p.x + dx).toFixed(6);
      o.p.y = +(o.p.y + dy).toFixed(6);
      this.ap(o);
    });
    this.scheduleCommit();
    this.emitState();
  }

  // ==================== Selected Object & Group Mutations ====================

  public updateSelectedPos(axis: keyof Vec3, val: number): void {
    if (!this.sel || this.bl(this.sel) || !Number.isFinite(val)) return;
    this.sel.p[axis] = val;
    this.ap(this.sel);
    this.scheduleCommit();
    this.emitState();
  }

  public updateSelectedSize(axis: keyof Vec3, val: number): void {
    if (!this.sel || this.bl(this.sel) || !Number.isFinite(val) || val <= 0) return;
    if (SHAPE_DEFS[this.sel.tipo]?.is2D && axis === 'z') return;
    this.sel.d[axis] = val;
    this.ap(this.sel);
    this.scheduleCommit();
    this.emitState();
  }

  public updateSelectedScalePercent(pct: number): void {
    if (!this.sel || this.bl(this.sel) || !(pct > 0)) return;
    (['x', 'y', 'z'] as const).forEach((k) => {
      if (!(SHAPE_DEFS[this.sel!.tipo]?.is2D && k === 'z')) {
        this.sel!.d[k] = (this.sel!.base[k] * pct) / 100;
      }
    });
    this.ap(this.sel);
    this.scheduleCommit();
    this.emitState();
  }

  public updateSelectedRadius(r: number): void {
    if (!this.sel || this.bl(this.sel) || !Number.isFinite(r) || r <= 0) return;
    const t = this.sel.tipo;
    if (t !== 'Esfera' && t !== 'Cilindro' && t !== 'Cono' && t !== 'Círculo') {
      return;
    }
    const diam = r * 2;
    this.sel.d.x = diam;
    this.sel.d.y = diam;
    if (t === 'Esfera') {
      this.sel.d.z = diam;
    }
    this.ap(this.sel);
    this.scheduleCommit();
    this.emitState();
  }

  public updateSelectedRot(field: 'gi' | 'inc', val: number): void {
    if (!this.sel || this.bl(this.sel) || !Number.isFinite(val)) return;
    this.sel[field] = val;
    this.ap(this.sel);
    this.scheduleCommit();
    this.emitState();
  }

  public updateSelectedAppearance(patch: { co?: string; wf?: boolean }): void {
    if (!this.sel) return;
    if (patch.co !== undefined) {
      this.sel.co = patch.co;
      this.paint(this.sel, true);
      this.ap(this.sel);
    }
    if (patch.wf !== undefined) {
      this.sel.wf = patch.wf;
      this.paint(this.sel, false);
      if (this.meshEdit && this.meshEdit.o === this.sel) {
        this.refreshMeshEditVisuals(false);
      }
    }
    this.scheduleCommit();
    this.emitState();
  }

  public updateSelectedMaterial(patch: {
    opacity?: number;
    shininess?: number;
    specularColor?: string;
  }): void {
    if (!this.sel) return;
    if (patch.opacity !== undefined && Number.isFinite(patch.opacity)) {
      this.sel.opacity = clamp(patch.opacity, 0.05, 1);
    }
    if (patch.shininess !== undefined && Number.isFinite(patch.shininess)) {
      this.sel.shininess = clamp(patch.shininess, 0, 100);
    }
    if (patch.specularColor !== undefined && patch.specularColor) {
      this.sel.specularColor = patch.specularColor;
    }
    this.paint(this.sel, false);
    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public setObjectShowDims(uid: number, show: boolean): void {
    const o = this.getObjectByUid(uid);
    if (!o) return;
    o.showDims = !!show;
    this.dirty = true;
    if (o.showSunRay) this.refreshLightingAndSunRays();
    this.scheduleCommit();
    this.emitMeasureLabels();
    this.emitState();
  }

  public setSunElevation(deg: number, commit = true): void {
    if (!Number.isFinite(deg)) return;
    const next = clampSunElevation(deg);
    if (Math.abs(this.sunElevationDeg - next) < 1e-4) return;
    this.sunElevationDeg = next;
    this.dirty = true;
    this.refreshLightingAndSunRays();
    this.emitMeasureLabels();
    if (commit) this.scheduleCommit();
    else this.planAutoSave();
    this.emitState();
  }

  public setSunAzimuth(deg: number, commit = true): void {
    if (!Number.isFinite(deg)) return;
    const next = clampSunAzimuth(deg);
    if (Math.abs(this.sunAzimuthDeg - next) < 1e-4) return;
    this.sunAzimuthDeg = next;
    this.dirty = true;
    this.refreshLightingAndSunRays();
    this.emitMeasureLabels();
    if (commit) this.scheduleCommit();
    else this.planAutoSave();
    this.emitState();
  }

  public setShowSunGuide(show: boolean): void {
    const next = !!show;
    if (this.showSunGuide === next) return;
    this.showSunGuide = next;
    this.dirty = true;
    this.refreshLightingAndSunRays();
    this.emitMeasureLabels();
    this.scheduleCommit();
    this.emitState();
  }

  public setSelectedShadow(enabled: boolean): void {
    if (!this.sel || this.sel.tipo === 'Punto') return;
    this.sel.castShadow = !!enabled;
    this.dirty = true;
    this.refreshLightingAndSunRays();
    this.scheduleCommit();
    this.emitState();
  }

  public setAllShadows(enabled: boolean): void {
    this.shadowDef = !!enabled;
    this.objs.forEach((o) => {
      o.castShadow = !!enabled && o.tipo !== 'Punto';
    });
    this.dirty = true;
    this.refreshLightingAndSunRays();
    this.scheduleCommit();
    this.emitState();
  }

  public setSelectedSunRay(enabled: boolean): void {
    if (!this.sel || this.sel.tipo === 'Punto') return;
    this.sel.showSunRay = !!enabled;
    this.dirty = true;
    this.refreshLightingAndSunRays();
    this.emitMeasureLabels();
    this.scheduleCommit();
    this.emitState();
  }

  public setAllSunRays(enabled: boolean): void {
    this.objs.forEach((o) => {
      o.showSunRay = !!enabled && o.tipo !== 'Punto';
    });
    this.dirty = true;
    this.refreshLightingAndSunRays();
    this.emitMeasureLabels();
    this.scheduleCommit();
    this.emitState();
  }

  public toggleSelectedLock(): void {
    const mk = this.getMarkedObjects();
    if (mk.length >= 2 && !this.sel && !this.selG) {
      const anyUnlocked = mk.some((o) => !o.lk);
      this.setMarkedLock(anyUnlocked);
      return;
    }
    if (this.sel) {
      this.sel.lk = !this.sel.lk;
      this.dirty = true;
      this.scheduleCommit();
      this.emitState();
    } else if (this.selG) {
      this.toggleGroupLock();
    }
  }

  public setSelectedCollision(col: boolean): void {
    if (!this.sel) return;
    this.sel.col = col;
    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public setAllCollisions(col: boolean): void {
    this.colDef = col;
    this.objs.forEach((o) => (o.col = col));
    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public apoyarEnPiso(): void {
    const mk = this.getMarkedObjects();
    if (mk.length >= 2 && !this.sel && !this.selG) {
      this.apoyarMarcadosEnPiso();
      return;
    }
    if (this.sel && !this.bl(this.sel)) {
      this.ap(this.sel);
      const bb = new THREE.Box3().setFromObject(this.sel.h);
      this.sel.p.z = Math.round((this.sel.p.z - bb.min.y) * 1e6) / 1e6;
      this.ap(this.sel);
      this.scheduleCommit();
      this.emitState();
    } else if (this.selG) {
      this.apoyarGrupoEnPiso();
    }
  }

  public removeSelectedFromGroup(): void {
    if (!this.sel || !this.sel.g || this.sel.g.lk) return;
    this.sel.g = null;
    this.dirty = true;
    this.limpiarGrupos();
    this.elegir(this.sel);
    this.scheduleCommit();
  }

  public renameGroup(nombre: string): void {
    if (!this.selG) return;
    this.selG.nombre = nombre;
    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public toggleGroupLock(): void {
    if (!this.selG) return;
    this.selG.lk = !this.selG.lk;
    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public setGroupCollision(col: boolean): void {
    if (!this.selG) return;
    this.miembros(this.selG).forEach((o) => (o.col = col));
    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public setGroupShadow(enabled: boolean): void {
    if (!this.selG) return;
    this.miembros(this.selG).forEach((o) => {
      o.castShadow = !!enabled && o.tipo !== 'Punto';
    });
    this.dirty = true;
    this.refreshLightingAndSunRays();
    this.scheduleCommit();
    this.emitState();
  }

  public setGroupSunRay(enabled: boolean): void {
    if (!this.selG) return;
    this.miembros(this.selG).forEach((o) => {
      o.showSunRay = !!enabled && o.tipo !== 'Punto';
    });
    this.dirty = true;
    this.refreshLightingAndSunRays();
    this.emitMeasureLabels();
    this.scheduleCommit();
    this.emitState();
  }

  private moveObjectSetPos(ms: SceneObject[], axis: keyof Vec3, val: number): void {
    this.activeScaleSession = null;
    const bb = this.getObjectsBox(ms);
    const cur =
      axis === 'x'
        ? (bb.min.x + bb.max.x) / 2
        : axis === 'y'
        ? -(bb.min.z + bb.max.z) / 2
        : bb.min.y;
    const delta = val - cur;
    ms.forEach((o) => {
      o.p[axis] = Math.round((o.p[axis] + delta) * 1e6) / 1e6;
      this.ap(o);
    });
    this.scheduleCommit();
    this.emitState();
  }

  private ensureScaleSession(
    key: string,
    mode: 'axis' | 'pct',
    ms: SceneObject[]
  ): typeof this.activeScaleSession {
    if (
      this.activeScaleSession &&
      this.activeScaleSession.key === key &&
      this.activeScaleSession.mode === mode
    ) {
      return this.activeScaleSession;
    }
    const bb = this.getObjectsBox(ms);
    const baseSize: Vec3 = {
      x: Math.max(1e-6, bb.max.x - bb.min.x),
      y: Math.max(1e-6, bb.max.z - bb.min.z),
      z: Math.max(1e-6, bb.max.y - bb.min.y),
    };
    const basePivotW = new THREE.Vector3(
      (bb.min.x + bb.max.x) / 2,
      bb.min.y,
      (bb.min.z + bb.max.z) / 2
    );
    const items = ms.map((o) => ({
      o,
      p: { ...o.p },
      d: { ...o.d },
      gi: o.gi,
      inc: o.inc,
      roll: o.roll || 0,
      ...(o.tipo === 'Segmento' ? { endpoints: this.getSegmentEndpoints(o) } : {}),
    }));
    this.activeScaleSession = {
      key,
      mode,
      baseSize,
      basePivotW,
      targetScale: { x: 1, y: 1, z: 1 },
      items,
    };
    return this.activeScaleSession;
  }

  private applyScaleSession(session: NonNullable<typeof this.activeScaleSession>): void {
    const sx = session.targetScale.x;
    const syWorld = session.targetScale.z;
    const szWorld = session.targetScale.y;
    const pv = session.basePivotW;

    session.items.forEach((it) => {
      const o = it.o;
      if (o.tipo === 'Segmento' && it.endpoints) {
        const wa = userToWorld(it.endpoints.a);
        const wb = userToWorld(it.endpoints.b);
        wa.set(
          pv.x + (wa.x - pv.x) * sx,
          pv.y + (wa.y - pv.y) * syWorld,
          pv.z + (wa.z - pv.z) * szWorld
        );
        wb.set(
          pv.x + (wb.x - pv.x) * sx,
          pv.y + (wb.y - pv.y) * syWorld,
          pv.z + (wb.z - pv.z) * szWorld
        );
        const tr = segmentTransformFromEndpoints(worldToUser(wa), worldToUser(wb));
        o.p = tr.p;
        o.d = tr.d;
        o.gi = tr.gi;
        o.inc = tr.inc;
        o.roll = tr.roll;
        this.ap(o);
        return;
      }

      const pw = new THREE.Vector3(it.p.x, it.p.z, -it.p.y);
      pw.set(
        pv.x + (pw.x - pv.x) * sx,
        pv.y + (pw.y - pv.y) * syWorld,
        pv.z + (pw.z - pv.z) * szWorld
      );
      o.p.x = Math.round(pw.x * 1e6) / 1e6;
      o.p.y = Math.round(-pw.z * 1e6) / 1e6;
      o.p.z = Math.round(pw.y * 1e6) / 1e6;

      if (o.tipo !== 'Punto') {
        const factors = computeRotatedLocalScaleFactors(it.gi, it.inc, it.roll, {
          x: sx,
          y: syWorld,
          z: szWorld,
        });
        o.d.x = Math.max(1e-4, Math.round(it.d.x * factors.x * 1e6) / 1e6);
        o.d.y = Math.max(1e-4, Math.round(it.d.y * factors.y * 1e6) / 1e6);
        if (!SHAPE_DEFS[o.tipo]?.is2D) {
          o.d.z = Math.max(1e-4, Math.round(it.d.z * factors.z * 1e6) / 1e6);
        }
      }
      this.ap(o);
    });
    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public endScaleSession(): void {
    if (this.activeScaleSession) {
      this.activeScaleSession = null;
      this.scheduleCommit();
    }
  }

  private rotateObjectSet(
    ms: SceneObject[],
    oldGi: number,
    oldInc: number,
    newGi: number,
    newInc: number
  ): void {
    this.activeScaleSession = null;
    const deg = Math.PI / 180;
    const qOld = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(oldInc * deg, oldGi * deg, 0, 'YXZ')
    );
    const qNew = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(newInc * deg, newGi * deg, 0, 'YXZ')
    );
    const qDelta = qNew.clone().multiply(qOld.clone().invert());

    const pivot = new THREE.Vector3();
    ms.forEach((o) => {
      pivot.x += o.p.x;
      pivot.y += o.p.z;
      pivot.z += -o.p.y;
    });
    pivot.divideScalar(ms.length);

    ms.forEach((o) => {
      const nextPose = rotateUserPoseAroundPivot(
        o.p,
        o.gi,
        o.inc,
        o.roll || 0,
        pivot,
        qDelta
      );
      o.p = nextPose.p;
      o.gi = nextPose.gi;
      o.inc = nextPose.inc;
      o.roll = nextPose.roll;
      this.ap(o);
    });
  }

  private updateSetAppearance(
    ms: SceneObject[],
    patch: { co?: string; wf?: boolean }
  ): void {
    if (!ms.length) return;
    ms.forEach((o) => {
      if (patch.co !== undefined) {
        o.co = patch.co;
        this.paint(o, true);
        this.ap(o);
      }
      if (patch.wf !== undefined && o.tipo !== 'Punto' && o.tipo !== 'Segmento') {
        o.wf = patch.wf;
        this.paint(o, false);
      }
    });
    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public updateGroupPos(axis: keyof Vec3, val: number): void {
    if (!this.selG || !Number.isFinite(val)) return;
    const ms = this.miembros(this.selG);
    if (!ms.length || this.selG.lk || ms.some((o) => o.lk)) return;
    this.moveObjectSetPos(ms, axis, val);
  }

  public updateGroupSize(axis: keyof Vec3, val: number): void {
    if (!this.selG || !Number.isFinite(val) || val <= 0) return;
    const ms = this.miembros(this.selG);
    if (!ms.length || this.selG.lk || ms.some((o) => o.lk)) return;
    if (ms.every((o) => SHAPE_DEFS[o.tipo]?.is2D) && axis === 'z') return;
    const session = this.ensureScaleSession(`group:${this.selG.id}`, 'axis', ms);
    if (!session || session.baseSize[axis] <= 1e-6) return;
    session.targetScale[axis] = Math.max(1e-4, val / session.baseSize[axis]);
    this.applyScaleSession(session);
  }

  public scaleGroupPercent(pct: number, resetSessionAfter = false): void {
    if (!this.selG || !Number.isFinite(pct) || pct <= 0) return;
    const ms = this.miembros(this.selG);
    if (!ms.length || this.selG.lk || ms.some((o) => o.lk)) return;
    const session = this.ensureScaleSession(`group:${this.selG.id}`, 'pct', ms);
    if (!session) return;
    const k = Math.max(1e-4, pct / 100);
    session.targetScale = { x: k, y: k, z: k };
    this.applyScaleSession(session);
    if (resetSessionAfter) this.activeScaleSession = null;
  }

  public updateGroupRot(field: 'gi' | 'inc', val: number): void {
    if (!this.selG || !Number.isFinite(val)) return;
    const ms = this.miembros(this.selG);
    if (!ms.length || this.selG.lk || ms.some((o) => o.lk)) return;

    const oldGi = this.selG.gi ?? 0;
    const oldInc = this.selG.inc ?? 0;
    const newGi = field === 'gi' ? val : oldGi;
    const newInc = field === 'inc' ? val : oldInc;
    if (newGi === oldGi && newInc === oldInc) return;

    this.rotateObjectSet(ms, oldGi, oldInc, newGi, newInc);
    this.selG.gi = newGi;
    this.selG.inc = newInc;
    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public rotateGroupRelative(deltaDeg: Partial<Vec3>): void {
    if (!this.selG) return;
    const ms = this.miembros(this.selG);
    if (!ms.length || this.selG.lk || ms.some((o) => o.lk)) return;

    const dx =
      this.workspaceMode === '2d'
        ? 0
        : Number.isFinite(deltaDeg.x)
        ? Number(deltaDeg.x)
        : 0;
    const dy =
      this.workspaceMode === '2d'
        ? 0
        : Number.isFinite(deltaDeg.y)
        ? Number(deltaDeg.y)
        : 0;
    const dz = Number.isFinite(deltaDeg.z) ? Number(deltaDeg.z) : 0;
    if (!dx && !dy && !dz) return;

    this.activeScaleSession = null;
    ms.forEach((o) => o.h.updateMatrixWorld(true));
    const bb = this.gbox(this.selG, new THREE.Box3());
    if (bb.isEmpty()) return;
    const pivot = bb.getCenter(new THREE.Vector3());
    const qDelta = buildUserAxisDeltaQuaternion({ x: dx, y: dy, z: dz });

    ms.forEach((o) => {
      const nextPose = rotateUserPoseAroundPivot(
        o.p,
        o.gi,
        o.inc,
        o.roll || 0,
        pivot,
        qDelta
      );
      o.p = nextPose.p;
      o.gi = nextPose.gi;
      o.inc = nextPose.inc;
      o.roll = nextPose.roll;
      this.ap(o);
    });

    if (dx === 0 && dy === 0 && dz !== 0) {
      this.selG.gi = Math.round(((this.selG.gi ?? 0) + dz) * 1e4) / 1e4;
    }
    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public updateGroupAppearance(patch: { co?: string; wf?: boolean }): void {
    if (!this.selG) return;
    this.updateSetAppearance(this.miembros(this.selG), patch);
  }

  public apoyarGrupoEnPiso(): void {
    if (!this.selG) return;
    const ms = this.miembros(this.selG);
    if (this.selG.lk || ms.some((o) => o.lk)) return;
    this.activeScaleSession = null;
    const bb = this.gbox(this.selG, new THREE.Box3());
    ms.forEach((o) => {
      o.p.z = Math.round((o.p.z - bb.min.y) * 1e6) / 1e6;
      this.ap(o);
    });
    this.scheduleCommit();
    this.emitState();
  }

  // ==================== Multi-Selection (Marked Objects) Bulk Mutations ====================

  private markedSessionKey(ms: SceneObject[]): string {
    return `marked:${ms.map((o) => this.uidOf(o)).sort((a, b) => a - b).join(',')}`;
  }

  public updateMarkedPos(axis: keyof Vec3, val: number): void {
    const ms = this.getMarkedObjects();
    if (!ms.length || !Number.isFinite(val) || ms.some((o) => this.bl(o))) return;
    this.moveObjectSetPos(ms, axis, val);
  }

  public updateMarkedSize(axis: keyof Vec3, val: number): void {
    const ms = this.getMarkedObjects();
    if (!ms.length || !Number.isFinite(val) || val <= 0 || ms.some((o) => this.bl(o))) {
      return;
    }
    if (ms.every((o) => SHAPE_DEFS[o.tipo]?.is2D) && axis === 'z') return;
    const session = this.ensureScaleSession(this.markedSessionKey(ms), 'axis', ms);
    if (!session || session.baseSize[axis] <= 1e-6) return;
    session.targetScale[axis] = Math.max(1e-4, val / session.baseSize[axis]);
    this.applyScaleSession(session);
  }

  public scaleMarkedPercent(pct: number, resetSessionAfter = false): void {
    const ms = this.getMarkedObjects();
    if (!ms.length || !Number.isFinite(pct) || pct <= 0 || ms.some((o) => this.bl(o))) {
      return;
    }
    const session = this.ensureScaleSession(this.markedSessionKey(ms), 'pct', ms);
    if (!session) return;
    const k = Math.max(1e-4, pct / 100);
    session.targetScale = { x: k, y: k, z: k };
    this.applyScaleSession(session);
    if (resetSessionAfter) this.activeScaleSession = null;
  }

  public updateMarkedRot(field: 'gi' | 'inc', val: number): void {
    const ms = this.getMarkedObjects();
    if (!ms.length || !Number.isFinite(val) || ms.some((o) => this.bl(o))) return;
    const oldGi = this.marcGi;
    const oldInc = this.marcInc;
    const newGi = field === 'gi' ? val : oldGi;
    const newInc = field === 'inc' ? val : oldInc;
    if (newGi === oldGi && newInc === oldInc) return;

    this.rotateObjectSet(ms, oldGi, oldInc, newGi, newInc);
    this.marcGi = newGi;
    this.marcInc = newInc;
    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public updateMarkedAppearance(patch: { co?: string; wf?: boolean }): void {
    this.updateSetAppearance(this.getMarkedObjects(), patch);
  }

  public setMarkedCollision(col: boolean): void {
    const ms = this.getMarkedObjects();
    if (!ms.length) return;
    ms.forEach((o) => (o.col = col));
    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public setMarkedShadow(enabled: boolean): void {
    const ms = this.getMarkedObjects();
    if (!ms.length) return;
    ms.forEach((o) => {
      o.castShadow = !!enabled && o.tipo !== 'Punto';
    });
    this.dirty = true;
    this.refreshLightingAndSunRays();
    this.scheduleCommit();
    this.emitState();
  }

  public setMarkedSunRay(enabled: boolean): void {
    const ms = this.getMarkedObjects();
    if (!ms.length) return;
    ms.forEach((o) => {
      o.showSunRay = !!enabled && o.tipo !== 'Punto';
    });
    this.dirty = true;
    this.refreshLightingAndSunRays();
    this.emitMeasureLabels();
    this.scheduleCommit();
    this.emitState();
  }

  public setMarkedLock(locked: boolean): void {
    const ms = this.getMarkedObjects();
    if (!ms.length) return;
    ms.forEach((o) => (o.lk = locked));
    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public apoyarMarcadosEnPiso(): void {
    const ms = this.getMarkedObjects();
    if (!ms.length || ms.some((o) => this.bl(o))) return;
    this.activeScaleSession = null;
    const bb = this.getObjectsBox(ms);
    ms.forEach((o) => {
      o.p.z = Math.round((o.p.z - bb.min.y) * 1e6) / 1e6;
      this.ap(o);
    });
    this.scheduleCommit();
    this.emitState();
  }

  private getWorkspaceBox(): THREE.Box3 {
    return new THREE.Box3(
      new THREE.Vector3(0, 0, -this.dim.y),
      new THREE.Vector3(this.dim.x, this.dim.z, 0)
    );
  }

  private alignObjectSet(
    ms: SceneObject[],
    kind: AlignKind,
    reference: AlignReference = 'workspace'
  ): void {
    if (!ms.length) return;
    if (this.workspaceMode === '2d' && (kind === 'floor' || kind === 'centerZ' || kind === 'ceiling')) {
      return;
    }
    this.activeScaleSession = null;
    ms.forEach((o) => o.h.updateMatrixWorld(true));

    if (reference === 'selection' && ms.length >= 2) {
      const refBox = this.getObjectsBox(ms, new THREE.Box3());
      if (refBox.isEmpty()) return;
      ms.forEach((o) => {
        const obb = new THREE.Box3().setFromObject(o.h);
        if (obb.isEmpty()) return;
        const delta = computeAlignmentDelta(obb, refBox, kind);
        if (this.workspaceMode === '2d') delta.z = 0;
        o.p.x = Math.round((o.p.x + delta.x) * 1e6) / 1e6;
        o.p.y = Math.round((o.p.y + delta.y) * 1e6) / 1e6;
        o.p.z = Math.round((o.p.z + delta.z) * 1e6) / 1e6;
        this.ap(o);
      });
    } else {
      const bb = this.getObjectsBox(ms, new THREE.Box3());
      if (bb.isEmpty()) return;
      const delta = computeAlignmentDelta(bb, this.getWorkspaceBox(), kind);
      if (this.workspaceMode === '2d') delta.z = 0;
      ms.forEach((o) => {
        o.p.x = Math.round((o.p.x + delta.x) * 1e6) / 1e6;
        o.p.y = Math.round((o.p.y + delta.y) * 1e6) / 1e6;
        o.p.z = Math.round((o.p.z + delta.z) * 1e6) / 1e6;
        this.ap(o);
      });
    }

    this.dirty = true;
    this.scheduleCommit();
    this.emitState();
  }

  public alignSelectedObject(kind: AlignKind): void {
    if (!this.sel || this.bl(this.sel)) return;
    this.alignObjectSet([this.sel], kind, 'workspace');
  }

  public alignSelectedGroup(kind: AlignKind): void {
    if (!this.selG) return;
    const ms = this.miembros(this.selG);
    if (!ms.length || this.selG.lk || ms.some((o) => o.lk)) return;
    this.alignObjectSet(ms, kind, 'workspace');
  }

  public alignMarkedObjects(
    kind: AlignKind,
    reference: AlignReference = 'workspace'
  ): void {
    const ms = this.getMarkedObjects();
    if (!ms.length || ms.some((o) => this.bl(o))) return;
    this.alignObjectSet(ms, kind, reference);
  }

  // ==================== Extrusion & Polygons ====================

  public extruir(sg: 1 | -1, thickness: number): void {
    const o = this.sel;
    if (!o || this.bl(o) || !SHAPE_DEFS[o.tipo]?.is2D) return;
    const e = thickness > 0 ? thickness : 0.5;
    o.exacto = !o.pts;
    o.f0 = o.tipo;
    if (!o.pts) o.pts = ptsDe(o.tipo, 48).map((a) => [...a] as [number, number]);
    o.tipo = 'Extruido';
    o.sg = sg;
    o.d.z = e;
    o.base = { ...o.d };
    this.invalidateBoxGeomCache(o);
    const mesh = o.inner as THREE.Mesh;
    mesh.geometry.dispose();
    mesh.geometry = geomExt(o.pts, sg);
    this.swapMat(o, 'Extruido');
    this.paint(o, true);
    this.ap(o);
    this.elegir(o);
    this.scheduleCommit();
  }

  public invertirExtruido(): void {
    const o = this.sel;
    if (!o || this.bl(o) || o.tipo !== 'Extruido' || !o.pts) return;
    o.sg = -o.sg;
    this.invalidateBoxGeomCache(o);
    const mesh = o.inner as THREE.Mesh;
    mesh.geometry.dispose();
    mesh.geometry = geomExt(o.pts, o.sg);
    this.ap(o);
    this.dirty = true;
    this.needsRender = true;
    this.scheduleCommit();
    this.emitState();
  }

  public aplanar(): void {
    const o = this.sel;
    if (!o || this.bl(o) || o.tipo !== 'Extruido') return;
    o.tipo = o.f0 || 'Rectángulo';
    this.invalidateBoxGeomCache(o);
    const mesh = o.inner as THREE.Mesh;
    mesh.geometry.dispose();
    if (o.exacto) {
      o.pts = null;
      const geoFn = SHAPE_DEFS[o.tipo]?.geo;
      mesh.geometry = geoFn ? unit(geoFn()) : geomPoly(ptsDe(o.tipo));
    } else if (o.pts) {
      mesh.geometry = geomPoly(o.pts);
    }
    o.exacto = false;
    o.d.z = 1;
    o.base = { ...o.d };
    this.swapMat(o, o.tipo);
    this.paint(o, true);
    this.ap(o);
    this.elegir(o);
    this.scheduleCommit();
  }

  // ==================== Surface Fills / Patterns / Images ====================

  public setSelectedTextureMode(mode: '' | PatternName | 'img'): boolean {
    const o = this.sel;
    if (!o || this.bl(o)) return false;
    if (!mode) {
      o.tex = null;
      this.ap(o);
      this.scheduleCommit();
      this.emitState();
      return false;
    }
    if (mode === 'img') {
      const ids = Object.keys(this.imgLib);
      if (o.tex && o.tex.k === 'img') return false;
      if (ids.length) {
        o.tex = {
          k: 'img',
          img: ids[ids.length - 1],
          modo: 'ajustar',
          ix: 0,
          iy: 0,
          iw: o.d.x,
          ih: o.d.y,
        };
        this.ap(o);
        this.scheduleCommit();
        this.emitState();
        return false;
      }
      return true; // Caller should prompt file picker
    }
    const prev = o.tex && o.tex.k === 'pat' ? o.tex : null;
    o.tex = {
      k: 'pat',
      n: mode,
      c1: prev ? prev.c1 : o.co,
      c2: prev ? prev.c2 : '#ffffff',
      s: prev ? prev.s : 0.25,
      ix: prev ? prev.ix : 0,
      iy: prev ? prev.iy : 0,
    };
    this.ap(o);
    this.scheduleCommit();
    this.emitState();
    return false;
  }

  public updateSelectedPattern(patch: {
    c1?: string;
    c2?: string;
    s?: number;
  }): void {
    const o = this.sel;
    if (!o || !o.tex || o.tex.k !== 'pat' || this.bl(o)) return;
    if (patch.c1 !== undefined) o.tex.c1 = patch.c1;
    if (patch.c2 !== undefined) o.tex.c2 = patch.c2;
    if (patch.s !== undefined && patch.s >= 0.01) o.tex.s = patch.s;
    this.ap(o);
    this.scheduleCommit();
    this.emitState();
  }

  public setSelectedImageId(imgId: string): void {
    const o = this.sel;
    if (!o || !o.tex || o.tex.k !== 'img' || this.bl(o)) return;
    o.tex.img = imgId;
    this.ap(o);
    this.scheduleCommit();
    this.emitState();
  }

  public async applyImageFileToSelected(f: File): Promise<void> {
    const o = this.sel;
    if (!o || this.bl(o)) return;
    try {
      const src = await imageFileToResizedDataUrl(f);
      const id = `i${++this.imgc}`;
      await this.nuevaImg(id, src, f.name);
      o.tex = {
        k: 'img',
        img: id,
        modo: 'ajustar',
        ix: 0,
        iy: 0,
        iw: o.d.x,
        ih: o.d.y,
      };
      this.ap(o);
      this.scheduleCommit();
      this.emitState();
    } catch {
      this.callbacks.onToast('error', 'No se pudo leer esa imagen.');
    }
  }

  private nuevaImg(id: string, src: string, name: string): Promise<string> {
    return new Promise((res) => {
      const el = new Image();
      this.imgLib[id] = { src, el, name, w: 1, h: 1 };
      el.onload = () => {
        this.imgLib[id].w = el.naturalWidth;
        this.imgLib[id].h = el.naturalHeight;
        this.objs.forEach((o) => {
          if (o.tex && o.tex.k === 'img' && o.tex.img === id) {
            o.tx = '';
            this.ap(o);
          }
        });
        res(id);
      };
      el.onerror = () => res(id);
      el.src = src;
    });
  }

  private imgsUsadas(): Record<string, { src: string; name: string }> {
    const r: Record<string, { src: string; name: string }> = {};
    this.objs.forEach((o) => {
      const id = o.tex && o.tex.k === 'img' ? o.tex.img : null;
      if (id && this.imgLib[id]) {
        r[id] = { src: this.imgLib[id].src, name: this.imgLib[id].name };
      }
    });
    return r;
  }

  // ==================== 2D Vertex & Text Editors Bridge ====================

  public getObjectByUid(uid: number): SceneObject | null {
    return this.objs.find((o) => this.uidOf(o) === uid) || null;
  }

  public setModalPaused(paused: boolean): void {
    this.modalPauseCount = Math.max(0, this.modalPauseCount + (paused ? 1 : -1));
  }

  public notifyEditorChanged(): void {
    this.dirty = true;
    this.needsRender = true;
    this.emitState();
  }

  public finishModalEdit(): void {
    this.scheduleCommit();
    this.emitState();
  }

  public swapModalMaterial(o: SceneObject, targetTipo: ShapeType): void {
    this.swapMat(o, targetTipo);
    this.paint(o, true);
    this.needsRender = true;
  }

  public restoreModalGeometry(
    o: SceneObject,
    tipo: ShapeType,
    f0: ShapeType | null,
    sg: number,
    oldGeo: THREE.BufferGeometry | null,
    oldMeshId?: string
  ): void {
    o.tipo = tipo;
    o.f0 = f0;
    o.sg = sg;
    o.mesh = oldMeshId;
    if (tipo === 'Malla' && oldMeshId && this.meshLib[oldMeshId]) {
      this.geoDe(o);
    } else if (oldGeo) {
      this.replaceObjectInnerMesh(o, oldGeo, tipo, oldGeo);
    }
    this.syncObjectShadowFlags(o);
    this.paint(o, true);
    this.ap(o);
    this.notifyEditorChanged();
  }

  public applyPolyhedronToObject(
    uid: number,
    baseP: Vec3,
    poly: PolyhedronData,
    opts?: { preserveGeo?: THREE.BufferGeometry | null }
  ): boolean {
    const o = this.getObjectByUid(uid);
    if (!o || this.bl(o)) return false;
    const { objText, offsetLocal, d } = polyhedronToObjAndBounds(poly);
    const geo = buildBufferGeometryFromPolyhedron(poly, offsetLocal, d);
    const edgeGeo =
      poly.faces.length <= 600
        ? buildPolygonEdgeGeometryFromPolyhedron(poly, offsetLocal, d)
        : null;
    const id = `m${++this.meshc}`;
    this.meshLib[id] = { obj: objText, mtl: null, texturas: {} };

    const t = new THREE.Vector3(
      offsetLocal[0],
      offsetLocal[1],
      offsetLocal[2]
    ).applyEuler(
      new THREE.Euler(
        (o.inc * Math.PI) / 180,
        (o.gi * Math.PI) / 180,
        ((o.roll || 0) * Math.PI) / 180,
        'YXZ'
      )
    );

    o.tipo = 'Malla';
    o.mesh = id;
    o.pts = null;
    o.f0 = null;
    o.exacto = false;
    o.tex = null;
    o.tx = '';
    o.d = { ...d };
    o.p = {
      x: +(baseP.x + t.x).toFixed(6),
      y: +(baseP.y - t.z).toFixed(6),
      z: +(baseP.z + t.y).toFixed(6),
    };

    this.replaceObjectInnerMesh(o, geo, 'Malla', opts?.preserveGeo ?? undefined, edgeGeo);
    this.syncObjectShadowFlags(o);
    this.paint(o, true);
    this.ap(o);
    this.notifyEditorChanged();
    return true;
  }

  private buildPolyhedronWorldPose(
    o: SceneObject,
    baseP: Vec3,
    poly: PolyhedronData
  ): {
    objText: string;
    p: Vec3;
    d: Vec3;
    geo: THREE.BufferGeometry;
  } {
    const { objText, offsetLocal, d } = polyhedronToObjAndBounds(poly);
    const geo = buildBufferGeometryFromPolyhedron(poly, offsetLocal, d);
    const t = new THREE.Vector3(
      offsetLocal[0],
      offsetLocal[1],
      offsetLocal[2]
    ).applyEuler(
      new THREE.Euler(
        (o.inc * Math.PI) / 180,
        (o.gi * Math.PI) / 180,
        ((o.roll || 0) * Math.PI) / 180,
        'YXZ'
      )
    );
    return {
      objText,
      geo,
      p: {
        x: +(baseP.x + t.x).toFixed(6),
        y: +(baseP.y - t.z).toFixed(6),
        z: +(baseP.z + t.y).toFixed(6),
      },
      d: { ...d },
    };
  }

  public splitPolyhedronObject(
    uid: number,
    baseP: Vec3,
    solids: PolyhedronData[],
    opts?: { distinctColors?: boolean }
  ): number[] {
    const o = this.getObjectByUid(uid);
    if (!o || this.bl(o) || solids.length < 2) return [];
    const baseName = o.nombre.replace(/\s*\(parte\s*\d+\)$/i, '');

    if (opts?.distinctColors) {
      o.co = '#' + new THREE.Color().setHSL(0.56, 0.65, 0.52).getHexString();
    }
    o.nombre = `${baseName} (parte 1)`;
    this.applyPolyhedronToObject(uid, baseP, solids[0]);
    o.base = { ...o.d };

    const createdUids: number[] = [this.uidOf(o)];
    for (let i = 1; i < solids.length; i++) {
      const tr = this.buildPolyhedronWorldPose(o, baseP, solids[i]);
      const id = `m${++this.meshc}`;
      this.meshLib[id] = { obj: tr.objText, mtl: null, texturas: {} };
      const col = opts?.distinctColors
        ? '#' +
          new THREE.Color()
            .setHSL((0.56 + i * 0.61803398875) % 1, 0.65, 0.54)
            .getHexString()
        : o.co;
      const partObj = this.crearMalla(tr.objText, null, id, {
        nombre: `${baseName} (parte ${i + 1})`,
        p: tr.p,
        d: tr.d,
        base: { ...tr.d },
        gi: o.gi,
        inc: o.inc,
        roll: o.roll || 0,
        co: col,
        wf: o.wf,
        opacity: o.opacity,
        shininess: o.shininess,
        specularColor: o.specularColor,
        showDims: o.showDims,
        castShadow: o.castShadow,
        col: o.col,
        g: null,
      });
      tr.geo.dispose();
      if (partObj) {
        this.paint(partObj, true);
        this.ap(partObj);
        createdUids.push(this.uidOf(partObj));
      }
    }

    this.marc.clear();
    this.marcVis();
    this.elegir(o);
    this.dirty = true;
    this.needsRender = true;
    this.scheduleCommit();
    this.emitState();
    return createdUids;
  }

  public extractPolyhedronPiece(
    uid: number,
    baseP: Vec3,
    pieceSolid: PolyhedronData,
    remainingSolids: PolyhedronData[],
    opts?: { distinctColor?: string }
  ): { extractedUid: number | null; remainingSplit: boolean } {
    const o = this.getObjectByUid(uid);
    if (!o || this.bl(o)) return { extractedUid: null, remainingSplit: false };
    const baseName = o.nombre.replace(/\s*\(parte\s*\d+\)$/i, '');

    const pieceTr = this.buildPolyhedronWorldPose(o, baseP, pieceSolid);
    const pieceId = `m${++this.meshc}`;
    this.meshLib[pieceId] = { obj: pieceTr.objText, mtl: null, texturas: {} };
    const extracted = this.crearMalla(pieceTr.objText, null, pieceId, {
      nombre: `${baseName} (extraída)`,
      p: pieceTr.p,
      d: pieceTr.d,
      base: { ...pieceTr.d },
      gi: o.gi,
      inc: o.inc,
      roll: o.roll || 0,
      co: opts?.distinctColor || o.co,
      wf: o.wf,
      opacity: o.opacity,
      shininess: o.shininess,
      specularColor: o.specularColor,
      showDims: o.showDims,
      castShadow: o.castShadow,
      col: o.col,
      g: null,
    });
    pieceTr.geo.dispose();
    if (extracted) {
      this.paint(extracted, true);
      this.ap(extracted);
    }

    if (remainingSolids.length >= 1) {
      this.applyPolyhedronToObject(uid, baseP, remainingSolids[0]);
      o.base = { ...o.d };
      for (let i = 1; i < remainingSolids.length; i++) {
        const remTr = this.buildPolyhedronWorldPose(o, baseP, remainingSolids[i]);
        const remId = `m${++this.meshc}`;
        this.meshLib[remId] = { obj: remTr.objText, mtl: null, texturas: {} };
        const extra = this.crearMalla(remTr.objText, null, remId, {
          nombre: `${baseName} (resto ${i + 1})`,
          p: remTr.p,
          d: remTr.d,
          base: { ...remTr.d },
          gi: o.gi,
          inc: o.inc,
          roll: o.roll || 0,
          co: o.co,
          wf: o.wf,
          opacity: o.opacity,
          shininess: o.shininess,
          specularColor: o.specularColor,
          showDims: o.showDims,
          castShadow: o.castShadow,
          col: o.col,
          g: null,
        });
        remTr.geo.dispose();
        if (extra) {
          this.paint(extra, true);
          this.ap(extra);
        }
      }
    }

    this.elegir(o);
    this.dirty = true;
    this.needsRender = true;
    this.scheduleCommit();
    this.emitState();
    return {
      extractedUid: extracted ? this.uidOf(extracted) : null,
      remainingSplit: remainingSolids.length > 1,
    };
  }

  public deletePolyhedronPiece(
    uid: number,
    baseP: Vec3,
    remainingSolids: PolyhedronData[]
  ): { ok: boolean; remainingSplit: boolean } {
    const o = this.getObjectByUid(uid);
    if (!o || this.bl(o) || remainingSolids.length === 0) {
      return { ok: false, remainingSplit: false };
    }
    const baseName = o.nombre.replace(/\s*\(parte\s*\d+\)$/i, '');
    this.applyPolyhedronToObject(uid, baseP, remainingSolids[0]);
    o.base = { ...o.d };
    for (let i = 1; i < remainingSolids.length; i++) {
      const remTr = this.buildPolyhedronWorldPose(o, baseP, remainingSolids[i]);
      const remId = `m${++this.meshc}`;
      this.meshLib[remId] = { obj: remTr.objText, mtl: null, texturas: {} };
      const extra = this.crearMalla(remTr.objText, null, remId, {
        nombre: `${baseName} (resto ${i + 1})`,
        p: remTr.p,
        d: remTr.d,
        base: { ...remTr.d },
        gi: o.gi,
        inc: o.inc,
        roll: o.roll || 0,
        co: o.co,
        wf: o.wf,
        opacity: o.opacity,
        shininess: o.shininess,
        specularColor: o.specularColor,
        showDims: o.showDims,
        castShadow: o.castShadow,
        col: o.col,
        g: null,
      });
      remTr.geo.dispose();
      if (extra) {
        this.paint(extra, true);
        this.ap(extra);
      }
    }

    this.elegir(o);
    this.dirty = true;
    this.needsRender = true;
    this.scheduleCommit();
    this.emitState();
    return {
      ok: true,
      remainingSplit: remainingSolids.length > 1,
    };
  }

  public getObjectPolyhedron(uid: number): PolyhedronData | null {
    const o = this.getObjectByUid(uid);
    if (!o || o.tipo === 'Punto' || o.tipo === 'Segmento' || SHAPE_DEFS[o.tipo]?.is2D) {
      return null;
    }
    if (o.tipo === 'Cubo') {
      return polyhedronFromBox(o.d.x, o.d.y, o.d.z);
    }
    if (o.tipo === 'Extruido') {
      return polyhedronFromExtruded(
        o.pts || ptsDe('Rectángulo'),
        o.d.x,
        o.d.y,
        o.d.z,
        o.sg || 1
      );
    }
    if (o.tipo === 'Prisma triangular') {
      return polyhedronFromTriangularPrism(o.d.x, o.d.y, o.d.z);
    }
    if (o.tipo === 'Cilindro') {
      return polyhedronFromCylinder(o.d.x, o.d.y, o.d.z);
    }
    if (o.tipo === 'Pirámide') {
      return polyhedronFromPyramid(o.d.x, o.d.y, o.d.z);
    }
    if (o.tipo === 'Cono') {
      return polyhedronFromCone(o.d.x, o.d.y, o.d.z);
    }
    if (o.tipo === 'Esfera') {
      return polyhedronFromSphere(o.d.x, o.d.y, o.d.z);
    }
    if (o.tipo === 'Malla' && o.mesh && this.meshLib[o.mesh]) {
      return polyhedronFromObj(this.meshLib[o.mesh].obj, o.d);
    }
    return null;
  }

  public subdivideObjectFaces(
    uid: number,
    faceIndices: number[] | 'all' = 'all',
    cuts = 1
  ): boolean {
    const o = this.getObjectByUid(uid);
    if (!o || this.bl(o)) return false;
    const poly = this.getObjectPolyhedron(uid);
    if (!poly) return false;
    const subdivided = subdividePolyhedronFaces(poly, faceIndices, cuts);
    if (subdivided.faces.length === poly.faces.length) return false;
    const ok = this.applyPolyhedronToObject(uid, { ...o.p }, subdivided);
    if (!ok) return false;
    o.base = { ...o.d };
    this.dirty = true;
    this.needsRender = true;
    this.commit();
    this.emitState();
    this.callbacks.onToast(
      'success',
      `Subdivisión lista: ${o.nombre} pasó de ${poly.faces.length} a ${subdivided.faces.length} caras (${subdivided.verts.length} vértices).`
    );
    return true;
  }

  // ==================== Direct 3D Mesh Edit Mode ====================

  private disposeGroupChildren(grp: THREE.Group | null): void {
    if (!grp) return;
    while (grp.children.length > 0) {
      const child = grp.children.pop()!;
      child.traverse((c) => {
        const m = c as THREE.Mesh | THREE.LineSegments | THREE.Line | THREE.InstancedMesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) mat.dispose();
      });
      grp.remove(child);
    }
  }

  private clearMeshEditVisuals(): void {
    this.disposeGroupChildren(this.meshEditGroup);
    if (this.meshEditGroup) this.meshEditGroup.visible = false;
    this.disposeGroupChildren(this.meshEditGizmoGroup);
    if (this.meshEditGizmoGroup) this.meshEditGizmoGroup.visible = false;
    this.meshEditGizmoHandles = [];
    this.meshEditGizmoSig = '';
    this.hoveredMeshEditGizmoKey = null;
    if (this.meshEdit) {
      this.meshEdit.pickMesh = null;
      this.meshEdit.triToFace = [];
      this.meshEdit.vertInstanced = null;
      this.meshEdit.vertIndices = [];
      this.meshEdit.selVertInstanced = null;
      this.meshEdit.selVertIndices = [];
    }
  }

  public isMeshEditActive(): boolean {
    return this.meshEdit !== null;
  }

  public cancelActiveMeshEditDragIfAny(): boolean {
    if (!this.meshEditDrag) return false;
    this.cancelMeshEditGizmoDrag();
    return true;
  }

  public enterMeshEditMode(uid?: number): boolean {
    if (this.workspaceMode === '2d') {
      this.callbacks.onToast('info', 'La edición 3D directa está disponible en el espacio 3D.');
      return false;
    }
    const targetObj = uid !== undefined ? this.getObjectByUid(uid) : this.sel;
    if (!targetObj || this.bl(targetObj)) {
      this.callbacks.onToast('warning', 'Seleccioná un cuerpo 3D desbloqueado para editarlo.');
      return false;
    }
    const targetUid = this.uidOf(targetObj);
    if (this.meshEdit && this.meshEdit.uid === targetUid) return true;
    if (this.meshEdit) this.exitMeshEditMode(true);

    const poly = this.getObjectPolyhedron(targetUid);
    if (!poly || poly.faces.length < 4 || poly.verts.length < 4) {
      this.callbacks.onToast('warning', 'Este objeto no admite edición de nodos en 3D.');
      return false;
    }

    if (this.M !== 'o') this.setCameraMode('o');
    this.pendingPlacement = null;
    this.cancelSegmentMode();
    this.terminarMedicion();
    this.cancelNoteMode();
    this.setMarqueeMode(false);
    this.relocatingMeasureVertex = null;
    this.marc.clear();
    this.marcVis();

    const baseP = { ...targetObj.p };
    const tr = buildMeshEditTransform(
      baseP,
      targetObj.gi,
      targetObj.inc,
      targetObj.roll || 0
    );

    this.meshEdit = {
      uid: targetUid,
      o: targetObj,
      baseP,
      tr,
      poly: clonePolyhedron(poly),
      subMode: 'vertex',
      selectedVerts: new Set<number>(),
      selectedEdges: new Set<string>(),
      selectedFaces: new Set<number>(),
      hoveredVert: null,
      hoveredEdge: null,
      hoveredFace: null,
      pickMesh: null,
      triToFace: [],
      vertInstanced: null,
      vertIndices: [],
      selVertInstanced: null,
      selVertIndices: [],
      undoStack: [],
      redoStack: [],
      dirty: false,
      xray: false,
      origState: {
        tipo: targetObj.tipo,
        nombre: targetObj.nombre,
        p: { ...targetObj.p },
        d: { ...targetObj.d },
        base: { ...targetObj.base },
        f0: targetObj.f0,
        sg: targetObj.sg,
        pts: targetObj.pts
          ? targetObj.pts.map((a) => [...a] as [number, number])
          : null,
        exacto: targetObj.exacto,
        tex: targetObj.tex ? { ...targetObj.tex } : null,
        tx: targetObj.tx,
        mesh: targetObj.mesh,
      },
      dragDelta: null,
    };

    if (this.sel !== targetObj) {
      this.elegir(targetObj);
    } else if (this.hl) {
      this.scene.remove(this.hl);
      this.hl.dispose();
      this.hl = null;
    }

    this.refreshMeshEditVisuals(true);
    this.needsRender = true;
    this.emitState();
    return true;
  }

  public exitMeshEditMode(commit = true): void {
    const me = this.meshEdit;
    if (!me) return;

    this.meshEditDrag = null;
    this.meshEditClickPending = null;
    this.clearGizmoGuideGroup();
    this.callbacks.onPlacementTagChange({ visible: false, x: 0, y: 0, text: '' });
    if (this.controls) this.controls.enabled = this.M === 'o';
    if (this.renderer) this.renderer.domElement.style.cursor = '';

    const o = me.o;
    const wasDirty = me.dirty;

    if (!commit && wasDirty) {
      const orig = me.origState;
      o.tipo = orig.tipo;
      o.nombre = orig.nombre;
      o.p = { ...orig.p };
      o.d = { ...orig.d };
      o.base = { ...orig.base };
      o.f0 = orig.f0;
      o.sg = orig.sg;
      o.pts = orig.pts ? orig.pts.map((a) => [...a] as [number, number]) : null;
      o.exacto = orig.exacto;
      o.tex = orig.tex ? { ...orig.tex } : null;
      o.tx = orig.tx;
      o.mesh = orig.mesh;
      this.geoDe(o);
      const hasMtl = o.tipo === 'Malla' && !!(o.mesh && this.meshLib[o.mesh]?.mtl);
      this.paint(o, !hasMtl);
      this.syncObjectShadowFlags(o);
      this.ap(o);
      this.callbacks.onToast('info', 'Edición 3D descartada.');
    } else if (commit && wasDirty) {
      const finalPoly = ensurePlanarFaces(me.poly);
      this.applyPolyhedronToObject(me.uid, me.baseP, finalPoly);
      o.base = { ...o.d };
      this.dirty = true;
      this.commit();
      this.planAutoSave();
    }

    this.meshEdit = null;
    this.clearMeshEditVisuals();

    if (this.sel === o && this.objs.includes(o) && !this.hl) {
      this.hl = new THREE.BoxHelper(o.h, 0xfacc15);
      this.scene.add(this.hl);
    }

    this.needsRender = true;
    this.emitMeasureLabels();
    this.emitState();
  }

  public setMeshEditSubMode(mode: MeshEditSubMode): void {
    const me = this.meshEdit;
    if (!me || me.subMode === mode) return;
    me.subMode = mode;
    me.hoveredVert = null;
    me.hoveredEdge = null;
    me.hoveredFace = null;
    this.hoveredMeshEditGizmoKey = null;
    this.refreshMeshEditVisuals(false);
    this.needsRender = true;
    this.emitState();
  }

  public toggleMeshEditXRay(): boolean {
    const me = this.meshEdit;
    if (!me) return false;
    me.xray = !me.xray;
    this.refreshMeshEditVisuals(false);
    this.needsRender = true;
    this.emitState();
    return me.xray;
  }

  public focusMeshEditTarget(): void {
    const me = this.meshEdit;
    if (!me || !this.controls || !this.camera) return;
    const implied = this.getImpliedMeshEditVertices();
    const target = new THREE.Vector3();
    let radius = 1;

    if (implied.length > 0) {
      const box = new THREE.Box3();
      const tmp = new THREE.Vector3();
      for (const vi of implied) {
        const p = me.poly.verts[vi];
        if (!p) continue;
        box.expandByPoint(polyVertToWorld(p, me.tr, tmp));
      }
      if (!box.isEmpty()) {
        box.getCenter(target);
        const size = box.getSize(new THREE.Vector3());
        radius = Math.max(size.length() * 0.5, 0.35);
      }
    } else {
      me.o.h.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(me.o.h);
      if (!box.isEmpty()) {
        box.getCenter(target);
        const size = box.getSize(new THREE.Vector3());
        radius = Math.max(size.length() * 0.5, 0.45);
      }
    }

    const dir = new THREE.Vector3()
      .subVectors(this.camera.position, this.controls.target);
    if (dir.lengthSq() < 1e-6) dir.set(1, 0.8, 1);
    dir.normalize();

    const desiredDist = Math.max(radius * 2.7, 1.35);
    const curDist = this.camera.position.distanceTo(this.controls.target);
    const finalDist = implied.length > 0 ? Math.min(curDist, desiredDist * 1.45) : desiredDist;

    this.controls.target.copy(target);
    this.camera.position.copy(target).addScaledVector(dir, Math.max(finalDist, 0.7));
    this.controls.update();
    this.refreshMeshEditOverlayScales();
    this.needsRender = true;
  }

  public clearMeshEditSelection(): void {
    const me = this.meshEdit;
    if (!me) return;
    me.selectedVerts.clear();
    me.selectedEdges.clear();
    me.selectedFaces.clear();
    this.refreshMeshEditVisuals(false);
    this.needsRender = true;
    this.emitState();
  }

  public selectAllMeshEdit(): void {
    const me = this.meshEdit;
    if (!me) return;
    if (me.subMode === 'vertex') {
      me.selectedVerts.clear();
      me.poly.faces.forEach((f) => f.indices.forEach((vi) => me.selectedVerts.add(vi)));
    } else if (me.subMode === 'edge') {
      me.selectedEdges.clear();
      extractUniquePolyEdges(me.poly).forEach(([u, v]) =>
        me.selectedEdges.add(canonicalEdgeKey(u, v))
      );
    } else {
      me.selectedFaces.clear();
      me.poly.faces.forEach((_, fi) => me.selectedFaces.add(fi));
    }
    this.refreshMeshEditVisuals(false);
    this.needsRender = true;
    this.emitState();
  }

  private getImpliedMeshEditVertices(): number[] {
    const me = this.meshEdit;
    if (!me) return [];
    const set = new Set<number>();
    if (me.subMode === 'vertex') {
      me.selectedVerts.forEach((vi) => {
        if (vi >= 0 && vi < me.poly.verts.length) set.add(vi);
      });
    } else if (me.subMode === 'edge') {
      me.selectedEdges.forEach((key) => {
        const pair = parseEdgeKey(key);
        if (pair) {
          if (pair[0] < me.poly.verts.length) set.add(pair[0]);
          if (pair[1] < me.poly.verts.length) set.add(pair[1]);
        }
      });
    } else {
      me.selectedFaces.forEach((fi) => {
        const f = me.poly.faces[fi];
        if (!f) return;
        f.indices.forEach((vi) => {
          if (vi >= 0 && vi < me.poly.verts.length) set.add(vi);
        });
      });
    }
    return [...set];
  }

  private computeSelectedFacesNormalWorld(): THREE.Vector3 | null {
    const me = this.meshEdit;
    if (!me || me.subMode !== 'face' || me.selectedFaces.size === 0) return null;
    const sum = new THREE.Vector3();
    me.selectedFaces.forEach((fi) => {
      const f = me.poly.faces[fi];
      if (!f || f.indices.length < 3) return;
      sum.add(computeFaceNormal(me.poly.verts, f.indices));
    });
    if (sum.lengthSq() < 0.25) return null;
    return sum.applyQuaternion(me.tr.quat).normalize();
  }

  private pushMeshEditUndoSnapshot(prevPoly: PolyhedronData): void {
    const me = this.meshEdit;
    if (!me) return;
    me.undoStack.push(clonePolyhedron(prevPoly));
    if (me.undoStack.length > 40) me.undoStack.shift();
    me.redoStack = [];
    me.dirty = true;
  }

  private pruneMeshEditSelections(): void {
    const me = this.meshEdit;
    if (!me) return;
    const usedVerts = new Set<number>();
    const validEdges = new Set<string>();
    me.poly.faces.forEach((f) => {
      for (let i = 0; i < f.indices.length; i++) {
        const u = f.indices[i];
        const v = f.indices[(i + 1) % f.indices.length];
        usedVerts.add(u);
        if (u !== v) validEdges.add(canonicalEdgeKey(u, v));
      }
    });
    [...me.selectedVerts].forEach((vi) => {
      if (!usedVerts.has(vi)) me.selectedVerts.delete(vi);
    });
    [...me.selectedEdges].forEach((k) => {
      if (!validEdges.has(k)) me.selectedEdges.delete(k);
    });
    [...me.selectedFaces].forEach((fi) => {
      if (fi < 0 || fi >= me.poly.faces.length) me.selectedFaces.delete(fi);
    });
    me.hoveredVert = null;
    me.hoveredEdge = null;
    me.hoveredFace = null;
  }

  private syncObjectGeometryDuringMeshEdit(writeMeshLib: boolean): void {
    const me = this.meshEdit;
    if (!me) return;
    const o = me.o;
    let offsetLocal: Vec3Tuple;
    let d: { x: number; y: number; z: number };
    let renderPoly: PolyhedronData;

    if (writeMeshLib) {
      const res = polyhedronToObjAndBounds(me.poly);
      offsetLocal = res.offsetLocal;
      d = res.d;
      renderPoly = me.poly;
      const id = `m${++this.meshc}`;
      this.meshLib[id] = { obj: res.objText, mtl: null, texturas: {} };
      o.mesh = id;
    } else {
      const b = computePolyhedronBounds(me.poly);
      offsetLocal = b.offsetLocal;
      d = b.d;
      renderPoly = me.poly;
    }

    const geo = buildBufferGeometryFromPolyhedron(renderPoly, offsetLocal, d);
    const edgeGeo =
      renderPoly.faces.length <= 600
        ? buildPolygonEdgeGeometryFromPolyhedron(renderPoly, offsetLocal, d)
        : null;

    const t = new THREE.Vector3(
      offsetLocal[0],
      offsetLocal[1],
      offsetLocal[2]
    ).applyEuler(me.tr.euler);

    o.tipo = 'Malla';
    o.pts = null;
    o.f0 = null;
    o.exacto = false;
    o.tex = null;
    o.tx = '';
    o.d = { ...d };
    o.base = { ...d };
    o.p = {
      x: +(me.baseP.x + t.x).toFixed(6),
      y: +(me.baseP.y - t.z).toFixed(6),
      z: +(me.baseP.z + t.y).toFixed(6),
    };

    this.replaceObjectInnerMesh(o, geo, 'Malla', undefined, edgeGeo);
    this.syncObjectShadowFlags(o);
    this.paint(o, true);
    this.ap(o);
    this.needsRender = true;
  }

  private refreshMeshEditVisuals(rebuildBase = true): void {
    const me = this.meshEdit;
    if (!me || !this.meshEditGroup) {
      this.clearMeshEditVisuals();
      return;
    }

    me.tr = buildMeshEditTransform(me.baseP, me.o.gi, me.o.inc, me.o.roll || 0);
    const tr = me.tr;
    const grp = this.meshEditGroup;

    // Rebuild full overlay cleanly (lightweight for CAD polyhedra)
    void rebuildBase;
    this.disposeGroupChildren(grp);

    // 1. Invisible raycast pick mesh mapped to poly face indices
    const { geometry: pickGeo, triToFace } = buildEditFacePickGeometry(me.poly, tr);
    const pickMesh = new THREE.Mesh(
      pickGeo,
      new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
    );
    me.pickMesh = pickMesh;
    me.triToFace = triToFace;
    grp.add(pickMesh);

    // 2. All polygon wireframe edges
    const seeThrough = me.xray || me.o.wf;
    const edgeLineColor = this.theme === 'dark' ? 0x94a3b8 : 0x334155;
    const allEdges = new THREE.LineSegments(
      buildEditAllEdgesGeometry(me.poly, tr),
      new THREE.LineBasicMaterial({
        color: edgeLineColor,
        transparent: true,
        opacity: seeThrough ? 0.46 : me.subMode === 'edge' ? 0.92 : 0.65,
        depthTest: !seeThrough,
        depthWrite: !seeThrough,
      })
    );
    allEdges.renderOrder = 935;
    grp.add(allEdges);

    // 3. Hovered & selected face overlays
    if (
      me.subMode === 'face' &&
      me.hoveredFace !== null &&
      !me.selectedFaces.has(me.hoveredFace)
    ) {
      const hoverFaceMesh = new THREE.Mesh(
        buildEditFacesOverlayGeometry(me.poly, [me.hoveredFace], tr, 0.0022),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      hoverFaceMesh.renderOrder = 937;
      grp.add(hoverFaceMesh);
    }
    if (me.selectedFaces.size > 0) {
      const selFaceMesh = new THREE.Mesh(
        buildEditFacesOverlayGeometry(me.poly, me.selectedFaces, tr, 0.0028),
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.36,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      selFaceMesh.renderOrder = 938;
      grp.add(selFaceMesh);
    }

    // 4. Hovered & selected edges
    if (
      me.subMode === 'edge' &&
      me.hoveredEdge &&
      !me.selectedEdges.has(me.hoveredEdge)
    ) {
      const hoverEdgeLine = new THREE.LineSegments(
        buildEditEdgeSubsetGeometry(me.poly, [me.hoveredEdge], tr),
        new THREE.LineBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.98,
          depthTest: false,
          depthWrite: false,
        })
      );
      hoverEdgeLine.renderOrder = 940;
      grp.add(hoverEdgeLine);
    }
    if (me.selectedEdges.size > 0) {
      const selEdgeLine = new THREE.LineSegments(
        buildEditEdgeSubsetGeometry(me.poly, me.selectedEdges, tr),
        new THREE.LineBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 1,
          depthTest: false,
          depthWrite: false,
        })
      );
      selEdgeLine.renderOrder = 941;
      grp.add(selEdgeLine);
    }

    // 5. Vertex instanced spheres (used vertices)
    const usedSet = new Set<number>();
    me.poly.faces.forEach((f) => f.indices.forEach((vi) => usedSet.add(vi)));
    const vertIndices = [...usedSet];
    me.vertIndices = vertIndices;
    me.vertInstanced = null;
    me.selVertInstanced = null;
    me.selVertIndices = [];

    if (vertIndices.length > 0) {
      const sphereGeo = new THREE.SphereGeometry(1, 14, 10);
      const vertMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        depthTest: !seeThrough,
        depthWrite: !seeThrough,
      });
      const inst = new THREE.InstancedMesh(sphereGeo, vertMat, vertIndices.length);
      inst.frustumCulled = false;
      inst.renderOrder = 942;
      const col = new THREE.Color();
      const baseHex =
        me.subMode === 'vertex'
          ? this.theme === 'dark'
            ? 0xe2e8f0
            : 0x1e293b
          : 0x64748b;
      vertIndices.forEach((vi, i) => {
        const isSel = me.subMode === 'vertex' && me.selectedVerts.has(vi);
        const isHov = me.subMode === 'vertex' && me.hoveredVert === vi;
        col.setHex(isSel ? 0xf59e0b : isHov ? 0x38bdf8 : baseHex);
        inst.setColorAt(i, col);
      });
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      me.vertInstanced = inst;
      grp.add(inst);
    }

    // Overlay selected/hovered vertices with depthTest: false so active nodes stay visible when orbiting
    const highlightVerts = new Set<number>();
    if (me.subMode === 'vertex') {
      me.selectedVerts.forEach((vi) => highlightVerts.add(vi));
      if (me.hoveredVert !== null) highlightVerts.add(me.hoveredVert);
    }
    const selVertList = [...highlightVerts].filter(
      (vi) => vi >= 0 && vi < me.poly.verts.length
    );
    if (selVertList.length > 0) {
      const hiGeo = new THREE.SphereGeometry(1, 14, 10);
      const hiMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        depthTest: false,
        depthWrite: false,
      });
      const hiInst = new THREE.InstancedMesh(hiGeo, hiMat, selVertList.length);
      hiInst.frustumCulled = false;
      hiInst.renderOrder = 944;
      const col = new THREE.Color();
      selVertList.forEach((vi, i) => {
        const isSel = me.selectedVerts.has(vi);
        col.setHex(isSel ? 0xf59e0b : 0x38bdf8);
        hiInst.setColorAt(i, col);
      });
      if (hiInst.instanceColor) hiInst.instanceColor.needsUpdate = true;
      me.selVertInstanced = hiInst;
      me.selVertIndices = selVertList;
      grp.add(hiInst);
    }

    grp.visible = true;
    this.refreshMeshEditOverlayScales();
    this.refreshMeshEditGizmo();
  }

  private refreshMeshEditOverlayScales(): void {
    const me = this.meshEdit;
    if (!me || !this.camera) return;
    const tmp = new THREE.Vector3();
    const dummy = new THREE.Object3D();

    if (me.vertInstanced) {
      const inst = me.vertInstanced;
      me.vertIndices.forEach((vi, i) => {
        const p = me.poly.verts[vi];
        if (!p) return;
        polyVertToWorld(p, me.tr, tmp);
        const dist = Math.max(0.05, this.camera.position.distanceTo(tmp));
        const isSel = me.subMode === 'vertex' && me.selectedVerts.has(vi);
        const isHov = me.subMode === 'vertex' && me.hoveredVert === vi;
        const mult = isSel || isHov ? 1.4 : me.subMode === 'vertex' ? 1.0 : 0.45;
        const r = clamp(dist * 0.011, 0.008, 0.25) * mult;
        dummy.position.copy(tmp);
        dummy.scale.setScalar(r);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
    }

    if (me.selVertInstanced) {
      const inst = me.selVertInstanced;
      me.selVertIndices.forEach((vi, i) => {
        const p = me.poly.verts[vi];
        if (!p) return;
        polyVertToWorld(p, me.tr, tmp);
        const dist = Math.max(0.05, this.camera.position.distanceTo(tmp));
        const isSel = me.selectedVerts.has(vi);
        const r = clamp(dist * 0.011, 0.008, 0.25) * (isSel ? 1.48 : 1.32);
        dummy.position.copy(tmp);
        dummy.scale.setScalar(r);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
    }

    if (this.meshEditGizmoGroup && this.meshEditGizmoGroup.visible) {
      const sc =
        computeScreenGizmoScale(
          this.camera.position,
          this.meshEditGizmoGroup.position,
          false
        ) * 0.86;
      this.meshEditGizmoGroup.scale.setScalar(sc);
    }
  }

  private refreshMeshEditGizmo(): void {
    const me = this.meshEdit;
    if (!me || !this.meshEditGizmoGroup) {
      if (this.meshEditGizmoGroup) this.meshEditGizmoGroup.visible = false;
      return;
    }
    const implied = this.getImpliedMeshEditVertices();
    if (!implied.length) {
      this.meshEditGizmoGroup.visible = false;
      return;
    }
    const centerW = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    for (const vi of implied) {
      const p = me.poly.verts[vi];
      if (p) centerW.add(polyVertToWorld(p, me.tr, tmp));
    }
    centerW.divideScalar(implied.length);

    const faceNormalW = this.computeSelectedFacesNormalWorld();
    const sig = faceNormalW
      ? `N:${faceNormalW.x.toFixed(3)},${faceNormalW.y.toFixed(3)},${faceNormalW.z.toFixed(3)}`
      : 'noN';
    if (sig !== this.meshEditGizmoSig || !this.meshEditGizmoHandles.length) {
      this.meshEditGizmoHandles = buildMeshEditGizmo(
        this.meshEditGizmoGroup,
        faceNormalW
      );
      this.meshEditGizmoSig = sig;
    }

    this.meshEditGizmoGroup.position.copy(centerW);
    const sc =
      computeScreenGizmoScale(this.camera.position, centerW, false) * 0.86;
    this.meshEditGizmoGroup.scale.setScalar(sc);
    this.meshEditGizmoGroup.visible = true;
    this.refreshMeshEditGizmoAppearance();
  }

  private refreshMeshEditGizmoAppearance(): void {
    const activeKey = this.meshEditDrag
      ? this.meshEditDrag.key
      : this.hoveredMeshEditGizmoKey;
    for (const h of this.meshEditGizmoHandles) {
      const isHi = activeKey === h.key;
      const isDim = !!this.meshEditDrag && !isHi;
      const color = isHi ? h.hoverColor : h.baseColor;
      const opacity = isDim ? 0.2 : isHi ? Math.min(1, h.baseOpacity + 0.35) : h.baseOpacity;
      for (const mat of h.materials) {
        mat.color.setHex(color);
        mat.opacity = opacity;
      }
    }
  }

  private pickMeshEditGizmoHandle(e: PointerEvent): MeshEditGizmoHandle | null {
    if (
      !this.meshEdit ||
      !this.meshEditGizmoGroup ||
      !this.meshEditGizmoGroup.visible ||
      !this.meshEditGizmoHandles.length
    ) {
      return null;
    }
    this.camera.updateMatrixWorld(true);
    this.meshEditGizmoGroup.updateMatrixWorld(true);
    this.ptr(e);
    const colliders = this.meshEditGizmoHandles.map((h) => h.collider);
    const hits = this.ray.intersectObjects(colliders, false);
    if (!hits.length) return null;
    const first = hits[0];
    return (
      this.meshEditGizmoHandles.find((h) => h.collider === first.object) || null
    );
  }

  private handleMeshEditPointerMove(e: PointerEvent): void {
    const me = this.meshEdit;
    if (!me || !this.renderer) return;

    const hitGizmo = this.pickMeshEditGizmoHandle(e);
    const nextGKey = hitGizmo ? hitGizmo.key : null;
    if (this.hoveredMeshEditGizmoKey !== nextGKey) {
      this.hoveredMeshEditGizmoKey = nextGKey;
      this.refreshMeshEditGizmoAppearance();
      this.needsRender = true;
    }
    if (hitGizmo) {
      this.renderer.domElement.style.cursor = 'grab';
      if (me.hoveredVert !== null || me.hoveredEdge !== null || me.hoveredFace !== null) {
        me.hoveredVert = null;
        me.hoveredEdge = null;
        me.hoveredFace = null;
        this.refreshMeshEditVisuals(false);
        this.emitState();
      }
      return;
    }

    this.ptr(e);
    const rect = this.renderer.domElement.getBoundingClientRect();
    let frontHit: THREE.Intersection | null = null;
    if (me.pickMesh) {
      me.pickMesh.updateMatrixWorld(true);
      const hits = this.ray.intersectObject(me.pickMesh, false);
      if (hits.length) frontHit = hits[0];
    }
    const maxCamDist =
      !(me.xray || me.o.wf) && frontHit
        ? frontHit.distance + Math.max(0.05, frontHit.distance * 0.03)
        : null;

    let nextVert: number | null = null;
    let nextEdge: string | null = null;
    let nextFace: number | null = null;

    if (me.subMode === 'vertex') {
      nextVert = pickMeshEditVertexScreen(
        e.clientX,
        e.clientY,
        rect,
        this.camera,
        me.poly,
        me.tr,
        maxCamDist
      );
    } else if (me.subMode === 'edge') {
      const hitE = pickMeshEditEdgeScreen(
        e.clientX,
        e.clientY,
        rect,
        this.camera,
        me.poly,
        me.tr,
        maxCamDist
      );
      nextEdge = hitE ? hitE.key : null;
    } else if (frontHit && typeof frontHit.faceIndex === 'number') {
      const fi = me.triToFace[frontHit.faceIndex];
      if (fi !== undefined && fi >= 0 && fi < me.poly.faces.length) {
        nextFace = fi;
      }
    }

    this.renderer.domElement.style.cursor =
      nextVert !== null || nextEdge !== null || nextFace !== null ? 'pointer' : '';

    if (
      me.hoveredVert !== nextVert ||
      me.hoveredEdge !== nextEdge ||
      me.hoveredFace !== nextFace
    ) {
      me.hoveredVert = nextVert;
      me.hoveredEdge = nextEdge;
      me.hoveredFace = nextFace;
      this.refreshMeshEditVisuals(false);
      this.needsRender = true;
      this.emitState();
    }
  }

  private handleMeshEditClickSelect(e: PointerEvent, additive: boolean): void {
    const me = this.meshEdit;
    if (!me || !this.renderer) return;

    this.ptr(e);
    const rect = this.renderer.domElement.getBoundingClientRect();
    let frontHit: THREE.Intersection | null = null;
    if (me.pickMesh) {
      me.pickMesh.updateMatrixWorld(true);
      const hits = this.ray.intersectObject(me.pickMesh, false);
      if (hits.length) frontHit = hits[0];
    }
    const maxCamDist =
      !(me.xray || me.o.wf) && frontHit
        ? frontHit.distance + Math.max(0.05, frontHit.distance * 0.03)
        : null;

    if (me.subMode === 'vertex') {
      const vi = pickMeshEditVertexScreen(
        e.clientX,
        e.clientY,
        rect,
        this.camera,
        me.poly,
        me.tr,
        maxCamDist
      );
      if (vi === null) {
        if (!additive && me.selectedVerts.size) {
          me.selectedVerts.clear();
          this.refreshMeshEditVisuals(false);
          this.emitState();
        }
        return;
      }
      if (additive) {
        if (me.selectedVerts.has(vi)) me.selectedVerts.delete(vi);
        else me.selectedVerts.add(vi);
      } else {
        me.selectedVerts.clear();
        me.selectedVerts.add(vi);
      }
    } else if (me.subMode === 'edge') {
      const edgeHit = pickMeshEditEdgeScreen(
        e.clientX,
        e.clientY,
        rect,
        this.camera,
        me.poly,
        me.tr,
        maxCamDist
      );
      if (!edgeHit) {
        if (!additive && me.selectedEdges.size) {
          me.selectedEdges.clear();
          this.refreshMeshEditVisuals(false);
          this.emitState();
        }
        return;
      }
      if (additive) {
        if (me.selectedEdges.has(edgeHit.key)) me.selectedEdges.delete(edgeHit.key);
        else me.selectedEdges.add(edgeHit.key);
      } else {
        me.selectedEdges.clear();
        me.selectedEdges.add(edgeHit.key);
      }
    } else {
      const fi =
        frontHit && typeof frontHit.faceIndex === 'number'
          ? me.triToFace[frontHit.faceIndex]
          : undefined;
      if (fi === undefined || fi < 0 || fi >= me.poly.faces.length) {
        if (!additive && me.selectedFaces.size) {
          me.selectedFaces.clear();
          this.refreshMeshEditVisuals(false);
          this.emitState();
        }
        return;
      }
      if (additive) {
        if (me.selectedFaces.has(fi)) me.selectedFaces.delete(fi);
        else me.selectedFaces.add(fi);
      } else {
        me.selectedFaces.clear();
        me.selectedFaces.add(fi);
      }
    }

    this.refreshMeshEditVisuals(false);
    this.needsRender = true;
    this.emitState();
  }

  private startMeshEditGizmoDrag(
    e: PointerEvent,
    hit: MeshEditGizmoHandle
  ): void {
    const me = this.meshEdit;
    if (!me || !this.meshEditGizmoGroup) return;
    const targetVertIndices = this.getImpliedMeshEditVertices();
    if (!targetVertIndices.length) return;

    this.ptr(e);
    const pivotStartW = this.meshEditGizmoGroup.position.clone();
    const gizmoScaleAtStart = computeScreenGizmoScale(
      this.camera.position,
      pivotStartW,
      false
    );

    let axisWorld = new THREE.Vector3(1, 0, 0);
    let planeNormalW = new THREE.Vector3(0, 1, 0);
    if (hit.axis === 'x' || hit.axis === 'y' || hit.axis === 'z') {
      axisWorld = getGizmoAxisWorld(hit.axis);
    } else if (hit.axis === 'normal') {
      axisWorld =
        this.computeSelectedFacesNormalWorld() || new THREE.Vector3(0, 1, 0);
    } else if (hit.axis === 'xy') {
      planeNormalW.set(0, 1, 0);
    } else if (hit.axis === 'xz') {
      planeNormalW.set(0, 0, -1);
    } else if (hit.axis === 'yz') {
      planeNormalW.set(1, 0, 0);
    } else if (hit.axis === 'view') {
      this.camera.getWorldDirection(planeNormalW).normalize();
    }

    const t0 = projectRayOntoAxisLine(
      this.ray.ray.origin,
      this.ray.ray.direction,
      pivotStartW,
      axisWorld,
      0
    );

    let planeStartHitW: THREE.Vector3 | null = null;
    if (
      hit.axis === 'xy' ||
      hit.axis === 'xz' ||
      hit.axis === 'yz' ||
      hit.axis === 'view'
    ) {
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(
        planeNormalW,
        pivotStartW
      );
      const hitPt = new THREE.Vector3();
      if (this.ray.ray.intersectPlane(plane, hitPt)) {
        planeStartHitW = hitPt;
      } else {
        planeStartHitW = pivotStartW.clone();
      }
    }

    this.meshEditDrag = {
      pointerId: e.pointerId,
      axis: hit.axis,
      key: hit.key,
      pivotStartW,
      axisWorld,
      planeNormalW,
      planeStartHitW,
      t0,
      lastT: t0,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPoly: clonePolyhedron(me.poly),
      startVerts: me.poly.verts.map((v) => [...v] as Vec3Tuple),
      targetVertIndices,
      gizmoScaleAtStart,
      moved: false,
    };

    this.hoveredMeshEditGizmoKey = hit.key;
    this.refreshMeshEditGizmoAppearance();
    if (
      hit.axis === 'x' ||
      hit.axis === 'y' ||
      hit.axis === 'z'
    ) {
      this.updateGizmoGuide('translate', hit.axis, pivotStartW, gizmoScaleAtStart, 0);
    }
    this.controls.enabled = false;
    if (this.renderer) this.renderer.domElement.style.cursor = 'grabbing';
    this.needsRender = true;
  }

  private handleMeshEditDragMove(e: PointerEvent): void {
    const me = this.meshEdit;
    const md = this.meshEditDrag;
    if (!me || !md) return;

    const mv = Math.hypot(e.clientX - md.startClientX, e.clientY - md.startClientY);
    if (mv > 2) md.moved = true;

    this.ptr(e);
    const unit = this.measureUnit;
    const worldDelta = new THREE.Vector3();

    if (
      md.axis === 'x' ||
      md.axis === 'y' ||
      md.axis === 'z' ||
      md.axis === 'normal'
    ) {
      const tNow = projectRayOntoAxisLine(
        this.ray.ray.origin,
        this.ray.ray.direction,
        md.pivotStartW,
        md.axisWorld,
        md.lastT
      );
      md.lastT = tNow;
      const rawDelta = tNow - md.t0;
      const delta =
        this.paso && !e.altKey
          ? Math.round(rawDelta / this.paso) * this.paso
          : rawDelta;
      worldDelta.copy(md.axisWorld).multiplyScalar(delta);
      const sign = delta >= 0 ? '+' : '-';
      const lbl = md.axis === 'normal' ? 'Normal' : md.axis.toUpperCase();
      this.showGizmoTag(
        e,
        `${lbl}: ${sign}${formatoDistancia(Math.abs(delta), unit)}`
      );
    } else if (md.planeStartHitW) {
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(
        md.planeNormalW,
        md.pivotStartW
      );
      const hitPt = new THREE.Vector3();
      if (this.ray.ray.intersectPlane(plane, hitPt)) {
        worldDelta.subVectors(hitPt, md.planeStartHitW);
        if (this.paso && !e.altKey && md.axis !== 'view') {
          const ud = worldVecToUser(worldDelta);
          const sn = (v: number) => Math.round(v / this.paso) * this.paso;
          const sx = md.axis === 'xy' || md.axis === 'xz' ? sn(ud.x) : 0;
          const sy = md.axis === 'xy' || md.axis === 'yz' ? sn(ud.y) : 0;
          const sz = md.axis === 'xz' || md.axis === 'yz' ? sn(ud.z) : 0;
          worldDelta.set(sx, sz, -sy);
        }
      }
      const ud = worldVecToUser(worldDelta);
      this.showGizmoTag(
        e,
        `Δ(${ud.x >= 0 ? '+' : ''}${fmt(ud.x, 2)}, ${ud.y >= 0 ? '+' : ''}${fmt(
          ud.y,
          2
        )}, ${ud.z >= 0 ? '+' : ''}${fmt(ud.z, 2)}) m`
      );
    }

    const localDelta = worldDelta.clone().applyQuaternion(me.tr.invQuat);
    for (const vi of md.targetVertIndices) {
      const sv = md.startVerts[vi];
      if (!sv) continue;
      me.poly.verts[vi] = [
        +(sv[0] + localDelta.x).toFixed(6),
        +(sv[1] + localDelta.y).toFixed(6),
        +(sv[2] + localDelta.z).toFixed(6),
      ];
    }

    me.dragDelta = worldVecToUser(worldDelta);
    this.syncObjectGeometryDuringMeshEdit(false);
    this.refreshMeshEditVisuals(true);
    this.emitState();
  }

  private finishMeshEditGizmoDrag(): void {
    const me = this.meshEdit;
    const md = this.meshEditDrag;
    if (!md) return;
    const wasMoved = md.moved;
    this.meshEditDrag = null;
    this.clearGizmoGuideGroup();
    this.hoveredMeshEditGizmoKey = null;
    this.refreshMeshEditGizmoAppearance();
    this.callbacks.onPlacementTagChange({ visible: false, x: 0, y: 0, text: '' });
    if (this.renderer) this.renderer.domElement.style.cursor = '';
    if (this.controls) this.controls.enabled = this.M === 'o';

    if (me) {
      me.dragDelta = null;
      if (wasMoved) {
        this.pushMeshEditUndoSnapshot(md.startPoly);
        this.syncObjectGeometryDuringMeshEdit(true);
        this.refreshMeshEditVisuals(true);
        this.dirty = true;
        this.planAutoSave();
      }
    }
    this.emitState();
  }

  private cancelMeshEditGizmoDrag(): void {
    const me = this.meshEdit;
    const md = this.meshEditDrag;
    if (!md) return;
    this.meshEditDrag = null;
    this.clearGizmoGuideGroup();
    this.hoveredMeshEditGizmoKey = null;
    this.callbacks.onPlacementTagChange({ visible: false, x: 0, y: 0, text: '' });
    if (this.renderer) this.renderer.domElement.style.cursor = '';
    if (this.controls) this.controls.enabled = this.M === 'o';
    if (me) {
      me.dragDelta = null;
      me.poly = clonePolyhedron(md.startPoly);
      this.syncObjectGeometryDuringMeshEdit(false);
      this.refreshMeshEditVisuals(true);
    }
    this.emitState();
  }

  public setSelectedMeshVertexCoord(axis: keyof Vec3, val: number): boolean {
    const me = this.meshEdit;
    if (!me || !Number.isFinite(val)) return false;
    const implied = this.getImpliedMeshEditVertices();
    if (!implied.length) return false;

    const prevPoly = clonePolyhedron(me.poly);
    const tmp = new THREE.Vector3();
    let curAvg = 0;
    for (const vi of implied) {
      const p = me.poly.verts[vi];
      if (!p) continue;
      polyVertToWorld(p, me.tr, tmp);
      const u = worldVecToUser(tmp);
      curAvg += u[axis];
    }
    curAvg /= implied.length;
    const delta = val - curAvg;
    if (Math.abs(delta) < 1e-6) return false;

    const worldDelta = new THREE.Vector3(
      axis === 'x' ? delta : 0,
      axis === 'z' ? delta : 0,
      axis === 'y' ? -delta : 0
    );
    const localDelta = worldDelta.applyQuaternion(me.tr.invQuat);
    for (const vi of implied) {
      const p = me.poly.verts[vi];
      if (!p) continue;
      me.poly.verts[vi] = [
        +(p[0] + localDelta.x).toFixed(6),
        +(p[1] + localDelta.y).toFixed(6),
        +(p[2] + localDelta.z).toFixed(6),
      ];
    }

    this.pushMeshEditUndoSnapshot(prevPoly);
    this.syncObjectGeometryDuringMeshEdit(true);
    this.refreshMeshEditVisuals(true);
    this.dirty = true;
    this.planAutoSave();
    this.emitState();
    return true;
  }

  public subdivideMeshEditSelection(cuts = 1): boolean {
    const me = this.meshEdit;
    if (!me) return false;
    const prevPoly = clonePolyhedron(me.poly);

    if (me.subMode === 'edge') {
      if (me.selectedEdges.size === 0) {
        this.callbacks.onToast('info', 'Seleccioná una o más aristas para dividirlas.');
        return false;
      }
      const { poly: nextPoly, newVertIds } = subdividePolyhedronEdges(
        me.poly,
        me.selectedEdges,
        cuts
      );
      if (!newVertIds.length) return false;
      this.pushMeshEditUndoSnapshot(prevPoly);
      me.poly = nextPoly;
      me.selectedEdges.clear();
      me.selectedVerts = new Set(newVertIds);
      me.subMode = 'vertex';
      this.pruneMeshEditSelections();
      this.syncObjectGeometryDuringMeshEdit(true);
      this.refreshMeshEditVisuals(true);
      this.dirty = true;
      this.planAutoSave();
      this.emitState();
      this.callbacks.onToast(
        'success',
        `Se ${newVertIds.length === 1 ? 'creó 1 nodo' : `crearon ${newVertIds.length} nodos`} en el punto medio. Ya podés moverlo con las flechas.`
      );
      return true;
    }

    if (me.subMode === 'vertex') {
      // Split edges connecting pairs of selected vertices
      if (me.selectedVerts.size < 2) {
        this.callbacks.onToast(
          'info',
          'Seleccioná al menos 2 vértices de una misma arista, o cambiá a Aristas / Caras.'
        );
        return false;
      }
      const matchingEdges = extractUniquePolyEdges(me.poly)
        .filter(([u, v]) => me.selectedVerts.has(u) && me.selectedVerts.has(v))
        .map(([u, v]) => canonicalEdgeKey(u, v));
      if (!matchingEdges.length) {
        this.callbacks.onToast(
          'info',
          'Los vértices elegidos no comparten una arista directa.'
        );
        return false;
      }
      const { poly: nextPoly, newVertIds } = subdividePolyhedronEdges(
        me.poly,
        matchingEdges,
        cuts
      );
      if (!newVertIds.length) return false;
      this.pushMeshEditUndoSnapshot(prevPoly);
      me.poly = nextPoly;
      me.selectedVerts = new Set(newVertIds);
      this.pruneMeshEditSelections();
      this.syncObjectGeometryDuringMeshEdit(true);
      this.refreshMeshEditVisuals(true);
      this.dirty = true;
      this.planAutoSave();
      this.emitState();
      this.callbacks.onToast(
        'success',
        `Arista dividida: ${newVertIds.length} ${newVertIds.length === 1 ? 'nodo nuevo' : 'nodos nuevos'}.`
      );
      return true;
    }

    // Face mode
    const faceTargets: number[] | 'all' =
      me.selectedFaces.size > 0 ? [...me.selectedFaces] : 'all';
    const nextPoly = subdividePolyhedronFaces(me.poly, faceTargets, cuts);
    if (nextPoly.faces.length === me.poly.faces.length) return false;

    this.pushMeshEditUndoSnapshot(prevPoly);
    me.poly = nextPoly;
    me.selectedFaces.clear();
    this.pruneMeshEditSelections();
    this.syncObjectGeometryDuringMeshEdit(true);
    this.refreshMeshEditVisuals(true);
    this.dirty = true;
    this.planAutoSave();
    this.emitState();
    this.callbacks.onToast(
      'success',
      `Subdivisión lista: ahora tiene ${nextPoly.faces.length} caras y ${nextPoly.verts.length} vértices.`
    );
    return true;
  }

  public dissolveMeshEditVertices(): boolean {
    const me = this.meshEdit;
    if (!me) return false;
    const targets =
      me.subMode === 'vertex'
        ? [...me.selectedVerts]
        : me.subMode === 'edge'
        ? this.getImpliedMeshEditVertices()
        : [];
    if (!targets.length) {
      this.callbacks.onToast('info', 'Seleccioná al menos un nodo para quitar.');
      return false;
    }
    const res = dissolvePolyhedronVertices(me.poly, targets);
    if (!res.poly) {
      this.callbacks.onToast(
        'warning',
        res.reason || 'No se pudieron disolver esos nodos sin deformar el sólido.'
      );
      return false;
    }
    this.pushMeshEditUndoSnapshot(me.poly);
    me.poly = res.poly;
    me.selectedVerts.clear();
    me.selectedEdges.clear();
    me.selectedFaces.clear();
    this.pruneMeshEditSelections();
    this.syncObjectGeometryDuringMeshEdit(true);
    this.refreshMeshEditVisuals(true);
    this.dirty = true;
    this.planAutoSave();
    this.emitState();
    this.callbacks.onToast('success', 'Nodos eliminados manteniendo el volumen cerrado.');
    return true;
  }

  public mergeCoplanarMeshEditFaces(): boolean {
    const me = this.meshEdit;
    if (!me) return false;
    const merged = mergeCoplanarFacePolygons(me.poly);
    if (merged.faces.length >= me.poly.faces.length) {
      this.callbacks.onToast('info', 'No hay caras coplanares contiguas para unir.');
      return false;
    }
    this.pushMeshEditUndoSnapshot(me.poly);
    me.poly = merged;
    me.selectedFaces.clear();
    me.selectedEdges.clear();
    this.pruneMeshEditSelections();
    this.syncObjectGeometryDuringMeshEdit(true);
    this.refreshMeshEditVisuals(true);
    this.dirty = true;
    this.planAutoSave();
    this.emitState();
    this.callbacks.onToast(
      'success',
      `Caras unidas: ahora tiene ${merged.faces.length} caras limpias.`
    );
    return true;
  }

  public pushMeshEditFaces(offsetMeters: number): boolean {
    const me = this.meshEdit;
    if (!me || !Number.isFinite(offsetMeters) || Math.abs(offsetMeters) < 1e-6) {
      return false;
    }
    if (me.subMode !== 'face' || me.selectedFaces.size === 0) {
      this.callbacks.onToast('info', 'Seleccioná una o más caras para moverlas sobre su normal.');
      return false;
    }
    const normalW = this.computeSelectedFacesNormalWorld();
    if (!normalW) {
      this.callbacks.onToast(
        'warning',
        'Las caras seleccionadas apuntan en direcciones opuestas.'
      );
      return false;
    }
    const implied = this.getImpliedMeshEditVertices();
    if (!implied.length) return false;

    const prevPoly = clonePolyhedron(me.poly);
    const localDelta = normalW
      .clone()
      .multiplyScalar(offsetMeters)
      .applyQuaternion(me.tr.invQuat);

    for (const vi of implied) {
      const p = me.poly.verts[vi];
      if (!p) continue;
      me.poly.verts[vi] = [
        +(p[0] + localDelta.x).toFixed(6),
        +(p[1] + localDelta.y).toFixed(6),
        +(p[2] + localDelta.z).toFixed(6),
      ];
    }

    this.pushMeshEditUndoSnapshot(prevPoly);
    this.syncObjectGeometryDuringMeshEdit(true);
    this.refreshMeshEditVisuals(true);
    this.dirty = true;
    this.planAutoSave();
    this.emitState();
    return true;
  }

  private buildMeshEditStateView(): MeshEditStateView | null {
    const me = this.meshEdit;
    if (!me) return null;

    const edges = extractUniquePolyEdges(me.poly);
    const usedVerts = new Set<number>();
    me.poly.faces.forEach((f) => f.indices.forEach((vi) => usedVerts.add(vi)));

    let selectedVertexCoord: Vec3 | null = null;
    const implied = this.getImpliedMeshEditVertices();
    if (implied.length > 0) {
      const avg = new THREE.Vector3();
      const tmp = new THREE.Vector3();
      let cnt = 0;
      for (const vi of implied) {
        const p = me.poly.verts[vi];
        if (!p) continue;
        avg.add(polyVertToWorld(p, me.tr, tmp));
        cnt++;
      }
      if (cnt > 0) {
        avg.divideScalar(cnt);
        selectedVertexCoord = worldVecToUser(avg);
      }
    }

    let hoveredInfo: MeshEditStateView['hoveredInfo'] = null;
    if (me.subMode === 'vertex' && me.hoveredVert !== null) {
      const p = me.poly.verts[me.hoveredVert];
      if (p) {
        const u = worldVecToUser(polyVertToWorld(p, me.tr));
        hoveredInfo = {
          kind: 'vertex',
          label: `Nodo #${me.hoveredVert + 1} (${fmt(u.x, 2)}, ${fmt(u.y, 2)}, ${fmt(u.z, 2)})`,
        };
      }
    } else if (me.subMode === 'edge' && me.hoveredEdge) {
      const pair = parseEdgeKey(me.hoveredEdge);
      if (pair) {
        const pa = me.poly.verts[pair[0]];
        const pb = me.poly.verts[pair[1]];
        if (pa && pb) {
          const len = Math.hypot(
            pb[0] - pa[0],
            pb[1] - pa[1],
            pb[2] - pa[2]
          );
          hoveredInfo = {
            kind: 'edge',
            label: `Arista · ${formatoDistancia(len, this.measureUnit)}`,
          };
        }
      }
    } else if (me.subMode === 'face' && me.hoveredFace !== null) {
      const f = me.poly.faces[me.hoveredFace];
      if (f) {
        const area = computePolyFaceArea3D(me.poly, me.hoveredFace);
        hoveredInfo = {
          kind: 'face',
          label: `${f.label || `Cara #${me.hoveredFace + 1}`} · ${fmt(area, 2)} m²`,
        };
      }
    }

    let activeMetricLabel: string | null = null;
    if (me.subMode === 'vertex' && me.selectedVerts.size > 0) {
      if (me.selectedVerts.size === 1 && selectedVertexCoord) {
        activeMetricLabel = `Nodo (${fmt(selectedVertexCoord.x, 2)}, ${fmt(
          selectedVertexCoord.y,
          2
        )}, ${fmt(selectedVertexCoord.z, 2)}) m`;
      } else if (me.selectedVerts.size === 2) {
        const [a, b] = [...me.selectedVerts];
        const pa = me.poly.verts[a];
        const pb = me.poly.verts[b];
        if (pa && pb) {
          const dist = Math.hypot(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]);
          activeMetricLabel = `2 nodos · dist. ${formatoDistancia(dist, this.measureUnit)}`;
        }
      } else {
        activeMetricLabel = `${me.selectedVerts.size} nodos seleccionados`;
      }
    } else if (me.subMode === 'edge' && me.selectedEdges.size > 0) {
      let totalLen = 0;
      me.selectedEdges.forEach((key) => {
        const pair = parseEdgeKey(key);
        if (!pair) return;
        const pa = me.poly.verts[pair[0]];
        const pb = me.poly.verts[pair[1]];
        if (pa && pb) {
          totalLen += Math.hypot(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]);
        }
      });
      activeMetricLabel =
        me.selectedEdges.size === 1
          ? `Arista: ${formatoDistancia(totalLen, this.measureUnit)}`
          : `${me.selectedEdges.size} aristas · Σ ${formatoDistancia(
              totalLen,
              this.measureUnit
            )}`;
    } else if (me.subMode === 'face' && me.selectedFaces.size > 0) {
      let totalArea = 0;
      me.selectedFaces.forEach((fi) => {
        totalArea += computePolyFaceArea3D(me.poly, fi);
      });
      activeMetricLabel =
        me.selectedFaces.size === 1
          ? `Cara: ${fmt(totalArea, 2)} m²`
          : `${me.selectedFaces.size} caras · ${fmt(totalArea, 2)} m²`;
    }

    return {
      active: true,
      uid: me.uid,
      objectName: me.o.nombre,
      subMode: me.subMode,
      selectedVertices: [...me.selectedVerts],
      selectedEdges: [...me.selectedEdges],
      selectedFaces: [...me.selectedFaces],
      hoveredInfo,
      vertexCount: usedVerts.size,
      edgeCount: edges.length,
      faceCount: me.poly.faces.length,
      selectedVertexCoord,
      canDissolve:
        me.subMode === 'vertex' &&
        me.selectedVerts.size > 0 &&
        usedVerts.size - me.selectedVerts.size >= 4,
      canMergeCoplanar: me.poly.faces.length > 4,
      canUndoEdit: me.undoStack.length > 0,
      canRedoEdit: me.redoStack.length > 0,
      dirty: me.dirty,
      xray: me.xray,
      activeMetricLabel,
      dragDelta: me.dragDelta ? { ...me.dragDelta } : null,
    };
  }

  private buildLocalPolyTransform(
    o: SceneObject,
    baseP: Vec3,
    polyLocal: [number, number][],
    minDim: number
  ): { pts: [number, number][]; p: Vec3; d: Vec3 } {
    const xs = polyLocal.map((a) => a[0]);
    const ys = polyLocal.map((a) => a[1]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.min(...ys);
    const y1 = Math.max(...ys);
    const w = Math.max(x1 - x0, minDim);
    const h = Math.max(y1 - y0, minDim);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const pts: [number, number][] = polyLocal.map((a) => [
      (a[0] - cx) / w,
      (a[1] - cy) / h,
    ]);
    const t = new THREE.Vector3(cx, 0, -cy).applyEuler(
      new THREE.Euler(
        (o.inc * Math.PI) / 180,
        (o.gi * Math.PI) / 180,
        ((o.roll || 0) * Math.PI) / 180,
        'YXZ'
      )
    );
    return {
      pts,
      p: {
        x: +(baseP.x + t.x).toFixed(6),
        y: +(baseP.y - t.z).toFixed(6),
        z: +(baseP.z + t.y).toFixed(6),
      },
      d: { x: w, y: h, z: o.d.z },
    };
  }

  public splitPolygonObject(
    uid: number,
    baseP: Vec3,
    polygonsLocal: [number, number][][],
    opts?: { distinctColors?: boolean }
  ): number[] {
    const o = this.getObjectByUid(uid);
    if (!o || this.bl(o) || polygonsLocal.length < 2) return [];
    const minDim = this.workspaceMode === '2d' ? 0.0005 : 0.001;
    const isSolid =
      o.tipo === 'Extruido' ||
      o.tipo === 'Cubo' ||
      o.tipo === 'Prisma triangular' ||
      o.tipo === 'Cilindro';
    const childTipo: ShapeType = isSolid ? 'Extruido' : 'Rectángulo';
    const childSg = isSolid ? o.sg || 1 : 1;
    const solidBaseF0: ShapeType =
      o.tipo === 'Prisma triangular'
        ? 'Triángulo'
        : o.tipo === 'Cilindro'
        ? 'Círculo'
        : o.f0 || 'Rectángulo';
    const baseName = o.nombre.replace(/\s*\(parte\s*\d+\)$/i, '');

    if (
      o.tipo === 'Cubo' ||
      o.tipo === 'Prisma triangular' ||
      o.tipo === 'Cilindro'
    ) {
      o.tipo = 'Extruido';
      o.f0 = solidBaseF0;
      o.sg = childSg;
      this.swapMat(o, 'Extruido');
    }

    const first = this.buildLocalPolyTransform(o, baseP, polygonsLocal[0], minDim);
    const mesh = o.inner as THREE.Mesh;
    mesh.geometry.dispose();
    mesh.geometry = isSolid ? geomExt(first.pts, childSg) : geomPoly(first.pts);
    this.invalidateBoxGeomCache(o);
    o.pts = first.pts;
    o.p = first.p;
    o.d = { x: first.d.x, y: first.d.y, z: isSolid ? o.d.z : 1 };
    o.base = { ...o.d };
    o.exacto = false;
    o.tex = null;
    o.tx = '';
    o.nombre = `${baseName} (parte 1)`;
    if (opts?.distinctColors) {
      o.co = '#' + new THREE.Color().setHSL(0.56, 0.65, 0.52).getHexString();
    }
    this.paint(o, true);
    this.ap(o);

    const createdUids: number[] = [this.uidOf(o)];
    for (let i = 1; i < polygonsLocal.length; i++) {
      const tr = this.buildLocalPolyTransform(o, baseP, polygonsLocal[i], minDim);
      const col = opts?.distinctColors
        ? '#' +
          new THREE.Color()
            .setHSL(((0.56 + i * 0.61803398875) % 1), 0.65, 0.54)
            .getHexString()
        : o.co;
      const partObj = this.addPrim(childTipo, {
        nombre: `${baseName} (parte ${i + 1})`,
        p: tr.p,
        d: { x: tr.d.x, y: tr.d.y, z: isSolid ? o.d.z : 1 },
        base: { x: tr.d.x, y: tr.d.y, z: isSolid ? o.d.z : 1 },
        pts: tr.pts,
        f0: isSolid ? solidBaseF0 : null,
        sg: childSg,
        exacto: false,
        gi: o.gi,
        inc: o.inc,
        roll: o.roll || 0,
        co: col,
        wf: o.wf,
        opacity: o.opacity,
        shininess: o.shininess,
        specularColor: o.specularColor,
        showDims: o.showDims,
        castShadow: o.castShadow,
        col: o.col,
        g: null,
      });
      if (partObj) createdUids.push(this.uidOf(partObj));
    }

    this.marc.clear();
    this.marcVis();
    this.elegir(o);
    this.dirty = true;
    this.needsRender = true;
    this.scheduleCommit();
    this.emitState();
    return createdUids;
  }

  public extractPolygonPiece(
    uid: number,
    baseP: Vec3,
    pieceLocal: [number, number][],
    remainingLocal: [number, number][] | null,
    opts?: { distinctColor?: string }
  ): number | null {
    const o = this.getObjectByUid(uid);
    if (!o || this.bl(o) || pieceLocal.length < 3) return null;
    const minDim = this.workspaceMode === '2d' ? 0.0005 : 0.001;
    const isSolid =
      o.tipo === 'Extruido' ||
      o.tipo === 'Cubo' ||
      o.tipo === 'Prisma triangular' ||
      o.tipo === 'Cilindro';
    const childTipo: ShapeType = isSolid ? 'Extruido' : 'Rectángulo';
    const childSg = isSolid ? o.sg || 1 : 1;
    const solidBaseF0: ShapeType =
      o.tipo === 'Prisma triangular'
        ? 'Triángulo'
        : o.tipo === 'Cilindro'
        ? 'Círculo'
        : o.f0 || 'Rectángulo';
    const baseName = o.nombre.replace(/\s*\(parte\s*\d+\)$/i, '');

    const pieceTr = this.buildLocalPolyTransform(o, baseP, pieceLocal, minDim);
    const extracted = this.addPrim(childTipo, {
      nombre: `${baseName} (extraída)`,
      p: pieceTr.p,
      d: { x: pieceTr.d.x, y: pieceTr.d.y, z: isSolid ? o.d.z : 1 },
      base: { x: pieceTr.d.x, y: pieceTr.d.y, z: isSolid ? o.d.z : 1 },
      pts: pieceTr.pts,
      f0: isSolid ? solidBaseF0 : null,
      sg: childSg,
      exacto: false,
      gi: o.gi,
      inc: o.inc,
      roll: o.roll || 0,
      co: opts?.distinctColor || o.co,
      wf: o.wf,
      opacity: o.opacity,
      shininess: o.shininess,
      specularColor: o.specularColor,
      showDims: o.showDims,
      castShadow: o.castShadow,
      col: o.col,
      g: null,
    });

    if (remainingLocal && remainingLocal.length >= 3) {
      if (
        o.tipo === 'Cubo' ||
        o.tipo === 'Prisma triangular' ||
        o.tipo === 'Cilindro'
      ) {
        o.tipo = 'Extruido';
        o.f0 = solidBaseF0;
        o.sg = childSg;
        this.swapMat(o, 'Extruido');
      }
      const remTr = this.buildLocalPolyTransform(o, baseP, remainingLocal, minDim);
      const mesh = o.inner as THREE.Mesh;
      mesh.geometry.dispose();
      mesh.geometry = isSolid ? geomExt(remTr.pts, childSg) : geomPoly(remTr.pts);
      this.invalidateBoxGeomCache(o);
      o.pts = remTr.pts;
      o.p = remTr.p;
      o.d = { x: remTr.d.x, y: remTr.d.y, z: isSolid ? o.d.z : 1 };
      o.base = { ...o.d };
      o.exacto = false;
      o.tex = null;
      o.tx = '';
      this.paint(o, true);
      this.ap(o);
    }

    this.elegir(o);
    this.dirty = true;
    this.needsRender = true;
    this.scheduleCommit();
    this.emitState();
    return extracted ? this.uidOf(extracted) : null;
  }

  public deletePolygonPiece(
    uid: number,
    baseP: Vec3,
    remainingLocal: [number, number][]
  ): boolean {
    const o = this.getObjectByUid(uid);
    if (!o || this.bl(o) || remainingLocal.length < 3) return false;
    const minDim = this.workspaceMode === '2d' ? 0.0005 : 0.001;
    const isSolid =
      o.tipo === 'Extruido' ||
      o.tipo === 'Cubo' ||
      o.tipo === 'Prisma triangular' ||
      o.tipo === 'Cilindro';
    const childSg = isSolid ? o.sg || 1 : 1;
    const solidBaseF0: ShapeType =
      o.tipo === 'Prisma triangular'
        ? 'Triángulo'
        : o.tipo === 'Cilindro'
        ? 'Círculo'
        : o.f0 || 'Rectángulo';

    if (
      o.tipo === 'Cubo' ||
      o.tipo === 'Prisma triangular' ||
      o.tipo === 'Cilindro'
    ) {
      o.tipo = 'Extruido';
      o.f0 = solidBaseF0;
      o.sg = childSg;
      this.swapMat(o, 'Extruido');
    }
    const remTr = this.buildLocalPolyTransform(o, baseP, remainingLocal, minDim);
    const mesh = o.inner as THREE.Mesh;
    mesh.geometry.dispose();
    mesh.geometry = isSolid ? geomExt(remTr.pts, childSg) : geomPoly(remTr.pts);
    this.invalidateBoxGeomCache(o);
    o.pts = remTr.pts;
    o.p = remTr.p;
    o.d = { x: remTr.d.x, y: remTr.d.y, z: isSolid ? o.d.z : 1 };
    o.base = { ...o.d };
    o.exacto = false;
    o.tex = null;
    o.tx = '';
    this.paint(o, true);
    this.ap(o);
    this.elegir(o);
    this.dirty = true;
    this.needsRender = true;
    this.scheduleCommit();
    this.emitState();
    return true;
  }

  public getSnapGuidesInPlane(
    excludeUid: number,
    originP: Vec3,
    gi: number,
    inc: number,
    roll: number
  ): {
    vertices: [number, number][];
    edges: [[number, number], [number, number]][];
  } {
    const originW = userToWorld(originP);
    const euler = new THREE.Euler(
      (inc * Math.PI) / 180,
      (gi * Math.PI) / 180,
      (roll * Math.PI) / 180,
      'YXZ'
    );
    const invQuat = new THREE.Quaternion().setFromEuler(euler).invert();
    const vertices: [number, number][] = [];
    const edges: [[number, number], [number, number]][] = [];
    const vMap = new Map<string, number>();

    this.objs.forEach((o) => {
      if (this.uidOf(o) === excludeUid) return;
      o.h.updateMatrixWorld(true);
      const feat = getLocalSnapFeatures(o);
      const projected: ([number, number] | null)[] = feat.vertices.map((lv) => {
        const rel = lv
          .clone()
          .applyMatrix4(o.h.matrixWorld)
          .sub(originW)
          .applyQuaternion(invQuat);
        if (Math.abs(rel.y) > 0.15) return null;
        return [Math.round(rel.x * 1e6) / 1e6, Math.round(-rel.z * 1e6) / 1e6];
      });

      projected.forEach((p) => {
        if (!p) return;
        const k = `${Math.round(p[0] * 1e4)}_${Math.round(p[1] * 1e4)}`;
        if (!vMap.has(k)) {
          vMap.set(k, vertices.length);
          vertices.push(p);
        }
      });

      feat.edges.forEach(([ia, ib]) => {
        const pa = projected[ia];
        const pb = projected[ib];
        if (pa && pb) {
          edges.push([pa, pb]);
        }
      });
    });

    return { vertices, edges };
  }

  // ==================== Measurements ====================

  private get isAngleFloorSnap(): boolean {
    return this.angleFloorOverride ?? this.angleAutoFloorSnap;
  }

  public setMeasureUnit(unit: MeasureUnit): void {
    if (this.measureUnit === unit) return;
    this.measureUnit = unit;
    this.emitMeasureLabels();
    this.emitState();
  }

  public setDefaultMeasureUnit(unit: DefaultMeasureUnit, applyToCurrent = false): void {
    this.defaultMeasureUnit = unit;
    if (applyToCurrent && this.measureUnit !== unit) {
      this.measureUnit = unit;
      this.emitMeasureLabels();
    }
    this.emitState();
  }

  public toggleAngleFloorSnap(): void {
    this.angleFloorOverride = !this.isAngleFloorSnap;
    this.emitState();
  }

  private measureBasePointColor(kind: MeasureKind): number {
    return kind === 'ang' ? 0x10b981 : kind === 'cota' ? 0x38bdf8 : 0xfacc15;
  }

  private refreshMeasureSelectionVisuals(): void {
    const scale2D = this.workspaceMode === '2d' ? this.markerScale2D : 1;
    const all = this.measurePreview
      ? [...this.measurements, this.measurePreview]
      : this.measurements;
    all.forEach((m) => {
      const isSel = m.id === this.selectedMeasureId;
      const basePtColor = this.measureBasePointColor(m.kind);
      m.points.forEach((pt, idx) => {
        const isVertSel = isSel && this.selectedMeasureVertexIdx === idx;
        const selMul =
          this.workspaceMode === '2d'
            ? (isVertSel ? 1.55 : isSel ? 1.25 : 1) * scale2D
            : isVertSel
            ? 1.85
            : isSel
            ? 1.35
            : 1;
        pt.scale.setScalar(selMul);
        const mat = pt.material as THREE.MeshBasicMaterial;
        if (mat?.color) {
          mat.color.setHex(isVertSel ? 0xffffff : basePtColor);
        }
      });
      const lineMat = m.line.material as THREE.LineBasicMaterial;
      if (lineMat) {
        lineMat.opacity = isSel ? 1 : 0.95;
      }
    });
    this.needsRender = true;
  }

  private pickMeasureVertex(
    e: { clientX: number; clientY: number }
  ): { m: MeasureVisual; vIdx: 0 | 1 | 2 } | null {
    if (!this.renderer || !this.measurements.length) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    let best: { m: MeasureVisual; vIdx: 0 | 1 | 2; score: number } | null = null;
    const tmp = new THREE.Vector3();

    this.measurements.forEach((m) => {
      const count = m.kind === 'ang' ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const ptMesh = m.points[i];
        if (!ptMesh || !ptMesh.visible) continue;
        tmp.copy(ptMesh.position).project(this.camera);
        if (tmp.z < -1 || tmp.z > 1) continue;
        const sx = rect.left + (tmp.x * 0.5 + 0.5) * rect.width;
        const sy = rect.top + (-tmp.y * 0.5 + 0.5) * rect.height;
        const distPx = Math.hypot(sx - e.clientX, sy - e.clientY);
        if (distPx <= 16) {
          const bonus = m.id === this.selectedMeasureId ? -3 : 0;
          const score = distPx + bonus;
          if (!best || score < best.score) {
            best = { m, vIdx: i as 0 | 1 | 2, score };
          }
        }
      }
    });
    return best ? { m: (best as { m: MeasureVisual; vIdx: 0 | 1 | 2 }).m, vIdx: (best as { m: MeasureVisual; vIdx: 0 | 1 | 2 }).vIdx } : null;
  }

  private pickMeasureLine(e: { clientX: number; clientY: number }): MeasureVisual | null {
    if (!this.measurements.length) return null;
    this.ptr(e);
    const oldThreshold = this.ray.params.Line.threshold;
    this.ray.params.Line.threshold = this.workspaceMode === '2d' ? 0.012 : 0.14;
    let best: { m: MeasureVisual; dist: number } | null = null;
    this.measurements.forEach((m) => {
      const targets: THREE.Object3D[] = m.arc && m.arc.visible ? [m.line, m.arc] : [m.line];
      const hits = this.ray.intersectObjects(targets, false);
      if (hits.length) {
        const d = hits[0].distance;
        if (!best || d < best.dist) best = { m, dist: d };
      }
    });
    this.ray.params.Line.threshold = oldThreshold;
    return best ? (best as { m: MeasureVisual }).m : null;
  }

  private showPlacementTagForWorld(e: { clientX: number; clientY: number }, world: THREE.Vector3): void {
    const r = this.renderer.domElement.getBoundingClientRect();
    const u = worldToUser(world);
    this.callbacks.onPlacementTagChange({
      visible: true,
      x: e.clientX - r.left + 12,
      y: e.clientY - r.top + 12,
      text:
        this.workspaceMode === '2d'
          ? `x ${fmt(u.x * 100, 1)} · y ${fmt(u.y * 100, 1)} cm`
          : `x ${fmt(u.x)} · y ${fmt(u.y)} · z ${fmt(u.z)} m`,
    });
  }

  private pickMeasureVertexTarget(
    e: PointerEvent,
    m: MeasureVisual,
    vIdx: 0 | 1 | 2,
    dragPlaneY: number | null
  ): THREE.Vector3 | null {
    this.ptr(e);
    const rect = this.renderer.domElement.getBoundingClientRect();
    const useSnap = this.vertexSnap && !e.altKey;
    const cotaY = this.workspaceMode === '2d' ? 0.002 : 0.015;

    if (m.kind === 'cota') {
      let p: THREE.Vector3 | null = null;
      const snap = useSnap
        ? findBestScreenSnap(e.clientX, e.clientY, rect, this.camera, this.ray.ray, this.objs)
        : null;
      if (snap) {
        p = new THREE.Vector3(snap.worldPoint.x, cotaY, snap.worldPoint.z);
        this.showSnapMarker(p, snap.kind, snap.obj.nombre);
      } else {
        this.hideSnapMarker();
        const objHit = this.pickObjectHit(e);
        if (objHit) {
          p = new THREE.Vector3(objHit.point.x, cotaY, objHit.point.z);
        } else {
          const floorHit = this.pickFloorPlanePoint(e);
          if (!floorHit) return null;
          const sn = (v: number) =>
            this.paso ? Math.round(v / this.paso) * this.paso : v;
          p = new THREE.Vector3(sn(floorHit.x), cotaY, -sn(-floorHit.z));
        }
      }
      if (e.shiftKey) {
        const other = vIdx === 0 ? m.b : m.a;
        if (Math.abs(p.x - other.x) >= Math.abs(p.z - other.z)) {
          p.z = other.z;
        } else {
          p.x = other.x;
        }
      }
      return p;
    }

    const snap = useSnap
      ? findBestScreenSnap(e.clientX, e.clientY, rect, this.camera, this.ray.ray, this.objs, {
          maxY: m.kind === 'ang' && vIdx === 2 && e.shiftKey ? 0.03 : undefined,
        })
      : null;
    if (snap) {
      this.showSnapMarker(snap.worldPoint, snap.kind, snap.obj.nombre);
      return snap.worldPoint;
    }
    this.hideSnapMarker();

    if (dragPlaneY === null || e.shiftKey) {
      if (m.kind === 'ang' && vIdx === 2 && e.shiftKey) {
        return this.pickFloorPlanePoint(e);
      }
      const objHit = this.pickObjectHit(e);
      if (objHit) return objHit.point;
      return this.pickFloorPlanePoint(e);
    }

    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -dragPlaneY);
    const out = new THREE.Vector3();
    if (
      this.ray.ray.intersectPlane(plane, out) &&
      Math.abs(out.x) <= 200 &&
      Math.abs(out.z) <= 200
    ) {
      const sn = (v: number) => (this.paso ? Math.round(v / this.paso) * this.paso : v);
      return new THREE.Vector3(sn(out.x), dragPlaneY, -sn(-out.z));
    }
    return null;
  }

  private applyMeasureVertexWorld(
    m: MeasureVisual,
    vIdx: 0 | 1 | 2,
    worldPt: THREE.Vector3
  ): void {
    const a = vIdx === 0 ? worldPt : m.a;
    const b = vIdx === 1 ? worldPt : m.b;
    const c = m.kind === 'ang' ? (vIdx === 2 ? worldPt : m.c ?? m.b) : undefined;
    this.actualizarVisualMedicion(m, a, b, c);
  }

  public selectMeasure(id: string | null, vIdx: 0 | 1 | 2 | null = null): void {
    if (id && !this.measurements.some((m) => m.id === id)) {
      id = null;
    }
    if (id) {
      this.sel = null;
      this.selG = null;
      this.selectedNoteId = null;
      if (this.hl) {
        this.scene.remove(this.hl);
        this.hl.dispose();
        this.hl = null;
      }
      if (this.hg) {
        this.scene.remove(this.hg);
        this.hg.dispose();
        this.hg = null;
      }
      this.refreshStickyNotePositions();
    }
    if (this.relocatingMeasureVertex && this.relocatingMeasureVertex.id !== id) {
      this.relocatingMeasureVertex = null;
    }
    this.selectedMeasureId = id;
    this.selectedMeasureVertexIdx = id ? vIdx : null;
    if (id) {
      this.callbacks.onUserSelection?.();
    }
    this.refreshMeasureSelectionVisuals();
    this.emitMeasureLabels();
    this.emitState();
  }

  public updateMeasureVertexCoords(
    id: string,
    vIdx: 0 | 1 | 2,
    coords: Vec3
  ): void {
    const m = this.measurements.find((x) => x.id === id);
    if (!m) return;
    if (
      !Number.isFinite(coords.x) ||
      !Number.isFinite(coords.y) ||
      !Number.isFinite(coords.z)
    ) {
      return;
    }
    const wp = userToWorld(coords);
    if (m.kind === 'cota') wp.y = this.workspaceMode === '2d' ? 0.002 : 0.015;
    this.applyMeasureVertexWorld(m, vIdx, wp);
    this.dirty = true;
    this.scheduleCommit();
    this.emitMeasureLabels();
    this.emitState();
  }

  public startRelocateMeasureVertex(id: string, vIdx: 0 | 1 | 2): void {
    const m = this.measurements.find((x) => x.id === id);
    if (!m) return;
    if (this.M !== 'o') this.setCameraMode('o');
    if (this.pendingPlacement) this.pendingPlacement = null;
    if (this.segmentMode) this.cancelSegmentMode();
    if (this.measureMode) this.terminarMedicion();
    this.selectMeasure(id, vIdx);
    this.relocatingMeasureVertex = { id, vertexIdx: vIdx };
    this.emitState();
  }

  public cancelRelocateMeasureVertex(): void {
    if (!this.relocatingMeasureVertex) return;
    this.relocatingMeasureVertex = null;
    this.hideSnapMarker();
    this.callbacks.onPlacementTagChange({ visible: false, x: 0, y: 0, text: '' });
    this.emitState();
  }

  public deleteMeasure(id: string): void {
    const idx = this.measurements.findIndex((m) => m.id === id);
    if (idx === -1) return;
    const [removed] = this.measurements.splice(idx, 1);
    this.disposeMeasureVisual(removed);
    if (this.selectedMeasureId === id) {
      this.selectedMeasureId = null;
      this.selectedMeasureVertexIdx = null;
    }
    if (this.relocatingMeasureVertex?.id === id) {
      this.relocatingMeasureVertex = null;
    }
    this.dirty = true;
    this.commit();
    this.planAutoSave();
    this.emitMeasureLabels();
    this.emitState();
  }

  public deleteSelectedMeasure(): void {
    if (this.selectedMeasureId) {
      this.deleteMeasure(this.selectedMeasureId);
    }
  }

  private buildMeasureView(m: MeasureVisual): MeasureView {
    let valueLabel = '';
    if (m.kind === 'ang') {
      const arcData = m.c ? this.computeAngleArc(m.a, m.b, m.c) : null;
      valueLabel = arcData ? formatoAngulo(arcData.theta) : '—';
    } else {
      valueLabel = formatoDistancia(m.a.distanceTo(m.b), this.measureUnit);
    }
    return {
      id: m.id,
      kind: m.kind,
      a: worldToUser(m.a),
      b: worldToUser(m.b),
      ...(m.kind === 'ang' && m.c ? { c: worldToUser(m.c) } : {}),
      valueLabel,
    };
  }

  private disposeMeasureVisual(m: MeasureVisual): void {
    this.scene.remove(m.group);
    m.line.geometry.dispose();
    (m.line.material as THREE.Material).dispose();
    if (m.arc) {
      m.arc.geometry.dispose();
      (m.arc.material as THREE.Material).dispose();
    }
    m.points.forEach((p) => {
      p.geometry.dispose();
      (p.material as THREE.Material).dispose();
    });
  }

  private buildCotaSegments(a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3[] {
    const segs: THREE.Vector3[] = [a.clone(), b.clone()];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    if (len < 1e-4) return segs;

    const ux = dx / len;
    const uz = dz / len;
    const px = -uz;
    const pz = ux;
    const tick =
      this.workspaceMode === '2d'
        ? clamp(len * 0.08, 0.002, 0.006) * clamp(this.markerScale2D, 0.6, 1.8)
        : clamp(len * 0.08, 0.08, 0.22);
    const slash = tick * 0.62;
    const sx = (ux + px) * Math.SQRT1_2 * slash;
    const sz = (uz + pz) * Math.SQRT1_2 * slash;

    segs.push(
      new THREE.Vector3(a.x - px * tick, a.y, a.z - pz * tick),
      new THREE.Vector3(a.x + px * tick, a.y, a.z + pz * tick),
      new THREE.Vector3(b.x - px * tick, b.y, b.z - pz * tick),
      new THREE.Vector3(b.x + px * tick, b.y, b.z + pz * tick),
      new THREE.Vector3(a.x - sx, a.y, a.z - sz),
      new THREE.Vector3(a.x + sx, a.y, a.z + sz),
      new THREE.Vector3(b.x - sx, b.y, b.z - sz),
      new THREE.Vector3(b.x + sx, b.y, b.z + sz)
    );
    return segs;
  }

  private computeAngleArc(
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3
  ): {
    arcPoints: THREE.Vector3[];
    labelPos: THREE.Vector3;
    theta: number;
    radius: number;
    vertex: THREE.Vector3;
    arcMid: THREE.Vector3;
    chordA: THREE.Vector3;
    chordC: THREE.Vector3;
  } | null {
    const u = a.clone().sub(b);
    const v = c.clone().sub(b);
    const lenA = u.length();
    const lenC = v.length();
    if (lenA < 1e-5 || lenC < 1e-5) return null;
    u.divideScalar(lenA);
    v.divideScalar(lenC);

    const theta = u.angleTo(v);
    const minLeg = Math.min(lenA, lenC);
    const radius =
      this.workspaceMode === '2d'
        ? minLeg < 0.025
          ? minLeg * 0.58
          : clamp(minLeg * 0.38, 0.008, 0.034)
        : minLeg < 0.2
        ? minLeg * 0.62
        : clamp(minLeg * 0.4, 0.14, 0.78);

    const axis = new THREE.Vector3().crossVectors(u, v);
    if (axis.lengthSq() < 1e-8) {
      const ref =
        Math.abs(u.y) < 0.9
          ? new THREE.Vector3(0, 1, 0)
          : new THREE.Vector3(1, 0, 0);
      axis.crossVectors(u, ref);
    }
    axis.normalize();

    const arcPoints: THREE.Vector3[] = [];
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * theta;
      const dir = u.clone().applyAxisAngle(axis, t);
      arcPoints.push(b.clone().addScaledVector(dir, radius));
    }

    const midDir = u.clone().applyAxisAngle(axis, theta * 0.5);
    const insideFactor = theta < 0.65 ? 0.72 : theta > 2.2 ? 0.48 : 0.56;
    const labelPos = b.clone().addScaledVector(midDir, radius * insideFactor);
    const arcMid = b.clone().addScaledVector(midDir, radius);
    const chordA = b.clone().addScaledVector(u, radius * insideFactor);
    const chordC = b.clone().addScaledVector(v, radius * insideFactor);
    return {
      arcPoints,
      labelPos,
      theta,
      radius,
      vertex: b.clone(),
      arcMid,
      chordA,
      chordC,
    };
  }

  private crearVisualMedicion(
    kind: MeasureKind,
    a: THREE.Vector3,
    b: THREE.Vector3,
    c?: THREE.Vector3
  ): MeasureVisual {
    const group = new THREE.Group();
    const color =
      kind === 'ang' ? 0x10b981 : kind === 'cota' ? 0x0ea5e9 : 0xfacc15;
    const pointColor = kind === 'cota' ? 0x38bdf8 : color;

    let line: THREE.Line | THREE.LineSegments;
    if (kind === 'cota') {
      line = new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(this.buildCotaSegments(a, b)),
        new THREE.LineBasicMaterial({
          color,
          depthTest: false,
          transparent: true,
          opacity: 0.96,
        })
      );
    } else {
      const ptsSeq = kind === 'ang' && c ? [a, b, c] : [a, b];
      line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(ptsSeq),
        new THREE.LineBasicMaterial({
          color,
          depthTest: false,
          transparent: true,
          opacity: 0.95,
        })
      );
    }
    line.renderOrder = 1001;
    line.frustumCulled = false;
    group.add(line);

    let arc: THREE.Line | undefined;
    if (kind === 'ang') {
      arc = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([b, b]),
        new THREE.LineBasicMaterial({
          color: 0x34d399,
          depthTest: false,
          transparent: true,
          opacity: 0.95,
        })
      );
      arc.renderOrder = 1002;
      arc.frustumCulled = false;
      arc.visible = false;
      group.add(arc);
    }

    const pointCoords = kind === 'ang' ? [a, b, c ?? b] : [a, b];
    const points = pointCoords.map((p, idx) => {
      const radius =
        this.workspaceMode === '2d'
          ? kind === 'cota'
            ? 0.0012
            : kind === 'ang' && idx === 1
            ? 0.0016
            : 0.0013
          : kind === 'cota'
          ? 0.032
          : kind === 'ang' && idx === 1
          ? 0.05
          : 0.042;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 12, 8),
        new THREE.MeshBasicMaterial({ color: pointColor, depthTest: false })
      );
      mesh.position.copy(p);
      if (this.workspaceMode === '2d') {
        mesh.scale.setScalar(this.markerScale2D);
      }
      mesh.renderOrder = 1003;
      if (kind === 'ang' && idx === 2 && !c) mesh.visible = false;
      group.add(mesh);
      return mesh;
    });

    this.scene.add(group);
    const vis: MeasureVisual = {
      id: `m_${++this.measIdc}`,
      kind,
      a: a.clone(),
      b: b.clone(),
      c: c ? c.clone() : undefined,
      group,
      line,
      arc,
      points,
    };
    if (kind === 'ang' && c) {
      this.actualizarVisualMedicion(vis, a, b, c);
    }
    return vis;
  }

  private actualizarVisualMedicion(
    m: MeasureVisual,
    a: THREE.Vector3,
    b: THREE.Vector3,
    c?: THREE.Vector3
  ): void {
    m.a.copy(a);
    m.b.copy(b);
    if (c) {
      m.c = m.c ? m.c.copy(c) : c.clone();
    } else {
      m.c = undefined;
    }

    m.line.geometry.dispose();
    if (m.kind === 'cota') {
      m.line.geometry = new THREE.BufferGeometry().setFromPoints(
        this.buildCotaSegments(m.a, m.b)
      );
    } else {
      const ptsSeq = m.kind === 'ang' && m.c ? [m.a, m.b, m.c] : [m.a, m.b];
      m.line.geometry = new THREE.BufferGeometry().setFromPoints(ptsSeq);
    }
    m.points[0].position.copy(m.a);
    m.points[1].position.copy(m.b);

    if (m.kind === 'ang' && m.points[2]) {
      if (m.c) {
        m.points[2].visible = true;
        m.points[2].position.copy(m.c);
      } else {
        m.points[2].visible = false;
      }
      if (m.arc) {
        const arcData = m.c ? this.computeAngleArc(m.a, m.b, m.c) : null;
        if (arcData) {
          m.arc.geometry.dispose();
          m.arc.geometry = new THREE.BufferGeometry().setFromPoints(
            arcData.arcPoints
          );
          m.arc.visible = true;
        } else {
          m.arc.visible = false;
        }
      }
    }
    this.needsRender = true;
  }

  private computeObjectDimLabels(
    o: SceneObject
  ): { id: string; world: THREE.Vector3; text: string }[] {
    if (!o.showDims) return [];
    const uid = this.uidOf(o);
    o.h.updateMatrixWorld(true);
    const ptW = (lx: number, ly: number, lz: number) =>
      new THREE.Vector3(lx, ly, lz).applyMatrix4(o.h.matrixWorld);
    const fmtDim = (m: number) => formatoDistancia(m, this.measureUnit);
    const out: { id: string; world: THREE.Vector3; text: string }[] = [];

    if (o.tipo === 'Punto') {
      const txt =
        this.workspaceMode === '2d'
          ? `(${fmt(o.p.x * 100, 1)} ; ${fmt(o.p.y * 100, 1)}) cm`
          : `(${fmt(o.p.x, 2)} ; ${fmt(o.p.y, 2)} ; ${fmt(o.p.z, 2)}) m`;
      out.push({ id: `dim_${uid}_pt`, world: ptW(0, 0, 0), text: txt });
      return out;
    }

    if (o.tipo === 'Segmento') {
      out.push({
        id: `dim_${uid}_seg`,
        world: ptW(0.5, 0, 0),
        text: fmtDim(o.d.x),
      });
      return out;
    }

    const is2DShape = !!SHAPE_DEFS[o.tipo]?.is2D;
    if (is2DShape) {
      if (o.tipo === 'Círculo' && !o.pts && Math.abs(o.d.x - o.d.y) < 1e-4) {
        out.push({
          id: `dim_${uid}_r`,
          world: ptW(0.25, 0, 0),
          text: `r = ${fmtDim(o.d.x / 2)}`,
        });
        return out;
      }

      const customOrTriPts =
        o.tipo === 'Triángulo'
          ? o.pts || ptsDe('Triángulo')
          : o.pts && o.pts.length <= 8
          ? o.pts
          : null;

      if (customOrTriPts && customOrTriPts.length >= 2) {
        for (let i = 0; i < customOrTriPts.length; i++) {
          const a = customOrTriPts[i];
          const b = customOrTriPts[(i + 1) % customOrTriPts.length];
          const len = Math.hypot((b[0] - a[0]) * o.d.x, (b[1] - a[1]) * o.d.y);
          if (len < 1e-5) continue;
          out.push({
            id: `dim_${uid}_e${i}`,
            world: ptW((a[0] + b[0]) / 2, 0, -(a[1] + b[1]) / 2),
            text: fmtDim(len),
          });
        }
        return out;
      }

      out.push(
        { id: `dim_${uid}_x`, world: ptW(0, 0, 0.5), text: `X: ${fmtDim(o.d.x)}` },
        { id: `dim_${uid}_y`, world: ptW(0.5, 0, 0), text: `Y: ${fmtDim(o.d.y)}` }
      );
      return out;
    }

    if (o.tipo === 'Esfera') {
      if (Math.abs(o.d.x - o.d.y) < 1e-4 && Math.abs(o.d.x - o.d.z) < 1e-4) {
        out.push({
          id: `dim_${uid}_r`,
          world: ptW(0.25, 0.5, 0),
          text: `r = ${fmtDim(o.d.x / 2)}`,
        });
      } else {
        out.push(
          { id: `dim_${uid}_x`, world: ptW(0, 0, 0.5), text: `X: ${fmtDim(o.d.x)}` },
          { id: `dim_${uid}_y`, world: ptW(0.5, 0, 0), text: `Y: ${fmtDim(o.d.y)}` },
          { id: `dim_${uid}_z`, world: ptW(0.5, 0.5, 0.5), text: `Z: ${fmtDim(o.d.z)}` }
        );
      }
      return out;
    }

    if (o.tipo === 'Cilindro' || o.tipo === 'Cono') {
      if (Math.abs(o.d.x - o.d.y) < 1e-4) {
        out.push(
          {
            id: `dim_${uid}_r`,
            world: ptW(0.25, 0, 0),
            text: `r = ${fmtDim(o.d.x / 2)}`,
          },
          {
            id: `dim_${uid}_h`,
            world: ptW(0.5, 0.5, 0),
            text: `h = ${fmtDim(o.d.z)}`,
          }
        );
      } else {
        out.push(
          { id: `dim_${uid}_x`, world: ptW(0, 0, 0.5), text: `X: ${fmtDim(o.d.x)}` },
          { id: `dim_${uid}_y`, world: ptW(0.5, 0, 0), text: `Y: ${fmtDim(o.d.y)}` },
          { id: `dim_${uid}_z`, world: ptW(0.5, 0.5, 0), text: `h: ${fmtDim(o.d.z)}` }
        );
      }
      return out;
    }

    if (o.tipo === 'Malla') {
      const bb = new THREE.Box3().setFromObject(o.h);
      const sz = bb.getSize(new THREE.Vector3());
      out.push(
        {
          id: `dim_${uid}_x`,
          world: new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.min.y, bb.max.z),
          text: `X: ${fmtDim(sz.x)}`,
        },
        {
          id: `dim_${uid}_y`,
          world: new THREE.Vector3(bb.max.x, bb.min.y, (bb.min.z + bb.max.z) / 2),
          text: `Y: ${fmtDim(sz.z)}`,
        },
        {
          id: `dim_${uid}_z`,
          world: new THREE.Vector3(bb.max.x, (bb.min.y + bb.max.y) / 2, bb.max.z),
          text: `Z: ${fmtDim(sz.y)}`,
        }
      );
      return out;
    }

    const yMid = o.tipo === 'Extruido' && o.sg < 0 ? -0.5 : 0.5;
    out.push(
      { id: `dim_${uid}_x`, world: ptW(0, 0, 0.5), text: `X: ${fmtDim(o.d.x)}` },
      { id: `dim_${uid}_y`, world: ptW(0.5, 0, 0), text: `Y: ${fmtDim(o.d.y)}` },
      { id: `dim_${uid}_z`, world: ptW(0.5, yMid, 0.5), text: `Z: ${fmtDim(o.d.z)}` }
    );
    return out;
  }

  private emitMeasureLabels(): void {
    if (!this.renderer) return;
    const r = this.renderer.domElement.getBoundingClientRect();
    const all = this.measurePreview
      ? [...this.measurements, this.measurePreview]
      : this.measurements;

    const labels: MeasureLabelView[] = all.map((m) => {
      if (m.kind === 'ang') {
        const arcData = m.c ? this.computeAngleArc(m.a, m.b, m.c) : null;
        if (!arcData) {
          return {
            id: m.id,
            kind: 'ang',
            text: '',
            x: 0,
            y: 0,
            visible: false,
            isPreview: m === this.measurePreview,
          };
        }
        const p = arcData.labelPos.clone().project(this.camera);
        const pV = arcData.vertex.clone().project(this.camera);
        const pM = arcData.arcMid.clone().project(this.camera);
        const pCA = arcData.chordA.clone().project(this.camera);
        const pCC = arcData.chordC.clone().project(this.camera);

        const arcRadiusPx = Math.hypot(
          (pM.x - pV.x) * 0.5 * r.width,
          (pM.y - pV.y) * 0.5 * r.height
        );
        const openingPx = Math.hypot(
          (pCC.x - pCA.x) * 0.5 * r.width,
          (pCC.y - pCA.y) * 0.5 * r.height
        );
        const availPx = Math.min(
          arcRadiusPx * 1.15,
          Math.max(openingPx * 0.95, arcRadiusPx * 0.62)
        );
        const fontSizePx = clamp(Math.round(availPx * 0.42), 8, 13);

        const visible =
          p.z >= -1 &&
          p.z <= 1 &&
          Math.abs(p.x) <= 1.1 &&
          Math.abs(p.y) <= 1.1;
        return {
          id: m.id,
          kind: 'ang',
          text: formatoAngulo(arcData.theta),
          x: r.left + (p.x * 0.5 + 0.5) * r.width,
          y: r.top + (-p.y * 0.5 + 0.5) * r.height,
          visible,
          isPreview: m === this.measurePreview,
          selected: m.id === this.selectedMeasureId,
          fontSizePx,
        };
      }

      if (m.kind === 'cota' && m.a.distanceTo(m.b) < 1e-4) {
        return {
          id: m.id,
          kind: 'cota',
          text: '',
          x: 0,
          y: 0,
          visible: false,
          isPreview: m === this.measurePreview,
          selected: m.id === this.selectedMeasureId,
        };
      }

      const p = m.a.clone().add(m.b).multiplyScalar(0.5).project(this.camera);
      const visible =
        p.z >= -1 &&
        p.z <= 1 &&
        Math.abs(p.x) <= 1.1 &&
        Math.abs(p.y) <= 1.1;
      return {
        id: m.id,
        kind: m.kind,
        text: formatoDistancia(m.a.distanceTo(m.b), this.measureUnit),
        x: r.left + (p.x * 0.5 + 0.5) * r.width,
        y: r.top + (-p.y * 0.5 + 0.5) * r.height,
        visible,
        isPreview: m === this.measurePreview,
        selected: m.id === this.selectedMeasureId,
      };
    });

    this.objs.forEach((o) => {
      if (!o.showDims) return;
      const dims = this.computeObjectDimLabels(o);
      dims.forEach((d) => {
        const p = d.world.clone().project(this.camera);
        const visible =
          p.z >= -1 &&
          p.z <= 1 &&
          Math.abs(p.x) <= 1.1 &&
          Math.abs(p.y) <= 1.1;
        labels.push({
          id: d.id,
          kind: 'dim',
          text: d.text,
          x: r.left + (p.x * 0.5 + 0.5) * r.width,
          y: r.top + (-p.y * 0.5 + 0.5) * r.height,
          visible,
          isPreview: false,
        });
      });
    });

    if (this.workspaceMode === '3d') {
      this.sunRayLabels.forEach((sl) => {
        const p = sl.world.clone().project(this.camera);
        const visible =
          p.z >= -1 &&
          p.z <= 1 &&
          Math.abs(p.x) <= 1.1 &&
          Math.abs(p.y) <= 1.1;
        labels.push({
          id: sl.id,
          kind: 'sun',
          text: sl.text,
          x: r.left + (p.x * 0.5 + 0.5) * r.width,
          y: r.top + (-p.y * 0.5 + 0.5) * r.height,
          visible,
          isPreview: false,
          ...(sl.fontSizePx ? { fontSizePx: sl.fontSizePx } : {}),
        });
      });
    }

    const sig = labels.length ? JSON.stringify(labels) : '';
    if (sig === this.lastMeasureLabelsSig) return;
    this.lastMeasureLabelsSig = sig;
    this.callbacks.onMeasureLabelsChange(labels);
  }

  private pickObjectHit(
    e: PointerEvent
  ): { point: THREE.Vector3; obj: SceneObject | null } | null {
    this.ptr(e);
    const h = this.ray.intersectObjects(
      this.objs.map((o) => o.h),
      true
    )[0];
    if (!h) return null;
    let cur: THREE.Object3D | null = h.object;
    let found: SceneObject | undefined;
    while (cur && !(found = this.objs.find((v) => v.h === cur))) {
      cur = cur.parent;
    }
    return { point: h.point.clone(), obj: found ?? null };
  }

  private pickFloorPlanePoint(e: PointerEvent): THREE.Vector3 | null {
    this.ptr(e);
    const piso = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const p = new THREE.Vector3();
    if (
      this.ray.ray.intersectPlane(piso, p) &&
      Math.abs(p.x) <= 200 &&
      Math.abs(p.z) <= 200
    ) {
      return p;
    }
    return null;
  }

  private pickMeasurePoint(e: PointerEvent): THREE.Vector3 | null {
    this.ptr(e);
    const rect = this.renderer.domElement.getBoundingClientRect();
    const useSnap = this.vertexSnap && !e.altKey;

    const cotaY = this.workspaceMode === '2d' ? 0.002 : 0.015;
    if (this.measureKind === 'cota') {
      let p: THREE.Vector3 | null = null;
      const snap = useSnap
        ? findBestScreenSnap(e.clientX, e.clientY, rect, this.camera, this.ray.ray, this.objs)
        : null;
      if (snap) {
        p = new THREE.Vector3(snap.worldPoint.x, cotaY, snap.worldPoint.z);
        this.showSnapMarker(p, snap.kind, snap.obj.nombre);
      } else {
        this.hideSnapMarker();
        const objHit = this.pickObjectHit(e);
        if (objHit) {
          p = new THREE.Vector3(objHit.point.x, cotaY, objHit.point.z);
        } else {
          const floorHit = this.pickFloorPlanePoint(e);
          if (!floorHit) return null;
          const sn = (v: number) =>
            this.paso ? Math.round(v / this.paso) * this.paso : v;
          p = new THREE.Vector3(sn(floorHit.x), cotaY, -sn(-floorHit.z));
        }
      }
      if (e.shiftKey && this.measurePoints.length === 1) {
        const start = this.measurePoints[0];
        if (Math.abs(p.x - start.x) >= Math.abs(p.z - start.z)) {
          p.z = start.z;
        } else {
          p.x = start.x;
        }
      }
      return p;
    }

    if (this.measureKind === 'ang') {
      const floorOnly =
        this.measurePoints.length === 2 && (this.isAngleFloorSnap || e.shiftKey);
      const snap = useSnap
        ? findBestScreenSnap(e.clientX, e.clientY, rect, this.camera, this.ray.ray, this.objs, {
            maxY: floorOnly ? 0.03 : undefined,
          })
        : null;
      if (snap) {
        this.showSnapMarker(snap.worldPoint, snap.kind, snap.obj.nombre);
        return snap.worldPoint;
      }
      this.hideSnapMarker();
      if (floorOnly) {
        return this.pickFloorPlanePoint(e);
      }
      const objHit = this.pickObjectHit(e);
      if (objHit) return objHit.point;
      return this.pickFloorPlanePoint(e);
    }

    const snap = useSnap
      ? findBestScreenSnap(e.clientX, e.clientY, rect, this.camera, this.ray.ray, this.objs)
      : null;
    if (snap) {
      this.showSnapMarker(snap.worldPoint, snap.kind, snap.obj.nombre);
      return snap.worldPoint;
    }
    this.hideSnapMarker();
    const objHit = this.pickObjectHit(e);
    if (objHit) return objHit.point;
    if (this.workspaceMode === '2d') {
      const floorHit = this.pickFloorPlanePoint(e);
      if (!floorHit) return null;
      const sn = (v: number) =>
        this.paso ? Math.round(v / this.paso) * this.paso : v;
      return new THREE.Vector3(sn(floorHit.x), 0.002, -sn(-floorHit.z));
    }
    return null;
  }

  private actualizarMedicionPreview(e: PointerEvent): void {
    if (!this.measureMode) return;
    const hit = this.pickMeasurePoint(e);
    if (!hit || !this.measurePoints.length || !this.measurePreview) return;

    if (this.measureKind === 'ang') {
      if (this.measurePoints.length === 1) {
        this.actualizarVisualMedicion(
          this.measurePreview,
          this.measurePoints[0],
          hit
        );
      } else if (this.measurePoints.length === 2) {
        this.actualizarVisualMedicion(
          this.measurePreview,
          this.measurePoints[0],
          this.measurePoints[1],
          hit
        );
      }
    } else if (this.measureKind === 'cota') {
      this.actualizarVisualMedicion(
        this.measurePreview,
        this.measurePoints[0],
        hit
      );
    } else {
      const start = this.measurePoints[0];
      const target = this.measureParallel
        ? new THREE.Vector3(hit.x, start.y, hit.z)
        : hit;
      this.actualizarVisualMedicion(this.measurePreview, start, target);
    }
    this.emitMeasureLabels();
  }

  public alternarMedicion(parallel = false): void {
    if (this.pendingPlacement) this.pendingPlacement = null;
    if (this.segmentMode) this.cancelSegmentMode();
    if (this.noteMode) this.noteMode = false;
    if (this.marqueeMode) this.setMarqueeMode(false);
    if (this.relocatingMeasureVertex) this.relocatingMeasureVertex = null;
    if (this.M !== 'o') this.setCameraMode('o');
    if (
      this.measureMode &&
      this.measureKind === 'dist' &&
      this.measureParallel === parallel
    ) {
      this.cancelarPuntoMedicion();
      this.measureMode = false;
      this.measureParallel = false;
    } else {
      if (this.measureMode && this.measureKind !== 'dist') {
        this.cancelarPuntoMedicion();
      }
      this.measureMode = true;
      this.measureKind = 'dist';
      this.measureParallel = parallel;
      this.angleAutoFloorSnap = false;
      this.angleFloorOverride = null;
      if (this.measurePoints.length === 1 && this.measurePreview) {
        const start = this.measurePoints[0];
        const b = this.measureParallel
          ? new THREE.Vector3(
              this.measurePreview.b.x,
              start.y,
              this.measurePreview.b.z
            )
          : this.measurePreview.b;
        this.actualizarVisualMedicion(this.measurePreview, start, b);
        this.emitMeasureLabels();
      }
    }
    if (this.placementMarker) {
      this.placementMarker.visible = this.M === 'o' && !this.measureMode;
    }
    this.needsRender = true;
    this.emitState();
  }

  public alternarMedicionCota(): void {
    if (this.pendingPlacement) this.pendingPlacement = null;
    if (this.segmentMode) this.cancelSegmentMode();
    if (this.noteMode) this.noteMode = false;
    if (this.marqueeMode) this.setMarqueeMode(false);
    if (this.relocatingMeasureVertex) this.relocatingMeasureVertex = null;
    if (this.M !== 'o') this.setCameraMode('o');
    if (this.measureMode && this.measureKind === 'cota') {
      this.cancelarPuntoMedicion();
      this.measureMode = false;
      this.measureKind = 'dist';
    } else {
      this.cancelarPuntoMedicion();
      this.measureMode = true;
      this.measureKind = 'cota';
      this.measureParallel = false;
      this.angleAutoFloorSnap = false;
      this.angleFloorOverride = null;
    }
    if (this.placementMarker) {
      this.placementMarker.visible = this.M === 'o' && !this.measureMode;
    }
    this.needsRender = true;
    this.emitState();
  }

  public alternarMedicionAngulo(): void {
    if (this.pendingPlacement) this.pendingPlacement = null;
    if (this.segmentMode) this.cancelSegmentMode();
    if (this.noteMode) this.noteMode = false;
    if (this.marqueeMode) this.setMarqueeMode(false);
    if (this.relocatingMeasureVertex) this.relocatingMeasureVertex = null;
    if (this.M !== 'o') this.setCameraMode('o');
    if (this.measureMode && this.measureKind === 'ang') {
      this.cancelarPuntoMedicion();
      this.measureMode = false;
      this.measureKind = 'dist';
    } else {
      this.cancelarPuntoMedicion();
      this.measureMode = true;
      this.measureKind = 'ang';
      this.measureParallel = false;
      this.angleAutoFloorSnap = false;
      this.angleFloorOverride = null;
    }
    if (this.placementMarker) {
      this.placementMarker.visible = this.M === 'o' && !this.measureMode;
    }
    this.needsRender = true;
    this.emitState();
  }

  public terminarMedicion(): void {
    if (!this.measureMode) return;
    this.cancelarPuntoMedicion();
    this.hideSnapMarker();
    this.measureMode = false;
    this.measureKind = 'dist';
    this.measureParallel = false;
    if (this.placementMarker) {
      this.placementMarker.visible = this.M === 'o';
    }
    this.needsRender = true;
    this.emitState();
  }

  public cancelarPuntoMedicion(): void {
    if (this.measurePreview) {
      this.disposeMeasureVisual(this.measurePreview);
      this.measurePreview = null;
    }
    this.measurePoints = [];
    this.angleAutoFloorSnap = false;
    this.angleFloorOverride = null;
    this.hideSnapMarker();
    this.needsRender = true;
    this.emitMeasureLabels();
    this.emitState();
  }

  public borrarMediciones(silencioso = false): void {
    const habia = this.measurements.length > 0;
    this.cancelarPuntoMedicion();
    this.selectedMeasureId = null;
    this.selectedMeasureVertexIdx = null;
    this.relocatingMeasureVertex = null;
    this.dragMeasure = null;
    this.measurements.forEach((m) => this.disposeMeasureVisual(m));
    this.measurements = [];
    this.needsRender = true;
    this.emitMeasureLabels();
    if (habia && !silencioso) {
      this.dirty = true;
      this.commit();
      this.planAutoSave();
    }
    this.emitState();
  }

  private registrarPuntoMedicion(e: PointerEvent): void {
    const hit = this.pickMeasurePoint(e);
    if (!hit) {
      this.callbacks.onToast(
        'info',
        this.measureKind === 'ang'
          ? 'Hacé clic sobre un objeto o sobre el piso.'
          : this.measureKind === 'cota'
          ? 'Hacé clic sobre el plano del piso o un objeto.'
          : 'Hacé clic directamente sobre la superficie de un objeto.'
      );
      return;
    }

    if (this.measureKind === 'ang') {
      if (this.measurePoints.length === 0) {
        this.angleAutoFloorSnap = false;
        this.angleFloorOverride = null;
        this.measurePoints = [hit];
        this.measurePreview = this.crearVisualMedicion('ang', hit, hit);
      } else if (this.measurePoints.length === 1) {
        if (hit.distanceTo(this.measurePoints[0]) < 1e-4) {
          this.callbacks.onToast(
            'info',
            'Elegí un vértice separado del primer punto.'
          );
          return;
        }
        this.angleAutoFloorSnap = false;
        this.measurePoints.push(hit);
        this.actualizarVisualMedicion(
          this.measurePreview!,
          this.measurePoints[0],
          hit,
          hit
        );
      } else {
        if (hit.distanceTo(this.measurePoints[1]) < 1e-4) {
          this.callbacks.onToast(
            'info',
            'Elegí un tercer punto separado del vértice.'
          );
          return;
        }
        this.actualizarVisualMedicion(
          this.measurePreview!,
          this.measurePoints[0],
          this.measurePoints[1],
          hit
        );
        this.measurements.push(this.measurePreview!);
        this.measurePreview = null;
        this.measurePoints = [];
        this.angleAutoFloorSnap = false;
        this.angleFloorOverride = null;
        this.dirty = true;
        this.commit();
        this.planAutoSave();
      }
    } else if (this.measureKind === 'cota') {
      if (this.measurePoints.length === 0) {
        this.measurePoints = [hit];
        this.measurePreview = this.crearVisualMedicion('cota', hit, hit);
      } else {
        if (hit.distanceTo(this.measurePoints[0]) < 1e-4) {
          this.callbacks.onToast(
            'info',
            'Elegí un segundo punto separado del primero.'
          );
          return;
        }
        this.actualizarVisualMedicion(
          this.measurePreview!,
          this.measurePoints[0],
          hit
        );
        this.measurements.push(this.measurePreview!);
        this.measurePreview = null;
        this.measurePoints = [];
        this.dirty = true;
        this.commit();
        this.planAutoSave();
      }
    } else if (this.measurePoints.length === 0) {
      this.measurePoints = [hit];
      this.measurePreview = this.crearVisualMedicion('dist', hit, hit);
    } else {
      const start = this.measurePoints[0];
      const target = this.measureParallel
        ? new THREE.Vector3(hit.x, start.y, hit.z)
        : hit;
      this.actualizarVisualMedicion(this.measurePreview!, start, target);
      this.measurements.push(this.measurePreview!);
      this.measurePreview = null;
      this.measurePoints = [];
      this.dirty = true;
      this.commit();
      this.planAutoSave();
    }

    this.needsRender = true;
    this.emitMeasureLabels();
    this.emitState();
  }

  // ==================== OBJ / MTL Import ====================

  private patchMtl(
    mtl: string | null,
    texturas?: Record<string, { name: string; src: string; url: string | null }>
  ): string | null {
    if (!mtl || !texturas) return mtl;
    const catalog = Object.values(texturas);
    catalog.forEach((t) => {
      if (t.src && !t.url) t.url = t.src;
    });
    return mtl.replace(
      /^(\s*(?:map_Kd|map_Ka|map_Ks|map_Ns|map_d|bump|disp|map_bump)\s+)(.+)$/gim,
      (all, prefix: string, value: string) => {
        const raw = value.trim().replace(/^["']|["']$/g, '');
        const clean = raw.replace(/\\/g, '/').split('/').pop()!.toLowerCase();
        const tex = catalog.find(
          (t) => t.name.replace(/\\/g, '/').split('/').pop()!.toLowerCase() === clean
        );
        return tex && tex.url ? prefix + tex.url : all;
      }
    );
  }

  private serializeMeshToObj(
    me: THREE.Mesh,
    objName: string,
    mtlLibs: string[]
  ): { objText: string; usedMaterials: string[] } {
    me.updateMatrixWorld(true);
    const g = me.geometry;
    const P = g.attributes.position;
    const UV = g.attributes.uv;
    const N = g.attributes.normal;
    const ix = g.index;
    const mw = me.matrixWorld;
    const nm = new THREE.Matrix3().getNormalMatrix(mw);
    const v = new THREE.Vector3();
    const fx = (n: number) => String(Math.round(n * 1e5) / 1e5);
    const lines: string[] = [];
    mtlLibs.forEach((lib) => {
      if (lib) lines.push(`mtllib ${lib}`);
    });
    const safeName =
      String(objName || 'pieza')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^A-Za-z0-9_-]+/g, '_') || 'pieza';
    lines.push(`o ${safeName}`);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(mw);
      lines.push(`v ${fx(v.x)} ${fx(v.y)} ${fx(v.z)}`);
    }
    const hasUV = !!UV && UV.count === P.count;
    if (hasUV) {
      for (let i = 0; i < UV.count; i++) {
        lines.push(`vt ${fx(UV.getX(i))} ${fx(UV.getY(i))}`);
      }
    }
    const hasN = !!N && N.count === P.count;
    if (hasN) {
      for (let i = 0; i < N.count; i++) {
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        lines.push(`vn ${fx(v.x)} ${fx(v.y)} ${fx(v.z)}`);
      }
    }
    const totalIdx = ix ? ix.count : P.count;
    const gr = g.groups.length
      ? g.groups
      : [{ start: 0, count: totalIdx, materialIndex: 0 }];
    const ref = (j: number) =>
      `${j + 1}${hasUV ? `/${j + 1}` : ''}${hasN ? `${hasUV ? '/' : '//'}${j + 1}` : ''}`;
    const mats = Array.isArray(me.material) ? me.material : [me.material];
    const usedMaterials = new Set<string>();
    for (const q of gr) {
      const mat = mats[q.materialIndex ?? 0];
      if (mat && mat.name) {
        lines.push(`usemtl ${mat.name}`);
        usedMaterials.add(mat.name);
      }
      const end = Math.min(q.start + q.count, totalIdx);
      for (let i = q.start; i + 2 < end; i += 3) {
        const a = ix ? ix.getX(i) : i;
        const b = ix ? ix.getX(i + 1) : i + 1;
        const c = ix ? ix.getX(i + 2) : i + 2;
        lines.push(`f ${ref(a)} ${ref(b)} ${ref(c)}`);
      }
    }
    return {
      objText: lines.join('\n') + '\n',
      usedMaterials: [...usedMaterials],
    };
  }

  private cleanImportedPartName(raw: string, fallback: string): string {
    const cleaned = String(raw || '')
      .replace(/^\d+_/, '')
      .replace(/_/g, ' ')
      .trim();
    return cleaned || fallback;
  }

  private filterTexturesForMtl(
    mtl: string | null,
    texturas: Record<string, { name: string; src: string; url: string | null }>
  ): Record<string, { name: string; src: string; url: string | null }> {
    if (!mtl) return {};
    const out: Record<string, { name: string; src: string; url: string | null }> = {};
    const lowerMtl = mtl.toLowerCase();
    Object.entries(texturas || {}).forEach(([k, t]) => {
      const base = t.name.replace(/\\/g, '/').split('/').pop()!.toLowerCase();
      if (t.src && lowerMtl.includes(base)) {
        out[k] = { name: t.name, src: t.src, url: null };
      }
    });
    return out;
  }

  private colocarMallaEnCursor(id: string, tipo: string, p: Vec3): void {
    const M0 = this.meshLib[id];
    if (!M0) return;
    try {
      const mtlPreparado = this.patchMtl(M0.mtl, M0.texturas);
      const L = new OBJLoader();
      if (mtlPreparado) {
        const mt = new MTLLoader().parse(mtlPreparado, '');
        mt.preload();
        L.setMaterials(mt);
      }
      const parsed = L.parse(M0.obj);
      const meshes: THREE.Mesh[] = [];
      parsed.traverse((ch) => {
        const me = ch as THREE.Mesh;
        if (me.isMesh && me.geometry?.attributes.position?.count) {
          meshes.push(me);
        }
      });
      if (!meshes.length) throw new Error('modelo vacío');

      if (meshes.length >= 2 && meshes.length <= 64) {
        parsed.updateMatrixWorld(true);
        const bAll = new THREE.Box3();
        meshes.forEach((me) => bAll.expandByObject(me));
        const cAll = bAll.getCenter(new THREE.Vector3());
        const mtlLibs = (
          (parsed as THREE.Group & { materialLibraries?: string[] }).materialLibraries || []
        ).filter(Boolean);

        const created: SceneObject[] = [];
        const baseLabel = tipo || 'Modelo 3D';

        meshes.forEach((me, idx) => {
          const bm = new THREE.Box3().setFromObject(me);
          if (bm.isEmpty()) return;
          const cm = bm.getCenter(new THREE.Vector3());
          const partPos: Vec3 = {
            x: Math.round((p.x + (cm.x - cAll.x)) * 1e6) / 1e6,
            y: Math.round((p.y - (cm.z - cAll.z)) * 1e6) / 1e6,
            z: Math.round((p.z + (bm.min.y - bAll.min.y)) * 1e6) / 1e6,
          };
          const partName = this.cleanImportedPartName(
            me.name,
            `${baseLabel} ${idx + 1}`
          );
          const { objText } = this.serializeMeshToObj(me, partName, mtlLibs);
          const subId = `m${++this.meshc}`;
          this.meshLib[subId] = {
            obj: objText,
            mtl: M0.mtl,
            texturas: this.filterTexturesForMtl(M0.mtl, M0.texturas || {}),
          };
          try {
            const partObj = this.crearMalla(objText, M0.mtl, subId, {
              p: partPos,
              nombre: partName,
            });
            created.push(partObj);
          } catch {
            delete this.meshLib[subId];
          }
        });

        if (created.length >= 2) {
          delete this.meshLib[id];
          const grp: SceneGroup = {
            id: ++this.gcnt,
            nombre: baseLabel,
            lk: false,
            gi: 0,
            inc: 0,
          };
          this.grupos.push(grp);
          created.forEach((o) => {
            o.g = grp;
          });
          this.elegir(null, grp);
          this.scheduleCommit();
          this.callbacks.onToast(
            'success',
            `Modelo importado como grupo «${baseLabel}» (${created.length} piezas).`
          );
          return;
        }
        if (created.length === 1) {
          delete this.meshLib[id];
          this.elegir(created[0]);
          this.scheduleCommit();
          return;
        }
      }

      const obj = this.crearMalla(M0.obj, M0.mtl, id, {
        p,
        nombre: tipo || 'Modelo 3D',
      });
      this.elegir(obj);
      this.scheduleCommit();
    } catch {
      this.callbacks.onToast('error', 'No se pudo colocar ese modelo 3D.');
    }
  }

  private crearMalla(
    objTxt: string,
    mtlTxt: string | null,
    id: string,
    st: Partial<SceneObject>
  ): SceneObject {
    const entry = this.meshLib[id];
    const mtlPreparado = this.patchMtl(mtlTxt, entry?.texturas);
    const L = new OBJLoader();
    if (mtlPreparado) {
      const mt = new MTLLoader().parse(mtlPreparado, '');
      mt.preload();
      L.setMaterials(mt);
    }
    const ob = L.parse(objTxt);
    ob.traverse((c) => {
      const me = c as THREE.Mesh;
      if (me.isMesh) {
        if (!mtlPreparado) {
          me.material = new THREE.MeshPhysicalMaterial({
            color: 0x9ca3af,
            roughness: 0.6,
          });
        }
        const mats = Array.isArray(me.material) ? me.material : [me.material];
        mats.forEach((x) => (x.side = THREE.DoubleSide));
      }
    });

    let nm = 0;
    ob.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) nm++;
    });
    if (!nm) throw new Error('modelo vacío');

    const b = new THREE.Box3().setFromObject(ob);
    const s = b.getSize(new THREE.Vector3());
    const c = b.getCenter(new THREE.Vector3());
    (['x', 'y', 'z'] as const).forEach((k) => (s[k] = Math.max(s[k], 0.001)));
    ob.scale.set(1 / s.x, 1 / s.y, 1 / s.z);
    ob.position.set(-c.x / s.x, -b.min.y / s.y, -c.z / s.z);
    const g = new THREE.Group();
    g.add(ob);
    const base: Vec3 = { x: s.x, y: s.z, z: s.y };
    if (!mtlPreparado) {
      const poly = polyhedronFromObj(objTxt, base);
      if (poly && poly.faces.length <= 600) {
        const { offsetLocal, d: bd } = polyhedronToObjAndBounds(poly);
        const edgeGeo = buildPolygonEdgeGeometryFromPolyhedron(poly, offsetLocal, bd);
        this.attachPolyEdgeOverlay(g, edgeGeo);
      }
    }
    const defaults: Partial<SceneObject> = {
      ...(!mtlPreparado && !st.co ? { co: '#9ca3af' } : {}),
      ...st,
      mesh: id,
    };
    const obj = this.mk('Malla', g, base, defaults);
    this.paint(obj, !mtlPreparado);
    return obj;
  }

  public async importObjFiles(fileList: FileList | File[]): Promise<void> {
    const fs = [...fileList];
    const o = fs.find((f) => /\.obj$/i.test(f.name));
    const m = fs.find((f) => /\.mtl$/i.test(f.name));
    if (!o) {
      this.callbacks.onToast('warning', 'Seleccioná al menos un archivo .obj.');
      return;
    }
    if (this.M !== 'o') this.setCameraMode('o');
    if (o.size > 20 * 1024 * 1024 || (m && m.size > 5 * 1024 * 1024)) {
      this.callbacks.onToast(
        'error',
        'El modelo supera el límite recomendado de 20 MB (.obj) o 5 MB (.mtl).'
      );
      return;
    }
    const imgs = fs.filter((f) => /\.(jpg|jpeg|png|bmp|webp)$/i.test(f.name));
    if (
      imgs.some((f) => f.size > 15 * 1024 * 1024) ||
      imgs.reduce((n, f) => n + f.size, 0) > 30 * 1024 * 1024
    ) {
      this.callbacks.onToast(
        'error',
        'Las imágenes superan el límite recomendado de 30 MB en total.'
      );
      return;
    }

    const texturas: Record<string, { name: string; src: string; url: string | null }> = {};
    try {
      for (const f of imgs) {
        const src = await new Promise<string>((res, rej) => {
          const fr = new FileReader();
          fr.onload = () => res(String(fr.result));
          fr.onerror = () => rej(fr.error);
          fr.readAsDataURL(f);
        });
        texturas[f.name.toLowerCase()] = { name: f.name, src, url: null };
      }
    } catch {
      this.callbacks.onToast('error', 'No se pudo leer una de las imágenes del modelo.');
      return;
    }

    const id = `m${++this.meshc}`;
    this.meshLib[id] = {
      obj: await o.text(),
      mtl: m ? await m.text() : null,
      texturas,
    };

    try {
      // Validate parsing right away
      const testMtl = this.patchMtl(this.meshLib[id].mtl, texturas);
      const L = new OBJLoader();
      if (testMtl) {
        const mt = new MTLLoader().parse(testMtl, '');
        mt.preload();
        L.setMaterials(mt);
      }
      const parsed = L.parse(this.meshLib[id].obj);
      let count = 0;
      parsed.traverse((ch) => {
        if ((ch as THREE.Mesh).isMesh) count++;
      });
      if (!count) throw new Error('vacío');

      this.pendingPlacement = {
        kind: 'malla',
        id,
        tipo: o.name.replace(/\.obj$/i, '') || 'Modelo 3D',
      };
      this.emitState();
    } catch {
      delete this.meshLib[id];
      this.callbacks.onToast(
        'error',
        'No se pudo leer ese modelo 3D. Revisá que sea un archivo .obj válido.'
      );
    }
  }

  private mallasUsadas(): Record<string, MeshLibEntry> {
    const r: Record<string, MeshLibEntry> = {};
    this.objs.forEach((o) => {
      const m = o.mesh && this.meshLib[o.mesh];
      if (!m || !o.mesh) return;
      const texturas: Record<string, { name: string; src: string; url: string | null }> = {};
      Object.values(m.texturas || {}).forEach((t) => {
        if (t.src) texturas[t.name.toLowerCase()] = { name: t.name, src: t.src, url: null };
      });
      r[o.mesh] = { obj: m.obj, mtl: m.mtl || null, texturas };
    });
    return r;
  }

  // ==================== 3D Sticky Notes ====================

  private disposeStickyNoteVisual(n: StickyNoteVisual): void {
    this.scene.remove(n.group);
    n.pin.geometry.dispose();
    (n.pin.material as THREE.Material).dispose();
    n.tip.geometry.dispose();
    (n.tip.material as THREE.Material).dispose();
    n.line.geometry.dispose();
    (n.line.material as THREE.Material).dispose();
  }

  public borrarNotas(silencioso = false): void {
    const habia = this.stickyNotes.length > 0;
    this.stickyNotes.forEach((n) => this.disposeStickyNoteVisual(n));
    this.stickyNotes = [];
    this.selectedNoteId = null;
    this.dragNotePin = null;
    this.needsRender = true;
    this.emitStickyNoteViews();
    if (habia && !silencioso) {
      this.dirty = true;
      this.commit();
      this.planAutoSave();
    }
    if (!silencioso) this.emitState();
  }

  private pruneOrphanStickyNotes(): void {
    const valid = new Set(this.objs);
    const keep: StickyNoteVisual[] = [];
    this.stickyNotes.forEach((n) => {
      if (valid.has(n.targetObj)) {
        keep.push(n);
      } else {
        this.disposeStickyNoteVisual(n);
        if (this.selectedNoteId === n.id) this.selectedNoteId = null;
      }
    });
    this.stickyNotes = keep;
    this.emitStickyNoteViews();
  }

  private crearVisualNota(params: {
    id?: string;
    targetObj: SceneObject;
    text: string;
    anchor: Vec3;
    offset: Vec3;
    color: StickyNoteColor;
    minimized?: boolean;
  }): StickyNoteVisual {
    const id = params.id || `n_${++this.noteIdc}`;
    const numId = parseInt(id.replace(/\D+/g, ''), 10);
    if (Number.isFinite(numId)) this.noteIdc = Math.max(this.noteIdc, numId);

    const hex = STICKY_NOTE_HEX[params.color] ?? STICKY_NOTE_HEX.amber;
    const group = new THREE.Group();
    const pinR = this.workspaceMode === '2d' ? 0.0014 : 0.045;
    const tipR = this.workspaceMode === '2d' ? 0.001 : 0.028;
    const pin = new THREE.Mesh(
      new THREE.SphereGeometry(pinR, 14, 10),
      new THREE.MeshBasicMaterial({ color: hex, depthTest: false })
    );
    pin.renderOrder = 1006;

    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(tipR, 10, 8),
      new THREE.MeshBasicMaterial({ color: hex, depthTest: false })
    );
    tip.renderOrder = 1006;

    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]),
      new THREE.LineBasicMaterial({
        color: hex,
        depthTest: false,
        transparent: true,
        opacity: 0.9,
      })
    );
    line.renderOrder = 1005;
    line.frustumCulled = false;

    const minimized = !!params.minimized;
    group.add(line, pin, tip);
    group.visible = this.notesVisible && !minimized;
    this.scene.add(group);

    const vis: StickyNoteVisual = {
      id,
      targetObj: params.targetObj,
      text: params.text,
      anchor: { ...params.anchor },
      offset: { ...params.offset },
      color: params.color,
      minimized,
      group,
      pin,
      tip,
      line,
    };
    return vis;
  }

  private getNoteWorldPoints(n: StickyNoteVisual): {
    anchorW: THREE.Vector3;
    tipW: THREE.Vector3;
  } {
    n.targetObj.h.updateMatrixWorld(true);
    const anchorW = new THREE.Vector3(
      n.anchor.x,
      n.anchor.y,
      n.anchor.z
    ).applyMatrix4(n.targetObj.h.matrixWorld);
    const tipW = anchorW
      .clone()
      .add(new THREE.Vector3(n.offset.x, n.offset.z, -n.offset.y));
    return { anchorW, tipW };
  }

  private refreshStickyNotePositions(): void {
    this.stickyNotes.forEach((n) => {
      n.group.visible = this.notesVisible && !n.minimized;
      if (!n.group.visible) return;
      const { anchorW, tipW } = this.getNoteWorldPoints(n);
      const isSel = n.id === this.selectedNoteId;
      const hex = STICKY_NOTE_HEX[n.color] ?? STICKY_NOTE_HEX.amber;

      n.pin.position.copy(anchorW);
      n.tip.position.copy(tipW);
      const scale2D = this.workspaceMode === '2d' ? this.markerScale2D : 1;
      n.pin.scale.setScalar(
        (isSel ? (this.workspaceMode === '2d' ? 1.35 : 1.45) : 1) * scale2D
      );
      n.tip.scale.setScalar(
        (isSel ? (this.workspaceMode === '2d' ? 1.25 : 1.35) : 1) * scale2D
      );

      (n.pin.material as THREE.MeshBasicMaterial).color.setHex(
        isSel ? 0xffffff : hex
      );
      (n.tip.material as THREE.MeshBasicMaterial).color.setHex(hex);
      (n.line.material as THREE.LineBasicMaterial).color.setHex(hex);

      const pos = n.line.geometry.getAttribute('position') as THREE.BufferAttribute;
      if (pos) {
        pos.setXYZ(0, anchorW.x, anchorW.y, anchorW.z);
        pos.setXYZ(1, tipW.x, tipW.y, tipW.z);
        pos.needsUpdate = true;
      }
    });
    this.needsRender = true;
  }

  private emitStickyNoteViews(): void {
    if (!this.renderer) return;
    if (!this.notesVisible || !this.stickyNotes.length) {
      if (this.lastStickyNotesSig === '') return;
      this.lastStickyNotesSig = '';
      this.callbacks.onStickyNotesChange([]);
      return;
    }
    const r = this.renderer.domElement.getBoundingClientRect();
    const views: StickyNoteOverlayView[] = this.stickyNotes.map((n) => {
      const { anchorW, tipW } = this.getNoteWorldPoints(n);
      const pTip = tipW.clone().project(this.camera);
      const pPin = anchorW.clone().project(this.camera);
      const visible =
        !n.minimized &&
        pTip.z >= -1 &&
        pTip.z <= 1 &&
        Math.abs(pTip.x) <= 1.2 &&
        Math.abs(pTip.y) <= 1.2;
      return {
        id: n.id,
        targetUid: this.uidOf(n.targetObj),
        targetName: n.targetObj.nombre,
        text: n.text,
        color: n.color,
        x: (pTip.x * 0.5 + 0.5) * r.width,
        y: (-pTip.y * 0.5 + 0.5) * r.height,
        anchorX: (pPin.x * 0.5 + 0.5) * r.width,
        anchorY: (-pPin.y * 0.5 + 0.5) * r.height,
        visible,
        selected: n.id === this.selectedNoteId,
        minimized: n.minimized,
      };
    });
    const sig = JSON.stringify(views);
    if (sig === this.lastStickyNotesSig) return;
    this.lastStickyNotesSig = sig;
    this.callbacks.onStickyNotesChange(views);
  }

  private buildNoteItemView(n: StickyNoteVisual): StickyNoteItemView {
    return {
      id: n.id,
      targetUid: this.uidOf(n.targetObj),
      targetName: n.targetObj.nombre,
      text: n.text,
      color: n.color,
      anchor: { ...n.anchor },
      offset: { ...n.offset },
      minimized: n.minimized,
    };
  }

  public alternarModoNota(): void {
    if (this.M !== 'o') this.setCameraMode('o');
    if (this.pendingPlacement) this.pendingPlacement = null;
    if (this.segmentMode) this.cancelSegmentMode();
    if (this.measureMode) this.terminarMedicion();
    if (this.relocatingMeasureVertex) this.relocatingMeasureVertex = null;
    if (this.marqueeMode) this.setMarqueeMode(false);

    this.noteMode = !this.noteMode;
    if (this.noteMode && !this.notesVisible) {
      this.notesVisible = true;
    }
    this.refreshStickyNotePositions();
    this.emitStickyNoteViews();
    this.emitState();
  }

  public cancelNoteMode(): void {
    if (!this.noteMode) return;
    this.noteMode = false;
    this.emitState();
  }

  public setNotesVisible(visible: boolean): void {
    this.notesVisible = visible;
    this.refreshStickyNotePositions();
    this.emitStickyNoteViews();
    this.emitState();
  }

  private pickStickyNotePin(e: { clientX: number; clientY: number }): StickyNoteVisual | null {
    if (!this.renderer || !this.notesVisible || !this.stickyNotes.length) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    let best: { n: StickyNoteVisual; score: number } | null = null;
    const tmp = new THREE.Vector3();

    this.stickyNotes.forEach((n) => {
      if (n.minimized) return;
      tmp.copy(n.pin.position).project(this.camera);
      if (tmp.z < -1 || tmp.z > 1) return;
      const sx = rect.left + (tmp.x * 0.5 + 0.5) * rect.width;
      const sy = rect.top + (-tmp.y * 0.5 + 0.5) * rect.height;
      const distPx = Math.hypot(sx - e.clientX, sy - e.clientY);
      if (distPx <= 16) {
        const bonus = n.id === this.selectedNoteId ? -3 : 0;
        const score = distPx + bonus;
        if (!best || score < best.score) best = { n, score };
      }
    });
    return best ? (best as { n: StickyNoteVisual }).n : null;
  }

  private colocarNotaEnEvento(e: PointerEvent): void {
    const hit = this.pickObjectHit(e);
    if (!hit || !hit.obj) {
      this.callbacks.onToast(
        'info',
        'Hacé clic directamente sobre el objeto al que querés vincular la nota.'
      );
      return;
    }
    hit.obj.h.updateMatrixWorld(true);
    const local = hit.obj.h.worldToLocal(hit.point.clone());
    const n = this.crearVisualNota({
      targetObj: hit.obj,
      text: '',
      anchor: { x: local.x, y: local.y, z: local.z },
      offset:
        this.workspaceMode === '2d'
          ? { x: 0.03, y: -0.02, z: 0.006 }
          : { x: 0.28, y: -0.18, z: 0.42 },
      color: 'amber',
    });
    this.stickyNotes.push(n);
    this.noteMode = false;
    this.notesVisible = true;
    this.selectedNoteId = n.id;
    this.refreshStickyNotePositions();
    this.dirty = true;
    this.commit();
    this.planAutoSave();
    this.emitStickyNoteViews();
    this.emitState();
    this.callbacks.onNoteCreated?.(n.id);
  }

  public addNoteToObject(
    uid: number,
    text = '',
    color: StickyNoteColor = 'amber'
  ): string | null {
    const obj = this.getObjectByUid(uid);
    if (!obj) return null;
    obj.h.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(obj.inner);
    const topCenterW = new THREE.Vector3(
      (bb.min.x + bb.max.x) / 2,
      bb.max.y,
      (bb.min.z + bb.max.z) / 2
    );
    const local = obj.h.worldToLocal(topCenterW);
    const sameObjCount = this.stickyNotes.filter((x) => x.targetObj === obj).length;
    const is2DMode = this.workspaceMode === '2d';
    const n = this.crearVisualNota({
      targetObj: obj,
      text,
      anchor: { x: local.x, y: local.y, z: local.z },
      offset: is2DMode
        ? {
            x: 0.028 + sameObjCount * 0.015,
            y: -0.018,
            z: 0.006,
          }
        : {
            x: 0.25 + sameObjCount * 0.14,
            y: -0.15,
            z: 0.4 + sameObjCount * 0.12,
          },
      color,
    });
    this.stickyNotes.push(n);
    this.notesVisible = true;
    this.selectedNoteId = n.id;
    this.refreshStickyNotePositions();
    this.dirty = true;
    this.commit();
    this.planAutoSave();
    this.emitStickyNoteViews();
    this.emitState();
    this.callbacks.onNoteCreated?.(n.id);
    return n.id;
  }

  public selectNote(id: string | null): void {
    const found = id ? this.stickyNotes.find((n) => n.id === id) || null : null;
    if (!found) id = null;
    let unminimized = false;
    if (id && found) {
      if (found.minimized) {
        found.minimized = false;
        this.notesVisible = true;
        unminimized = true;
      }
      this.sel = null;
      this.selG = null;
      this.selectedMeasureId = null;
      this.selectedMeasureVertexIdx = null;
      this.relocatingMeasureVertex = null;
      if (this.hl) {
        this.scene.remove(this.hl);
        this.hl.dispose();
        this.hl = null;
      }
      if (this.hg) {
        this.scene.remove(this.hg);
        this.hg.dispose();
        this.hg = null;
      }
      this.refreshMeasureSelectionVisuals();
      this.callbacks.onUserSelection?.();
    }
    this.selectedNoteId = id;
    this.refreshStickyNotePositions();
    this.emitStickyNoteViews();
    if (unminimized) {
      this.dirty = true;
      this.scheduleCommit();
    }
    this.emitState();
  }

  public focusNoteTarget(id: string): void {
    const n = this.stickyNotes.find((x) => x.id === id);
    if (!n) return;
    this.elegir(n.targetObj, null, { expandNotes: true });
  }

  public setNoteMinimized(id: string, minimized: boolean): void {
    const n = this.stickyNotes.find((x) => x.id === id);
    if (!n) return;
    n.minimized = minimized;
    if (!minimized && !this.notesVisible) {
      this.notesVisible = true;
    }
    if (minimized && this.selectedNoteId === id) {
      this.selectedNoteId = null;
    }
    this.refreshStickyNotePositions();
    this.emitStickyNoteViews();
    this.dirty = true;
    this.commit();
    this.planAutoSave();
    this.emitState();
  }

  public setAllNotesMinimized(minimized: boolean): void {
    if (!this.stickyNotes.length) return;
    this.stickyNotes.forEach((n) => {
      n.minimized = minimized;
    });
    if (!minimized && !this.notesVisible) {
      this.notesVisible = true;
    }
    if (minimized) {
      this.selectedNoteId = null;
    }
    this.refreshStickyNotePositions();
    this.emitStickyNoteViews();
    this.dirty = true;
    this.commit();
    this.planAutoSave();
    this.emitState();
  }

  public updateStickyNote(
    id: string,
    patch: { text?: string; color?: StickyNoteColor; offset?: Vec3; minimized?: boolean },
    immediateCommit = false
  ): void {
    const n = this.stickyNotes.find((x) => x.id === id);
    if (!n) return;
    if (patch.text !== undefined) n.text = patch.text;
    if (patch.color !== undefined) n.color = patch.color;
    if (patch.offset !== undefined) n.offset = { ...patch.offset };
    if (patch.minimized !== undefined) {
      n.minimized = patch.minimized;
      if (patch.minimized && this.selectedNoteId === id) {
        this.selectedNoteId = null;
      }
    }
    this.refreshStickyNotePositions();
    this.emitStickyNoteViews();
    this.dirty = true;
    if (immediateCommit) {
      this.commit();
      this.planAutoSave();
    } else {
      this.scheduleCommit();
    }
    this.emitState();
  }

  public moveStickyNoteByScreenDelta(id: string, dx: number, dy: number): void {
    const n = this.stickyNotes.find((x) => x.id === id);
    if (!n || !this.renderer) return;
    const { tipW } = this.getNoteWorldPoints(n);
    const dist = Math.max(
      this.workspaceMode === '2d' ? 0.04 : 0.2,
      this.camera.position.distanceTo(tipW)
    );
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const worldH = 2 * Math.tan(fovRad / 2) * dist;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const scale = worldH / Math.max(1, rect.height);

    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0).normalize();
    const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1).normalize();
    const deltaW = right.multiplyScalar(dx * scale).addScaledVector(up, -dy * scale);

    n.offset = {
      x: +(n.offset.x + deltaW.x).toFixed(4),
      y: +(n.offset.y - deltaW.z).toFixed(4),
      z: +(n.offset.z + deltaW.y).toFixed(4),
    };
    this.refreshStickyNotePositions();
    this.emitStickyNoteViews();
    this.dirty = true;
  }

  public commitStickyNoteMove(): void {
    this.commit();
    this.planAutoSave();
    this.emitState();
  }

  public deleteStickyNote(id: string): void {
    const idx = this.stickyNotes.findIndex((x) => x.id === id);
    if (idx === -1) return;
    const [removed] = this.stickyNotes.splice(idx, 1);
    this.disposeStickyNoteVisual(removed);
    if (this.selectedNoteId === id) this.selectedNoteId = null;
    this.dirty = true;
    this.commit();
    this.planAutoSave();
    this.emitStickyNoteViews();
    this.emitState();
  }

  // ==================== Undo / Redo & Autosave ====================

  private snap(): HistoryFrame['s'] {
    return {
      dim: { ...this.dim },
      colDef: this.colDef,
      shadowDef: this.shadowDef,
      sunElevationDeg: this.sunElevationDeg,
      sunAzimuthDeg: this.sunAzimuthDeg,
      showSunGuide: this.showSunGuide,
      grupos: this.grupos.map((g) => ({
        g,
        nombre: g.nombre,
        lk: g.lk,
        gi: g.gi ?? 0,
        inc: g.inc ?? 0,
      })),
      objs: this.objs.map((o) => ({
        o,
        tipo: o.tipo,
        nombre: o.nombre,
        p: { ...o.p },
        d: { ...o.d },
        base: { ...o.base },
        gi: o.gi,
        inc: o.inc,
        roll: o.roll || 0,
        co: o.co,
        wf: o.wf,
        opacity: o.opacity ?? 1,
        shininess: o.shininess ?? 40,
        specularColor: o.specularColor || '#ffffff',
        showDims: !!o.showDims,
        castShadow: !!o.castShadow,
        showSunRay: !!o.showSunRay,
        lk: o.lk,
        col: !!o.col,
        pts: o.pts ? o.pts.map((a) => [...a] as [number, number]) : null,
        f0: o.f0,
        sg: o.sg,
        mesh: o.mesh,
        exacto: o.exacto,
        txt: o.txt ? { ...o.txt } : null,
        tex: o.tex ? { ...o.tex } : null,
        g: o.g,
      })),
      mediciones: this.measurements.map((m) => ({
        kind: m.kind,
        a: { x: m.a.x, y: m.a.y, z: m.a.z },
        b: { x: m.b.x, y: m.b.y, z: m.b.z },
        ...(m.c ? { c: { x: m.c.x, y: m.c.y, z: m.c.z } } : {}),
      })),
      notas: this.stickyNotes.map((n) => ({
        id: n.id,
        targetObj: n.targetObj,
        text: n.text,
        anchor: { ...n.anchor },
        offset: { ...n.offset },
        color: n.color,
        minimized: n.minimized,
      })),
    };
  }

  private skey(q: HistoryFrame['s']): string {
    return JSON.stringify([
      q.dim,
      q.colDef,
      q.shadowDef,
      q.sunElevationDeg,
      q.sunAzimuthDeg,
      q.showSunGuide,
      q.grupos.map((x) => [x.g.id, x.nombre, x.lk, x.gi, x.inc]),
      q.objs.map((x) => [
        this.uidOf(x.o),
        x.tipo,
        x.nombre,
        x.p,
        x.d,
        x.base,
        x.gi,
        x.inc,
        x.roll,
        x.co,
        x.wf,
        x.opacity,
        x.shininess,
        x.specularColor,
        x.showDims,
        x.castShadow,
        x.showSunRay,
        x.lk,
        x.col,
        x.pts,
        x.f0,
        x.sg,
        x.mesh || null,
        x.exacto,
        x.txt,
        x.tex,
        x.g ? x.g.id : null,
      ]),
      q.mediciones.map((m) => [
        m.kind || 'dist',
        m.a.x,
        m.a.y,
        m.a.z,
        m.b.x,
        m.b.y,
        m.b.z,
        m.c ? [m.c.x, m.c.y, m.c.z] : null,
      ]),
      (q.notas || []).map((n) => [
        n.id,
        this.uidOf(n.targetObj),
        n.text,
        n.anchor,
        n.offset,
        n.color,
      ]),
    ]);
  }

  private histReset(): void {
    if (this.commitTimer) clearTimeout(this.commitTimer);
    this.H = [];
    this.R = [];
    const q = this.snap();
    this.cur = { s: q, k: this.skey(q) };
    this.emitState();
  }

  public scheduleCommit(): void {
    if (this.commitTimer) clearTimeout(this.commitTimer);
    this.commitTimer = setTimeout(() => this.commit(), 350);
  }

  private commit(): void {
    if (this.modalPauseCount > 0 || this.drag || this.gizmoDrag || !this.cur) return;
    const q = this.snap();
    const k = this.skey(q);
    if (k === this.cur.k) return;
    this.H.push(this.cur);
    if (this.H.length > MAXH) this.H.shift();
    this.R = [];
    this.cur = { s: q, k };
    this.dirty = true;
    this.planAutoSave();
    this.emitState();
  }

  private geoDe(o: SceneObject): void {
    if (o.tipo === 'Extruido' && o.pts) {
      this.replaceObjectInnerMesh(o, geomExt(o.pts, o.sg), 'Extruido');
    } else if (o.tipo === 'Malla' && o.mesh && this.meshLib[o.mesh]) {
      const M = this.meshLib[o.mesh];
      const poly = polyhedronFromObj(M.obj, o.d);
      if (poly && !M.mtl) {
        const { offsetLocal, d } = polyhedronToObjAndBounds(poly);
        const geo = buildBufferGeometryFromPolyhedron(poly, offsetLocal, d);
        const edgeGeo =
          poly.faces.length <= 600
            ? buildPolygonEdgeGeometryFromPolyhedron(poly, offsetLocal, d)
            : null;
        this.replaceObjectInnerMesh(o, geo, 'Malla', undefined, edgeGeo);
      }
    } else if (SHAPE_DEFS[o.tipo]?.is2D) {
      const geoFn = SHAPE_DEFS[o.tipo]?.geo;
      const geo = o.pts
        ? geomPoly(o.pts)
        : geoFn
        ? unit(geoFn())
        : geomPoly(ptsDe(o.tipo));
      this.replaceObjectInnerMesh(o, geo, o.tipo);
    } else if (
      o.tipo !== 'Punto' &&
      o.tipo !== 'Segmento' &&
      SHAPE_DEFS[o.tipo]?.geo
    ) {
      const geoFn = SHAPE_DEFS[o.tipo]!.geo!;
      this.replaceObjectInnerMesh(o, uvCuerpo(o.tipo, unit(geoFn())), o.tipo);
    }
  }

  private aplicarSnap(q: HistoryFrame['s']): void {
    const keep = new Set(q.objs.map((x) => x.o));
    this.objs.forEach((o) => {
      if (!keep.has(o)) this.liberarObjeto(o);
    });
    if (JSON.stringify(this.dim) !== JSON.stringify(q.dim)) {
      this.dim = { ...q.dim };
      this.rebuildSpace();
    }
    this.colDef = q.colDef;
    this.shadowDef = !!q.shadowDef;
    this.sunElevationDeg = clampSunElevation(q.sunElevationDeg);
    this.sunAzimuthDeg = clampSunAzimuth(q.sunAzimuthDeg);
    this.showSunGuide = !!q.showSunGuide;
    this.grupos = q.grupos.map((x) => {
      x.g.nombre = x.nombre;
      x.g.lk = x.lk;
      x.g.gi = x.gi;
      x.g.inc = x.inc;
      return x.g;
    });
    this.objs = q.objs.map((x) => {
      const o = x.o;
      Object.assign(o, {
        tipo: x.tipo,
        nombre: x.nombre,
        p: { ...x.p },
        d: { ...x.d },
        base: { ...x.base },
        gi: x.gi,
        inc: x.inc,
        roll: x.roll,
        co: x.co,
        wf: x.wf,
        opacity: x.opacity ?? 1,
        shininess: x.shininess ?? 40,
        specularColor: x.specularColor || '#ffffff',
        showDims: !!x.showDims,
        castShadow: !!x.castShadow,
        showSunRay: !!x.showSunRay,
        lk: x.lk,
        col: x.col,
        pts: x.pts ? x.pts.map((a) => [...a] as [number, number]) : null,
        f0: x.f0,
        sg: x.sg,
        mesh: x.mesh,
        exacto: x.exacto,
        txt: x.txt ? { ...x.txt } : null,
        tex: x.tex ? { ...x.tex } : null,
        g: x.g,
      });
      if (o.h.parent !== this.scene) this.scene.add(o.h);
      this.geoDe(o);
      const hasMtl = o.tipo === 'Malla' && !!(o.mesh && this.meshLib[o.mesh]?.mtl);
      this.paint(o, !hasMtl);
      o.tk = '';
      this.ap(o);
      this.txtDib(o);
      return o;
    });
    this.refreshLightingAndSunRays();

    [...this.marc].forEach((o) => {
      if (!this.objs.includes(o)) this.marc.delete(o);
    });
    this.marcVis();
    if (this.sel && this.objs.includes(this.sel)) this.elegir(this.sel);
    else if (!this.sel && this.selG && this.grupos.includes(this.selG)) {
      this.elegir(null, this.selG);
    } else {
      this.elegir(null);
    }
    this.cancelarPuntoMedicion();
    this.selectedMeasureId = null;
    this.selectedMeasureVertexIdx = null;
    this.relocatingMeasureVertex = null;
    this.dragMeasure = null;
    this.measurements.forEach((m) => this.disposeMeasureVisual(m));
    this.measurements = (q.mediciones || []).map((m) =>
      this.crearVisualMedicion(
        m.kind === 'ang' && m.c ? 'ang' : m.kind === 'cota' ? 'cota' : 'dist',
        new THREE.Vector3(m.a.x, m.a.y, m.a.z),
        new THREE.Vector3(m.b.x, m.b.y, m.b.z),
        m.c ? new THREE.Vector3(m.c.x, m.c.y, m.c.z) : undefined
      )
    );
    this.refreshMeasureSelectionVisuals();
    this.emitMeasureLabels();

    this.selectedNoteId = null;
    this.dragNotePin = null;
    this.stickyNotes.forEach((n) => this.disposeStickyNoteVisual(n));
    this.stickyNotes = (q.notas || [])
      .filter((n) => this.objs.includes(n.targetObj))
      .map((n) => this.crearVisualNota(n));
    this.refreshStickyNotePositions();
    this.emitStickyNoteViews();

    this.needsRender = true;
    this.dirty = true;
    this.planAutoSave();
  }

  public deshacer(): void {
    if (this.meshEdit) {
      const me = this.meshEdit;
      if (!me.undoStack.length) return;
      me.redoStack.push(clonePolyhedron(me.poly));
      me.poly = me.undoStack.pop()!;
      this.pruneMeshEditSelections();
      this.syncObjectGeometryDuringMeshEdit(true);
      this.refreshMeshEditVisuals(true);
      this.dirty = true;
      this.planAutoSave();
      this.emitState();
      return;
    }
    this.irA(this.H, this.R);
  }

  public rehacer(): void {
    if (this.meshEdit) {
      const me = this.meshEdit;
      if (!me.redoStack.length) return;
      me.undoStack.push(clonePolyhedron(me.poly));
      me.poly = me.redoStack.pop()!;
      this.pruneMeshEditSelections();
      this.syncObjectGeometryDuringMeshEdit(true);
      this.refreshMeshEditVisuals(true);
      this.dirty = true;
      this.planAutoSave();
      this.emitState();
      return;
    }
    this.irA(this.R, this.H);
  }

  private irA(from: HistoryFrame[], to: HistoryFrame[]): void {
    if (this.commitTimer) clearTimeout(this.commitTimer);
    if (this.modalPauseCount > 0 || this.drag) return;
    this.commit();
    if (!from.length || !this.cur) return;
    to.push(this.cur);
    this.cur = from.pop()!;
    this.aplicarSnap(this.cur.s);
    this.cur = { s: this.cur.s, k: this.skey(this.snap()) };
    this.emitState();
  }

  public planAutoSave(): void {
    if (this.autoTimer) clearTimeout(this.autoTimer);
    this.autoTimer = setTimeout(() => this.autoGuardar(), 1500);
  }

  public autoGuardar(): void {
    if (!this.dirty) return;
    if (this.meshEditDrag) {
      this.planAutoSave();
      return;
    }
    if (
      !this.objs.length &&
      !this.measurements.length &&
      !this.stickyNotes.length &&
      !this.keyframes.length
    ) {
      autoDel();
      return;
    }
    autoPut({ t: Date.now(), j: this.escenaJSON() });
  }

  // ==================== Serialization & Import / Export ====================

  private serializeCurrentSingleSheet(): SerializedScene {
    const validObjs = this.objs.filter(
      (o) => o.tipo !== 'Malla' || (o.mesh && this.meshLib[o.mesh])
    );
    const objIdxMap = new Map<SceneObject, number>();
    validObjs.forEach((o, idx) => objIdxMap.set(o, idx));

    const notas: StickyNoteSerialized[] = this.stickyNotes
      .filter((n) => objIdxMap.has(n.targetObj))
      .map((n) => ({
        id: n.id,
        targetObjIdx: objIdxMap.get(n.targetObj)!,
        text: n.text,
        anchor: { ...n.anchor },
        offset: { ...n.offset },
        color: n.color,
        ...(n.minimized ? { minimized: true } : {}),
      }));

    return {
      v: 2,
      dim: { ...this.dim },
      colDef: this.colDef,
      ...(this.shadowDef ? { shadowDef: true } : {}),
      sunElevationDeg: this.sunElevationDeg,
      sunAzimuthDeg: this.sunAzimuthDeg,
      ...(this.showSunGuide ? { showSunGuide: true } : {}),
      mediciones: this.measurements.map((m) => ({
        kind: m.kind,
        a: { x: m.a.x, y: m.a.y, z: m.a.z },
        b: { x: m.b.x, y: m.b.y, z: m.b.z },
        ...(m.c ? { c: { x: m.c.x, y: m.c.y, z: m.c.z } } : {}),
      })),
      ...(notas.length ? { notas } : {}),
      grupos: this.grupos.map(({ id, nombre, lk, gi, inc }) => ({
        id,
        nombre,
        lk,
        gi: gi ?? 0,
        inc: inc ?? 0,
      })),
      objs: validObjs.map(
        ({
          tipo,
          nombre,
          p,
          d,
          base,
          gi,
          inc,
          roll,
          co,
          wf,
          opacity,
          shininess,
          specularColor,
          showDims,
          castShadow,
          showSunRay,
          lk,
          g,
          col,
          pts,
          f0,
          sg,
          exacto,
          txt,
          tex,
          mesh,
        }) => ({
          tipo,
          nombre,
          p: { ...p },
          d: { ...d },
          base: { ...base },
          gi,
          inc,
          roll: roll || 0,
          co,
          wf,
          opacity: opacity ?? 1,
          shininess: shininess ?? 40,
          specularColor: specularColor || '#ffffff',
          ...(showDims ? { showDims: true } : {}),
          ...(castShadow ? { castShadow: true } : {}),
          ...(showSunRay ? { showSunRay: true } : {}),
          lk,
          col: !!col,
          pts: pts ? pts.map((a) => [...a] as [number, number]) : null,
          f0,
          sg,
          exacto,
          txt: txt ? { ...txt } : null,
          tex: tex ? { ...tex } : null,
          mesh: mesh || null,
          g: g ? g.id : null,
        })
      ),
    };
  }

  private syncActiveSheetSnapshot(): void {
    if (this.workspaceMode !== '2d') return;
    if (!this.sheets.length) {
      this.sheets = [
        {
          id: `sheet_${this.sheetIdc++}`,
          name: 'Hoja 1',
          orientation: this.sheetOrientation,
          scene: this.serializeCurrentSingleSheet(),
        },
      ];
      this.activeSheetIndex = 0;
      return;
    }
    const idx = clamp(this.activeSheetIndex, 0, this.sheets.length - 1);
    this.activeSheetIndex = idx;
    const prev = this.sheets[idx];
    this.sheets[idx] = {
      ...prev,
      orientation: this.sheetOrientation,
      scene: this.serializeCurrentSingleSheet(),
    };
  }

  public toSerializedScene(): SerializedScene {
    this.syncActiveSheetSnapshot();
    const core = this.serializeCurrentSingleSheet();
    const imagenes = this.imgsUsadas();
    const mallas = this.mallasUsadas();

    const keyframesPayload = this.keyframes.length
      ? {
          keyframes: this.keyframes.map((k) => ({
            id: k.id,
            label: k.label,
            position: { ...k.position },
            target: { ...k.target },
          })),
        }
      : {};

    if (this.workspaceMode === '2d') {
      return {
        ...core,
        ...keyframesPayload,
        mode: '2d',
        orientation: this.sheetOrientation,
        activeSheetIndex: this.activeSheetIndex,
        sheets: this.sheets.map((sh) => ({
          id: sh.id,
          name: sh.name,
          orientation: sh.orientation,
          scene: sh.scene,
        })),
        imagenes,
        mallas,
      };
    }

    return {
      ...core,
      ...keyframesPayload,
      mode: '3d',
      imagenes,
      mallas,
    };
  }

  public escenaJSON(indent?: number): string {
    return JSON.stringify(this.toSerializedScene(), null, indent);
  }

  public async guardarJSON(nom = 'escena'): Promise<boolean> {
    const ok = await downloadBlob(
      new Blob([this.escenaJSON(1)], { type: 'application/json' }),
      `${nom}.json`
    );
    if (ok) {
      this.dirty = false;
      autoDel();
      this.emitState();
    }
    return ok;
  }

  public async exportarObj(nom: string, conMat: boolean): Promise<boolean> {
    if (!this.objs.length) {
      this.callbacks.onToast('warning', 'No hay objetos para exportar.');
      return false;
    }
    const { filename, blob } = buildObjExport(this.objs, nom, conMat);
    return downloadBlob(blob, filename);
  }

  public async capturarPNG(): Promise<void> {
    const hh = [this.hl, this.hg, this.hmBox, ...this.hm].filter(Boolean) as THREE.Object3D[];
    const pmWasVisible = this.placementMarker?.visible ?? false;
    if (this.placementMarker) this.placementMarker.visible = false;
    hh.forEach((x) => (x.visible = false));

    this.renderer.render(this.scene, this.camera);
    const url = this.renderer.domElement.toDataURL('image/png');

    hh.forEach((x) => (x.visible = true));
    if (this.placementMarker) this.placementMarker.visible = pmWasVisible;
    this.needsRender = true;

    const b = atob(url.split(',')[1]);
    const u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    const d = new Date();
    const z = (n: number) => String(n).padStart(2, '0');
    await downloadBlob(
      new Blob([u], { type: 'image/png' }),
      `captura_${this.workspaceMode}_${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(
        d.getHours()
      )}${z(d.getMinutes())}${z(d.getSeconds())}.png`
    );
  }

  private drawRoundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  private renderSheetToDataUrl(orientation: SheetOrientation): string {
    const L = this.dim.x;
    const W = this.dim.y;
    const outW = orientation === 'landscape' ? 1754 : 1240;
    const outH = orientation === 'landscape' ? 1240 : 1754;

    const hh = [this.hl, this.hg, this.hmBox, ...this.hm].filter(Boolean) as THREE.Object3D[];
    const pmWasVisible = this.placementMarker?.visible ?? false;
    const snapWasVisible = this.snapMarker?.visible ?? false;
    const prevBg = this.scene.background;

    if (this.placementMarker) this.placementMarker.visible = false;
    if (this.snapMarker) this.snapMarker.visible = false;
    hh.forEach((x) => (x.visible = false));
    this.scene.background = new THREE.Color(0xffffff);

    const ortho = new THREE.OrthographicCamera(
      -L / 2,
      L / 2,
      W / 2,
      -W / 2,
      0.05,
      50
    );
    ortho.position.set(L / 2, 10, -W / 2);
    ortho.up.set(0, 0, -1);
    ortho.lookAt(L / 2, 0, -W / 2);
    ortho.updateMatrixWorld(true);

    const prevW = this.getWidth();
    const prevH = this.getHeight();
    const prevPR = this.renderer.getPixelRatio();

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(outW, outH, false);
    this.renderer.render(this.scene, ortho);

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(this.renderer.domElement, 0, 0, outW, outH);

    // Project measurement labels onto exported sheet
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    this.measurements.forEach((m) => {
      if (m.kind === 'ang') {
        const arcData = m.c ? this.computeAngleArc(m.a, m.b, m.c) : null;
        if (!arcData) return;
        const proj = arcData.labelPos.clone().project(ortho);
        if (proj.z < -1 || proj.z > 1) return;
        const sx = (proj.x * 0.5 + 0.5) * outW;
        const sy = (-proj.y * 0.5 + 0.5) * outH;
        const pV = arcData.vertex.clone().project(ortho);
        const pM = arcData.arcMid.clone().project(ortho);
        const pCA = arcData.chordA.clone().project(ortho);
        const pCC = arcData.chordC.clone().project(ortho);
        const arcRadiusPdfPx = Math.hypot(
          (pM.x - pV.x) * 0.5 * outW,
          (pM.y - pV.y) * 0.5 * outH
        );
        const openingPdfPx = Math.hypot(
          (pCC.x - pCA.x) * 0.5 * outW,
          (pCC.y - pCA.y) * 0.5 * outH
        );
        const availPdfPx = Math.min(
          arcRadiusPdfPx * 1.15,
          Math.max(openingPdfPx * 0.95, arcRadiusPdfPx * 0.62)
        );
        const fontPx = clamp(Math.round(availPdfPx * 0.44), 10, 22);
        const text = formatoAngulo(arcData.theta);
        ctx.font = `700 ${fontPx}px system-ui, -apple-system, sans-serif`;
        const padX = Math.max(4, Math.round(fontPx * 0.35));
        const tw = ctx.measureText(text).width + padX * 2;
        const th = Math.round(fontPx * 1.35);
        this.drawRoundedRect(ctx, sx - tw / 2, sy - th / 2, tw, th, 4);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#047857';
        ctx.fillText(text, sx, sy + 0.5);
        return;
      }

      if (m.kind === 'cota' && m.a.distanceTo(m.b) < 1e-4) return;
      const worldLabel = m.a.clone().add(m.b).multiplyScalar(0.5);
      const text = formatoDistancia(m.a.distanceTo(m.b), this.measureUnit);
      if (!text) return;
      const proj = worldLabel.project(ortho);
      if (proj.z < -1 || proj.z > 1) return;
      const sx = (proj.x * 0.5 + 0.5) * outW;
      const sy = (-proj.y * 0.5 + 0.5) * outH;
      ctx.font = '600 18px system-ui, -apple-system, sans-serif';
      const padX = 12;
      const tw = ctx.measureText(text).width + padX * 2;
      const th = 28;
      this.drawRoundedRect(ctx, sx - tw / 2, sy - th / 2, tw, th, 7);
      ctx.fillStyle =
        m.kind === 'cota'
          ? 'rgba(14, 165, 233, 0.92)'
          : 'rgba(15, 23, 42, 0.88)';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, sx, sy + 1);
    });

    // Project toggled per-object dimensions onto exported sheet
    this.objs.forEach((o) => {
      if (!o.showDims) return;
      const dims = this.computeObjectDimLabels(o);
      dims.forEach((d) => {
        const proj = d.world.clone().project(ortho);
        if (proj.z < -1 || proj.z > 1) return;
        const sx = (proj.x * 0.5 + 0.5) * outW;
        const sy = (-proj.y * 0.5 + 0.5) * outH;
        ctx.font = '600 15px system-ui, -apple-system, sans-serif';
        const padX = 8;
        const tw = ctx.measureText(d.text).width + padX * 2;
        const th = 23;
        this.drawRoundedRect(ctx, sx - tw / 2, sy - th / 2, tw, th, 5);
        ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.fillText(d.text, sx, sy + 0.5);
      });
    });

    // Project visible sticky notes onto exported sheet
    if (this.notesVisible) {
      const noteBg: Record<StickyNoteColor, string> = {
        amber: '#fef3c7',
        sky: '#e0f2fe',
        emerald: '#d1fae5',
        rose: '#ffe4e6',
        violet: '#ede9fe',
      };
      const noteBorder: Record<StickyNoteColor, string> = {
        amber: '#f59e0b',
        sky: '#0284c7',
        emerald: '#059669',
        rose: '#e11d48',
        violet: '#7c3aed',
      };

      this.stickyNotes.forEach((n) => {
        if (n.minimized || !n.text.trim()) return;
        const { anchorW, tipW } = this.getNoteWorldPoints(n);
        const pTip = tipW.clone().project(ortho);
        const pPin = anchorW.clone().project(ortho);
        if (pTip.z < -1 || pTip.z > 1) return;

        const rawTx = (pTip.x * 0.5 + 0.5) * outW;
        const rawTy = (-pTip.y * 0.5 + 0.5) * outH;
        const ax = clamp((pPin.x * 0.5 + 0.5) * outW, 8, outW - 8);
        const ay = clamp((-pPin.y * 0.5 + 0.5) * outH, 8, outH - 8);

        ctx.font = '500 16px system-ui, -apple-system, sans-serif';
        const maxTextW = 260;
        const wrappedLines: string[] = [];
        for (const para of n.text.split(/\r?\n/)) {
          if (!para) {
            wrappedLines.push('');
            continue;
          }
          const words = para.split(/\s+/);
          let current = '';
          for (const word of words) {
            const candidate = current ? `${current} ${word}` : word;
            if (ctx.measureText(candidate).width <= maxTextW) {
              current = candidate;
            } else {
              if (current) wrappedLines.push(current);
              if (ctx.measureText(word).width <= maxTextW) {
                current = word;
              } else {
                let chunk = '';
                for (const ch of word) {
                  if (ctx.measureText(chunk + ch).width <= maxTextW) {
                    chunk += ch;
                  } else {
                    if (chunk) wrappedLines.push(chunk);
                    chunk = ch;
                  }
                }
                current = chunk;
              }
            }
          }
          if (current) wrappedLines.push(current);
        }

        const lines = wrappedLines.slice(0, 8);
        const maxW = Math.min(
          288,
          Math.max(120, ...lines.map((ln) => ctx.measureText(ln).width + 24))
        );
        const boxH = lines.length * 22 + 20;
        const boxX = clamp(rawTx - 12, 12, outW - maxW - 12);
        const boxY = clamp(rawTy - boxH, 12, outH - boxH - 12);

        const borderCol = noteBorder[n.color] || '#f59e0b';
        const linkX = clamp(rawTx, boxX, boxX + maxW);
        const linkY = clamp(rawTy, boxY, boxY + boxH);

        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(linkX, linkY);
        ctx.stroke();

        ctx.fillStyle = borderCol;
        ctx.beginPath();
        ctx.arc(ax, ay, 4.5, 0, Math.PI * 2);
        ctx.fill();

        this.drawRoundedRect(ctx, boxX, boxY, maxW, boxH, 8);
        ctx.fillStyle = noteBg[n.color] || '#fef3c7';
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        lines.forEach((ln, li) => {
          ctx.fillText(ln, boxX + 12, boxY + 10 + li * 22);
        });
      });
    }

    const dataUrl = canvas.toDataURL('image/png');

    this.scene.background = prevBg;
    this.renderer.setPixelRatio(prevPR);
    this.renderer.setSize(prevW, prevH, false);
    hh.forEach((x) => (x.visible = true));
    if (this.placementMarker) this.placementMarker.visible = pmWasVisible;
    if (this.snapMarker) this.snapMarker.visible = snapWasVisible;
    this.needsRender = true;

    return dataUrl;
  }

  public async exportarPDF(rawName = 'hojas_a4'): Promise<boolean> {
    if (!this.renderer) return false;
    this.syncActiveSheetSnapshot();

    const savedMode = this.workspaceMode;
    const savedOrientation = this.sheetOrientation;
    const savedIndex = this.activeSheetIndex;
    const savedH = [...this.H];
    const savedR = [...this.R];
    const savedCur = this.cur;
    const savedDirty = this.dirty;
    const savedCamPos = this.camera.position.clone();
    const savedTarget = this.controls.target.clone();

    const pages: PdfPageExportInput[] = [];

    try {
      if (savedMode === '2d' && this.sheets.length > 0) {
        for (let i = 0; i < this.sheets.length; i++) {
          const sheet = this.sheets[i];
          if (i !== this.activeSheetIndex) {
            this.sheetOrientation = sheet.orientation;
            this.loadSingleSheetScene(sheet.scene);
            this.activeSheetIndex = i;
          }
          pages.push({
            dataUrl: this.renderSheetToDataUrl(sheet.orientation),
            orientation: sheet.orientation,
          });
        }
      } else {
        const fallbackOrient: SheetOrientation =
          this.dim.x >= this.dim.y ? 'landscape' : 'portrait';
        pages.push({
          dataUrl: this.renderSheetToDataUrl(fallbackOrient),
          orientation: fallbackOrient,
        });
      }
    } finally {
      if (savedMode === '2d' && this.sheets.length > 0 && this.activeSheetIndex !== savedIndex) {
        const orig = this.sheets[savedIndex];
        this.sheetOrientation = savedOrientation;
        this.activeSheetIndex = savedIndex;
        if (orig) this.loadSingleSheetScene(orig.scene);
      }
      this.H = savedH;
      this.R = savedR;
      this.cur = savedCur;
      this.dirty = savedDirty;
      this.camera.position.copy(savedCamPos);
      this.controls.target.copy(savedTarget);
      this.controls.update();
      this.emitMeasureLabels();
      this.emitStickyNoteViews();
      this.emitState();
    }

    const ok = await exportPdfDocument(pages, rawName);
    if (ok) {
      this.callbacks.onToast(
        'success',
        pages.length > 1
          ? `PDF exportado con ${pages.length} hojas A4.`
          : 'PDF exportado correctamente.'
      );
    }
    return ok;
  }

  public async abrirArchivo(f: Blob, rec = false): Promise<boolean> {
    if (f.size > 50 * 1024 * 1024) {
      this.callbacks.onToast(
        'error',
        rec
          ? 'La escena recuperada es demasiado grande.'
          : 'El archivo de escena supera el límite de 50 MB.'
      );
      return false;
    }
    let j: unknown;
    try {
      j = JSON.parse(await f.text());
      if (!validarEscena(j)) throw new Error('inválido');
    } catch {
      this.callbacks.onToast(
        'error',
        rec
          ? 'No se pudo recuperar la escena guardada automáticamente.'
          : 'Ese archivo no es una escena de este programa (.json).'
      );
      return false;
    }
    try {
      await this.cargarEscena(j);
      return true;
    } catch {
      this.callbacks.onToast(
        'error',
        'No se pudo abrir la escena: el archivo parece dañado o incompleto.'
      );
      return false;
    }
  }

  private loadSingleSheetScene(j: SerializedScene): number {
    let dim = { ...j.dim };
    let fallos = 0;

    if (!j.v) {
      const W = dim.z;
      const sw = (q: Vec3): Vec3 => ({ x: q.x, y: q.z, z: q.y });
      dim = sw(dim);
      j.objs.forEach((o) => {
        o.p = { x: o.p.x, y: W - o.p.z, z: o.p.y };
        o.d = sw(o.d);
        o.base = sw(o.base);
      });
    }

    this.dim = dim;
    this.rebuildSpace();
    this.borrarMediciones(true);
    this.borrarNotas(true);
    this.objs.forEach((o) => this.liberarObjeto(o));
    this.objs = [];
    this.marc.clear();
    this.marcVis();
    this.selG = null;
    this.colDef = !!j.colDef;
    this.shadowDef = !!j.shadowDef;
    this.sunElevationDeg = clampSunElevation(
      typeof j.sunElevationDeg === 'number'
        ? j.sunElevationDeg
        : DEFAULT_SUN_ELEVATION_DEG
    );
    this.sunAzimuthDeg = clampSunAzimuth(
      typeof j.sunAzimuthDeg === 'number'
        ? j.sunAzimuthDeg
        : DEFAULT_SUN_AZIMUTH_DEG
    );
    this.showSunGuide = !!j.showSunGuide;

    const gm: Record<number, SceneGroup> = {};
    this.grupos = (j.grupos || []).map(
      (x) =>
        (gm[x.id] = {
          id: x.id,
          nombre: String(x.nombre || 'Grupo'),
          lk: !!x.lk,
          gi: Number.isFinite(x.gi) ? x.gi : 0,
          inc: Number.isFinite(x.inc) ? x.inc : 0,
        })
    );
    this.gcnt = Math.max(0, ...this.grupos.map((g) => +g.id || 0));

    const loadedByIdx: (SceneObject | null)[] = j.objs.map((s) => {
      let o: SceneObject | null = null;
      const st: Partial<SceneObject> = {
        ...s,
        roll: s.roll || 0,
        opacity:
          typeof s.opacity === 'number' && Number.isFinite(s.opacity)
            ? clamp(s.opacity, 0.05, 1)
            : 1,
        shininess:
          typeof s.shininess === 'number' && Number.isFinite(s.shininess)
            ? clamp(s.shininess, 0, 100)
            : 40,
        specularColor: s.specularColor || '#ffffff',
        showDims: !!s.showDims,
        castShadow: !!s.castShadow,
        showSunRay: !!s.showSunRay,
        g: null,
      };
      if (s.tipo === 'Malla') {
        const M = s.mesh ? this.meshLib[s.mesh] : null;
        if (M && s.mesh) {
          try {
            o = this.crearMalla(M.obj, M.mtl, s.mesh, st);
          } catch {
            fallos++;
          }
        } else {
          fallos++;
        }
      } else if (
        SHAPE_DEFS[s.tipo]?.geo ||
        (s.tipo === 'Extruido' && s.pts)
      ) {
        o = this.addPrim(s.tipo, st);
      }
      if (o && s.g != null && gm[s.g]) o.g = gm[s.g];
      if (o && o.tipo === 'Malla') {
        const hasMtl = !!(o.mesh && this.meshLib[o.mesh]?.mtl);
        this.paint(o, !hasMtl);
        this.ap(o);
      }
      return o;
    });

    (j.mediciones || []).forEach((m) =>
      this.measurements.push(
        this.crearVisualMedicion(
          m.kind === 'ang' && m.c ? 'ang' : m.kind === 'cota' ? 'cota' : 'dist',
          new THREE.Vector3(m.a.x, m.a.y, m.a.z),
          new THREE.Vector3(m.b.x, m.b.y, m.b.z),
          m.c ? new THREE.Vector3(m.c.x, m.c.y, m.c.z) : undefined
        )
      )
    );

    (j.notas || []).forEach((n) => {
      const targetObj = loadedByIdx[n.targetObjIdx] ?? null;
      if (!targetObj) return;
      this.stickyNotes.push(
        this.crearVisualNota({
          id: n.id,
          targetObj,
          text: n.text || '',
          anchor: n.anchor,
          offset: n.offset,
          color: n.color || 'amber',
          minimized: !!n.minimized,
        })
      );
    });
    this.refreshStickyNotePositions();
    this.refreshLightingAndSunRays();
    this.limpiarGrupos();
    this.elegir(null);
    return fallos;
  }

  public async cargarEscena(j: SerializedScene, markDirty = false): Promise<void> {
    if (this.meshEdit) this.exitMeshEditMode(false);
    for (const k in this.imgLib) delete this.imgLib[k];
    this.imgc = 0;
    this.meshLib = { ...(j.mallas || {}) };
    Object.values(this.meshLib).forEach((m) => {
      if (!m.texturas) m.texturas = {};
      Object.entries(m.texturas).forEach(([key, t]) => {
        if (typeof t === 'string') {
          m.texturas[key] = { name: key, src: t, url: null };
        } else if (t && typeof t === 'object') {
          t.url = t.url || null;
        }
      });
    });
    this.meshc = Math.max(
      0,
      ...Object.keys(this.meshLib).map((k) => parseInt(k.slice(1)) || 0)
    );

    if (j.imagenes) {
      await Promise.all(
        Object.entries(j.imagenes).map(([id, L]) => {
          this.imgc = Math.max(this.imgc, parseInt(id.slice(1)) || 0);
          return this.nuevaImg(id, L.src, L.name || 'imagen');
        })
      );
    }

    this.workspaceMode = j.mode === '2d' ? '2d' : '3d';
    if (this.workspaceMode === '2d') {
      this.M = 'o';
      this.controls.enabled = true;
      this.paso = 0.01;
      const orient: SheetOrientation =
        j.orientation === 'landscape' ? 'landscape' : 'portrait';
      if (j.sheets && j.sheets.length > 0) {
        this.sheets = j.sheets.map((sh, i) => ({
          id: sh.id || `sheet_${i + 1}`,
          name: sh.name || `Hoja ${i + 1}`,
          orientation: sh.orientation === 'landscape' ? 'landscape' : 'portrait',
          scene: sh.scene,
        }));
        this.activeSheetIndex = clamp(
          j.activeSheetIndex ?? 0,
          0,
          this.sheets.length - 1
        );
      } else {
        this.sheets = [
          {
            id: 'sheet_1',
            name: 'Hoja 1',
            orientation: orient,
            scene: j,
          },
        ];
        this.activeSheetIndex = 0;
      }
      this.sheetIdc = this.sheets.length + 1;
      this.sheetOrientation = this.sheets[this.activeSheetIndex].orientation;
    } else {
      this.sheets = [];
      this.activeSheetIndex = 0;
      this.sheetOrientation = 'portrait';
    }

    this.applyWorkspaceControls();
    const targetScene =
      this.workspaceMode === '2d' && this.sheets[this.activeSheetIndex]
        ? this.sheets[this.activeSheetIndex].scene
        : j;
    const fallos = this.loadSingleSheetScene(targetScene);

    this.stopKeyframeAnimation(true);
    this.keyframes = Array.isArray(j.keyframes)
      ? j.keyframes
          .slice(0, 12)
          .filter(
            (kf) =>
              kf &&
              typeof kf.id === 'string' &&
              kf.position &&
              kf.target
          )
          .map((kf, idx) => ({
            id: String(kf.id).slice(0, 64),
            label: String(kf.label || `Vista ${idx + 1}`).slice(0, 40),
            position: { ...kf.position },
            target: { ...kf.target },
          }))
      : [];

    this.vista(this.workspaceMode === '2d' ? 't' : 'p');
    this.dirty = markDirty;
    this.histReset();
    this.emitMeasureLabels();
    this.emitStickyNoteViews();
    this.emitState();

    if (fallos) {
      this.callbacks.onToast(
        'warning',
        fallos === 1
          ? 'Un modelo 3D de la escena no se pudo cargar.'
          : `${fallos} modelos 3D de la escena no se pudieron cargar.`
      );
    }
  }

  public limpiarEscena(
    mode: WorkspaceMode = '3d',
    orientation: SheetOrientation = 'portrait'
  ): void {
    if (this.meshEdit) this.exitMeshEditMode(false);
    this.stopKeyframeAnimation(true);
    this.keyframes = [];
    this.cancelSegmentMode();
    this.cancelNoteMode();
    this.setMarqueeMode(false);
    this.pendingPlacement = null;
    this.hideSnapMarker();
    this.borrarMediciones(true);
    this.borrarNotas(true);
    this.measureUnit =
      mode === '2d' && this.defaultMeasureUnit === 'm'
        ? 'cm'
        : this.defaultMeasureUnit;
    this.objs.forEach((o) => this.liberarObjeto(o));
    this.objs = [];
    this.grupos = [];
    this.marc.clear();
    this.resetMarcTransient();
    this.marcVis();
    this.selG = null;
    this.gcnt = 0;
    this.colDef = false;
    this.shadowDef = false;
    this.sunElevationDeg = DEFAULT_SUN_ELEVATION_DEG;
    this.sunAzimuthDeg = DEFAULT_SUN_AZIMUTH_DEG;
    this.showSunGuide = false;
    this.cnt = 0;
    this.meshLib = {};
    this.meshc = 0;

    this.workspaceMode = mode;
    this.sheetOrientation = orientation;
    this.M = 'o';
    this.controls.enabled = true;

    if (mode === '2d') {
      this.dim = { ...A4_SIZE_M[orientation] };
      this.paso = 0.01;
      this.sheetIdc = 1;
      this.activeSheetIndex = 0;
      this.sheets = [
        {
          id: `sheet_${this.sheetIdc++}`,
          name: 'Hoja 1',
          orientation,
          scene: this.serializeCurrentSingleSheet(),
        },
      ];
    } else {
      this.dim = { x: 4, y: 3, z: 2.5 };
      this.paso = 0.5;
      this.sheets = [];
      this.activeSheetIndex = 0;
    }

    this.elegir(null);
    this.applyWorkspaceControls();
    this.rebuildSpace();
    this.vista(mode === '2d' ? 't' : 'p');
    this.dirty = false;
    autoDel();
    this.histReset();
    this.emitState();
  }

  // ==================== Multi-Sheet Controls (2D Mode) ====================

  public switchSheet(index: number): void {
    if (this.workspaceMode !== '2d') return;
    if (index < 0 || index >= this.sheets.length || index === this.activeSheetIndex) return;
    this.syncActiveSheetSnapshot();
    this.cancelSegmentMode();
    this.cancelNoteMode();
    this.setMarqueeMode(false);
    this.cancelarColocacion();
    this.terminarMedicion();
    this.activeSheetIndex = index;
    const next = this.sheets[index];
    this.sheetOrientation = next.orientation;
    this.loadSingleSheetScene(next.scene);
    this.vista('t');
    this.histReset();
    this.dirty = true;
    this.planAutoSave();
    this.emitMeasureLabels();
    this.emitStickyNoteViews();
    this.emitState();
  }

  public addSheet(): void {
    if (this.workspaceMode !== '2d') return;
    if (this.sheets.length >= 30) {
      this.callbacks.onToast('warning', 'Máximo 30 hojas por archivo.');
      return;
    }
    this.syncActiveSheetSnapshot();
    const orient = this.sheetOrientation;
    const newSheet: SheetSerialized = {
      id: `sheet_${this.sheetIdc++}_${Date.now().toString(36)}`,
      name: `Hoja ${this.sheets.length + 1}`,
      orientation: orient,
      scene: {
        v: 2,
        dim: { ...A4_SIZE_M[orient] },
        colDef: false,
        mediciones: [],
        grupos: [],
        objs: [],
      },
    };
    this.sheets.push(newSheet);
    const nextIdx = this.sheets.length - 1;
    this.cancelSegmentMode();
    this.cancelNoteMode();
    this.setMarqueeMode(false);
    this.cancelarColocacion();
    this.terminarMedicion();
    this.activeSheetIndex = nextIdx;
    this.sheetOrientation = orient;
    this.loadSingleSheetScene(newSheet.scene);
    this.vista('t');
    this.histReset();
    this.dirty = true;
    this.planAutoSave();
    this.emitMeasureLabels();
    this.emitStickyNoteViews();
    this.emitState();
  }

  public duplicateSheet(index: number): void {
    if (this.workspaceMode !== '2d') return;
    if (index < 0 || index >= this.sheets.length) return;
    if (this.sheets.length >= 30) {
      this.callbacks.onToast('warning', 'Máximo 30 hojas por archivo.');
      return;
    }
    this.syncActiveSheetSnapshot();
    const src = this.sheets[index];
    const clonedScene = JSON.parse(JSON.stringify(src.scene)) as SerializedScene;
    const dup: SheetSerialized = {
      id: `sheet_${this.sheetIdc++}_${Date.now().toString(36)}`,
      name: `${src.name} (copia)`,
      orientation: src.orientation,
      scene: clonedScene,
    };
    this.sheets.splice(index + 1, 0, dup);
    this.cancelSegmentMode();
    this.cancelNoteMode();
    this.setMarqueeMode(false);
    this.cancelarColocacion();
    this.terminarMedicion();
    this.activeSheetIndex = index + 1;
    this.sheetOrientation = dup.orientation;
    this.loadSingleSheetScene(dup.scene);
    this.vista('t');
    this.histReset();
    this.dirty = true;
    this.planAutoSave();
    this.emitMeasureLabels();
    this.emitStickyNoteViews();
    this.emitState();
  }

  public renameSheet(index: number, name: string): void {
    if (this.workspaceMode !== '2d') return;
    if (index < 0 || index >= this.sheets.length) return;
    const clean = String(name || '').trim().slice(0, 64);
    if (!clean) return;
    this.sheets[index].name = clean;
    this.dirty = true;
    this.planAutoSave();
    this.emitState();
  }

  public deleteSheet(index: number): void {
    if (this.workspaceMode !== '2d' || this.sheets.length <= 1) return;
    if (index < 0 || index >= this.sheets.length) return;
    this.syncActiveSheetSnapshot();
    const wasActive = index === this.activeSheetIndex;
    this.sheets.splice(index, 1);
    if (wasActive) {
      this.cancelSegmentMode();
      this.cancelNoteMode();
      this.setMarqueeMode(false);
      this.cancelarColocacion();
      this.terminarMedicion();
      this.activeSheetIndex = Math.min(index, this.sheets.length - 1);
      const next = this.sheets[this.activeSheetIndex];
      this.sheetOrientation = next.orientation;
      this.loadSingleSheetScene(next.scene);
      this.vista('t');
      this.histReset();
    } else if (index < this.activeSheetIndex) {
      this.activeSheetIndex -= 1;
    }
    this.dirty = true;
    this.planAutoSave();
    this.emitMeasureLabels();
    this.emitStickyNoteViews();
    this.emitState();
  }

  public setSheetOrientation(orientation: SheetOrientation): void {
    if (this.workspaceMode !== '2d') return;
    if (this.sheetOrientation === orientation) return;
    this.sheetOrientation = orientation;
    this.dim = { ...A4_SIZE_M[orientation] };
    if (this.sheets[this.activeSheetIndex]) {
      this.sheets[this.activeSheetIndex].orientation = orientation;
    }
    this.rebuildSpace();
    this.vista('t');
    this.dirty = true;
    this.commit();
    this.planAutoSave();
    this.emitState();
  }

  // ==================== Snapshot Generation ====================

  private buildObjectView(o: SceneObject): SceneObjectView {
    const bb = new THREE.Box3().setFromObject(o.h);
    const e = 1e-6;
    const outOfBounds =
      bb.min.x < -e ||
      bb.max.x > this.dim.x + e ||
      bb.min.y < -e ||
      bb.max.y > this.dim.z + e ||
      bb.min.z < -this.dim.y - e ||
      bb.max.z > e;

    return {
      uid: this.uidOf(o),
      tipo: o.tipo,
      nombre: o.nombre,
      p: { ...o.p },
      d: { ...o.d },
      base: { ...o.base },
      gi: o.gi,
      inc: o.inc,
      roll: o.roll || 0,
      co: o.co,
      wf: o.wf,
      opacity: clamp(o.opacity ?? 1, 0.05, 1),
      shininess: clamp(o.shininess ?? 40, 0, 100),
      specularColor: o.specularColor || '#ffffff',
      showDims: !!o.showDims,
      castShadow: !!o.castShadow,
      showSunRay: !!o.showSunRay,
      ...(o.showSunRay && this.workspaceMode === '3d' && o.tipo !== 'Punto'
        ? { solarTriangle: this.computeObjectSolarTriangle(o)?.metrics ?? null }
        : {}),
      lk: o.lk,
      col: o.col,
      pts: o.pts ? o.pts.map((a) => [...a] as [number, number]) : null,
      f0: o.f0,
      sg: o.sg,
      exacto: o.exacto,
      txt: o.txt ? { ...o.txt } : null,
      tex: o.tex ? { ...o.tex } : null,
      groupId: o.g ? o.g.id : null,
      groupName: o.g ? o.g.nombre : null,
      groupLocked: o.g ? o.g.lk : false,
      outOfBounds,
      hasFaces: !!SHAPE_DEFS[o.tipo]?.is2D || !!caras(o),
      ...(o.tipo === 'Segmento' ? { endpoints: this.getSegmentEndpoints(o) } : {}),
      ...(o.tipo === 'Malla'
        ? {
            meshMetrics: (() => {
              const baseMetrics = computeMeshMetrics(o);
              if (!baseMetrics) return null;
              const entry = o.mesh ? this.meshLib[o.mesh] : null;
              if (!entry) return baseMetrics;
              let vCount = 0;
              let gCount = 0;
              let fCount = 0;
              const lines = entry.obj.split(/\r?\n/);
              for (let i = 0; i < lines.length; i++) {
                const ln = lines[i].trimStart();
                if (ln.startsWith('v ')) vCount++;
                else if (ln.startsWith('g face_')) gCount++;
                else if (ln.startsWith('f ')) fCount++;
              }
              return {
                ...baseMetrics,
                faceCount: gCount || fCount || undefined,
                vertexCount: vCount || undefined,
              };
            })(),
          }
        : {}),
    };
  }

  private summarizeObjectSet(ms: SceneObject[]) {
    const bb = this.getObjectsBox(ms, new THREE.Box3());
    const nc = ms.filter((o) => o.col).length;
    const shadowCandidates = ms.filter((o) => o.tipo !== 'Punto');
    const nsh = shadowCandidates.filter((o) => o.castShadow).length;
    const nray = shadowCandidates.filter((o) => o.showSunRay).length;
    const wfCandidates = ms.filter(
      (o) => o.tipo !== 'Punto' && o.tipo !== 'Segmento'
    );
    const nwf = wfCandidates.filter((o) => o.wf).length;
    const firstColor = ms[0]?.co || '#38bdf8';
    const has2DOnly = ms.every(
      (o) => !!SHAPE_DEFS[o.tipo]?.is2D || o.tipo === 'Punto' || o.tipo === 'Segmento'
    );
    const hasFaces = ms.some((o) => !!SHAPE_DEFS[o.tipo]?.is2D || !!caras(o));

    return {
      center: {
        x: (bb.min.x + bb.max.x) / 2,
        y: -(bb.min.z + bb.max.z) / 2,
        z: bb.min.y,
      },
      size: {
        x: Math.max(0, bb.max.x - bb.min.x),
        y: Math.max(0, bb.max.z - bb.min.z),
        z: Math.max(0, bb.max.y - bb.min.y),
      },
      commonColor: firstColor,
      wireframeState: (wfCandidates.length > 0 && nwf === wfCandidates.length
        ? 'all'
        : nwf === 0
        ? 'none'
        : 'mixed') as 'all' | 'none' | 'mixed',
      collisionState: (nc === ms.length
        ? 'all'
        : nc === 0
        ? 'none'
        : 'mixed') as 'all' | 'none' | 'mixed',
      shadowState: (shadowCandidates.length > 0 && nsh === shadowCandidates.length
        ? 'all'
        : nsh === 0
        ? 'none'
        : 'mixed') as 'all' | 'none' | 'mixed',
      sunRayState: (shadowCandidates.length > 0 && nray === shadowCandidates.length
        ? 'all'
        : nray === 0
        ? 'none'
        : 'mixed') as 'all' | 'none' | 'mixed',
      has2DOnly,
      hasFaces,
    };
  }

  private buildGroupView(g: SceneGroup): SceneGroupView {
    const ms = this.miembros(g);
    const summary = this.summarizeObjectSet(ms);
    return {
      id: g.id,
      nombre: g.nombre,
      lk: g.lk,
      gi: g.gi ?? 0,
      inc: g.inc ?? 0,
      memberCount: ms.length,
      memberNames: ms.map((o) => o.nombre),
      center: summary.center,
      size: summary.size,
      commonColor: summary.commonColor,
      wireframeState: summary.wireframeState,
      anyMemberLocked: ms.some((o) => o.lk),
      collisionState: summary.collisionState,
      shadowState: summary.shadowState,
      sunRayState: summary.sunRayState,
      has2DOnly: summary.has2DOnly,
      hasFaces: summary.hasFaces,
    };
  }

  private buildMultiSelectionView(): MultiSelectionView | null {
    const ms = this.getMarkedObjects();
    if (ms.length < 2) return null;
    const summary = this.summarizeObjectSet(ms);
    const nlk = ms.filter((o) => o.lk).length;
    return {
      count: ms.length,
      names: ms.map((o) => o.nombre),
      center: summary.center,
      size: summary.size,
      gi: this.marcGi,
      inc: this.marcInc,
      commonColor: summary.commonColor,
      wireframeState: summary.wireframeState,
      collisionState: summary.collisionState,
      shadowState: summary.shadowState,
      sunRayState: summary.sunRayState,
      lockState: nlk === ms.length ? 'all' : nlk === 0 ? 'none' : 'mixed',
      anyLocked: ms.some((o) => this.bl(o)),
      has2DOnly: summary.has2DOnly,
      hasFaces: summary.hasFaces,
      canGroup: !ms.some((o) => o.g && o.g.lk),
    };
  }

  public hasUnsavedData(): boolean {
    if (!this.dirty) return false;
    if (this.workspaceMode === '2d' && this.sheets.length > 1) return true;
    return (
      this.objs.length > 0 ||
      this.measurements.length > 0 ||
      this.stickyNotes.length > 0 ||
      this.keyframes.length > 0
    );
  }

  public getSnapshot(): EngineSnapshot {
    const selectedUid = this.sel ? this.uidOf(this.sel) : null;
    const selectedObject = this.sel ? this.buildObjectView(this.sel) : null;
    const selectedGroup = this.selG ? this.buildGroupView(this.selG) : null;
    const multiSelection = this.buildMultiSelectionView();
    const selMeasObj = this.selectedMeasureId
      ? this.measurements.find((m) => m.id === this.selectedMeasureId) || null
      : null;
    const selNoteObj = this.selectedNoteId
      ? this.stickyNotes.find((n) => n.id === this.selectedNoteId) || null
      : null;

    const sheetSummaries: SheetSummaryView[] =
      this.workspaceMode === '2d'
        ? this.sheets.map((sh, idx) =>
            idx === this.activeSheetIndex
              ? {
                  id: sh.id,
                  name: sh.name,
                  orientation: this.sheetOrientation,
                  objectCount: this.objs.length,
                  measureCount: this.measurements.length,
                }
              : {
                  id: sh.id,
                  name: sh.name,
                  orientation: sh.orientation,
                  objectCount: sh.scene.objs.length,
                  measureCount: sh.scene.mediciones?.length || 0,
                }
          )
        : [];

    return {
      workspaceMode: this.workspaceMode,
      sheetOrientation: this.sheetOrientation,
      activeSheetIndex: this.activeSheetIndex,
      sheets: sheetSummaries,
      dim: { ...this.dim },
      colDef: this.colDef,
      shadowDef: this.shadowDef,
      sunElevationDeg: this.sunElevationDeg,
      sunAzimuthDeg: this.sunAzimuthDeg,
      showSunGuide: this.showSunGuide,
      paso: this.paso,
      markerScale2D: this.markerScale2D,
      transformGizmoEnabled: this.transformGizmoEnabled,
      transformGizmoMode: this.transformGizmoMode,
      vertexSnap: this.vertexSnap,
      snapInfo: this.snapInfo ? { ...this.snapInfo } : null,
      marqueeMode: this.marqueeMode,
      cameraMode: this.M,
      dirty: this.dirty,
      historyCount: this.H.length,
      redoCount: this.R.length,
      pendingPlacement: this.pendingPlacement ? { ...this.pendingPlacement } : null,
      segmentMode: this.segmentMode,
      segmentChain: this.segmentChain,
      segmentHasStart: this.segmentStart !== null,
      measureMode: this.measureMode,
      measureKind: this.measureKind,
      measureParallel: this.measureParallel,
      measureUnit: this.measureUnit,
      defaultMeasureUnit: this.defaultMeasureUnit,
      angleFloorSnap: this.isAngleFloorSnap,
      measureHasStart: this.measurePoints.length > 0,
      measureStep: Math.min(2, this.measurePoints.length) as 0 | 1 | 2,
      measureCount: this.measurements.length,
      selectedMeasureId: selMeasObj ? selMeasObj.id : null,
      selectedMeasureVertexIdx: selMeasObj ? this.selectedMeasureVertexIdx : null,
      selectedMeasure: selMeasObj ? this.buildMeasureView(selMeasObj) : null,
      relocatingMeasureVertex: this.relocatingMeasureVertex
        ? { ...this.relocatingMeasureVertex }
        : null,
      noteMode: this.noteMode,
      notesVisible: this.notesVisible,
      noteCount: this.stickyNotes.length,
      selectedNoteId: selNoteObj ? selNoteObj.id : null,
      selectedNote: selNoteObj ? this.buildNoteItemView(selNoteObj) : null,
      notes: this.stickyNotes.map((n) => this.buildNoteItemView(n)),
      collisionCount: this.objs.filter((o) => o.col).length,
      shadowCount: this.objs.filter((o) => o.castShadow && o.tipo !== 'Punto').length,
      sunRayCount: this.objs.filter((o) => o.showSunRay && o.tipo !== 'Punto').length,
      totalObjects: this.objs.length,
      selectedUid,
      selectedGroupId: this.selG ? this.selG.id : null,
      markedUids: this.getMarkedObjects().map((o) => this.uidOf(o)),
      selectedObject,
      selectedGroup,
      multiSelection,
      groups: this.grupos.map((g) => this.buildGroupView(g)),
      objects: this.objs.map((o) => this.buildObjectView(o)),
      images: Object.entries(this.imgLib).map(([id, L]) => ({
        id,
        name: L.name,
      })),
      keyframes: this.keyframes.map((k) => ({
        id: k.id,
        label: k.label,
        position: { ...k.position },
        target: { ...k.target },
      })),
      keyframePlayback: { ...this.kfPlayback },
      meshEdit: this.buildMeshEditStateView(),
      webglError: this.webglError,
    };
  }

  private emitState(): void {
    this.refreshGizmo();
    this.callbacks.onStateChange(this.getSnapshot());
  }
}

export { PATTERNS };

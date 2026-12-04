export type Vec2 = [number, number];

const MIN_EPS = 1e-6;

export function signedPolygonArea(poly: Vec2[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return sum * 0.5;
}

export function cleanDuplicateConsecutive(poly: Vec2[], eps = 1e-6): Vec2[] {
  const out: Vec2[] = [];
  for (const pt of poly) {
    const prev = out[out.length - 1];
    if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > eps) {
      out.push([pt[0], pt[1]]);
    }
  }
  if (
    out.length > 1 &&
    Math.hypot(
      out[0][0] - out[out.length - 1][0],
      out[0][1] - out[out.length - 1][1]
    ) <= eps
  ) {
    out.pop();
  }
  return out;
}

export function ensureCCW(poly: Vec2[]): Vec2[] {
  const cleaned = cleanDuplicateConsecutive(poly);
  if (cleaned.length < 3) return cleaned;
  return signedPolygonArea(cleaned) < 0 ? [...cleaned].reverse() : cleaned;
}

function distPointToSegment(p: Vec2, a: Vec2, b: Vec2): { dist: number; t: number } {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-16) {
    return { dist: Math.hypot(p[0] - a[0], p[1] - a[1]), t: 0 };
  }
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
  const px = a[0] + t * dx;
  const py = a[1] + t * dy;
  return { dist: Math.hypot(p[0] - px, p[1] - py), t };
}

export function pointOnPolygonBoundary(pt: Vec2, poly: Vec2[], eps = 1e-5): boolean {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    if (distPointToSegment(pt, a, b).dist <= eps) return true;
  }
  return false;
}

export function pointInPolygon(pt: Vec2, poly: Vec2[]): boolean {
  let inside = false;
  const x = pt[0];
  const y = pt[1];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-30) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Subdivides specified edges (or 'all') of a polygon into `partsPerEdge` equal segments,
 * inserting `partsPerEdge - 1` evenly spaced nodes along each chosen edge.
 */
export function subdividePolygonEdges(
  poly: Vec2[],
  edgeIndices: number[] | 'all',
  partsPerEdge: number
): Vec2[] {
  const k = Math.max(2, Math.min(32, Math.round(partsPerEdge)));
  const n = poly.length;
  if (n < 3) return poly.map((p) => [p[0], p[1]]);
  const targetSet =
    edgeIndices === 'all'
      ? new Set(Array.from({ length: n }, (_, i) => i))
      : new Set(edgeIndices);

  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    out.push([a[0], a[1]]);
    if (targetSet.has(i)) {
      for (let step = 1; step < k; step++) {
        const t = step / k;
        out.push([
          +(a[0] + (b[0] - a[0]) * t).toFixed(6),
          +(a[1] + (b[1] - a[1]) * t).toFixed(6),
        ]);
      }
    }
  }
  return out;
}

/**
 * Generates horizontal and vertical cut lines covering the polygon's bounding box
 * to split it into `cols × rows` grid cells.
 */
export function buildGridCutsForPolygon(
  poly: Vec2[],
  cols: number,
  rows: number
): [Vec2, Vec2][] {
  if (poly.length < 3) return [];
  const c = Math.max(1, Math.min(12, Math.round(cols)));
  const r = Math.max(1, Math.min(12, Math.round(rows)));
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of poly) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const w = maxX - minX;
  const h = maxY - minY;
  const pad = Math.max(w, h, 0.01) * 0.08;
  const cuts: [Vec2, Vec2][] = [];
  for (let i = 1; i < c; i++) {
    const x = +(minX + (w * i) / c).toFixed(6);
    cuts.push([
      [x, +(minY - pad).toFixed(6)],
      [x, +(maxY + pad).toFixed(6)],
    ]);
  }
  for (let j = 1; j < r; j++) {
    const y = +(minY + (h * j) / r).toFixed(6);
    cuts.push([
      [+(minX - pad).toFixed(6), y],
      [+(maxX + pad).toFixed(6), y],
    ]);
  }
  return cuts;
}

interface RawSeg {
  a: Vec2;
  b: Vec2;
  isBoundary: boolean;
}

interface HalfEdge {
  id: number;
  from: number;
  to: number;
  angle: number;
  used: boolean;
}

/**
 * Splits a simple polygon (convex or concave) using any number of cut segments.
 * Uses a planar arrangement + minimal CCW face extraction so crossing cuts,
 * grid cuts, edge-to-edge chords, and concave polygons all split cleanly.
 */
export function splitPolygonByCuts(
  poly: Vec2[],
  cuts: [Vec2, Vec2][]
): Vec2[][] {
  const outer = ensureCCW(poly);
  if (outer.length < 3) return [];

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of outer) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const diag = Math.max(Math.hypot(maxX - minX, maxY - minY), 1e-4);
  const eps = Math.max(MIN_EPS, diag * 1e-5);
  const areaEps = Math.max(1e-9, diag * diag * 1e-7);

  if (Math.abs(signedPolygonArea(outer)) < areaEps) return [];
  if (!cuts.length) return [outer];

  const rawSegs: RawSeg[] = [];
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i];
    const b = outer[(i + 1) % outer.length];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > eps) {
      rawSegs.push({ a, b, isBoundary: true });
    }
  }
  for (const [a, b] of cuts) {
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > eps) {
      rawSegs.push({ a: [a[0], a[1]], b: [b[0], b[1]], isBoundary: false });
    }
  }

  const nodes: Vec2[] = [];
  const getOrAddNode = (p: Vec2): number => {
    for (let i = 0; i < nodes.length; i++) {
      if (Math.hypot(nodes[i][0] - p[0], nodes[i][1] - p[1]) <= eps) {
        return i;
      }
    }
    nodes.push([+p[0].toFixed(6), +p[1].toFixed(6)]);
    return nodes.length - 1;
  };

  // Seed outer vertices first so original boundary coordinates stay canonical
  for (const v of outer) getOrAddNode(v);

  // Collect split parameters t in [0, 1] for every raw segment
  const segParams: number[][] = rawSegs.map(() => [0, 1]);

  for (let i = 0; i < rawSegs.length; i++) {
    const s1 = rawSegs[i];
    const dx1 = s1.b[0] - s1.a[0];
    const dy1 = s1.b[1] - s1.a[1];
    const len1 = Math.hypot(dx1, dy1);
    if (len1 <= eps) continue;

    for (let j = i + 1; j < rawSegs.length; j++) {
      const s2 = rawSegs[j];
      const dx2 = s2.b[0] - s2.a[0];
      const dy2 = s2.b[1] - s2.a[1];
      const len2 = Math.hypot(dx2, dy2);
      if (len2 <= eps) continue;

      const denom = dx1 * dy2 - dy1 * dx2;
      const scaleCross = len1 * len2;
      if (Math.abs(denom) > 1e-7 * scaleCross) {
        const rx = s2.a[0] - s1.a[0];
        const ry = s2.a[1] - s1.a[1];
        const t = (rx * dy2 - ry * dx2) / denom;
        const u = (rx * dy1 - ry * dx1) / denom;
        const tTol = eps / len1;
        const uTol = eps / len2;
        if (t >= -tTol && t <= 1 + tTol && u >= -uTol && u <= 1 + uTol) {
          const tc = Math.max(0, Math.min(1, t));
          const uc = Math.max(0, Math.min(1, u));
          segParams[i].push(tc);
          segParams[j].push(uc);
          getOrAddNode([s1.a[0] + tc * dx1, s1.a[1] + tc * dy1]);
        }
      } else {
        // Parallel/collinear check: project endpoints onto each other
        const dA2 = distPointToSegment(s2.a, s1.a, s1.b);
        if (dA2.dist <= eps) segParams[i].push(dA2.t);
        const dB2 = distPointToSegment(s2.b, s1.a, s1.b);
        if (dB2.dist <= eps) segParams[i].push(dB2.t);
        const dA1 = distPointToSegment(s1.a, s2.a, s2.b);
        if (dA1.dist <= eps) segParams[j].push(dA1.t);
        const dB1 = distPointToSegment(s1.b, s2.a, s2.b);
        if (dB1.dist <= eps) segParams[j].push(dB1.t);
      }
    }
  }

  // Register endpoints of all cuts and snap any existing node lying on a segment
  for (const s of rawSegs) {
    getOrAddNode(s.a);
    getOrAddNode(s.b);
  }
  for (let i = 0; i < rawSegs.length; i++) {
    const s = rawSegs[i];
    const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
    if (len <= eps) continue;
    for (const node of nodes) {
      const proj = distPointToSegment(node, s.a, s.b);
      if (proj.dist <= eps && proj.t > eps / len && proj.t < 1 - eps / len) {
        segParams[i].push(proj.t);
      }
    }
  }

  // Build unique undirected edges classified as boundary (CCW directed) or interior cut
  const boundaryMap = new Map<string, [number, number]>();
  const interiorMap = new Map<string, [number, number]>();

  for (let i = 0; i < rawSegs.length; i++) {
    const s = rawSegs[i];
    const dx = s.b[0] - s.a[0];
    const dy = s.b[1] - s.a[1];
    const len = Math.hypot(dx, dy);
    if (len <= eps) continue;

    const tEps = eps / len;
    const sorted = [...segParams[i]].sort((a, b) => a - b);
    const merged: number[] = [];
    for (const t of sorted) {
      if (!merged.length || t - merged[merged.length - 1] > tEps) {
        merged.push(t);
      }
    }
    if (merged.length < 2) continue;

    for (let k = 0; k < merged.length - 1; k++) {
      const t0 = merged[k];
      const t1 = merged[k + 1];
      const p0: Vec2 = [s.a[0] + t0 * dx, s.a[1] + t0 * dy];
      const p1: Vec2 = [s.a[0] + t1 * dx, s.a[1] + t1 * dy];
      const u = getOrAddNode(p0);
      const v = getOrAddNode(p1);
      if (u === v) continue;
      const key = u < v ? `${u}_${v}` : `${v}_${u}`;
      if (s.isBoundary) {
        boundaryMap.set(key, [u, v]);
        interiorMap.delete(key);
      } else if (!boundaryMap.has(key)) {
        const mid: Vec2 = [
          (nodes[u][0] + nodes[v][0]) * 0.5,
          (nodes[u][1] + nodes[v][1]) * 0.5,
        ];
        if (
          pointInPolygon(mid, outer) &&
          !pointOnPolygonBoundary(mid, outer, eps * 0.8)
        ) {
          interiorMap.set(key, [u, v]);
        }
      }
    }
  }

  // Iteratively prune dangling interior edges (dead-end vertices with degree < 2)
  let pruned = true;
  while (pruned) {
    pruned = false;
    const deg = new Map<number, number>();
    const bump = (u: number, v: number) => {
      deg.set(u, (deg.get(u) || 0) + 1);
      deg.set(v, (deg.get(v) || 0) + 1);
    };
    boundaryMap.forEach(([u, v]) => bump(u, v));
    interiorMap.forEach(([u, v]) => bump(u, v));

    for (const [key, [u, v]] of interiorMap.entries()) {
      if ((deg.get(u) || 0) < 2 || (deg.get(v) || 0) < 2) {
        interiorMap.delete(key);
        pruned = true;
      }
    }
  }

  if (interiorMap.size === 0) {
    return [outer];
  }

  const halfEdges: HalfEdge[] = [];
  const outEdges = new Map<number, HalfEdge[]>();
  const addHalfEdge = (from: number, to: number) => {
    const he: HalfEdge = {
      id: halfEdges.length,
      from,
      to,
      angle: Math.atan2(
        nodes[to][1] - nodes[from][1],
        nodes[to][0] - nodes[from][0]
      ),
      used: false,
    };
    halfEdges.push(he);
    const list = outEdges.get(from) || [];
    list.push(he);
    outEdges.set(from, list);
  };

  boundaryMap.forEach(([u, v]) => addHalfEdge(u, v));
  interiorMap.forEach(([u, v]) => {
    addHalfEdge(u, v);
    addHalfEdge(v, u);
  });

  // Sort outgoing half-edges CCW by angle at every vertex
  outEdges.forEach((list) => list.sort((a, b) => a.angle - b.angle));

  const faces: Vec2[][] = [];
  const maxWalk = halfEdges.length + 4;

  for (const start of halfEdges) {
    if (start.used) continue;
    const ringIdx: number[] = [];
    let cur: HalfEdge | null = start;
    let steps = 0;

    while (cur && !cur.used && steps < maxWalk) {
      cur.used = true;
      ringIdx.push(cur.from);
      const list = outEdges.get(cur.to);
      if (!list || list.length === 0) {
        cur = null;
        break;
      }
      const revIdx = list.findIndex((e) => e.to === cur!.from);
      let next: HalfEdge | null = null;
      if (revIdx >= 0) {
        next = list[(revIdx - 1 + list.length) % list.length];
      } else {
        // Boundary-only vertex (no reverse half-edge in interior): continue along unique outgoing edge
        if (list.length === 1) {
          next = list[0];
        } else {
          const revAngle = Math.atan2(
            nodes[cur.from][1] - nodes[cur.to][1],
            nodes[cur.from][0] - nodes[cur.to][0]
          );
          let bestIdx = 0;
          let bestDiff = Infinity;
          for (let li = 0; li < list.length; li++) {
            let diff = revAngle - list[li].angle;
            while (diff <= 1e-9) diff += Math.PI * 2;
            if (diff < bestDiff) {
              bestDiff = diff;
              bestIdx = li;
            }
          }
          next = list[bestIdx];
        }
      }
      cur = next;
      steps++;
    }

    if (cur === start && ringIdx.length >= 3) {
      const face = cleanDuplicateConsecutive(
        ringIdx.map((idx) => [nodes[idx][0], nodes[idx][1]] as Vec2),
        eps * 0.5
      );
      if (face.length >= 3 && signedPolygonArea(face) > areaEps) {
        faces.push(face);
      }
    }
  }

  if (faces.length === 0) return [outer];

  // Sort parts predictably: top-to-bottom (descending centroid Y), then left-to-right
  const centroid = (p: Vec2[]): Vec2 => {
    let cx = 0;
    let cy = 0;
    for (const [x, y] of p) {
      cx += x;
      cy += y;
    }
    return [cx / p.length, cy / p.length];
  };
  faces.sort((a, b) => {
    const ca = centroid(a);
    const cb = centroid(b);
    if (Math.abs(cb[1] - ca[1]) > diag * 0.04) return cb[1] - ca[1];
    return ca[0] - cb[0];
  });

  return faces;
}

/**
 * Given all split sub-polygons and an index to extract, attempts to merge
 * the remaining `N - 1` faces into a single simple polygon (without holes or
 * disconnected islands). Returns null if the remainder is disconnected or has a hole.
 */
export function mergeRemainingFaces(
  faces: Vec2[][],
  extractedIdx: number
): Vec2[] | null {
  const rest = faces.filter((_, i) => i !== extractedIdx);
  if (rest.length === 0) return null;
  if (rest.length === 1) return ensureCCW(rest[0]);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const f of rest) {
    for (const [x, y] of f) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const diag = Math.max(Math.hypot(maxX - minX, maxY - minY), 1e-4);
  const eps = Math.max(MIN_EPS, diag * 1e-5);

  const nodes: Vec2[] = [];
  const getOrAdd = (p: Vec2): number => {
    for (let i = 0; i < nodes.length; i++) {
      if (Math.hypot(nodes[i][0] - p[0], nodes[i][1] - p[1]) <= eps) return i;
    }
    nodes.push([p[0], p[1]]);
    return nodes.length - 1;
  };

  // Directed boundary edges: opposite pairs cancel out, leaving outer contour(s)
  const dirEdges = new Map<string, [number, number]>();
  for (const f of rest) {
    const ccw = ensureCCW(f);
    for (let i = 0; i < ccw.length; i++) {
      const u = getOrAdd(ccw[i]);
      const v = getOrAdd(ccw[(i + 1) % ccw.length]);
      if (u === v) continue;
      const revKey = `${v}_${u}`;
      if (dirEdges.has(revKey)) {
        dirEdges.delete(revKey);
      } else {
        dirEdges.set(`${u}_${v}`, [u, v]);
      }
    }
  }

  if (dirEdges.size < 3) return null;

  const outMap = new Map<number, number[]>();
  dirEdges.forEach(([u, v]) => {
    const list = outMap.get(u) || [];
    list.push(v);
    outMap.set(u, list);
  });

  // Single simple loop requires out-degree == 1 for every active vertex
  for (const list of outMap.values()) {
    if (list.length !== 1) return null;
  }

  const start = outMap.keys().next().value as number;
  const loop: Vec2[] = [];
  let cur = start;
  const visited = new Set<number>();
  while (!visited.has(cur)) {
    visited.add(cur);
    loop.push(nodes[cur]);
    const nextList = outMap.get(cur);
    if (!nextList || nextList.length !== 1) return null;
    cur = nextList[0];
  }
  if (cur !== start || visited.size !== dirEdges.size) return null;

  const cleaned = ensureCCW(loop);
  return cleaned.length >= 3 ? cleaned : null;
}

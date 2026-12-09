/**
 * Deterministic 120x120 Grid A* Pathfinding Engine across the 240x240 Continent.
 * Respects terrain slopes, cliffs, and water — while dynamically unlocking fast routes
 * over agent-built bridges, stepping-stone fords, and existing paved roads.
 */

import { HALF_WORLD, WORLD_SIZE, riverCenterX, riverHalfWidth, terrainSlope, valleyHeight } from "./terrain";
import { RoadSpec, StructureSpec } from "./townTypes";

const CELL_SIZE = 2.0;
const GRID_N = Math.floor(WORLD_SIZE / CELL_SIZE); // 120x120

function worldToGrid(x: number, z: number): [number, number] {
  const gx = Math.max(0, Math.min(GRID_N - 1, Math.floor((x + HALF_WORLD) / CELL_SIZE)));
  const gz = Math.max(0, Math.min(GRID_N - 1, Math.floor((z + HALF_WORLD) / CELL_SIZE)));
  return [gx, gz];
}

function gridToWorld(gx: number, gz: number): [number, number] {
  return [
    (gx + 0.5) * CELL_SIZE - HALF_WORLD,
    (gz + 0.5) * CELL_SIZE - HALF_WORLD,
  ];
}

export interface BridgeFootprint {
  x: number;
  z: number;
  rotation: number;
  halfLength: number;
  halfWidth: number;
  deckY: number;
}

export function extractBridgeFootprints(structures: StructureSpec[]): BridgeFootprint[] {
  return structures
    .filter((s) => s.kind === "bridge")
    .map((s) => ({
      x: s.x,
      z: s.z,
      rotation: s.rotation,
      halfLength: (s.spanLength ?? 16) * 0.5 + 1.8,
      halfWidth: 2.8,
      deckY: 1.55,
    }));
}

export function bridgeElevationAt(
  x: number,
  z: number,
  bridges: BridgeFootprint[]
): number | null {
  for (let i = 0; i < bridges.length; i++) {
    const b = bridges[i];
    const dx = x - b.x;
    const dz = z - b.z;
    const cos = Math.cos(-b.rotation);
    const sin = Math.sin(-b.rotation);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    if (Math.abs(lx) <= b.halfLength && Math.abs(lz) <= b.halfWidth) {
      const archT = Math.max(0, 1 - (lx / b.halfLength) * (lx / b.halfLength));
      return b.deckY + archT * 0.72;
    }
  }
  return null;
}

function isOnNaturalFord(x: number, z: number): boolean {
  if (Math.abs(z - 4.0) > 2.4) return false;
  const cx = riverCenterX(4.0);
  const hw = riverHalfWidth(4.0);
  return Math.abs(x - cx) <= hw + 2.5;
}

/**
 * Min-heap for fast deterministic A* search.
 */
class MinHeap {
  private items: { idx: number; f: number }[] = [];

  get size(): number {
    return this.items.length;
  }

  push(idx: number, f: number): void {
    this.items.push({ idx, f });
    let i = this.items.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.items[p].f <= this.items[i].f) break;
      const tmp = this.items[p];
      this.items[p] = this.items[i];
      this.items[i] = tmp;
      i = p;
    }
  }

  pop(): number {
    const top = this.items[0].idx;
    const last = this.items.pop()!;
    if (this.items.length > 0) {
      this.items[0] = last;
      let i = 0;
      const n = this.items.length;
      while (true) {
        let smallest = i;
        const l = i * 2 + 1;
        const r = i * 2 + 2;
        if (l < n && this.items[l].f < this.items[smallest].f) smallest = l;
        if (r < n && this.items[r].f < this.items[smallest].f) smallest = r;
        if (smallest === i) break;
        const tmp = this.items[i];
        this.items[i] = this.items[smallest];
        this.items[smallest] = tmp;
        i = smallest;
      }
    }
    return top;
  }
}

export function buildRoadCostMask(roads: RoadSpec[]): Uint8Array {
  const mask = new Uint8Array(GRID_N * GRID_N);
  for (const road of roads) {
    for (let i = 0; i < road.waypoints.length - 1; i++) {
      const [x0, z0] = road.waypoints[i];
      const [x1, z1] = road.waypoints[i + 1];
      const dist = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(1, Math.ceil(dist / 1.0));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const [gx, gz] = worldToGrid(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
        mask[gz * GRID_N + gx] = 1;
      }
    }
  }
  return mask;
}

/**
 * Finds a walkable, terrain-aware path between two world coordinates using A*,
 * returning smoothed 2D waypoints [x, z][].
 */
export function findPathAStar(
  start: [number, number],
  goal: [number, number],
  structures: StructureSpec[] = [],
  existingRoads: RoadSpec[] = []
): [number, number][] {
  const bridges = extractBridgeFootprints(structures);
  const roadMask = buildRoadCostMask(existingRoads);

  const [sx, sz] = worldToGrid(start[0], start[1]);
  const [ex, ez] = worldToGrid(goal[0], goal[1]);
  const startIdx = sz * GRID_N + sx;
  const goalIdx = ez * GRID_N + ex;

  const total = GRID_N * GRID_N;
  const gScore = new Float32Array(total);
  gScore.fill(1e9);
  const cameFrom = new Int32Array(total);
  cameFrom.fill(-1);
  const closed = new Uint8Array(total);

  const cellWalkCost = (gx: number, gz: number): number => {
    const [wx, wz] = gridToWorld(gx, gz);
    // Agent-built bridges get ultra-preferred low cost!
    if (bridgeElevationAt(wx, wz, bridges) !== null) return 0.35;
    if (isOnNaturalFord(wx, wz)) return 1.85;

    const h = valleyHeight(wx, wz);
    if (h < -0.1) return -1; // Deep water impassable without bridge

    const slope = terrainSlope(wx, wz);
    if (slope > 0.62) return -1; // Steep cliff impassable

    let cost = 1.0 + slope * 3.2;
    if (roadMask[gz * GRID_N + gx] === 1) {
      cost *= 0.42; // Prefer existing paved roads
    }
    return cost;
  };

  gScore[startIdx] = 0;
  const open = new MinHeap();
  open.push(startIdx, Math.hypot(ex - sx, ez - sz));

  const dirs = [
    [1, 0, 1.0],
    [-1, 0, 1.0],
    [0, 1, 1.0],
    [0, -1, 1.0],
    [1, 1, 1.414],
    [1, -1, 1.414],
    [-1, 1, 1.414],
    [-1, -1, 1.414],
  ];

  let found = false;
  let bestIdx = startIdx;
  let bestDist = Math.hypot(ex - sx, ez - sz);

  while (open.size > 0) {
    const curr = open.pop();
    if (closed[curr]) continue;
    closed[curr] = 1;

    if (curr === goalIdx) {
      found = true;
      break;
    }

    const cx = curr % GRID_N;
    const cz = (curr - cx) / GRID_N;
    const dToGoal = Math.hypot(ex - cx, ez - cz);
    if (dToGoal < bestDist) {
      bestDist = dToGoal;
      bestIdx = curr;
    }

    for (let i = 0; i < dirs.length; i++) {
      const nx = cx + dirs[i][0];
      const nz = cz + dirs[i][1];
      if (nx < 1 || nx >= GRID_N - 1 || nz < 1 || nz >= GRID_N - 1) continue;
      const nIdx = nz * GRID_N + nx;
      if (closed[nIdx]) continue;

      const stepCost =
        nIdx === goalIdx ? 1.0 : cellWalkCost(nx, nz);
      if (stepCost < 0) continue;

      const tentative = gScore[curr] + stepCost * dirs[i][2];
      if (tentative < gScore[nIdx]) {
        cameFrom[nIdx] = curr;
        gScore[nIdx] = tentative;
        const hCost = Math.hypot(ex - nx, ez - nz) * 0.45;
        open.push(nIdx, tentative + hCost);
      }
    }
  }

  // Reconstruct raw grid path
  const raw: [number, number][] = [];
  let trace = found ? goalIdx : bestIdx;
  while (trace !== -1) {
    const gx = trace % GRID_N;
    const gz = (trace - gx) / GRID_N;
    raw.push(gridToWorld(gx, gz));
    trace = cameFrom[trace];
  }
  raw.reverse();
  if (raw.length === 0) return [start, goal];
  raw[0] = start;
  raw[raw.length - 1] = goal;

  return smoothPath(raw);
}

/** Gentle Chaikin/Laplacian path smoothing preserving exact start & end anchors. */
export function smoothPath(raw: [number, number][]): [number, number][] {
  if (raw.length <= 2) return raw;
  // Subsample slightly first to eliminate 2-unit grid staircasing
  const reduced: [number, number][] = [raw[0]];
  for (let i = 1; i < raw.length - 1; i += 2) {
    reduced.push(raw[i]);
  }
  reduced.push(raw[raw.length - 1]);

  let pts = reduced;
  for (let pass = 0; pass < 2; pass++) {
    const next: [number, number][] = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const after = pts[i + 1];
      next.push([
        prev[0] * 0.25 + curr[0] * 0.5 + after[0] * 0.25,
        prev[1] * 0.25 + curr[1] * 0.5 + after[1] * 0.25,
      ]);
    }
    next.push(pts[pts.length - 1]);
    pts = next;
  }
  return pts;
}

export interface SampledPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  isMoving: boolean;
}

/**
 * Deterministically samples an agent's 3D world position & facing yaw along a looped ping-pong path.
 */
export function sampleAgentAlongPath(
  path: [number, number][],
  distanceTravelled: number,
  bridges: BridgeFootprint[]
): SampledPose {
  if (path.length === 0) {
    return { x: 0, y: valleyHeight(0, 0), z: 0, yaw: 0, isMoving: false };
  }
  if (path.length === 1) {
    const [x, z] = path[0];
    const bY = bridgeElevationAt(x, z, bridges);
    return {
      x,
      y: bY !== null ? bY : Math.max(0.05, valleyHeight(x, z)),
      z,
      yaw: 0,
      isMoving: false,
    };
  }

  // Build cumulative segment lengths
  const segLens: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const l = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
    segLens.push(l);
    totalLen += l;
  }
  if (totalLen < 0.01) {
    const [x, z] = path[0];
    return { x, y: Math.max(0.05, valleyHeight(x, z)), z, yaw: 0, isMoving: false };
  }

  // Ping-pong along path so agents walk cleanly back and forth without teleporting
  const cycle = totalLen * 2;
  let d = ((distanceTravelled % cycle) + cycle) % cycle;
  let forward = true;
  if (d > totalLen) {
    d = cycle - d;
    forward = false;
  }

  let acc = 0;
  for (let i = 0; i < segLens.length; i++) {
    const segL = segLens[i];
    if (acc + segL >= d || i === segLens.length - 1) {
      const t = segL > 0.0001 ? Math.max(0, Math.min(1, (d - acc) / segL)) : 0;
      const p0 = path[i];
      const p1 = path[i + 1];
      const x = p0[0] + (p1[0] - p0[0]) * t;
      const z = p0[1] + (p1[1] - p0[1]) * t;
      const dx = forward ? p1[0] - p0[0] : p0[0] - p1[0];
      const dz = forward ? p1[1] - p0[1] : p0[1] - p1[1];
      const yaw = Math.atan2(dx, dz);
      const bY = bridgeElevationAt(x, z, bridges);
      const groundY = valleyHeight(x, z);
      const y = bY !== null ? Math.max(groundY, bY) : Math.max(0.05, groundY);
      return { x, y, z, yaw, isMoving: true };
    }
    acc += segL;
  }

  const [x, z] = path[0];
  return { x, y: Math.max(0.05, valleyHeight(x, z)), z, yaw: 0, isMoving: false };
}

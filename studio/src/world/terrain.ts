/**
 * MindWorld 240x240 Multi-Region Continent Terrain Engine
 * 6 distinct discoverable regions with natural economic geography:
 *  1. Central River Basin   (starting sunlit valley & capital river meadows)
 *  2. Golden Plains         (sprawling eastern agricultural grasslands)
 *  3. Eastern Ore Highlands (rocky mesas & glowing copper/gold veins)
 *  4. Western Timberlands   (dense rolling conifer & oak forest hills)
 *  5. Southern Harbor Delta (wide coastal bay, sandy beaches & sea stacks)
 *  6. Northern Alpine Peaks (snow-capped mountains & glacial headwater lake)
 */

export const WORLD_SIZE = 240;
export const HALF_WORLD = WORLD_SIZE / 2;

export type RegionId =
  | "central_basin"
  | "golden_plains"
  | "ore_highlands"
  | "western_timberlands"
  | "harbor_delta"
  | "alpine_peaks";

export interface RegionSpec {
  id: RegionId;
  label: string;
  center: [number, number];
  radius: number;
  summary: string;
}

export const REGIONS: RegionSpec[] = [
  {
    id: "central_basin",
    label: "Central River Basin",
    center: [0, 4],
    radius: 34,
    summary: "Spacious terraced meadows straddling the winding river — ideal starting capital.",
  },
  {
    id: "golden_plains",
    label: "Golden Plains",
    center: [56, 18],
    radius: 38,
    summary: "Vast sun-drenched grasslands built for farms, windmills, and agricultural towns.",
  },
  {
    id: "ore_highlands",
    label: "Eastern Ore Highlands",
    center: [62, -46],
    radius: 34,
    summary: "Terraced mineral mesas packed with iron, stone, and glowing gold seams.",
  },
  {
    id: "western_timberlands",
    label: "Western Timberlands",
    center: [-58, -4],
    radius: 40,
    summary: "Dense pine and oak forest hills for lumber camps and frontier settlements.",
  },
  {
    id: "harbor_delta",
    label: "Southern Harbor Delta",
    center: [4, 72],
    radius: 42,
    summary: "Sheltered turquoise coastal bay with sandy coves for docks and trade ports.",
  },
  {
    id: "alpine_peaks",
    label: "Northern Alpine Peaks",
    center: [-6, -86],
    radius: 52,
    summary: "Towering snow-capped granite ridges cradling a secluded glacial headwater lake.",
  },
];

export type BiomeType =
  | "water"
  | "beach"
  | "basin_meadow"
  | "golden_plains"
  | "timberlands"
  | "ore_highlands"
  | "cliff"
  | "alpine_peak";

function hash2D(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x: number, z: number, octaves = 5): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += amp * (valueNoise2D(x * freq, z * freq) * 2 - 1);
    norm += amp;
    amp *= 0.5;
    freq *= 2.04;
  }
  return value / norm;
}

export function ridgedNoise2D(x: number, z: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(valueNoise2D(x * freq, z * freq) * 2 - 1);
    value += amp * n * n;
    norm += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return value / norm;
}

/** Winding river centerline running from the Northern Alpine Lake down to the Southern Harbor Bay. */
export function riverCenterX(z: number): number {
  return 9.5 * Math.sin(z * 0.042 + 0.3) + 4.2 * Math.cos(z * 0.021 - 0.6);
}

/** River half-width — widens dramatically into the Southern Harbor Delta past z > 38. */
export function riverHalfWidth(z: number): number {
  const ripple = 1.0 * Math.sin(z * 0.09 + 1.2);
  const deltaFlare = smoothstep(34, 86, z) * 32.0;
  const upperNarrow = 1.0 - smoothstep(-32, -62, z) * 0.35;
  return (4.6 + ripple) * upperNarrow + deltaFlare;
}

export function distanceToRiverBank(x: number, z: number): number {
  return Math.abs(x - riverCenterX(z)) - riverHalfWidth(z);
}

/**
 * Shared 240x240 heightfield for MindWorld. Water surface rests at y = 0.0.
 */
export function valleyHeight(x: number, z: number): number {
  const rEdge = Math.max(Math.abs(x), Math.abs(z));

  // Broad macro rolling elevation + micro surface relief
  const macro = fbm2D(x * 0.016 + 3.2, z * 0.016 - 4.1, 4) * 2.8;
  const detail = fbm2D(x * 0.075 - 1.7, z * 0.075 + 2.9, 3) * 0.42;

  // 1. Central Basin flattening (spacious sunlit buildable terraces around [-28..28, -22..30])
  const basinWeight = Math.exp(-((x * x) / 1400 + ((z - 4) * (z - 4)) / 1100));
  const baseElevation = 2.0 + macro * (1.0 - basinWeight * 0.58) + detail * (1.0 - basinWeight * 0.4);

  // 2. Golden Plains (East): gentle elevated sunlit rolling prairie
  const plainsMask = Math.exp(-(((x - 58) * (x - 58)) / 1800 + ((z - 18) * (z - 18)) / 1700));
  const plainsLift = plainsMask * (1.4 + 0.9 * Math.sin(x * 0.06) * Math.cos(z * 0.05));

  // 3. Eastern Ore Highlands (Northeast): terraced rocky mineral mesas
  const oreMask = Math.exp(-(((x - 64) * (x - 64)) / 1350 + ((z + 46) * (z + 46)) / 1250));
  const rawMesa = 5.5 + 5.5 * ridgedNoise2D(x * 0.042 + 1.4, z * 0.042 - 2.2, 4);
  // Subtle mesa terracing steps
  const terracedMesa = rawMesa * 0.72 + Math.floor(rawMesa / 2.2) * 2.2 * 0.28;
  const oreLift = oreMask * terracedMesa;

  // 4. Western Timberlands (West): rolling wooded hills
  const timberMask = Math.exp(-(((x + 62) * (x + 62)) / 2100 + ((z + 4) * (z + 4)) / 2400));
  const timberLift = timberMask * (2.6 + 2.8 * fbm2D(x * 0.032 - 5.1, z * 0.032 + 2.3, 4));

  // 5. Northern Alpine Peaks (North): towering snow-capped mountain amphitheater
  const northRamp = smoothstep(-36, -104, z);
  const nwCorner = smoothstep(-58, -112, x) * smoothstep(-10, -70, z);
  const neCorner = smoothstep(66, 114, x) * smoothstep(-15, -75, z);
  const mountainWeight = Math.min(1.0, northRamp * 1.15 + nwCorner * 0.75 + neCorner * 0.65);
  const alpineLift =
    mountainWeight *
    mountainWeight *
    (9.5 + 16.5 * ridgedNoise2D(x * 0.032 + 7.4, z * 0.032 - 6.1, 4));

  let h = baseElevation + plainsLift + oreLift + timberLift + alpineLift;

  // 6. Secluded Northern Alpine Glacial Lake nestled at (-12, -68)
  const lakeDist = Math.hypot((x + 12) * 0.78, (z + 68) * 1.15);
  if (lakeDist < 17.0) {
    const lakeFactor = smoothstep(7.5, 16.5, lakeDist);
    h = -1.75 + (h + 1.75) * lakeFactor;
  }

  // 7. Winding River + Southern Harbor Delta Bay carving
  if (z > -72) {
    const rDx = Math.abs(x - riverCenterX(z));
    const hw = riverHalfWidth(z);
    const bankBlend = smoothstep(hw * 0.42, hw + 7.5, rDx);
    const riverBed = -2.2 + 0.3 * valueNoise2D(x * 0.16, z * 0.16);
    h = riverBed + (h - riverBed) * bankBlend;
  }

  // 8. Southern Coastal Bay & Endless Ocean Taper (so coastlines curve naturally into the sea)
  const southOcean = smoothstep(68, 108, z);
  const westOcean = smoothstep(82, 118, -x) * smoothstep(22, 80, z);
  const eastOcean = smoothstep(84, 118, x) * smoothstep(26, 84, z);
  const outerDrop = smoothstep(106, 120, rEdge);
  const oceanFactor = Math.min(1.0, Math.max(southOcean, westOcean, eastOcean, outerDrop * 0.85));
  if (oceanFactor > 0) {
    const seaFloor = -3.4;
    h = h * (1.0 - oceanFactor) + seaFloor * oceanFactor;
  }

  return h;
}

export function terrainSlope(x: number, z: number): number {
  const eps = 0.85;
  const hx = (valleyHeight(x + eps, z) - valleyHeight(x - eps, z)) / (2 * eps);
  const hz = (valleyHeight(x, z + eps) - valleyHeight(x, z - eps)) / (2 * eps);
  return Math.hypot(hx, hz);
}

export function getBiomeAt(x: number, z: number): BiomeType {
  const h = valleyHeight(x, z);
  const slope = terrainSlope(x, z);
  if (h < -0.04) return "water";
  if (h < 0.65) return "beach";
  if (h > 12.2) return "alpine_peak";
  if (slope > 0.56) return "cliff";

  const oreDist = Math.hypot(x - 64, z + 46);
  if (oreDist < 36 && h > 3.2) return "ore_highlands";

  const plainsDist = Math.hypot(x - 56, z - 18);
  if (plainsDist < 42 && z > -18 && h < 6.0) return "golden_plains";

  if (x < -26) return "timberlands";
  return "basin_meadow";
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface TreeProp {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  leanX: number;
  leanZ: number;
  tint: number;
  kind: "pine" | "oak";
}

export interface RockProp {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  kind: "mossy" | "granite" | "seastack";
}

export interface ReedProp {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  hasFlower: boolean;
  flowerColor: string;
}

export interface LogProp {
  x: number;
  y: number;
  z: number;
  rotY: number;
  length: number;
}

export interface CrystalProp {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  tiltX: number;
  tiltZ: number;
}

export interface WorldProps {
  pines: TreeProp[];
  oaks: TreeProp[];
  rocks: RockProp[];
  reeds: ReedProp[];
  logs: LogProp[];
  crystals: CrystalProp[];
  steppingStones: RockProp[];
}

export interface ClearingZone {
  x: number;
  z: number;
  radius: number;
}

export function generateWorldProps(
  seed = 2026,
  clearings: ClearingZone[] = []
): WorldProps {
  const rng = mulberry32(seed);
  const pines: TreeProp[] = [];
  const oaks: TreeProp[] = [];
  const rocks: RockProp[] = [];
  const reeds: ReedProp[] = [];
  const logs: LogProp[] = [];
  const crystals: CrystalProp[] = [];
  const steppingStones: RockProp[] = [];

  const inCustomClearing = (x: number, z: number, extraPad = 0): boolean => {
    for (let i = 0; i < clearings.length; i++) {
      const c = clearings[i];
      const r = c.radius + extraPad;
      const dx = x - c.x;
      const dz = z - c.z;
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  };

  // Fast spatial grid hash for O(1) spacing checks across 1,300+ props
  const occupied = new Set<string>();
  const cellKey = (x: number, z: number, cell: number) =>
    `${Math.floor(x / cell)},${Math.floor(z / cell)}`;

  const claimSpace = (x: number, z: number, cell: number): boolean => {
    const cx = Math.floor(x / cell);
    const cz = Math.floor(z / cell);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        if (occupied.has(`${cx + dx},${cz + dz}`)) return false;
      }
    }
    occupied.add(`${cx},${cz}`);
    return true;
  };

  // Preserve open buildable clearings for future agent towns in Central Basin & Golden Plains
  const isTownClearing = (x: number, z: number) =>
    Math.hypot(x + 15, z - 4) < 12.0 ||
    Math.hypot(x - 16, z - 8) < 11.5 ||
    Math.hypot(x - 54, z - 20) < 18.0;

  // 1. Alpine Conifers (~620 dense across Western Timberlands, northern foothills & highland edges)
  for (let i = 0; i < 4200 && pines.length < 620; i++) {
    const x = (rng() * 2 - 1) * (HALF_WORLD - 12);
    const z = (rng() * 2 - 1) * (HALF_WORLD - 12);
    const h = valleyHeight(x, z);
    const slope = terrainSlope(x, z);
    const biome = getBiomeAt(x, z);
    if (h < 0.85 || h > 11.4 || slope > 0.56) continue;
    if (biome === "water" || biome === "beach" || biome === "ore_highlands") continue;
    if (isTownClearing(x, z) || inCustomClearing(x, z, 1.4)) continue;
    // Keep Golden Plains airy & pastoral (mostly oaks, rare pines)
    if (biome === "golden_plains" && rng() < 0.92) continue;
    if (biome === "basin_meadow" && z > 10 && rng() < 0.55) continue;
    if (!claimSpace(x, z, 2.5)) continue;

    pines.push({
      x,
      y: h - 0.14,
      z,
      scale: 0.95 + rng() * 0.95,
      rotY: rng() * Math.PI * 2,
      leanX: (rng() - 0.5) * 0.08,
      leanZ: (rng() - 0.5) * 0.08,
      tint: rng(),
      kind: "pine",
    });
  }

  // 2. Broadleaf Meadow & Prairie Oaks (~185 across Central Basin, Golden Plains, Harbor bluffs)
  for (let i = 0; i < 2400 && oaks.length < 185; i++) {
    const x = (rng() * 2 - 1) * (HALF_WORLD - 14);
    const z = (rng() * 2 - 1) * (HALF_WORLD - 14);
    const h = valleyHeight(x, z);
    const slope = terrainSlope(x, z);
    const biome = getBiomeAt(x, z);
    if (h < 0.7 || h > 5.8 || slope > 0.42) continue;
    if (biome !== "basin_meadow" && biome !== "golden_plains" && biome !== "timberlands") continue;
    if (inCustomClearing(x, z, 1.6)) continue;
    if (isTownClearing(x, z) && rng() < 0.82) continue;
    if (biome === "timberlands" && rng() < 0.72) continue;
    if (!claimSpace(x, z, 3.1)) continue;

    oaks.push({
      x,
      y: h - 0.12,
      z,
      scale: 0.95 + rng() * 0.85,
      rotY: rng() * Math.PI * 2,
      leanX: (rng() - 0.5) * 0.06,
      leanZ: (rng() - 0.5) * 0.06,
      tint: biome === "golden_plains" ? 0.55 + rng() * 0.45 : rng() * 0.85,
      kind: "oak",
    });
  }

  // 3. Boulders, Cliff Rocks & Coastal Sea Stacks (~240)
  const rockCells = new Set<string>();
  for (let i = 0; i < 2600 && rocks.length < 240; i++) {
    const x = (rng() * 2 - 1) * (HALF_WORLD - 10);
    const z = (rng() * 2 - 1) * (HALF_WORLD - 10);
    const h = valleyHeight(x, z);
    const slope = terrainSlope(x, z);
    const bankDist = distanceToRiverBank(x, z);

    const isCoastalStack = z > 46 && h > -1.35 && h < 0.35 && rng() < 0.16;
    const isRiverBank = z <= 55 && bankDist > -1.2 && bankDist < 3.2 && h > -0.4 && h < 2.2;
    const isHighlandRock = (slope > 0.42 || getBiomeAt(x, z) === "ore_highlands") && h > 1.5 && h < 12.5;
    if (!isCoastalStack && !isRiverBank && !isHighlandRock) continue;
    if (inCustomClearing(x, z, 0.8)) continue;

    const k = cellKey(x, z, 2.4);
    if (rockCells.has(k)) continue;
    rockCells.add(k);

    if (isCoastalStack) {
      const s = 1.6 + rng() * 2.4;
      rocks.push({
        x,
        y: h + s * 0.35,
        z,
        sx: s * (0.8 + rng() * 0.5),
        sy: s * (1.1 + rng() * 0.8),
        sz: s * (0.8 + rng() * 0.5),
        rotX: rng() * 0.3,
        rotY: rng() * Math.PI * 2,
        rotZ: rng() * 0.3,
        kind: "seastack",
      });
    } else {
      const s = isRiverBank ? 0.45 + rng() * 0.85 : 0.85 + rng() * 1.55;
      rocks.push({
        x,
        y: h - 0.15 * s,
        z,
        sx: s * (0.85 + rng() * 0.45),
        sy: s * (0.55 + rng() * 0.48),
        sz: s * (0.85 + rng() * 0.45),
        rotX: rng() * 0.5,
        rotY: rng() * Math.PI * 2,
        rotZ: rng() * 0.5,
        kind: isRiverBank || h < 4.8 ? "mossy" : "granite",
      });
    }
  }

  // 4. Riverside Reeds & Meadow Wildflower Patches (~240)
  const flowerPalette = ["#FDE047", "#F8FAFC", "#C084FC", "#FB923C"];
  for (let i = 0; i < 2000 && reeds.length < 240; i++) {
    const x = (rng() * 2 - 1) * (HALF_WORLD - 14);
    const z = (rng() * 2 - 1) * (HALF_WORLD - 14);
    const h = valleyHeight(x, z);
    const bankDist = distanceToRiverBank(x, z);
    const isReed = bankDist > -0.3 && bankDist < 3.4 && h > -0.02 && h < 1.1;
    const isWildflower = h > 0.8 && h < 4.0 && terrainSlope(x, z) < 0.3 && rng() < 0.38;
    if (!isReed && !isWildflower) continue;
    if (inCustomClearing(x, z, 0.2)) continue;
    reeds.push({
      x,
      y: h - 0.04,
      z,
      scale: 0.85 + rng() * 0.75,
      rotY: rng() * Math.PI * 2,
      hasFlower: isWildflower,
      flowerColor: flowerPalette[Math.floor(rng() * flowerPalette.length)],
    });
  }

  // 5. Fallen Mossy Timber Logs (~18)
  for (let i = 0; i < 200 && logs.length < 18; i++) {
    const x = -85 + rng() * 110;
    const z = -45 + rng() * 90;
    const h = valleyHeight(x, z);
    if (h < 1.0 || h > 5.0 || terrainSlope(x, z) > 0.28) continue;
    if (inCustomClearing(x, z, 1.0)) continue;
    logs.push({
      x,
      y: h + 0.14,
      z,
      rotY: rng() * Math.PI,
      length: 2.2 + rng() * 1.6,
    });
  }

  // 6. Glowing Amber/Gold Ore Crystals across the Eastern Ore Highlands (~48)
  for (let i = 0; i < 180 && crystals.length < 48; i++) {
    const ang = rng() * Math.PI * 2;
    const r = 3.0 + rng() * 26.0;
    const x = 62 + Math.cos(ang) * r;
    const z = -46 + Math.sin(ang) * r;
    const h = valleyHeight(x, z);
    if (h < 3.4 || terrainSlope(x, z) > 0.72) continue;
    crystals.push({
      x,
      y: h - 0.1,
      z,
      scale: 0.75 + rng() * 1.1,
      rotY: rng() * Math.PI * 2,
      tiltX: (rng() - 0.5) * 0.42,
      tiltZ: (rng() - 0.5) * 0.42,
    });
  }

  // 7. Natural River Ford Stepping Stones in Central River Basin (z = 4.0)
  const fordZ = 4.0;
  const fordCx = riverCenterX(fordZ);
  const fordHw = riverHalfWidth(fordZ);
  for (let i = 0; i < 8; i++) {
    const frac = -0.84 + (i / 7) * 1.68;
    steppingStones.push({
      x: fordCx + frac * fordHw,
      y: 0.05,
      z: fordZ + Math.sin(i * 1.2) * 0.6,
      sx: 0.65 + rng() * 0.25,
      sy: 0.24,
      sz: 0.56 + rng() * 0.24,
      rotX: 0,
      rotY: rng() * Math.PI,
      rotZ: 0,
      kind: "mossy",
    });
  }

  return { pines, oaks, rocks, reeds, logs, crystals, steppingStones };
}

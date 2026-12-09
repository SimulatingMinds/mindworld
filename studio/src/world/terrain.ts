/**
 * Deterministic procedural terrain, winding river, biome classification,
 * and organic prop placement for MindWorld's Genesis Valley.
 * Pure math — 100% deterministic across headless Remotion frames.
 */

export const WORLD_SIZE = 84;
export const HALF_WORLD = WORLD_SIZE / 2;

export type BiomeType =
  | "river"
  | "shore"
  | "fertile_bend"
  | "meadow"
  | "forest_slope"
  | "mineral_ridge"
  | "cliff"
  | "mountain_peak";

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

/** Winding S-curve river centerline running roughly North (-Z) to South (+Z). */
export function riverCenterX(z: number): number {
  return 5.4 * Math.sin(z * 0.088 + 0.35) + 2.1 * Math.cos(z * 0.042 - 0.5);
}

/** Variable river half-width (widens gently into a basin in the south). */
export function riverHalfWidth(z: number): number {
  const southernLagoon = smoothstep(14, 34, z) * 4.2;
  const ripple = 0.65 * Math.sin(z * 0.17 + 1.1);
  return 3.25 + ripple + southernLagoon;
}

/** Signed distance to river bank (< 0 inside river, > 0 on land). */
export function distanceToRiverBank(x: number, z: number): number {
  const cx = riverCenterX(z);
  const hw = riverHalfWidth(z);
  return Math.abs(x - cx) - hw;
}

/**
 * Shared 3D heightfield for Genesis Valley.
 * Water surface rests at y = 0.0.
 */
export function valleyHeight(x: number, z: number): number {
  const riverDx = Math.abs(x - riverCenterX(z));
  const hw = riverHalfWidth(z);

  // Rolling valley floor & buildable terraced meadows
  const macroHills = fbm2D(x * 0.032 + 4.1, z * 0.032 - 2.7, 4) * 2.1;
  const microDetail = fbm2D(x * 0.14 - 1.3, z * 0.14 + 3.4, 3) * 0.28;

  // Dramatic alpine mountain amphitheater wrapping North (-Z), West (-X), and Far East (+X)
  const northWall = smoothstep(-8, -36, z);
  const westWall = smoothstep(-14, -38, x);
  const eastWall = smoothstep(16, 39, x);
  const rimWeight = Math.min(1.0, northWall * 1.15 + westWall * 0.85 + eastWall * 0.72);
  const mountainRidges =
    rimWeight * rimWeight * (5.5 + 8.5 * ridgedNoise2D(x * 0.065 + 7.2, z * 0.065 - 5.1, 4));

  // Eastern mineral outcrop ridge (ore & copper/gold vein landmark)
  const mineralBump =
    3.1 * Math.exp(-((x - 16.5) * (x - 16.5) + (z + 6.5) * (z + 6.5)) / 52.0);

  // Gentle western sunlit bluff overlooking the river bend
  const westMeadowTerrace =
    0.85 * Math.exp(-((x + 11.5) * (x + 11.5) + (z - 4.0) * (z - 4.0)) / 95.0);

  // Southern lake opening so the river flows naturally out toward the horizon
  const southSlope = smoothstep(20, 41, z) * 2.4;

  let h = 1.45 + macroHills * 0.65 + microDetail + mountainRidges + mineralBump + westMeadowTerrace - southSlope;

  // Carve smooth river channel & gentle sandy floodbanks
  const bankFactor = smoothstep(hw * 0.45, hw + 5.2, riverDx);
  const bedDepth = -1.65 + 0.22 * valueNoise2D(x * 0.3, z * 0.3);
  h = bedDepth + (h - bedDepth) * bankFactor;

  return h;
}

/** Surface slope magnitude (0 = flat, > 0.75 = steep rocky cliff). */
export function terrainSlope(x: number, z: number): number {
  const eps = 0.45;
  const hx = (valleyHeight(x + eps, z) - valleyHeight(x - eps, z)) / (2 * eps);
  const hz = (valleyHeight(x, z + eps) - valleyHeight(x, z - eps)) / (2 * eps);
  return Math.hypot(hx, hz);
}

export function getBiomeAt(x: number, z: number): BiomeType {
  const h = valleyHeight(x, z);
  const slope = terrainSlope(x, z);
  const bankDist = distanceToRiverBank(x, z);

  if (h < -0.05) return "river";
  if (h < 0.42 || bankDist < 1.35) return "shore";
  if (h > 8.6) return "mountain_peak";
  if (slope > 0.72) return "cliff";

  const mineralDist = Math.hypot(x - 16.5, z + 6.5);
  if (mineralDist < 6.8 && h > 2.2) return "mineral_ridge";
  if (bankDist < 6.2 && h < 2.2) return "fertile_bend";
  if (h > 3.1) return "forest_slope";
  return "meadow";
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
  tint: number; // 0..1 shade/season variation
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
  mossy: boolean;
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

export interface ValleyProps {
  trees: TreeProp[];
  rocks: RockProp[];
  reeds: ReedProp[];
  logs: LogProp[];
  crystals: CrystalProp[];
  steppingStones: RockProp[];
}

export function generateValleyProps(seed = 2026): ValleyProps {
  const rng = mulberry32(seed);
  const trees: TreeProp[] = [];
  const rocks: RockProp[] = [];
  const reeds: ReedProp[] = [];
  const logs: LogProp[] = [];
  const crystals: CrystalProp[] = [];
  const steppingStones: RockProp[] = [];

  const isTooClose = (x: number, z: number, list: { x: number; z: number }[], minDist: number) =>
    list.some((p) => Math.hypot(p.x - x, p.z - z) < minDist);

  // Keep two generous sunlit meadows open along the river bend for future agent town building
  const isClearMeadow = (x: number, z: number) =>
    Math.hypot(x + 9.5, z - 3.5) < 5.8 || Math.hypot(x - 10.0, z - 5.5) < 5.5;

  // 1. Alpine Conifers (highland slopes & forest groves)
  for (let i = 0; i < 650 && trees.length < 118; i++) {
    const x = (rng() * 2 - 1) * (HALF_WORLD - 5);
    const z = (rng() * 2 - 1) * (HALF_WORLD - 5);
    const h = valleyHeight(x, z);
    const slope = terrainSlope(x, z);
    const biome = getBiomeAt(x, z);
    if (h < 0.7 || h > 7.6 || slope > 0.62) continue;
    if (biome === "river" || biome === "shore" || biome === "mineral_ridge") continue;
    if (isClearMeadow(x, z)) continue;
    // Prefer pines on slopes and northern half
    if (biome === "meadow" && z > 2 && rng() < 0.72) continue;
    if (isTooClose(x, z, trees, 2.2)) continue;

    trees.push({
      x,
      y: h - 0.12,
      z,
      scale: 0.85 + rng() * 0.72,
      rotY: rng() * Math.PI * 2,
      leanX: (rng() - 0.5) * 0.08,
      leanZ: (rng() - 0.5) * 0.08,
      tint: rng(),
      kind: "pine",
    });
  }

  // 2. Broadleaf Oaks & Birches (warm meadows & fertile river bends)
  const pineCount = trees.length;
  for (let i = 0; i < 450 && trees.length < pineCount + 46; i++) {
    const x = (rng() * 2 - 1) * (HALF_WORLD - 6);
    const z = (rng() * 2 - 1) * (HALF_WORLD - 6);
    const h = valleyHeight(x, z);
    const slope = terrainSlope(x, z);
    const biome = getBiomeAt(x, z);
    if (h < 0.45 || h > 4.2 || slope > 0.48) continue;
    if (biome !== "meadow" && biome !== "fertile_bend") continue;
    if (isClearMeadow(x, z) && rng() < 0.85) continue;
    if (isTooClose(x, z, trees, 2.7)) continue;

    trees.push({
      x,
      y: h - 0.1,
      z,
      scale: 0.88 + rng() * 0.62,
      rotY: rng() * Math.PI * 2,
      leanX: (rng() - 0.5) * 0.06,
      leanZ: (rng() - 0.5) * 0.06,
      tint: rng(),
      kind: "oak",
    });
  }

  // 3. Mossy Boulders (riverbanks, cliff bases, mineral ridge)
  for (let i = 0; i < 450 && rocks.length < 88; i++) {
    const x = (rng() * 2 - 1) * (HALF_WORLD - 4);
    const z = (rng() * 2 - 1) * (HALF_WORLD - 4);
    const h = valleyHeight(x, z);
    const slope = terrainSlope(x, z);
    const bankDist = distanceToRiverBank(x, z);
    const nearBank = bankDist > -0.9 && bankDist < 2.2;
    const nearCliff = slope > 0.48 && h > 1.2 && h < 8.5;
    if (!nearBank && !nearCliff) continue;
    if (isTooClose(x, z, rocks, 1.5)) continue;

    const base = nearBank ? 0.35 + rng() * 0.65 : 0.6 + rng() * 1.15;
    rocks.push({
      x,
      y: h - 0.14 * base,
      z,
      sx: base * (0.85 + rng() * 0.45),
      sy: base * (0.55 + rng() * 0.45),
      sz: base * (0.85 + rng() * 0.45),
      rotX: rng() * 0.5,
      rotY: rng() * Math.PI * 2,
      rotZ: rng() * 0.5,
      mossy: nearBank || h < 4.5,
    });
  }

  // 4. Riverside Reeds & Meadow Wildflower Clusters
  const flowerPalette = ["#FDE047", "#F8FAFC", "#C084FC", "#FB923C"];
  for (let i = 0; i < 520 && reeds.length < 115; i++) {
    const x = (rng() * 2 - 1) * (HALF_WORLD - 6);
    const z = (rng() * 2 - 1) * (HALF_WORLD - 6);
    const h = valleyHeight(x, z);
    const bankDist = distanceToRiverBank(x, z);
    const isBankReed = bankDist > -0.25 && bankDist < 2.4 && h > -0.02 && h < 0.9;
    const isMeadowFlower = h > 0.6 && h < 2.6 && terrainSlope(x, z) < 0.32 && rng() < 0.35;
    if (!isBankReed && !isMeadowFlower) continue;
    if (isTooClose(x, z, reeds, 1.1)) continue;

    reeds.push({
      x,
      y: h - 0.04,
      z,
      scale: 0.75 + rng() * 0.65,
      rotY: rng() * Math.PI * 2,
      hasFlower: isMeadowFlower,
      flowerColor: flowerPalette[Math.floor(rng() * flowerPalette.length)],
    });
  }

  // 5. Fallen Mossy Timber Logs in forest clearings
  for (let i = 0; i < 80 && logs.length < 10; i++) {
    const x = (rng() * 2 - 1) * 24;
    const z = (rng() * 2 - 1) * 24;
    const h = valleyHeight(x, z);
    if (h < 0.7 || h > 3.6 || terrainSlope(x, z) > 0.28) continue;
    if (isTooClose(x, z, trees, 1.5)) continue;
    logs.push({
      x,
      y: h + 0.12,
      z,
      rotY: rng() * Math.PI,
      length: 1.8 + rng() * 1.2,
    });
  }

  // 6. Glowing Golden/Copper Mineral Outcrops on the Eastern Ridge
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + rng() * 0.4;
    const r = 1.0 + rng() * 4.4;
    const x = 16.5 + Math.cos(ang) * r;
    const z = -6.5 + Math.sin(ang) * r;
    const h = valleyHeight(x, z);
    crystals.push({
      x,
      y: h - 0.1,
      z,
      scale: 0.55 + rng() * 0.75,
      rotY: rng() * Math.PI * 2,
      tiltX: (rng() - 0.5) * 0.4,
      tiltZ: (rng() - 0.5) * 0.4,
    });
  }

  // 7. Natural River Ford Stepping Stones (near z = 3.0 where future bridge will go)
  const fordZ = 3.0;
  const fordCx = riverCenterX(fordZ);
  const fordHw = riverHalfWidth(fordZ);
  for (let i = 0; i < 7; i++) {
    const frac = -0.82 + (i / 6) * 1.64;
    const sx = fordCx + frac * fordHw;
    const sz = fordZ + Math.sin(i * 1.3) * 0.55;
    steppingStones.push({
      x: sx,
      y: 0.04,
      z: sz,
      sx: 0.58 + rng() * 0.25,
      sy: 0.22,
      sz: 0.5 + rng() * 0.22,
      rotX: 0,
      rotY: rng() * Math.PI,
      rotZ: 0,
      mossy: true,
    });
  }

  return { trees, rocks, reeds, logs, crystals, steppingStones };
}

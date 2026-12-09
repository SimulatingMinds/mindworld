"""
Exact Python port of MindWorld's 240x240 6-region continent terrain math
(matching studio/src/world/terrain.ts) plus buildable plot placement.
"""

from __future__ import annotations

import math
import random
from dataclasses import dataclass

WORLD_SIZE = 240.0
HALF_WORLD = WORLD_SIZE / 2.0


@dataclass(frozen=True)
class RegionSpec:
    id: str
    label: str
    center_x: float
    center_z: float
    radius: float
    resources: tuple[str, ...]
    description: str


REGIONS: dict[str, RegionSpec] = {
    "central_basin": RegionSpec(
        id="central_basin",
        label="Central River Basin",
        center_x=0.0,
        center_z=4.0,
        radius=34.0,
        resources=("food", "wood", "stone"),
        description="Wide terraced meadows straddling the winding river & stepping-stone ford.",
    ),
    "golden_plains": RegionSpec(
        id="golden_plains",
        label="Golden Plains",
        center_x=56.0,
        center_z=18.0,
        radius=38.0,
        resources=("food", "wheat", "wood"),
        description="Sprawling sunlit grasslands ideal for large-scale farming & windmills.",
    ),
    "ore_highlands": RegionSpec(
        id="ore_highlands",
        label="Eastern Ore Highlands",
        center_x=62.0,
        center_z=-46.0,
        radius=34.0,
        resources=("stone", "ore"),
        description="Terraced rocky mesas packed with stone, iron, and glowing gold seams (scarce food).",
    ),
    "western_timberlands": RegionSpec(
        id="western_timberlands",
        label="Western Timberlands",
        center_x=-58.0,
        center_z=-4.0,
        radius=40.0,
        resources=("wood", "food"),
        description="Dense rolling pine and oak forest hills rich in lumber.",
    ),
    "harbor_delta": RegionSpec(
        id="harbor_delta",
        label="Southern Harbor Delta",
        center_x=28.0,
        center_z=56.0,
        radius=38.0,
        resources=("food", "wood"),
        description="Sheltered turquoise coastal bay with sandy coves for docks and trade ports.",
    ),
    "alpine_peaks": RegionSpec(
        id="alpine_peaks",
        label="Northern Alpine Peaks",
        center_x=-6.0,
        center_z=-74.0,
        radius=46.0,
        resources=("stone", "ore"),
        description="Towering snow-capped granite ridges cradling a secluded glacial lake.",
    ),
}

BUILDING_COSTS: dict[str, dict[str, int]] = {
    "bridge": {"wood": 5, "stone": 3},
    "house": {"wood": 4, "stone": 1},
    "town_hall": {"wood": 6, "stone": 5},
    "market": {"wood": 5, "stone": 2},
    "farmstead": {"wood": 4, "food": 2},
    "workshop": {"wood": 3, "stone": 4},
    "dock": {"wood": 6},
    "watchtower": {"wood": 3, "stone": 4},
    "signpost": {"wood": 1},
}


def _hash2d(ix: int, iz: int) -> float:
    n = math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123
    return n - math.floor(n)


def _smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def value_noise_2d(x: float, z: float) -> float:
    ix = math.floor(x)
    iz = math.floor(z)
    fx = x - ix
    fz = z - iz
    ux = fx * fx * (3.0 - 2.0 * fx)
    uz = fz * fz * (3.0 - 2.0 * fz)
    a = _hash2d(ix, iz)
    b = _hash2d(ix + 1, iz)
    c = _hash2d(ix, iz + 1)
    d = _hash2d(ix + 1, iz + 1)
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz


def fbm_2d(x: float, z: float, octaves: int = 5) -> float:
    val = 0.0
    amp = 0.5
    freq = 1.0
    norm = 0.0
    for _ in range(octaves):
        val += amp * (value_noise_2d(x * freq, z * freq) * 2.0 - 1.0)
        norm += amp
        amp *= 0.5
        freq *= 2.04
    return val / norm


def ridged_noise_2d(x: float, z: float, octaves: int = 4) -> float:
    val = 0.0
    amp = 0.5
    freq = 1.0
    norm = 0.0
    for _ in range(octaves):
        n = 1.0 - abs(value_noise_2d(x * freq, z * freq) * 2.0 - 1.0)
        val += amp * n * n
        norm += amp
        amp *= 0.5
        freq *= 2.1
    return val / norm


def river_center_x(z: float) -> float:
    return 9.5 * math.sin(z * 0.042 + 0.3) + 4.2 * math.cos(z * 0.021 - 0.6)


def river_half_width(z: float) -> float:
    ripple = 1.0 * math.sin(z * 0.09 + 1.2)
    delta_flare = _smoothstep(34.0, 86.0, z) * 32.0
    upper_narrow = 1.0 - _smoothstep(-32.0, -62.0, z) * 0.35
    return (4.6 + ripple) * upper_narrow + delta_flare


def valley_height(x: float, z: float) -> float:
    r_edge = max(abs(x), abs(z))
    macro = fbm_2d(x * 0.016 + 3.2, z * 0.016 - 4.1, 4) * 2.8
    detail = fbm_2d(x * 0.075 - 1.7, z * 0.075 + 2.9, 3) * 0.42

    basin_w = math.exp(-((x * x) / 1400.0 + ((z - 4.0) ** 2) / 1100.0))
    base_elev = 2.0 + macro * (1.0 - basin_w * 0.58) + detail * (1.0 - basin_w * 0.4)

    plains_mask = math.exp(-(((x - 58.0) ** 2) / 1800.0 + ((z - 18.0) ** 2) / 1700.0))
    plains_lift = plains_mask * (1.4 + 0.9 * math.sin(x * 0.06) * math.cos(z * 0.05))

    ore_mask = math.exp(-(((x - 64.0) ** 2) / 1350.0 + ((z + 46.0) ** 2) / 1250.0))
    raw_mesa = 5.5 + 5.5 * ridged_noise_2d(x * 0.042 + 1.4, z * 0.042 - 2.2, 4)
    terraced = raw_mesa * 0.72 + math.floor(raw_mesa / 2.2) * 2.2 * 0.28
    ore_lift = ore_mask * terraced

    timber_mask = math.exp(-(((x + 62.0) ** 2) / 2100.0 + ((z + 4.0) ** 2) / 2400.0))
    timber_lift = timber_mask * (2.6 + 2.8 * fbm_2d(x * 0.032 - 5.1, z * 0.032 + 2.3, 4))

    north_ramp = _smoothstep(-36.0, -104.0, z)
    nw_corner = _smoothstep(-58.0, -112.0, x) * _smoothstep(-10.0, -70.0, z)
    ne_corner = _smoothstep(66.0, 114.0, x) * _smoothstep(-15.0, -75.0, z)
    m_weight = min(1.0, north_ramp * 1.15 + nw_corner * 0.75 + ne_corner * 0.65)
    alpine_lift = (
        m_weight
        * m_weight
        * (9.5 + 16.5 * ridged_noise_2d(x * 0.032 + 7.4, z * 0.032 - 6.1, 4))
    )

    h = base_elev + plains_lift + ore_lift + timber_lift + alpine_lift

    lake_dist = math.hypot((x + 12.0) * 0.78, (z + 68.0) * 1.15)
    if lake_dist < 17.0:
        lf = _smoothstep(7.5, 16.5, lake_dist)
        h = -1.75 + (h + 1.75) * lf

    if z > -72.0:
        rdx = abs(x - river_center_x(z))
        hw = river_half_width(z)
        bank_blend = _smoothstep(hw * 0.42, hw + 7.5, rdx)
        river_bed = -2.2 + 0.3 * value_noise_2d(x * 0.16, z * 0.16)
        h = river_bed + (h - river_bed) * bank_blend

    south_ocean = _smoothstep(68.0, 108.0, z)
    west_ocean = _smoothstep(82.0, 118.0, -x) * _smoothstep(22.0, 80.0, z)
    east_ocean = _smoothstep(84.0, 118.0, x) * _smoothstep(26.0, 84.0, z)
    outer_drop = _smoothstep(106.0, 120.0, r_edge)
    ocean_f = min(1.0, max(south_ocean, west_ocean, east_ocean, outer_drop * 0.85))
    if ocean_f > 0.0:
        h = h * (1.0 - ocean_f) + (-3.4) * ocean_f

    return h


def terrain_slope(x: float, z: float) -> float:
    eps = 0.85
    hx = (valley_height(x + eps, z) - valley_height(x - eps, z)) / (2.0 * eps)
    hz = (valley_height(x, z + eps) - valley_height(x, z - eps)) / (2.0 * eps)
    return math.hypot(hx, hz)


def sample_region_point(region_id: str, rng: random.Random) -> tuple[float, float]:
    """Return a clean dry walkable coordinate inside the specified region."""
    spec = REGIONS.get(region_id, REGIONS["central_basin"])
    for _ in range(40):
        ang = rng.uniform(0.0, 2.0 * math.pi)
        r = rng.uniform(3.0, spec.radius * 0.72)
        x = max(-102.0, min(102.0, spec.center_x + math.cos(ang) * r))
        z = max(-92.0, min(88.0, spec.center_z + math.sin(ang) * r))
        if valley_height(x, z) >= 0.75 and terrain_slope(x, z) <= 0.42:
            return round(x, 2), round(z, 2)
    return round(spec.center_x, 2), round(spec.center_z, 2)


def find_build_plot(
    region_id: str,
    kind: str,
    existing_coords: list[tuple[float, float]],
    rng: random.Random,
) -> tuple[float, float, float, float | None]:
    """
    Choose a realistic, non-overlapping 3D plot `(x, z, rotation, span_length)` for a building:
    - `bridge` snaps cleanly across the winding river with exact riverbank span.
    - `dock` snaps to the sheltered turquoise Harbor Delta shoreline.
    - Land buildings snap to dry, gentle ground inside the chosen region.
    """
    if kind == "bridge":
        z_cand = 10.0 if not any(abs(ez - 10.0) < 6.0 for _, ez in existing_coords) else -8.0
        bx = river_center_x(z_cand)
        dx_dz = (river_center_x(z_cand + 1.0) - river_center_x(z_cand - 1.0)) / 2.0
        rot = -math.atan(dx_dz)
        span = round(river_half_width(z_cand) * 2.0 + 7.4, 2)
        return round(bx, 2), round(z_cand, 2), round(rot, 3), span

    if kind == "dock":
        return 24.5, 60.2, -0.92, None

    spec = REGIONS.get(region_id, REGIONS["central_basin"])
    if kind in ("town_hall", "market", "farmstead"):
        min_spacing = 8.5
    elif kind in ("workshop", "watchtower"):
        min_spacing = 6.5
    else:
        min_spacing = 5.2

    for spacing in (min_spacing, min_spacing * 0.72):
        for _ in range(60):
            ang = rng.uniform(0.0, 2.0 * math.pi)
            r = rng.uniform(4.5, spec.radius * 0.82)
            x = max(-96.0, min(96.0, spec.center_x + math.cos(ang) * r))
            z = max(-80.0, min(78.0, spec.center_z + math.sin(ang) * r))
            h = valley_height(x, z)
            if h < 0.85 or terrain_slope(x, z) > 0.36:
                continue
            # Keep land buildings cleanly off the riverbank edge
            if abs(x - river_center_x(z)) < river_half_width(z) + 4.5 and z > -65.0:
                continue
            if any(math.hypot(x - ex, z - ez) < spacing for ex, ez in existing_coords):
                continue
            rot = round(rng.uniform(-math.pi, math.pi), 2)
            return round(x, 2), round(z, 2), rot, None

    # Safe fallback inside region
    fx, fz = sample_region_point(region_id, rng)
    return fx, fz, 0.0, None

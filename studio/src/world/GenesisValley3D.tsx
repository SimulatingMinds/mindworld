import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import {
  WORLD_SIZE,
  distanceToRiverBank,
  fbm2D,
  generateValleyProps,
  terrainSlope,
  valleyHeight,
} from "./terrain";
import { createBarkTexture, createGroundBumpTexture } from "./textures";
import { WaterShader } from "./WaterShader";
import {
  ATMOSPHERE_THEMES,
  SkyAtmosphere,
  TimeOfDayPreset,
} from "./SkyAtmosphere";

interface CameraRigProps {
  position: [number, number, number];
  target: [number, number, number];
  fov?: number;
}

/** Deterministic camera rig driven strictly by Remotion frame props (NO useFrame!). */
export const CameraRig: React.FC<CameraRigProps> = ({
  position,
  target,
  fov = 40,
}) => {
  const { camera } = useThree();

  useLayoutEffect(() => {
    camera.position.set(position[0], position[1], position[2]);
    if (camera instanceof THREE.PerspectiveCamera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(target[0], target[1], target[2]);
  }, [
    camera,
    position[0],
    position[1],
    position[2],
    target[0],
    target[1],
    target[2],
    fov,
  ]);

  return null;
};

interface GenesisValley3DProps {
  frame: number;
  timeOfDay?: TimeOfDayPreset;
  seed?: number;
}

const PINE_PALETTE = ["#1B4D3E", "#215A41", "#184438", "#276444", "#2E6A42"];
const OAK_PALETTE = ["#3E7B3B", "#4F8A3E", "#65933E", "#7B983B", "#C58936"];

export const GenesisValley3D: React.FC<GenesisValley3DProps> = ({
  frame,
  timeOfDay = "golden_hour",
  seed = 2026,
}) => {
  const theme = ATMOSPHERE_THEMES[timeOfDay];

  const groundBump = useMemo(() => createGroundBumpTexture(), []);
  const barkTex = useMemo(() => createBarkTexture(), []);
  const props = useMemo(() => generateValleyProps(seed), [seed]);

  // High-resolution 168x168 sculpted valley terrain with realistic slope-aware biome blending
  const terrainGeo = useMemo(() => {
    const segs = 168;
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const cRiverbed = new THREE.Color("#3D4A47");
    const cSand = new THREE.Color("#C7AE82");
    const cWetGrass = new THREE.Color("#3A7D44");
    const cMeadow = new THREE.Color("#4E8E46");
    const cSunMeadow = new THREE.Color("#739E46");
    const cForest = new THREE.Color("#2C613B");
    const cCliff = new THREE.Color("#5E656E");
    const cDarkSlate = new THREE.Color("#454C56");
    const cAlpinePeak = new THREE.Color("#CBD5E1");
    const cMineral = new THREE.Color("#7E6B56");
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = valleyHeight(x, z);
      pos.setY(i, h);

      const slope = terrainSlope(x, z);
      const bankDist = distanceToRiverBank(x, z);
      const patch = 0.5 + 0.5 * fbm2D(x * 0.11 + 2.5, z * 0.11 - 1.9, 3);
      const mineralDist = Math.hypot(x - 16.5, z + 6.5);

      if (h < -0.15) {
        tmp.copy(cRiverbed).lerp(cSand, Math.max(0, (h + 1.4) / 1.3));
      } else if (h < 0.42 || bankDist < 1.05) {
        const t = Math.max(0, Math.min(1, (h + 0.1) / 0.6));
        tmp.copy(cSand).lerp(cWetGrass, t * 0.55);
      } else {
        // Organic grass variation across meadows & forested slopes
        tmp.copy(cMeadow).lerp(cSunMeadow, patch * 0.7);
        if (bankDist < 5.5) {
          tmp.lerp(cWetGrass, 0.35);
        }
        if (h > 2.8) {
          tmp.lerp(cForest, Math.min(1, (h - 2.8) / 2.6) * 0.72);
        }
        if (mineralDist < 7.2) {
          tmp.lerp(cMineral, (1 - mineralDist / 7.2) * 0.75);
        }
        // Slope-driven granite cliff rock faces (AAA terrain look!)
        if (slope > 0.42) {
          const rockT = Math.min(1, (slope - 0.42) / 0.45);
          tmp.lerp(patch > 0.5 ? cCliff : cDarkSlate, rockT);
        }
        // Snow-dusted alpine summits above y = 8.4
        if (h > 8.2 && slope < 0.85) {
          const snowT = Math.min(1, (h - 8.2) / 2.6);
          tmp.lerp(cAlpinePeak, snowT * 0.88);
        }
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <group>
      <fog attach="fog" args={[theme.fogColor, theme.fogNear, theme.fogFar]} />

      {/* Atmospheric Sky Dome, Volumetric-Style Clouds & Birds */}
      <SkyAtmosphere frame={frame} theme={theme} />

      {/* Studio Multi-Point Lighting with Crisp Soft PCF Shadows */}
      <hemisphereLight
        args={[theme.hemiSky, theme.hemiGround, theme.hemiIntensity]}
      />
      <directionalLight
        position={theme.sunDir}
        intensity={theme.sunIntensity}
        color={theme.sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-38}
        shadow-camera-right={38}
        shadow-camera-top={38}
        shadow-camera-bottom={-38}
        shadow-camera-near={2}
        shadow-camera-far={125}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      />
      {/* Cool subtle sky fill light from opposite side for sculpted 3D depth */}
      <directionalLight
        position={[-theme.sunDir[0] * 0.8, 14, -theme.sunDir[2] * 0.8]}
        intensity={timeOfDay === "twilight" ? 0.45 : 0.35}
        color={timeOfDay === "twilight" ? "#38BDF8" : "#93C5FD"}
      />

      {/* Sculpted High-Res Valley Terrain with Micro-Bump PBR Detail */}
      <mesh geometry={terrainGeo} receiveShadow castShadow>
        <meshStandardMaterial
          vertexColors
          bumpMap={groundBump}
          bumpScale={0.14}
          roughness={0.92}
          metalness={0.03}
        />
      </mesh>

      {/* Custom GLSL Animated Water Surface with Shoreline Foam & Sun Sparkle */}
      <WaterShader
        frame={frame}
        sunDir={theme.sunDir}
        sunColor={theme.sunColor}
        skyColor={timeOfDay === "twilight" ? "#3B82F6" : "#67B7DC"}
        shallowColor={theme.waterShallow}
        deepColor={theme.waterDeep}
      />

      {/* Organic Multi-Tier Alpine Conifers & Broadleaf Oaks */}
      {props.trees.map((t, idx) => {
        const sway = Math.sin(frame * 0.045 + idx * 1.17) * 0.025;
        if (t.kind === "pine") {
          const leafColor =
            PINE_PALETTE[Math.floor(t.tint * PINE_PALETTE.length) % PINE_PALETTE.length];
          return (
            <group
              key={`pine-${idx}`}
              position={[t.x, t.y, t.z]}
              rotation={[t.leanX, t.rotY, t.leanZ + sway]}
              scale={[t.scale, t.scale, t.scale]}
            >
              {/* Textured tapered trunk */}
              <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.1, 0.22, 1.9, 7]} />
                <meshStandardMaterial map={barkTex} roughness={0.95} />
              </mesh>
              {/* 5 irregular organically rotated foliage boughs */}
              {[
                { y: 1.45, r: 1.05, h: 1.15, rot: 0.2 },
                { y: 2.05, r: 0.88, h: 1.05, rot: 0.9 },
                { y: 2.6, r: 0.7, h: 0.95, rot: 1.7 },
                { y: 3.1, r: 0.5, h: 0.82, rot: 2.4 },
                { y: 3.55, r: 0.28, h: 0.65, rot: 3.1 },
              ].map((tier, ti) => (
                <mesh
                  key={ti}
                  position={[0, tier.y, 0]}
                  rotation={[0.04 * (ti % 2 ? 1 : -1), tier.rot, 0.03 * (ti % 3 - 1)]}
                  castShadow
                  receiveShadow
                >
                  <coneGeometry args={[tier.r, tier.h, 7]} />
                  <meshStandardMaterial
                    color={leafColor}
                    roughness={0.86}
                    flatShading
                  />
                </mesh>
              ))}
            </group>
          );
        }

        // Broadleaf Oak / Sunlit Meadow Tree
        const canopyColor =
          OAK_PALETTE[Math.floor(t.tint * OAK_PALETTE.length) % OAK_PALETTE.length];
        return (
          <group
            key={`oak-${idx}`}
            position={[t.x, t.y, t.z]}
            rotation={[t.leanX, t.rotY, t.leanZ + sway * 0.8]}
            scale={[t.scale, t.scale, t.scale]}
          >
            {/* Trunk + angled bough */}
            <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.14, 0.26, 1.7, 7]} />
              <meshStandardMaterial map={barkTex} roughness={0.95} />
            </mesh>
            <mesh position={[0.25, 1.45, 0.1]} rotation={[0.2, 0, -0.55]} castShadow>
              <cylinderGeometry args={[0.06, 0.11, 0.9, 6]} />
              <meshStandardMaterial map={barkTex} roughness={0.95} />
            </mesh>
            {/* Organic multi-cluster broadleaf crown */}
            {[
              { pos: [0, 2.25, 0] as [number, number, number], r: 0.92 },
              { pos: [0.65, 1.95, 0.28] as [number, number, number], r: 0.72 },
              { pos: [-0.62, 1.92, -0.25] as [number, number, number], r: 0.68 },
              { pos: [0.18, 2.02, -0.64] as [number, number, number], r: 0.66 },
              { pos: [-0.25, 2.55, 0.35] as [number, number, number], r: 0.6 },
            ].map((lobe, li) => (
              <mesh key={li} position={lobe.pos} castShadow receiveShadow>
                <dodecahedronGeometry args={[lobe.r, 1]} />
                <meshStandardMaterial
                  color={canopyColor}
                  roughness={0.84}
                  flatShading
                />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Mossy Riverbank & Cliff Boulders */}
      {props.rocks.map((r, idx) => (
        <mesh
          key={`rock-${idx}`}
          position={[r.x, r.y, r.z]}
          rotation={[r.rotX, r.rotY, r.rotZ]}
          scale={[r.sx, r.sy, r.sz]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[0.72, 1]} />
          <meshStandardMaterial
            color={r.mossy ? "#5D6B5E" : "#6E757E"}
            bumpMap={groundBump}
            bumpScale={0.08}
            roughness={0.94}
            flatShading
          />
        </mesh>
      ))}

      {/* Natural River Ford Stepping Stones */}
      {props.steppingStones.map((s, idx) => (
        <mesh
          key={`step-${idx}`}
          position={[s.x, s.y, s.z]}
          rotation={[0, s.rotY, 0]}
          scale={[s.sx, s.sy, s.sz]}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.75, 0.9, 1.0, 7]} />
          <meshStandardMaterial color="#6B7280" roughness={0.85} flatShading />
        </mesh>
      ))}

      {/* Riverside Reeds & Meadow Wildflowers */}
      {props.reeds.map((rd, idx) => {
        const breeze = Math.sin(frame * 0.08 + idx) * 0.08;
        return (
          <group
            key={`reed-${idx}`}
            position={[rd.x, rd.y, rd.z]}
            rotation={[0, rd.rotY, breeze]}
            scale={[rd.scale, rd.scale, rd.scale]}
          >
            {[-0.14, 0, 0.14].map((dx, bi) => (
              <mesh
                key={bi}
                position={[dx, 0.28, (bi - 1) * 0.08]}
                rotation={[0.08 * (bi - 1), 0, 0.1 * (bi - 1)]}
              >
                <coneGeometry args={[0.04, 0.56, 4]} />
                <meshStandardMaterial
                  color={rd.hasFlower ? "#4D8B41" : "#366B36"}
                  roughness={0.85}
                />
              </mesh>
            ))}
            {rd.hasFlower && (
              <mesh position={[0, 0.52, 0]}>
                <dodecahedronGeometry args={[0.09, 0]} />
                <meshStandardMaterial
                  color={rd.flowerColor}
                  emissive={rd.flowerColor}
                  emissiveIntensity={0.22}
                />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Fallen Mossy Timber Logs */}
      {props.logs.map((lg, idx) => (
        <mesh
          key={`log-${idx}`}
          position={[lg.x, lg.y, lg.z]}
          rotation={[0, lg.rotY, Math.PI / 2]}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.14, 0.18, lg.length, 7]} />
          <meshStandardMaterial map={barkTex} roughness={0.95} />
        </mesh>
      ))}

      {/* Eastern Mineral Ridge Ore & Golden Crystal Veins */}
      {props.crystals.map((c, idx) => (
        <mesh
          key={`cry-${idx}`}
          position={[c.x, c.y + 0.35 * c.scale, c.z]}
          rotation={[c.tiltX, c.rotY, c.tiltZ]}
          scale={[0.42 * c.scale, 1.05 * c.scale, 0.42 * c.scale]}
          castShadow
        >
          <octahedronGeometry args={[0.62, 0]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive="#D97706"
            emissiveIntensity={timeOfDay === "twilight" ? 0.95 : 0.45}
            metalness={0.65}
            roughness={0.25}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
};

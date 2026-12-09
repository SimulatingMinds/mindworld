import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import {
  WORLD_SIZE,
  distanceToRiverBank,
  fbm2D,
  generateWorldProps,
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
import { InstancedFlora } from "./InstancedFlora";
import { TownSnapshot } from "./townTypes";
import { TownArchitecture3D } from "./TownArchitecture3D";
import { ArticulatedAgents3D } from "./ArticulatedAgents3D";

interface CameraRigProps {
  position: [number, number, number];
  target: [number, number, number];
  fov?: number;
}

/** Deterministic camera rig driven strictly by Remotion frame props (NO useFrame!). */
export const CameraRig: React.FC<CameraRigProps> = ({
  position,
  target,
  fov = 42,
}) => {
  const { camera } = useThree();

  useLayoutEffect(() => {
    camera.position.set(position[0], position[1], position[2]);
    if (camera instanceof THREE.PerspectiveCamera) {
      if (camera.fov !== fov) camera.fov = fov;
      if (camera.far < 900) camera.far = 1000;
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
  shadowTarget?: [number, number, number];
  shadowSpan?: number;
  town?: TownSnapshot;
  currentDay?: number;
  dayProgress?: number;
}

export const GenesisValley3D: React.FC<GenesisValley3DProps> = ({
  frame,
  timeOfDay = "golden_hour",
  seed = 2026,
  shadowTarget = [0, 0, 0],
  shadowSpan = 74,
  town,
  currentDay,
  dayProgress,
}) => {
  const theme = ATMOSPHERE_THEMES[timeOfDay];

  const groundBump = useMemo(() => {
    const tex = createGroundBumpTexture();
    tex.repeat.set(56, 56);
    return tex;
  }, []);
  const barkTex = useMemo(() => createBarkTexture(), []);
  const worldProps = useMemo(
    () => generateWorldProps(seed, town?.clearings ?? []),
    [seed, town]
  );

  // Camera-tracking directional shadow target for crisp shadows across the 240x240 continent
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const lightTarget = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    lightTarget.position.set(shadowTarget[0], 0, shadowTarget[2]);
    lightTarget.updateMatrixWorld();
    if (lightRef.current) {
      lightRef.current.target = lightTarget;
    }
  }, [lightTarget, shadowTarget[0], shadowTarget[2]]);

  // High-resolution 220x220 sculpted 240x240 multi-region continent terrain
  const terrainGeo = useMemo(() => {
    const segs = 220;
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const cSeaBed = new THREE.Color("#2D4247");
    const cSand = new THREE.Color("#D6BE8E");
    const cWetGrass = new THREE.Color("#3C8446");
    const cMeadow = new THREE.Color("#529347");
    const cGoldenPlains = new THREE.Color("#9BA442");
    const cSunWheat = new THREE.Color("#B8AD49");
    const cTimberFloor = new THREE.Color("#2D633B");
    const cOreMesa = new THREE.Color("#8C6A52");
    const cOreTerracotta = new THREE.Color("#9C6444");
    const cCliff = new THREE.Color("#5E6670");
    const cDarkSlate = new THREE.Color("#454D58");
    const cSnow = new THREE.Color("#DCE6F2");
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = valleyHeight(x, z);
      pos.setY(i, h);

      const slope = terrainSlope(x, z);
      const bankDist = distanceToRiverBank(x, z);
      const patch = 0.5 + 0.5 * fbm2D(x * 0.055 + 2.5, z * 0.055 - 1.9, 3);

      const plainsWeight = Math.exp(-(((x - 56) * (x - 56)) / 1700 + ((z - 18) * (z - 18)) / 1600));
      const oreWeight = Math.exp(-(((x - 62) * (x - 62)) / 1200 + ((z + 46) * (z + 46)) / 1150));
      const timberWeight = Math.exp(-(((x + 60) * (x + 60)) / 2200 + ((z + 4) * (z + 4)) / 2400));

      if (h < -0.25) {
        tmp.copy(cSeaBed).lerp(cSand, Math.max(0, (h + 2.0) / 1.8));
      } else if (h < 0.72) {
        // Golden sandy beaches along Harbor Delta & riverbanks
        const t = Math.max(0, Math.min(1, (h + 0.1) / 0.85));
        tmp.copy(cSand).lerp(cWetGrass, t * (z > 44 ? 0.3 : 0.55));
      } else {
        // Base sunlit basin meadow
        tmp.copy(cMeadow).lerp(cWetGrass, bankDist < 7 ? 0.35 : 0.0);

        // Blend Golden Plains agricultural grasslands (East)
        if (plainsWeight > 0.04) {
          const pCol = cGoldenPlains.clone().lerp(cSunWheat, patch * 0.75);
          tmp.lerp(pCol, Math.min(1, plainsWeight * 1.15));
        }

        // Blend Western Timberlands deep woodland floor (West)
        if (timberWeight > 0.05 || h > 4.2) {
          const tFactor = Math.min(1, Math.max(timberWeight * 0.85, (h - 4.2) / 4.0 * 0.65));
          tmp.lerp(cTimberFloor, tFactor);
        }

        // Blend Eastern Ore Highlands mineral mesas (Northeast)
        if (oreWeight > 0.08) {
          const oCol = cOreMesa.clone().lerp(cOreTerracotta, patch * 0.65);
          tmp.lerp(oCol, Math.min(1, oreWeight * 1.25));
        }

        // Slope-driven granite cliffs everywhere
        if (slope > 0.4) {
          const rockT = Math.min(1, (slope - 0.4) / 0.42);
          tmp.lerp(patch > 0.5 ? cCliff : cDarkSlate, rockT);
        }

        // Crisp snow-dusted alpine peaks above y = 12.0
        if (h > 11.8 && slope < 0.9) {
          const snowT = Math.min(1, (h - 11.8) / 4.2);
          tmp.lerp(cSnow, snowT * 0.9);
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

  const sunPos: [number, number, number] = [
    shadowTarget[0] + theme.sunDir[0] * 1.5,
    theme.sunDir[1] * 1.8,
    shadowTarget[2] + theme.sunDir[2] * 1.5,
  ];

  return (
    <group>
      <fog attach="fog" args={[theme.fogColor, theme.fogNear, theme.fogFar]} />

      <SkyAtmosphere frame={frame} theme={theme} />

      {/* Camera-tracking directional sun + soft PCF shadows */}
      <primitive object={lightTarget} />
      <hemisphereLight
        args={[theme.hemiSky, theme.hemiGround, theme.hemiIntensity]}
      />
      <directionalLight
        ref={lightRef}
        position={sunPos}
        intensity={theme.sunIntensity}
        color={theme.sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-shadowSpan}
        shadow-camera-right={shadowSpan}
        shadow-camera-top={shadowSpan}
        shadow-camera-bottom={-shadowSpan}
        shadow-camera-near={5}
        shadow-camera-far={260}
        shadow-bias={-0.0004}
        shadow-normalBias={0.06}
      />
      <directionalLight
        position={[-theme.sunDir[0], 24, -theme.sunDir[2]]}
        intensity={timeOfDay === "twilight" ? 0.45 : 0.35}
        color={timeOfDay === "twilight" ? "#38BDF8" : "#93C5FD"}
      />

      {/* Sculpted 240x240 Multi-Region Continent Terrain */}
      <mesh geometry={terrainGeo} receiveShadow castShadow>
        <meshStandardMaterial
          vertexColors
          bumpMap={groundBump}
          bumpScale={0.16}
          roughness={0.92}
          metalness={0.03}
        />
      </mesh>

      {/* Depth-Aware River, Alpine Lake, Harbor Bay & Endless Ocean */}
      <WaterShader
        frame={frame}
        sunDir={theme.sunDir}
        sunColor={theme.sunColor}
        skyColor={timeOfDay === "twilight" ? "#3B82F6" : "#67B7DC"}
        shallowColor={theme.waterShallow}
        deepColor={theme.waterDeep}
      />

      {/* GPU-Instanced Multi-Region Flora (~1,300+ trees, rocks, reeds, crystals) */}
      <InstancedFlora
        props={worldProps}
        barkTex={barkTex}
        groundBump={groundBump}
        isTwilight={timeOfDay === "twilight"}
      />

      {/* Agent-Built Modular Town Architecture, A* Roads & Articulated 3D Agents */}
      {town && (
        <>
          <TownArchitecture3D
            structures={town.structures}
            roads={town.roads}
            frame={frame}
            isTwilight={timeOfDay === "twilight"}
            currentDay={currentDay}
            dayProgress={dayProgress}
          />
          <ArticulatedAgents3D
            agents={town.agents}
            structures={town.structures}
            frame={frame}
            isTwilight={timeOfDay === "twilight"}
          />
        </>
      )}
    </group>
  );
};

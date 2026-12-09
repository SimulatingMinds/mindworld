import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { WorldProps } from "./terrain";

interface InstancedFloraProps {
  props: WorldProps;
  barkTex: THREE.CanvasTexture;
  groundBump: THREE.CanvasTexture;
  isTwilight: boolean;
}

const PINE_PALETTE = [
  "#1D5441",
  "#246145",
  "#1B4A3C",
  "#2B6C48",
  "#337345",
];

const OAK_PALETTE = [
  "#3F7F3D",
  "#538F40",
  "#6C9A3E",
  "#8FA13B",
  "#CC8B34",
];

const PINE_TIERS = [
  { y: 1.55, r: 1.12, h: 1.25, rot: 0.2 },
  { y: 2.2, r: 0.94, h: 1.12, rot: 0.9 },
  { y: 2.8, r: 0.74, h: 1.0, rot: 1.7 },
  { y: 3.35, r: 0.54, h: 0.88, rot: 2.4 },
  { y: 3.82, r: 0.3, h: 0.68, rot: 3.1 },
];

const OAK_LOBES: { pos: [number, number, number]; r: number }[] = [
  { pos: [0, 2.35, 0], r: 0.98 },
  { pos: [0.68, 2.02, 0.3], r: 0.76 },
  { pos: [-0.65, 1.98, -0.26], r: 0.72 },
  { pos: [0.2, 2.08, -0.66], r: 0.7 },
  { pos: [-0.26, 2.66, 0.36], r: 0.64 },
];

/**
 * GPU-instanced multi-region flora renderer (~1,300+ natural objects in ~17 draw calls).
 * Purely deterministic (zero useFrame); material colors remain #ffffff when using instanceColor!
 */
export const InstancedFlora: React.FC<InstancedFloraProps> = ({
  props,
  barkTex,
  groundBump,
  isTwilight,
}) => {
  const pineTrunkRef = useRef<THREE.InstancedMesh>(null);
  const pineTierRefs = [
    useRef<THREE.InstancedMesh>(null),
    useRef<THREE.InstancedMesh>(null),
    useRef<THREE.InstancedMesh>(null),
    useRef<THREE.InstancedMesh>(null),
    useRef<THREE.InstancedMesh>(null),
  ];

  const oakTrunkRef = useRef<THREE.InstancedMesh>(null);
  const oakLobeRefs = [
    useRef<THREE.InstancedMesh>(null),
    useRef<THREE.InstancedMesh>(null),
    useRef<THREE.InstancedMesh>(null),
    useRef<THREE.InstancedMesh>(null),
    useRef<THREE.InstancedMesh>(null),
  ];

  const rockRef = useRef<THREE.InstancedMesh>(null);
  const crystalRef = useRef<THREE.InstancedMesh>(null);
  const reedRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);
  const logRef = useRef<THREE.InstancedMesh>(null);
  const stepRef = useRef<THREE.InstancedMesh>(null);

  const flowerReeds = useMemo(
    () => props.reeds.filter((r) => r.hasFlower),
    [props.reeds]
  );

  // Populate all InstancedMesh matrices & colors deterministically
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const localObj = new THREE.Object3D();
    const parentMat = new THREE.Matrix4();
    const childMat = new THREE.Matrix4();
    const finalMat = new THREE.Matrix4();
    const col = new THREE.Color();

    // 1. Pines (trunk + 5 staggered foliage tiers)
    const trunkMesh = pineTrunkRef.current;
    if (trunkMesh) {
      props.pines.forEach((t, i) => {
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(t.leanX, t.rotY, t.leanZ);
        dummy.scale.set(t.scale, t.scale, t.scale);
        dummy.updateMatrix();
        parentMat.copy(dummy.matrix);

        localObj.position.set(0, 1.0, 0);
        localObj.rotation.set(0, 0, 0);
        localObj.scale.set(1, 1, 1);
        localObj.updateMatrix();
        finalMat.multiplyMatrices(parentMat, localObj.matrix);
        trunkMesh.setMatrixAt(i, finalMat);

        const hex =
          PINE_PALETTE[Math.floor(t.tint * PINE_PALETTE.length) % PINE_PALETTE.length];
        col.set(hex);

        PINE_TIERS.forEach((tier, ti) => {
          const tierMesh = pineTierRefs[ti].current;
          if (!tierMesh) return;
          localObj.position.set(0, tier.y, 0);
          localObj.rotation.set(
            0.04 * (ti % 2 ? 1 : -1),
            tier.rot,
            0.03 * ((ti % 3) - 1)
          );
          localObj.scale.set(1, 1, 1);
          localObj.updateMatrix();
          childMat.copy(localObj.matrix);
          finalMat.multiplyMatrices(parentMat, childMat);
          tierMesh.setMatrixAt(i, finalMat);
          tierMesh.setColorAt(i, col);
        });
      });

      trunkMesh.instanceMatrix.needsUpdate = true;
      pineTierRefs.forEach((ref) => {
        if (ref.current) {
          ref.current.instanceMatrix.needsUpdate = true;
          if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
        }
      });
    }

    // 2. Broadleaf Oaks (trunk + 5 organic canopy lobes)
    const oakTrunk = oakTrunkRef.current;
    if (oakTrunk) {
      props.oaks.forEach((t, i) => {
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(t.leanX, t.rotY, t.leanZ);
        dummy.scale.set(t.scale, t.scale, t.scale);
        dummy.updateMatrix();
        parentMat.copy(dummy.matrix);

        localObj.position.set(0, 0.9, 0);
        localObj.rotation.set(0, 0, 0);
        localObj.scale.set(1, 1, 1);
        localObj.updateMatrix();
        finalMat.multiplyMatrices(parentMat, localObj.matrix);
        oakTrunk.setMatrixAt(i, finalMat);

        const hex =
          OAK_PALETTE[Math.floor(t.tint * OAK_PALETTE.length) % OAK_PALETTE.length];
        col.set(hex);

        OAK_LOBES.forEach((lobe, li) => {
          const lobeMesh = oakLobeRefs[li].current;
          if (!lobeMesh) return;
          localObj.position.set(lobe.pos[0], lobe.pos[1], lobe.pos[2]);
          localObj.rotation.set(li * 0.4, li * 0.7, 0);
          localObj.scale.set(1, 1, 1);
          localObj.updateMatrix();
          finalMat.multiplyMatrices(parentMat, localObj.matrix);
          lobeMesh.setMatrixAt(i, finalMat);
          lobeMesh.setColorAt(i, col);
        });
      });

      oakTrunk.instanceMatrix.needsUpdate = true;
      oakLobeRefs.forEach((ref) => {
        if (ref.current) {
          ref.current.instanceMatrix.needsUpdate = true;
          if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
        }
      });
    }

    // 3. Boulders & Coastal Sea Stacks
    if (rockRef.current) {
      props.rocks.forEach((r, i) => {
        dummy.position.set(r.x, r.y, r.z);
        dummy.rotation.set(r.rotX, r.rotY, r.rotZ);
        dummy.scale.set(r.sx, r.sy, r.sz);
        dummy.updateMatrix();
        rockRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(
          r.kind === "seastack"
            ? "#5A6573"
            : r.kind === "mossy"
              ? "#5D6C5E"
              : "#737A84"
        );
        rockRef.current!.setColorAt(i, col);
      });
      rockRef.current.instanceMatrix.needsUpdate = true;
      if (rockRef.current.instanceColor) rockRef.current.instanceColor.needsUpdate = true;
    }

    // 4. Glowing Eastern Ore Crystals
    if (crystalRef.current) {
      props.crystals.forEach((c, i) => {
        dummy.position.set(c.x, c.y + 0.4 * c.scale, c.z);
        dummy.rotation.set(c.tiltX, c.rotY, c.tiltZ);
        dummy.scale.set(0.45 * c.scale, 1.15 * c.scale, 0.45 * c.scale);
        dummy.updateMatrix();
        crystalRef.current!.setMatrixAt(i, dummy.matrix);
      });
      crystalRef.current.instanceMatrix.needsUpdate = true;
    }

    // 5. Reeds & Wildflower Stems
    if (reedRef.current) {
      props.reeds.forEach((rd, i) => {
        dummy.position.set(rd.x, rd.y + 0.32 * rd.scale, rd.z);
        dummy.rotation.set(0, rd.rotY, 0);
        dummy.scale.set(rd.scale, rd.scale, rd.scale);
        dummy.updateMatrix();
        reedRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(rd.hasFlower ? "#4D8B41" : "#376E38");
        reedRef.current!.setColorAt(i, col);
      });
      reedRef.current.instanceMatrix.needsUpdate = true;
      if (reedRef.current.instanceColor) reedRef.current.instanceColor.needsUpdate = true;
    }

    // 6. Wildflower Blooms
    if (flowerRef.current) {
      flowerReeds.forEach((rd, i) => {
        dummy.position.set(rd.x, rd.y + 0.58 * rd.scale, rd.z);
        dummy.rotation.set(0, rd.rotY, 0);
        dummy.scale.set(rd.scale, rd.scale, rd.scale);
        dummy.updateMatrix();
        flowerRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(rd.flowerColor);
        flowerRef.current!.setColorAt(i, col);
      });
      flowerRef.current.instanceMatrix.needsUpdate = true;
      if (flowerRef.current.instanceColor) flowerRef.current.instanceColor.needsUpdate = true;
    }

    // 7. Fallen Timber Logs
    if (logRef.current) {
      props.logs.forEach((lg, i) => {
        dummy.position.set(lg.x, lg.y, lg.z);
        dummy.rotation.set(0, lg.rotY, Math.PI / 2);
        dummy.scale.set(1, lg.length, 1);
        dummy.updateMatrix();
        logRef.current!.setMatrixAt(i, dummy.matrix);
      });
      logRef.current.instanceMatrix.needsUpdate = true;
    }

    // 8. Natural River Stepping Stones
    if (stepRef.current) {
      props.steppingStones.forEach((s, i) => {
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, s.rotY, 0);
        dummy.scale.set(s.sx, s.sy, s.sz);
        dummy.updateMatrix();
        stepRef.current!.setMatrixAt(i, dummy.matrix);
      });
      stepRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [props, flowerReeds]);

  return (
    <group>
      {/* Alpine Conifers */}
      <instancedMesh
        ref={pineTrunkRef}
        args={[undefined, undefined, props.pines.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.1, 0.23, 2.0, 7]} />
        <meshStandardMaterial map={barkTex} roughness={0.95} />
      </instancedMesh>
      {PINE_TIERS.map((tier, ti) => (
        <instancedMesh
          key={`pt-${ti}`}
          ref={pineTierRefs[ti]}
          args={[undefined, undefined, props.pines.length]}
          castShadow
          receiveShadow
          frustumCulled={false}
        >
          <coneGeometry args={[tier.r, tier.h, 7]} />
          <meshStandardMaterial color="#ffffff" roughness={0.86} flatShading />
        </instancedMesh>
      ))}

      {/* Broadleaf Meadow & Prairie Oaks */}
      <instancedMesh
        ref={oakTrunkRef}
        args={[undefined, undefined, props.oaks.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.14, 0.27, 1.8, 7]} />
        <meshStandardMaterial map={barkTex} roughness={0.95} />
      </instancedMesh>
      {OAK_LOBES.map((lobe, li) => (
        <instancedMesh
          key={`ol-${li}`}
          ref={oakLobeRefs[li]}
          args={[undefined, undefined, props.oaks.length]}
          castShadow
          receiveShadow
          frustumCulled={false}
        >
          <dodecahedronGeometry args={[lobe.r, 1]} />
          <meshStandardMaterial color="#ffffff" roughness={0.84} flatShading />
        </instancedMesh>
      ))}

      {/* Mossy Boulders, Highland Rocks & Coastal Sea Stacks */}
      <instancedMesh
        ref={rockRef}
        args={[undefined, undefined, props.rocks.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <dodecahedronGeometry args={[0.74, 1]} />
        <meshStandardMaterial
          color="#ffffff"
          bumpMap={groundBump}
          bumpScale={0.08}
          roughness={0.93}
          flatShading
        />
      </instancedMesh>

      {/* Eastern Ore Highlands Crystals */}
      <instancedMesh
        ref={crystalRef}
        args={[undefined, undefined, props.crystals.length]}
        castShadow
        frustumCulled={false}
      >
        <octahedronGeometry args={[0.65, 0]} />
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#D97706"
          emissiveIntensity={isTwilight ? 1.1 : 0.55}
          metalness={0.68}
          roughness={0.22}
          flatShading
        />
      </instancedMesh>

      {/* Reeds & Grass Tufts */}
      <instancedMesh
        ref={reedRef}
        args={[undefined, undefined, props.reeds.length]}
        frustumCulled={false}
      >
        <coneGeometry args={[0.09, 0.65, 4]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} />
      </instancedMesh>

      {/* Wildflower Blooms */}
      {flowerReeds.length > 0 && (
        <instancedMesh
          ref={flowerRef}
          args={[undefined, undefined, flowerReeds.length]}
          frustumCulled={false}
        >
          <dodecahedronGeometry args={[0.12, 0]} />
          <meshStandardMaterial color="#ffffff" roughness={0.6} />
        </instancedMesh>
      )}

      {/* Fallen Mossy Timber Logs */}
      <instancedMesh
        ref={logRef}
        args={[undefined, undefined, props.logs.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.15, 0.19, 1.0, 7]} />
        <meshStandardMaterial map={barkTex} roughness={0.95} />
      </instancedMesh>

      {/* Natural River Stepping Stones */}
      <instancedMesh
        ref={stepRef}
        args={[undefined, undefined, props.steppingStones.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.78, 0.92, 1.0, 7]} />
        <meshStandardMaterial color="#6B7280" roughness={0.85} flatShading />
      </instancedMesh>
    </group>
  );
};

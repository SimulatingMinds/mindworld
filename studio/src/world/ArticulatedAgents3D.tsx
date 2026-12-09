import React, { useMemo } from "react";
import { AgentRenderSpec, StructureSpec } from "./townTypes";
import { extractBridgeFootprints, sampleAgentAlongPath } from "./pathfinding";

interface ArticulatedAgents3DProps {
  agents: AgentRenderSpec[];
  structures: StructureSpec[];
  frame: number;
  isTwilight: boolean;
}

/**
 * Expressive articulated 3D humanoid agents walking along real A* paths,
 * carrying resources/lanterns, working, and conversing in the 3D world.
 * 100% deterministic from Remotion `frame` (NO useFrame!).
 */
export const ArticulatedAgents3D: React.FC<ArticulatedAgents3DProps> = ({
  agents,
  structures,
  frame,
  isTwilight,
}) => {
  const bridges = useMemo(() => extractBridgeFootprints(structures), [structures]);

  // Compute all current poses once so talking partners can draw subtle dialogue arcs
  const poses = useMemo(
    () =>
      agents.map((ag) => {
        const dist = ag.cycleOffset + (frame / 30) * ag.speed;
        const sampled = sampleAgentAlongPath(ag.path, dist, bridges);
        let yaw = sampled.yaw;
        if (!sampled.isMoving && ag.facingTarget) {
          yaw = Math.atan2(ag.facingTarget[0] - sampled.x, ag.facingTarget[1] - sampled.z);
        }
        return { agent: ag, ...sampled, yaw };
      }),
    [agents, bridges, frame]
  );

  const poseById = useMemo(
    () => new Map(poses.map((p) => [p.agent.id, p])),
    [poses]
  );

  return (
    <group>
      {poses.map((p, idx) => {
        const { agent: ag, x, y, z, yaw, isMoving } = p;
        const stride = isMoving ? Math.sin(frame * 0.28 + idx * 1.4) : 0;
        const bob = isMoving ? Math.abs(stride) * 0.08 : Math.sin(frame * 0.09 + idx) * 0.02;

        const legSwing = isMoving ? stride * 0.55 : 0;
        const rightArmSwing =
          ag.activity === "building"
            ? -0.9 + Math.sin(frame * 0.42 + idx) * 0.65
            : ag.activity === "talking"
              ? -0.45 + Math.sin(frame * 0.24 + idx) * 0.3
              : isMoving
                ? -stride * 0.45
                : 0.08;
        const leftArmSwing =
          ag.carryItem && ag.carryItem !== "none"
            ? -0.55
            : isMoving
              ? stride * 0.45
              : -0.08;

        const holdingLantern = isTwilight || ag.carryItem === "lantern";
        const skin = ag.skinColor || "#F1C6A7";

        // Optional subtle conversation pulse ring with talking partner
        const partner = ag.talkPartnerId ? poseById.get(ag.talkPartnerId) : undefined;
        const showTalkArc = partner && ag.id < partner.agent.id;

        return (
          <group key={ag.id}>
            <group position={[x, y + bob, z]} rotation={[0, yaw, 0]} scale={[1.18, 1.18, 1.18]}>
              {/* Ground contact shadow */}
              <mesh position={[0, 0.03 - bob, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.42, 14]} />
                <meshBasicMaterial color="#020617" transparent opacity={0.42} />
              </mesh>

              {/* Left Leg */}
              <group position={[-0.13, 0.56, 0]} rotation={[legSwing, 0, 0]}>
                <mesh position={[0, -0.26, 0]} castShadow>
                  <cylinderGeometry args={[0.08, 0.07, 0.54, 7]} />
                  <meshStandardMaterial color="#334155" roughness={0.88} />
                </mesh>
              </group>

              {/* Right Leg */}
              <group position={[0.13, 0.56, 0]} rotation={[-legSwing, 0, 0]}>
                <mesh position={[0, -0.26, 0]} castShadow>
                  <cylinderGeometry args={[0.08, 0.07, 0.54, 7]} />
                  <meshStandardMaterial color="#334155" roughness={0.88} />
                </mesh>
              </group>

              {/* Torso Tunic */}
              <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.21, 0.25, 0.66, 8]} />
                <meshStandardMaterial color={ag.outfitColor} roughness={0.8} flatShading />
              </mesh>

              {/* Shoulder Scarf / Collar Accent */}
              <mesh position={[0, 1.2, 0]} castShadow>
                <cylinderGeometry args={[0.24, 0.26, 0.14, 8]} />
                <meshStandardMaterial color={ag.accentColor} roughness={0.75} />
              </mesh>

              {/* Explorer Backpack */}
              <mesh position={[0, 0.94, -0.23]} castShadow>
                <boxGeometry args={[0.3, 0.38, 0.16]} />
                <meshStandardMaterial color="#6B4423" roughness={0.9} />
              </mesh>

              {/* Left Arm + Carried Item */}
              <group position={[-0.27, 1.12, 0]} rotation={[leftArmSwing, 0, 0.12]}>
                <mesh position={[0, -0.22, 0]} castShadow>
                  <cylinderGeometry args={[0.065, 0.055, 0.48, 6]} />
                  <meshStandardMaterial color={ag.outfitColor} roughness={0.82} />
                </mesh>
                {ag.carryItem === "wood" && (
                  <mesh position={[0.05, -0.4, 0.18]} rotation={[0, 0.3, Math.PI / 2]} castShadow>
                    <cylinderGeometry args={[0.07, 0.07, 0.9, 6]} />
                    <meshStandardMaterial color="#7C4D2B" />
                  </mesh>
                )}
                {ag.carryItem === "wheat" && (
                  <mesh position={[0.05, -0.38, 0.18]} rotation={[0.4, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.14, 0.1, 0.6, 6]} />
                    <meshStandardMaterial color="#EAB308" />
                  </mesh>
                )}
                {ag.carryItem === "ore" && (
                  <mesh position={[0.05, -0.38, 0.18]} castShadow>
                    <octahedronGeometry args={[0.18, 0]} />
                    <meshStandardMaterial
                      color="#F59E0B"
                      emissive="#D97706"
                      emissiveIntensity={0.8}
                    />
                  </mesh>
                )}
              </group>

              {/* Right Arm + Glowing Twilight Hand Lantern */}
              <group position={[0.27, 1.12, 0]} rotation={[rightArmSwing, 0, -0.12]}>
                <mesh position={[0, -0.22, 0]} castShadow>
                  <cylinderGeometry args={[0.065, 0.055, 0.48, 6]} />
                  <meshStandardMaterial color={ag.outfitColor} roughness={0.82} />
                </mesh>
                {holdingLantern && (
                  <mesh position={[0, -0.48, 0.12]}>
                    <boxGeometry args={[0.16, 0.22, 0.16]} />
                    <meshStandardMaterial
                      color="#FEF3C7"
                      emissive="#F59E0B"
                      emissiveIntensity={isTwilight ? 2.6 : 0.7}
                    />
                  </mesh>
                )}
              </group>

              {/* Head & Sculpted Hair Cap */}
              <mesh position={[0, 1.46, 0]} castShadow>
                <sphereGeometry args={[0.22, 12, 12]} />
                <meshStandardMaterial color={skin} roughness={0.65} />
              </mesh>
              <mesh position={[0, 1.54, -0.04]} castShadow>
                <sphereGeometry args={[0.23, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
                <meshStandardMaterial color={ag.hairColor} roughness={0.85} />
              </mesh>
            </group>

            {/* Subtle luminous conversation indicator between two talking agents */}
            {showTalkArc && partner && (
              <mesh
                position={[
                  (x + partner.x) / 2,
                  Math.max(y, partner.y) + 2.15 + Math.sin(frame * 0.2) * 0.1,
                  (z + partner.z) / 2,
                ]}
              >
                <octahedronGeometry args={[0.16, 0]} />
                <meshStandardMaterial
                  color="#7DD3FC"
                  emissive="#38BDF8"
                  emissiveIntensity={1.6}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
};

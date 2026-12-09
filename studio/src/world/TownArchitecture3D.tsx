import React, { useMemo } from "react";
import * as THREE from "three";
import { valleyHeight } from "./terrain";
import {
  createCobbleTexture,
  createRoofTileTexture,
  createSignTexture,
  createTimberPlasterTexture,
} from "./textures";
import { RoadSpec, StructureSpec } from "./townTypes";
import { bridgeElevationAt, extractBridgeFootprints } from "./pathfinding";

interface TownArchitecture3DProps {
  structures: StructureSpec[];
  roads: RoadSpec[];
  frame: number;
  isTwilight: boolean;
  currentDay?: number;
  dayProgress?: number;
}

/** Wooden Signpost with crisp CanvasTexture custom text. */
const SignpostMesh: React.FC<{
  text: string;
  position: [number, number, number];
  rotationY?: number;
}> = ({ text, position, rotationY = 0 }) => {
  const tex = useMemo(() => createSignTexture(text), [text]);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.75, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 2.2, 6]} />
        <meshStandardMaterial color="#4A3222" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.55, 0.07]} castShadow>
        <boxGeometry args={[2.1, 0.68, 0.1]} />
        <meshStandardMaterial map={tex} roughness={0.85} />
      </mesh>
    </group>
  );
};

/** Warm glowing street / bridge lantern post. */
const LanternPost: React.FC<{
  position: [number, number, number];
  isTwilight: boolean;
  frame: number;
  withLight?: boolean;
}> = ({ position, isTwilight, frame, withLight = false }) => {
  const flicker = 1 + 0.08 * Math.sin(frame * 0.35 + position[0] * 1.7);
  return (
    <group position={position}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.09, 2.6, 6]} />
        <meshStandardMaterial color="#3B291E" roughness={0.9} />
      </mesh>
      <mesh position={[0.22, 2.25, 0]}>
        <boxGeometry args={[0.5, 0.07, 0.07]} />
        <meshStandardMaterial color="#3B291E" roughness={0.9} />
      </mesh>
      <mesh position={[0.42, 2.02, 0]}>
        <boxGeometry args={[0.24, 0.34, 0.24]} />
        <meshStandardMaterial
          color="#FEF3C7"
          emissive="#F59E0B"
          emissiveIntensity={(isTwilight ? 2.6 : 0.45) * flicker}
        />
      </mesh>
      {withLight && isTwilight && (
        <pointLight
          position={[0.42, 2.0, 0]}
          color="#FBBF24"
          intensity={14 * flicker}
          distance={20}
          decay={1.8}
        />
      )}
    </group>
  );
};

/** Terrain-hugging road ribbon geometry for A* roads. */
const RoadRibbon: React.FC<{
  road: RoadSpec;
  cobbleTex: THREE.CanvasTexture;
  bridges: ReturnType<typeof extractBridgeFootprints>;
}> = ({ road, cobbleTex, bridges }) => {
  const geo = useMemo(() => {
    // Densify waypoints so ribbon hugs terrain hills smoothly
    const dense: [number, number][] = [];
    for (let i = 0; i < road.waypoints.length - 1; i++) {
      const [x0, z0] = road.waypoints[i];
      const [x1, z1] = road.waypoints[i + 1];
      const dist = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(1, Math.ceil(dist / 1.4));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        dense.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
      }
    }
    if (road.waypoints.length > 0) {
      dense.push(road.waypoints[road.waypoints.length - 1]);
    }

    const halfW = road.surface === "cobble" ? 1.15 : 0.85;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    let accLen = 0;

    for (let i = 0; i < dense.length; i++) {
      const [x, z] = dense[i];
      const prev = dense[Math.max(0, i - 1)];
      const next = dense[Math.min(dense.length - 1, i + 1)];
      const tx = next[0] - prev[0];
      const tz = next[1] - prev[1];
      const len = Math.hypot(tx, tz) || 1;
      const nx = -tz / len;
      const nz = tx / len;

      if (i > 0) {
        accLen += Math.hypot(x - prev[0], z - prev[1]);
      }

      const lx = x + nx * halfW;
      const lz = z + nz * halfW;
      const rx = x - nx * halfW;
      const rz = z - nz * halfW;

      const bL = bridgeElevationAt(lx, lz, bridges);
      const bR = bridgeElevationAt(rx, rz, bridges);
      // Keep road slightly beneath bridge deck when crossing a bridge so bridge planks sit on top
      const ly = bL !== null ? bL - 0.14 : Math.max(0.1, valleyHeight(lx, lz)) + 0.16;
      const ry = bR !== null ? bR - 0.14 : Math.max(0.1, valleyHeight(rx, rz)) + 0.16;

      positions.push(lx, ly, lz, rx, ry, rz);
      uvs.push(0, accLen * 0.22, 1, accLen * 0.22);

      if (i < dense.length - 1) {
        const base = i * 2;
        indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, [road, bridges]);

  return (
    <mesh geometry={geo} receiveShadow>
      {road.surface === "cobble" ? (
        <meshStandardMaterial
          map={cobbleTex}
          color="#C9C0AE"
          roughness={0.9}
          side={THREE.DoubleSide}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      ) : (
        <meshStandardMaterial
          color="#9A7B56"
          roughness={0.95}
          side={THREE.DoubleSide}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      )}
    </mesh>
  );
};

export const TownArchitecture3D: React.FC<TownArchitecture3DProps> = ({
  structures,
  roads,
  frame,
  isTwilight,
  currentDay,
  dayProgress = 1,
}) => {
  const plasterTex = useMemo(() => createTimberPlasterTexture(), []);
  const roofTerra = useMemo(() => createRoofTileTexture("#A34631"), []);
  const roofSlate = useMemo(() => createRoofTileTexture("#3D4E63"), []);
  const cobbleTex = useMemo(() => createCobbleTexture(), []);
  const bridges = useMemo(() => extractBridgeFootprints(structures), [structures]);

  const winEmissive = isTwilight ? 2.4 : 0.28;
  const winColor = isTwilight ? "#FDE68A" : "#93C5FD";
  const firePulse = 1 + 0.14 * Math.sin(frame * 0.4);

  // Pick evenly spaced lantern posts along cobblestone roads
  const streetLanterns = useMemo(() => {
    const out: [number, number, number][] = [];
    for (const r of roads) {
      if (r.surface !== "cobble") continue;
      for (let i = 2; i < r.waypoints.length - 1; i += 4) {
        const [x, z] = r.waypoints[i];
        if (bridgeElevationAt(x, z, bridges) !== null) continue;
        const h = valleyHeight(x, z);
        if (h < 0.45) continue;
        out.push([x + 1.55, h - 0.1, z]);
      }
    }
    return out.slice(0, 12);
  }, [roads, bridges]);

  return (
    <group>
      {/* Terrain-hugging A* Road Network */}
      {roads.map((road) => (
        <RoadRibbon key={road.id} road={road} cobbleTex={cobbleTex} bridges={bridges} />
      ))}

      {/* Street Lanterns lining paved town avenues */}
      {streetLanterns.map((pos, idx) => (
        <LanternPost
          key={`sl-${idx}`}
          position={pos}
          isTwilight={isTwilight}
          frame={frame}
          withLight={idx % 3 === 0}
        />
      ))}

      {/* Agent-Built Multi-Part Structures */}
      {structures.map((s) => {
        const groundY = valleyHeight(s.x, s.z);
        const clampedProg = Math.max(0, Math.min(1, dayProgress));
        const easedPop = 1 - Math.pow(1 - clampedProg, 3);
        const isFreshBuild = currentDay !== undefined && s.builtDay === currentDay;
        const popScale = isFreshBuild ? 0.08 + 0.92 * easedPop : 1;

        const renderStructure = () => {
        // 1. ARCHED TIMBER & STONE RIVER BRIDGE
        if (s.kind === "bridge") {
          const span = s.spanLength ?? 17.5;
          const deckSegments = 12;
          const segLen = span / deckSegments;
          return (
            <group key={s.id} position={[s.x, 0, s.z]} rotation={[0, s.rotation, 0]}>
              {/* Stone river piers anchored deep into riverbed */}
              {[-span * 0.46, -span * 0.18, span * 0.18, span * 0.46].map((px, pi) => (
                <mesh key={pi} position={[px, -0.35, 0]} castShadow receiveShadow>
                  <boxGeometry args={[1.4, 4.2, 3.6]} />
                  <meshStandardMaterial color="#68707A" roughness={0.92} flatShading />
                </mesh>
              ))}
              {/* Arched wooden deck planks */}
              {Array.from({ length: deckSegments }).map((_, i) => {
                const frac = (i + 0.5) / deckSegments;
                const lx = -span / 2 + frac * span;
                const u = (frac - 0.5) * 2; // -1..1
                const archY = 1.48 + (1 - u * u) * 0.72;
                const slopeAngle = Math.atan((-2 * u * 0.72) / (span * 0.5));
                return (
                  <group key={i} position={[lx, archY, 0]} rotation={[0, 0, slopeAngle]}>
                    <mesh castShadow receiveShadow>
                      <boxGeometry args={[segLen + 0.08, 0.28, 3.4]} />
                      <meshStandardMaterial color="#6E492D" roughness={0.88} />
                    </mesh>
                    {/* Timber side rails */}
                    {[-1.58, 1.58].map((rz, ri) => (
                      <mesh key={ri} position={[0, 0.52, rz]} castShadow>
                        <boxGeometry args={[segLen + 0.05, 0.12, 0.12]} />
                        <meshStandardMaterial color="#4A301E" roughness={0.9} />
                      </mesh>
                    ))}
                  </group>
                );
              })}
              {/* Bridge rail posts + 4 warm glowing bridge lanterns */}
              {[-span * 0.42, -span * 0.14, span * 0.14, span * 0.42].map((px, pi) => {
                const u = px / (span * 0.5);
                const py = 1.55 + (1 - u * u) * 0.72;
                return (
                  <group key={`bp-${pi}`}>
                    {[-1.58, 1.58].map((rz, ri) => (
                      <group key={ri} position={[px, py, rz]}>
                        <mesh position={[0, 0.55, 0]} castShadow>
                          <boxGeometry args={[0.18, 1.25, 0.18]} />
                          <meshStandardMaterial color="#3E2819" />
                        </mesh>
                        {(pi === 1 || pi === 2) && (
                          <mesh position={[0, 1.32, 0]}>
                            <boxGeometry args={[0.26, 0.34, 0.26]} />
                            <meshStandardMaterial
                              color="#FEF3C7"
                              emissive="#F59E0B"
                              emissiveIntensity={isTwilight ? 2.8 : 0.5}
                            />
                          </mesh>
                        )}
                      </group>
                    ))}
                  </group>
                );
              })}
              {isTwilight && (
                <pointLight
                  position={[0, 3.4, 0]}
                  color="#FBBF24"
                  intensity={22}
                  distance={26}
                  decay={1.7}
                />
              )}
              {s.signText && (
                <SignpostMesh
                  text={s.signText}
                  position={[-span * 0.52, 1.45, 2.3]}
                  rotationY={0.35}
                />
              )}
            </group>
          );
        }

        // 2. TIMBER-FRAME COTTAGE HOUSE
        if (s.kind === "house") {
          const useSlate = s.roofColor === "slate";
          return (
            <group key={s.id} position={[s.x, groundY, s.z]} rotation={[0, s.rotation, 0]}>
              {/* Deep stone foundation plinth extending below ground so house never floats */}
              <mesh position={[0, -0.55, 0]} castShadow receiveShadow>
                <boxGeometry args={[3.5, 1.9, 3.0]} />
                <meshStandardMaterial color="#676E78" roughness={0.94} />
              </mesh>
              {/* Half-timber plaster walls */}
              <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
                <boxGeometry args={[3.2, 2.1, 2.7]} />
                <meshStandardMaterial map={plasterTex} roughness={0.85} />
              </mesh>
              {/* Pitched gable roof with overhanging eaves */}
              <mesh
                position={[0, 3.15, 0]}
                rotation={[0, Math.PI / 4, 0]}
                castShadow
                receiveShadow
              >
                <coneGeometry args={[2.75, 1.65, 4]} />
                <meshStandardMaterial
                  map={useSlate ? roofSlate : roofTerra}
                  roughness={0.82}
                />
              </mesh>
              {/* Stone chimney */}
              <mesh position={[0.95, 3.35, -0.55]} castShadow>
                <boxGeometry args={[0.52, 1.6, 0.52]} />
                <meshStandardMaterial color="#596069" roughness={0.95} />
              </mesh>
              {/* Front wooden door */}
              <mesh position={[0, 1.05, 1.38]}>
                <boxGeometry args={[0.68, 1.25, 0.1]} />
                <meshStandardMaterial color="#4A2E1B" roughness={0.9} />
              </mesh>
              {/* Glowing framed windows (front, back, sides) */}
              {[-0.95, 0.95].map((wx, wi) => (
                <mesh key={`wf-${wi}`} position={[wx, 1.55, 1.38]}>
                  <boxGeometry args={[0.55, 0.62, 0.08]} />
                  <meshStandardMaterial
                    color={winColor}
                    emissive="#F59E0B"
                    emissiveIntensity={winEmissive}
                  />
                </mesh>
              ))}
              {[-1.63, 1.63].map((sx, si) => (
                <mesh key={`ws-${si}`} position={[sx, 1.55, 0]}>
                  <boxGeometry args={[0.08, 0.62, 0.62]} />
                  <meshStandardMaterial
                    color={winColor}
                    emissive="#F59E0B"
                    emissiveIntensity={winEmissive}
                  />
                </mesh>
              ))}
            </group>
          );
        }

        // 3. GRAND COUNCIL TOWN HALL
        if (s.kind === "town_hall") {
          return (
            <group key={s.id} position={[s.x, groundY, s.z]} rotation={[0, s.rotation, 0]}>
              {/* Broad stepped stone terrace */}
              <mesh position={[0, -0.45, 0]} castShadow receiveShadow>
                <boxGeometry args={[7.4, 2.2, 6.2]} />
                <meshStandardMaterial color="#6C737E" roughness={0.92} />
              </mesh>
              {/* Main hall body */}
              <mesh position={[0, 2.1, -0.25]} castShadow receiveShadow>
                <boxGeometry args={[6.2, 3.0, 4.6]} />
                <meshStandardMaterial map={plasterTex} roughness={0.85} />
              </mesh>
              {/* Steep slate main roof */}
              <mesh position={[0, 4.65, -0.25]} rotation={[0, Math.PI / 4, 0]} castShadow>
                <coneGeometry args={[4.95, 2.35, 4]} />
                <meshStandardMaterial map={roofSlate} roughness={0.8} />
              </mesh>
              {/* Timber clock cupola & cyan spire */}
              <mesh position={[0, 5.9, -0.25]} castShadow>
                <boxGeometry args={[1.35, 1.4, 1.35]} />
                <meshStandardMaterial color="#4A3222" roughness={0.88} />
              </mesh>
              <mesh position={[0, 7.15, -0.25]} castShadow>
                <coneGeometry args={[1.05, 1.35, 4]} />
                <meshStandardMaterial
                  color="#38BDF8"
                  emissive="#0284C7"
                  emissiveIntensity={isTwilight ? 0.85 : 0.25}
                  metalness={0.4}
                  roughness={0.35}
                />
              </mesh>
              {/* Front entrance portico columns */}
              {[-1.5, 1.5].map((cx, ci) => (
                <mesh key={ci} position={[cx, 1.85, 2.45]} castShadow>
                  <cylinderGeometry args={[0.18, 0.22, 2.6, 8]} />
                  <meshStandardMaterial color="#4A3222" />
                </mesh>
              ))}
              <mesh position={[0, 3.25, 2.45]} castShadow>
                <boxGeometry args={[3.8, 0.28, 1.4]} />
                <meshStandardMaterial map={roofSlate} />
              </mesh>
              {/* Glowing grand front windows */}
              {[-2.1, -0.8, 0.8, 2.1].map((wx, wi) => (
                <mesh key={wi} position={[wx, 2.15, 2.08]}>
                  <boxGeometry args={[0.68, 1.15, 0.08]} />
                  <meshStandardMaterial
                    color={winColor}
                    emissive="#F59E0B"
                    emissiveIntensity={winEmissive * 1.1}
                  />
                </mesh>
              ))}
              {/* Glowing Civic Plaza Brazier in front */}
              <group position={[0, 0.75, 4.2]}>
                <mesh position={[0, 0.35, 0]} castShadow>
                  <cylinderGeometry args={[0.55, 0.7, 0.7, 8]} />
                  <meshStandardMaterial color="#475569" roughness={0.9} />
                </mesh>
                <mesh position={[0, 0.9 * firePulse, 0]} scale={[firePulse, firePulse * 1.1, firePulse]}>
                  <coneGeometry args={[0.38, 0.85, 6]} />
                  <meshStandardMaterial
                    color="#FDBA74"
                    emissive="#F97316"
                    emissiveIntensity={2.2}
                  />
                </mesh>
                <pointLight
                  position={[0, 2.2, 0]}
                  color="#FB923C"
                  intensity={(isTwilight ? 28 : 8) * firePulse}
                  distance={28}
                  decay={1.7}
                />
              </group>
            </group>
          );
        }

        // 4. BUSTLING MARKET SQUARE PAVILION
        if (s.kind === "market") {
          const stalls = [
            { pos: [-2.4, 0, -1.2] as [number, number, number], rot: 0.25, color: "#DC2626" },
            { pos: [2.4, 0, -1.2] as [number, number, number], rot: -0.25, color: "#0284C7" },
            { pos: [0, 0, 2.3] as [number, number, number], rot: Math.PI, color: "#D97706" },
          ];
          return (
            <group key={s.id} position={[s.x, groundY, s.z]} rotation={[0, s.rotation, 0]}>
              <mesh position={[0, -0.45, 0]} receiveShadow>
                <cylinderGeometry args={[4.8, 5.2, 1.2, 12]} />
                <meshStandardMaterial map={cobbleTex} color="#BEB5A4" roughness={0.92} />
              </mesh>
              {stalls.map((st, si) => (
                <group key={si} position={[st.pos[0], 0.15, st.pos[2]]} rotation={[0, st.rot, 0]}>
                  <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
                    <boxGeometry args={[2.4, 0.9, 1.1]} />
                    <meshStandardMaterial color="#7C4D2B" roughness={0.9} />
                  </mesh>
                  {[-1.05, 1.05].map((px, pi) => (
                    <mesh key={pi} position={[px, 1.35, -0.42]} castShadow>
                      <cylinderGeometry args={[0.06, 0.07, 2.4, 6]} />
                      <meshStandardMaterial color="#4A301E" />
                    </mesh>
                  ))}
                  <mesh position={[0, 2.3, 0.05]} rotation={[0.22, 0, 0]} castShadow>
                    <boxGeometry args={[2.65, 0.14, 1.65]} />
                    <meshStandardMaterial color={st.color} roughness={0.78} />
                  </mesh>
                  {/* Cargo crates */}
                  <mesh position={[-0.55, 1.18, 0.08]} castShadow>
                    <boxGeometry args={[0.5, 0.42, 0.48]} />
                    <meshStandardMaterial color="#D9A05B" roughness={0.85} />
                  </mesh>
                  <mesh position={[0.45, 1.15, 0.05]} castShadow>
                    <cylinderGeometry args={[0.24, 0.24, 0.48, 8]} />
                    <meshStandardMaterial color="#6E4427" roughness={0.88} />
                  </mesh>
                </group>
              ))}
              <LanternPost position={[0, 0.1, 0]} isTwilight={isTwilight} frame={frame} withLight />
              {s.signText && (
                <SignpostMesh text={s.signText} position={[-3.8, 0.1, 2.8]} rotationY={0.55} />
              )}
            </group>
          );
        }

        // 5. AGRICULTURAL FARMSTEAD WITH SPINNING WINDMILL
        if (s.kind === "farmstead") {
          const bladeAngle = frame * 0.045;
          return (
            <group key={s.id} position={[s.x, groundY, s.z]} rotation={[0, s.rotation, 0]}>
              {/* Stone Windmill Tower */}
              <group position={[-2.2, 0, -1.8]}>
                <mesh position={[0, -0.6, 0]} castShadow receiveShadow>
                  <cylinderGeometry args={[1.65, 2.0, 2.0, 8]} />
                  <meshStandardMaterial color="#6D747E" roughness={0.94} />
                </mesh>
                <mesh position={[0, 2.45, 0]} castShadow receiveShadow>
                  <cylinderGeometry args={[1.05, 1.6, 4.4, 8]} />
                  <meshStandardMaterial map={plasterTex} roughness={0.88} />
                </mesh>
                <mesh position={[0, 5.15, 0]} castShadow>
                  <coneGeometry args={[1.38, 1.5, 8]} />
                  <meshStandardMaterial map={roofTerra} roughness={0.84} />
                </mesh>
                {/* Rotating 4-sail wooden blades driven purely by Remotion frame */}
                <group position={[0, 4.1, 1.25]} rotation={[0, 0, bladeAngle]}>
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.22, 0.22, 0.45, 8]} />
                    <meshStandardMaterial color="#3E2819" />
                  </mesh>
                  {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, bi) => (
                    <group key={bi} rotation={[0, 0, ang]}>
                      <mesh position={[0, 1.75, 0]} castShadow>
                        <boxGeometry args={[0.14, 3.5, 0.1]} />
                        <meshStandardMaterial color="#4A301E" />
                      </mesh>
                      <mesh position={[0.38, 1.95, 0.02]} castShadow>
                        <boxGeometry args={[0.68, 2.65, 0.05]} />
                        <meshStandardMaterial color="#F5EBDC" roughness={0.9} />
                      </mesh>
                    </group>
                  ))}
                </group>
              </group>

              {/* Timber Granary Barn */}
              <group position={[2.8, 0, -2.0]}>
                <mesh position={[0, -0.5, 0]} castShadow receiveShadow>
                  <boxGeometry args={[3.4, 1.8, 2.6]} />
                  <meshStandardMaterial color="#656C76" roughness={0.94} />
                </mesh>
                <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
                  <boxGeometry args={[3.1, 1.9, 2.3]} />
                  <meshStandardMaterial color="#7E482C" roughness={0.9} />
                </mesh>
                <mesh position={[0, 2.75, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
                  <coneGeometry args={[2.55, 1.35, 4]} />
                  <meshStandardMaterial map={roofTerra} />
                </mesh>
              </group>

              {/* Plowed Golden Wheat Fields */}
              <group position={[0.5, 0.05, 2.8]}>
                <mesh position={[0, -0.35, 0]} receiveShadow>
                  <boxGeometry args={[8.8, 0.9, 5.4]} />
                  <meshStandardMaterial color="#6B4F35" roughness={0.98} />
                </mesh>
                {[-1.8, -0.9, 0, 0.9, 1.8].map((dz, ri) => (
                  <mesh key={ri} position={[0, 0.38, dz]} castShadow receiveShadow>
                    <boxGeometry args={[7.8, 0.52, 0.48]} />
                    <meshStandardMaterial color="#D9A732" roughness={0.88} flatShading />
                  </mesh>
                ))}
              </group>
            </group>
          );
        }

        // 6. MINING FOUNDRY / SMITHY WORKSHOP
        if (s.kind === "workshop") {
          return (
            <group key={s.id} position={[s.x, groundY, s.z]} rotation={[0, s.rotation, 0]}>
              <mesh position={[0, -0.6, 0]} castShadow receiveShadow>
                <boxGeometry args={[4.8, 2.2, 3.8]} />
                <meshStandardMaterial color="#58606A" roughness={0.95} />
              </mesh>
              <mesh position={[-0.7, 1.4, 0]} castShadow receiveShadow>
                <boxGeometry args={[2.6, 2.0, 2.8]} />
                <meshStandardMaterial color="#515862" roughness={0.94} />
              </mesh>
              <mesh position={[-1.4, 3.4, -0.6]} castShadow>
                <cylinderGeometry args={[0.42, 0.62, 3.4, 7]} />
                <meshStandardMaterial color="#454C56" roughness={0.95} />
              </mesh>
              {/* Open timber forge roof */}
              <mesh position={[1.1, 2.45, 0]} rotation={[0, 0, -0.18]} castShadow>
                <boxGeometry args={[2.8, 0.2, 3.1]} />
                <meshStandardMaterial map={roofSlate} />
              </mesh>
              {/* Glowing molten forge hearth */}
              <mesh position={[0.75, 0.95, 0]}>
                <boxGeometry args={[0.9, 0.85, 0.9]} />
                <meshStandardMaterial
                  color="#F97316"
                  emissive="#EA580C"
                  emissiveIntensity={2.0 * firePulse}
                />
              </mesh>
              <pointLight
                position={[1.2, 1.9, 0.2]}
                color="#FB923C"
                intensity={(isTwilight ? 24 : 10) * firePulse}
                distance={22}
                decay={1.8}
              />
            </group>
          );
        }

        // 7. HARBOR PIER DOCK & BOBBING SAILBOAT
        if (s.kind === "dock") {
          const bobY = Math.sin(frame * 0.08) * 0.14;
          const roll = Math.sin(frame * 0.065 + 1.1) * 0.06;
          return (
            <group key={s.id} position={[s.x, 0, s.z]} rotation={[0, s.rotation, 0]}>
              {/* Pier pilings & wooden walkway extending out over turquoise bay */}
              {[-4, -1.5, 1.0, 3.5, 6.0].map((pz, pi) => (
                <group key={pi}>
                  {[-1.35, 1.35].map((px, xi) => (
                    <mesh key={xi} position={[px, -0.2, pz]} castShadow>
                      <cylinderGeometry args={[0.14, 0.16, 3.4, 6]} />
                      <meshStandardMaterial color="#4A3222" roughness={0.94} />
                    </mesh>
                  ))}
                </group>
              ))}
              <mesh position={[0, 0.72, 1.0]} castShadow receiveShadow>
                <boxGeometry args={[3.2, 0.22, 11.4]} />
                <meshStandardMaterial color="#7C5335" roughness={0.9} />
              </mesh>
              {/* Harbor cargo crates + beacon lantern */}
              <mesh position={[-0.85, 1.15, 4.4]} castShadow>
                <boxGeometry args={[0.75, 0.65, 0.75]} />
                <meshStandardMaterial color="#C88E4A" roughness={0.85} />
              </mesh>
              <LanternPost
                position={[1.15, 0.72, 6.1]}
                isTwilight={isTwilight}
                frame={frame}
                withLight
              />

              {/* Moored Stylized Wooden Sailboat gently bobbing on the water */}
              <group position={[3.8, 0.12 + bobY, 4.2]} rotation={[0, 0.25, roll]}>
                <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
                  <boxGeometry args={[2.1, 0.72, 5.2]} />
                  <meshStandardMaterial color="#6B3E26" roughness={0.85} />
                </mesh>
                {/* Pointed bow */}
                <mesh position={[0, 0.22, 2.95]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <coneGeometry args={[1.05, 1.4, 4]} />
                  <meshStandardMaterial color="#6B3E26" roughness={0.85} />
                </mesh>
                {/* Mast & cream sail */}
                <mesh position={[0, 2.4, 0.2]} castShadow>
                  <cylinderGeometry args={[0.08, 0.11, 4.6, 6]} />
                  <meshStandardMaterial color="#4A301E" />
                </mesh>
                <mesh position={[0, 2.7, 0.45]} rotation={[0, 0.12, 0]} castShadow>
                  <boxGeometry args={[2.45, 2.75, 0.08]} />
                  <meshStandardMaterial color="#FAF3E3" roughness={0.88} />
                </mesh>
              </group>
            </group>
          );
        }

        // 8. STONE & TIMBER WATCHTOWER
        if (s.kind === "watchtower") {
          return (
            <group key={s.id} position={[s.x, groundY, s.z]} rotation={[0, s.rotation, 0]}>
              <mesh position={[0, -0.5, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[1.4, 1.8, 2.0, 6]} />
                <meshStandardMaterial color="#5E6670" roughness={0.94} />
              </mesh>
              <mesh position={[0, 2.75, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.92, 1.35, 5.2, 6]} />
                <meshStandardMaterial color="#6B737E" roughness={0.92} />
              </mesh>
              <mesh position={[0, 5.65, 0]} castShadow>
                <boxGeometry args={[2.35, 1.25, 2.35]} />
                <meshStandardMaterial color="#5A3C27" roughness={0.9} />
              </mesh>
              <mesh position={[0, 6.85, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
                <coneGeometry args={[1.95, 1.35, 4]} />
                <meshStandardMaterial map={roofSlate} />
              </mesh>
              {/* Glowing beacon core */}
              <mesh position={[0, 5.65, 0]}>
                <sphereGeometry args={[0.42, 8, 8]} />
                <meshStandardMaterial
                  color="#FEF08A"
                  emissive="#F59E0B"
                  emissiveIntensity={isTwilight ? 2.8 : 0.8}
                />
              </mesh>
            </group>
          );
        }

        // 9. STANDALONE AGENT-AUTHORED WOODEN SIGNPOST
        if (s.kind === "signpost") {
          return (
            <SignpostMesh
              key={s.id}
              text={s.signText || s.name}
              position={[s.x, groundY, s.z]}
              rotationY={s.rotation}
            />
          );
        }

        return null;
        };

        const node = renderStructure();
        if (!node) return null;
        if (!isFreshBuild || popScale >= 0.999) return node;

        const anchorY = s.kind === "bridge" || s.kind === "dock" ? 0 : groundY;
        return (
          <group
            key={`pop-${s.id}`}
            position={[s.x, anchorY, s.z]}
            scale={[popScale, popScale, popScale]}
          >
            <group position={[-s.x, -anchorY, -s.z]}>{node}</group>
          </group>
        );
      })}
    </group>
  );
};

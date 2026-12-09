import React, { useMemo } from "react";
import * as THREE from "three";

export type TimeOfDayPreset = "golden_hour" | "midday" | "twilight";

export interface AtmosphereTheme {
  sunDir: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  zenithColor: string;
  horizonColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  waterShallow: string;
  waterDeep: string;
  cloudTint: string;
  cloudRim: string;
  starOpacity: number;
}

export const ATMOSPHERE_THEMES: Record<TimeOfDayPreset, AtmosphereTheme> = {
  golden_hour: {
    sunDir: [-36, 18, 8],
    sunColor: "#FFD08A",
    sunIntensity: 2.75,
    hemiSky: "#A5D8FF",
    hemiGround: "#6B573D",
    hemiIntensity: 0.96,
    zenithColor: "#1D4E89",
    horizonColor: "#F6B882",
    fogColor: "#D9A984",
    fogNear: 50,
    fogFar: 140,
    waterShallow: "#34D3C2",
    waterDeep: "#14597A",
    cloudTint: "#FFF7ED",
    cloudRim: "#FDBA74",
    starOpacity: 0.0,
  },
  midday: {
    sunDir: [22, 34, 18],
    sunColor: "#FFFDF5",
    sunIntensity: 2.45,
    hemiSky: "#BAE6FD",
    hemiGround: "#4A6B44",
    hemiIntensity: 0.95,
    zenithColor: "#1E6BB8",
    horizonColor: "#BFE4F8",
    fogColor: "#B7DEF2",
    fogNear: 52,
    fogFar: 145,
    waterShallow: "#2DD4BF",
    waterDeep: "#0E5A7A",
    cloudTint: "#FFFFFF",
    cloudRim: "#E0F2FE",
    starOpacity: 0.0,
  },
  twilight: {
    sunDir: [-30, 15, 6],
    sunColor: "#93C5FD",
    sunIntensity: 1.85,
    hemiSky: "#4B86E8",
    hemiGround: "#162038",
    hemiIntensity: 0.68,
    zenithColor: "#081024",
    horizonColor: "#2C4575",
    fogColor: "#1A2B4C",
    fogNear: 46,
    fogFar: 130,
    waterShallow: "#2285A6",
    waterDeep: "#0D2D52",
    cloudTint: "#5B6D88",
    cloudRim: "#60A5FA",
    starOpacity: 0.95,
  },
};

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uStarOpacity;

  varying vec3 vDir;

  float hash3(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, 0.0, 1.0);
    // Smooth Rayleigh sky gradient
    vec3 sky = mix(uHorizon, uZenith, pow(h, 0.52));

    // Warm horizon haze band
    float horizonBand = exp(-abs(d.y) * 9.0);
    sky = mix(sky, uHorizon * 1.12, horizonBand * 0.35);

    // Mie scattering glow + solar/lunar disc
    vec3 sunD = normalize(uSunDir);
    float sunDot = max(dot(d, sunD), 0.0);
    float halo = pow(sunDot, 10.0) * 0.38 + pow(sunDot, 72.0) * 0.55;
    float disc = smoothstep(0.9965, 0.9992, sunDot);
    sky += uSunColor * halo + mix(uSunColor, vec3(1.0), 0.5) * disc * 1.6;

    // Crisp pinpoint procedural stars during twilight
    if (uStarOpacity > 0.01 && d.y > 0.05) {
      vec3 g = d * 210.0;
      vec3 cell = floor(g);
      vec3 f = fract(g) - 0.5;
      float r = hash3(cell);
      float dotMask = smoothstep(0.22, 0.04, length(f)) * step(0.992, r);
      sky += vec3(0.9, 0.95, 1.0) * dotMask * uStarOpacity * smoothstep(0.05, 0.25, d.y) * 1.4;
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

const CLOUDS: { x: number; y: number; z: number; scale: number; speed: number }[] = [
  { x: -18, y: 16.5, z: -34, scale: 3.6, speed: 0.03 },
  { x: 10, y: 18.2, z: -38, scale: 4.3, speed: 0.025 },
  { x: -30, y: 15.8, z: -18, scale: 3.1, speed: 0.035 },
  { x: 24, y: 17.5, z: -26, scale: 3.5, speed: 0.028 },
  { x: -4, y: 19.8, z: -46, scale: 4.8, speed: 0.02 },
  { x: 30, y: 16.5, z: 6, scale: 3.0, speed: 0.032 },
];

const BIRDS: { radius: number; y: number; speed: number; phase: number; cx: number; cz: number }[] = [
  { radius: 9.5, y: 10.5, speed: 0.024, phase: 0.0, cx: -2, cz: 2 },
  { radius: 10.8, y: 11.2, speed: 0.022, phase: 0.55, cx: -1, cz: 3 },
  { radius: 8.6, y: 9.8, speed: 0.026, phase: 1.2, cx: 0, cz: 1 },
  { radius: 12.2, y: 12.4, speed: 0.019, phase: 3.4, cx: 4, cz: -5 },
  { radius: 11.4, y: 11.8, speed: 0.021, phase: 3.9, cx: 5, cz: -4 },
];

interface SkyAtmosphereProps {
  frame: number;
  theme: AtmosphereTheme;
}

export const SkyAtmosphere: React.FC<SkyAtmosphereProps> = ({ frame, theme }) => {
  const uniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color(theme.zenithColor) },
      uHorizon: { value: new THREE.Color(theme.horizonColor) },
      uSunDir: { value: new THREE.Vector3(...theme.sunDir).normalize() },
      uSunColor: { value: new THREE.Color(theme.sunColor) },
      uStarOpacity: { value: theme.starOpacity },
    }),
    []
  );

  uniforms.uZenith.value.set(theme.zenithColor);
  uniforms.uHorizon.value.set(theme.horizonColor);
  uniforms.uSunDir.value.set(...theme.sunDir).normalize();
  uniforms.uSunColor.value.set(theme.sunColor);
  uniforms.uStarOpacity.value = theme.starOpacity;

  return (
    <group>
      {/* Atmospheric Sky Dome */}
      <mesh>
        <sphereGeometry args={[185, 32, 20]} />
        <shaderMaterial
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
          uniforms={uniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Drifting Multi-Puff Volumetric-Style Clouds */}
      {CLOUDS.map((c, idx) => {
        const driftX = ((c.x + frame * c.speed + 55) % 110) - 55;
        return (
          <group key={`cloud-${idx}`} position={[driftX, c.y, c.z]} scale={[c.scale, c.scale * 0.52, c.scale * 0.72]}>
            <mesh position={[0, 0.25, 0]}>
              <dodecahedronGeometry args={[1.15, 1]} />
              <meshStandardMaterial
                color={theme.cloudTint}
                emissive={theme.cloudRim}
                emissiveIntensity={0.22}
                roughness={1.0}
                transparent
                opacity={0.86}
              />
            </mesh>
            <mesh position={[-1.05, 0.0, 0.15]} scale={[0.82, 0.75, 0.8]}>
              <dodecahedronGeometry args={[1.0, 1]} />
              <meshStandardMaterial
                color={theme.cloudTint}
                emissive={theme.cloudRim}
                emissiveIntensity={0.26}
                roughness={1.0}
                transparent
                opacity={0.84}
              />
            </mesh>
            <mesh position={[1.1, -0.05, -0.1]} scale={[0.88, 0.72, 0.82]}>
              <dodecahedronGeometry args={[1.0, 1]} />
              <meshStandardMaterial
                color={theme.cloudTint}
                emissive={theme.cloudRim}
                emissiveIntensity={0.24}
                roughness={1.0}
                transparent
                opacity={0.84}
              />
            </mesh>
          </group>
        );
      })}

      {/* Graceful Circling Birds Above the Valley */}
      {BIRDS.map((b, i) => {
        const ang = b.phase + frame * b.speed;
        const bx = b.cx + Math.cos(ang) * b.radius;
        const bz = b.cz + Math.sin(ang) * b.radius;
        const by = b.y + Math.sin(frame * 0.06 + i * 1.4) * 0.45;
        const flap = Math.sin(frame * 0.35 + i * 2.1) * 0.42;
        return (
          <group key={`bird-${i}`} position={[bx, by, bz]} rotation={[0, -ang, 0]}>
            <mesh position={[-0.22, 0, 0]} rotation={[0, 0, flap]}>
              <boxGeometry args={[0.45, 0.03, 0.12]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
            <mesh position={[0.22, 0, 0]} rotation={[0, 0, -flap]}>
              <boxGeometry args={[0.45, 0.03, 0.12]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

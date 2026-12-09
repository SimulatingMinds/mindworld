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
    sunDir: [-55, 30, 14],
    sunColor: "#FFD08A",
    sunIntensity: 2.7,
    hemiSky: "#A5D8FF",
    hemiGround: "#6B573D",
    hemiIntensity: 0.96,
    zenithColor: "#1D4E89",
    horizonColor: "#F6B882",
    fogColor: "#D8AE8D",
    fogNear: 125,
    fogFar: 410,
    waterShallow: "#34D3C2",
    waterDeep: "#14597A",
    cloudTint: "#FFF7ED",
    cloudRim: "#FDBA74",
    starOpacity: 0.0,
  },
  midday: {
    sunDir: [34, 58, 26],
    sunColor: "#FFFDF5",
    sunIntensity: 2.45,
    hemiSky: "#BAE6FD",
    hemiGround: "#4A6B44",
    hemiIntensity: 0.95,
    zenithColor: "#1E6BB8",
    horizonColor: "#BFE4F8",
    fogColor: "#B7DEF2",
    fogNear: 135,
    fogFar: 440,
    waterShallow: "#2DD4BF",
    waterDeep: "#0E5A7A",
    cloudTint: "#FFFFFF",
    cloudRim: "#E0F2FE",
    starOpacity: 0.0,
  },
  twilight: {
    sunDir: [-46, 26, 12],
    sunColor: "#93C5FD",
    sunIntensity: 1.85,
    hemiSky: "#4B86E8",
    hemiGround: "#162038",
    hemiIntensity: 0.68,
    zenithColor: "#081024",
    horizonColor: "#2C4575",
    fogColor: "#1A2B4C",
    fogNear: 115,
    fogFar: 370,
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
    vec3 sky = mix(uHorizon, uZenith, pow(h, 0.5));

    float horizonBand = exp(-abs(d.y) * 8.5);
    sky = mix(sky, uHorizon * 1.12, horizonBand * 0.36);

    vec3 sunD = normalize(uSunDir);
    float sunDot = max(dot(d, sunD), 0.0);
    float halo = pow(sunDot, 10.0) * 0.38 + pow(sunDot, 72.0) * 0.55;
    float disc = smoothstep(0.9965, 0.9992, sunDot);
    sky += uSunColor * halo + mix(uSunColor, vec3(1.0), 0.5) * disc * 1.6;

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

// 12 volumetric-style clouds distributed high across the 240x240 continent sky
const CLOUDS: { x: number; y: number; z: number; scale: number; speed: number }[] = [
  { x: -92, y: 46, z: -98, scale: 8.6, speed: 0.05 },
  { x: -24, y: 52, z: -115, scale: 10.2, speed: 0.045 },
  { x: 48, y: 49, z: -102, scale: 9.0, speed: 0.052 },
  { x: 108, y: 45, z: -80, scale: 7.8, speed: 0.048 },
  { x: -104, y: 44, z: -36, scale: 7.4, speed: 0.06 },
  { x: -46, y: 54, z: -58, scale: 8.8, speed: 0.042 },
  { x: 34, y: 55, z: -50, scale: 9.4, speed: 0.046 },
  { x: 98, y: 47, z: -18, scale: 7.8, speed: 0.054 },
  { x: -82, y: 46, z: 26, scale: 7.8, speed: 0.055 },
  { x: 64, y: 46, z: 42, scale: 7.6, speed: 0.058 },
  { x: -52, y: 45, z: 82, scale: 7.6, speed: 0.052 },
  { x: 96, y: 44, z: 84, scale: 7.2, speed: 0.062 },
];

const BIRDS: { radius: number; y: number; speed: number; phase: number; cx: number; cz: number }[] = [
  // Flock 1 over Central River Basin
  { radius: 14, y: 14, speed: 0.022, phase: 0.0, cx: -2, cz: 4 },
  { radius: 15.5, y: 15, speed: 0.02, phase: 0.55, cx: 0, cz: 5 },
  { radius: 12.5, y: 13.5, speed: 0.024, phase: 1.2, cx: 2, cz: 2 },
  // Flock 2 over Southern Harbor Delta
  { radius: 18, y: 12.5, speed: 0.019, phase: 2.1, cx: 6, cz: 68 },
  { radius: 16.5, y: 13.4, speed: 0.021, phase: 2.7, cx: 8, cz: 70 },
  { radius: 19.5, y: 14.0, speed: 0.018, phase: 3.3, cx: 4, cz: 66 },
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
      {/* Massive Atmospheric Sky Dome */}
      <mesh>
        <sphereGeometry args={[560, 36, 24]} />
        <shaderMaterial
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
          uniforms={uniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Drifting Multi-Puff Clouds Across the Continent */}
      {CLOUDS.map((c, idx) => {
        const driftX = ((c.x + frame * c.speed + 160) % 320) - 160;
        return (
          <group
            key={`cloud-${idx}`}
            position={[driftX, c.y, c.z]}
            scale={[c.scale, c.scale * 0.44, c.scale * 0.68]}
          >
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
            <mesh position={[-1.05, 0.0, 0.15]} scale={[0.84, 0.74, 0.8]}>
              <dodecahedronGeometry args={[1.0, 1]} />
              <meshStandardMaterial
                color={theme.cloudTint}
                emissive={theme.cloudRim}
                emissiveIntensity={0.25}
                roughness={1.0}
                transparent
                opacity={0.84}
              />
            </mesh>
            <mesh position={[1.12, -0.05, -0.1]} scale={[0.9, 0.72, 0.82]}>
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

      {/* Circling Bird Flocks */}
      {BIRDS.map((b, i) => {
        const ang = b.phase + frame * b.speed;
        const bx = b.cx + Math.cos(ang) * b.radius;
        const bz = b.cz + Math.sin(ang) * b.radius;
        const by = b.y + Math.sin(frame * 0.06 + i * 1.4) * 0.5;
        const flap = Math.sin(frame * 0.35 + i * 2.1) * 0.42;
        return (
          <group key={`bird-${i}`} position={[bx, by, bz]} rotation={[0, -ang, 0]}>
            <mesh position={[-0.28, 0, 0]} rotation={[0, 0, flap]}>
              <boxGeometry args={[0.56, 0.04, 0.15]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
            <mesh position={[0.28, 0, 0]} rotation={[0, 0, -flap]}>
              <boxGeometry args={[0.56, 0.04, 0.15]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

import React, { useMemo } from "react";
import * as THREE from "three";
import { WORLD_SIZE, valleyHeight } from "./terrain";

interface WaterShaderProps {
  frame: number;
  sunDir: [number, number, number];
  sunColor: string;
  skyColor: string;
  shallowColor: string;
  deepColor: string;
}

const WATER_VERTEX_SHADER = /* glsl */ `
  attribute float aDepth;
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vDepth;

  void main() {
    vDepth = aDepth;
    vec3 pos = position;
    float shoreDamp = smoothstep(0.0, 0.75, aDepth);
    float w1 = sin(pos.x * 0.48 + uTime * 1.35 + pos.z * 0.3) * 0.065;
    float w2 = cos(pos.z * 0.72 - uTime * 1.05 + pos.x * 0.25) * 0.045;
    pos.y += (w1 + w2) * shoreDamp;
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyColor;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;

  varying vec3 vWorldPos;
  varying float vDepth;

  void main() {
    if (vDepth < -0.22) discard;

    vec2 p = vWorldPos.xz;
    float t = uTime;
    float d1x = cos(p.x * 0.95 + p.y * 0.45 - t * 1.8) * 0.075;
    float d1z = sin(p.y * 0.85 - p.x * 0.35 - t * 1.5) * 0.075;
    float d2x = cos(p.x * 2.4 - p.y * 1.6 + t * 2.3) * 0.045;
    float d2z = sin(p.y * 2.6 + p.x * 1.4 - t * 2.5) * 0.045;
    float d3x = cos(p.x * 5.8 + p.y * 4.4 - t * 3.1) * 0.022;
    float d3z = sin(p.y * 5.4 - p.x * 3.9 - t * 2.8) * 0.022;

    vec3 N = normalize(vec3(-(d1x + d2x + d3x), 1.0, -(d1z + d2z + d3z)));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Depth-based color absorption: crystalline turquoise shallows -> deep ocean sapphire
    float depthT = smoothstep(0.05, 2.2, vDepth);
    vec3 waterCol = mix(uShallowColor, uDeepColor, depthT);

    // Subtle sunlit caustics in shallow coves & riverbanks
    float caustic = pow(
      0.5 + 0.5 * sin(p.x * 2.2 + t * 1.6) * cos(p.y * 2.4 - t * 1.3),
      3.0
    );
    waterCol += uShallowColor * caustic * (1.0 - depthT) * 0.24;

    // Fresnel sky reflection
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
    fresnel = clamp(0.14 + fresnel * 0.78, 0.0, 0.9);
    vec3 col = mix(waterCol, uSkyColor, fresnel * 0.65);

    // Dual-lobe sun specular sparkle
    vec3 H = normalize(L + V);
    float specBroad = pow(max(dot(N, H), 0.0), 44.0) * 0.42;
    float specSharp = pow(max(dot(N, H), 0.0), 220.0) * 1.8;
    col += uSunColor * (specBroad + specSharp);

    // Animated shoreline & beach surf foam
    float foamWave = sin(p.y * 1.5 - t * 2.2 + sin(p.x * 1.1) * 1.4) * 0.08;
    float foamEdge = 1.0 - smoothstep(0.0, 0.34 + foamWave, max(0.0, vDepth));
    float foamLine = smoothstep(0.25, 0.74, foamEdge) * smoothstep(-0.1, 0.04, vDepth);
    col = mix(col, vec3(0.96, 0.99, 1.0), foamLine * 0.74);

    float alpha = clamp(smoothstep(-0.05, 0.34, vDepth) * 0.94 + foamLine * 0.48, 0.0, 0.97);
    gl_FragColor = vec4(col, alpha);
  }
`;

export const WaterShader: React.FC<WaterShaderProps> = ({
  frame,
  sunDir,
  sunColor,
  skyColor,
  shallowColor,
  deepColor,
}) => {
  // High-res depth-aware inner water mesh spanning the full 240x240 continent
  const waterGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(WORLD_SIZE + 8, WORLD_SIZE + 8, 220, 220);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const depths = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      depths[i] = -valleyHeight(x, z);
    }
    geo.setAttribute("aDepth", new THREE.BufferAttribute(depths, 1));
    return geo;
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(...sunDir).normalize() },
      uSunColor: { value: new THREE.Color(sunColor) },
      uSkyColor: { value: new THREE.Color(skyColor) },
      uShallowColor: { value: new THREE.Color(shallowColor) },
      uDeepColor: { value: new THREE.Color(deepColor) },
    }),
    []
  );

  uniforms.uTime.value = frame / 30;
  uniforms.uSunDir.value.set(sunDir[0], sunDir[1], sunDir[2]).normalize();
  uniforms.uSunColor.value.set(sunColor);
  uniforms.uSkyColor.value.set(skyColor);
  uniforms.uShallowColor.value.set(shallowColor);
  uniforms.uDeepColor.value.set(deepColor);

  return (
    <group>
      {/* Seamless endless ocean plane extending out to the distant horizon */}
      <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <ringGeometry args={[116, 560, 72]} />
        <meshStandardMaterial
          color={deepColor}
          roughness={0.25}
          metalness={0.45}
        />
      </mesh>

      {/* Depth-aware animated river, alpine lake, and coastal harbor water */}
      <mesh geometry={waterGeo} position={[0, 0.0, 0]} renderOrder={2}>
        <shaderMaterial
          vertexShader={WATER_VERTEX_SHADER}
          fragmentShader={WATER_FRAGMENT_SHADER}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

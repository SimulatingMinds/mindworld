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
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vDepth = aDepth;
    vec3 pos = position;
    // Gentle deterministic surface wave displacement (attenuated at shore)
    float shoreDamp = smoothstep(0.0, 0.65, aDepth);
    float w1 = sin(pos.x * 0.85 + uTime * 1.45 + pos.z * 0.45) * 0.045;
    float w2 = cos(pos.z * 1.15 - uTime * 1.15 + pos.x * 0.35) * 0.032;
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
  varying vec2 vUv;

  void main() {
    // Discard fragments well underground away from the river/basin
    if (vDepth < -0.18) discard;

    // Layered analytical ripple normal (flowing downstream along +Z)
    vec2 p = vWorldPos.xz;
    float t = uTime;
    float d1x = cos(p.x * 1.7 + p.y * 0.6 - t * 2.1) * 0.08;
    float d1z = sin(p.y * 1.5 - p.x * 0.4 - t * 1.7) * 0.08;
    float d2x = cos(p.x * 3.9 - p.y * 2.2 + t * 2.6) * 0.045;
    float d2z = sin(p.y * 4.1 + p.x * 1.9 - t * 2.9) * 0.045;
    float d3x = cos(p.x * 8.2 + p.y * 6.5 - t * 3.4) * 0.022;
    float d3z = sin(p.y * 7.8 - p.x * 5.2 - t * 3.1) * 0.022;

    vec3 N = normalize(vec3(-(d1x + d2x + d3x), 1.0, -(d1z + d2z + d3z)));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Depth-based color absorption: crystalline turquoise shallows -> deep emerald-sapphire
    float depthT = smoothstep(0.02, 1.45, vDepth);
    vec3 waterCol = mix(uShallowColor, uDeepColor, depthT);

    // Subtle sunlit caustic shimmer on shallow riverbed
    float caustic = pow(
      0.5 + 0.5 * sin(p.x * 3.2 + t * 1.8) * cos(p.y * 3.4 - t * 1.4),
      3.0
    );
    waterCol += uShallowColor * caustic * (1.0 - depthT) * 0.25;

    // Fresnel sky reflection
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
    fresnel = clamp(0.14 + fresnel * 0.78, 0.0, 0.92);
    vec3 col = mix(waterCol, uSkyColor, fresnel * 0.68);

    // Sun specular sparkle (Blinn-Phong dual-lobe)
    vec3 H = normalize(L + V);
    float specBroad = pow(max(dot(N, H), 0.0), 48.0) * 0.45;
    float specSharp = pow(max(dot(N, H), 0.0), 260.0) * 1.85;
    col += uSunColor * (specBroad + specSharp);

    // Animated shoreline foam hugging riverbanks & stepping stones
    float foamWave = sin(p.y * 2.4 - t * 2.5 + sin(p.x * 1.8) * 1.5) * 0.06;
    float foamEdge = 1.0 - smoothstep(0.0, 0.24 + foamWave, max(0.0, vDepth));
    float foamLine = smoothstep(0.28, 0.72, foamEdge) * smoothstep(-0.08, 0.03, vDepth);
    col = mix(col, vec3(0.95, 0.98, 1.0), foamLine * 0.72);

    // Smooth translucent alpha fade right onto the sandy shore
    float alpha = clamp(smoothstep(-0.04, 0.28, vDepth) * 0.92 + foamLine * 0.5, 0.0, 0.96);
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
  // Precompute exact riverbed depth attribute across high-res water plane
  const waterGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(WORLD_SIZE + 12, WORLD_SIZE + 12, 160, 160);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const depths = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      // Water plane rests at y = 0.0 -> depth = -valleyHeight(x, z)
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

  // Update uniforms deterministically per Remotion frame (ZERO useFrame!)
  uniforms.uTime.value = frame / 30;
  uniforms.uSunDir.value.set(sunDir[0], sunDir[1], sunDir[2]).normalize();
  uniforms.uSunColor.value.set(sunColor);
  uniforms.uSkyColor.value.set(skyColor);
  uniforms.uShallowColor.value.set(shallowColor);
  uniforms.uDeepColor.value.set(deepColor);

  return (
    <mesh geometry={waterGeo} position={[0, 0.0, 0]} renderOrder={2}>
      <shaderMaterial
        vertexShader={WATER_VERTEX_SHADER}
        fragmentShader={WATER_FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
};

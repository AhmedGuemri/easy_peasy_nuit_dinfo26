import * as THREE from 'three';

/**
 * Shared clock for every hologram shader, advanced once per frame by `tickHolo`.
 * One uniform object, so all materials stay in step without their own useFrame.
 */
const time = { value: 0 };
let lastFrame = -1;

/** Call from a useFrame: advances the shared hologram clock (only once per rendered frame). */
export function tickHolo(elapsed: number) {
  if (elapsed === lastFrame) return;
  lastFrame = elapsed;
  time.value = elapsed;
}

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform vec2 uFlap; // x: strength (0 = off), y: height of the wing roots in model space
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying float vY;

  float hash(float n) { return fract(sin(n) * 43758.5453); }

  void main() {
    vUv = uv;
    // Wing beat: whatever sits above the body swings about the body axis (X), a fast buzz.
    vec3 p = position;
    vec3 n = normal;
    float w = uFlap.x * smoothstep(uFlap.y, uFlap.y + 0.14, p.y);
    float a = sin(uTime * 38.0 + uSeed * 3.0) * 0.5 * w;
    float c = cos(a), s = sin(a);
    vec2 yz = p.yz - vec2(uFlap.y, 0.0);
    p.yz = vec2(yz.x * c - yz.y * s, yz.x * s + yz.y * c) + vec2(uFlap.y, 0.0);
    n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c);
    vec4 world = modelMatrix * vec4(p, 1.0);

    // Glitch: now and then, thin horizontal slices jump sideways for a few frames.
    float frame = floor(uTime * 12.0 + uSeed);
    float glitching = step(0.93, hash(frame * 1.31));
    float slice = step(0.6, hash(floor(world.y * 40.0) + frame));
    world.x += glitching * slice * (hash(frame + world.y) - 0.5) * 0.06;

    vec4 view = viewMatrix * world;
    vNormal = normalize(mat3(viewMatrix) * mat3(modelMatrix) * n);
    vViewDir = normalize(-view.xyz);
    vY = world.y;
    gl_Position = projectionMatrix * view;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uSeed;
  uniform sampler2D uMap;
  uniform bool uHasMap;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying float vY;

  void main() {
    float lum = uHasMap ? dot(texture2D(uMap, vUv).rgb, vec3(0.299, 0.587, 0.114)) : 0.6;
    // Edges facing away from the eye glow (fresnel); the inside stays see-through.
    float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
    // Fine scanlines drifting down, and a brighter band sweeping up through the model.
    float scan = 0.7 + 0.3 * sin(vY * 420.0 - uTime * 8.0);
    float band = exp(-pow((fract(vY * 0.9 - uTime * 0.45 + uSeed) - 0.5) * 14.0, 2.0));
    // Gentle overall shimmer.
    float shimmer = 0.92 + 0.08 * sin(uTime * 23.0 + uSeed * 5.0);

    vec3 color = uColor * (0.2 + 1.25 * lum) + vec3(0.7, 1.0, 1.0) * (fres * 0.4 + band * 0.3);
    float alpha = uOpacity * (0.42 + 0.55 * fres + 0.35 * lum) * scan * shimmer + band * 0.25;
    gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

/**
 * See-through, scanlined, edge-lit hologram material that keeps the model's texture as brightness.
 * `flap` makes the part of the mesh above `flap.root` (model-space height) beat like wings.
 */
export function makeHoloMaterial(
  color: string,
  opacity: number,
  map?: THREE.Texture | null,
  seed = Math.random() * 10,
  flap?: { strength: number; root: number },
) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: time,
      uSeed: { value: seed },
      uMap: { value: map ?? null },
      uHasMap: { value: !!map },
      uFlap: { value: new THREE.Vector2(flap?.strength ?? 0, flap?.root ?? 0) },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

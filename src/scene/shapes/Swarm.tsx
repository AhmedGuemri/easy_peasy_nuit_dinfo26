import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ShapeDef } from '../../engine/types';
import { Model } from './Model';
import { SurfaceMaterial } from './Surface';

type SwarmShape = Extract<ShapeDef, { kind: 'swarm' }>;

/** A tiny mosquito facing +Z (about 10 cm long, so it can be seen). Wings are tagged for flapping. */
function Mosquito() {
  const m = { color: '#3a3530', roughness: 0.5 };
  return (
    <group>
      <mesh position={[0, 0, 0.005]} scale={[1, 0.9, 1.3]}>
        <sphereGeometry args={[0.016, 12, 8]} />
        <SurfaceMaterial {...m} />
      </mesh>
      <mesh position={[0, 0.004, -0.035]} rotation={[Math.PI / 2 + 0.2, 0, 0]}>
        <cylinderGeometry args={[0.009, 0.006, 0.055, 8]} />
        <SurfaceMaterial {...m} />
      </mesh>
      <mesh position={[0, -0.002, 0.03]}>
        <sphereGeometry args={[0.01, 10, 8]} />
        <SurfaceMaterial {...m} />
      </mesh>
      <mesh position={[0, -0.006, 0.056]} rotation={[Math.PI / 2 + 0.25, 0, 0]}>
        <cylinderGeometry args={[0.0015, 0.0015, 0.04, 4]} />
        <SurfaceMaterial {...m} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.006, 0.012, 0]} userData={{ wing: side }}>
          <mesh position={[side * 0.026, 0, -0.008]} rotation={[0, side * 0.35, 0]}>
            <boxGeometry args={[0.05, 0.0015, 0.016]} />
            <SurfaceMaterial color="#d8e4ff" roughness={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Mosquitoes circling on tilted orbits, wings beating. Deterministic, so every view matches. */
export function Swarm({ shape }: { shape: SwarmShape }) {
  const count = shape.count ?? 12;
  const radius = shape.radius ?? 0.5;
  const bugs = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = (k: number) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
        const f = (k: number) => Math.abs(r(k));
        return {
          r: radius * (0.45 + 0.55 * f(1)),
          speed: (0.7 + 0.8 * f(2)) * (i % 2 ? 1 : -1),
          phase: f(3) * Math.PI * 2,
          tilt: (f(4) - 0.5) * 0.9,
          y: (f(5) - 0.5) * radius * 0.8,
        };
      }),
    [count, radius],
  );
  const refs = useRef<(THREE.Group | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    bugs.forEach((b, i) => {
      const g = refs.current[i];
      if (!g) return;
      const a = b.phase + t * b.speed;
      const x = Math.cos(a) * b.r;
      const z = Math.sin(a) * b.r;
      g.position.set(x, b.y + z * b.tilt + Math.sin(t * 3 + b.phase) * 0.03, z);
      g.rotation.y = b.speed > 0 ? -a : Math.PI - a;
      if (shape.model) return; // a model beats its own wings (hologram shader)
      const flap = Math.sin(t * 55 + b.phase) * 0.7;
      for (const child of g.children[0].children) {
        const side = child.userData.wing as number | undefined;
        if (side) child.rotation.z = side * flap;
      }
    });
  });

  return (
    <group>
      {bugs.map((_, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)}>
          {shape.model ? (
            <group rotation={shape.modelRotation}>
              <Model src={shape.model} scale={shape.modelScale} seed={i + 1} wingRoot={shape.wingRoot} />
            </group>
          ) : (
            <Mosquito />
          )}
        </group>
      ))}
    </group>
  );
}

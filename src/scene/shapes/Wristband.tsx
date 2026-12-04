import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import type { ShapeDef } from '../../engine/types';
import { useMatch } from './glow';
import { SurfaceMaterial } from './Surface';

type WristbandShape = Extract<ShapeDef, { kind: 'wristband' }>;

/** Pain scale: no pain → unbearable. */
const SCALE = ['#2bff88', '#d6ff3d', '#ffd23d', '#ff8a2b', '#ff2b4a'].map((c) => new THREE.Color(c));

export function painColor(level: number, out = new THREE.Color()): THREE.Color {
  const x = Math.min(1, Math.max(0, level)) * (SCALE.length - 1);
  const i = Math.min(SCALE.length - 2, Math.floor(x));
  return out.lerpColors(SCALE[i], SCALE[i + 1], x - i);
}

/**
 * A smart wristband whose display glows the colour of the wearer's pain.
 * Life size is about 8 cm across; `scale` enlarges it (for holograms). The band lies in the XY plane.
 */
export function Wristband({ shape, highlight }: { shape: WristbandShape; highlight?: boolean }) {
  const match = useMatch(shape.levels);
  const fixed = match?.level ?? shape.level;
  const display = useRef<THREE.MeshBasicMaterial>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const level = useRef(fixed ?? 0.5);

  useFrame(({ clock }, delta) => {
    // Demo mode sweeps the whole scale; otherwise ease towards the fixed level.
    const target = fixed ?? (shape.demo ? (Math.sin(clock.elapsedTime * 0.7) + 1) / 2 : 0.5);
    level.current += (target - level.current) * (1 - Math.exp(-4 * Math.min(delta, 0.05)));
    if (display.current) painColor(level.current, display.current.color);
    if (glow.current) painColor(level.current, glow.current.color);
  });

  return (
    <group scale={shape.scale ?? 1}>
      <mesh>
        <torusGeometry args={[0.04, 0.009, 12, 48]} />
        <SurfaceMaterial color="#1a1f2b" metalness={0.5} roughness={0.3} highlight={highlight} />
      </mesh>
      {/* Display on top of the band */}
      <mesh position={[0, 0.049, 0]}>
        <boxGeometry args={[0.034, 0.008, 0.024]} />
        <SurfaceMaterial color="#0d1018" metalness={0.4} roughness={0.2} highlight={highlight} />
      </mesh>
      <mesh position={[0, 0.0535, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.028, 0.019]} />
        <meshBasicMaterial ref={display} toneMapped={false} />
      </mesh>
      {/* Halo so the colour reads from a distance */}
      <mesh position={[0, 0.056, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.03, 24]} />
        <meshBasicMaterial ref={glow} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

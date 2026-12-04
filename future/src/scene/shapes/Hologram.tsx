import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ShapeDef } from '../../engine/types';
import { ShapeView } from '../ShapeView';
import { flickerAt, useMatch } from './glow';
import { HoloStand, STAND_HEIGHT } from './HoloStand';
import { HoloContext } from './Surface';

type HologramShape = Extract<ShapeDef, { kind: 'hologram' }>;

/**
 * A projected hologram: a brushed-silver stand with an emitter on top, a faint cone of light, and the content
 * floating above it, turning slowly and drawn as see-through light. It glitches now and then.
 */
export function Hologram({ shape, highlight }: { shape: HologramShape; highlight?: boolean }) {
  const state = useMatch(shape.states);
  const color = state?.color ?? shape.color;
  const flicker = !!state?.flicker;
  const lift = shape.lift ?? 1.25;
  const base = shape.base ?? true;
  const spin = shape.spin ?? 0.5;
  const content = useRef<THREE.Group>(null);
  const seed = useMemo(() => Math.random() * 100, []);
  const coneHeight = Math.max(0.2, lift + 0.6 - STAND_HEIGHT);
  const holo = useMemo(() => ({ color, opacity: highlight ? 0.85 : 0.6 }), [color, highlight]);

  useFrame(({ clock }, delta) => {
    const g = content.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.rotation.y += spin * Math.min(delta, 0.05);
    g.position.y = lift + (shape.bob === false ? 0 : Math.sin(t * 1.3 + seed) * 0.04);
    // Short glitches: a sideways stretch, more often when the hologram is failing.
    const glitch = flicker ? flickerAt(t, seed) < 0.5 : Math.sin(t * 2.3 + seed) * Math.sin(t * 0.7) > 0.93;
    g.scale.set(glitch ? 1.08 : 1, glitch ? 0.96 : 1, 1);
    g.visible = !(flicker && flickerAt(t * 1.3, seed) < 0.2);
  });

  return (
    <group>
      {base && (
        <>
          <HoloStand color={color} flicker={flicker} seed={seed} highlight={highlight} plaque={shape.plaque} />
          {/* Light cone from the emitter lens up through the content */}
          <mesh position={[0, STAND_HEIGHT + coneHeight / 2, 0]}>
            <cylinderGeometry args={[0.6, 0.24, coneHeight, 48, 1, true]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.09}
              depthWrite={false}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        </>
      )}
      <group ref={content} position={[0, lift, 0]}>
        <HoloContext.Provider value={holo}>
          <ShapeView shape={shape.content} />
        </HoloContext.Provider>
      </group>
    </group>
  );
}

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { check } from '../../engine/actions';
import { useGame } from '../../engine/store';
import type { Condition } from '../../engine/types';

/** The first state whose conditions hold, re-evaluated when the game state changes. */
export function useMatch<T extends { when: Condition[] }>(states: T[] | undefined): T | undefined {
  const index = useGame((s) => states?.findIndex((st) => check(st.when, s)) ?? -1);
  return index >= 0 ? states![index] : undefined;
}

/**
 * Brightness factor for a stuttering light: mostly steady, with short drop-outs.
 * `seed` keeps neighbouring lights out of step.
 */
export function flickerAt(t: number, seed = 0): number {
  const n = Math.sin(t * 11.3 + seed * 3.1) * Math.sin(t * 4.7 + seed * 1.7);
  if (n > 0.72) return 0.15;
  return 0.82 + 0.18 * Math.sin(t * 37 + seed);
}

/** Self-lit material for neon strips; optionally flickers. */
export function NeonMaterial({
  color,
  flicker,
  seed = 0,
  opacity,
}: {
  color: string;
  flicker?: boolean;
  seed?: number;
  opacity?: number;
}) {
  const ref = useRef<THREE.MeshBasicMaterial>(null);
  const base = useMemo(() => new THREE.Color(color), [color]);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.color.copy(base).multiplyScalar(flicker ? flickerAt(clock.elapsedTime, seed) : 1);
  });
  return (
    <meshBasicMaterial
      ref={ref}
      color={color}
      toneMapped={false}
      transparent={opacity !== undefined}
      opacity={opacity ?? 1}
    />
  );
}

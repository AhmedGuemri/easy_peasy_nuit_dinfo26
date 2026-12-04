import { useFrame } from '@react-three/fiber';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { check } from '../engine/actions';
import { registry } from '../engine/player';
import { useGame } from '../engine/store';
import type { ObjectDef } from '../engine/types';
import { ShapeView } from './ShapeView';

const ZERO: [number, number, number] = [0, 0, 0];

/** One room object: shows its shape, eases between its states, and registers itself for pointing. */
export function Interactable({ obj }: { obj: ObjectDef }) {
  const ref = useRef<THREE.Group>(null);
  const visible = useGame((s) => check(obj.visibleWhen, s));
  const highlight = useGame((s) => s.hovered === obj.id);
  const stateIndex = useGame((s) => obj.states?.findIndex((st) => check(st.when, s)) ?? -1);

  const target = useMemo(() => {
    const state = stateIndex >= 0 ? obj.states![stateIndex] : undefined;
    return {
      position: new THREE.Vector3(...(state?.position ?? obj.position)),
      quaternion: new THREE.Quaternion().setFromEuler(new THREE.Euler(...(state?.rotation ?? obj.rotation ?? ZERO))),
    };
  }, [obj, stateIndex]);

  // Start directly in the current state (matters when loading a save).
  const initial = useRef(target);
  useLayoutEffect(() => {
    ref.current?.position.copy(initial.current.position);
    ref.current?.quaternion.copy(initial.current.quaternion);
  }, [visible]);

  useEffect(() => {
    const group = ref.current;
    if (!group || !(obj.interact || obj.inspect)) return;
    registry.objects.set(obj.id, group);
    return () => {
      registry.objects.delete(obj.id);
    };
  }, [obj, visible]);

  useFrame((_, delta) => {
    const group = ref.current;
    if (!group) return;
    const t = 1 - Math.exp(-6 * delta);
    group.position.lerp(target.position, t);
    group.quaternion.slerp(target.quaternion, t);
    initial.current = target;
  });

  if (!visible) return null;
  return (
    <group ref={ref} userData={{ objectId: obj.id }}>
      <Suspense fallback={null}>
        <ShapeView shape={obj.shape} highlight={highlight} />
      </Suspense>
    </group>
  );
}

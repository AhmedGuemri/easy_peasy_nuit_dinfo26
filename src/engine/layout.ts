import * as THREE from 'three';
import type { LightDef, ObjectDef, TriggerDef, Vec2, Vec3 } from './types';

/** Quarter turns about the vertical axis, counter-clockwise seen from above (0 = no turn). */
export type Turn = 0 | 1 | 2 | 3;

/**
 * Where a block of content authored in its own local coordinates goes in the room:
 * local (0, 0) lands on `origin`, then everything is turned by `turn` quarter turns.
 * With turn 0, local −Z stays world −Z; with turn 1 it becomes −X; 2 → +Z; 3 → +X.
 */
export interface Placement {
  origin: Vec2;
  turn: Turn;
}

export function placePoint([x, z]: Vec2, p: Placement): Vec2 {
  const angle = (p.turn * Math.PI) / 2;
  const c = Math.round(Math.cos(angle));
  const s = Math.round(Math.sin(angle));
  return [p.origin[0] + x * c + z * s, p.origin[1] - x * s + z * c];
}

function placeVec3(v: Vec3, p: Placement): Vec3 {
  const [x, z] = placePoint([v[0], v[2]], p);
  return [x, v[1], z];
}

function placeRotation(r: Vec3 | undefined, p: Placement): Vec3 {
  const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (p.turn * Math.PI) / 2);
  const own = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r ?? [0, 0, 0])));
  const e = new THREE.Euler().setFromQuaternion(turn.multiply(own));
  return [e.x, e.y, e.z];
}

export function placeRect(min: Vec2, max: Vec2, p: Placement): { min: Vec2; max: Vec2 } {
  const a = placePoint(min, p);
  const b = placePoint(max, p);
  return {
    min: [Math.min(a[0], b[0]), Math.min(a[1], b[1])],
    max: [Math.max(a[0], b[0]), Math.max(a[1], b[1])],
  };
}

/** Colliders stay axis-aligned, so they are authored in local axes and swapped on odd turns. */
export function placeObject(o: ObjectDef, p: Placement): ObjectDef {
  return {
    ...o,
    position: placeVec3(o.position, p),
    rotation: placeRotation(o.rotation, p),
    collider: o.collider && (p.turn % 2 ? [o.collider[1], o.collider[0]] : o.collider),
    states: o.states?.map((st) => ({
      ...st,
      position: st.position && placeVec3(st.position, p),
      rotation: st.rotation && placeRotation(st.rotation, p),
    })),
  };
}

export function placeLight(l: LightDef, p: Placement): LightDef {
  return { ...l, position: l.position && placeVec3(l.position, p), target: l.target && placeVec3(l.target, p) };
}

export function placeTrigger(t: TriggerDef, p: Placement): TriggerDef {
  return { ...t, ...placeRect(t.min, t.max, p) };
}

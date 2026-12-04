import { check } from './actions';
import type { GameState } from './store';
import type { RoomDef } from './types';
import { areaAt, getWalls } from './walls';

export interface Box {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const PLAYER_RADIUS = 0.35;

/**
 * Blocking boxes for the room in its current state: its walls (as zero-thickness boxes) plus
 * object footprints. Hidden objects and open doors drop out.
 */
export function roomColliders(room: RoomDef, s: Pick<GameState, 'flags' | 'inventory'>): Box[] {
  const boxes: Box[] = getWalls(room).map((w) =>
    w.axis === 'x'
      ? { minX: w.at, maxX: w.at, minZ: w.from, maxZ: w.to }
      : { minX: w.from, maxX: w.to, minZ: w.at, maxZ: w.at },
  );
  for (const obj of room.objects) {
    if (!obj.collider || !check(obj.visibleWhen, s)) continue;
    const state = obj.states?.find((st) => check(st.when, s));
    if (state?.noCollider) continue;
    const [x, , z] = state?.position ?? obj.position;
    const [w, d] = obj.collider;
    boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  }
  return boxes;
}

/** Would a player standing at (x, z) be outside the room or overlap a wall or a collider? */
export function blocked(x: number, z: number, room: RoomDef, boxes: Box[]): boolean {
  if (!areaAt(room, x, z)) return true;
  for (const b of boxes) {
    const dx = x - Math.max(b.minX, Math.min(x, b.maxX));
    const dz = z - Math.max(b.minZ, Math.min(z, b.maxZ));
    if (dx * dx + dz * dz < PLAYER_RADIUS * PLAYER_RADIUS) return true;
  }
  return false;
}

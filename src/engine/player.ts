import type { Object3D } from 'three';
import { getRoom, startRoomId } from '../content';

export interface Pose {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
}

/** Live player pose. Mutated every frame, so it lives outside React state. */
export const player: Pose = { x: 0, z: 0, yaw: 0, pitch: 0 };

/** Puts the player at one of the room's named entries, or at its spawn point. */
export function placeAtSpawn(roomId: string, entry?: string) {
  const room = getRoom(roomId);
  const spot = (entry && room.entries?.[entry]) || room.spawn;
  player.x = spot.position[0];
  player.z = spot.position[1];
  player.yaw = spot.yaw;
  player.pitch = 0;
}

placeAtSpawn(startRoomId);

/** Scene objects the player can point at, filled in by the scene components. */
export const registry = {
  objects: new Map<string, Object3D>(),
  floor: null as Object3D | null,
};

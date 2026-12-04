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

export function placeAtSpawn(roomId: string) {
  const { spawn } = getRoom(roomId);
  player.x = spawn.position[0];
  player.z = spawn.position[1];
  player.yaw = spawn.yaw;
  player.pitch = 0;
}

placeAtSpawn(startRoomId);

/** Scene objects the player can point at, filled in by the scene components. */
export const registry = {
  objects: new Map<string, Object3D>(),
  floor: null as Object3D | null,
};

import type { ObjectDef, RoomDef } from '../engine/types';
import { future } from './rooms/future';
import { museum } from './rooms/museum';

export { narrationLines } from './narration';
export { items } from './items';

/** Shown on the start screen. */
export const game = {
  title: 'La Galerie',
  tagline: 'Un musée désert, quatre ailes, et quelqu’un qui raconte ce que vous faites.',
};

/** Register every room here. */
export const rooms: Record<string, RoomDef> = {
  [museum.id]: museum,
  [future.id]: future,
};

/**
 * Where a new game starts: the museum's atrium, or the room named by `?salle=` in the address
 * (the landing page's Musée du Futur portal opens `?salle=futur`).
 */
const requested = new URLSearchParams(window.location.search).get('salle');
export const startRoomId = requested && rooms[requested] ? requested : museum.id;

export function getRoom(id: string): RoomDef {
  return rooms[id] ?? rooms[startRoomId];
}

export function findObject(roomId: string, objectId: string | null): ObjectDef | undefined {
  if (!objectId) return undefined;
  return getRoom(roomId).objects.find((o) => o.id === objectId);
}

import type { AreaDef, RoomDef } from './types';

/** A straight piece of wall on an area's edge, facing into the area. */
export interface WallSegment {
  area: AreaDef;
  /** 'x': the wall lies on the line x = `at`; 'z': on z = `at`. */
  axis: 'x' | 'z';
  at: number;
  /** Extent along the other axis. */
  from: number;
  to: number;
  /** +1 if the wall faces the positive direction of its axis. */
  facing: 1 | -1;
}

type Edge = Omit<WallSegment, 'area'> & { opens: (b: AreaDef) => boolean };

/** Walls around the union of the room's areas: every area edge minus the parts shared with a neighbour. */
function buildWalls(room: RoomDef): WallSegment[] {
  const walls: WallSegment[] = [];
  for (const a of room.areas) {
    const [x0, z0] = a.min;
    const [x1, z1] = a.max;
    // `opens` is true when another area lies just outside this edge.
    const edges: Edge[] = [
      { axis: 'x', at: x0, from: z0, to: z1, facing: 1, opens: (b) => b.min[0] < x0 && b.max[0] >= x0 },
      { axis: 'x', at: x1, from: z0, to: z1, facing: -1, opens: (b) => b.min[0] <= x1 && b.max[0] > x1 },
      { axis: 'z', at: z0, from: x0, to: x1, facing: 1, opens: (b) => b.min[1] < z0 && b.max[1] >= z0 },
      { axis: 'z', at: z1, from: x0, to: x1, facing: -1, opens: (b) => b.min[1] <= z1 && b.max[1] > z1 },
    ];
    for (const { opens, ...edge } of edges) {
      let parts: [number, number][] = [[edge.from, edge.to]];
      for (const b of room.areas) {
        if (b === a || !opens(b)) continue;
        const [b0, b1] = edge.axis === 'x' ? [b.min[1], b.max[1]] : [b.min[0], b.max[0]];
        parts = parts.flatMap(([p0, p1]): [number, number][] => {
          const lo = Math.max(p0, b0);
          const hi = Math.min(p1, b1);
          if (lo >= hi) return [[p0, p1]];
          const kept: [number, number][] = [];
          if (lo - p0 > 1e-3) kept.push([p0, lo]);
          if (p1 - hi > 1e-3) kept.push([hi, p1]);
          return kept;
        });
      }
      for (const [from, to] of parts) walls.push({ ...edge, area: a, from, to });
    }
  }
  return walls;
}

const cache = new WeakMap<RoomDef, WallSegment[]>();

export function getWalls(room: RoomDef): WallSegment[] {
  let walls = cache.get(room);
  if (!walls) cache.set(room, (walls = buildWalls(room)));
  return walls;
}

export function areaAt(room: RoomDef, x: number, z: number): AreaDef | undefined {
  return room.areas.find((a) => x >= a.min[0] && x <= a.max[0] && z >= a.min[1] && z <= a.max[1]);
}

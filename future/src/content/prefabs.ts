/**
 * Reusable exhibit shapes, built from primitives until real models arrive.
 * Every shape has its origin at its base, so it sits on whatever it is placed on, and faces +Z.
 */
import type { ShapeDef, Vec3 } from '../engine/types';

type Part = { shape: ShapeDef; position?: Vec3; rotation?: Vec3 };
const part = (shape: ShapeDef, position?: Vec3, rotation?: Vec3): Part => ({ shape, position, rotation });
const group = (...parts: Part[]): ShapeDef => ({ kind: 'group', parts });

const WOOD = { color: '#4a3424', roughness: 0.7 };
const DARK_WOOD = { color: '#3a2618', roughness: 0.6 };
const BRASS = { color: '#c9973f', metalness: 0.6, roughness: 0.35 };
const BLACK = { color: '#1c1b1a', roughness: 0.35, metalness: 0.2 };
const BAKELITE = { color: '#15120f', roughness: 0.3, metalness: 0.1 };

/* ---------- Communication ---------- */

export function telephone(): ShapeDef {
  return group(
    part({ kind: 'box', size: [0.24, 0.07, 0.2], ...BAKELITE }, [0, 0.035, 0]),
    part({ kind: 'box', size: [0.2, 0.06, 0.14], ...BAKELITE }, [0, 0.1, -0.02]),
    part({ kind: 'cylinder', radius: 0.058, height: 0.012, color: '#e8dfc8', roughness: 0.4 }, [0, 0.085, 0.07], [1.1, 0, 0]),
    part({ kind: 'cylinder', radius: 0.02, height: 0.2, ...BAKELITE }, [0, 0.165, -0.02], [0, 0, Math.PI / 2]),
    part({ kind: 'sphere', radius: 0.035, ...BAKELITE }, [-0.11, 0.155, -0.02]),
    part({ kind: 'sphere', radius: 0.035, ...BAKELITE }, [0.11, 0.155, -0.02]),
  );
}

export function radio(): ShapeDef {
  const cabinet = { color: '#7a4a27', roughness: 0.5 };
  return group(
    part({ kind: 'box', size: [0.5, 0.32, 0.22], ...cabinet }, [0, 0.16, 0]),
    // Arched top: a cylinder half sunk into the cabinet.
    part({ kind: 'cylinder', radius: 0.25, height: 0.22, ...cabinet }, [0, 0.32, 0], [Math.PI / 2, 0, 0]),
    part({ kind: 'box', size: [0.28, 0.34, 0.01], color: '#c9b48a', roughness: 1 }, [0, 0.31, 0.112]),
    part({ kind: 'box', size: [0.3, 0.05, 0.012], color: '#e8dcc0', emissive: '#ffcc80', emissiveIntensity: 0.25 }, [0, 0.07, 0.113]),
    part({ kind: 'cylinder', radius: 0.025, height: 0.03, color: '#3a2514' }, [-0.205, 0.07, 0.12], [Math.PI / 2, 0, 0]),
    part({ kind: 'cylinder', radius: 0.025, height: 0.03, color: '#3a2514' }, [0.205, 0.07, 0.12], [Math.PI / 2, 0, 0]),
  );
}

/* ---------- Medicine ---------- */

export function microscope(): ShapeDef {
  return group(
    part({ kind: 'box', size: [0.16, 0.03, 0.22], ...BLACK }, [0, 0.015, 0]),
    part({ kind: 'box', size: [0.04, 0.3, 0.05], ...BLACK }, [0, 0.17, -0.07], [-0.15, 0, 0]),
    part({ kind: 'box', size: [0.13, 0.015, 0.12], ...BLACK }, [0, 0.13, 0.02]),
    part({ kind: 'cylinder', radius: 0.012, height: 0.05, ...BRASS }, [0, 0.165, 0.03]),
    part({ kind: 'cylinder', radius: 0.024, height: 0.22, ...BRASS }, [0, 0.28, 0.0], [0.25, 0, 0]),
    part({ kind: 'cylinder', radius: 0.016, height: 0.06, ...BLACK }, [0, 0.41, -0.035], [0.25, 0, 0]),
  );
}

export function heartModel(): ShapeDef {
  const red = { color: '#9e2b25', roughness: 0.45 };
  return group(
    part({ kind: 'cylinder', radius: 0.08, height: 0.03, color: '#2b2622' }, [0, 0.015, 0]),
    part({ kind: 'cylinder', radius: 0.01, height: 0.18, color: '#8c8c8c', metalness: 0.6, roughness: 0.3 }, [0, 0.12, 0]),
    part({ kind: 'cylinder', radius: 0.008, radiusTop: 0.155, height: 0.22, ...red }, [0, 0.31, 0]),
    part({ kind: 'sphere', radius: 0.1, ...red }, [-0.06, 0.42, 0]),
    part({ kind: 'sphere', radius: 0.1, ...red }, [0.06, 0.42, 0]),
    part({ kind: 'cylinder', radius: 0.03, height: 0.12, color: '#7a1f1b', roughness: 0.5 }, [0.03, 0.55, 0], [0, 0, -0.3]),
    part({ kind: 'cylinder', radius: 0.022, height: 0.1, color: '#3f5d8a', roughness: 0.5 }, [-0.07, 0.54, 0.02], [0, 0, 0.35]),
  );
}

/** Open cabinet with shelves; `fill` returns the parts standing on shelf `level` (0 = bottom), whose top is at `y`. */
function cabinet(width: number, height: number, levels: number, fill: (level: number, y: number) => Part[]): ShapeDef {
  const depth = 0.36;
  const parts: Part[] = [
    part({ kind: 'box', size: [width, height, 0.03], ...DARK_WOOD }, [0, height / 2, -depth / 2 + 0.015]),
    part({ kind: 'box', size: [0.04, height, depth], ...DARK_WOOD }, [-width / 2 + 0.02, height / 2, 0]),
    part({ kind: 'box', size: [0.04, height, depth], ...DARK_WOOD }, [width / 2 - 0.02, height / 2, 0]),
    part({ kind: 'box', size: [width, 0.04, depth], ...DARK_WOOD }, [0, height - 0.02, 0]),
  ];
  const step = (height - 0.1) / levels;
  for (let i = 0; i < levels; i++) {
    const y = 0.05 + i * step;
    parts.push(part({ kind: 'box', size: [width - 0.08, 0.03, depth - 0.04], ...DARK_WOOD }, [0, y, 0.01]));
    parts.push(...fill(i, y + 0.015));
  }
  return group(...parts);
}

export function apothecaryShelf(): ShapeDef {
  const colours = ['#6f8f5a', '#a9773a', '#3d6f8c', '#8c3d3d', '#d8cfb8', '#5a4a7a'];
  return cabinet(1.6, 1.8, 3, (level, y) =>
    [-0.56, -0.28, 0, 0.28, 0.56].flatMap((x, i) => {
      const h = 0.2 + ((level * 3 + i) % 4) * 0.035;
      const colour = colours[(level * 5 + i) % colours.length];
      return [
        part({ kind: 'cylinder', radius: 0.07, height: h, color: colour, roughness: 0.15, metalness: 0.1 }, [x, y + h / 2, 0.02]),
        part({ kind: 'cylinder', radius: 0.05, height: 0.03, color: '#2b2622' }, [x, y + h + 0.015, 0.02]),
      ];
    }),
  );
}

/* ---------- Knowledge & education ---------- */

export function bookshelf(): ShapeDef {
  const colours = ['#7a2e2a', '#2e4a6b', '#3d5a3a', '#8a6a2a', '#5a3a5a', '#2b2b2b', '#a0522d'];
  return cabinet(1.6, 2.0, 4, (level, y) => {
    const books: Part[] = [];
    let x = -0.7;
    for (let i = 0; x < 0.66; i++) {
      const seed = level * 17 + i * 7;
      const w = 0.035 + (seed % 4) * 0.01;
      const h = 0.24 + (seed % 5) * 0.025;
      const lean = i % 9 === 8 ? 0.18 : 0;
      books.push(
        part({ kind: 'box', size: [w, h, 0.22], color: colours[seed % colours.length], roughness: 0.8 }, [x + w / 2, y + h / 2, 0.03], [0, 0, lean]),
      );
      x += w + 0.004 + (lean ? 0.05 : 0);
    }
    return books;
  });
}

export function globe(): ShapeDef {
  return group(
    part({ kind: 'cylinder', radius: 0.22, height: 0.05, ...WOOD }, [0, 0.025, 0]),
    part({ kind: 'cylinder', radius: 0.025, height: 0.72, ...WOOD }, [0, 0.41, 0]),
    part({ kind: 'sphere', radius: 0.32, color: '#2f5f8a', roughness: 0.35, metalness: 0.05 }, [0, 1.08, 0]),
    // A few "continents".
    part({ kind: 'sphere', radius: 0.12, color: '#6b8a4a', roughness: 0.6 }, [0.12, 1.2, 0.22]),
    part({ kind: 'sphere', radius: 0.1, color: '#6b8a4a', roughness: 0.6 }, [-0.18, 0.98, 0.2]),
    part({ kind: 'sphere', radius: 0.09, color: '#8a7a4a', roughness: 0.6 }, [0.2, 0.95, -0.17]),
    part({ kind: 'torus', radius: 0.36, tube: 0.012, ...BRASS }, [0, 1.08, 0], [0, Math.PI / 2, 0.41]),
  );
}

export function lecternWithBook(): ShapeDef {
  const top = group(
    part({ kind: 'box', size: [0.56, 0.03, 0.42], ...WOOD }),
    part({ kind: 'box', size: [0.44, 0.012, 0.31], color: '#6e1f1b', roughness: 0.6 }, [0, 0.02, 0]),
    part({ kind: 'box', size: [0.2, 0.01, 0.29], color: '#efe6d0', roughness: 0.9 }, [-0.105, 0.032, 0], [0, 0, 0.06]),
    part({ kind: 'box', size: [0.2, 0.01, 0.29], color: '#efe6d0', roughness: 0.9 }, [0.105, 0.032, 0], [0, 0, -0.06]),
  );
  return group(
    part({ kind: 'box', size: [0.44, 0.04, 0.36], ...WOOD }, [0, 0.02, 0]),
    part({ kind: 'box', size: [0.1, 1.0, 0.1], ...WOOD }, [0, 0.52, 0]),
    part(top, [0, 1.06, 0], [0.35, 0, 0]),
  );
}

/* ---------- Space ---------- */

export function rocket(): ShapeDef {
  const fins = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((a) =>
    part({ kind: 'box', size: [0.012, 0.16, 0.1], color: '#b8322a', roughness: 0.4 }, [Math.sin(a) * 0.11, 0.15, Math.cos(a) * 0.11], [0, a, 0]),
  );
  return group(
    part({ kind: 'cylinder', radius: 0.05, radiusTop: 0.06, height: 0.08, color: '#3a3a3a', metalness: 0.5, roughness: 0.4 }, [0, 0.04, 0]),
    part({ kind: 'cylinder', radius: 0.07, height: 0.55, color: '#ecebe6', roughness: 0.35 }, [0, 0.355, 0]),
    part({ kind: 'cylinder', radius: 0.07, radiusTop: 0.001, height: 0.22, color: '#b8322a', roughness: 0.4 }, [0, 0.74, 0]),
    part({ kind: 'sphere', radius: 0.025, color: '#6fa8d8', emissive: '#2a5f8a', emissiveIntensity: 0.6 }, [0, 0.5, 0.06]),
    ...fins,
  );
}

export function meteorite(): ShapeDef {
  return group(
    part({ kind: 'rock', radius: 0.17, color: '#3b3632', roughness: 0.9, metalness: 0.2 }, [0, 0.16, 0]),
    part({ kind: 'rock', radius: 0.09, color: '#4a423b', roughness: 0.9, metalness: 0.3 }, [0.12, 0.08, 0.05]),
  );
}

export function telescope(): ShapeDef {
  const tilt = 0.39;
  const legs = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((a) =>
    part({ kind: 'cylinder', radius: 0.015, height: 1.18, ...DARK_WOOD }, [Math.sin(a) * 0.22, 0.56, Math.cos(a) * 0.22], [
      -tilt * Math.cos(a),
      0,
      tilt * Math.sin(a),
    ]),
  );
  return group(
    ...legs,
    part({ kind: 'box', size: [0.1, 0.1, 0.1], ...BLACK }, [0, 1.12, 0]),
    part({ kind: 'cylinder', radius: 0.07, radiusTop: 0.08, height: 1.1, ...BRASS }, [0, 1.3, 0], [-0.9, 0, 0]),
    part({ kind: 'cylinder', radius: 0.02, height: 0.1, ...BLACK }, [0, 0.93, 0.47], [-0.9, 0, 0]),
  );
}

/** Hanging solar-system mobile. Origin at the sun; strings reach up `toCeiling` metres. */
export function solarSystem(toCeiling: number): ShapeDef {
  const planets = [
    { r: 0.06, d: 0.75, a: 0.3, y: 0.05, color: '#9c8f7a' },
    { r: 0.1, d: 1.05, a: 1.9, y: -0.08, color: '#d9b27a' },
    { r: 0.11, d: 1.4, a: 3.4, y: 0.1, color: '#3f7fbf' },
    { r: 0.08, d: 1.75, a: 4.6, y: -0.05, color: '#c2563a' },
    { r: 0.22, d: 2.25, a: 0.9, y: 0.12, color: '#c9a27a' },
    { r: 0.18, d: 2.75, a: 2.6, y: -0.1, color: '#e0c98f', ring: true },
  ];
  const string = (x: number, y: number, z: number, r: number) => {
    const length = toCeiling - y - r;
    return part({ kind: 'cylinder', radius: 0.004, height: length, color: '#d8d2c6' }, [x, y + r + length / 2, z]);
  };
  return group(
    part({ kind: 'sphere', radius: 0.35, color: '#ffb648', emissive: '#ff9a1f', emissiveIntensity: 1.3 }),
    string(0, 0, 0, 0.35),
    ...planets.flatMap((p) => {
      const x = Math.cos(p.a) * p.d;
      const z = Math.sin(p.a) * p.d;
      const parts = [part({ kind: 'sphere', radius: p.r, color: p.color, roughness: 0.6, emissive: p.color, emissiveIntensity: 0.15 }, [x, p.y, z]), string(x, p.y, z, p.r)];
      if (p.ring) parts.push(part({ kind: 'torus', radius: p.r * 1.7, tube: 0.025, color: '#d8c79a' }, [x, p.y, z], [Math.PI / 2 - 0.35, 0, 0]));
      return parts;
    }),
  );
}

/* ---------- Atrium ---------- */

export function armillarySphere(): ShapeDef {
  return group(
    part({ kind: 'cylinder', radius: 0.12, height: 0.03, ...BRASS }, [0, 0.015, 0]),
    part({ kind: 'cylinder', radius: 0.02, height: 0.16, ...BRASS }, [0, 0.11, 0]),
    part({ kind: 'sphere', radius: 0.06, color: '#2f5f8a', roughness: 0.4 }, [0, 0.42, 0]),
    part({ kind: 'torus', radius: 0.24, tube: 0.008, ...BRASS }, [0, 0.42, 0]),
    part({ kind: 'torus', radius: 0.24, tube: 0.008, ...BRASS }, [0, 0.42, 0], [Math.PI / 2, 0, 0]),
    part({ kind: 'torus', radius: 0.24, tube: 0.008, ...BRASS }, [0, 0.42, 0], [0, Math.PI / 2, 0]),
    part({ kind: 'torus', radius: 0.27, tube: 0.012, ...BRASS }, [0, 0.42, 0], [Math.PI / 2 - 0.41, 0, 0]),
  );
}

export function bench(): ShapeDef {
  return group(
    part({ kind: 'box', size: [2.2, 0.08, 0.5], ...WOOD }, [0, 0.45, 0]),
    part({ kind: 'box', size: [0.08, 0.41, 0.44], ...BLACK }, [-0.95, 0.205, 0]),
    part({ kind: 'box', size: [0.08, 0.41, 0.44], ...BLACK }, [0.95, 0.205, 0]),
  );
}

/**
 * Shapes for the Musée du Futur, built from primitives until real models arrive.
 * Same conventions as prefabs.ts: origin at the base, facing +Z.
 * Inside a hologram every primitive is drawn as light, so colours here only matter outside one.
 */
import type { ShapeDef, Vec3 } from '../engine/types';

type Part = { shape: ShapeDef; position?: Vec3; rotation?: Vec3 };
const part = (shape: ShapeDef, position?: Vec3, rotation?: Vec3): Part => ({ shape, position, rotation });
const group = (...parts: Part[]): ShapeDef => ({ kind: 'group', parts });

const SKIN = { color: '#c9d4e8', roughness: 0.6 };
/** Brushed pale metal, for furniture in the bright clinical room. */
const DARK = { color: '#c3ccd3', metalness: 0.35, roughness: 0.35 };

/* ---------- 2028: vaccinating mosquitoes ---------- */

/** 3D mosquito: about 0.73 m long, head towards +X, Y up, wings rising from about y = 0.12. */
const MOSQUITO_MODEL = 'models/moustique.glb';
const WING_ROOT = 0.12;

/** The 2028 hologram: the 3D mosquito, hovering and buzzing, circled by a swarm of small copies of it. */
export function mosquitoHologram(): ShapeDef {
  return group(
    part({ kind: 'model', src: MOSQUITO_MODEL, scale: 1.2, buzz: true, wingRoot: WING_ROOT }, [0.09, 0, 0]),
    part({
      kind: 'swarm',
      count: 14,
      radius: 1.0,
      model: MOSQUITO_MODEL,
      modelScale: 0.18,
      // Head (+X) towards the flight direction (+Z).
      modelRotation: [0, -Math.PI / 2, 0],
      wingRoot: WING_ROOT,
    }),
  );
}

/* ---------- 2029: pain you can see ---------- */

/** The 2029 hologram: a giant wristband that sweeps the whole pain scale (or shows green once tried on). */
export function wristbandHologram(triedFlag: string): ShapeDef {
  return group(
    part(
      {
        kind: 'wristband',
        scale: 6,
        demo: true,
        levels: [{ when: [{ type: 'flag', flag: triedFlag }], level: 0.04 }],
      },
      [0, 0, 0],
      [0.35, 0, 0],
    ),
    part({ kind: 'torus', radius: 0.42, tube: 0.006, color: '#ffffff' }, [0, 0, 0], [Math.PI / 2 - 0.3, 0, 0]),
  );
}

/* ---------- 2040: exercise in a pill ---------- */

/** A capsule about 0.5 m long, tilted, with two orbit rings. */
export function pillHologram(): ShapeDef {
  const capsule = group(
    part({ kind: 'cylinder', radius: 0.11, height: 0.26, color: '#ff5fd2' }),
    part({ kind: 'sphere', radius: 0.11, color: '#ff5fd2' }, [0, 0.13, 0]),
    part({ kind: 'sphere', radius: 0.11, color: '#f2f2f2' }, [0, -0.13, 0]),
    // Seam between the two halves.
    part({ kind: 'torus', radius: 0.112, tube: 0.008, color: '#ffffff' }, [0, 0, 0], [Math.PI / 2, 0, 0]),
  );
  return group(
    part(capsule, [0, 0, 0], [0, 0, 0.6]),
    part({ kind: 'torus', radius: 0.38, tube: 0.007, color: '#ffffff' }, [0, 0, 0], [Math.PI / 2 - 0.25, 0, 0]),
    part({ kind: 'torus', radius: 0.46, tube: 0.005, color: '#ffffff' }, [0, 0, 0], [Math.PI / 2 + 0.45, 0.3, 0]),
  );
}

/* ---------- The patient ---------- */

/** A wristband worn on a forearm, enlarged a little so its colour reads from a distance. */
const wornBand = (level: number, position: Vec3, rotation: Vec3): Part =>
  part({ kind: 'wristband', scale: 1.6, level }, position, rotation);

/** Patient lying on his back along +X (head at +X), origin on the mattress. Wears a red (pain 0.92) wristband. */
export function patientLying(): ShapeDef {
  return group(
    part({ kind: 'box', size: [0.62, 0.2, 0.4], ...SKIN }, [0.18, 0.1, 0]),
    part({ kind: 'sphere', radius: 0.11, ...SKIN }, [0.66, 0.12, 0]),
    part({ kind: 'box', size: [0.86, 0.13, 0.13], ...SKIN }, [-0.6, 0.065, 0.1]),
    part({ kind: 'box', size: [0.86, 0.13, 0.13], ...SKIN }, [-0.6, 0.065, -0.1]),
    part({ kind: 'box', size: [0.58, 0.09, 0.09], ...SKIN }, [0.12, 0.06, 0.27]),
    part({ kind: 'box', size: [0.58, 0.09, 0.09], ...SKIN }, [0.12, 0.06, -0.27]),
    wornBand(0.92, [-0.12, 0.06, 0.27], [0, Math.PI / 2, 0]),
  );
}

/** Patient standing and waving, facing +Z, origin at the feet. Wears a green (pain 0.05) wristband. */
export function patientStanding(): ShapeDef {
  return group(
    part({ kind: 'box', size: [0.13, 0.82, 0.15], ...SKIN }, [-0.1, 0.41, 0]),
    part({ kind: 'box', size: [0.13, 0.82, 0.15], ...SKIN }, [0.1, 0.41, 0]),
    part({ kind: 'box', size: [0.4, 0.6, 0.22], ...SKIN }, [0, 1.12, 0]),
    part({ kind: 'cylinder', radius: 0.045, height: 0.08, ...SKIN }, [0, 1.46, 0]),
    part({ kind: 'sphere', radius: 0.11, ...SKIN }, [0, 1.6, 0]),
    // Left arm down, with the wristband; right arm raised in a wave.
    part({ kind: 'box', size: [0.09, 0.62, 0.1], ...SKIN }, [-0.26, 1.1, 0]),
    wornBand(0.05, [-0.26, 0.86, 0], [Math.PI / 2, 0, 0]),
    part({ kind: 'box', size: [0.09, 0.62, 0.1], ...SKIN }, [0.36, 1.58, 0], [0, 0, 0.5]),
  );
}

/** Hospital bed, long side along X, head at +X. The mattress top is at y = 0.63. */
export function medBed(glow: string): ShapeDef {
  return group(
    part({ kind: 'box', size: [2.1, 0.12, 0.95], ...DARK }, [0, 0.45, 0]),
    part({ kind: 'box', size: [2.0, 0.12, 0.88], color: '#dfe8f5', roughness: 0.9 }, [0, 0.57, 0]),
    part({ kind: 'box', size: [0.4, 0.07, 0.6], color: '#f4f7fc', roughness: 0.9 }, [0.75, 0.665, 0]),
    part({ kind: 'box', size: [0.06, 0.55, 0.95], ...DARK }, [1.05, 0.67, 0]),
    ...[-0.95, 0.95].flatMap((x) => [-0.4, 0.4].map((z) => part({ kind: 'cylinder', radius: 0.03, height: 0.39, ...DARK }, [x, 0.195, z]))),
    part({ kind: 'neon', size: [2.0, 0.025, 0.02], color: glow }, [0, 0.4, 0.48]),
    part({ kind: 'neon', size: [2.0, 0.025, 0.02], color: glow }, [0, 0.4, -0.48]),
  );
}

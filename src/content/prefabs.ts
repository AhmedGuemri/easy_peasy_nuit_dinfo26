/**
 * Reusable exhibit shapes, built from primitives until real models arrive.
 * Every shape has its origin at its base, so it sits on whatever it is placed on, and faces +Z.
 */
import type { ShapeDef, Vec3 } from '../engine/types';

type Part = { shape: ShapeDef; position?: Vec3; rotation?: Vec3 };
type Look = { color: string; emissive?: string; emissiveIntensity?: number; roughness?: number; metalness?: number };
type SignShape = Extract<ShapeDef, { kind: 'sign' }>;

const part = (shape: ShapeDef, position?: Vec3, rotation?: Vec3): Part => ({ shape, position, rotation });
const group = (...parts: Part[]): ShapeDef => ({ kind: 'group', parts });

const WOOD = { color: '#4a3424', roughness: 0.7 };
const DARK_WOOD = { color: '#3a2618', roughness: 0.6 };
const BRASS = { color: '#c9973f', metalness: 0.6, roughness: 0.35 };
const BLACK = { color: '#1c1b1a', roughness: 0.35, metalness: 0.2 };
const GLASS = { color: '#cfe3ea', roughness: 0.08, metalness: 0.15 };
const STEEL = { color: '#b8bcc0', roughness: 0.25, metalness: 0.8 };
const DEVICE = { color: '#18191b', roughness: 0.3, metalness: 0.3 };
const FLAT: Vec3 = [Math.PI / 2, 0, 0]; // turns a cylinder into a disc facing +Z

/** Thin flat disc facing +Z, for drawings on screens. */
const disc = (radius: number, look: Look, at: Vec3): Part => part({ kind: 'cylinder', radius, height: 0.004, ...look }, at, FLAT);
/** Thin flat rectangle facing +Z, for drawings on screens. */
const tile = (w: number, h: number, look: Look, at: Vec3): Part => part({ kind: 'box', size: [w, h, 0.004], ...look }, at);

/** A cylinder running from `a` to `b`. */
function rod(a: Vec3, b: Vec3, radius: number, look: Look): Part {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const length = Math.hypot(...d);
  const [dx, dy, dz] = d.map((v) => v / length);
  const mid: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  // Euler XYZ applied to +Y gives (−sin z, cos z · cos x, cos z · sin x).
  return part({ kind: 'cylinder', radius, height: length, ...look }, mid, [Math.atan2(dz, dy), 0, Math.asin(-dx)]);
}

/**
 * A flat device (phone, e-reader, tablet) leaning back on a small stand. The screen is a sign,
 * whose frame is the device's body; `drawing` is laid over the screen, in screen coordinates
 * (origin at the screen's centre, z = 0 on the glass).
 */
function deviceOnStand(screen: SignShape, drawing: Part[] = [], tilt = 0.14): ShapeDef {
  const [, h] = screen.size;
  const centre = h / 2 + 0.06;
  const device = group(part(screen), ...drawing.map((p) => ({ ...p, position: [p.position?.[0] ?? 0, p.position?.[1] ?? 0, (p.position?.[2] ?? 0) + 0.006] as Vec3 })));
  return group(
    part({ kind: 'box', size: [screen.size[0] * 0.7, 0.02, 0.2], ...BLACK }, [0, 0.01, -0.03]),
    part({ kind: 'box', size: [0.08, centre * 0.9, 0.04], ...BLACK }, [0, centre * 0.45, -0.08], [-tilt, 0, 0]),
    part({ kind: 'box', size: [screen.size[0] * 0.7, 0.03, 0.03], ...BLACK }, [0, 0.035, 0.05]),
    part(device, [0, centre, -0.02], [-tilt, 0, 0]),
  );
}

const phoneScreen = (background: string, extra?: Partial<SignShape>): SignShape => ({
  kind: 'sign',
  size: [0.2, 0.38],
  text: '',
  background,
  frame: DEVICE.color,
  glow: 0.55,
  ...extra,
});

/** A person drawn on a screen: head and shoulders. */
const person = (x: number, y: number, scale: number, skin: string, clothes: string): Part[] => [
  disc(0.034 * scale, { color: skin, roughness: 0.8, emissive: skin, emissiveIntensity: 0.25 }, [x, y + 0.03 * scale, 0]),
  tile(0.1 * scale, 0.05 * scale, { color: clothes, roughness: 0.8, emissive: clothes, emissiveIntensity: 0.25 }, [x, y - 0.035 * scale, 0]),
];

/* ---------- Médecine ---------- */

/** mRNA vaccine: a tray of vials and one large vial in front. */
export function mrnaVials(): ShapeDef {
  const vial = (x: number, z: number, r: number, h: number, cap: string): Part[] => [
    part({ kind: 'cylinder', radius: r, height: h, ...GLASS }, [x, h / 2, z]),
    part({ kind: 'cylinder', radius: r * 0.98, height: h * 0.45, color: '#f2f0e8', roughness: 0.7 }, [x, h * 0.45, z]),
    part({ kind: 'cylinder', radius: r * 0.6, height: h * 0.12, ...GLASS }, [x, h + h * 0.06, z]),
    part({ kind: 'cylinder', radius: r * 1.05, height: h * 0.14, color: cap, roughness: 0.4 }, [x, h + h * 0.17, z]),
  ];
  const tray: Part[] = [part({ kind: 'box', size: [0.42, 0.03, 0.16], color: '#e8e6e0', roughness: 0.5 }, [0, 0.015, -0.1])];
  for (let i = 0; i < 6; i++) tray.push(...vial(-0.175 + i * 0.07, -0.1, 0.022, 0.08, '#e05a3a').map((p) => ({ ...p, position: [p.position![0], p.position![1] + 0.03, p.position![2]] as Vec3 })));
  return group(...tray, ...vial(0, 0.09, 0.05, 0.17, '#3d7fd9'));
}

/** HPV vaccine: a syringe of teal liquid (the colour of cervical-cancer awareness) on two cradles, and its vial. */
export function syringe(): ShapeDef {
  const along: Vec3 = [0, 0, Math.PI / 2]; // cylinder axis along X
  const y = 0.085;
  const clear = { color: '#e3eaec', roughness: 0.12, metalness: 0.1 };
  return group(
    part({ kind: 'box', size: [0.035, 0.055, 0.08], color: '#d8e6ea', roughness: 0.2 }, [-0.08, 0.0275, 0.04]),
    part({ kind: 'box', size: [0.035, 0.055, 0.08], color: '#d8e6ea', roughness: 0.2 }, [0.09, 0.0275, 0.04]),
    part({ kind: 'cylinder', radius: 0.032, height: 0.012, ...clear }, [-0.255, y, 0.04], along),
    part({ kind: 'cylinder', radius: 0.008, height: 0.11, ...clear }, [-0.195, y, 0.04], along),
    part({ kind: 'box', size: [0.012, 0.11, 0.05], ...clear }, [-0.14, y, 0.04]),
    part({ kind: 'cylinder', radius: 0.03, height: 0.12, ...clear }, [-0.08, y, 0.04], along),
    part({ kind: 'cylinder', radius: 0.031, height: 0.012, color: '#2b2b2b', roughness: 0.6 }, [-0.02, y, 0.04], along),
    part({ kind: 'cylinder', radius: 0.03, height: 0.16, color: '#45b7b4', roughness: 0.12, emissive: '#1e7c7a', emissiveIntensity: 0.35 }, [0.06, y, 0.04], along),
    part({ kind: 'cylinder', radius: 0.03, radiusTop: 0.01, height: 0.03, ...clear }, [0.155, y, 0.04], [0, 0, -Math.PI / 2]),
    part({ kind: 'cylinder', radius: 0.0025, height: 0.1, ...STEEL }, [0.22, y, 0.04], along),
    part({ kind: 'cylinder', radius: 0.035, height: 0.1, ...GLASS }, [0.12, 0.05, -0.12]),
    part({ kind: 'cylinder', radius: 0.034, height: 0.045, color: '#f2f0e8', roughness: 0.7 }, [0.12, 0.045, -0.12]),
    part({ kind: 'cylinder', radius: 0.037, height: 0.02, color: '#45b7b4', roughness: 0.4 }, [0.12, 0.11, -0.12]),
  );
}

/** Gene therapy for inherited blindness: a model eye, and a DNA helix with one golden, healthy gene. */
export function eyeAndGene(): ShapeDef {
  const ex = -0.12;
  const eye: Part[] = [
    part({ kind: 'cylinder', radius: 0.08, height: 0.025, ...BLACK }, [ex, 0.0125, 0]),
    part({ kind: 'cylinder', radius: 0.012, height: 0.16, ...STEEL }, [ex, 0.1, 0]),
    part({ kind: 'sphere', radius: 0.14, color: '#f4f0ea', roughness: 0.3 }, [ex, 0.32, 0]),
    part({ kind: 'cylinder', radius: 0.062, height: 0.02, color: '#3f7fbf', roughness: 0.3 }, [ex, 0.32, 0.135], FLAT),
    part({ kind: 'cylinder', radius: 0.028, height: 0.022, color: '#0b0b0b', roughness: 0.1 }, [ex, 0.32, 0.137], FLAT),
    part({ kind: 'sphere', radius: 0.01, color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.8 }, [ex + 0.018, 0.338, 0.15]),
  ];
  const hx = 0.17;
  const r = 0.055;
  const helix: Part[] = [
    part({ kind: 'cylinder', radius: 0.07, height: 0.02, ...BLACK }, [hx, 0.01, 0]),
    part({ kind: 'cylinder', radius: 0.004, height: 0.56, ...STEEL }, [hx, 0.3, 0]),
  ];
  for (let i = 0; i < 13; i++) {
    const a = i * 0.55;
    const y = 0.06 + i * 0.04;
    const gene = i === 6;
    const rung = gene ? { color: '#f2c14e', emissive: '#d99a1e', emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.3 } : { color: '#cfd6dd', roughness: 0.5 };
    helix.push(
      part({ kind: 'sphere', radius: 0.016, color: '#3d7fd9', roughness: 0.4 }, [hx + r * Math.cos(a), y, r * Math.sin(a)]),
      part({ kind: 'sphere', radius: 0.016, color: '#d9543d', roughness: 0.4 }, [hx - r * Math.cos(a), y, -r * Math.sin(a)]),
      part({ kind: 'cylinder', radius: gene ? 0.008 : 0.005, height: 2 * r, ...rung }, [hx, y, 0], [0, -a, Math.PI / 2]),
    );
  }
  return group(...eye, ...helix);
}

/* ---------- Communication ---------- */

/** Video calling: a phone showing a grandchild blowing out birthday candles, with a small self-view. */
export function videoCallPhone(): ShapeDef {
  return deviceOnStand(phoneScreen('#35617f'), [
    ...person(0, 0.02, 1.2, '#e0b48c', '#e9a23b'),
    tile(0.11, 0.035, { color: '#f4d0dc', emissive: '#f4d0dc', emissiveIntensity: 0.3 }, [0, -0.07, 0.002]),
    tile(0.006, 0.025, { color: '#ffffff' }, [-0.02, -0.04, 0.002]),
    tile(0.006, 0.025, { color: '#ffffff' }, [0.02, -0.04, 0.002]),
    disc(0.007, { color: '#ffcf5a', emissive: '#ffb020', emissiveIntensity: 1.5 }, [-0.02, -0.022, 0.002]),
    disc(0.007, { color: '#ffcf5a', emissive: '#ffb020', emissiveIntensity: 1.5 }, [0.02, -0.022, 0.002]),
    tile(0.05, 0.075, { color: '#4b7a99', emissive: '#4b7a99', emissiveIntensity: 0.3 }, [0.06, 0.135, 0.002]),
    ...person(0.06, 0.13, 0.45, '#c99a78', '#7a8a9a').map((p) => ({ ...p, position: [p.position![0], p.position![1], 0.004] as Vec3 })),
    disc(0.022, { color: '#d93b30', emissive: '#d93b30', emissiveIntensity: 0.8 }, [0, -0.15, 0.002]),
  ]);
}

/** Free internet messaging: a phone full of chat bubbles, with a voice note. */
export function messagingPhone(): ShapeDef {
  const mine = { color: '#cdeeb8', emissive: '#cdeeb8', emissiveIntensity: 0.3 };
  const theirs = { color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.3 };
  const bars = [0.012, 0.022, 0.016, 0.026, 0.01, 0.02, 0.014].map((h, i) => tile(0.006, h, { color: '#4a7a3a' }, [0.005 + i * 0.012, -0.12, 0.002]));
  return deviceOnStand(phoneScreen('#e9e2d6', { glow: 0.45 }), [
    tile(0.2, 0.03, { color: '#2f6f5f', emissive: '#2f6f5f', emissiveIntensity: 0.3 }, [0, 0.175, 0]),
    tile(0.11, 0.035, theirs, [-0.035, 0.12, 0]),
    tile(0.12, 0.05, mine, [0.03, 0.07, 0]),
    tile(0.09, 0.03, theirs, [-0.045, 0.02, 0]),
    tile(0.1, 0.06, { color: '#9cc3e0', emissive: '#9cc3e0', emissiveIntensity: 0.3 }, [0.04, -0.035, 0]),
    tile(0.12, 0.04, mine, [0.03, -0.12, 0]),
    disc(0.009, { color: '#4a7a3a' }, [-0.015, -0.12, 0.002]),
    ...bars,
    tile(0.2, 0.025, { color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.2 }, [0, -0.175, 0]),
  ]);
}

/** Live Caption: a tablet showing a laughing group, with the caption at the bottom of the screen. */
export function captionTablet(): ShapeDef {
  const caption: SignShape = {
    kind: 'sign',
    size: [0.34, 0.045],
    text: '« … et là, tout le monde a éclaté de rire ! »',
    font: 'sans',
    background: '#0c0c0c',
    frame: '#0c0c0c',
    color: '#ffffff',
    glow: 0.8,
  };
  return deviceOnStand(
    { kind: 'sign', size: [0.44, 0.27], text: '', background: '#3a3f4b', frame: DEVICE.color, glow: 0.5 },
    [
      ...person(-0.13, 0.04, 1.1, '#e0b48c', '#b8443a'),
      ...person(0, 0.05, 1.25, '#8d5e3c', '#3d7fd9'),
      ...person(0.13, 0.04, 1.1, '#f0c8a8', '#6fa05a'),
      part(caption, [0, -0.085, 0.02]),
    ],
    0.2,
  );
}

/* ---------- Savoir & éducation ---------- */

/** E-reader: a page of text on an e-ink screen, next to a stack of the paper books it replaces. */
export function eReader(): ShapeDef {
  const books: Part[] = [
    ['#7a2e2a', 0.2, 0.05, 0.02],
    ['#2e4a6b', 0.18, 0.045, -0.12],
    ['#3d5a3a', 0.19, 0.055, 0.1],
  ].map(([color, w, h, turn], i) =>
    part({ kind: 'box', size: [w as number, h as number, 0.26], color: color as string, roughness: 0.8 }, [-0.17, 0.03 + i * 0.052, 0], [0, turn as number, 0]),
  );
  return group(
    ...books,
    part(
      deviceOnStand({
        kind: 'sign',
        size: [0.2, 0.27],
        text: 'Chapitre premier',
        subtitle: 'Il était une fois…',
        font: 'serif',
        background: '#e6e2d6',
        color: '#2b2b2b',
        frame: '#2c2c2c',
        glow: 0.2,
      }),
      [0.12, 0, 0],
    ),
  );
}

/** Language-learning app: a phone greeting you in several languages, beside a small globe. */
export function languagePhone(): ShapeDef {
  return group(
    part({ kind: 'cylinder', radius: 0.06, height: 0.02, ...WOOD }, [-0.17, 0.01, 0]),
    part({ kind: 'cylinder', radius: 0.008, height: 0.1, ...BRASS }, [-0.17, 0.06, 0]),
    part({ kind: 'sphere', radius: 0.1, color: '#2f5f8a', roughness: 0.35 }, [-0.17, 0.2, 0]),
    part({ kind: 'sphere', radius: 0.045, color: '#6b8a4a', roughness: 0.6 }, [-0.13, 0.24, 0.065]),
    part({ kind: 'sphere', radius: 0.035, color: '#6b8a4a', roughness: 0.6 }, [-0.22, 0.17, 0.06]),
    part({ kind: 'torus', radius: 0.112, tube: 0.005, ...BRASS }, [-0.17, 0.2, 0], [0, Math.PI / 2, 0.41]),
    part(
      deviceOnStand(
        phoneScreen('#2f6f9f', { text: 'Bonjour !', subtitle: 'Hello · Hola · Ciao', font: 'sans', color: '#ffffff' }),
        [
          tile(0.14, 0.012, { color: '#7fd16b', emissive: '#7fd16b', emissiveIntensity: 0.6 }, [-0.01, 0.15, 0]),
          tile(0.2, 0.012, { color: '#1d4f73' }, [0, 0.15, -0.001]),
          disc(0.02, { color: '#f2c14e', emissive: '#f2c14e', emissiveIntensity: 0.5 }, [0, -0.13, 0]),
        ],
      ),
      [0.1, 0, 0],
    ),
  );
}

/** AI tutor: an open laptop offering to explain the lesson another way. */
export function tutorLaptop(): ShapeDef {
  const screen: SignShape = {
    kind: 'sign',
    size: [0.38, 0.22],
    text: 'Je t’explique autrement ?',
    subtitle: 'Étape 2 sur 3 · Les fractions',
    font: 'sans',
    background: '#f4f1ea',
    color: '#23395d',
    frame: DEVICE.color,
    glow: 0.45,
  };
  return group(
    part({ kind: 'box', size: [0.46, 0.02, 0.3], ...DEVICE }, [0, 0.01, 0.02]),
    part({ kind: 'box', size: [0.4, 0.004, 0.14], color: '#2a2b2e', roughness: 0.6 }, [0, 0.022, 0]),
    part({ kind: 'box', size: [0.12, 0.003, 0.07], color: '#2f3033', roughness: 0.3 }, [0, 0.0215, 0.11]),
    part(group(part(screen, [0, 0.15, 0.02])), [0, 0.02, -0.13], [-0.25, 0, 0]),
    part({ kind: 'box', size: [0.14, 0.012, 0.18], color: '#e9dfc4', roughness: 0.9 }, [-0.31, 0.006, 0.05], [0, 0.2, 0]),
    part({ kind: 'cylinder', radius: 0.005, height: 0.15, color: '#e0a92e', roughness: 0.5 }, [-0.3, 0.017, 0.05], [Math.PI / 2, 0, 0.5]),
  );
}

/* ---------- Espace ---------- */

/** First photo of a black hole: a framed print of the glowing ring around its shadow, on a stand. */
export function blackHolePhoto(): ShapeDef {
  const glow = (angle: number, r: number, intensity: number): Part =>
    part({ kind: 'sphere', radius: r, color: '#ffd27a', emissive: '#ffb347', emissiveIntensity: intensity }, [Math.cos(angle) * 0.115, Math.sin(angle) * 0.115, 0.022]);
  const photo = group(
    part({ kind: 'box', size: [0.5, 0.5, 0.03], ...DARK_WOOD }, [0, 0, -0.01]),
    part({ kind: 'box', size: [0.42, 0.42, 0.012], color: '#050404', roughness: 0.9 }, [0, 0, 0.01]),
    part({ kind: 'torus', radius: 0.115, tube: 0.03, color: '#ffb060', emissive: '#ff7a1a', emissiveIntensity: 1.5 }, [0, 0, 0.018]),
    part({ kind: 'cylinder', radius: 0.085, height: 0.03, color: '#000000', roughness: 1 }, [0, 0, 0.02], FLAT),
    glow(3.6, 0.03, 1.8),
    glow(4.1, 0.034, 2.2),
    glow(4.6, 0.03, 1.8),
    glow(5.1, 0.024, 1.4),
  );
  return group(
    part({ kind: 'box', size: [0.34, 0.03, 0.18], ...DARK_WOOD }, [0, 0.015, -0.02]),
    part({ kind: 'box', size: [0.06, 0.26, 0.04], ...DARK_WOOD }, [0, 0.13, -0.1], [-0.2, 0, 0]),
    part(photo, [0, 0.28, -0.02], [-0.12, 0, 0]),
  );
}

/** Reusable rocket: a booster standing on its landing legs, on a landing pad. */
export function landedRocket(): ShapeDef {
  const legTilt = 0.5;
  const legs = [1, 3, 5, 7].map((k) => {
    const a = (k * Math.PI) / 4;
    return part({ kind: 'box', size: [0.014, 0.2, 0.026], ...BLACK }, [Math.sin(a) * 0.1, 0.12, Math.cos(a) * 0.1], [-legTilt * Math.cos(a), 0, legTilt * Math.sin(a)]);
  });
  const gridFins = [0, 2, 4, 6].map((k) => {
    const a = (k * Math.PI) / 4;
    return part({ kind: 'box', size: [0.05, 0.035, 0.006], ...STEEL }, [Math.sin(a) * 0.065, 0.76, Math.cos(a) * 0.065], [0, a + Math.PI / 2, 0]);
  });
  const yellow = { color: '#f2c14e', roughness: 0.5, emissive: '#f2c14e', emissiveIntensity: 0.2 };
  return group(
    part({ kind: 'cylinder', radius: 0.25, height: 0.02, color: '#2b2b2e', roughness: 0.9 }, [0, 0.01, 0]),
    part({ kind: 'torus', radius: 0.19, tube: 0.008, ...yellow }, [0, 0.021, 0], FLAT),
    part({ kind: 'box', size: [0.2, 0.004, 0.025], ...yellow }, [0, 0.022, 0], [0, Math.PI / 4, 0]),
    part({ kind: 'box', size: [0.2, 0.004, 0.025], ...yellow }, [0, 0.022, 0], [0, -Math.PI / 4, 0]),
    part({ kind: 'cylinder', radius: 0.11, height: 0.003, color: '#1a1a1a', roughness: 1 }, [0, 0.0215, 0]),
    part({ kind: 'cylinder', radius: 0.05, radiusTop: 0.046, height: 0.07, color: '#3a3a3a', metalness: 0.5, roughness: 0.5 }, [0, 0.105, 0]),
    part({ kind: 'cylinder', radius: 0.046, height: 0.6, color: '#ecebe6', roughness: 0.35 }, [0, 0.44, 0]),
    part({ kind: 'cylinder', radius: 0.0465, height: 0.12, color: '#9a968c', roughness: 0.8 }, [0, 0.2, 0]),
    part({ kind: 'cylinder', radius: 0.047, height: 0.05, ...BLACK }, [0, 0.76, 0]),
    part({ kind: 'cylinder', radius: 0.046, radiusTop: 0.001, height: 0.13, color: '#ecebe6', roughness: 0.35 }, [0, 0.85, 0]),
    ...legs,
    ...gridFins,
  );
}

/** James Webb Space Telescope: 18 golden hexagonal mirrors above a layered sunshield. */
export function webbTelescope(): ShapeDef {
  const s = 0.054; // spacing between hexagon centres / √3
  const hexes: Part[] = [];
  for (let q = -2; q <= 2; q++) {
    for (let r = -2; r <= 2; r++) {
      const ring = (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
      if (ring < 1 || ring > 2) continue;
      hexes.push(
        part(
          { kind: 'cylinder', radius: 0.051, height: 0.012, segments: 6, color: '#e3b341', emissive: '#8a6410', emissiveIntensity: 0.45, metalness: 0.85, roughness: 0.2 },
          [s * Math.sqrt(3) * (q + r / 2), s * 1.5 * r, 0],
          FLAT,
        ),
      );
    }
  }
  const strut = { color: '#2b2b2e', roughness: 0.5, metalness: 0.4 };
  const mirror = group(
    part({ kind: 'box', size: [0.4, 0.36, 0.02], ...BLACK }, [0, 0, -0.018]),
    ...hexes,
    rod([0, -0.2, 0], [0, 0, 0.24], 0.004, strut),
    rod([-0.17, 0.1, 0], [0, 0, 0.24], 0.004, strut),
    rod([0.17, 0.1, 0], [0, 0, 0.24], 0.004, strut),
    part({ kind: 'cylinder', radius: 0.025, height: 0.01, segments: 6, ...BRASS }, [0, 0, 0.245], FLAT),
  );
  const layers = [0, 1, 2, 3, 4].map((i) =>
    part(
      { kind: 'cylinder', radius: 0.3 - i * 0.012, height: 0.004, segments: 6, color: i % 2 ? '#d8d8e0' : '#c9a6d8', metalness: 0.6, roughness: 0.3 },
      [0, 0.1 + i * 0.014, 0],
      [0, Math.PI / 6, 0],
    ),
  );
  return group(
    part({ kind: 'cylinder', radius: 0.05, height: 0.1, ...BLACK }, [0, 0.05, 0]),
    ...layers,
    part({ kind: 'box', size: [0.08, 0.2, 0.06], ...BLACK }, [0, 0.27, -0.06]),
    part(mirror, [0, 0.42, -0.02], [-0.22, 0, 0]),
  );
}

/* ---------- Decor ---------- */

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

/** A plain wooden chair, seat facing +Z. */
function chair(): ShapeDef {
  const leg = (x: number, z: number) => part({ kind: 'box', size: [0.04, 0.44, 0.04], ...DARK_WOOD }, [x, 0.22, z]);
  return group(
    leg(-0.2, -0.18),
    leg(0.2, -0.18),
    leg(-0.2, 0.18),
    leg(0.2, 0.18),
    part({ kind: 'box', size: [0.46, 0.05, 0.44], ...WOOD }, [0, 0.465, 0]),
    part({ kind: 'box', size: [0.46, 0.46, 0.04], ...WOOD }, [0, 0.72, -0.2]),
  );
}

/**
 * Detective Kairo's desk, front (the suspect's side) facing +Z: a desk with a banker's lamp,
 * case files and a magnifying glass, a chair on each side, and a standing sign.
 * Footprint about 1.4 m wide and 2 m deep.
 */
export function interrogationDesk(): ShapeDef {
  const top = 0.77;
  const lampX = -0.45;
  return group(
    // Desk
    part({ kind: 'box', size: [1.4, 0.05, 0.7], ...DARK_WOOD }, [0, top - 0.025, 0]),
    part({ kind: 'box', size: [0.05, top - 0.05, 0.64], ...DARK_WOOD }, [-0.64, (top - 0.05) / 2, 0]),
    part({ kind: 'box', size: [0.05, top - 0.05, 0.64], ...DARK_WOOD }, [0.64, (top - 0.05) / 2, 0]),
    part({ kind: 'box', size: [1.24, 0.42, 0.03], ...DARK_WOOD }, [0, top - 0.26, 0.3]),
    // Nameplate on the front edge, leaning back
    part(
      { kind: 'sign', size: [0.46, 0.09], text: 'Détective Kairo', font: 'sans', background: '#1b1714', color: '#d9a45b', frame: BRASS.color, glow: 0.5 },
      [0.12, top + 0.05, 0.27],
      [-0.35, 0, 0],
    ),
    // Banker's lamp: brass base and stem, green shade lit from below
    part({ kind: 'cylinder', radius: 0.07, height: 0.02, ...BRASS }, [lampX, top + 0.01, -0.15]),
    rod([lampX, top + 0.02, -0.15], [lampX, top + 0.24, -0.15], 0.01, BRASS),
    part({ kind: 'cylinder', radius: 0.065, height: 0.3, color: '#1f5b3a', roughness: 0.3, metalness: 0.2, emissive: '#1f5b3a', emissiveIntensity: 0.4 }, [lampX, top + 0.27, -0.12], [0, 0, Math.PI / 2]),
    part({ kind: 'box', size: [0.26, 0.004, 0.08], color: '#ffe3a3', emissive: '#ffd98a', emissiveIntensity: 1.6 }, [lampX, top + 0.215, -0.12]),
    // Case files, a loose sheet and a magnifying glass
    part({ kind: 'box', size: [0.32, 0.02, 0.24], color: '#c9a66b', roughness: 0.8 }, [0.1, top + 0.01, -0.05], [0, 0.2, 0]),
    part({ kind: 'box', size: [0.31, 0.012, 0.23], color: '#a8844c', roughness: 0.8 }, [0.12, top + 0.026, -0.06], [0, 0.32, 0]),
    part({ kind: 'box', size: [0.2, 0.004, 0.28], color: '#efe6d5', roughness: 0.9 }, [0.42, top + 0.002, 0.06], [0, -0.18, 0]),
    part({ kind: 'torus', radius: 0.05, tube: 0.008, ...BRASS }, [0.42, top + 0.012, -0.2], [Math.PI / 2, 0, 0]),
    part({ kind: 'cylinder', radius: 0.035, height: 0.004, ...GLASS }, [0.42, top + 0.012, -0.2]),
    rod([0.47, top + 0.012, -0.2], [0.58, top + 0.012, -0.24], 0.01, DARK_WOOD),
    // The suspect's chair (in front) and the detective's chair (behind)
    part(chair(), [0, 0, 0.72], [0, Math.PI, 0]),
    part(chair(), [0, 0, -0.68]),
    // Standing sign beside the desk
    rod([0.92, 0, 0.1], [0.92, 1.3, 0.1], 0.02, BLACK),
    part({ kind: 'cylinder', radius: 0.16, height: 0.03, ...BLACK }, [0.92, 0.015, 0.1]),
    part(
      { kind: 'sign', size: [0.62, 0.4], text: 'INTERROGATOIRE', subtitle: 'Humain ou IA ? Asseyez-vous.', font: 'sans', background: '#1b1714', color: '#efe6d5', frame: BRASS.color, glow: 0.5 },
      [0.92, 1.45, 0.12],
    ),
  );
}

export function bench(): ShapeDef {
  return group(
    part({ kind: 'box', size: [2.2, 0.08, 0.5], ...WOOD }, [0, 0.45, 0]),
    part({ kind: 'box', size: [0.08, 0.41, 0.44], ...BLACK }, [-0.95, 0.205, 0]),
    part({ kind: 'box', size: [0.08, 0.41, 0.44], ...BLACK }, [0.95, 0.205, 0]),
  );
}

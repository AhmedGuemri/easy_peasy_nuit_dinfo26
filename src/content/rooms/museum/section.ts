/**
 * Tools for writing a museum wing in its own coordinates.
 *
 * Wing frame: the entrance is the line z = 0 (the atrium side, behind you as you walk in),
 * the wing runs towards −Z down to z = −WING_DEPTH, from x = −WING_WIDTH/2 (left wall)
 * to x = +WING_WIDTH/2 (right wall). `buildSection` moves it into place in the hall.
 */
import { placeLight, placeObject, placeRect, placeTrigger, type Placement } from '../../../engine/layout';
import type { Action, AreaDef, LightDef, ObjectDef, ShapeDef, TriggerDef, Vec2, WallLabelDef } from '../../../engine/types';

export const WING_WIDTH = 10;
export const WING_DEPTH = 12;
export const HALL_HEIGHT = 4.5;

const HALF = WING_WIDTH / 2;

/* ---------- Object helpers (wing coordinates) ---------- */

export interface ExhibitOptions {
  id: string;
  name: string;
  /** Floor position [x, z]. */
  at: Vec2;
  /** Turn about the vertical axis; 0 = plaque faces the entrance. */
  facing?: number;
  item: ShapeDef;
  pedestal?: { width?: number; height?: number; color?: string };
  plaque: { title: string; subtitle?: string; text: string };
  /** Run when the plaque is read, before the panel opens (e.g. a narrator line). */
  onRead?: Action[];
  inspect: string;
  /** What clicking the item does. Defaults to replaying `voiceOver` ("Écouter") when there is one. */
  interact?: ObjectDef['interact'];
  /**
   * Narrator line about this exhibit. Played automatically the first time the player comes
   * within APPROACH metres (only when the exhibit is listed in a section's `exhibits`),
   * and replayed with "Écouter" on the item. Kairo flies over to the exhibit while saying it.
   */
  voiceOver?: string;
}

/** Half-size of the square floor zone around an exhibit that plays its voice-over. */
const APPROACH = 1.3;

const heardFlag = (id: string) => `heard_${id}`;

/** Plays the exhibit's voice-over once, when the player first walks up to it (unless already heard via "Écouter"). */
function voiceOverZone(o: ExhibitOptions): TriggerDef | null {
  if (!o.voiceOver) return null;
  const [x, z] = o.at;
  return {
    id: `${o.id}_approche`,
    min: [x - APPROACH, z - APPROACH],
    max: [x + APPROACH, z + APPROACH],
    when: [{ type: 'not', condition: { type: 'flag', flag: heardFlag(o.id) } }],
    actions: [
      { type: 'setFlag', flag: heardFlag(o.id) },
      { type: 'narrate', line: o.voiceOver, at: o.id },
    ],
  };
}

/** An item on a pedestal with an engraved plaque: two objects, the plinth and the item on top. */
export function exhibit(o: ExhibitOptions): ObjectDef[] {
  const width = o.pedestal?.width ?? 0.6;
  const height = o.pedestal?.height ?? 1;
  const rotation: [number, number, number] = [0, o.facing ?? 0, 0];
  const interact: ObjectDef['interact'] =
    o.interact ??
    (o.voiceOver
      ? {
          label: 'Écouter',
          actions: [
            { type: 'setFlag', flag: heardFlag(o.id) },
            { type: 'narrate', line: o.voiceOver, at: o.id },
          ],
        }
      : undefined);
  return [
    {
      id: `${o.id}_socle`,
      name: `Plaque · ${o.plaque.title}`,
      position: [o.at[0], 0, o.at[1]],
      rotation,
      collider: [width + 0.1, width + 0.1],
      shape: { kind: 'pedestal', size: [width, height], color: o.pedestal?.color, plaque: { title: o.plaque.title, subtitle: o.plaque.subtitle } },
      interact: {
        label: 'Lire la plaque',
        actions: [...(o.onRead ?? []), { type: 'showPanel', panel: { title: o.plaque.title, subtitle: o.plaque.subtitle, text: o.plaque.text } }],
      },
    },
    {
      id: o.id,
      name: o.name,
      position: [o.at[0], height, o.at[1]],
      rotation,
      shape: o.item,
      inspect: { description: o.inspect },
      interact,
    },
  ];
}

export interface WallPaintingOptions {
  id: string;
  name: string;
  wall: 'left' | 'right' | 'end';
  /** Position along the wall: z for side walls, x for the end wall. */
  along: number;
  /** Height of the painting's centre (default 1.75). */
  y?: number;
  size: Vec2;
  palette?: string[];
  image?: string;
  label: WallLabelDef;
  inspect: string;
}

export function wallPainting(o: WallPaintingOptions): ObjectDef {
  const y = o.y ?? 1.75;
  const place = {
    left: { position: [-HALF + 0.04, y, o.along], rotation: [0, Math.PI / 2, 0] },
    right: { position: [HALF - 0.04, y, o.along], rotation: [0, -Math.PI / 2, 0] },
    end: { position: [o.along, y, -WING_DEPTH + 0.04], rotation: [0, 0, 0] },
  }[o.wall] as Pick<ObjectDef, 'position' | 'rotation'>;
  return {
    id: o.id,
    name: o.name,
    ...place,
    shape: { kind: 'painting', size: o.size, palette: o.palette, image: o.image, label: o.label },
    inspect: { description: o.inspect },
  };
}

/* ---------- Gallery lighting ---------- */

const SPOT_COLOUR = '#ffe9cc';
const SPOT_Y = HALL_HEIGHT - 0.15;

/** Spotlight aimed down at an exhibit from slightly in front of it, so the plaque is lit too. */
function exhibitSpot(o: ExhibitOptions): LightDef {
  const [x, z] = o.at;
  const front = o.facing ?? 0;
  return {
    kind: 'spot',
    position: [x + Math.sin(front) * 1.1, SPOT_Y, z + Math.cos(front) * 1.1],
    target: [x, (o.pedestal?.height ?? 1) * 0.75, z],
    color: SPOT_COLOUR,
    intensity: 34,
    angle: 0.32,
    penumbra: 0.75,
  };
}

/** Picture light: a spotlight on the ceiling 1.4 m out from the wall, sized to the painting. */
function pictureSpot(o: ObjectDef, [w, h]: Vec2): LightDef {
  const turn = o.rotation?.[1] ?? 0;
  const out = 1.4;
  const [x, y, z] = o.position;
  const distance = Math.hypot(out, SPOT_Y - y);
  return {
    kind: 'spot',
    position: [x + Math.sin(turn) * out, SPOT_Y, z + Math.cos(turn) * out],
    target: [x, y, z],
    color: SPOT_COLOUR,
    intensity: 22,
    angle: Math.atan((Math.max(w, h) / 2 + 0.35) / distance),
    penumbra: 0.5,
  };
}

/* ---------- Section ---------- */

export interface SectionSpec {
  id: string;
  /** Shown on screen while inside. */
  name: string;
  /** Sign over the entrance. */
  sign: { title: string; subtitle?: string };
  placement: Placement;
  walls: string;
  floor: string;
  /** Colour of the wing's light. */
  accent: string;
  /** Brightness of each of the wing's two coloured ceiling lights (default 12). */
  lightIntensity?: number;
  stars?: boolean;
  /** Narrator line spoken the first time the player walks in. */
  enterLine: string;
  /** Pedestal exhibits, in wing coordinates. Those with a `voiceOver` also get an approach zone. */
  exhibits?: ExhibitOptions[];
  /** Other objects (decor, paintings, TV…), in wing coordinates. */
  objects: ObjectDef[];
  /** Extra lights, in wing coordinates. */
  lights?: LightDef[];
  /** Extra trigger zones, in wing coordinates. */
  triggers?: TriggerDef[];
}

export interface BuiltSection {
  area: AreaDef;
  objects: ObjectDef[];
  lights: LightDef[];
  triggers: TriggerDef[];
}

export function buildSection(spec: SectionSpec): BuiltSection {
  const { min, max } = placeRect([-HALF, -WING_DEPTH], [HALF, 0], spec.placement);
  const exhibits = spec.exhibits ?? [];
  // Beam across the entrance, carrying the section's sign on its atrium side.
  const entrance: ObjectDef[] = [
    {
      id: `${spec.id}_linteau`,
      name: 'Linteau',
      position: [0, HALL_HEIGHT - 0.45, 0],
      shape: { kind: 'box', size: [WING_WIDTH, 0.9, 0.3], color: spec.walls, roughness: 0.9 },
    },
    {
      id: `${spec.id}_enseigne`,
      name: spec.sign.title,
      position: [0, HALL_HEIGHT - 0.45, 0.17],
      shape: { kind: 'sign', size: [4.8, 0.72], text: spec.sign.title, subtitle: spec.sign.subtitle, color: '#f6ecd8', background: '#1b1714', glow: 0.45 },
    },
  ];
  const lights: LightDef[] = [
    // Two dim ceiling lights in the wing's colour, for its mood.
    // Hung well below the ceiling so they wash the walls instead of making a hot spot overhead.
    { kind: 'point', position: [0, HALL_HEIGHT - 1.3, -3.5], color: spec.accent, intensity: spec.lightIntensity ?? 10 },
    { kind: 'point', position: [0, HALL_HEIGHT - 1.3, -9], color: spec.accent, intensity: spec.lightIntensity ?? 10 },
    // Warm gallery spotlights: one per exhibit, one per painting or wall sign (blackboard…).
    ...exhibits.map(exhibitSpot),
    ...spec.objects.flatMap((o) => (o.shape.kind === 'painting' || o.shape.kind === 'sign' ? [pictureSpot(o, o.shape.size)] : [])),
    ...(spec.lights ?? []),
  ];
  return {
    area: {
      id: spec.id,
      name: spec.name,
      min,
      max,
      walls: spec.walls,
      floor: spec.floor,
      stars: spec.stars,
      onEnter: [{ type: 'narrate', line: spec.enterLine }],
    },
    objects: [...entrance, ...exhibits.flatMap(exhibit), ...spec.objects].map((o) => placeObject(o, spec.placement)),
    lights: lights.map((l) => placeLight(l, spec.placement)),
    triggers: [...exhibits.flatMap((e) => voiceOverZone(e) ?? []), ...(spec.triggers ?? [])].map((t) => placeTrigger(t, spec.placement)),
  };
}

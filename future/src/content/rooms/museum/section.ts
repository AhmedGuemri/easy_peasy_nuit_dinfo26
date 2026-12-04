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
  interact?: ObjectDef['interact'];
}

/** An item on a pedestal with an engraved plaque: two objects, the plinth and the item on top. */
export function exhibit(o: ExhibitOptions): ObjectDef[] {
  const width = o.pedestal?.width ?? 0.6;
  const height = o.pedestal?.height ?? 1;
  const rotation: [number, number, number] = [0, o.facing ?? 0, 0];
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
      interact: o.interact,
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
  /** Brightness of the wing's light (default 26). */
  lightIntensity?: number;
  stars?: boolean;
  /** Narrator line spoken the first time the player walks in. */
  enterLine: string;
  /** Exhibits, in wing coordinates. */
  objects: ObjectDef[];
  /** Extra lights, in wing coordinates. */
  lights?: LightDef[];
  /** Trigger zones, in wing coordinates. */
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
    { kind: 'point', position: [0, HALL_HEIGHT - 0.4, -WING_DEPTH / 2], color: spec.accent, intensity: spec.lightIntensity ?? 26 },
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
    objects: [...entrance, ...spec.objects].map((o) => placeObject(o, spec.placement)),
    lights: lights.map((l) => placeLight(l, spec.placement)),
    triggers: (spec.triggers ?? []).map((t) => placeTrigger(t, spec.placement)),
  };
}

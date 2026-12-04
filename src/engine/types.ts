import type { KairoMood } from './kairo';

export type Vec3 = [number, number, number];
/** A point or size on the floor plane: [x, z]. */
export type Vec2 = [number, number];

export type ControlMode = 'keyboard' | 'click';
export type Phase = 'menu' | 'playing' | 'paused' | 'ended';

/* ---------- Conditions and actions ---------- */

export type Condition =
  /** True when the flag equals `equals` (default: true). Unset flags are false. */
  | { type: 'flag'; flag: string; equals?: boolean }
  | { type: 'hasItem'; item: string }
  | { type: 'not'; condition: Condition };

export type Action =
  /**
   * Queue a narrator line (id from content/narration.ts). Kairo speaks it; with `at` (an object
   * id), Kairo flies over to that object while it speaks.
   */
  | { type: 'narrate'; line: string; at?: string }
  | { type: 'setFlag'; flag: string; value?: boolean }
  | { type: 'toggleFlag'; flag: string }
  | { type: 'giveItem'; item: string }
  | { type: 'removeItem'; item: string }
  | { type: 'showPanel'; panel: PanelDef }
  /** Sit down for Detective Kairo's interrogation; `desk` is the id of the desk object. */
  | { type: 'interrogate'; desk: string }
  /** End the game once the narrator has finished speaking. */
  | { type: 'end' }
  | { type: 'if'; when: Condition[]; then: Action[]; else?: Action[] };

export interface PanelDef {
  title: string;
  subtitle?: string;
  text: string;
  /** Optional image path, relative to /public. */
  image?: string;
}

/* ---------- Shapes ---------- */

interface Surface {
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
}

export type ShapeDef =
  | ({ kind: 'box'; size: Vec3 } & Surface)
  | ({ kind: 'sphere'; radius: number } & Surface)
  /** `segments` sets the number of sides (default 32; 6 makes a hexagonal prism). */
  | ({ kind: 'cylinder'; radius: number; height: number; radiusTop?: number; segments?: number } & Surface)
  /** Ring lying in the XY plane (around the Z axis). */
  | ({ kind: 'torus'; radius: number; tube: number } & Surface)
  /** Faceted lump, for stones and meteorites. */
  | ({ kind: 'rock'; radius: number } & Surface)
  /**
   * Flat panel with centred text, facing +Z (section titles, blackboards…).
   * `font`: 'serif' (default), 'sans' or 'chalk'. `glow` lifts it out of dim light (default 0.3).
   */
  | {
      kind: 'sign';
      size: Vec2;
      text: string;
      subtitle?: string;
      background?: string;
      color?: string;
      frame?: string;
      font?: 'serif' | 'sans' | 'chalk';
      glow?: number;
    }
  /** Flat framed picture facing +Z. Uses `image` if given, otherwise generated abstract art. */
  | { kind: 'painting'; size: Vec2; image?: string; palette?: string[]; frameColor?: string; label?: WallLabelDef }
  /**
   * Display plinth standing on the floor (origin at its base). `size` is [width, height], default [0.6, 1].
   * The plaque on its front shows a short engraved title; put the full text in an interact `showPanel`.
   */
  | { kind: 'pedestal'; size?: Vec2; color?: string; plaque?: { title: string; subtitle?: string } }
  /**
   * Old CRT television on legs (origin on the floor, screen facing +Z). It is on while every `on`
   * condition holds. `video` is an mp4 path relative to /public; without the file it shows static.
   * Sound comes from the set and fades with distance.
   */
  | { kind: 'tv'; video?: string; on?: Condition[]; volume?: number }
  /** A .glb/.gltf file path, relative to /public (e.g. "models/vase.glb"). */
  | { kind: 'model'; src: string; scale?: number }
  | { kind: 'group'; parts: { shape: ShapeDef; position?: Vec3; rotation?: Vec3 }[] };

/** Museum label hung beside a painting. */
export interface WallLabelDef {
  title: string;
  artist?: string;
  year?: string;
  /** Which side of the painting (default: right). */
  side?: 'left' | 'right';
}

/* ---------- Room content ---------- */

export interface ObjectDef {
  id: string;
  /** Name shown to the player. */
  name: string;
  position: Vec3;
  rotation?: Vec3;
  shape: ShapeDef;
  /** Object exists only while all conditions hold. */
  visibleWhen?: Condition[];
  /** Blocking footprint [width on X, depth on Z], centred on the object. */
  collider?: Vec2;
  /** Alternative poses: the first state whose conditions hold wins (e.g. an open door). */
  states?: { when: Condition[]; position?: Vec3; rotation?: Vec3; noCollider?: boolean }[];
  interact?: {
    label: string;
    /** Other labels, used when their conditions hold (e.g. "Éteindre" once a TV is on). */
    labelWhen?: { when: Condition[]; label: string }[];
    actions: Action[];
  };
  inspect?: { description: string; onInspect?: Action[] };
}

export interface TriggerDef {
  id: string;
  /** Floor rectangle corners: [x, z]. */
  min: Vec2;
  max: Vec2;
  /** Fire only the first time (default: true). */
  once?: boolean;
  when?: Condition[];
  actions: Action[];
}

export interface LightDef {
  /**
   * 'ambient': even light everywhere. 'hemisphere': soft fill, `color` from above and
   * `groundColor` from below. 'point': a bulb at `position`, fading with distance.
   * 'spot': a ceiling spotlight at `position` aimed at `target`, drawn with a small fixture.
   * Spots are cheap: their pool of light is painted on the floor or wall, and only the four
   * nearest the player are real lights (see scene/GallerySpots.tsx). Use as many as needed.
   */
  kind: 'ambient' | 'hemisphere' | 'point' | 'spot';
  position?: Vec3;
  color?: string;
  /** Hemisphere lights only: the colour coming up from the floor. */
  groundColor?: string;
  /** Spot lights only: the point the light is aimed at. */
  target?: Vec3;
  /** Spot lights only: half-angle of the cone, in radians (default 0.4). */
  angle?: number;
  /** Spot lights only: softness of the cone's edge, 0–1 (default 0.6). */
  penumbra?: number;
  intensity: number;
  when?: Condition[];
}

/**
 * A rectangle of floor. A room is the union of its areas: walls are built around the outline,
 * with openings where two areas touch. Areas must not overlap.
 */
export interface AreaDef {
  id: string;
  /** Shown on screen while the player is inside. */
  name: string;
  /** Floor rectangle corners: [x, z]. */
  min: Vec2;
  max: Vec2;
  floor: string;
  walls: string;
  /** Overrides the room's ceiling colour. */
  ceiling?: string;
  /** Starry ceiling. */
  stars?: boolean;
  /** Runs the first time the player enters the area. */
  onEnter?: Action[];
}

export interface RoomDef {
  id: string;
  name: string;
  /** Ceiling height, in metres. */
  height: number;
  ceiling: string;
  areas: AreaDef[];
  spawn: { position: Vec2; yaw: number };
  lights: LightDef[];
  objects: ObjectDef[];
  triggers: TriggerDef[];
}

export interface NarrationLine {
  text: string;
  /** Kairo's mood while saying it, shown by the colour of its eyes (default 'idle'). */
  mood?: KairoMood;
  /** Audio path relative to /public. Defaults to "audio/<id>.mp3". */
  audio?: string;
  /** Seconds on screen when there is no audio file. Defaults to a length-based estimate. */
  duration?: number;
}

export interface ItemDef {
  name: string;
  description: string;
  color: string;
}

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
  /** Move the player to another room, at one of its `entries` (default: its spawn). Narration keeps playing. */
  | { type: 'goToRoom'; room: string; entry?: string }
  | { type: 'if'; when: Condition[]; then: Action[]; else?: Action[] };

export interface PanelDef {
  title: string;
  subtitle?: string;
  text: string;
  /** Optional image path, relative to /public. */
  image?: string;
  /** Opens the museum's Gemini terminal (ui/Terminal.tsx) instead of a text panel. */
  terminal?: boolean;
  /** Opens the AMAN security audit that unlocks the door to the Musée du Futur (ui/Gate.tsx). */
  gate?: boolean;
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
   * `font`: 'serif' (default), 'sans', 'chalk' or 'tech' (squared, futuristic). `glow` lifts it out of dim light (default 0.3).
   */
  | {
      kind: 'sign';
      size: Vec2;
      text: string;
      subtitle?: string;
      background?: string;
      color?: string;
      frame?: string;
      font?: 'serif' | 'sans' | 'chalk' | 'tech';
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
  /** `buzz`: hovers like an insect. `wingRoot`: in a hologram, the mesh above this model-space height beats like wings. */
  | { kind: 'model'; src: string; scale?: number; buzz?: boolean; wingRoot?: number }
  | { kind: 'group'; parts: { shape: ShapeDef; position?: Vec3; rotation?: Vec3 }[] }
  /* ----- Futuristic shapes ----- */
  /** Glowing bar (light strip). `size` is [x, y, z], centred on the origin. */
  | { kind: 'neon'; size: Vec3; color: string; states?: GlowState[] }
  /**
   * Hologram: `content` floats, turns and glows in one colour above an emitter base.
   * Origin on the floor. `lift` is the height of the content (default 1.25); `base: false` hides the emitter.
   */
  | {
      kind: 'hologram';
      content: ShapeDef;
      color: string;
      states?: GlowState[];
      base?: boolean;
      lift?: number;
      spin?: number;
      bob?: boolean;
      /** Small plaque on the front of the stand (e.g. the year and a short name). */
      plaque?: { title: string; subtitle?: string };
    }
  /**
   * A picture (path under /public) standing in the scene, facing +Z, centred on its origin. `size` is [w, h].
   * `cutout` removes a plain or blurry background around the subject (colour tolerance, about 8).
   * `clear`: points inside the picture, [x, y] as fractions of its size, where enclosed background starts too.
   * `billboard` keeps it turned towards the player. Inside a hologram it keeps its own colours.
   */
  | { kind: 'image'; src: string; size: Vec2; cutout?: number; clear?: Vec2[]; billboard?: boolean }
  /** Floating glass display facing +Z, centred on the origin: header, big year, title and text. */
  | { kind: 'screen'; size: Vec2; accent: string; header?: string; year?: string; title: string; text?: string; states?: ScreenState[] }
  /** Animated heart monitor trace facing +Z, centred on the origin. */
  | { kind: 'ecg'; size: Vec2; color: string; bpm: number; label?: string; states?: EcgState[] }
  /**
   * Pain wristband: its display shows a pain level from 0 (green) to 1 (red).
   * The first matching `levels` entry wins, then `level`; with `demo` it cycles through the scale.
   */
  | { kind: 'wristband'; scale?: number; level?: number; levels?: { when: Condition[]; level: number }[]; demo?: boolean }
  /**
   * Animated cloud of tiny flying mosquitoes, centred on the origin. With `model` (a .glb path under
   * /public) each one is a copy of that model, `modelScale` times its size, turned by `modelRotation`
   * so that it faces +Z.
   */
  | { kind: 'swarm'; count?: number; radius?: number; model?: string; modelScale?: number; modelRotation?: Vec3; wingRoot?: number }
  /** Glowing wall timeline facing +Z, centred on the origin. Years run left to right from `from` to `to`. */
  | { kind: 'timeline'; size: Vec2; from: number; to: number; color: string; events: { year: number; title: string }[]; now?: number; tick?: number }
  /**
   * Sci-fi doorway standing on the floor, facing +Z, with a shimmering field and an optional sign above.
   * `theme: 'light'` gives it white pillars and a white sign, for bright rooms.
   * `states`: overrides (e.g. a red, locked door); the first whose conditions hold wins.
   */
  | {
      kind: 'portal';
      size?: Vec2;
      color: string;
      label?: string;
      sublabel?: string;
      theme?: 'dark' | 'light';
      states?: { when: Condition[]; color?: string; sublabel?: string }[];
    };

/** Colour override for glowing things; `flicker` makes it stutter (alarm, failing light). */
export interface GlowState {
  when: Condition[];
  color?: string;
  flicker?: boolean;
}

export interface ScreenState {
  when: Condition[];
  accent?: string;
  header?: string;
  year?: string;
  title?: string;
  text?: string;
  flicker?: boolean;
}

export interface EcgState {
  when: Condition[];
  color?: string;
  bpm?: number;
  label?: string;
}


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
  /** Light exists only while these hold (it stays mounted at intensity 0 otherwise). */
  when?: Condition[];
  /** Overrides: the first state whose conditions hold sets colour/intensity, and may flicker. */
  states?: { when: Condition[]; color?: string; intensity?: number; flicker?: boolean }[];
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
  /** Glowing grid lines on the floor, in this colour (futuristic rooms). */
  grid?: string;
  /** Neon strips along the foot and top of every wall of this area (replaces the skirting board). */
  trim?: { color: string; states?: GlowState[] };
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
  /** Named arrival points used by `goToRoom` (e.g. in front of the door you came through). */
  entries?: Record<string, { position: Vec2; yaw: number }>;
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

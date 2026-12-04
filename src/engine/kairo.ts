/**
 * Kairo, the museum's guide: a floating hourglass with a screen for a face. Kairo is the
 * narrator: every narrator line is spoken and shown as a subtitle at the bottom of the screen.
 * Its eyes take the colour of its mood. The 3D body is in scene/Kairo.tsx, the subtitles in ui/Hud.tsx.
 */
import type { Vec3 } from './types';

export type KairoMood = 'idle' | 'happy' | 'worried' | 'suspicious' | 'sleepy' | 'glitch';

/** Eye colour for each mood. */
export const MOOD_COLOR: Record<KairoMood, string> = {
  idle: '#5cc4ff',
  happy: '#3dd6c2',
  worried: '#ff5cbe',
  suspicious: '#f5a524',
  sleepy: '#5a6a66',
  glitch: '#ff4fb8',
};

/** Height Kairo floats at while following the player. */
export const KAIRO_FOLLOW_Y = 1.45;

/**
 * Where Kairo floats during an interrogation: over the desk, on the side away from the player,
 * so the desk stays between them.
 */
export function deskSeat(desk: Vec3, playerX: number, playerZ: number): Vec3 {
  const dx = desk[0] - playerX;
  const dz = desk[2] - playerZ;
  const d = Math.hypot(dx, dz) || 1;
  return [desk[0] + (dx / d) * 0.45, 1.3, desk[2] + (dz / d) * 0.45];
}

/** Where Kairo is right now, updated every frame by the 3D Kairo. */
export const kairoPosition = { x: 0, y: KAIRO_FOLLOW_Y, z: 0 };

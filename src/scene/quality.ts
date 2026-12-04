import { useGame, type Quality } from '../engine/store';

/** What each graphics quality level changes. Switching level remounts the 3D canvas. */
export interface QualitySettings {
  /** Device-pixel ratio: 1 renders at the screen's base resolution; higher is sharper on high-DPI screens but slower. */
  dpr: number | [number, number];
  antialias: boolean;
  /** How many gallery spotlights near the player are real lights (see GallerySpots). */
  realSpots: number;
  /** Soft environment map for reflections on metal and glass. */
  reflections: boolean;
  /** Multiplier on the number of segments of round shapes. */
  detail: number;
}

export const QUALITY: Record<Quality, QualitySettings> = {
  low: { dpr: 1, antialias: false, realSpots: 2, reflections: false, detail: 0.5 },
  high: { dpr: [1, 1.5], antialias: true, realSpots: 4, reflections: true, detail: 1 },
};

export const useQuality = () => QUALITY[useGame((s) => s.quality)];

/** Segment count for round shapes at the current detail level (never below `min`). */
export const segments = (full: number, detail: number, min = 6) => Math.max(min, Math.round(full * detail));

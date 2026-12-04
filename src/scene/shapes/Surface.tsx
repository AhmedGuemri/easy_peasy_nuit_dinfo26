import { createContext, useContext } from 'react';
import * as THREE from 'three';

export const HIGHLIGHT = '#ffb347';

/**
 * Set by a hologram: every primitive inside it is drawn as see-through, self-lit glass of this colour.
 * Normal blending (not additive), so holograms still show against white walls.
 */
export const HoloContext = createContext<{ color: string; opacity: number } | null>(null);

export interface SurfaceProps {
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  highlight?: boolean;
  /** Faceted shading, for rocks. */
  flat?: boolean;
}

/** Standard material with the hover highlight used by every interactive object. */
export function SurfaceMaterial({ color, emissive, emissiveIntensity, roughness, metalness, highlight, flat }: SurfaceProps) {
  const holo = useContext(HoloContext);
  if (holo) {
    return (
      <meshBasicMaterial
        color={holo.color}
        transparent
        opacity={holo.opacity}
        depthWrite={false}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    );
  }
  return (
    <meshStandardMaterial
      flatShading={flat}
      color={color}
      roughness={roughness ?? 0.8}
      metalness={metalness ?? 0}
      emissive={highlight ? HIGHLIGHT : (emissive ?? '#000000')}
      emissiveIntensity={highlight ? 0.45 : emissive ? (emissiveIntensity ?? 1) : 0}
    />
  );
}

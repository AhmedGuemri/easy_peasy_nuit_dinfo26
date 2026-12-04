export const HIGHLIGHT = '#ffb347';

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

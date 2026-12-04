import { useMemo } from 'react';
import type { ShapeDef } from '../../engine/types';
import { SurfaceMaterial } from './Surface';
import { makeTextTexture, type TextLine } from './textTexture';

type PedestalShape = Extract<ShapeDef, { kind: 'pedestal' }>;

/** Display plinth standing on the floor, with an optional engraved brass plaque on its front (+Z). */
export function Pedestal({ shape, highlight }: { shape: PedestalShape; highlight?: boolean }) {
  const [w, h] = shape.size ?? [0.6, 1];
  const color = shape.color ?? '#d8d2c6';
  const plaqueW = w * 0.72;
  const plaqueH = w * 0.3;

  const texture = useMemo(() => {
    if (!shape.plaque) return null;
    const lines: TextLine[] = [{ text: shape.plaque.title, size: 64, weight: 600, color: '#3a270e', gap: 6 }];
    if (shape.plaque.subtitle) lines.push({ text: shape.plaque.subtitle, size: 36, style: 'italic', color: '#4a3415' });
    return makeTextTexture({
      width: 600,
      height: Math.round((600 * plaqueH) / plaqueW),
      background: ['#e6bd72', '#a47431'],
      padding: 28,
      align: 'center',
      valign: 'middle',
      engraved: true,
      lines,
    });
  }, [shape.plaque, plaqueW, plaqueH]);

  return (
    <group>
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[w + 0.08, 0.08, w + 0.08]} />
        <SurfaceMaterial color={color} roughness={0.85} highlight={highlight} />
      </mesh>
      <mesh position={[0, (h - 0.06) / 2, 0]}>
        <boxGeometry args={[w, h - 0.06, w]} />
        <SurfaceMaterial color={color} roughness={0.9} highlight={highlight} />
      </mesh>
      <mesh position={[0, h - 0.03, 0]}>
        <boxGeometry args={[w + 0.06, 0.06, w + 0.06]} />
        <SurfaceMaterial color={color} roughness={0.85} highlight={highlight} />
      </mesh>
      {texture && (
        <group position={[0, h * 0.68, w / 2 + 0.004]}>
          <mesh>
            <boxGeometry args={[plaqueW + 0.012, plaqueH + 0.012, 0.006]} />
            <meshStandardMaterial color="#6e4b1c" metalness={0.4} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.0035]}>
            <planeGeometry args={[plaqueW, plaqueH]} />
            <meshStandardMaterial map={texture} metalness={0.25} roughness={0.35} />
          </mesh>
        </group>
      )}
    </group>
  );
}

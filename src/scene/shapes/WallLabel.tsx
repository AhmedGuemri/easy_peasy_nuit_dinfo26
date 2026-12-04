import { useMemo } from 'react';
import type { WallLabelDef } from '../../engine/types';
import { makeTextTexture, type TextLine } from './textTexture';

const W = 0.34;
const H = 0.2;

/** Museum label beside a painting, bottom-aligned with the frame. Coordinates are the painting's. */
export function WallLabel({ label, paintingSize, frame }: { label: WallLabelDef; paintingSize: [number, number]; frame: number }) {
  const texture = useMemo(() => {
    const lines: TextLine[] = [{ text: label.title, size: 54, style: 'italic', weight: 600, color: '#15120f', gap: 12 }];
    if (label.artist) lines.push({ text: label.artist, size: 38, color: '#2e2922', gap: 4 });
    if (label.year) lines.push({ text: label.year, size: 34, color: '#5a5248' });
    return makeTextTexture({ width: 544, height: 320, background: '#f6f1e6', padding: 32, lines });
  }, [label.title, label.artist, label.year]);

  const [w, h] = paintingSize;
  const side = label.side === 'left' ? -1 : 1;
  const x = side * (w / 2 + frame + 0.1 + W / 2);
  const y = -h / 2 - frame + H / 2;

  return (
    <group position={[x, y, -0.03]}>
      <mesh>
        <boxGeometry args={[W, H, 0.01]} />
        <meshStandardMaterial color="#d9d1c0" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.0055]}>
        <planeGeometry args={[W - 0.008, H - 0.008]} />
        {/* A little self-lighting keeps the text legible on dim walls. */}
        <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={0.35} roughness={0.9} />
      </mesh>
    </group>
  );
}

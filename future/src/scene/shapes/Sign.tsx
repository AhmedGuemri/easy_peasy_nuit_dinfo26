import { useMemo } from 'react';
import type { ShapeDef } from '../../engine/types';
import { makeTextTexture, type TextLine } from './textTexture';

type SignShape = Extract<ShapeDef, { kind: 'sign' }>;

/** Framed text panel facing +Z. The text is centred and sized from the panel's height. */
export function Sign({ shape }: { shape: SignShape }) {
  const [w, h] = shape.size;
  const texture = useMemo(() => {
    const width = 1024;
    const height = Math.round((width * h) / w);
    const color = shape.color ?? '#f3ead8';
    const lines: TextLine[] = [
      {
        text: shape.text,
        size: Math.round(height * (shape.subtitle ? 0.34 : 0.46)),
        weight: shape.font === 'chalk' ? 400 : 600,
        color,
        family: shape.font,
        gap: Math.round(height * 0.05),
        fit: true,
      },
    ];
    if (shape.subtitle) {
      lines.push({ text: shape.subtitle, size: Math.round(height * 0.17), style: 'italic', color, family: shape.font, fit: true });
    }
    return makeTextTexture({
      width,
      height,
      background: shape.background ?? '#1d1a17',
      padding: Math.round(height * 0.08),
      align: 'center',
      valign: 'middle',
      lines,
    });
  }, [shape.text, shape.subtitle, shape.background, shape.color, shape.font, w, h]);

  return (
    <group>
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[w + 0.08, h + 0.08, 0.04]} />
        <meshStandardMaterial color={shape.frame ?? '#2a241d'} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial
          map={texture}
          emissiveMap={texture}
          emissive="#ffffff"
          emissiveIntensity={shape.glow ?? 0.3}
          roughness={0.8}
        />
      </mesh>
    </group>
  );
}

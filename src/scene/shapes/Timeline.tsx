import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { ShapeDef } from '../../engine/types';

type TimelineShape = Extract<ShapeDef, { kind: 'timeline' }>;

const FONT = "'Bahnschrift', 'DIN Alternate', 'Segoe UI', sans-serif";

const INK = '#1c2a35';

/**
 * A wall timeline, printed for a pale wall: a line with a tick per `tick` years, a node and caption per event,
 * and an optional "today" marker. Drawn once on a transparent canvas.
 */
export function Timeline({ shape }: { shape: TimelineShape }) {
  const [w, h] = shape.size;

  const texture = useMemo(() => {
    const W = 4096;
    const H = Math.round((W * h) / w);
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    const pad = H * 0.25;
    const xOf = (year: number) => pad + ((year - shape.from) / (shape.to - shape.from)) * (W - pad * 2);
    const lineY = H * 0.7;
    // A faint halo only: on a white wall a strong glow turns into a blur.
    const glow = (blur: number) => {
      ctx.shadowColor = shape.color;
      ctx.shadowBlur = blur * 0.25;
    };

    // Main line.
    glow(H * 0.08);
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = H * 0.025;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pad * 0.4, lineY);
    ctx.lineTo(W - pad * 0.4, lineY);
    ctx.stroke();
    // Arrow head: the future keeps going.
    ctx.beginPath();
    ctx.moveTo(W - pad * 0.4, lineY);
    ctx.lineTo(W - pad * 0.4 - H * 0.08, lineY - H * 0.06);
    ctx.moveTo(W - pad * 0.4, lineY);
    ctx.lineTo(W - pad * 0.4 - H * 0.08, lineY + H * 0.06);
    ctx.stroke();

    // Ticks and small years.
    const tick = shape.tick ?? 2;
    ctx.font = `500 ${Math.round(H * 0.1)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let y = Math.ceil(shape.from / tick) * tick; y <= shape.to; y += tick) {
      const x = xOf(y);
      glow(0);
      ctx.fillStyle = INK;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x - 2, lineY - H * 0.05, 4, H * 0.1);
      ctx.fillText(String(y), x, lineY + H * 0.1);
      ctx.globalAlpha = 1;
    }

    // Today.
    if (shape.now !== undefined) {
      const x = xOf(shape.now);
      glow(0);
      ctx.fillStyle = INK;
      ctx.fillRect(x - 3, lineY - H * 0.2, 6, H * 0.4);
      ctx.font = `600 ${Math.round(H * 0.085)}px ${FONT}`;
      ctx.textBaseline = 'bottom';
      ctx.fillText("AUJOURD'HUI", x, lineY - H * 0.22);
    }

    // Events: node, big year above, caption above that. Captions alternate between two rows,
    // so events only a year apart do not overlap.
    [...shape.events].sort((a, b) => a.year - b.year).forEach((e, i) => {
      const x = xOf(e.year);
      const captionY = lineY - H * (0.32 + (i % 2) * 0.14);
      glow(H * 0.12);
      ctx.fillStyle = shape.color;
      ctx.beginPath();
      ctx.arc(x, lineY, H * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, lineY, H * 0.025, 0, Math.PI * 2);
      ctx.fill();
      glow(H * 0.06);
      ctx.fillStyle = shape.color;
      ctx.textBaseline = 'bottom';
      ctx.font = `700 ${Math.round(H * 0.2)}px ${FONT}`;
      ctx.fillText(String(e.year), x, lineY - H * 0.1);
      if (i % 2) {
        // Thin connector up to the raised caption.
        ctx.globalAlpha = 0.5;
        ctx.fillRect(x - 1.5, captionY + H * 0.01, 3, H * 0.1);
        ctx.globalAlpha = 1;
      }
      glow(0);
      ctx.fillStyle = INK;
      ctx.font = `500 ${Math.round(H * 0.095)}px ${FONT}`;
      ctx.fillText(e.title, x, captionY);
    });

    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [shape, w, h]);
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={texture} transparent toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

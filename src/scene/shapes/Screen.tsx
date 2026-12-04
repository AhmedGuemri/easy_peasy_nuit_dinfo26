import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ShapeDef } from '../../engine/types';
import { flickerAt, NeonMaterial, useMatch } from './glow';
import { makeTextTexture, type TextLine } from './textTexture';

type ScreenShape = Extract<ShapeDef, { kind: 'screen' }>;
type EcgShape = Extract<ShapeDef, { kind: 'ecg' }>;

/** Four thin glowing bars around a w × h rectangle. */
function NeonBorder({ w, h, color, flicker }: { w: number; h: number; color: string; flicker?: boolean }) {
  const t = 0.018;
  const bars: [number, number, number, number][] = [
    [0, h / 2 + t / 2, w + t * 2, t],
    [0, -h / 2 - t / 2, w + t * 2, t],
    [-w / 2 - t / 2, 0, t, h],
    [w / 2 + t / 2, 0, t, h],
  ];
  return (
    <>
      {bars.map(([x, y, bw, bh], i) => (
        <mesh key={i} position={[x, y, 0.004]}>
          <boxGeometry args={[bw, bh, 0.01]} />
          <NeonMaterial color={color} flicker={flicker} seed={i} />
        </mesh>
      ))}
    </>
  );
}

/** Floating white display, like a clinical tablet: accent header and year, dark title and text. */
export function Screen({ shape }: { shape: ScreenShape }) {
  const state = useMatch(shape.states);
  const accent = state?.accent ?? shape.accent;
  const header = state?.header ?? shape.header;
  const year = state?.year ?? shape.year;
  const title = state?.title ?? shape.title;
  const text = state?.text ?? shape.text;
  const flicker = !!state?.flicker;
  const [w, h] = shape.size;
  const material = useRef<THREE.MeshBasicMaterial>(null);

  const texture = useMemo(() => {
    const width = 1024;
    const height = Math.round((width * h) / w);
    const u = height / 100; // 1% of the height, in canvas pixels
    const lines: TextLine[] = [];
    if (header) lines.push({ text: header.toUpperCase(), size: Math.round(u * 4.6), weight: 600, color: accent, family: 'tech', gap: Math.round(u * 2) });
    if (year) lines.push({ text: year, size: Math.round(u * 19), weight: 700, color: accent, family: 'tech', fit: true });
    lines.push({ text: title, size: Math.round(u * 8.5), weight: 600, color: '#1c2a35', family: 'tech', gap: Math.round(u * 3.5), fit: true });
    if (text) lines.push({ text, size: Math.round(u * 4.6), color: '#45576a', family: 'sans' });
    return makeTextTexture({
      width,
      height,
      background: ['#ffffff', '#e8f0f4'],
      padding: Math.round(u * 6),
      align: 'left',
      valign: 'top',
      lines,
    });
  }, [w, h, accent, header, year, title, text]);
  useEffect(() => () => texture.dispose(), [texture]);

  useFrame(({ clock }) => {
    // Slightly below 1 so the white panel does not blow out against the white walls.
    if (material.current) material.current.color.setScalar((flicker ? flickerAt(clock.elapsedTime, 7) : 1) * 0.94);
  });

  return (
    <group>
      {/* Housing behind the picture */}
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[w + 0.08, h + 0.08, 0.03]} />
        <meshStandardMaterial color="#d3dbe1" metalness={0.1} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial ref={material} map={texture} toneMapped={false} />
      </mesh>
      <NeonBorder w={w} h={h} color={accent} flicker={flicker} />
    </group>
  );
}

/* ---------- Heart monitor ---------- */

/** One heartbeat, phase 0..1 → height −0.3..1 (P wave, QRS spike, T wave). */
function beat(p: number): number {
  if (p > 0.1 && p < 0.18) return 0.12 * Math.sin((Math.PI * (p - 0.1)) / 0.08);
  if (p >= 0.22 && p < 0.24) return (-0.15 * (p - 0.22)) / 0.02;
  if (p >= 0.24 && p < 0.27) return -0.15 + (1.15 * (p - 0.24)) / 0.03;
  if (p >= 0.27 && p < 0.3) return 1 - (1.3 * (p - 0.27)) / 0.03;
  if (p >= 0.3 && p < 0.32) return -0.3 + (0.3 * (p - 0.3)) / 0.02;
  if (p > 0.42 && p < 0.56) return 0.25 * Math.sin((Math.PI * (p - 0.42)) / 0.14);
  return 0;
}

/** Sweeping heart-monitor trace with a BPM read-out, like a hospital monitor. */
export function Ecg({ shape }: { shape: EcgShape }) {
  const state = useMatch(shape.states);
  const color = state?.color ?? shape.color;
  const bpm = state?.bpm ?? shape.bpm;
  const label = state?.label ?? shape.label;
  const [w, h] = shape.size;

  const canvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = Math.round((768 * h) / w);
    return c;
  }, [w, h]);
  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [canvas]);
  useEffect(() => () => texture.dispose(), [texture]);
  const trace = useRef({ x: 0, y: -1, time: 0 });

  // Clear and redraw the grid whenever the look changes.
  useEffect(() => {
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#02060a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    trace.current.x = 0;
    trace.current.y = -1;
  }, [canvas, color, bpm]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const ctx = canvas.getContext('2d')!;
    const W = canvas.width;
    const H = canvas.height;
    const top = Math.round(H * 0.28); // read-out band
    const mid = top + (H - top) * 0.62;
    const amp = (H - top) * 0.5;
    const speed = W / 2.6; // one sweep every 2.6 s
    const tr = trace.current;
    const period = 60 / bpm;

    // Read-out band.
    ctx.fillStyle = '#02060a';
    ctx.fillRect(0, 0, W, top);
    ctx.fillStyle = color;
    ctx.font = `600 ${Math.round(top * 0.62)}px 'Bahnschrift', 'Segoe UI', sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(`♥ ${Math.round(bpm)} BPM`, 16, top / 2);
    if (label) {
      ctx.textAlign = 'right';
      ctx.font = `500 ${Math.round(top * 0.42)}px 'Bahnschrift', 'Segoe UI', sans-serif`;
      ctx.fillText(label, W - 16, top / 2);
    }

    // Trace: draw forward from the write head, erasing a gap just ahead of it.
    const steps = Math.max(1, Math.round(speed * dt));
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    for (let i = 0; i < steps; i++) {
      tr.time += dt / steps;
      const nx = tr.x + 1;
      const ny = mid - amp * beat((tr.time % period) / period);
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#02060a';
      ctx.fillRect(nx, top, 24, H - top);
      ctx.restore();
      if (tr.y >= 0) {
        ctx.beginPath();
        ctx.moveTo(tr.x, tr.y);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }
      tr.x = nx;
      tr.y = ny;
      if (tr.x >= W) {
        tr.x = 0;
        tr.y = -1;
      }
    }
    ctx.shadowBlur = 0;
    texture.needsUpdate = true;
  });

  return (
    <group>
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[w + 0.08, h + 0.08, 0.03]} />
        <meshStandardMaterial color="#d3dbe1" metalness={0.1} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <NeonBorder w={w} h={h} color={color} />
    </group>
  );
}

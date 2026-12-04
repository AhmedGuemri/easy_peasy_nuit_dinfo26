import { useMemo } from 'react';
import * as THREE from 'three';
import type { ShapeDef } from '../../engine/types';
import { SurfaceMaterial } from './Surface';
import { makeTextTexture, type TextLine } from './textTexture';

type PedestalShape = Extract<ShapeDef, { kind: 'pedestal' }>;

/** Soft round blob, dark in the middle and fading out: alpha only, tinted black by the material. */
let blobTexture: THREE.CanvasTexture | null = null;
export function getBlobTexture() {
  if (blobTexture) return blobTexture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.6)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  blobTexture = new THREE.CanvasTexture(canvas);
  return blobTexture;
}

/** Display plinth standing on the floor, with an optional engraved brass plaque on its front (+Z). */
export function Pedestal({ shape, highlight }: { shape: PedestalShape; highlight?: boolean }) {
  const [w, h] = shape.size ?? [0.6, 1];
  const color = shape.color ?? '#d8d2c6';
  const plaqueW = w * 0.72;
  const plaqueH = w * 0.3;

  const texture = useMemo(() => {
    if (!shape.plaque) return null;
    const lines: TextLine[] = [{ text: shape.plaque.title, size: 64, weight: 600, color: '#3a270e', gap: 6 }];
    if (shape.plaque.subtitle) lines.push({ text: shape.plaque.subtitle, size: 36, style: 'italic', color: '#4a3415', fit: true });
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
      {/* Soft contact shadow painted on the floor (real shadows cost too much frame rate). */}
      <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1} raycast={() => null}>
        <planeGeometry args={[w * 2.1, w * 2.1]} />
        <meshBasicMaterial map={getBlobTexture()} color="#000000" transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.08, 0.08, w + 0.08]} />
        <SurfaceMaterial color={color} roughness={0.85} highlight={highlight} />
      </mesh>
      <mesh position={[0, (h - 0.06) / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h - 0.06, w]} />
        <SurfaceMaterial color={color} roughness={0.9} highlight={highlight} />
      </mesh>
      <mesh position={[0, h - 0.03, 0]} castShadow receiveShadow>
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

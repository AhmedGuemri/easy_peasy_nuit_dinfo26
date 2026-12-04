import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ShapeDef } from '../../engine/types';
import { NeonMaterial, useMatch } from './glow';
import { Sign } from './Sign';
import { SurfaceMaterial } from './Surface';

type PortalShape = Extract<ShapeDef, { kind: 'portal' }>;

/** Soft vertical bands that scroll upwards, used as the doorway's energy field. */
function useFieldTexture(color: string) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const c = new THREE.Color(color);
    for (let y = 0; y < 256; y++) {
      const v = 0.35 + 0.35 * Math.sin((y / 256) * Math.PI * 6) ** 2 + 0.3 * Math.sin((y / 256) * Math.PI * 22) ** 8;
      ctx.fillStyle = `rgb(${Math.round(c.r * 255 * v)}, ${Math.round(c.g * 255 * v)}, ${Math.round(c.b * 255 * v)})`;
      ctx.fillRect(0, y, 64, 1);
    }
    // Brighter edges.
    const g = ctx.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.35)');
    g.addColorStop(0.2, 'rgba(255,255,255,0)');
    g.addColorStop(0.8, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(255,255,255,0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 256);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapT = THREE.RepeatWrapping;
    return t;
  }, [color]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** Sci-fi doorway on the floor, facing +Z: dark pillars with neon edges, a shimmering field, a sign above. */
export function Portal({ shape, highlight }: { shape: PortalShape; highlight?: boolean }) {
  const [w, h] = shape.size ?? [1.8, 2.8];
  const state = useMatch(shape.states);
  const color = state?.color ?? shape.color;
  const sublabel = state?.sublabel ?? shape.sublabel;
  const field = useFieldTexture(color);
  const fieldMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const P = 0.2; // pillar width
  const light = shape.theme === 'light';
  const frame = light ? '#e4e9ed' : '#121826';

  useFrame(({ clock }) => {
    field.offset.y = -clock.elapsedTime * 0.25;
    if (fieldMaterial.current) {
      fieldMaterial.current.opacity = (highlight ? 0.85 : 0.6) + Math.sin(clock.elapsedTime * 3) * 0.06;
    }
  });

  return (
    <group>
      {/* Frame */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * (w / 2 + P / 2), h / 2, 0]}>
            <boxGeometry args={[P, h, 0.3]} />
            <SurfaceMaterial color={frame} metalness={light ? 0.1 : 0.7} roughness={0.3} highlight={highlight} />
          </mesh>
          <mesh position={[side * (w / 2 + 0.012), h / 2, 0.08]}>
            <boxGeometry args={[0.024, h, 0.03]} />
            <NeonMaterial color={color} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, h + P / 2, 0]}>
        <boxGeometry args={[w + P * 2, P, 0.3]} />
        <SurfaceMaterial color={frame} metalness={light ? 0.1 : 0.7} roughness={0.3} highlight={highlight} />
      </mesh>
      <mesh position={[0, h - 0.012, 0.08]}>
        <boxGeometry args={[w, 0.024, 0.03]} />
        <NeonMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.012, 0.08]}>
        <boxGeometry args={[w, 0.024, 0.03]} />
        <NeonMaterial color={color} />
      </mesh>

      {/* Energy field */}
      <mesh position={[0, h / 2, 0.02]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial
          ref={fieldMaterial}
          map={field}
          transparent
          opacity={0.6}
          blending={light ? THREE.NormalBlending : THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {shape.label && (
        <group position={[0, h + P + 0.38, 0.02]}>
          <Sign
            shape={{
              kind: 'sign',
              size: [w + P * 2 + 0.6, sublabel ? 0.6 : 0.45],
              text: shape.label,
              subtitle: sublabel,
              background: light ? '#ffffff' : '#05070d',
              color,
              frame: light ? '#cfd8df' : '#121826',
              font: 'tech',
              glow: light ? 0.55 : 1,
            }}
          />
        </group>
      )}
    </group>
  );
}

import { useTexture } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { ShapeDef } from '../engine/types';
import { segments, useQuality } from './quality';
import { NeonMaterial, useMatch } from './shapes/glow';
import { HoloImage } from './shapes/HoloImage';
import { Hologram } from './shapes/Hologram';
import { Model } from './shapes/Model';
import { OldTv } from './shapes/OldTv';
import { Pedestal } from './shapes/Pedestal';
import { Portal } from './shapes/Portal';
import { Ecg, Screen } from './shapes/Screen';
import { Sign } from './shapes/Sign';
import { HIGHLIGHT, SurfaceMaterial } from './shapes/Surface';
import { Swarm } from './shapes/Swarm';
import { Timeline } from './shapes/Timeline';
import { WallLabel } from './shapes/WallLabel';
import { Wristband } from './shapes/Wristband';

const FRAME = 0.07;
/** Paintings glow a little, as if under their picture light even when it is not a real light. */
const CANVAS_GLOW = 0.22;

/** Deterministic abstract artwork, so placeholder paintings need no image files. */
function useGeneratedArt(palette: string[], aspect: number) {
  return useMemo(() => {
    let seed = 0;
    for (const ch of palette.join('')) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const h = 512;
    const w = Math.round(h * aspect);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = palette[0];
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      ctx.save();
      ctx.globalAlpha = 0.55 + rnd() * 0.45;
      ctx.fillStyle = palette[1 + Math.floor(rnd() * (palette.length - 1))] ?? palette[0];
      ctx.translate(rnd() * w, rnd() * h);
      ctx.rotate((rnd() - 0.5) * 1.2);
      const size = 40 + rnd() * 220;
      if (rnd() < 0.4) {
        ctx.beginPath();
        ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-size / 2, -size / 6, size, size / 3 + rnd() * size * 0.6);
      }
      ctx.restore();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [palette, aspect]);
}

const DEFAULT_PALETTE = ['#2a3a4a', '#d9a45b', '#a63d2f', '#efe6d5'];

function GeneratedCanvas({ palette, size }: { palette: string[]; size: [number, number] }) {
  const map = useGeneratedArt(palette, size[0] / size[1]);
  return <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={CANVAS_GLOW} roughness={0.9} />;
}

function ImageCanvas({ image }: { image: string }) {
  const map = useTexture(import.meta.env.BASE_URL + image);
  map.colorSpace = THREE.SRGBColorSpace;
  return <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={CANVAS_GLOW} roughness={0.9} />;
}

function Painting({ shape, highlight }: { shape: Extract<ShapeDef, { kind: 'painting' }>; highlight?: boolean }) {
  const [w, h] = shape.size;
  return (
    <group>
      <mesh>
        <boxGeometry args={[w + FRAME * 2, h + FRAME * 2, 0.05]} />
        <meshStandardMaterial
          color={shape.frameColor ?? '#2b2019'}
          roughness={0.6}
          emissive={highlight ? HIGHLIGHT : '#000000'}
          emissiveIntensity={highlight ? 0.6 : 0}
        />
      </mesh>
      <mesh position={[0, 0, 0.027]}>
        <planeGeometry args={[w, h]} />
        {shape.image ? (
          <ImageCanvas image={shape.image} />
        ) : (
          <GeneratedCanvas palette={shape.palette ?? DEFAULT_PALETTE} size={shape.size} />
        )}
      </mesh>
      {shape.label && <WallLabel label={shape.label} paintingSize={shape.size} frame={FRAME} />}
    </group>
  );
}

function Neon({ shape }: { shape: Extract<ShapeDef, { kind: 'neon' }> }) {
  const state = useMatch(shape.states);
  const seed = useMemo(() => Math.random() * 100, []);
  return (
    <mesh>
      <boxGeometry args={shape.size} />
      <NeonMaterial color={state?.color ?? shape.color} flicker={state?.flicker} seed={seed} />
    </mesh>
  );
}

/** Renders a ShapeDef. Wrap in <Suspense> because images and models load asynchronously. */
export function ShapeView({ shape, highlight }: { shape: ShapeDef; highlight?: boolean }) {
  const { detail } = useQuality();
  switch (shape.kind) {
    case 'box':
      return (
        <mesh castShadow receiveShadow>
          <boxGeometry args={shape.size} />
          <SurfaceMaterial {...shape} highlight={highlight} />
        </mesh>
      );
    case 'sphere':
      return (
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[shape.radius, segments(32, detail), segments(24, detail)]} />
          <SurfaceMaterial {...shape} highlight={highlight} />
        </mesh>
      );
    case 'cylinder':
      return (
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[shape.radiusTop ?? shape.radius, shape.radius, shape.height, shape.segments ?? segments(32, detail)]} />
          <SurfaceMaterial {...shape} highlight={highlight} />
        </mesh>
      );
    case 'torus':
      return (
        <mesh castShadow receiveShadow>
          <torusGeometry args={[shape.radius, shape.tube, segments(12, detail), segments(64, detail)]} />
          <SurfaceMaterial {...shape} highlight={highlight} />
        </mesh>
      );
    case 'rock':
      return (
        <mesh castShadow receiveShadow>
          <icosahedronGeometry args={[shape.radius, 1]} />
          <SurfaceMaterial {...shape} flat highlight={highlight} />
        </mesh>
      );
    case 'sign':
      return <Sign shape={shape} />;
    case 'painting':
      return <Painting shape={shape} highlight={highlight} />;
    case 'pedestal':
      return <Pedestal shape={shape} highlight={highlight} />;
    case 'tv':
      return <OldTv shape={shape} highlight={highlight} />;
    case 'model':
      return <Model src={shape.src} scale={shape.scale} buzz={shape.buzz} wingRoot={shape.wingRoot} />;
    case 'neon':
      return <Neon shape={shape} />;
    case 'hologram':
      return <Hologram shape={shape} highlight={highlight} />;
    case 'screen':
      return <Screen shape={shape} />;
    case 'ecg':
      return <Ecg shape={shape} />;
    case 'wristband':
      return <Wristband shape={shape} highlight={highlight} />;
    case 'swarm':
      return <Swarm shape={shape} />;
    case 'timeline':
      return <Timeline shape={shape} />;
    case 'portal':
      return <Portal shape={shape} highlight={highlight} />;
    case 'image':
      return <HoloImage shape={shape} highlight={highlight} />;
    case 'group':
      return (
        <group>
          {shape.parts.map((part, i) => (
            <group key={i} position={part.position} rotation={part.rotation}>
              <ShapeView shape={part.shape} highlight={highlight} />
            </group>
          ))}
        </group>
      );
  }
}

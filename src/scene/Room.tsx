import { Environment, Lightformer } from '@react-three/drei';
import { GallerySpots } from './GallerySpots';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { check } from '../engine/actions';
import { registry } from '../engine/player';
import { useGame } from '../engine/store';
import type { AreaDef, LightDef, RoomDef } from '../engine/types';
import { getWalls, type WallSegment } from '../engine/walls';
import { Interactable } from './Interactable';
import { useQuality } from './quality';

/** Two-tone tiles: flat colour alone gives no sense of motion when walking. */
function useTileTexture(color: string, repeatX: number, repeatZ: number) {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const base = new THREE.Color(color);
    const dark = base.clone().multiplyScalar(0.82);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = `#${((i + j) % 2 ? dark : base).getHexString()}`;
        ctx.fillRect(i * 64, j * 64, 64, 64);
      }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatZ);
    texture.anisotropy = 8;
    return texture;
  }, [color, repeatX, repeatZ]);
}

/** White dots on black, used as an emissive map so the stars glow on a dark ceiling. */
function useStarTexture(repeatX: number, repeatZ: number) {
  return useMemo(() => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 260; i++) {
      const r = Math.random() < 0.08 ? 1.8 : Math.random() * 1.1 + 0.4;
      ctx.globalAlpha = 0.4 + Math.random() * 0.6;
      ctx.fillStyle = Math.random() < 0.15 ? '#ffd9a8' : '#ffffff';
      ctx.beginPath();
      ctx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatZ);
    return texture;
  }, [repeatX, repeatZ]);
}

function Light({ light }: { light: LightDef }) {
  const on = useGame((s) => check(light.when, s));
  if (!on) return null;
  switch (light.kind) {
    case 'ambient':
      return <ambientLight color={light.color ?? '#ffffff'} intensity={light.intensity} />;
    case 'hemisphere':
      return <hemisphereLight args={[light.color ?? '#ffffff', light.groundColor ?? '#444444', light.intensity]} />;
    case 'point':
      return <pointLight position={light.position} color={light.color ?? '#ffffff'} intensity={light.intensity} decay={2} />;
    case 'spot':
      return null; // drawn by GallerySpots
  }
}

/** Soft studio lighting baked into an environment map: gives metal, glass and lacquer something to reflect. */
function Reflections() {
  return (
    <Environment frames={1} resolution={128} environmentIntensity={0.18}>
      <Lightformer form="rect" intensity={2} color="#fff1dc" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
      <Lightformer form="rect" intensity={0.8} color="#ffd9a8" position={[8, 2, 0]} rotation-y={-Math.PI / 2} scale={[10, 2, 1]} />
      <Lightformer form="rect" intensity={0.6} color="#cfe0ff" position={[-8, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 2, 1]} />
    </Environment>
  );
}

const areaSize = (a: AreaDef) => [a.max[0] - a.min[0], a.max[1] - a.min[1]] as const;
const areaCentre = (a: AreaDef) => [(a.min[0] + a.max[0]) / 2, (a.min[1] + a.max[1]) / 2] as const;

function Floor({ area }: { area: AreaDef }) {
  const [w, d] = areaSize(area);
  const [cx, cz] = areaCentre(area);
  const tiles = useTileTexture(area.floor, w / 2, d / 2);
  return (
    <mesh position={[cx, 0, cz]} rotation={[-Math.PI / 2, 0, 0]} userData={{ isFloor: true }} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial map={tiles} roughness={0.85} />
    </mesh>
  );
}

function StarCeiling({ w, d }: { w: number; d: number }) {
  const stars = useStarTexture(w / 6, d / 6);
  return <meshStandardMaterial color="#0a0f22" emissive="#ffffff" emissiveMap={stars} emissiveIntensity={1.4} roughness={1} />;
}

function Ceiling({ area, room }: { area: AreaDef; room: RoomDef }) {
  const [w, d] = areaSize(area);
  const [cx, cz] = areaCentre(area);
  return (
    <mesh position={[cx, room.height, cz]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[w, d]} />
      {area.stars ? <StarCeiling w={w} d={d} /> : <meshStandardMaterial color={area.ceiling ?? room.ceiling} roughness={1} />}
    </mesh>
  );
}

function Wall({ wall, height }: { wall: WallSegment; height: number }) {
  const length = wall.to - wall.from;
  const mid = (wall.from + wall.to) / 2;
  const position: [number, number, number] = wall.axis === 'x' ? [wall.at, height / 2, mid] : [mid, height / 2, wall.at];
  const rotationY = wall.axis === 'x' ? (wall.facing > 0 ? Math.PI / 2 : -Math.PI / 2) : wall.facing > 0 ? 0 : Math.PI;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh receiveShadow>
        <planeGeometry args={[length, height]} />
        <meshStandardMaterial color={wall.area.walls} roughness={0.95} />
      </mesh>
      {/* Skirting board */}
      <mesh position={[0, -height / 2 + 0.06, 0.006]}>
        <planeGeometry args={[length, 0.12]} />
        <meshStandardMaterial color="#1f1a15" roughness={0.7} />
      </mesh>
    </group>
  );
}

export function Room({ room }: { room: RoomDef }) {
  const quality = useQuality();
  const floor = useRef<THREE.Group>(null);
  const walls = useMemo(() => getWalls(room), [room]);

  useEffect(() => {
    registry.floor = floor.current;
    return () => {
      registry.floor = null;
    };
  }, []);

  return (
    <group>
      <GallerySpots lights={room.lights} />
      {quality.reflections && <Reflections />}
      {room.lights.map((light, i) => (
        <Light key={i} light={light} />
      ))}

      <group ref={floor}>
        {room.areas.map((area) => (
          <Floor key={area.id} area={area} />
        ))}
      </group>
      {room.areas.map((area) => (
        <Ceiling key={area.id} area={area} room={room} />
      ))}
      {walls.map((wall, i) => (
        <Wall key={i} wall={wall} height={room.height} />
      ))}

      {room.objects.map((obj) => (
        <Interactable key={obj.id} obj={obj} />
      ))}
    </group>
  );
}

import { Environment, Lightformer } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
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
import { flickerAt, NeonMaterial, useMatch } from './shapes/glow';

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

/** True for pale colours: those areas get matte seams and plain walls instead of glowing ones. */
const isLight = (color: string) => {
  const c = new THREE.Color(color);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b > 0.5;
};

/**
 * Tiles with seams in the grid colour: the colour map, plus a lines-only map used as emissive.
 * On a dark floor the seams glow; on a pale floor they are plain grout lines.
 */
function useGridTextures(color: string, grid: string, repeatX: number, repeatZ: number) {
  return useMemo(() => {
    const light = isLight(color);
    const make = (base: string | null) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 128;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = base ?? '#000000';
      ctx.fillRect(0, 0, 128, 128);
      if (base) {
        // Faint inner square, so each tile reads as a panel.
        ctx.strokeStyle = light ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.035)';
        ctx.lineWidth = 2;
        ctx.strokeRect(14, 14, 100, 100);
      }
      ctx.fillStyle = grid;
      ctx.fillRect(0, 0, 128, 3);
      ctx.fillRect(0, 0, 3, 128);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeatX, repeatZ);
      texture.anisotropy = 8;
      return texture;
    };
    return { map: make(color), lines: make(null) };
  }, [color, grid, repeatX, repeatZ]);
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

/**
 * A room light. It stays mounted even when off (intensity 0): adding or removing lights
 * makes every material recompile. `states` can recolour it, dim it or make it flicker.
 * Spotlights are drawn by GallerySpots.
 */
function Light({ light, seed }: { light: LightDef; seed: number }) {
  const ref = useRef<THREE.Light>(null);
  const on = useGame((s) => check(light.when, s));
  const state = useMatch(light.states);
  const color = state?.color ?? light.color ?? '#ffffff';
  const intensity = on ? (state?.intensity ?? light.intensity) : 0;
  const flicker = on && !!state?.flicker;
  useFrame(({ clock }) => {
    if (ref.current) ref.current.intensity = flicker ? intensity * flickerAt(clock.elapsedTime, seed) : intensity;
  });
  switch (light.kind) {
    case 'ambient':
      return <ambientLight ref={ref as never} color={color} intensity={intensity} />;
    case 'hemisphere':
      return <hemisphereLight ref={ref as never} args={[color, light.groundColor ?? '#444444', intensity]} />;
    case 'point':
      return <pointLight ref={ref as never} position={light.position} color={color} intensity={intensity} decay={2} />;
    case 'spot':
      return null;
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

function GridFloor({ area, grid }: { area: AreaDef; grid: string }) {
  const [w, d] = areaSize(area);
  const [cx, cz] = areaCentre(area);
  const { map, lines } = useGridTextures(area.floor, grid, w / 1.5, d / 1.5);
  const light = isLight(area.floor);
  return (
    <mesh position={[cx, 0, cz]} rotation={[-Math.PI / 2, 0, 0]} userData={{ isFloor: true }}>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial
        map={map}
        emissive="#ffffff"
        emissiveMap={lines}
        emissiveIntensity={light ? 0 : 0.7}
        roughness={light ? 0.22 : 0.35}
        metalness={light ? 0.05 : 0.4}
      />
    </mesh>
  );
}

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

/** Neon strips at the foot and top of a wall, in the area's trim colour. */
function WallTrim({ trim, length, height, seed }: { trim: NonNullable<AreaDef['trim']>; length: number; height: number; seed: number }) {
  const state = useMatch(trim.states);
  const color = state?.color ?? trim.color;
  return (
    <>
      <mesh position={[0, -height / 2 + 0.09, 0.012]}>
        <boxGeometry args={[length, 0.035, 0.02]} />
        <NeonMaterial color={color} flicker={state?.flicker} seed={seed} />
      </mesh>
      <mesh position={[0, height / 2 - 0.25, 0.012]}>
        <boxGeometry args={[length, 0.025, 0.02]} />
        <NeonMaterial color={color} flicker={state?.flicker} seed={seed + 0.5} />
      </mesh>
    </>
  );
}

function Wall({ wall, height, seed }: { wall: WallSegment; height: number; seed: number }) {
  const length = wall.to - wall.from;
  const mid = (wall.from + wall.to) / 2;
  const position: [number, number, number] = wall.axis === 'x' ? [wall.at, height / 2, mid] : [mid, height / 2, wall.at];
  const rotationY = wall.axis === 'x' ? (wall.facing > 0 ? Math.PI / 2 : -Math.PI / 2) : wall.facing > 0 ? 0 : Math.PI;
  const trim = wall.area.trim;
  const light = isLight(wall.area.walls);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh receiveShadow>
        <planeGeometry args={[length, height]} />
        <meshStandardMaterial
          color={wall.area.walls}
          roughness={trim && !light ? 0.45 : light ? 0.7 : 0.95}
          metalness={trim && !light ? 0.3 : 0}
        />
      </mesh>
      {trim && light && (
        /* Pale plinth under the light strip, like a clean-room wall */
        <mesh position={[0, -height / 2 + 0.07, 0.006]}>
          <planeGeometry args={[length, 0.14]} />
          <meshStandardMaterial color="#c9d2d9" roughness={0.4} />
        </mesh>
      )}
      {trim ? (
        <WallTrim trim={trim} length={length} height={height} seed={seed} />
      ) : (
        /* Skirting board */
        <mesh position={[0, -height / 2 + 0.06, 0.006]}>
          <planeGeometry args={[length, 0.12]} />
          <meshStandardMaterial color="#1f1a15" roughness={0.7} />
        </mesh>
      )}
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
        <Light key={i} light={light} seed={i * 7.3} />
      ))}

      <group ref={floor}>
        {room.areas.map((area) =>
          area.grid ? <GridFloor key={area.id} area={area} grid={area.grid} /> : <Floor key={area.id} area={area} />,
        )}
      </group>
      {room.areas.map((area) => (
        <Ceiling key={area.id} area={area} room={room} />
      ))}
      {walls.map((wall, i) => (
        <Wall key={i} wall={wall} height={room.height} seed={i * 1.9} />
      ))}

      {room.objects.map((obj) => (
        <Interactable key={obj.id} obj={obj} />
      ))}
    </group>
  );
}

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { check } from '../engine/actions';
import { player } from '../engine/player';
import { useGame } from '../engine/store';
import type { LightDef } from '../engine/types';
import { useQuality } from './quality';

/**
 * Gallery spotlights, made cheap.
 *
 * Every real light is computed for every pixel on screen, so two dozen spotlights cost
 * about two thirds of the frame rate. Instead, each `spot` LightDef is drawn as:
 * - a fixture on the ceiling;
 * - a fake pool of light where its beam lands: a glowing disc on the floor, or a wash on
 *   the wall above a painting (picked from the beam's angle);
 * and only the few spots nearest the player get a real light, which fades in when it is
 * reassigned. The shader always sees the same number of spotlights, so moving around never recompiles it.
 */
// The number of real lights (POOL) comes from the graphics quality setting.
/** How often the nearest spots are re-chosen, in seconds. */
const RESELECT = 0.3;
/** Fade-in speed of a newly assigned real light (per second). */
const FADE = 3;
/** Brightness of the fake light, relative to a spot's intensity at the lit spot. */
const GLOW = 0.11;
const MAX_GLOW = 0.5;
/** How much the fake glow steps back while a real light lights the same place. */
const REAL_TAKES_OVER = 0.65;
/** A spot aimed higher than this lights a wall piece (painting, blackboard); lower, the floor. */
const WALL_TARGET_MIN_Y = 1.3;

interface Beam {
  light: LightDef;
  position: THREE.Vector3;
  target: THREE.Vector3;
  colour: THREE.Color;
  glow: number;
  /** Where and how the fake light is drawn. */
  decal: { kind: 'floor' | 'wall'; position: THREE.Vector3; rotation: THREE.Euler; size: [number, number] };
}

function makeGlowTexture(kind: 'floor' | 'wall') {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  // A round pool on the floor; on walls, a tall oval scallop, brightest near the ceiling
  // (the top edge is hidden in the ceiling). Both fade to nothing before the edges.
  if (kind === 'floor') ctx.translate(128, 128);
  else {
    ctx.translate(128, 40);
    ctx.scale(1, 1.7);
  }
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 125);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-128, -128, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

let glowTextures: Record<'floor' | 'wall', THREE.CanvasTexture> | null = null;
const getGlowTextures = () => (glowTextures ??= { floor: makeGlowTexture('floor'), wall: makeGlowTexture('wall') });

function toBeam(light: LightDef): Beam {
  const position = new THREE.Vector3(...(light.position ?? [0, 0, 0]));
  const target = new THREE.Vector3(...(light.target ?? [0, 0, 0]));
  const angle = light.angle ?? 0.4;
  const dir = target.clone().sub(position);
  const across = Math.hypot(dir.x, dir.z);
  const distance = dir.length();
  let decal: Beam['decal'];
  if (target.y <= WALL_TARGET_MIN_Y || across < 1e-3) {
    // Aimed at the floor or at something standing on it: a pool where the beam meets the floor.
    const hit = position.clone().addScaledVector(dir, position.y / -dir.y);
    const r = position.distanceTo(hit) * Math.tan(angle) * 1.25;
    decal = { kind: 'floor', position: new THREE.Vector3(hit.x, 0.004, hit.z), rotation: new THREE.Euler(-Math.PI / 2, 0, 0), size: [r * 2, r * 2] };
  } else {
    // Aimed high (a picture light): a wash on the wall just behind the target.
    const n = new THREE.Vector3(-dir.x, 0, -dir.z).normalize();
    const half = distance * Math.tan(angle) * 1.3;
    const bottom = target.y - half;
    const top = position.y + 0.1;
    const at = target.clone().addScaledVector(n, -0.035);
    decal = {
      kind: 'wall',
      position: new THREE.Vector3(at.x, (bottom + top) / 2, at.z),
      rotation: new THREE.Euler(0, Math.atan2(n.x, n.z), 0),
      size: [half * 2, top - bottom],
    };
  }
  return {
    light,
    position,
    target,
    colour: new THREE.Color(light.color ?? '#ffffff'),
    // Walls face the viewer more squarely than floors, so the same glow reads stronger there.
    glow: Math.min(MAX_GLOW, (light.intensity / (distance * distance)) * GLOW * (decal.kind === 'wall' ? 0.7 : 1)),
    decal,
  };
}

function Fixture({ beam }: { beam: Beam }) {
  return (
    <group position={[beam.position.x, beam.position.y + 0.05, beam.position.z]}>
      <mesh>
        <cylinderGeometry args={[0.06, 0.07, 0.14, 20]} />
        <meshStandardMaterial color="#1c1a18" roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh position={[0, -0.071, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.055, 20]} />
        <meshBasicMaterial color={beam.colour} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function GallerySpots({ lights }: { lights: LightDef[] }) {
  const POOL = useQuality().realSpots;
  const all = useMemo(() => lights.filter((l) => l.kind === 'spot'), [lights]);
  // Which spots are on, as a string so the selector result is stable.
  const onKey = useGame((s) => all.map((l) => (check(l.when, s) ? '1' : '0')).join(''));
  const beams = useMemo(() => all.filter((_, i) => onKey[i] === '1').map(toBeam), [all, onKey]);
  const textures = getGlowTextures();

  const decals = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const real = useRef<(THREE.SpotLight | null)[]>([]);
  const targets = useMemo(() => Array.from({ length: POOL }, () => new THREE.Object3D()), [POOL]);
  const slots = useRef(Array.from({ length: POOL }, () => ({ beam: -1, fade: 0 })));
  const sinceSelect = useRef(RESELECT);

  // The list of spots changed (a light switched on or off): re-choose from scratch.
  useEffect(() => {
    for (const slot of slots.current) {
      slot.beam = -1;
      slot.fade = 0;
    }
    sinceSelect.current = RESELECT;
  }, [beams]);

  useFrame((_, dt) => {
    // Re-choose the nearest spots now and then.
    sinceSelect.current += dt;
    if (sinceSelect.current >= RESELECT) {
      sinceSelect.current = 0;
      const nearest = beams
        .map((b, i) => ({ i, d: Math.hypot(b.target.x - player.x, b.target.z - player.z) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, POOL)
        .map((e) => e.i);
      const kept = new Set(slots.current.map((s) => s.beam).filter((i) => nearest.includes(i)));
      const incoming = nearest.filter((i) => !kept.has(i));
      slots.current.forEach((slot, k) => {
        if (kept.has(slot.beam)) return;
        slot.beam = incoming.shift() ?? -1;
        slot.fade = 0;
        const light = real.current[k];
        const beam = beams[slot.beam];
        if (!light || !beam) return;
        light.position.copy(beam.position);
        targets[k].position.copy(beam.target);
        targets[k].updateMatrixWorld();
        light.color.copy(beam.colour);
        light.angle = beam.light.angle ?? 0.4;
        light.penumbra = beam.light.penumbra ?? 0.6;
      });
    }

    const realShare = new Map<number, number>();
    slots.current.forEach((slot, k) => {
      const light = real.current[k];
      if (!light) return;
      const beam = beams[slot.beam];
      if (!beam) {
        light.intensity = 0;
        return;
      }
      slot.fade = Math.min(1, slot.fade + dt * FADE);
      light.intensity = beam.light.intensity * slot.fade;
      realShare.set(slot.beam, slot.fade);
    });
    beams.forEach((beam, i) => {
      const material = decals.current[i];
      if (material) material.opacity = beam.glow * (1 - REAL_TAKES_OVER * (realShare.get(i) ?? 0));
    });
  });

  return (
    <group>
      {beams.map((beam, i) => (
        <group key={i}>
          <Fixture beam={beam} />
          <mesh position={beam.decal.position} rotation={beam.decal.rotation} renderOrder={1}>
            <planeGeometry args={beam.decal.size} />
            <meshBasicMaterial
              ref={(m) => {
                decals.current[i] = m;
              }}
              map={textures[beam.decal.kind]}
              color={beam.colour}
              transparent
              opacity={beam.glow}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
      {targets.map((target, k) => (
        <group key={k}>
          <primitive object={target} />
          <spotLight
            ref={(l) => {
              real.current[k] = l;
            }}
            target={target}
            intensity={0}
            decay={2}
          />
        </group>
      ))}
    </group>
  );
}

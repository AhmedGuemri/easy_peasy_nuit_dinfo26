import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { findObject, narrationLines } from '../content';
import { blocked, roomColliders, type Box } from '../engine/collision';
import { bubble, deskSeat, KAIRO_FOLLOW_Y, kairoPosition, MOOD_COLOR, type KairoMood } from '../engine/kairo';
import { player } from '../engine/player';
import { useGame, type GameState } from '../engine/store';
import type { RoomDef } from '../engine/types';
import { getWalls } from '../engine/walls';
import { getBlobTexture } from './shapes/Pedestal';

/** Kairo's size: the hourglass is modelled about 0.6 m tall, then scaled down. */
const SCALE = 0.62;
/** Follow position, relative to the player: ahead and a little to the right. */
const FOLLOW_SPOTS: [ahead: number, right: number][] = [
  [2.1, 1.0],
  [1.4, 0.8],
  [0.3, 0.9],
  [0.3, -0.9],
];
/** Kairo stops guiding when the player is further than this from the exhibit. */
const GUIDE_RANGE = 8;
const GUIDE_Y = 1.75;
/** How far to the side of a guided-to exhibit Kairo hovers. */
const GUIDE_SIDE = 0.8;
/** Kairo never comes closer than this to the player's eyes. */
const PERSONAL_SPACE = 0.9;
/** How fast Kairo circles round the player when it has to (radians per second). */
const ORBIT_SPEED = 3.5;
/** Gap between Kairo and the bottom of its speech bubble, in pixels. */
const BUBBLE_GAP = 22;
const SCREEN_MARGIN = 16;
/** Gap between Kairo and the bubble when the bubble sits beside it. */
const SIDE_GAP = 48;
/** Where the bubble docks when Kairo is off screen: this far above the bottom edge. */
const DOCK_BOTTOM = 56;

const noRaycast = () => null;

const wallBoxes = (room: RoomDef): Box[] =>
  getWalls(room).map((w) =>
    w.axis === 'x' ? { minX: w.at, maxX: w.at, minZ: w.from, maxZ: w.to } : { minX: w.from, maxX: w.to, minZ: w.at, maxZ: w.at },
  );

/** Can Kairo get from (ax, az) to (bx, bz) in a straight line without going through a wall? */
function clearPath(room: RoomDef, walls: Box[], ax: number, az: number, bx: number, bz: number) {
  const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (blocked(ax + (bx - ax) * t, az + (bz - az) * t, room, walls)) return false;
  }
  return true;
}

function moodOf(s: GameState): KairoMood {
  return s.kairoMood ?? (s.speech ? narrationLines[s.speech.id]?.mood : undefined) ?? 'idle';
}

/**
 * Kairo, the museum's guide and narrator: a floating hourglass with a screen face. It follows
 * the player, flies to an exhibit while talking about it, sits behind its desk during an
 * interrogation, and keeps its speech bubble next to it on screen. It is not clickable.
 */
export function Kairo({ room }: { room: RoomDef }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const epoch = useGame((s) => s.epoch);

  const body = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const eyes = useRef<THREE.Mesh[]>([]);
  const mouth = useRef<THREE.Mesh>(null);

  const materials = useMemo(
    () => ({
      brass: new THREE.MeshStandardMaterial({ color: '#d4a857', metalness: 0.75, roughness: 0.3 }),
      glass: new THREE.MeshStandardMaterial({ color: '#eaf1ed', transparent: true, opacity: 0.22, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
      sand: new THREE.MeshStandardMaterial({ color: '#f5a524', emissive: '#f5a524', emissiveIntensity: 0.5 }),
      screen: new THREE.MeshStandardMaterial({ color: '#0c1110', roughness: 0.3 }),
      face: new THREE.MeshBasicMaterial({ color: MOOD_COLOR.idle }),
    }),
    [],
  );
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);

  const state = useRef({
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
    baseY: KAIRO_FOLLOW_Y,
    snap: true,
    colliders: null as { room: RoomDef; flags: unknown; boxes: Box[] } | null,
    blinkIn: 3,
    // Speech bubble, on screen
    bubbleEl: null as HTMLElement | null,
    bx: 0,
    by: 0,
  });
  const walls = useMemo(() => wallBoxes(room), [room]);
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), colour: new THREE.Color() }), []);

  // A new game or a loaded save: appear next to the player instead of flying across the hall.
  useEffect(() => {
    state.current.snap = true;
  }, [epoch, room]);

  useFrame(({ clock }, rawDelta) => {
    const g = body.current;
    if (!g) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    const k = state.current;
    const s = useGame.getState();

    if (k.colliders?.flags !== s.flags || k.colliders.room !== room) k.colliders = { room, flags: s.flags, boxes: roomColliders(room, s) };
    const boxes = k.colliders.boxes;

    /* ----- Where to be ----- */
    let speed = 2.4;
    let placed = false;
    const desk = s.interrogation ? findObject(room.id, s.interrogation) : undefined;
    const guided = !desk && s.speech?.at ? findObject(room.id, s.speech.at) : undefined;
    if (desk) {
      k.target.set(...deskSeat(desk.position, player.x, player.z));
      speed = 2;
      placed = true;
    } else if (guided) {
      const [ox, oy, oz] = guided.position;
      let dx = player.x - ox;
      let dz = player.z - oz;
      const d = Math.hypot(dx, dz);
      if (d < GUIDE_RANGE) {
        if (d > 0.01) {
          dx /= d;
          dz /= d;
        } else {
          dx = 0;
          dz = 1;
        }
        // Beside the exhibit (to the player's right if there is room), a little towards the
        // player: both stay in view, and Kairo is never in between.
        const rightX = Math.cos(player.yaw);
        const rightZ = -Math.sin(player.yaw);
        const first = -dz * rightX + dx * rightZ >= 0 ? 1 : -1;
        const y = Math.max(GUIDE_Y, oy + 0.7);
        for (const [side, toward] of [
          [first, 0.25],
          [-first, 0.25],
          [0, 0.9],
        ]) {
          const x = ox - dz * side * GUIDE_SIDE + dx * toward;
          const z = oz + dx * side * GUIDE_SIDE + dz * toward;
          if (!blocked(x, z, room, walls)) {
            k.target.set(x, y, z);
            placed = true;
            break;
          }
        }
        speed = 1.6;
      }
    }
    if (!placed) {
      const fx = -Math.sin(player.yaw);
      const fz = -Math.cos(player.yaw);
      const rx = Math.cos(player.yaw);
      const rz = -Math.sin(player.yaw);
      for (const [ahead, right] of FOLLOW_SPOTS) {
        const x = player.x + fx * ahead + rx * right;
        const z = player.z + fz * ahead + rz * right;
        if (!blocked(x, z, room, boxes) && clearPath(room, walls, player.x, player.z, x, z)) {
          k.target.set(x, KAIRO_FOLLOW_Y, z);
          break;
        }
      }
      // Nowhere free (in a corner, facing the wall): stay where it was.
    }

    /* ----- Fly there, bobbing gently ----- */
    if (k.snap || k.pos.distanceToSquared(k.target) > 30 * 30) {
      k.pos.copy(k.target);
      k.baseY = k.target.y;
      k.snap = false;
    } else {
      const f = Math.min(1, dt * speed);
      k.pos.x += (k.target.x - k.pos.x) * f;
      k.pos.z += (k.target.z - k.pos.z) * f;
      k.baseY += (k.target.y - k.baseY) * f;
    }
    // Keep out of the player's face: when the way to the target crosses the player (they turned
    // around, or walked into Kairo), go round them instead of through them.
    const ax = k.pos.x - player.x;
    const az = k.pos.z - player.z;
    const away = Math.hypot(ax, az);
    if (away < PERSONAL_SPACE) {
      let angle = away > 1e-3 ? Math.atan2(az, ax) : Math.atan2(-Math.cos(player.yaw), -Math.sin(player.yaw));
      const goal = Math.atan2(k.target.z - player.z, k.target.x - player.x);
      const turn = Math.atan2(Math.sin(goal - angle), Math.cos(goal - angle));
      angle += Math.max(-ORBIT_SPEED * dt, Math.min(ORBIT_SPEED * dt, turn));
      const x = player.x + Math.cos(angle) * PERSONAL_SPACE;
      const z = player.z + Math.sin(angle) * PERSONAL_SPACE;
      if (!blocked(x, z, room, walls)) {
        k.pos.x = x;
        k.pos.z = z;
      }
    }
    k.pos.y = k.baseY + Math.sin(t * 2.2) * 0.05;
    g.position.copy(k.pos);
    Object.assign(kairoPosition, { x: k.pos.x, y: k.pos.y, z: k.pos.z });
    g.lookAt(camera.position.x, k.pos.y, camera.position.z);
    if (shadow.current) {
      shadow.current.position.set(k.pos.x, 0.015, k.pos.z);
      // Fainter the higher Kairo floats.
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = 0.32 / Math.max(1, k.pos.y);
    }

    /* ----- Face: mood colour, blinking, talking ----- */
    materials.face.color.lerp(tmp.colour.set(MOOD_COLOR[moodOf(s)]), Math.min(1, dt * 5));
    k.blinkIn -= dt;
    if (k.blinkIn < -0.12) k.blinkIn = 2.5 + Math.random() * 3;
    const eyeY = k.blinkIn < 0 ? 0.15 : 1;
    for (const e of eyes.current) e.scale.y = eyeY;
    const talking = !!s.subtitle && s.phase === 'playing' && !s.interrogation;
    if (mouth.current) mouth.current.scale.y = talking ? 1 + 2.2 * Math.abs(Math.sin(t * 11)) * Math.abs(Math.sin(t * 3.7 + 1)) : 1;

    /* ----- Speech bubble: next to Kairo on screen, or docked at the bottom when Kairo is out of view ----- */
    const el = bubble.el;
    if (!el) {
      k.bubbleEl = null;
      return;
    }
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    camera.updateMatrixWorld();
    const p = tmp.v.set(k.pos.x, k.pos.y + 0.16, k.pos.z).project(camera);
    const onScreen = p.z > -1 && p.z < 1 && Math.abs(p.x) < 0.98 && Math.abs(p.y) < 0.98;
    const sx = ((p.x + 1) / 2) * size.width;
    const sy = ((1 - p.y) / 2) * size.height;
    const clampX = (v: number) => Math.min(Math.max(v, SCREEN_MARGIN), size.width - w - SCREEN_MARGIN);
    const clampY = (v: number) => Math.min(Math.max(v, SCREEN_MARGIN), size.height - h - SCREEN_MARGIN);
    let x: number;
    let y: number;
    if (onScreen && sy - h - BUBBLE_GAP >= SCREEN_MARGIN) {
      // Above Kairo.
      x = clampX(sx - w / 2);
      y = sy - h - BUBBLE_GAP;
    } else if (onScreen) {
      // No room above (Kairo high on screen): beside it, towards the middle of the screen.
      x = clampX(sx > size.width / 2 ? sx - w - SIDE_GAP : sx + SIDE_GAP);
      y = clampY(sy - h / 2);
    } else {
      x = (size.width - w) / 2;
      y = size.height - h - DOCK_BOTTOM;
    }
    if (k.bubbleEl !== el) {
      // A new bubble: put it in place at once, then show it.
      k.bubbleEl = el;
      k.bx = x;
      k.by = y;
      el.style.opacity = '1';
    } else {
      const f = 1 - Math.exp(-dt * 14);
      k.bx += (x - k.bx) * f;
      k.by += (y - k.by) * f;
    }
    el.style.transform = `translate3d(${k.bx.toFixed(1)}px, ${k.by.toFixed(1)}px, 0)`;
    const tail = bubble.tail;
    if (tail) {
      // The tail points down at Kairo when Kairo is below the bubble.
      const pointing = onScreen && sy > k.by + h;
      tail.style.display = pointing ? 'block' : 'none';
      if (pointing) tail.style.left = `${Math.min(Math.max(sx - k.bx, 22), w - 22).toFixed(1)}px`;
    }
  });

  return (
    <>
      <group ref={body} scale={SCALE}>
        {/* Glass bulbs (open cones, tips meeting at the waist) */}
        <mesh position={[0, 0.1, 0]} rotation={[Math.PI, 0, 0]} material={materials.glass} raycast={noRaycast}>
          <coneGeometry args={[0.16, 0.2, 24, 1, true]} />
        </mesh>
        <mesh position={[0, -0.1, 0]} material={materials.glass} raycast={noRaycast}>
          <coneGeometry args={[0.16, 0.2, 24, 1, true]} />
        </mesh>
        {/* Sand: what is left on top, and the pile below */}
        <mesh position={[0, 0.09, 0]} rotation={[Math.PI, 0, 0]} material={materials.sand} raycast={noRaycast}>
          <coneGeometry args={[0.1, 0.12, 20]} />
        </mesh>
        <mesh position={[0, -0.16, 0]} material={materials.sand} raycast={noRaycast}>
          <coneGeometry args={[0.13, 0.08, 20]} />
        </mesh>
        {/* Brass caps */}
        <mesh position={[0, 0.21, 0]} material={materials.brass} raycast={noRaycast}>
          <cylinderGeometry args={[0.18, 0.18, 0.025, 24]} />
        </mesh>
        <mesh position={[0, -0.21, 0]} material={materials.brass} raycast={noRaycast}>
          <cylinderGeometry args={[0.18, 0.18, 0.025, 24]} />
        </mesh>
        {/* Screen band around the waist, with the face on its front */}
        <mesh material={materials.screen} raycast={noRaycast}>
          <cylinderGeometry args={[0.13, 0.13, 0.07, 32]} />
        </mesh>
        {[-0.04, 0.04].map((x, i) => (
          <mesh
            key={x}
            ref={(m) => {
              if (m) eyes.current[i] = m;
            }}
            position={[x, 0.008, 0.125]}
            material={materials.face}
            raycast={noRaycast}
          >
            <sphereGeometry args={[0.018, 10, 8]} />
          </mesh>
        ))}
        <mesh ref={mouth} position={[0, -0.022, 0.129]} material={materials.face} raycast={noRaycast}>
          <boxGeometry args={[0.036, 0.006, 0.006]} />
        </mesh>
        {/* Antenna */}
        <mesh position={[0, 0.26, 0]} material={materials.brass} raycast={noRaycast}>
          <cylinderGeometry args={[0.006, 0.006, 0.08, 6]} />
        </mesh>
        <mesh position={[0, 0.3, 0]} material={materials.sand} raycast={noRaycast}>
          <sphereGeometry args={[0.018, 10, 8]} />
        </mesh>
      </group>
      {/* Soft shadow on the floor */}
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast} renderOrder={1}>
        <planeGeometry args={[0.34, 0.34]} />
        <meshBasicMaterial map={getBlobTexture()} color="#000000" transparent opacity={0.22} depthWrite={false} />
      </mesh>
    </>
  );
}

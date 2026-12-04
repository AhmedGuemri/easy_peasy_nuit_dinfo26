import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { findObject } from '../content';
import { check, inspect, interactWith, runActions } from '../engine/actions';
import { blocked, roomColliders, type Box } from '../engine/collision';
import { deskSeat } from '../engine/kairo';
import { areaAt } from '../engine/walls';
import { player, registry } from '../engine/player';
import { isLocked, requestLock, setLockElement } from '../engine/pointerLock';
import { overlayOpen, useGame } from '../engine/store';
import type { RoomDef } from '../engine/types';

const EYE_HEIGHT = 1.65;
const REACH = 3;
const WALK_SPEED = 3;
const RUN_SPEED = 5;
const GLIDE_SPEED = 2.8;
const MAX_PITCH = 1.45;
const DRAG_THRESHOLD = 5;

type Pick = { kind: 'object'; id: string; point: THREE.Vector3; distance: number } | { kind: 'floor'; point: THREE.Vector3 };

const canAct = () => {
  const s = useGame.getState();
  return s.phase === 'playing' && !overlayOpen(s);
};

/** Typing in a text field (the interrogation): game keys must not fire. */
const typing = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null;
  return !!el && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' || el.isContentEditable);
};

/** Shortest signed angle from `from` to `to`. */
const angleTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

const clampPitch = (p: number) => Math.max(-MAX_PITCH, Math.min(MAX_PITCH, p));

/** First-person camera plus both control schemes, trigger zones and position saving. */
export function Player({ room }: { room: RoomDef }) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const moveTarget = useGame((s) => s.moveTarget);
  const epoch = useGame((s) => s.epoch);

  const keys = useRef(new Set<string>());
  const pointer = useRef({ x: 0, y: 0, inside: false, down: false, moved: 0 });
  const activeTriggers = useRef(new Set<string>());
  const saveClock = useRef(0);
  const lastUnlock = useRef(0);
  const colliders = useRef<{ room: RoomDef; flags: unknown; boxes: Box[] } | null>(null);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);

  useEffect(() => {
    activeTriggers.current.clear();
    keys.current.clear();
  }, [epoch]);

  // Arriving in another room: its trigger zones start fresh (you may spawn inside one).
  useEffect(() => {
    activeTriggers.current.clear();
  }, [room]);

  /** What is under the given screen point (in normalised device coordinates)? */
  const pick = (x: number, y: number, withFloor: boolean): Pick | null => {
    ndc.set(x, y);
    raycaster.setFromCamera(ndc, camera);
    const targets = [...registry.objects.values()];
    if (withFloor && registry.floor) targets.push(registry.floor);
    const hit = raycaster.intersectObjects(targets, true)[0];
    if (!hit) return null;
    if (hit.object.userData.isFloor) return { kind: 'floor', point: hit.point };
    for (let o: THREE.Object3D | null = hit.object; o; o = o.parent) {
      const id = o.userData.objectId as string | undefined;
      if (id) return { kind: 'object', id, point: hit.point, distance: hit.distance };
    }
    return null;
  };

  useEffect(() => {
    const el = gl.domElement;
    const ptr = pointer.current;
    setLockElement(el);
    camera.rotation.order = 'YXZ';

    const setPointer = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (typing(e) && e.code !== 'Escape') return;
      const s = useGame.getState();
      if (e.code === 'Escape') {
        if (s.interrogation) s.closeInterrogation();
        else if (s.inspecting) s.closeInspect();
        else if (s.panel) s.closePanel();
        else if (s.menu) useGame.setState({ menu: null });
        else if (s.phase === 'playing') s.pause();
        // Leaving pointer lock with Esc already paused the game; do not undo it at once.
        else if (s.phase === 'paused' && performance.now() - lastUnlock.current > 300) s.resume();
        return;
      }
      if (e.repeat) return;
      if (e.code === 'KeyE') {
        if (s.panel) s.closePanel();
        else if (canAct() && s.hovered) interactWith(s.hovered);
      } else if (e.code === 'KeyF') {
        if (s.inspecting) s.closeInspect();
        else if (canAct() && s.hovered) inspect(s.hovered);
      }
      keys.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => keys.current.delete(e.code);
    const onBlur = () => keys.current.clear();

    const onLockChange = () => {
      const locked = isLocked();
      const s = useGame.getState();
      useGame.setState({ locked });
      if (!locked) {
        lastUnlock.current = performance.now();
        keys.current.clear();
        if (s.mode === 'keyboard' && canAct()) s.pause();
      }
    };

    // Keyboard mode: mouse look while the pointer is locked.
    const onMouseMove = (e: MouseEvent) => {
      if (!isLocked() || !canAct()) return;
      player.yaw -= e.movementX * 0.0022;
      player.pitch = clampPitch(player.pitch - e.movementY * 0.0022);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const s = useGame.getState();
      if (s.mode === 'keyboard') {
        if (!canAct()) return;
        if (!isLocked()) requestLock();
        else if (s.hovered) interactWith(s.hovered);
        return;
      }
      if (s.menu) useGame.setState({ menu: null });
      ptr.down = true;
      ptr.moved = 0;
      el.setPointerCapture(e.pointerId);
    };

    // Click mode: drag to look around.
    const onPointerMove = (e: PointerEvent) => {
      setPointer(e);
      ptr.inside = true;
      if (!ptr.down || useGame.getState().mode !== 'click' || !canAct()) return;
      ptr.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
      if (ptr.moved > DRAG_THRESHOLD) {
        player.yaw += e.movementX * 0.004;
        player.pitch = clampPitch(player.pitch + e.movementY * 0.004);
      }
    };

    // Click mode: a press without a drag is a click on the floor or on an object.
    const onPointerUp = (e: PointerEvent) => {
      if (!ptr.down) return;
      ptr.down = false;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      if (ptr.moved > DRAG_THRESHOLD || useGame.getState().mode !== 'click' || !canAct()) return;
      setPointer(e);
      const hit = pick(ptr.x, ptr.y, true);
      if (!hit) return;
      if (hit.kind === 'floor') {
        // Clicks next to a wall still work: the glide stops where the wall blocks it.
        useGame.setState({ moveTarget: { x: hit.point.x, z: hit.point.z, stopAt: 0.05 } });
      } else if (Math.hypot(hit.point.x - player.x, hit.point.z - player.z) <= REACH) {
        useGame.setState({ menu: { objectId: hit.id, x: e.clientX, y: e.clientY }, moveTarget: null });
      } else {
        // Too far to reach: walk up to it first.
        useGame.setState({ moveTarget: { x: hit.point.x, z: hit.point.z, stopAt: REACH * 0.6 } });
      }
    };
    const onPointerLeave = () => {
      ptr.inside = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('pointerlockchange', onLockChange);
    document.addEventListener('mousemove', onMouseMove);
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointerleave', onPointerLeave);
    return () => {
      setLockElement(null);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('mousemove', onMouseMove);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointerleave', onPointerLeave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, camera, room]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const s = useGame.getState();
    // Just moved to another room: wait for React to hand us the new room before moving or firing triggers.
    if (room.id !== s.roomId) return;
    const acting = canAct();

    if (colliders.current?.flags !== s.flags || colliders.current.room !== room) {
      colliders.current = { room, flags: s.flags, boxes: roomColliders(room, s) };
    }
    const boxes = colliders.current.boxes;

    /* ----- Movement ----- */
    if (acting && s.mode === 'keyboard') {
      const k = keys.current;
      const forward = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
      const strafe = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
      if (forward || strafe) {
        const speed = (k.has('ShiftLeft') || k.has('ShiftRight') ? RUN_SPEED : WALK_SPEED) / Math.hypot(forward, strafe);
        const sin = Math.sin(player.yaw);
        const cos = Math.cos(player.yaw);
        const dx = (-sin * forward + cos * strafe) * speed * dt;
        const dz = (-cos * forward - sin * strafe) * speed * dt;
        // Axis by axis, so the player slides along walls instead of sticking.
        if (!blocked(player.x + dx, player.z, room, boxes)) player.x += dx;
        if (!blocked(player.x, player.z + dz, room, boxes)) player.z += dz;
      }
    } else if (acting && s.mode === 'click' && s.moveTarget) {
      const t = s.moveTarget;
      const dx = t.x - player.x;
      const dz = t.z - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= t.stopAt) {
        useGame.setState({ moveTarget: null });
      } else {
        const step = Math.min(GLIDE_SPEED * dt, dist);
        const nx = player.x + (dx / dist) * step;
        const nz = player.z + (dz / dist) * step;
        // Straight-line glide: stop at the first obstacle.
        if (blocked(nx, nz, room, boxes)) useGame.setState({ moveTarget: null });
        else {
          player.x = nx;
          player.z = nz;
        }
      }
    }

    /* ----- Interrogation: turn to face Kairo behind its desk ----- */
    if (s.interrogation && s.phase === 'playing') {
      const desk = findObject(room.id, s.interrogation);
      if (desk) {
        const [kx, ky, kz] = deskSeat(desk.position, player.x, player.z);
        const dx = kx - player.x;
        const dz = kz - player.z;
        const f = 1 - Math.exp(-dt * 4);
        player.yaw += angleTo(player.yaw, Math.atan2(-dx, -dz)) * f;
        player.pitch += (clampPitch(Math.atan2(ky - EYE_HEIGHT, Math.hypot(dx, dz))) - player.pitch) * f;
      }
    }

    camera.position.set(player.x, EYE_HEIGHT, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0);

    /* ----- What is the player pointing at? ----- */
    let hovered: string | null = null;
    if (acting && !s.menu) {
      if (s.mode === 'keyboard') {
        if (s.locked) {
          const hit = pick(0, 0, false);
          if (hit?.kind === 'object' && hit.distance <= REACH) hovered = hit.id;
        }
      } else if (pointer.current.inside && !(pointer.current.down && pointer.current.moved > DRAG_THRESHOLD)) {
        const hit = pick(pointer.current.x, pointer.current.y, false);
        if (hit?.kind === 'object') hovered = hit.id;
      }
    } else if (s.menu) {
      hovered = s.menu.objectId;
    }
    if (hovered !== s.hovered) useGame.setState({ hovered });
    const cursor = s.mode === 'click' && s.phase === 'playing' ? (hovered ? 'pointer' : 'grab') : 'default';
    if (gl.domElement.style.cursor !== cursor) gl.domElement.style.cursor = cursor;

    if (s.phase !== 'playing') return;

    /* ----- Current area: on-screen name, and its narration on first entry ----- */
    const area = areaAt(room, player.x, player.z);
    if ((area?.id ?? null) !== s.areaId) {
      useGame.setState({ areaId: area?.id ?? null });
      const key = `area:${area?.id}`;
      const fired = useGame.getState().firedTriggers;
      if (area?.onEnter && !fired.includes(key)) {
        useGame.setState({ firedTriggers: [...fired, key] });
        runActions(area.onEnter);
      }
    }

    /* ----- Trigger zones (fire when the player enters) ----- */
    for (const trigger of room.triggers) {
      const inside =
        player.x >= trigger.min[0] && player.x <= trigger.max[0] && player.z >= trigger.min[1] && player.z <= trigger.max[1];
      const active = inside && check(trigger.when, s);
      const wasActive = activeTriggers.current.has(trigger.id);
      if (active && !wasActive) {
        activeTriggers.current.add(trigger.id);
        const once = trigger.once ?? true;
        const fired = useGame.getState().firedTriggers;
        if (once && fired.includes(trigger.id)) continue;
        if (once) useGame.setState({ firedTriggers: [...fired, trigger.id] });
        runActions(trigger.actions);
      } else if (!active && wasActive) {
        activeTriggers.current.delete(trigger.id);
      }
    }

    /* ----- Save the position once a second ----- */
    saveClock.current += dt;
    if (saveClock.current >= 1 && useGame.getState().phase === 'playing') {
      saveClock.current = 0;
      const p = useGame.getState().pose;
      if (!p || p.x !== player.x || p.z !== player.z || p.yaw !== player.yaw || p.pitch !== player.pitch) {
        useGame.setState({ pose: { ...player } });
      }
    }
  });

  return moveTarget ? (
    <mesh position={[moveTarget.x, 0.02, moveTarget.z]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.16, 0.24, 40]} />
      <meshBasicMaterial color="#d9a45b" transparent opacity={0.9} />
    </mesh>
  ) : null;
}

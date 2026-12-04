import { useFrame, useThree } from '@react-three/fiber';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { check } from '../../engine/actions';
import { getListener, getNoiseBuffer } from '../../engine/audio';
import { useGame } from '../../engine/store';
import type { ShapeDef } from '../../engine/types';
import { InspectContext } from './inspectContext';
import { SurfaceMaterial } from './Surface';

type TvShape = Extract<ShapeDef, { kind: 'tv' }>;
type Status = 'none' | 'loading' | 'ok' | 'missing';

/* ---------- Dimensions (metres; origin on the floor, screen facing +Z) ---------- */
const LEG_H = 0.42;
const BODY: [number, number, number] = [0.66, 0.52, 0.48];
const BODY_Y = LEG_H + BODY[1] / 2;
const FRONT = BODY[2] / 2;
const SCREEN = { x: -0.07, y: BODY_Y, w: 0.42, h: 0.315 };
const WOOD = '#6b4528';

/* ---------- One <video> per file, shared by the room and the inspect view ---------- */
interface VideoEntry {
  video: HTMLVideoElement;
  texture: THREE.VideoTexture;
  status: Status;
  source?: MediaElementAudioSourceNode;
}
const videos = new Map<string, VideoEntry>();

function getVideo(src: string): VideoEntry {
  const existing = videos.get(src);
  if (existing) return existing;
  const video = document.createElement('video');
  video.crossOrigin = 'anonymous';
  video.loop = true;
  video.playsInline = true;
  video.preload = 'auto';
  const texture = new THREE.VideoTexture(video);
  texture.colorSpace = THREE.SRGBColorSpace;
  const entry: VideoEntry = { video, texture, status: 'loading' };
  video.addEventListener('loadeddata', () => (entry.status = 'ok'));
  video.addEventListener('error', () => (entry.status = 'missing'));
  video.src = import.meta.env.BASE_URL + src;
  video.load();
  videos.set(src, entry);
  return entry;
}

/** A media element can be routed into Web Audio only once, so the node is kept with the video. */
function mediaSource(entry: VideoEntry, ctx: AudioContext) {
  entry.source ??= ctx.createMediaElementSource(entry.video);
  return entry.source;
}

function useVideoStatus(entry: VideoEntry | null): Status {
  const [status, setStatus] = useState<Status>(entry?.status ?? 'none');
  useEffect(() => {
    if (!entry) return setStatus('none');
    const update = () => setStatus(entry.status);
    update();
    entry.video.addEventListener('loadeddata', update);
    entry.video.addEventListener('error', update);
    return () => {
      entry.video.removeEventListener('loadeddata', update);
      entry.video.removeEventListener('error', update);
    };
  }, [entry]);
  return status;
}

/* ---------- Static shown when the TV is on but has no video yet ---------- */
let noise: { texture: THREE.CanvasTexture; ctx: CanvasRenderingContext2D; image: ImageData; last: number } | null = null;

function getNoise() {
  if (noise) return noise;
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 120;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  noise = { texture, ctx, image: ctx.createImageData(160, 120), last: -1 };
  return noise;
}

function updateNoise(time: number) {
  const n = getNoise();
  if (time - n.last < 1 / 30) return;
  n.last = time;
  const { data, width, height } = n.image;
  const band = (time * 40) % height;
  for (let y = 0; y < height; y++) {
    const boost = Math.abs(y - band) < 6 ? 50 : 0;
    for (let x = 0; x < width; x++) {
      const v = Math.min(255, Math.random() * 200 + 25 + boost);
      const i = (y * width + x) * 4;
      data[i] = v * 0.92;
      data[i + 1] = v;
      data[i + 2] = v * 1.05;
      data[i + 3] = 255;
    }
  }
  n.ctx.putImageData(n.image, 0, 0);
  n.texture.needsUpdate = true;
}

/* ---------- The TV ---------- */
export function OldTv({ shape, highlight }: { shape: TvShape; highlight?: boolean }) {
  const inInspect = useContext(InspectContext);
  const on = useGame((s) => check(shape.on, s));
  const running = useGame((s) => s.phase === 'playing');
  const camera = useThree((s) => s.camera);
  const entry = useMemo(() => (shape.video ? getVideo(shape.video) : null), [shape.video]);
  const status = useVideoStatus(entry);
  const speaker = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const volume = shape.volume ?? 0.8;
  const showVideo = on && status === 'ok' && !!entry;

  // Picture and sound in the room. The sound is positional: it comes from the set
  // and gets louder as the player walks closer.
  useEffect(() => {
    const group = speaker.current;
    if (inInspect || !on || !running || status === 'loading' || !group) return;
    const listener = getListener(camera);
    void listener.context.resume();
    const audio = new THREE.PositionalAudio(listener);
    audio.setDistanceModel('inverse');
    audio.setRefDistance(1.2);
    audio.setRolloffFactor(1.6);
    group.add(audio);

    let stop: () => void;
    if (status === 'ok' && entry) {
      audio.setNodeSource(mediaSource(entry, listener.context) as unknown as AudioBufferSourceNode);
      audio.setVolume(volume);
      entry.video.play().catch(() => {});
      stop = () => {
        entry.video.pause();
        audio.disconnect();
      };
    } else {
      audio.setBuffer(getNoiseBuffer(listener.context));
      audio.setLoop(true);
      audio.setVolume(volume * 0.2);
      audio.play();
      stop = () => audio.stop();
    }
    return () => {
      stop();
      audio.gain.disconnect();
      group.remove(audio);
    };
  }, [inInspect, on, running, status, entry, camera, volume]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (on && !showVideo) updateNoise(t);
    if (light.current) light.current.intensity = on ? 1.6 + Math.sin(t * 23) * 0.15 + Math.sin(t * 7.3) * 0.1 : 0;
  });

  const screenMap = on ? (showVideo ? entry!.texture : getNoise().texture) : null;
  const leg = (x: number, z: number) => (
    <mesh key={`${x}${z}`} position={[x, LEG_H / 2, z]} rotation={[z > 0 ? 0.08 : -0.08, 0, x > 0 ? -0.08 : 0.08]}>
      <cylinderGeometry args={[0.014, 0.018, LEG_H, 10]} />
      <SurfaceMaterial color="#2a2420" metalness={0.5} roughness={0.4} highlight={highlight} />
    </mesh>
  );
  const rod = (tilt: number) => {
    const length = 0.45;
    const dir: [number, number] = [-Math.sin(tilt), Math.cos(tilt)];
    const base = BODY_Y + BODY[1] / 2 + 0.02;
    return (
      <group key={tilt}>
        <mesh position={[(dir[0] * length) / 2, base + (dir[1] * length) / 2, -0.06]} rotation={[0, 0, tilt]}>
          <cylinderGeometry args={[0.004, 0.006, length, 6]} />
          <SurfaceMaterial color="#b9b3a8" metalness={0.8} roughness={0.3} highlight={highlight} />
        </mesh>
        <mesh position={[dir[0] * length, base + dir[1] * length, -0.06]}>
          <sphereGeometry args={[0.012, 10, 8]} />
          <SurfaceMaterial color="#b9b3a8" metalness={0.8} roughness={0.3} highlight={highlight} />
        </mesh>
      </group>
    );
  };

  return (
    <group>
      {[-0.27, 0.27].flatMap((x) => [-0.17, 0.17].map((z) => leg(x, z)))}

      <mesh position={[0, BODY_Y, 0]}>
        <boxGeometry args={BODY} />
        <SurfaceMaterial color={WOOD} roughness={0.55} highlight={highlight} />
      </mesh>

      {/* Bezel and screen */}
      <mesh position={[SCREEN.x, SCREEN.y, FRONT + 0.01]}>
        <boxGeometry args={[SCREEN.w + 0.08, SCREEN.h + 0.08, 0.02]} />
        <SurfaceMaterial color="#2a2420" roughness={0.5} highlight={highlight} />
      </mesh>
      <mesh position={[SCREEN.x, SCREEN.y, FRONT + 0.0215]}>
        <planeGeometry args={[SCREEN.w, SCREEN.h]} />
        {screenMap ? (
          <meshBasicMaterial key={showVideo ? 'video' : 'static'} map={screenMap} toneMapped={false} />
        ) : (
          <meshStandardMaterial key="off" color="#1b2420" roughness={0.12} metalness={0.25} />
        )}
      </mesh>

      {/* Control panel: two knobs and a speaker grille */}
      {[0.78, 0.67].map((y) => (
        <mesh key={y} position={[0.255, y, FRONT + 0.015]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.028, 0.03, 0.03, 20]} />
          <SurfaceMaterial color="#cbbd9f" roughness={0.4} highlight={highlight} />
        </mesh>
      ))}
      <mesh position={[0.255, 0.53, FRONT + 0.003]}>
        <boxGeometry args={[0.1, 0.1, 0.006]} />
        <meshStandardMaterial color="#3a2f25" roughness={1} />
      </mesh>

      {/* Rabbit-ear antenna */}
      <mesh position={[0, BODY_Y + BODY[1] / 2 + 0.015, -0.06]}>
        <sphereGeometry args={[0.035, 16, 10]} />
        <SurfaceMaterial color="#2a2420" roughness={0.4} highlight={highlight} />
      </mesh>
      {rod(0.5)}
      {rod(-0.55)}

      <group ref={speaker} position={[SCREEN.x, SCREEN.y, FRONT]} />
      {!inInspect && (
        <pointLight ref={light} position={[SCREEN.x, SCREEN.y, FRONT + 0.4]} color="#a9c8ff" intensity={0} distance={4} decay={2} />
      )}
    </group>
  );
}

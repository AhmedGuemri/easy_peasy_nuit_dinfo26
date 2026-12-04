import { useFrame } from '@react-three/fiber';
import { useContext, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ShapeDef } from '../../engine/types';
import { HoloContext } from './Surface';

type ImageShape = Extract<ShapeDef, { kind: 'image' }>;

/* ---------- Background removal ---------- */

const WIDTH = 768;
const cache = new Map<string, Promise<THREE.Texture | null>>();

/**
 * Loads a picture and, with `cutout`, removes its background: starting from the borders, it spreads
 * over neighbouring pixels whose colour differs by at most `cutout` (0–255). Smooth gradients and blurred
 * bokeh are swallowed; the sharp edges of the subject stop it. `clear` adds starting points inside the
 * picture ([x, y] as fractions of its width and height), for background enclosed by the subject, such as
 * the hole of a ring. The result is cached per picture.
 */
function loadPicture(src: string, cutout?: number, clear?: [number, number][]): Promise<THREE.Texture | null> {
  const key = `${src}|${cutout ?? ''}|${JSON.stringify(clear ?? [])}`;
  let promise = cache.get(key);
  if (promise) return promise;
  promise = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const w = cutout ? WIDTH : img.naturalWidth;
      const h = Math.round((img.naturalHeight * w) / img.naturalWidth);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      if (cutout) {
        const data = ctx.getImageData(0, 0, w, h);
        removeBackground(data, cutout, clear ?? []);
        ctx.putImageData(data, 0, 0);
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      resolve(texture);
    };
    img.onerror = () => {
      console.warn(`[image] introuvable : "${src}"`);
      resolve(null);
    };
    img.src = import.meta.env.BASE_URL + src;
  });
  cache.set(key, promise);
  return promise;
}

function removeBackground(image: ImageData, tolerance: number, clear: [number, number][]) {
  const { data, width: w, height: h } = image;
  const background = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const seed = (i: number) => {
    if (!background[i]) {
      background[i] = 1;
      queue[tail++] = i;
    }
  };
  for (let x = 0; x < w; x++) {
    seed(x);
    seed((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    seed(y * w);
    seed(y * w + w - 1);
  }
  for (const [u, v] of clear) seed(Math.round(v * (h - 1)) * w + Math.round(u * (w - 1)));
  const close = (a: number, b: number) =>
    Math.abs(data[a * 4] - data[b * 4]) <= tolerance &&
    Math.abs(data[a * 4 + 1] - data[b * 4 + 1]) <= tolerance &&
    Math.abs(data[a * 4 + 2] - data[b * 4 + 2]) <= tolerance;
  while (head < tail) {
    const i = queue[head++];
    const x = i % w;
    if (x > 0 && !background[i - 1] && close(i, i - 1)) seed(i - 1);
    if (x < w - 1 && !background[i + 1] && close(i, i + 1)) seed(i + 1);
    if (i >= w && !background[i - w] && close(i, i - w)) seed(i - w);
    if (i < w * (h - 1) && !background[i + w] && close(i, i + w)) seed(i + w);
  }
  // Soft edge: a pixel next to the background keeps part of its opacity.
  for (let i = 0; i < w * h; i++) {
    if (background[i]) {
      data[i * 4 + 3] = 0;
      continue;
    }
    const x = i % w;
    let bg = 0;
    if (x > 0 && background[i - 1]) bg++;
    if (x < w - 1 && background[i + 1]) bg++;
    if (i >= w && background[i - w]) bg++;
    if (i < w * (h - 1) && background[i + w]) bg++;
    data[i * 4 + 3] = 255 - bg * 45;
  }
}

/* ---------- Shape ---------- */

/**
 * A picture standing in the scene, facing +Z and centred on its origin. With `billboard` it keeps
 * turning to face the player. Inside a hologram it keeps its own colours and flickers slightly.
 */
export function HoloImage({ shape, highlight }: { shape: ImageShape; highlight?: boolean }) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const holo = useContext(HoloContext);
  const group = useRef<THREE.Group>(null);
  const material = useRef<THREE.MeshBasicMaterial>(null);
  const target = useRef(new THREE.Vector3());
  const [w, h] = shape.size;

  useEffect(() => {
    let alive = true;
    void loadPicture(shape.src, shape.cutout, shape.clear).then((t) => alive && setTexture(t));
    return () => {
      alive = false;
    };
  }, [shape.src, shape.cutout, shape.clear]);

  useFrame(({ camera, clock }) => {
    const g = group.current;
    if (g && shape.billboard) {
      // Turn about the vertical axis only, so the picture stays upright.
      g.getWorldPosition(target.current);
      target.current.set(camera.position.x, target.current.y, camera.position.z);
      g.lookAt(target.current);
    }
    if (material.current) {
      const t = clock.elapsedTime;
      const base = highlight ? 1 : holo ? 0.93 : 1;
      material.current.opacity = holo ? base - (Math.sin(t * 9.1) * Math.sin(t * 2.3) > 0.9 ? 0.25 : 0) : base;
    }
  });

  if (!texture) return null;
  return (
    <group ref={group}>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial
          ref={material}
          map={texture}
          transparent
          alphaTest={0.02}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

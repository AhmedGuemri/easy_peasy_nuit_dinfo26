import { useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { NeonMaterial } from './glow';
import { HIGHLIGHT } from './Surface';
import { makeTextTexture } from './textTexture';

/** Height of the stand's top (the emitter lens). The hologram content should float above it. */
export const STAND_HEIGHT = 0.94;

/* ---------- Brushed silver ---------- */

/**
 * Metal only looks like metal if it has something to reflect. A neutral studio environment is
 * generated in the browser (no file to download) once per renderer, and used only by the stands,
 * so the rest of the museum keeps its look.
 */
const environments = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();

function useChromeEnvironment(): THREE.Texture {
  const gl = useThree((s) => s.gl);
  return useMemo(() => {
    let env = environments.get(gl);
    if (!env) {
      const pmrem = new THREE.PMREMGenerator(gl);
      env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
      environments.set(gl, env);
    }
    return env;
  }, [gl]);
}

/** Fine circular brush marks: rows of slightly different greys, wrapped around the cylinders. */
let brushed: THREE.CanvasTexture | null = null;
function getBrushedTexture(): THREE.CanvasTexture {
  if (brushed) return brushed;
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < 512; y++) {
    const v = Math.round(205 + Math.random() * 50);
    ctx.fillStyle = `rgb(${v}, ${v}, ${v})`;
    ctx.fillRect(0, y, 4, 1);
  }
  brushed = new THREE.CanvasTexture(canvas);
  brushed.colorSpace = THREE.SRGBColorSpace;
  brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping;
  return brushed;
}

function Silver({ highlight, polished }: { highlight?: boolean; polished?: boolean }) {
  const envMap = useChromeEnvironment();
  return (
    <meshStandardMaterial
      color={polished ? '#e6e9ef' : '#c9ced6'}
      map={polished ? null : getBrushedTexture()}
      metalness={1}
      roughness={polished ? 0.12 : 0.32}
      envMap={envMap}
      envMapIntensity={0.85}
      emissive={highlight ? HIGHLIGHT : '#000000'}
      emissiveIntensity={highlight ? 0.35 : 0}
    />
  );
}

/* ---------- Stand ---------- */

// Column: tapers from R_BOTTOM at y = COL_Y0 to R_TOP at y = COL_Y1.
const COL_Y0 = 0.16;
const COL_Y1 = 0.78;
const R_BOTTOM = 0.27;
const R_TOP = 0.19;
const columnRadius = (y: number) => R_BOTTOM + ((y - COL_Y0) / (COL_Y1 - COL_Y0)) * (R_TOP - R_BOTTOM);
const TAPER = Math.atan((R_BOTTOM - R_TOP) / (COL_Y1 - COL_Y0));

const PLAQUE_Y = 0.48;
const PLAQUE: [number, number] = [0.24, 0.13];

function Plaque({ title, subtitle, color }: { title: string; subtitle?: string; color: string }) {
  const texture = useMemo(
    () =>
      makeTextTexture({
        width: 480,
        height: Math.round((480 * PLAQUE[1]) / PLAQUE[0]),
        background: ['#0d1422', '#05080f'],
        padding: 18,
        align: 'center',
        valign: 'middle',
        lines: [
          { text: title, size: 104, weight: 700, color, family: 'tech', fit: true, gap: 4 },
          ...(subtitle ? [{ text: subtitle.toUpperCase(), size: 38, weight: 600, color: '#d8e2f2', family: 'tech' as const, fit: true }] : []),
        ],
      }),
    [title, subtitle, color],
  );
  const r = columnRadius(PLAQUE_Y);
  return (
    // Tilted back to sit flush on the tapered column.
    // The block is deep enough to reach into the curved column behind its edges.
    <group position={[0, PLAQUE_Y, r - 0.025]} rotation={[-TAPER, 0, 0]}>
      <mesh>
        <boxGeometry args={[PLAQUE[0] + 0.024, PLAQUE[1] + 0.024, 0.08]} />
        <Silver polished />
      </mesh>
      <mesh position={[0, 0, 0.0405]}>
        <planeGeometry args={PLAQUE} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

/**
 * Sculpted brushed-silver pedestal for a hologram: a stepped foot with a neon ring, a tapered column
 * with two glowing bands and a plaque, and a wide emitter dish whose lens glows in the hologram's colour.
 */
export function HoloStand({
  color,
  flicker,
  seed,
  highlight,
  plaque,
}: {
  color: string;
  flicker?: boolean;
  seed: number;
  highlight?: boolean;
  plaque?: { title: string; subtitle?: string };
}) {
  return (
    <group>
      {/* Stepped foot */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.6, 0.64, 0.08, 64]} />
        <Silver highlight={highlight} />
      </mesh>
      <mesh position={[0, 0.087, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.585, 0.011, 8, 96]} />
        <NeonMaterial color={color} flicker={flicker} seed={seed} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.44, 0.5, 0.08, 64]} />
        <Silver highlight={highlight} polished />
      </mesh>

      {/* Tapered column with two neon bands */}
      <mesh position={[0, (COL_Y0 + COL_Y1) / 2, 0]}>
        <cylinderGeometry args={[R_TOP, R_BOTTOM, COL_Y1 - COL_Y0, 64]} />
        <Silver highlight={highlight} />
      </mesh>
      {[0.27, 0.69].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[columnRadius(y) + 0.004, 0.008, 8, 72]} />
          <NeonMaterial color={color} flicker={flicker} seed={seed + y} />
        </mesh>
      ))}
      {plaque && <Plaque title={plaque.title} subtitle={plaque.subtitle} color={color} />}

      {/* Collar and emitter dish */}
      <mesh position={[0, 0.8, 0]}>
        <cylinderGeometry args={[0.25, R_TOP + 0.01, 0.04, 64]} />
        <Silver highlight={highlight} polished />
      </mesh>
      <mesh position={[0, 0.875, 0]}>
        <cylinderGeometry args={[0.56, 0.25, 0.11, 64]} />
        <Silver highlight={highlight} />
      </mesh>
      <mesh position={[0, 0.93, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.56, 0.02, 12, 96]} />
        <Silver highlight={highlight} polished />
      </mesh>
      {/* Dark recess, glowing ring and lens */}
      <mesh position={[0, STAND_HEIGHT - 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.54, 64]} />
        <meshStandardMaterial color="#0b0f18" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, STAND_HEIGHT - 0.002, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.013, 8, 96]} />
        <NeonMaterial color={color} flicker={flicker} seed={seed + 2} />
      </mesh>
      <mesh position={[0, STAND_HEIGHT - 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.24, 48]} />
        <NeonMaterial color={color} flicker={flicker} seed={seed + 3} opacity={0.75} />
      </mesh>
    </group>
  );
}

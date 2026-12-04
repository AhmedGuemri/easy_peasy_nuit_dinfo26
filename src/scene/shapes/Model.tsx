import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useContext, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { makeHoloMaterial, tickHolo } from './holoMaterial';
import { HoloContext } from './Surface';

export interface ModelProps {
  src: string;
  scale?: number;
  /** Hovers like an insect: fast tiny jitter (wings) on top of a slow drift. */
  buzz?: boolean;
  /** Varies the buzz and glitches between copies of the same model. */
  seed?: number;
  /** In a hologram: model-space height above which the mesh beats like wings. */
  wingRoot?: number;
}

/**
 * A .glb model. Inside a hologram every mesh is redrawn with the hologram shader
 * (see-through, scanlines, glowing edges, glitches), keeping its texture as brightness.
 */
export function Model({ src, scale, buzz, seed = 0, wingRoot }: ModelProps) {
  const { scene } = useGLTF(import.meta.env.BASE_URL + src);
  const holo = useContext(HoloContext);
  const holoColor = holo?.color;
  const holoOpacity = holo?.opacity;

  const clone = useMemo(() => {
    const copy = scene.clone(true);
    if (holoColor === undefined) return copy;
    copy.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const source = mesh.material as THREE.MeshStandardMaterial;
      const flap = wingRoot === undefined ? undefined : { strength: 1, root: wingRoot };
      mesh.material = makeHoloMaterial(holoColor, holoOpacity ?? 0.6, source.map, seed, flap);
      mesh.renderOrder = 1;
    });
    return copy;
  }, [scene, holoColor, holoOpacity, seed, wingRoot]);

  // Dispose of the hologram materials made for this copy (textures belong to the cached glTF).
  useEffect(
    () => () => {
      if (holoColor === undefined) return;
      clone.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) (mesh.material as THREE.Material).dispose();
      });
    },
    [clone, holoColor],
  );

  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (holoColor !== undefined) tickHolo(t);
    const g = group.current;
    if (!g || !buzz) return;
    const s = seed * 7.1;
    g.position.set(
      Math.sin(t * 0.9 + s) * 0.03 + Math.sin(t * 61 + s) * 0.0025,
      Math.sin(t * 1.4 + s) * 0.04 + Math.sin(t * 73 + s) * 0.003,
      Math.sin(t * 0.7 + s) * 0.02,
    );
    g.rotation.set(Math.sin(t * 1.1 + s) * 0.08, 0, Math.sin(t * 0.8 + s) * 0.1 + Math.sin(t * 57 + s) * 0.015);
  });

  return (
    <group ref={group}>
      <primitive object={clone} scale={scale ?? 1} />
    </group>
  );
}

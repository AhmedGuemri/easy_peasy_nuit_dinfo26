import { Bounds, Center, OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { findObject } from '../content';
import { useGame } from '../engine/store';
import { ShapeView } from './ShapeView';
import { InspectContext } from './shapes/inspectContext';

/** Close-up of one object over the dimmed game: drag to rotate, wheel to zoom. */
export function InspectView() {
  const roomId = useGame((s) => s.roomId);
  const inspecting = useGame((s) => s.inspecting);
  const close = useGame((s) => s.closeInspect);
  const obj = findObject(roomId, inspecting);
  if (!obj?.inspect) return null;

  return (
    <div className="absolute inset-0 z-30 bg-ink/70 backdrop-blur-md rise">
      <Canvas className="absolute inset-0 cursor-grab active:cursor-grabbing" camera={{ position: [0, 0.2, 3], fov: 40 }} dpr={[1, 2]}>
        <ambientLight intensity={1.1} />
        <directionalLight position={[2, 3, 4]} intensity={2.6} />
        <directionalLight position={[-3, -1, -2]} intensity={0.9} color="#ffd9a8" />
        <InspectContext.Provider value={true}>
          <Suspense fallback={null}>
            <Bounds fit clip margin={2.3}>
              <Center>
                <ShapeView shape={obj.shape} />
              </Center>
            </Bounds>
          </Suspense>
        </InspectContext.Provider>
        <OrbitControls makeDefault enablePan={false} />
      </Canvas>

      <div className="pointer-events-none subtitle-room-caption absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-6 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-brass">Inspection</p>
        <h2 className="font-display text-4xl">{obj.name}</h2>
        <p className="max-w-xl text-ivory/80">{obj.inspect.description}</p>
        <p className="mt-2 text-xs text-dust">Glisser pour tourner · Molette pour zoomer · Échap ou F pour fermer</p>
      </div>

      <button
        onClick={close}
        className="absolute right-6 top-6 border border-ivory/30 px-4 py-2 text-sm text-ivory/90 transition hover:border-brass hover:text-brass"
      >
        Fermer
      </button>
    </div>
  );
}

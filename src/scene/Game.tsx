import { Canvas } from '@react-three/fiber';
import { getRoom } from '../content';
import { useGame } from '../engine/store';
import { Kairo } from './Kairo';
import { Player } from './Player';
import { useQuality } from './quality';
import { Room } from './Room';

export function Game() {
  const roomId = useGame((s) => s.roomId);
  const quality = useGame((s) => s.quality);
  const settings = useQuality();
  const room = getRoom(roomId);
  return (
    // Keyed on quality: antialiasing can only be chosen when the WebGL context is created.
    <Canvas
      key={quality}
      className="absolute inset-0"
      camera={{ fov: 70, near: 0.05, far: 100 }}
      dpr={settings.dpr}
      gl={{ antialias: settings.antialias, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#0d0b09']} />
      <Room key={room.id} room={room} />
      <Player room={room} />
      <Kairo room={room} />
    </Canvas>
  );
}

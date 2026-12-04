import { Canvas } from '@react-three/fiber';
import { getRoom } from '../content';
import { useGame } from '../engine/store';
import { Player } from './Player';
import { Room } from './Room';

export function Game() {
  const roomId = useGame((s) => s.roomId);
  const room = getRoom(roomId);
  return (
    <Canvas className="absolute inset-0" camera={{ fov: 70, near: 0.05, far: 100 }} dpr={[1, 2]}>
      <color attach="background" args={['#0d0b09']} />
      <Room key={room.id} room={room} />
      <Player room={room} />
    </Canvas>
  );
}

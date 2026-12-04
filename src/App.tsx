import { useGame } from './engine/store';
import { Game } from './scene/Game';
import { InspectView } from './scene/InspectView';
import { Hud } from './ui/Hud';
import { Interrogation } from './ui/Interrogation';
import { EndScreen, InfoPanel, PauseMenu, StartScreen } from './ui/Menus';

export default function App() {
  const phase = useGame((s) => s.phase);
  const interrogating = useGame((s) => !!s.interrogation);
  return (
    <div className="relative h-full w-full overflow-hidden">
      <Game />
      <Hud />
      <InfoPanel />
      <InspectView />
      {interrogating && <Interrogation />}
      {phase === 'menu' && <StartScreen />}
      {phase === 'paused' && <PauseMenu />}
      {phase === 'ended' && <EndScreen />}
    </div>
  );
}

import { useGame } from './engine/store';
import { Game } from './scene/Game';
import { InspectView } from './scene/InspectView';
import { Hud } from './ui/Hud';
import { EndScreen, InfoPanel, PauseMenu, StartScreen } from './ui/Menus';

export default function App() {
  const phase = useGame((s) => s.phase);
  return (
    <div className="relative h-full w-full overflow-hidden">
      <Game />
      <Hud />
      <InfoPanel />
      <InspectView />
      {phase === 'menu' && <StartScreen />}
      {phase === 'paused' && <PauseMenu />}
      {phase === 'ended' && <EndScreen />}
    </div>
  );
}

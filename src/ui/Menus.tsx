import { game } from '../content';
import { useGame } from '../engine/store';
import type { ControlMode } from '../engine/types';
import { Gate } from './Gate';
import { Terminal } from './Terminal';

/**
 * The website's landing page, one level above the game (/museum/ -> /). Hidden when the game
 * runs on its own at the root (npm run dev:game), where there is no landing page.
 */
const SITE_HOME =
  import.meta.env.BASE_URL === '/' ? null : new URL('..', window.location.origin + import.meta.env.BASE_URL).pathname;

function HomeLink({ className }: { className: string }) {
  if (!SITE_HOME) return null;
  return (
    <a className={className} href={SITE_HOME}>
      Accueil du site
    </a>
  );
}

const MODES: { id: ControlMode; title: string; lines: string[] }[] = [
  {
    id: 'keyboard',
    title: 'Clavier et souris',
    lines: ['ZQSD / WASD ou flèches pour marcher', 'Souris pour regarder', 'E pour interagir, F pour inspecter'],
  },
  {
    id: 'click',
    title: 'Clic pour avancer',
    lines: ['Cliquer au sol pour s’y rendre', 'Glisser pour regarder', 'Cliquer un objet pour agir'],
  },
];

const primary =
  'bg-brass px-6 py-3 text-sm font-semibold uppercase tracking-[0.15em] text-ink transition hover:bg-ivory';
const secondary =
  'border border-ivory/30 px-6 py-3 text-sm uppercase tracking-[0.15em] text-ivory/90 transition hover:border-brass hover:text-brass';

function ModePicker() {
  const mode = useGame((s) => s.mode);
  const setMode = useGame((s) => s.setMode);
  return (
    <div role="radiogroup" aria-label="Mode de contrôle" className="grid gap-3 sm:grid-cols-2">
      {MODES.map((m) => {
        const selected = m.id === mode;
        return (
          <button
            key={m.id}
            role="radio"
            aria-checked={selected}
            onClick={() => setMode(m.id)}
            className={`border p-4 text-left transition ${
              selected ? 'border-brass bg-brass/10' : 'border-ivory/20 hover:border-ivory/50'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <span className={`h-2.5 w-2.5 rounded-full border ${selected ? 'border-brass bg-brass' : 'border-ivory/50'}`} />
              <span className="font-display text-xl">{m.title}</span>
            </span>
            <ul className="mt-2 space-y-0.5 text-sm text-ivory/70">
              {m.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </button>
        );
      })}
    </div>
  );
}

export function StartScreen() {
  const hasSave = useGame((s) => s.hasSave);
  const start = useGame((s) => s.start);
  return (
    <div className="absolute inset-0 z-40 flex items-center bg-gradient-to-r from-ink via-ink/90 to-ink/40 px-8 sm:px-16">
      <div className="rise w-full max-w-xl">
        <p className="text-xs uppercase tracking-[0.35em] text-brass">Récit interactif</p>
        <h1 className="mt-3 font-display text-7xl italic leading-none">{game.title}</h1>
        <p className="mt-5 max-w-md font-display text-xl text-ivory/75">{game.tagline}</p>

        <h2 className="mb-3 mt-10 text-xs uppercase tracking-[0.25em] text-dust">Comment voulez-vous vous déplacer ?</h2>
        <ModePicker />

        <div className="mt-8 flex flex-wrap gap-3">
          {hasSave && (
            <button className={primary} onClick={() => start(false)}>
              Continuer
            </button>
          )}
          <button className={hasSave ? secondary : primary} onClick={() => start(true)}>
            Nouvelle partie
          </button>
          <HomeLink className={secondary} />
        </div>
        <p className="mt-4 text-xs text-dust">
          {hasSave
            ? 'Une partie est sauvegardée dans ce navigateur. Une nouvelle partie l’effacera.'
            : 'La progression est sauvegardée automatiquement dans ce navigateur.'}
        </p>
      </div>
    </div>
  );
}

export function PauseMenu() {
  const resume = useGame((s) => s.resume);
  const start = useGame((s) => s.start);
  const toMenu = useGame((s) => s.toMenu);
  const volume = useGame((s) => s.volume);
  const setVolume = useGame((s) => s.setVolume);
  const quality = useGame((s) => s.quality);
  const setQuality = useGame((s) => s.setQuality);
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-ink/80 px-6 backdrop-blur-sm">
      <div className="rise w-full max-w-xl">
        <h1 className="font-display text-5xl italic">Pause</h1>

        <h2 className="mb-3 mt-8 text-xs uppercase tracking-[0.25em] text-dust">Mode de contrôle</h2>
        <ModePicker />

        <label className="mt-6 flex items-center gap-4 text-sm text-ivory/80">
          <span className="w-40 text-xs uppercase tracking-[0.25em] text-dust">Volume de la voix</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="flex-1 accent-[#d9a45b]"
          />
          <span className="w-10 text-right tabular-nums">{Math.round(volume * 100)}%</span>
        </label>

        <div className="mt-4 flex items-center gap-4 text-sm text-ivory/80">
          <span className="w-40 text-xs uppercase tracking-[0.25em] text-dust">Qualité graphique</span>
          <div className="flex gap-2">
            {(
              [
                ['low', 'Basse'],
                ['high', 'Haute'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                onClick={() => setQuality(value)}
                className={`rounded border px-4 py-1.5 text-sm transition ${
                  quality === value ? 'border-brass bg-brass/15 text-ivory' : 'border-ivory/20 text-ivory/60 hover:border-ivory/40'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <button className={primary} onClick={resume}>
            Reprendre
          </button>
          <button className={secondary} onClick={() => start(true)}>
            Recommencer
          </button>
          <button className={secondary} onClick={toMenu}>
            Menu principal
          </button>
          <HomeLink className={secondary} />
        </div>
        <p className="mt-4 text-xs text-dust">Progression sauvegardée automatiquement.</p>
      </div>
    </div>
  );
}

export function EndScreen() {
  const start = useGame((s) => s.start);
  const toMenu = useGame((s) => s.toMenu);
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-ink/90 px-6">
      <div className="rise text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-brass">{game.title}</p>
        <h1 className="mt-3 font-display text-8xl italic">Fin</h1>
        <div className="mt-10 flex justify-center gap-3">
          <button className={primary} onClick={() => start(true)}>
            Rejouer
          </button>
          <button className={secondary} onClick={toMenu}>
            Menu principal
          </button>
          <HomeLink className={secondary} />
        </div>
      </div>
    </div>
  );
}

export function InfoPanel() {
  const panel = useGame((s) => s.panel);
  const close = useGame((s) => s.closePanel);
  if (!panel) return null;
  if (panel.gate) return <Gate title={panel.title} subtitle={panel.subtitle} onClose={close} />;
  if (panel.terminal) return <Terminal title={panel.title} subtitle={panel.subtitle} intro={panel.text} onClose={close} />;
  return (
    <div className="subtitle-room absolute inset-0 z-30 flex items-center justify-center bg-ink/60 px-6 backdrop-blur-sm" onClick={close}>
      <div
        role="dialog"
        aria-label={panel.title}
        className="rise w-full max-w-lg border border-ivory/20 bg-ink/95 p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {panel.image && <img src={import.meta.env.BASE_URL + panel.image} alt="" className="mb-6 max-h-64 w-full object-contain" />}
        <h2 className="font-display text-4xl">{panel.title}</h2>
        {panel.subtitle && <p className="mt-1 text-sm text-brass">{panel.subtitle}</p>}
        <p className="mt-5 leading-relaxed text-ivory/85">{panel.text}</p>
        <button className={`${secondary} mt-8`} onClick={close}>
          Fermer
        </button>
      </div>
    </div>
  );
}

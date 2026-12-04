import { useEffect, useRef, useState, type ReactNode } from 'react';
import { findObject, getRoom, items, narrationLines } from '../content';
import { inspect, interactLabel, interactWith } from '../engine/actions';
import { MOOD_COLOR } from '../engine/kairo';
import { requestLock } from '../engine/pointerLock';
import { overlayOpen, useGame } from '../engine/store';

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded border border-ivory/40 bg-ink/70 px-1.5 font-sans text-xs font-semibold text-ivory">
      {children}
    </kbd>
  );
}

/** The subtitle's distance from the bottom edge (bottom-14), plus a gap above it. */
const SUBTITLE_BOTTOM = 56;
const SUBTITLE_GAP = 12;

/**
 * While the subtitle is shown, publish the space it takes in --subtitle-space (see index.css):
 * windows and the inspect caption move up to make room, then settle back when it goes.
 */
const reserveSubtitleSpace = (el: HTMLDivElement) => {
  const root = document.documentElement.style;
  const update = () => root.setProperty('--subtitle-space', `${Math.ceil(el.offsetHeight) + SUBTITLE_BOTTOM + SUBTITLE_GAP}px`);
  const observer = new ResizeObserver(update);
  observer.observe(el);
  update();
  return () => {
    observer.disconnect();
    root.setProperty('--subtitle-space', '0px');
  };
};

/**
 * Kairo's subtitles: the narrator's lines, always at the bottom centre of the screen. The left
 * border and the name take the colour of Kairo's mood, like its eyes. Layer 35: above the game's
 * windows (panels, terminal, door audit, inspect view: 30), which make room for it, and below the
 * pause and start menus (40).
 */
function KairoBubble() {
  const subtitle = useGame((s) => s.subtitle);
  const mood = useGame((s) => (s.speech ? narrationLines[s.speech.id]?.mood : undefined) ?? 'idle');
  const interrogating = useGame((s) => !!s.interrogation);
  if (!subtitle || interrogating) return null;
  const colour = MOOD_COLOR[mood];
  return (
    <div ref={reserveSubtitleSpace} className="pointer-events-none absolute bottom-14 left-1/2 z-35 w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2">
      <div key={subtitle} className="rise rounded-xl border border-l-4 border-ivory/15 bg-ink/85 px-5 py-3 shadow-xl" style={{ borderLeftColor: colour }}>
        <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.3em]" style={{ color: colour }}>
          <span className="h-2 w-2 rounded-full" style={{ background: colour }} />
          Kairo
        </p>
        <p aria-live="polite" className="mt-1 font-display text-xl leading-snug text-ivory">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

/** Keyboard mode: crosshair plus the actions available on the object in front of the player. */
function Crosshair() {
  const roomId = useGame((s) => s.roomId);
  const hovered = useGame((s) => s.hovered);
  const obj = findObject(roomId, hovered);
  const label = useGame((s) => (obj ? interactLabel(obj, s) : null));
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
      <div
        className={`mx-auto rounded-full border transition-all duration-150 ${
          obj ? 'h-4 w-4 border-brass bg-brass/30' : 'h-1.5 w-1.5 border-ivory/80 bg-ivory/80'
        }`}
      />
      {obj && (
        <div className="absolute left-1/2 top-8 flex -translate-x-1/2 flex-col items-center gap-2 whitespace-nowrap">
          <span className="font-display text-xl text-ivory drop-shadow">{obj.name}</span>
          <span className="flex items-center gap-4 text-sm text-ivory/90">
            {label && (
              <span className="flex items-center gap-1.5">
                <Key>E</Key> {label}
              </span>
            )}
            {obj.inspect && (
              <span className="flex items-center gap-1.5">
                <Key>F</Key> Inspecter
              </span>
            )}
          </span>
        </div>
      )}
    </div>
  );
}

/** Click mode: name of the object under the cursor. */
function HoverLabel() {
  const roomId = useGame((s) => s.roomId);
  const hovered = useGame((s) => s.hovered);
  const menu = useGame((s) => s.menu);
  const obj = findObject(roomId, hovered);
  if (!obj || menu) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-6 z-10 flex justify-center">
      <span className="bg-ink/70 px-4 py-1.5 font-display text-xl">{obj.name}</span>
    </div>
  );
}

/** Click mode: actions offered after clicking an object within reach. */
function ContextMenu() {
  const roomId = useGame((s) => s.roomId);
  const menu = useGame((s) => s.menu);
  const obj = findObject(roomId, menu?.objectId ?? null);
  const label = useGame((s) => (obj ? interactLabel(obj, s) : null));
  if (!menu || !obj) return null;
  const close = () => useGame.setState({ menu: null });
  const left = Math.min(menu.x + 8, window.innerWidth - 200);
  const top = Math.min(menu.y + 8, window.innerHeight - 140);
  const item = 'block w-full px-4 py-2 text-left text-sm transition hover:bg-brass hover:text-ink';
  return (
    <div className="rise absolute z-20 w-44 border border-ivory/25 bg-ink/95 shadow-xl" style={{ left, top }}>
      <p className="border-b border-ivory/15 px-4 py-2 font-display text-lg text-brass">{obj.name}</p>
      {label && (
        <button
          className={item}
          onClick={() => {
            close();
            interactWith(obj.id);
          }}
        >
          {label}
        </button>
      )}
      {obj.inspect && (
        <button
          className={item}
          onClick={() => {
            close();
            inspect(obj.id);
          }}
        >
          Inspecter
        </button>
      )}
    </div>
  );
}

/** Name of the section the player is standing in. */
function AreaIndicator() {
  const roomId = useGame((s) => s.roomId);
  const areaId = useGame((s) => s.areaId);
  const area = getRoom(roomId).areas.find((a) => a.id === areaId);
  if (!area) return null;
  return (
    // Dark backing so the label still reads against the white walls of the Musée du Futur.
    <div className="pointer-events-none absolute left-4 top-4 z-10 rounded bg-ink/55 px-3 py-2 backdrop-blur-sm">
      <p className="text-[11px] uppercase tracking-[0.3em] text-dust">Vous êtes ici</p>
      <p key={area.id} className="rise mt-0.5 font-display text-2xl text-ivory drop-shadow">
        {area.name}
      </p>
    </div>
  );
}

function Inventory() {
  const inventory = useGame((s) => s.inventory);
  if (inventory.length === 0) return null;
  return (
    <div className="pointer-events-none absolute right-6 top-6 z-10 flex flex-col items-end gap-2">
      <p className="text-[11px] uppercase tracking-[0.25em] text-dust">Inventaire</p>
      {inventory.map((id) => {
        const item = items[id];
        return (
          <div key={id} className="rise flex items-center gap-2.5 border border-ivory/20 bg-ink/75 px-3 py-1.5" title={item?.description}>
            <span className="h-2.5 w-2.5 rotate-45" style={{ background: item?.color ?? '#efe6d5' }} />
            <span className="text-sm">{item?.name ?? id}</span>
          </div>
        );
      })}
    </div>
  );
}

function Toast() {
  const toast = useGame((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => useGame.setState({ toast: null }), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);
  if (!toast) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-20 z-20 flex justify-center">
      <p role="status" className="rise border border-brass/60 bg-ink/85 px-4 py-2 text-sm text-brass">
        {toast}
      </p>
    </div>
  );
}

/** Brief fade through black with the room's name, whenever the player changes room. */
function RoomFade() {
  const roomId = useGame((s) => s.roomId);
  const previous = useRef(roomId);
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    if (roomId === previous.current) return;
    previous.current = roomId;
    setShown(roomId);
    const t = window.setTimeout(() => setShown(null), 1700);
    return () => window.clearTimeout(t);
  }, [roomId]);
  if (!shown) return null;
  return (
    <div key={shown} className="room-fade pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center bg-ink">
      <p className="text-xs uppercase tracking-[0.35em] text-brass">Vous entrez dans</p>
      <p className="mt-2 font-display text-5xl italic text-ivory">{getRoom(shown).name}</p>
    </div>
  );
}

/** Keyboard mode needs the pointer; browsers only grant it on a click. */
function LockHint() {
  return (
    <button
      onClick={requestLock}
      className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-ink/40 text-ivory"
    >
      <span className="border border-ivory/30 bg-ink/80 px-6 py-3 font-display text-xl">Cliquez pour prendre le contrôle de la vue</span>
    </button>
  );
}

export function Hud() {
  const phase = useGame((s) => s.phase);
  const mode = useGame((s) => s.mode);
  const locked = useGame((s) => s.locked);
  const overlay = useGame(overlayOpen);
  if (phase !== 'playing') return phase === 'ended' ? null : <KairoBubble />;

  return (
    <>
      {!overlay && mode === 'keyboard' && (locked ? <Crosshair /> : <LockHint />)}
      {!overlay && mode === 'click' && (
        <>
          <HoverLabel />
          <ContextMenu />
        </>
      )}
      <AreaIndicator />
      <Inventory />
      <Toast />
      <RoomFade />
      <KairoBubble />
      {!overlay && (
        <p className="pointer-events-none absolute bottom-3 left-4 z-10 flex items-center gap-2 rounded bg-ink/45 px-2 py-1 text-xs text-ivory/75">
          <Key>Échap</Key> Pause
          {mode === 'click' && <span className="ml-3">Cliquer au sol pour avancer · Glisser pour regarder</span>}
        </p>
      )}
    </>
  );
}

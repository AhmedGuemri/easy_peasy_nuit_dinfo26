import { narrationLines } from '../content';
import { useGame } from './store';

type QueueItem = { kind: 'line'; id: string; at: string | null } | { kind: 'call'; fn: () => void };

interface Current {
  id: string;
  audio?: HTMLAudioElement;
  timer?: number;
  timerStart: number;
  remaining: number;
}

const GAP_MS = 350;
const queue: QueueItem[] = [];
const missingAudio = new Set<string>();
let current: Current | null = null;
let paused = false;

const estimateMs = (text: string) => Math.max(2500, text.length * 65);

/**
 * Queue a narrator line; lines play one after another. A line already playing or queued is not
 * queued again. `at`: id of an object Kairo flies to while saying the line.
 */
export function narrate(id: string, at?: string) {
  if (current?.id === id || queue.some((q) => q.kind === 'line' && q.id === id)) return;
  queue.push({ kind: 'line', id, at: at ?? null });
  if (!current) next();
}

/** Run `fn` once everything queued so far has been spoken. */
export function afterNarration(fn: () => void) {
  if (!current && queue.length === 0) fn();
  else queue.push({ kind: 'call', fn });
}

export function clearNarration() {
  queue.length = 0;
  if (current) {
    current.audio?.pause();
    window.clearTimeout(current.timer);
  }
  current = null;
  paused = false;
  useGame.setState({ subtitle: null, speech: null });
}

export function pauseNarration() {
  paused = true;
  if (!current) return;
  if (current.audio) current.audio.pause();
  else if (current.timer !== undefined) {
    window.clearTimeout(current.timer);
    current.timer = undefined;
    current.remaining -= performance.now() - current.timerStart;
  }
}

export function resumeNarration() {
  paused = false;
  if (!current) return;
  if (current.audio) current.audio.play().catch(() => {});
  else wait(current, Math.max(0, current.remaining));
}

export function setNarrationVolume(volume: number) {
  if (current?.audio) current.audio.volume = volume;
}

function wait(c: Current, ms: number) {
  c.remaining = ms;
  c.timerStart = performance.now();
  if (paused) return;
  c.timer = window.setTimeout(() => {
    if (current === c) next();
  }, ms);
}

function next() {
  current = null;
  const item = queue.shift();
  if (!item) {
    useGame.setState({ subtitle: null, speech: null });
    return;
  }
  if (item.kind === 'call') {
    item.fn();
    // The callback may have cleared or restarted the queue.
    if (!current) next();
    return;
  }

  const line = narrationLines[item.id];
  if (!line) {
    console.warn(`[narration] ligne inconnue : "${item.id}"`);
    next();
    return;
  }

  useGame.setState({ subtitle: line.text, speech: { id: item.id, at: item.at } });
  const c: Current = { id: item.id, timerStart: 0, remaining: 0 };
  current = c;

  const textOnly = () => {
    if (current !== c) return;
    c.audio = undefined;
    wait(c, (line.duration ? line.duration * 1000 : estimateMs(line.text)) + GAP_MS);
  };

  const src = import.meta.env.BASE_URL + (line.audio ?? `audio/${item.id}.mp3`);
  if (missingAudio.has(src)) {
    textOnly();
    return;
  }

  const audio = new Audio(src);
  audio.volume = useGame.getState().volume;
  c.audio = audio;
  let failed = false;
  const fail = () => {
    if (failed) return;
    failed = true;
    missingAudio.add(src);
    textOnly();
  };
  audio.addEventListener('error', fail);
  audio.addEventListener('ended', () => {
    if (current !== c) return;
    c.audio = undefined;
    wait(c, GAP_MS);
  });
  if (!paused) audio.play().catch(fail);
}

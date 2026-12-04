import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  answer,
  type Case,
  EMPTY_ANSWER,
  freshMetrics,
  INTRO,
  MAX_ANSWERS,
  type Metrics,
  MIN_ANSWERS,
  newCase,
  questionText,
  RESUMED,
  suspicion,
  trackInput,
  verdict,
  type Verdict,
} from '../engine/detective';
import { narrate } from '../engine/narration';
import { useGame } from '../engine/store';

type Message =
  | { who: 'kairo'; text: string; meter?: number }
  | { who: 'me'; text: string }
  | { who: 'verdict'; verdict: Verdict };

/** A message Kairo is about to post, after `delay` ms of "typing". `asks`: it is a question. */
interface Pending {
  delay: number;
  message: Message;
  asks?: boolean;
}

/**
 * The interrogation in progress. It outlives the window: leaving with Échap and sitting down
 * again picks up where it stopped, including what Kairo was about to say. "Quitter" abandons it.
 */
let session: { epoch: number; c: Case; log: Message[]; pending: Pending[] } | null = null;

const VERDICT_FLAGS = { ai: 'verdict_ia', human: 'verdict_humain', undecided: 'verdict_indecis' } as const;

function recordVerdict(v: Verdict) {
  const flags: Record<string, boolean> = { ...useGame.getState().flags, interrogatoire_termine: true };
  for (const flag of Object.values(VERDICT_FLAGS)) flags[flag] = false;
  flags[VERDICT_FLAGS[v.kind]] = true;
  useGame.setState({ flags });
}

function Meter({ value }: { value: number }) {
  return (
    <span className="mt-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-dust">
      Soupçon
      <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-ivory/10">
        <span
          className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700"
          style={{ width: `${value}%`, background: 'linear-gradient(90deg, #3dd6c2, #f5a524, #ff4fb8)' }}
        />
      </span>
      <span className="w-16 whitespace-nowrap text-right tabular-nums text-ivory/80">{value} % IA</span>
    </span>
  );
}

function VerdictCard({ v, onAgain, onLeave }: { v: Verdict; onAgain: () => void; onLeave: () => void }) {
  return (
    <div className="rise border border-brass/50 bg-brass/10 p-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-brass">Détective Kairo</p>
      <p className="mt-1 font-display text-xl leading-tight text-ivory">{v.title}</p>
      <ul className="mt-3 space-y-1.5 text-sm text-ivory/85">
        {v.evidence.map((e) => (
          <li key={e.text} className="flex gap-2">
            <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 ${e.against ? 'bg-[#ff4fb8]' : 'bg-[#3dd6c2]'}`} />
            <span>
              <span className={e.against ? 'text-[#ff8fd0]' : 'text-[#7fe8da]'}>{e.against ? 'À charge' : 'À décharge'} :</span> {e.text}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm leading-relaxed text-ivory/85">{v.close}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={onAgain} className="border border-ivory/30 px-4 py-2 text-xs uppercase tracking-[0.15em] text-ivory/90 transition hover:border-brass hover:text-brass">
          Nouvel interrogatoire
        </button>
        <button type="button" onClick={onLeave} className="bg-brass px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-ink transition hover:bg-ivory">
          Retour au musée
        </button>
      </div>
    </div>
  );
}

/** Detective Kairo's interrogation: a chat at its desk in the atrium. Shown while `interrogation` is set. */
export function Interrogation() {
  const epoch = useGame((s) => s.epoch);
  const close = useGame((s) => s.closeInterrogation);

  const [log, setLog] = useState<Message[]>([]);
  // Kairo always speaks first, and the field stays disabled until then: the E key that opened
  // the window must not land in it.
  const [busy, setBusy] = useState(true);
  const [value, setValue] = useState('');
  const logRef = useRef<Message[]>([]);
  const queue = useRef<Pending[]>([]);
  const timer = useRef<number | undefined>(undefined);
  const metrics = useRef<Metrics>(freshMetrics(performance.now()));
  const input = useRef<HTMLTextAreaElement>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const post = useCallback((message: Message) => {
    logRef.current = [...logRef.current, message];
    if (session) session.log = logRef.current;
    setLog(logRef.current);
  }, []);

  /** Post queued messages one by one, each after its delay. */
  const pump = useCallback(() => {
    if (timer.current !== undefined) return;
    const next = queue.current[0];
    if (!next) {
      setBusy(false);
      return;
    }
    setBusy(true);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      const item = queue.current.shift()!;
      post(item.message);
      if (item.message.who === 'verdict') useGame.setState({ kairoMood: item.message.verdict.mood });
      if (item.asks) metrics.current = freshMetrics(performance.now());
      pump();
    }, next.delay);
  }, [post]);

  const say = useCallback(
    (items: Pending[]) => {
      queue.current.push(...items);
      pump();
    },
    [pump],
  );

  const begin = useCallback(() => {
    session = { epoch, c: newCase(), log: [], pending: [] };
    logRef.current = [];
    setLog([]);
    setValue('');
    useGame.setState({ kairoMood: 'suspicious' });
    say([
      { delay: 250, message: { who: 'kairo', text: INTRO } },
      { delay: 900, message: { who: 'kairo', text: questionText(session.c) }, asks: true },
    ]);
  }, [epoch, say]);

  // Sit down: a new interrogation, or the one left with Échap.
  useEffect(() => {
    if (session && session.epoch === epoch && (!session.c.done || session.pending.length > 0)) {
      logRef.current = session.log;
      setLog(session.log);
      if (session.pending.length > 0) say(session.pending.splice(0));
      else
        say([
          { delay: 300, message: { who: 'kairo', text: RESUMED } },
          { delay: 600, message: { who: 'kairo', text: questionText(session.c) }, asks: true },
        ]);
    } else begin();
    const pending = queue.current;
    return () => {
      // Leaving: keep what Kairo was about to say for next time.
      window.clearTimeout(timer.current);
      timer.current = undefined;
      if (session) {
        session.pending = pending.splice(0);
        if (session.c.done && session.pending.length === 0) session = null;
      } else pending.length = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [log, busy]);

  const c = session?.c;
  const done = !!c?.done;

  // Kairo has finished typing: hand the field back.
  useEffect(() => {
    if (!busy && !done) input.current?.focus();
  }, [busy, done]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!session || done || busy) return;
    const text = value.trim();
    if (!text) {
      say([{ delay: 200, message: { who: 'kairo', text: EMPTY_ANSWER } }]);
      return;
    }
    const res = answer(session.c, text, metrics.current, performance.now());
    post({ who: 'me', text });
    setValue('');
    const reaction: Pending = { delay: 350, message: { who: 'kairo', text: res.reply, meter: suspicion(session.c.score) } };
    if (res.finished) {
      const v = verdict(session.c);
      recordVerdict(v);
      say([reaction, { delay: 700, message: { who: 'verdict', verdict: v } }]);
    } else {
      say([reaction, { delay: 600, message: { who: 'kairo', text: questionText(session.c) }, asks: true }]);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  /** Abandon the interrogation. Leaving halfway is noted. */
  const quit = () => {
    const midway = !!session && !session.c.done && session.c.answers > 0;
    session = null;
    close();
    if (midway) narrate('interro_quit');
  };

  const answers = c?.answers ?? 0;

  return (
    <div className="absolute inset-0 z-30 flex justify-end bg-linear-to-r from-transparent via-ink/15 to-ink/60">
      <section
        role="dialog"
        aria-label="Interrogatoire du détective Kairo"
        className="rise flex h-full w-full max-w-md flex-col border-l border-ivory/15 bg-ink/95 shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-ivory/10 px-6 pb-4 pt-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-brass">Interrogatoire</p>
            <h2 className="font-display text-3xl leading-tight">Détective Kairo</h2>
            <p className="mt-1 text-xs text-dust">
              {done && !busy ? 'Affaire classée' : `Réponse ${answers} / ${MIN_ANSWERS} à ${MAX_ANSWERS}`}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            title="Faire une pause (Échap) : l’interrogatoire reprendra où il s’est arrêté"
            className="mt-1 border border-ivory/20 px-2.5 py-1 text-xs text-ivory/70 transition hover:border-brass hover:text-brass"
          >
            Échap
          </button>
        </header>

        <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-6 py-5" aria-live="polite">
          {log.map((m, i) =>
            m.who === 'verdict' ? (
              <VerdictCard key={i} v={m.verdict} onAgain={begin} onLeave={close} />
            ) : m.who === 'me' ? (
              <p key={i} className="rise ml-10 whitespace-pre-line bg-brass/15 px-4 py-2.5 text-sm leading-relaxed text-ivory">
                {m.text}
              </p>
            ) : (
              <div key={i} className="rise mr-6 border-l-2 border-[#f5a524] bg-ivory/5 px-4 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#f5a524]">Détective Kairo</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ivory/90">{m.text}</p>
                {m.meter !== undefined && <Meter value={m.meter} />}
              </div>
            ),
          )}
          {busy && (
            <p className="flex items-center gap-1.5 px-1 text-xs text-dust" aria-label="Kairo écrit">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#f5a524]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#f5a524] [animation-delay:120ms]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#f5a524] [animation-delay:240ms]" />
            </p>
          )}
        </div>

        <form onSubmit={submit} className="border-t border-ivory/10 px-6 pb-5 pt-4">
          <label htmlFor="interrogation-answer" className="sr-only">
            Votre réponse
          </label>
          <textarea
            id="interrogation-answer"
            ref={input}
            rows={3}
            value={value}
            disabled={busy || done}
            placeholder={done ? 'Affaire classée.' : busy ? 'Kairo écrit…' : 'Votre réponse…'}
            onChange={(e) => {
              setValue(e.target.value);
              trackInput(metrics.current, e.target.value, performance.now());
            }}
            onPaste={() => {
              metrics.current.pasted = true;
            }}
            onKeyDown={onKeyDown}
            className="w-full resize-none border border-ivory/20 bg-ink px-3 py-2 text-sm text-ivory placeholder:text-ivory/40 focus:border-brass focus:outline-none disabled:opacity-50"
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-[11px] text-dust">Entrée pour envoyer · Maj+Entrée : nouvelle ligne</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={quit}
                className="border border-ivory/30 px-4 py-2 text-xs uppercase tracking-[0.15em] text-ivory/80 transition hover:border-brass hover:text-brass"
              >
                Quitter
              </button>
              <button
                type="submit"
                disabled={busy || done || !value.trim()}
                className="bg-brass px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-ink transition hover:bg-ivory disabled:opacity-40"
              >
                Envoyer
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}

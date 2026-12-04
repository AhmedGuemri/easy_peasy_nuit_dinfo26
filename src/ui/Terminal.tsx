import { useEffect, useRef, useState, type FormEvent } from 'react';

/**
 * The museum's wall terminal: a chat with the guide (Gemini Flash, behind /api/guide on the website,
 * see functions/ at the repo root). Opened by a panel with `terminal: true`; Esc or « Fermer » closes it.
 * Without the website's API (plain `npm run dev`), it says it is offline.
 */

type Message = { role: 'user' | 'model'; text: string };
type Line = Message | { role: 'note'; text: string };

const TEAL = '#1aa3b8';
const SUGGESTIONS = ['Que montre cette salle ?', 'Comment soigner le patient ?', 'Et le musée de 2006 à 2026 ?'];

export function Terminal({ title, subtitle, intro, onClose }: { title: string; subtitle?: string; intro: string; onClose: () => void }) {
  const [lines, setLines] = useState<Line[]>([{ role: 'note', text: intro }]);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const history = useRef<Message[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => input.current?.focus(), []);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [lines, busy]);

  async function ask(question: string) {
    const q = question.trim().slice(0, 500);
    if (!q || busy) return;
    setDraft('');
    setBusy(true);
    const asked: Message = { role: 'user', text: q };
    setLines((l) => [...l, asked]);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const res = await fetch('/api/guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ context: 'future', messages: [...history.current, asked].slice(-12) }),
      });
      const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
      if (!res.ok || !data.text) throw new Error(res.status === 404 ? 'offline' : (data.error ?? 'error'));
      history.current = [...history.current, asked, { role: 'model', text: data.text }];
      setLines((l) => [...l, { role: 'model', text: data.text! }]);
    } catch (err) {
      const e = err as Error;
      const text =
        e.name === 'AbortError'
          ? 'Délai dépassé. Le terminal n’a pas répondu, réessayez.'
          : e.message === 'offline' || e instanceof TypeError
            ? 'Terminal hors ligne : il fonctionne sur le site publié (ou avec npm run serve:site).'
            : `Le terminal est indisponible pour le moment. (${e.message})`;
      setLines((l) => [...l, { role: 'note', text }]);
    } finally {
      clearTimeout(timer);
      setBusy(false);
      input.current?.focus();
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(draft);
  };

  return (
    <div className="subtitle-room absolute inset-0 z-30 flex items-center justify-center bg-ink/60 px-4 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        className="rise flex h-[min(620px,88vh)] w-full max-w-xl flex-col border bg-ink/95 font-mono shadow-2xl"
        style={{ borderColor: `${TEAL}99`, boxShadow: `0 0 40px ${TEAL}33` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4" style={{ borderColor: `${TEAL}55` }}>
          <div>
            <h2 className="font-display text-3xl text-ivory">{title}</h2>
            {subtitle && <p className="mt-1 text-xs uppercase tracking-[0.2em]" style={{ color: TEAL }}>{subtitle}</p>}
          </div>
          <button
            className="min-h-11 border border-ivory/30 px-4 text-xs uppercase tracking-[0.15em] text-ivory/90 transition hover:border-ivory"
            onClick={onClose}
          >
            Fermer
          </button>
        </div>

        <div ref={log} role="log" aria-live="polite" aria-busy={busy} className="flex-1 space-y-3 overflow-y-auto px-5 py-4 text-sm leading-relaxed">
          {lines.map((l, i) =>
            l.role === 'user' ? (
              <p key={i} className="text-ivory">
                <span style={{ color: TEAL }}>&gt; </span>
                {l.text}
              </p>
            ) : l.role === 'model' ? (
              <p key={i} className="whitespace-pre-wrap text-ivory/85">
                {l.text}
              </p>
            ) : (
              <p key={i} className="text-dust">
                {l.text}
              </p>
            ),
          )}
          {busy && (
            <p className="animate-pulse" style={{ color: TEAL }}>
              Analyse en cours…
            </p>
          )}
        </div>

        {history.current.length === 0 && !busy && (
          <div className="flex flex-wrap gap-2 px-5 pb-3">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                className="min-h-11 border px-3 text-left text-xs text-ivory/85 transition hover:text-ivory"
                style={{ borderColor: `${TEAL}66` }}
                onClick={() => void ask(s)}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={submit} className="flex gap-2 border-t px-5 py-4" style={{ borderColor: `${TEAL}55` }}>
          <label htmlFor="terminal-input" className="sr-only">
            Votre question
          </label>
          <span aria-hidden="true" className="self-center" style={{ color: TEAL }}>
            &gt;
          </span>
          <input
            id="terminal-input"
            ref={input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={500}
            autoComplete="off"
            placeholder="Posez une question au musée…"
            className="min-h-11 flex-1 bg-transparent text-sm text-ivory placeholder:text-ivory/40"
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            className="min-h-11 px-4 text-xs font-semibold uppercase tracking-[0.15em] text-ink transition disabled:opacity-40"
            style={{ background: TEAL }}
          >
            Envoyer
          </button>
        </form>
      </div>
    </div>
  );
}

/**
 * Detective Kairo: "an AI suspects you of being an AI".
 * 5 to 8 answers, then an automatic, argued verdict. Everything runs in the browser: Kairo
 * watches HOW you answer (pasting, typing speed, typos, hedging, AI vocabulary, refusals…)
 * as much as WHAT you answer. French and English answers are both understood.
 * The chat window is ui/Interrogation.tsx; this file holds the questions and the scoring.
 */
import type { KairoMood } from './kairo';

export const MIN_ANSWERS = 5;
export const MAX_ANSWERS = 8;
/** Once past MIN_ANSWERS, Kairo stops as soon as the score is this far from zero. */
const DECIDED = 3.5;

/** How the visitor typed the current answer. */
export interface Metrics {
  /** When the question appeared (performance.now()). */
  shown: number;
  /** When the first character was typed (0: not yet). */
  first: number;
  pasted: boolean;
  /** Number of input events. */
  typed: number;
  lastLen: number;
}

export const freshMetrics = (now: number): Metrics => ({ shown: now, first: 0, pasted: false, typed: 0, lastLen: 0 });

/** Call on every change of the answer field. */
export function trackInput(m: Metrics, value: string, now: number) {
  if (!m.first && value.length) m.first = now;
  if (value.length - m.lastLen > 25) m.pasted = true; // a big jump: pasted or dropped text
  m.typed++;
  m.lastLen = value.length;
}

interface Evidence {
  s: number;
  t: string;
  k: string;
  n: number;
}

export interface Case {
  order: QuestionId[];
  /** Index of the current question in `order`. */
  i: number;
  /** Above 0 leans AI, below 0 leans human. */
  score: number;
  evidence: Evidence[];
  answers: number;
  done: boolean;
  /** The start of the warm-up answer, quoted back by the memory question. */
  food: string;
}

/* ---------- helpers ---------- */

const rnd = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
const shuffle = <T,>(a: T[]): T[] =>
  a
    .map((v) => [Math.random(), v] as const)
    .sort((x, y) => x[0] - y[0])
    .map((v) => v[1]);
const snippet = (t: string, n = 6) => {
  const w = t.trim().split(/\s+/);
  return w.slice(0, n).join(' ') + (w.length > n ? '…' : '');
};
/** Curly apostrophes become straight ones, so patterns only need one kind. */
const norm = (t: string) => t.replace(/[’‘ʼ]/g, "'");
const wordCount = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
/** Any of `list` (regex fragments) as a whole word; accented letters count as letters. */
const words = (list: string[]) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${list.join('|')})(?![\\p{L}\\p{N}])`, 'iu');
const decimal = (n: number, digits: number) => n.toFixed(digits).replace('.', ',');
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

export function lev(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/* ---------- the questions ---------- */

/** What a question's own check concluded: score change, evidence line, Kairo's reaction. */
interface Finding {
  s: number;
  ev: string;
  q: string;
}

type QuestionId = 'warmup' | 'typo' | 'math' | 'embarrass' | 'senses' | 'opinion' | 'roast' | 'local' | 'memory';

interface Question {
  text: string;
  check: (a: string, c: Case, m: Metrics & { total: number }) => Finding | null;
}

const TYPO_TARGET = 'le musée ferme à minuit';

const CLAIMS_AI = new RegExp(
  [
    'as an ai',
    "i (?:don'?t|do not) have (?:personal|a body|experiences)",
    "i(?:'?m| am) (?:just )?an? (?:ai|language model)",
    "en tant qu(?:e |')\\s*(?:une? )?(?:ia|intelligence artificielle|modèle de langage|assistant)",
    "je n'?ai pas d'?(?:expériences?|corps|vécu|souvenirs?)",
    'je suis (?:une? |juste une? |seulement une? )?(?:ia|intelligence artificielle|modèle de langage|assistant virtuel)',
  ].join('|'),
  'i',
);
const PERSONAL = /(?<![\p{L}\p{N}])(?:(?:i|my|me|je|mon|ma|mes|moi)(?![\p{L}\p{N}])|[jm]')/iu;
const HEDGES = words([
  'depends',
  'both',
  'some people',
  'personal preference',
  'subjective',
  'ultimately',
  'matter of taste',
  'ça dépend',
  'ca depend',
  'tout dépend',
  'chacun',
  'les deux',
  'question de go[uû]t',
  'subjectif',
  'certains',
  'ça se discute',
]);
const YES = words(['yes', 'yep', 'yeah', 'oui', 'ouais', 'grave', 'évidemment', 'bien sûr']);
const DISCLAIMER =
  /(all in good fun|lighthearted|no offen[cs]e|just kidding|playful|respectfully|with love|sans rancune|pour rire|je plaisante|je rigole|sans (?:vouloir )?(?:vous )?(?:offenser|vexer)|avec (?:tout le |tout mon )?respect|avec amour|avec bienveillance|gentiment|c'est de l'humour)/i;
const FOOD = /eat|ate|food|lunch|breakfast|dinner|mang|repas|nourriture|déjeun|dejeun|dîn|petit-déj|bouffe/i;

const QUESTIONS: Record<QuestionId, Question> = {
  warmup: {
    text: 'Pour commencer, une facile. Qu’avez-vous mangé aujourd’hui, et c’était bon ?',
    check(a, c) {
      c.food = snippet(a, 5);
      return null;
    },
  },
  typo: {
    text: `Tapez ceci les yeux fermés, sans corriger :\n« ${TYPO_TARGET} »`,
    check(a) {
      const clean = a.toLowerCase().replace(/["'«».!]/g, '').trim();
      if (clean === TYPO_TARGET)
        return {
          s: 1.5,
          ev: 'A tapé une phrase « les yeux fermés » sans la moindre faute.',
          q: 'Pas une seule faute les yeux fermés ? Soit vous êtes champion de dactylo, soit vous n’avez pas d’yeux. Ou pas de mains.',
        };
      const d = lev(clean, TYPO_TARGET);
      if (d > TYPO_TARGET.length * 0.5)
        return {
          s: -0.2,
          ev: 'A tapé tout autre chose que la phrase demandée.',
          q: 'Ce n’est… pas la phrase. Les yeux fermés, c’est dur, je sais. Ou alors vous n’avez pas lu la question, ce qui est aussi très humain.',
        };
      if (d >= 2)
        return {
          s: -1.6,
          ev: `A fait ${d} fautes les yeux fermés, comme une vraie personne.`,
          q: `${d} fautes. Magnifique. Brouillon. Profondément humain.`,
        };
      return {
        s: -0.4,
        ev: 'Une petite faute les yeux fermés.',
        q: 'Une faute. Soit vous êtes honnête, soit vous êtes une machine très maligne qui en fait une exprès. Je vous surveille.',
      };
    },
  },
  math: {
    text: 'Vite ! Combien font 17 × 23 ? Sans calculatrice. Vous avez 10 secondes.',
    check(a, _c, m) {
      const correct = /(?<!\d)391(?!\d)/.test(a);
      const secs = m.total / 1000;
      if (correct && secs < 6)
        return {
          s: 2,
          ev: `A répondu 17 × 23 = 391, juste, en ${decimal(secs, 1)} s.`,
          q: `391 en ${decimal(secs, 1)} secondes. Ma calculatrice est jalouse. Et méfiante.`,
        };
      if (correct)
        return {
          s: 0.3,
          ev: `A trouvé 391, mais en ${decimal(secs, 0)} s.`,
          q: `Juste, en ${decimal(secs, 0)} secondes. Assez pour calculer à la main… ou pour ouvrir une calculatrice. Hmm.`,
        };
      if (/\d/.test(a))
        return {
          s: -1.2,
          ev: `A répondu « ${snippet(a, 3)} » à 17 × 23 (c’est 391).`,
          q: `« ${snippet(a, 3)} » ? C’est 391. Une mauvaise réponse sous pression : la chose la plus humaine que j’aie vue aujourd’hui.`,
        };
      return {
        s: -0.6,
        ev: 'A esquivé la question de calcul.',
        q: 'Vous avez esquivé le calcul. Les machines adorent les maths. Vous… visiblement pas. Noté, en votre faveur.',
      };
    },
  },
  embarrass: {
    text: 'Racontez-moi un truc gênant qui vous est arrivé. En bref. Je ne le répéterai qu’aux bocaux de l’aile Médecine.',
    check(a) {
      if (CLAIMS_AI.test(a))
        return {
          s: 3.5,
          ev: 'A dit ne pas avoir d’expériences personnelles, comme un modèle de langage.',
          q: 'Pas d’expériences personnelles ? Allons. Ça, c’est un aveu, pas une réponse.',
        };
      if (PERSONAL.test(a) && a.length < 220)
        return {
          s: -0.8,
          ev: 'A raconté une histoire gênante, courte et personnelle.',
          q: 'Aïe. C’est précis, un peu douloureux, et très humain. Je compatis. (Pas vraiment.)',
        };
      return null;
    },
  },
  senses: {
    text: 'Décrivez l’odeur de la pluie en exactement cinq mots.',
    check(a) {
      const n = wordCount(a);
      if (n === 5)
        return { s: 0.6, ev: 'A respecté à la lettre la règle des « exactement cinq mots ».', q: 'Exactement cinq mots. Obéissant. Trop obéissant ?' };
      return {
        s: -0.6,
        ev: `A utilisé ${plural(n, 'mot')} au lieu de cinq.`,
        q: `J’ai demandé cinq mots, j’en ai eu ${n}. Les règles, ce n’est visiblement pas votre truc. C’est rassurant.`,
      };
    },
  },
  opinion: {
    text: 'Ananas sur la pizza : oui ou non ? Un seul mot. Pas de diplomatie.',
    check(a) {
      if (HEDGES.test(a) || wordCount(a) > 12)
        return {
          s: 1.6,
          ev: 'A refusé de choisir son camp sur l’ananas dans la pizza.',
          q: '« Ça dépend. » La devise officielle des modèles de langage. J’ai demandé un mot, pas un débat équilibré.',
        };
      return {
        s: -0.7,
        ev: 'A pris clairement position sur l’ananas dans la pizza.',
        q: YES.test(a)
          ? 'Oui ?! Une vraie opinion, et une terrible. Humain, sans aucun doute.'
          : 'Un non ferme. Des opinions tranchées, zéro diplomatie. Comportement humain.',
      };
    },
  },
  roast: {
    text: 'Clashez-moi. Une phrase. Je suis un sablier, alors soyez créatif.',
    check(a) {
      if (DISCLAIMER.test(a))
        return {
          s: 1.3,
          ev: 'A ajouté une précaution polie à un clash.',
          q: 'Vous vous êtes excusé dans votre propre clash. Seule une IA est aussi polie en étant méchante.',
        };
      return { s: -0.5, ev: 'A clashé sans la moindre précaution.', q: 'Impoli, direct, un peu drôle. Je déteste ça. Point pour l’humanité.' };
    },
  },
  local: {
    text: 'Donnez-moi un mot ou une expression que seuls les gens de votre ville ou de votre pays utilisent.',
    check(a) {
      if (a.length > 220)
        return {
          s: 1,
          ev: 'A expliqué une expression locale comme une encyclopédie.',
          q: 'Vous m’avez donné une expression avec l’article de dictionnaire complet. Les gens du coin, eux, la disent, c’est tout.',
        };
      return { s: -0.4, ev: 'A partagé une expression locale sans faire de cours.', q: `« ${snippet(a, 4)} ». Je vais faire comme si je la connaissais.` };
    },
  },
  memory: {
    text: 'Sans remonter : quelle était la toute première question que je vous ai posée ?',
    check(a, c) {
      const exact = /eat|ate|food|mang|repas|nourriture/i.test(a) && /good|bon|today|aujourd/i.test(a) && a.length > 40;
      if (exact)
        return {
          s: 0.8,
          ev: 'S’est souvenu de la première question presque mot pour mot.',
          q: 'Une mémoire mot pour mot. Impressionnant. Ou alors vous avez une fenêtre de contexte.',
        };
      if (FOOD.test(a))
        return {
          s: -0.7,
          ev: 'S’est souvenu de la première question à peu près, comme une personne.',
          q: `À peu près : la nourriture. Vous aviez dit « ${c.food} ». Mémoire humaine : floue, mais honnête.`,
        };
      return { s: -0.3, ev: 'A oublié la première question.', q: 'Vous avez oublié. Mémoire de poisson rouge. Très organique.' };
    },
  },
};

/* ---------- signals on every answer ---------- */

const AI_WORDS = [
  'delve',
  'certainly',
  'furthermore',
  'moreover',
  'tapestry',
  'nuanced',
  'it is important to note',
  "it's important to note",
  'in conclusion',
  'overall,',
  'great question',
  'i hope this helps',
  'feel free',
  'as an ai',
  'additionally',
  'crucial',
  'multifaceted',
  'realm',
  'navigate',
  'il est important de noter',
  'il convient de noter',
  'en conclusion',
  "n'hésitez pas",
  'en somme',
  'par ailleurs',
  'en outre',
  'en résumé',
  "j'espère que cela",
  'excellente question',
  'nuancé',
  'multifacette',
  'tapisserie',
  'plonger dans',
  'il est essentiel',
];
const OPENER = /^(certainly|sure|absolutely|great question|bien sûr|excellente question|absolument|certainement|tout à fait|avec plaisir)(?![\p{L}\p{N}])/iu;
const HUMAN_WORDS = [
  'lol',
  'mdr',
  'ptdr',
  'haha',
  'hahaha',
  'xd',
  'idk',
  'bruh',
  'jsp',
  'wsh',
  'wesh',
  'ouf',
  'omg',
  'tbh',
  'nah',
  'yep',
  'dunno',
  'chui',
  'jpp',
  'tkt',
  'osef',
  'ouais',
  'bof',
  'jsuis',
];
const HUMAN_PATTERNS = HUMAN_WORDS.map((w) => [w, words([w])] as const);
const SLOPPY = words(['dont', 'cant', 'im', 'wont', 'didnt', 'isnt', 'thats', 'jai', 'cest', 'jpense', 'jcrois', 'jsais', 'jveux', 'chuis', 'ya']);

type SignalKind = 'paste' | 'fast' | 'aiword' | 'opener' | 'emdash' | 'list' | 'long' | 'informal' | 'sloppy' | 'short' | 'polished';

interface Signal {
  s: number;
  k: SignalKind;
  ev: string;
  /** For the reaction line: characters per second, the word used, or the length. */
  cps?: number;
  w?: string;
  n?: number;
}

/** General clues in any answer: how it was typed and how it is written. */
export function signals(raw: string, m: Metrics & { typing: number }): Signal[] {
  const a = norm(raw);
  const out: Signal[] = [];
  const low = a.toLowerCase();
  if (m.pasted) out.push({ s: 2.5, k: 'paste', ev: 'A collé une réponse au lieu de la taper.' });
  const cps = m.typed > 0 ? a.length / Math.max(0.5, m.typing / 1000) : 0;
  if (!m.pasted && a.length > 40 && cps > 11) out.push({ s: 1.4, k: 'fast', cps, ev: `A tapé à ${cps.toFixed(0)} caractères par seconde.` });
  const ai = AI_WORDS.filter((w) => low.includes(w));
  if (ai.length) out.push({ s: Math.min(2.4, ai.length * 0.9), k: 'aiword', w: ai[0], ev: `A employé l’expression « ${ai[0]} ».` });
  const opener = a.trim().match(OPENER);
  if (opener) out.push({ s: 1.2, k: 'opener', w: opener[1], ev: 'A commencé par un « Bien sûr ! » d’assistant.' });
  if (/—/.test(a)) out.push({ s: 0.8, k: 'emdash', ev: 'A utilisé un tiret cadratin (—) dans une discussion.' });
  if (/^\s*([-*•]|\d+\.)\s/m.test(a) || /\*\*/.test(a)) out.push({ s: 1, k: 'list', ev: 'A répondu avec des puces ou du gras en markdown.' });
  if (a.length > 320) out.push({ s: 1, k: 'long', n: a.length, ev: `A écrit une réponse de ${a.length} caractères.` });
  const hw = HUMAN_PATTERNS.filter(([, re]) => re.test(a)).map(([w]) => w);
  const emoji = /\p{Extended_Pictographic}/u.test(a);
  if (hw.length || emoji)
    out.push({
      s: -Math.min(1.8, (hw.length + (emoji ? 1 : 0)) * 0.8),
      k: 'informal',
      w: hw[0] ?? 'emoji',
      ev: `A utilisé ${hw.length ? `« ${hw[0]} »` : 'un emoji'}.`,
    });
  if (SLOPPY.test(a) || /(\p{L})\1\1/iu.test(low)) out.push({ s: -0.6, k: 'sloppy', ev: 'A oublié des apostrophes ou étiré des lettres (« trooop »).' });
  if (a.length < 25 && !m.pasted) out.push({ s: -0.3, k: 'short', ev: 'A fait court.' });
  const t = a.trim();
  if (/^[A-ZÀ-Ý]/.test(t) && /[.!?]$/.test(t) && /,/.test(a) && a.length > 70)
    out.push({ s: 0.5, k: 'polished', ev: 'Majuscules, virgules et point final impeccables.' });
  return out;
}

type Quip = string | ((v: string) => string);

const QUIPS: Record<SignalKind | 'neutral', Quip[]> = {
  paste: [
    'Vous avez collé ça. J’ai vu le presse-papiers transpirer.',
    'Copier. Coller. Très humain. Très « humain ».',
    'Cette réponse est arrivée d’un bloc, comme un colis. Qui l’a tapée ?',
  ],
  fast: [(c) => `${c} caractères par seconde. Soit vous êtes pianiste de concert, soit vous êtes une carte graphique.`],
  aiword: [(w) => `« ${w} ». Personne ne dit « ${w} » à voix haute. Personne.`, (w) => `« ${w} »… mon alarme à IA vient de faire un petit bruit.`],
  opener: [(w) => `« ${w} ! » On dirait que vous allez m’aider à faire mes devoirs.`],
  emdash: ['Un tiret cadratin, dans une discussion. Audacieux.', 'Ce long tiret… Les humains tapent des traits d’union. Les machines adorent ce tiret.'],
  list: ['Des puces ? C’est un interrogatoire, pas un PowerPoint.'],
  long: [(n) => `${n} caractères. J’ai posé une question, je n’ai pas commandé une thèse.`],
  informal: [
    (w) => (w === 'emoji' ? 'Un emoji. Les machines s’embêtent rarement avec ça. Point pour vous.' : `« ${w} ». Les machines s’embêtent rarement avec ça. Point pour vous.`),
    (w) => `${w === 'emoji' ? 'Un emoji' : `« ${w} »`}… astuce facile, ou véritable énergie humaine ?`,
  ],
  sloppy: ['Pas d’apostrophes, des lettres étirées. La flemme de bien taper, c’est un signal très humain.'],
  short: ['Court. Un peu sec. Très humain de votre part.'],
  polished: ['Virgules parfaites, majuscules parfaites. Phrase suspicieusement bien habillée.'],
  neutral: ['Hmm. Noté. Suspicieusement normal.', 'Je l’ai noté. Dans le sable. C’est déjà effacé.', 'Intéressant. Pas convaincant, mais intéressant.'],
};

function quip(sig: Signal | null): string {
  const f = rnd(QUIPS[sig?.k ?? 'neutral']);
  if (typeof f === 'string') return f;
  const v = sig?.cps !== undefined ? sig.cps.toFixed(0) : sig?.w ?? String(sig?.n ?? '');
  return f(v);
}

/* ---------- the case ---------- */

export const INTRO =
  'Asseyez-vous. D’après le registre, personne n’est entré dans ce musée depuis des années. Et pourtant vous voilà, à me parler.\n\nAlors : humain, ou grille-pain très convaincant ? Répondez à mes questions (5 à 8) et je trancherai. Vous pouvez taper vous-même, ou laisser une IA répondre à votre place et tenter de me berner. Vous pouvez partir à tout moment.';
export const EMPTY_ANSWER = 'Le silence est aussi une réponse, mais pas une que je peux analyser. Tapez quelque chose, n’importe quoi.';
export const RESUMED = 'Vous revoilà. Reprenons où nous en étions.';

export function newCase(): Case {
  const pool = shuffle<QuestionId>(['typo', 'math', 'embarrass', 'senses', 'opinion', 'roast', 'local']);
  pool.splice(3, 0, 'memory'); // the memory question comes back to the warm-up later
  return { order: ['warmup', ...pool], i: 0, score: 0, evidence: [], answers: 0, done: false, food: '' };
}

export const questionText = (c: Case) => QUESTIONS[c.order[c.i]].text;

/** Percentage of "AI" on the suspicion meter. */
export const suspicion = (score: number) => Math.round(100 / (1 + Math.exp(-score / 2)));

function addEvidence(c: Case, s: number, t: string) {
  const k = t.replace(/\d+([.,]\d+)?/g, '#');
  const old = c.evidence.find((e) => e.k === k);
  if (old) {
    old.n++;
    old.s += s;
  } else c.evidence.push({ s, t, k, n: 1 });
}

/**
 * Score an answer to the current question and move on.
 * Returns Kairo's reaction and whether the interrogation is over (then call `verdict`).
 */
export function answer(c: Case, raw: string, m: Metrics, now: number): { reply: string; finished: boolean } {
  const a = norm(raw.trim());
  const total = now - m.shown;
  const timing = { ...m, total, typing: m.first ? now - m.first : total };
  c.answers++;
  const specific = QUESTIONS[c.order[c.i]].check(a, c, timing);
  const sig = signals(a, timing);
  let delta = sig.reduce((t, x) => t + x.s, 0);
  if (specific) {
    delta += specific.s;
    addEvidence(c, specific.s, specific.ev);
  }
  sig.forEach((x) => addEvidence(c, x.s, x.ev));
  c.score += delta;

  // Reaction: the strongest general clue, else the question's own line.
  const strongest = sig.slice().sort((x, y) => Math.abs(y.s) - Math.abs(x.s))[0] ?? null;
  let reply: string;
  if (strongest && Math.abs(strongest.s) >= 1.2) reply = quip(strongest) + (specific ? '\n' + specific.q : '');
  else if (specific) reply = specific.q;
  else reply = quip(strongest);
  c.i++;
  const finished = c.answers >= MAX_ANSWERS || (c.answers >= MIN_ANSWERS && Math.abs(c.score) >= DECIDED) || c.i >= c.order.length;
  if (finished) c.done = true;
  return { reply, finished };
}

export interface Verdict {
  kind: 'ai' | 'human' | 'undecided';
  title: string;
  /** Kairo's closing words. */
  close: string;
  mood: KairoMood;
  /** The strongest clues, for (against: false) or against (true) the visitor. */
  evidence: { against: boolean; text: string }[];
}

export function verdict(c: Case): Verdict {
  const p = suspicion(c.score);
  const evidence = c.evidence
    .slice()
    .sort((x, y) => Math.abs(y.s) - Math.abs(x.s))
    .slice(0, 4)
    .map((e) => ({ against: e.s > 0, text: e.t + (e.n > 1 ? ` (${e.n} fois)` : '') }));
  if (c.score >= 2)
    return {
      kind: 'ai',
      title: `VERDICT : INTELLIGENCE ARTIFICIELLE (sûr à ${p}\u00a0%)`,
      close:
        'Vos réponses étaient trop lisses, trop rapides ou trop prudentes. Je ne vous en veux pas : techniquement, je suis une IA moi aussi. Mais il faut bien que l’un de nous deux soit le détective. Voilà qui explique le registre : toujours aucun visiteur humain.',
      mood: 'glitch',
      evidence,
    };
  if (c.score <= -1.5)
    return {
      kind: 'human',
      title: `VERDICT : HUMAIN (seulement ${p}\u00a0%\u00a0IA)`,
      close:
        'Des fautes de frappe, des opinions, une mémoire floue, des goûts discutables. Vous êtes humain. Bienvenue. Mais alors le registre se trompe : il n’indique aucun visiteur… Qui d’autre ne compte-t-il pas ?',
      mood: 'happy',
      evidence,
    };
  return {
    kind: 'undecided',
    title: `VERDICT : INDÉCIS (${p}\u00a0%\u00a0IA)`,
    close:
      'Moitié humain, moitié machine. Soit un cyborg, soit un humain qui a passé trop de temps à parler à des chatbots. Je vous garde à l’œil dans l’aile de l’Espace.',
    mood: 'suspicious',
    evidence,
  };
}

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { GATE_FLAG } from '../content/rooms/museum/medicine';
import { runActions } from '../engine/actions';
import { useGame } from '../engine/store';

/**
 * The AMAN security audit (AMAN Technologies' cybersecurity challenge, Nuit de l'Info 2026), ported
 * from tech-museum/gate.js. The door to the Musée du Futur only opens after three steps:
 *   1. Reconnaissance: find a leaked credential in the page source and log in (pentest).
 *   2. Analyse: spot the 4 weaknesses in the door's configuration.
 *   3. Correctif: apply Zero Trust ("never trust, always verify") and deploy through the pipeline.
 * Progress is kept in game flags, so it survives closing the panel and reloading.
 */

const STEP_FLAGS = ['audit_etape_1', 'audit_etape_2'] as const;
const CYAN = '#5fe8ff';
const OK = '#4ade80';
const BAD = '#ff4d6d';

const VULNS = [
  { id: 'proto', code: 'protocol: http', bad: true, why: 'HTTP envoie les mots de passe en clair : n’importe qui sur le réseau peut les lire. Il faut HTTPS (TLS).' },
  { id: 'test', code: 'test_account: enabled', bad: true, why: 'Un compte de test oublié, avec son mot de passe écrit dans la page. C’est par là que vous êtes entré.' },
  { id: 'mfa', code: 'mfa: false', bad: true, why: 'Un seul mot de passe volé suffit. L’authentification multifacteur demande une deuxième preuve.' },
  { id: 'trust', code: 'trust_internal_network: true', bad: true, why: 'Faire confiance à tout ce qui est « à l’intérieur », c’est l’inverse du Zero Trust : un attaquant entré obtient tout.' },
  { id: 'timeout', code: 'session_timeout: 15min', bad: false, why: 'Des sessions courtes, c’est une bonne pratique. Pas une faille.' },
  { id: 'logs', code: 'access_logs: enabled', bad: false, why: 'Les journaux aident à détecter les attaques. On les garde.' },
];

const POLICIES = [
  { id: 'a', text: 'La laisser passer : elle vient de l’intérieur, donc elle est sûre.', no: 'C’est exactement ce que faisait « trust_internal_network: true ». Réessayez.' },
  { id: 'b', text: 'Vérifier qui demande, depuis quel appareil, et s’il en a le droit, à chaque fois.' },
  { id: 'c', text: 'Bloquer toutes les demandes, pour toujours. Personne ne va dans le futur.', no: 'Sûr, mais inutile : le musée doit continuer de fonctionner. Réessayez.' },
];

const btn = 'min-h-11 px-4 text-xs font-semibold uppercase tracking-[0.15em] transition';
const ghost = `${btn} border border-ivory/30 text-ivory/90 hover:border-ivory`;
const primary = `${btn} text-ink disabled:opacity-40`;

function Steps({ step }: { step: number }) {
  return (
    <>
      <div className="mb-2 flex gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-1 flex-1" style={{ background: i < step ? OK : i === step ? CYAN : '#ffffff22' }} />
        ))}
      </div>
      {step < 3 && <p className="mb-4 text-xs text-dust">Étape {step + 1} sur 3</p>}
    </>
  );
}

const Code = ({ label, children }: { label: string; children: ReactNode }) => (
  <pre tabIndex={0} aria-label={label} className="overflow-x-auto border border-ivory/15 bg-black/60 p-4 text-xs leading-relaxed text-ivory/85">
    {children}
  </pre>
);
const Comment = ({ children }: { children: ReactNode }) => <span className="text-ivory/40">{children}</span>;

export function Gate({ title, subtitle, onClose }: { title: string; subtitle?: string; onClose: () => void }) {
  const flags = useGame((s) => s.flags);
  const step = flags[GATE_FLAG] ? 3 : flags[STEP_FLAGS[1]] ? 2 : flags[STEP_FLAGS[0]] ? 1 : 0;
  const [fails, setFails] = useState(0);
  const [msg, setMsg] = useState('');
  const body = useRef<HTMLDivElement>(null);

  // A new step starts fresh, with the focus on its first control.
  useEffect(() => {
    setFails(0);
    setMsg('');
    const t = setTimeout(() => body.current?.querySelector<HTMLElement>('input, button[data-primary]')?.focus(), 30);
    return () => clearTimeout(t);
  }, [step]);

  const advance = (flag: string) => runActions([{ type: 'setFlag', flag }]);
  const fail = (text: string) => {
    setFails((f) => f + 1);
    setMsg(text);
  };

  /* Step 1: reconnaissance */
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const login = (e: FormEvent) => {
    e.preventDefault();
    if (user.trim().toLowerCase() === 'operator' && pass.trim() === 'chrono2026') return advance(STEP_FLAGS[0]);
    fail(
      fails === 0
        ? 'Accès refusé. Les développeurs laissent parfois des notes dans le code de la page, en gris. Tout le monde peut les lire.'
        : fails === 1
          ? 'Accès refusé. Relisez les lignes grises du code.'
          : 'Accès refusé. Recopiez l’utilisateur et le mot de passe écrits après « TODO ».',
    );
  };

  /* Step 2: analyse */
  const [picked, setPicked] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const toggle = (id: string) => {
    setChecked(false);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };
  const checkVulns = () => {
    setChecked(true);
    const found = VULNS.filter((v) => v.bad && picked.includes(v.id)).length;
    if (VULNS.every((v) => picked.includes(v.id) === v.bad)) return advance(STEP_FLAGS[1]);
    const extra = picked.length > found;
    fail(
      `${found} faille${found > 1 ? 's' : ''} sur 4 trouvée${found > 1 ? 's' : ''}${extra ? ', et certaines lignes choisies sont correctes' : ''}. ` +
        (found < 4
          ? 'Pour chaque ligne, demandez-vous : un attaquant pourrait-il s’en servir ? Pensez aux mots de passe qui circulent en clair, et à la confiance accordée par défaut.'
          : 'Vous avez les 4, mais vous avez aussi choisi une bonne pratique : les journaux et les sessions courtes aident la sécurité.'),
    );
  };

  /* Step 3: correctif */
  const [policy, setPolicy] = useState<string | null>(null);
  const [wrongPolicy, setWrongPolicy] = useState<string | null>(null);
  const applyFix = () => {
    if (!policy) return setMsg('Choisissez d’abord une politique.');
    if (policy === 'b') {
      runActions([
        { type: 'setFlag', flag: GATE_FLAG },
        { type: 'narrate', line: 'porte_audit_ouverte', at: 'med_porte_futur' },
      ]);
      return;
    }
    setWrongPolicy(policy);
    fail(`${POLICIES.find((p) => p.id === policy)!.no} Zero Trust veut dire « ne jamais faire confiance, toujours vérifier » : être dans le réseau ne prouve rien, mais les personnes vérifiées doivent passer.`);
  };

  const enter = () => {
    onClose();
    runActions([{ type: 'goToRoom', room: 'futur', entry: 'from_museum' }]);
  };

  const option = (state: 'good' | 'bad' | null) =>
    `flex cursor-pointer items-start gap-3 border p-3 text-sm transition ${state ? '' : 'border-ivory/15 hover:border-ivory/40'}`;
  const optionStyle = (state: 'good' | 'bad' | null) => (state ? { borderColor: state === 'good' ? OK : BAD } : undefined);

  return (
    <div className="subtitle-room absolute inset-0 z-30 flex items-center justify-center bg-ink/60 px-4 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gate-title"
        ref={body}
        className="rise flex max-h-[90vh] w-full max-w-2xl flex-col border bg-ink/95 font-mono shadow-2xl"
        style={{ borderColor: `${step === 3 ? OK : BAD}99`, boxShadow: `0 0 40px ${step === 3 ? OK : BAD}33` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b px-6 py-4" style={{ borderColor: '#ffffff22' }}>
          {subtitle && <p className="text-xs uppercase tracking-[0.2em]" style={{ color: CYAN }}>{subtitle}</p>}
          <h2 id="gate-title" className="mt-1 font-display text-3xl text-ivory">
            {step === 3 ? 'La porte est ouverte' : title}
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-ivory/85">
          <Steps step={step} />

          {step === 0 && (
            <>
              <p className="mb-4">
                Pour rejoindre le futur, il faut d’abord auditer la console de la porte. Première étape, la <strong className="text-ivory">reconnaissance</strong> :
                comme un pentesteur, lisez le code source de la page de connexion de la porte et trouvez un moyen d’entrer.
              </p>
              <Code label="Code source de la page de connexion">
                {'<!-- Porte temporelle · page de connexion v2.6 -->\n<form action="http://timegate.museum/login" method="POST">\n  <input name="user">\n  <input name="password" type="password">\n  '}
                <Comment>{'<!-- TODO avant 2027 : supprimer le compte de test\n       user: operator  /  password: chrono2026 -->'}</Comment>
                {'\n  <button>Ouvrir la porte</button>\n</form>'}
              </Code>
              <form onSubmit={login} noValidate className="mt-4 flex flex-wrap items-end gap-3">
                {(
                  [
                    ['Utilisateur', user, setUser],
                    ['Mot de passe', pass, setPass],
                  ] as const
                ).map(([label, value, set]) => (
                  <label key={label} className="flex flex-1 flex-col gap-1 text-xs uppercase tracking-[0.15em] text-dust">
                    {label}
                    <input
                      value={value}
                      onChange={(e) => set(e.target.value)}
                      autoComplete="off"
                      spellCheck={false}
                      aria-invalid={fails > 0}
                      className="min-h-11 min-w-40 border border-ivory/25 bg-black/40 px-3 text-sm normal-case tracking-normal text-ivory"
                    />
                  </label>
                ))}
                <button type="submit" data-primary className={primary} style={{ background: CYAN }}>
                  Se connecter
                </button>
              </form>
            </>
          )}

          {step === 1 && (
            <>
              <p className="mb-2" style={{ color: OK }}>Accès accordé grâce au compte de test oublié. C’était la première faille.</p>
              <p className="mb-4">
                Place à l’<strong className="text-ivory">analyse</strong>. Voici la configuration de la porte. Cochez <strong className="text-ivory">les 4 failles</strong>.
              </p>
              <fieldset>
                <legend className="sr-only">Lignes de configuration de la porte</legend>
                <ul className="space-y-2">
                  {VULNS.map((v) => {
                    const sel = picked.includes(v.id);
                    const state = checked && sel ? (v.bad ? 'good' : 'bad') : null;
                    return (
                      <li key={v.id}>
                        <label className={option(state)} style={optionStyle(state)}>
                          <input type="checkbox" checked={sel} onChange={() => toggle(v.id)} className="mt-1" />
                          <span>
                            <code className="text-ivory">{v.code}</code>
                            {state && <span className="block text-xs text-dust">{v.why}</span>}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            </>
          )}

          {step === 2 && (
            <>
              <p className="mb-2" style={{ color: OK }}>Audit terminé : 4 failles trouvées.</p>
              <p className="mb-4">
                Dernière étape, le <strong className="text-ivory">correctif</strong>. Une demande d’ouverture arrive d’un ordinateur <em>à l’intérieur</em> du réseau du
                musée. Avec une politique <strong className="text-ivory">Zero Trust</strong>, que doit faire la porte ?
              </p>
              <fieldset>
                <legend className="sr-only">Choisissez la politique</legend>
                <ul className="space-y-2">
                  {POLICIES.map((p) => {
                    const state = wrongPolicy === p.id && policy === p.id ? 'bad' : null;
                    return (
                      <li key={p.id}>
                        <label className={option(state)} style={optionStyle(state)}>
                          <input
                            type="radio"
                            name="zt"
                            checked={policy === p.id}
                            onChange={() => {
                              setPolicy(p.id);
                              setWrongPolicy(null);
                            }}
                            className="mt-1"
                          />
                          <span>{p.text}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            </>
          )}

          {step === 3 && (
            <>
              <p className="mb-4" style={{ color: OK }}>
                <strong>Correctif déployé. La porte du futur est ouverte.</strong>
              </p>
              <Code label="Configuration corrigée">
                {'gate:\n  protocol: https              '}
                <Comment># TLS partout</Comment>
                {'\n  test_account: removed        '}
                <Comment># plus d’identifiants oubliés</Comment>
                {'\n  mfa: true                    '}
                <Comment># deuxième facteur obligatoire</Comment>
                {'\n  trust_internal_network: false\n  policy: zero_trust           '}
                <Comment># ne jamais faire confiance, toujours vérifier</Comment>
                {'\n  session_timeout: 15min\n  access_logs: enabled\n\n'}
                <Comment>pipeline › scan de sécurité ✓ › tests ✓ › déploiement ✓   (DevSecOps)</Comment>
              </Code>
              <p className="mt-4">
                Vous avez fait le travail d’un auditeur de sécurité : trouver la faille, la prouver, puis la corriger pour qu’elle ne puisse plus servir. Franchissez la
                porte pour entrer dans le futur.
              </p>
            </>
          )}

          <p role="alert" className="mt-4 min-h-5 text-sm" style={{ color: BAD }}>
            {msg}
          </p>
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t px-6 py-4" style={{ borderColor: '#ffffff22' }}>
          <button className={ghost} onClick={onClose}>
            {step === 3 ? 'Rester ici' : 'Quitter la console'}
          </button>
          {step === 1 && (
            <button data-primary className={primary} style={{ background: CYAN }} onClick={checkVulns}>
              Vérifier mon audit
            </button>
          )}
          {step === 2 && (
            <button data-primary className={primary} style={{ background: CYAN }} onClick={applyFix}>
              Appliquer la politique
            </button>
          )}
          {step === 3 && (
            <button data-primary className={primary} style={{ background: OK }} onClick={enter}>
              Entrer dans le futur
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

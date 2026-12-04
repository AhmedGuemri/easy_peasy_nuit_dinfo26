/**
 * Musée du Futur: Médecine de demain. Reached through the glowing door at the end of the Médecine wing.
 *
 *            (end wall: 2040 screen)
 *   ┌──────────────────────────────┐ z = −18
 *   │ timeline        ◎ 2040 pill   │
 *   │ (west wall)                   │
 *   │                 ◎ 2029 band ▯ │
 *   │                               ├────────┐ z = −1
 *   │ ▯ ◎ 2028 mosquitoes           │ soins  │  patient on a bed
 *   │                               ├────────┘ z = −7
 *   └──────────┤   sas   ├─────────┘ z = 0
 *              │ ↩ door  │           z = 6
 *            x = −9 … 9, soins x = 9 … 15
 *
 * Quest (placeholder for the real story): the museum is in alarm (red, flickering) because a patient
 * needs a vaccine. Take a capsule of vaccinating mosquitoes at the 2028 hologram and release it on the
 * patient. The alarm stops and the room returns to its calm teal.
 *
 * Style: a bright clinical lab. White walls and glossy pale floor, soft even light, one teal accent
 * (mint in the treatment room). Red only for the alarm and the patient.
 */
import type { Action, Condition, LightDef, ObjectDef, RoomDef, ScreenState, Vec2, Vec3 } from '../../../engine/types';
import { medBed, mosquitoHologram, patientLying, patientStanding } from '../../prefabsFuture';

const H = 6;

/* ---------- Palette: bright clinical lab ---------- */
/** The one accent of the gallery. */
const TEAL = '#1aa3b8';
/** Treatment room. */
const MINT = '#22b58a';
/** Heart monitor after the pill. */
const CORAL = '#f0603c';
const ALARM = '#e0283f';
const WARM = '#d47a1c';
const WHITE = '#f3f6f8';
const PANEL = '#fbfdff';
/** Signs: white plate, thin grey frame. */
const SIGN = { font: 'tech', background: '#ffffff', frame: '#cfd8df', glow: 0.55 } as const;

/* ---------- Quest state ---------- */
const CURED: Condition[] = [{ type: 'flag', flag: 'patientGueri' }];
const NOT_CURED: Condition[] = [{ type: 'flag', flag: 'patientGueri', equals: false }];
const HAS_CAPSULE: Condition[] = [{ type: 'hasItem', item: 'capsule_moustiques' }];
/** Glowing things turn red and stutter while the patient is waiting. */
const alarm = [{ when: NOT_CURED, color: ALARM, flicker: true }];

/* ---------- Helpers ---------- */

interface InfoScreenOptions {
  id: string;
  position: Vec3;
  rotation?: Vec3;
  size: Vec2;
  accent: string;
  year: string;
  title: string;
  text: string;
  /** Blocking footprint when the screen floats in the room (not needed on a wall). */
  collider?: Vec2;
  states?: ScreenState[];
}

/** A floating display about one invention; "Lire l'écran" opens the same text in a panel. */
function infoScreen(o: InfoScreenOptions): ObjectDef {
  return {
    id: o.id,
    name: `Écran · ${o.title}`,
    position: o.position,
    rotation: o.rotation,
    collider: o.collider,
    shape: {
      kind: 'screen',
      size: o.size,
      accent: o.accent,
      header: 'Musée du Futur · Archive médicale',
      year: o.year,
      title: o.title,
      text: o.text,
      states: o.states,
    },
    interact: { label: 'Lire l’écran', actions: [{ type: 'showPanel', panel: { title: o.title, subtitle: `${o.year} · Médecine de demain`, text: o.text } }] },
  };
}

/** A neon bar from (x, y, z0) to (x, y, z1) along Z. */
const neonAlongZ = (id: string, x: number, y: number, z0: number, z1: number, color: string, size: [number, number]): ObjectDef => ({
  id,
  name: 'Néon',
  position: [x, y, (z0 + z1) / 2],
  shape: { kind: 'neon', size: [size[0], size[1], Math.abs(z1 - z0)], color, states: alarm },
});

/** A flush ceiling light panel from z0 to z1 (white, does not take part in the alarm). */
const ceilingPanel = (id: string, x: number, z0: number, z1: number, width: number): ObjectDef => ({
  id,
  name: 'Panneau lumineux',
  position: [x, H - 0.02, (z0 + z1) / 2],
  shape: { kind: 'neon', size: [width, 0.03, Math.abs(z1 - z0)], color: PANEL },
});

/** Light that stutters and takes a faint red tint during the alarm (the strips and screens carry the red). */
const light = (position: Vec3, color: string, intensity: number): LightDef => ({
  kind: 'point',
  position,
  color,
  intensity,
  states: [{ when: NOT_CURED, color: '#ffd2d7', intensity: intensity * 0.8, flicker: true }],
});

/* ---------- The three inventions (texts from the project owner) ---------- */

const INVENTIONS = {
  mosquitoes: {
    year: '2028',
    title: 'Des moustiques qui vaccinent',
    text: 'Les scientifiques transforment l’insecte le plus meurtrier du monde en infirmier : des moustiques modifiés délivrent un vaccin à chaque piqûre.',
  },
  pain: {
    year: '2029',
    title: 'La douleur qui se voit',
    text: 'Un bracelet affiche l’intensité de la douleur sous forme de couleur. Pour la première fois, les médecins peuvent voir une douleur que les patients ne pouvaient que décrire, en particulier chez les enfants et chez les personnes qui ne peuvent pas parler.',
  },
  pill: {
    year: '2040',
    title: 'Le sport en pilule',
    text: 'Une pilule offre au corps les bienfaits d’une course de 30 minutes. Les médecins recommandent toujours la marche, « pour la vue ».',
  },
};

/* ---------- Entrance (sas) ---------- */

const entrance: ObjectDef[] = [
  {
    id: 'futur_porte_retour',
    name: 'Porte vers le Musée des Savoirs',
    position: [0, 0, 5.85],
    rotation: [0, Math.PI, 0],
    shape: { kind: 'portal', size: [1.8, 2.7], color: WARM, theme: 'light', label: 'MUSÉE DES SAVOIRS', sublabel: 'Retour au XIXe siècle' },
    interact: { label: 'Retourner au musée', actions: [{ type: 'goToRoom', room: 'museum', entry: 'from_future' }] },
    inspect: { description: 'De l’autre côté, du bois, du laiton et de la poussière. Le passé, en somme.' },
  },
  {
    id: 'futur_linteau',
    name: 'Linteau',
    position: [0, H - 0.5, 0],
    shape: { kind: 'box', size: [6, 1, 0.3], color: '#e9eef2', roughness: 0.5 },
  },
  {
    id: 'futur_enseigne',
    name: 'MUSÉE DU FUTUR',
    position: [0, H - 0.5, 0.17],
    shape: {
      kind: 'sign',
      size: [5.2, 0.8],
      text: 'MUSÉE DU FUTUR',
      subtitle: 'Médecine de demain · 2028 – 2040',
      color: TEAL,
      ...SIGN,
    },
  },
];

/* ---------- Main gallery ---------- */

const gallery: ObjectDef[] = [
  // Timeline along the west wall, 1 m per year, 2028 nearest the entrance.
  {
    id: 'futur_frise',
    name: 'Frise du futur',
    position: [-8.96, 4.15, -9.5],
    rotation: [0, Math.PI / 2, 0],
    shape: {
      kind: 'timeline',
      size: [15, 1.3],
      from: 2026,
      to: 2041,
      now: 2026,
      tick: 2,
      color: TEAL,
      events: [
        { year: 2028, title: 'Moustiques vaccinateurs' },
        { year: 2029, title: 'La douleur visible' },
        { year: 2040, title: 'Le sport en pilule' },
      ],
    },
    inspect: { description: 'Une frise lumineuse. Elle commence aujourd’hui et se termine par une flèche : le futur n’a pas fini.' },
  },

  // 2028 · Mosquitoes that vaccinate (also the quest: the capsule).
  {
    id: 'futur_moustiques',
    name: 'Moustiques vaccinateurs · 2028',
    position: [-4, 0, -5],
    collider: [1.3, 1.3],
    shape: { kind: 'hologram', color: TEAL, lift: 1.55, spin: 0.35, plaque: { title: '2028', subtitle: 'Moustiques vaccinateurs' }, content: mosquitoHologram() },
    interact: {
      label: 'Prendre une capsule',
      labelWhen: [
        { when: HAS_CAPSULE, label: 'Écouter l’essaim' },
        { when: CURED, label: 'Écouter l’essaim' },
      ],
      actions: [
        {
          type: 'if',
          when: HAS_CAPSULE,
          then: [{ type: 'narrate', line: 'essaim_bourdonne' }],
          else: [
            {
              type: 'if',
              when: CURED,
              then: [{ type: 'narrate', line: 'essaim_bourdonne' }],
              else: [
                { type: 'giveItem', item: 'capsule_moustiques' },
                { type: 'narrate', line: 'capsule_prise' },
              ],
            },
          ],
        },
      ],
    },
    inspect: { description: 'Un moustique géant, entouré d’un essaim. Chaque piqûre délivre une dose de vaccin.' },
  },
  infoScreen({
    id: 'futur_ecran_2028',
    position: [-7.4, 2.4, -5],
    rotation: [0, Math.PI / 2, 0],
    size: [2.8, 1.7],
    collider: [0.3, 2.8],
    accent: TEAL,
    ...INVENTIONS.mosquitoes,
  }),

  // 2029 · Pain you can see.
  {
    id: 'futur_bracelet',
    name: 'Bracelet de douleur · 2029',
    position: [4, 0, -10.5],
    collider: [1.3, 1.3],
    shape: { kind: 'hologram', color: TEAL, lift: 1.55, spin: 0, plaque: { title: '2029', subtitle: 'La douleur visible' }, content: { kind: 'image', src: 'images/bracelet-douleur-2029.png', size: [1.2, 0.9], cutout: 8, clear: [[0.55, 0.52]], billboard: true } },
    interact: {
      label: 'Essayer le bracelet',
      labelWhen: [{ when: [{ type: 'flag', flag: 'braceletEssaye' }], label: 'Retirer le bracelet' }],
      actions: [
        { type: 'toggleFlag', flag: 'braceletEssaye' },
        {
          type: 'if',
          when: [{ type: 'flag', flag: 'braceletEssaye' }],
          then: [{ type: 'narrate', line: 'bracelet_essai' }],
          else: [{ type: 'narrate', line: 'bracelet_retire' }],
        },
      ],
    },
    inspect: { description: 'Vert : aucune douleur. Jaune, orange… Rouge : une douleur insupportable, enfin visible.' },
  },
  infoScreen({
    id: 'futur_ecran_2029',
    position: [7.4, 2.4, -10.5],
    rotation: [0, -Math.PI / 2, 0],
    size: [2.8, 1.7],
    collider: [0.3, 2.8],
    accent: TEAL,
    ...INVENTIONS.pain,
  }),

  // The museum's terminal: a computer in the east wall, between 2029 and 2040. Talks through Gemini (ui/Terminal.tsx).
  {
    id: 'futur_terminal',
    name: 'Terminal du musée',
    position: [8.92, 1.75, -15.2],
    rotation: [0, -Math.PI / 2, 0],
    shape: {
      kind: 'screen',
      size: [1.7, 1.15],
      accent: TEAL,
      header: 'Terminal · Assistant du musée',
      year: '> _',
      title: 'Posez votre question',
      text: 'Inventions de 2006 à 2046, salles, quête : le musée vous répond.',
    },
    interact: {
      label: 'Utiliser le terminal',
      actions: [
        {
          type: 'showPanel',
          panel: {
            title: 'Terminal du musée',
            subtitle: 'Assistant · Gemini Flash',
            text: 'Bonjour. Je connais ce musée, ses inventions de 2006 à 2046 et la salle de soins. Que voulez-vous savoir ?',
            terminal: true,
          },
        },
      ],
    },
    inspect: { description: 'Un terminal encastré dans le mur. L’écran clignote doucement, comme s’il attendait une question.' },
  },

  // 2040 · Exercise in a pill, at the far end.
  {
    id: 'futur_pilule',
    name: 'Pilule d’exercice · 2040',
    position: [0, 0, -14.2],
    collider: [1.3, 1.3],
    shape: { kind: 'hologram', color: TEAL, lift: 1.55, spin: 0, plaque: { title: '2040', subtitle: 'Le sport en pilule' }, content: { kind: 'image', src: 'images/pilule-exercice-2040.png', size: [1.2, 0.9], cutout: 8, billboard: true } },
    interact: {
      label: 'Avaler la pilule',
      labelWhen: [{ when: [{ type: 'flag', flag: 'piluleAvalee' }], label: 'En reprendre une' }],
      actions: [
        {
          type: 'if',
          when: [{ type: 'flag', flag: 'piluleAvalee' }],
          then: [{ type: 'narrate', line: 'pilule_deja' }],
          else: [
            { type: 'setFlag', flag: 'piluleAvalee' },
            { type: 'narrate', line: 'pilule_avalee' },
          ],
        },
      ],
    },
    inspect: { description: 'Une gélule rose et blanche. Elle a l’air beaucoup trop petite pour contenir un marathon.' },
  },
  infoScreen({
    id: 'futur_ecran_2040',
    position: [0, 2.7, -17.92],
    size: [4.2, 2.3],
    accent: TEAL,
    ...INVENTIONS.pill,
  }),
  {
    id: 'futur_coeur',
    name: 'Moniteur cardiaque',
    position: [3.75, 2.7, -17.92],
    shape: {
      kind: 'ecg',
      size: [2.3, 1.0],
      color: TEAL,
      bpm: 64,
      label: 'VOTRE CŒUR · AU REPOS',
      states: [{ when: [{ type: 'flag', flag: 'piluleAvalee' }], color: CORAL, bpm: 152, label: '30 MIN DE COURSE ✓' }],
    },
    inspect: { description: 'Votre rythme cardiaque, en direct. Le musée sait des choses sur vous.' },
  },

  // Ceiling: long diffuse light panels, like an operating theatre. A thin teal guide line on the floor.
  ...[-5, 0, 5].map((x, i) => ceilingPanel(`futur_plafond_${i}`, x, -1.5, -16.5, 1.1)),
  ceilingPanel('futur_plafond_sas', 0, 5, 1, 1.1),
  neonAlongZ('futur_neon_sol', 0, 0.006, 5.4, -12.6, TEAL, [0.05, 0.01]),
];

/* ---------- Treatment room (soins): the quest ---------- */

const NOT_CURED_MONITOR: ScreenState = {
  when: NOT_CURED,
  accent: ALARM,
  year: 'ALERTE',
  title: 'Paludisme sévère',
  text: 'Fièvre : 40,2 °C · Douleur : 9/10 (bracelet rouge) · Traitement requis : vaccin antipaludique. Texte provisoire.',
  flicker: true,
};

const cure: Action[] = [
  { type: 'removeItem', item: 'capsule_moustiques' },
  { type: 'setFlag', flag: 'patientGueri' },
  { type: 'narrate', line: 'patient_gueri' },
  { type: 'narrate', line: 'musee_restaure' },
];

const treatment: ObjectDef[] = [
  ceilingPanel('futur_plafond_soins', 12, -2, -6, 1.6),
  {
    id: 'futur_soins_linteau',
    name: 'Linteau',
    position: [9, H - 0.5, -4],
    rotation: [0, Math.PI / 2, 0],
    shape: { kind: 'box', size: [6, 1, 0.3], color: '#e9eef2', roughness: 0.5 },
  },
  {
    id: 'futur_soins_enseigne',
    name: 'SALLE DE SOINS',
    position: [8.83, H - 0.5, -4],
    rotation: [0, -Math.PI / 2, 0],
    shape: { kind: 'sign', size: [4.6, 0.75], text: 'SALLE DE SOINS', subtitle: 'Holo-patients', color: MINT, ...SIGN },
  },
  {
    id: 'futur_lit',
    name: 'Lit médical',
    position: [12.45, 0, -4],
    collider: [2.2, 1.0],
    shape: medBed(MINT),
  },
  {
    id: 'futur_patient',
    name: 'Patient holographique',
    position: [12.45, 0.63, -4],
    visibleWhen: NOT_CURED,
    shape: { kind: 'hologram', color: '#ff6b85', base: false, lift: 0, spin: 0, bob: false, content: patientLying() },
    interact: {
      label: 'Prendre son pouls',
      labelWhen: [{ when: HAS_CAPSULE, label: 'Libérer les moustiques' }],
      actions: [{ type: 'if', when: HAS_CAPSULE, then: cure, else: [{ type: 'narrate', line: 'patient_sans_vaccin' }] }],
    },
    inspect: { description: 'Il tremble de fièvre. Son bracelet est rouge vif.' },
  },
  {
    id: 'futur_patient_gueri',
    name: 'Patient guéri',
    position: [12.2, 0, -5.8],
    rotation: [0, -Math.PI / 2, 0],
    collider: [0.5, 0.5],
    visibleWhen: CURED,
    shape: { kind: 'hologram', color: MINT, base: false, lift: 0, spin: 0, bob: false, content: patientStanding() },
    interact: { label: 'Parler au patient', actions: [{ type: 'narrate', line: 'patient_merci' }] },
    inspect: { description: 'Debout, souriant, le bracelet au vert. Il vous fait signe.' },
  },
  {
    id: 'futur_moniteur',
    name: 'Moniteur du patient',
    position: [14.94, 2.75, -4],
    rotation: [0, -Math.PI / 2, 0],
    shape: {
      kind: 'screen',
      size: [2.4, 1.4],
      accent: MINT,
      header: 'Patient 0427 · Holo-soins',
      year: 'STABLE',
      title: 'Patient vacciné',
      text: 'Fièvre en baisse · Douleur : 1/10 (bracelet vert) · Vacciné par moustiques, comme en 2028. Texte provisoire.',
      states: [NOT_CURED_MONITOR],
    },
  },
  {
    id: 'futur_moniteur_ecg',
    name: 'Rythme cardiaque du patient',
    position: [14.94, 1.6, -4],
    rotation: [0, -Math.PI / 2, 0],
    shape: {
      kind: 'ecg',
      size: [2.4, 0.7],
      color: MINT,
      bpm: 72,
      label: 'RYTHME NORMAL',
      states: [{ when: NOT_CURED, color: ALARM, bpm: 128, label: 'TACHYCARDIE' }],
    },
  },
];

/* ---------- Room ---------- */

export const future: RoomDef = {
  id: 'futur',
  name: 'Musée du Futur',
  height: H,
  ceiling: WHITE,
  areas: [
    {
      id: 'futur_sas',
      name: 'Sas d’entrée',
      min: [-3, 0],
      max: [3, 6],
      floor: '#e3e8ec',
      walls: WHITE,
      ceiling: WHITE,
      grid: '#c6d0d7',
      trim: { color: TEAL, states: alarm },
    },
    {
      id: 'futur_galerie',
      name: 'Médecine de demain',
      min: [-9, -18],
      max: [9, 0],
      floor: '#e6ebef',
      walls: WHITE,
      ceiling: WHITE,
      grid: '#c6d0d7',
      trim: { color: TEAL, states: alarm },
      onEnter: [{ type: 'narrate', line: 'futur_galerie' }],
    },
    {
      id: 'futur_soins',
      name: 'Salle de soins',
      min: [9, -7],
      max: [15, -1],
      floor: '#e2ebe8',
      walls: '#eef5f2',
      ceiling: WHITE,
      grid: '#bfd3cc',
      trim: { color: MINT, states: alarm },
      onEnter: [{ type: 'if', when: NOT_CURED, then: [{ type: 'narrate', line: 'soins_entree' }] }],
    },
  ],
  spawn: { position: [0, 4.2], yaw: 0 },
  entries: {
    // Arriving from the museum: just in front of the return door, facing the gallery.
    from_museum: { position: [0, 4.2], yaw: 0 },
  },
  lights: [
    // Bright, even, slightly cool white. The alarm tints it pink and makes it stutter.
    { kind: 'ambient', intensity: 0.95, color: '#f4f8ff', states: [{ when: NOT_CURED, color: '#fff1f2', intensity: 1 }] },
    light([0, H - 0.4, 3], '#ffffff', 30),
    light([-4, H - 0.4, -4], '#ffffff', 38),
    light([4, H - 0.4, -4], '#ffffff', 38),
    light([-4, H - 0.4, -12], '#ffffff', 38),
    light([4, H - 0.4, -12], '#ffffff', 38),
    light([0, H - 0.4, -16], '#ffffff', 40),
    light([12, H - 0.4, -4], '#f2fff9', 40),
  ],
  objects: [...entrance, ...gallery, ...treatment],
  triggers: [
    {
      id: 'futur_arrivee',
      min: [-3, 0.5],
      max: [3, 6],
      actions: [
        { type: 'narrate', line: 'futur_arrivee' },
        { type: 'if', when: NOT_CURED, then: [{ type: 'narrate', line: 'futur_alerte' }] },
      ],
    },
  ],
};

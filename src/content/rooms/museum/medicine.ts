import { placePoint, type Placement } from '../../../engine/layout';
import { apothecaryShelf, eyeAndGene, mrnaVials, syringe } from '../../prefabs';
import { buildSection, wallPainting, WING_DEPTH } from './section';

const PLACEMENT: Placement = { origin: [7, 0], turn: 3 };

/** Set by the AMAN security audit (ui/Gate.tsx) once the door to the Musée du Futur is open. */
export const GATE_FLAG = 'porte_futur_ouverte';
const DOOR_LOCKED = { type: 'flag', flag: GATE_FLAG, equals: false } as const;

/** Where the player arrives when coming back from the Musée du Futur: in front of its door, facing the atrium. */
export const FUTURE_DOOR_ENTRY = { position: placePoint([0, -WING_DEPTH + 1.6], PLACEMENT), yaw: Math.PI / 2 };

/** East wing. Coordinates are wing coordinates (see section.ts). */
export const medicine = buildSection({
  id: 'medicine',
  name: 'Médecine',
  sign: { title: 'MÉDECINE', subtitle: 'Soigner le corps' },
  placement: PLACEMENT,
  walls: '#5f8a84',
  floor: '#9a958a',
  accent: '#d8fff6',
  enterLine: 'enter_medicine',
  exhibits: [
    {
      id: 'med_mrna',
      name: 'Vaccin à ARN messager',
      at: [-2.6, -3.5],
      pedestal: { width: 0.7 },
      item: mrnaVials(),
      plaque: {
        title: 'Vaccins à ARN messager',
        subtitle: '2020 · mis au point en moins d’un an',
        text: 'Des vaccins qui donnent à nos cellules les instructions pour fabriquer un fragment inoffensif d’un virus, afin que notre système immunitaire apprenne à le combattre. Utilisés contre la COVID-19 en 2020, ils ont été mis au point en moins d’un an.',
      },
      voiceOver: 'vo_mrna',
      inspect: 'Un flacon pas plus grand qu’un doigt. Il a fait le tour du monde.',
    },
    {
      id: 'med_hpv',
      name: 'Vaccin contre le HPV',
      at: [2.6, -3.5],
      pedestal: { width: 0.7 },
      item: syringe(),
      plaque: {
        title: 'Vaccin contre le HPV',
        subtitle: '2006 · contre le cancer du col de l’utérus',
        text: 'Un vaccin, mis au point en 2006, qui protège contre le virus responsable de la plupart des cancers du col de l’utérus, un cancer qui tue environ 350 000 femmes chaque année.',
      },
      voiceOver: 'vo_hpv',
      inspect: 'Une seringue, une aiguille plus fine qu’un cil, et un liquide couleur turquoise.',
    },
    {
      id: 'med_gene',
      name: 'Thérapie génique',
      at: [0, -7.5],
      pedestal: { width: 0.7 },
      item: eyeAndGene(),
      plaque: {
        title: 'Thérapie génique',
        subtitle: '2017 · contre une cécité héréditaire',
        text: 'Un traitement en une seule fois, approuvé en 2017, qui apporte à l’œil une copie saine d’un gène défectueux. Il rend la vue à des personnes nées avec une forme rare de cécité génétique.',
      },
      voiceOver: 'vo_gene',
      inspect: 'Un œil, et à côté, le morceau d’ADN qui lui manquait. Il brille un peu plus que les autres.',
    },
  ],
  objects: [
    {
      // The door to the Musée du Futur (content/rooms/future), at the end of the wing.
      id: 'med_porte_futur',
      name: 'Porte lumineuse',
      position: [0, 0, -WING_DEPTH + 0.1],
      shape: {
        kind: 'portal',
        size: [1.8, 2.7],
        color: '#5fe8ff',
        label: 'MÉDECINE DE DEMAIN',
        sublabel: 'Musée du Futur · 2028 – 2040',
        states: [{ when: [DOOR_LOCKED], color: '#ff4d6d', sublabel: 'Verrouillée · audit de sécurité requis' }],
      },
      // Locked until the AMAN security audit is passed (ui/Gate.tsx sets the flag).
      interact: {
        label: 'Franchir la porte',
        labelWhen: [{ when: [DOOR_LOCKED], label: 'Auditer la porte' }],
        actions: [
          {
            type: 'if',
            when: [DOOR_LOCKED],
            then: [
              { type: 'if', when: [{ type: 'flag', flag: 'porte_verrou_vue', equals: false }], then: [
                { type: 'setFlag', flag: 'porte_verrou_vue' },
                { type: 'narrate', line: 'porte_verrouillee', at: 'med_porte_futur' },
              ] },
              {
                type: 'showPanel',
                panel: { title: 'La porte est verrouillée', subtitle: 'AMAN Technologies · Audit de sécurité de la porte', text: '', gate: true },
              },
            ],
            else: [{ type: 'goToRoom', room: 'futur', entry: 'from_museum' }],
          },
        ],
      },
      inspect: { description: 'Une porte qui bourdonne doucement. Elle n’a visiblement pas été construite au XIXe siècle.' },
    },
    {
      // Moved to the side wall to make room for the door.
      id: 'med_shelf',
      name: 'Armoire d’apothicaire',
      position: [-4.75, 0, -10.3],
      rotation: [0, Math.PI / 2, 0],
      collider: [0.4, 1.6],
      shape: apothecaryShelf(),
      inspect: { description: 'Des bocaux aux étiquettes effacées. Mieux vaut ne pas savoir ce qu’ils contenaient.' },
    },
    wallPainting({
      id: 'med_painting_study',
      name: 'Mains en prière',
      wall: 'left',
      along: -7.5,
      size: [1.2, 1.5],
      image: 'images/paintings/med-mains-en-priere.jpg',
      label: { title: 'Mains en prière', artist: 'Albrecht Dürer', year: '1508' },
      inspect: 'Une étude de mains à l’encre, rehaussée de blanc sur papier bleu, d’une précision presque inquiétante.',
    }),
    wallPainting({
      id: 'med_painting_remedy',
      name: 'Le Docteur',
      wall: 'right',
      along: -7.5,
      size: [1.4, 1.0],
      image: 'images/paintings/med-le-docteur.jpg',
      label: { title: 'Le Docteur', artist: 'Luke Fildes', year: '1891' },
      inspect: 'Un médecin veille un enfant malade jusqu’à l’aube. Pas de vaccin, pas de remède : il ne peut qu’attendre avec lui.',
    }),
  ],
  triggers: [
    {
      id: 'med_door_near',
      min: [-2.5, -WING_DEPTH + 0.4],
      max: [2.5, -WING_DEPTH + 2.8],
      actions: [{ type: 'narrate', line: 'future_door_near' }],
    },
  ],
});

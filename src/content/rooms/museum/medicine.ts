import { apothecaryShelf, eyeAndGene, mrnaVials, syringe } from '../../prefabs';
import { buildSection, wallPainting } from './section';

/** East wing. Coordinates are wing coordinates (see section.ts). */
export const medicine = buildSection({
  id: 'medicine',
  name: 'Médecine',
  sign: { title: 'MÉDECINE', subtitle: 'Soigner le corps' },
  placement: { origin: [7, 0], turn: 3 },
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
      id: 'med_shelf',
      name: 'Armoire d’apothicaire',
      position: [0, 0, -11.75],
      collider: [1.6, 0.4],
      shape: apothecaryShelf(),
      inspect: { description: 'Des bocaux aux étiquettes effacées. Mieux vaut ne pas savoir ce qu’ils contenaient.' },
    },
    wallPainting({
      id: 'med_painting_study',
      name: 'Étude anatomique',
      wall: 'left',
      along: -7.5,
      size: [1.2, 1.5],
      palette: ['#e8dcc0', '#8c3d3d', '#5f8a84', '#3b2a22'],
      label: { title: 'Étude anatomique', artist: 'Anonyme', year: '1793' },
      inspect: 'Une main, dessinée avec une précision presque inquiétante.',
    }),
    wallPainting({
      id: 'med_painting_remedy',
      name: 'Le Remède',
      wall: 'right',
      along: -7.5,
      size: [1.4, 1.0],
      palette: ['#2f4a46', '#d8cfb8', '#a9773a', '#6f8f5a'],
      label: { title: 'Le Remède', artist: 'Atelier anonyme', year: '1902' },
      inspect: 'Une table couverte de fioles, et une fenêtre ouverte.',
    }),
  ],
});

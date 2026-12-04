import { placePoint, type Placement } from '../../../engine/layout';
import { apothecaryShelf, heartModel, microscope } from '../../prefabs';
import { buildSection, exhibit, wallPainting, WING_DEPTH } from './section';

const PLACEMENT: Placement = { origin: [7, 0], turn: 3 };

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
  objects: [
    ...exhibit({
      id: 'med_microscope',
      name: 'Microscope',
      at: [-2.6, -3.5],
      item: microscope(),
      plaque: {
        title: 'Microscope',
        subtitle: 'Laiton et fonte · vers 1890',
        text: 'Grâce à lui, on découvrit que l’on n’était jamais vraiment seul : des milliards d’êtres minuscules nous accompagnent. Texte provisoire.',
      },
      inspect: 'La lentille est rayée. Le monde minuscule, lui, n’a pas changé.',
      interact: { label: 'Regarder', actions: [{ type: 'narrate', line: 'microscope_look' }] },
    }),
    ...exhibit({
      id: 'med_heart',
      name: 'Modèle du cœur',
      at: [2.6, -3.5],
      item: heartModel(),
      plaque: {
        title: 'Modèle du cœur',
        subtitle: 'Plâtre peint · XIXe siècle',
        text: 'Un modèle pédagogique utilisé pour enseigner l’anatomie aux étudiants. Texte provisoire.',
      },
      inspect: 'Les couleurs distinguent le sang qui arrive de celui qui repart.',
    }),
    {
      id: 'med_porte_futur',
      name: 'Porte lumineuse',
      position: [0, 0, -WING_DEPTH + 0.1],
      shape: {
        kind: 'portal',
        size: [1.8, 2.7],
        color: '#5fe8ff',
        label: 'MÉDECINE DE DEMAIN',
        sublabel: 'Musée du Futur · 2028 – 2040',
      },
      interact: { label: 'Franchir la porte', actions: [{ type: 'goToRoom', room: 'futur', entry: 'from_museum' }] },
      inspect: { description: 'Une porte qui bourdonne doucement. Elle n’a visiblement pas été construite au XIXe siècle.' },
    },
    {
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
  triggers: [
    {
      id: 'med_door_near',
      min: [-2.5, -WING_DEPTH + 0.4],
      max: [2.5, -WING_DEPTH + 2.8],
      actions: [{ type: 'narrate', line: 'future_door_near' }],
    },
  ],
});

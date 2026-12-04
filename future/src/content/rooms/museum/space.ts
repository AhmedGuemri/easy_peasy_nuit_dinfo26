import { meteorite, rocket, solarSystem, telescope } from '../../prefabs';
import { buildSection, exhibit, HALL_HEIGHT, wallPainting } from './section';

const MOBILE_Y = 2.75;

/** North wing, straight ahead from the start. Coordinates are wing coordinates (see section.ts). */
export const space = buildSection({
  id: 'space',
  name: 'Espace',
  sign: { title: 'ESPACE', subtitle: 'Lever les yeux' },
  placement: { origin: [0, -7], turn: 0 },
  walls: '#1d2340',
  floor: '#2a2a33',
  accent: '#9aa6ff',
  lightIntensity: 18,
  stars: true,
  enterLine: 'enter_space',
  objects: [
    {
      id: 'space_mobile',
      name: 'Système solaire',
      position: [0, MOBILE_Y, -6.5],
      shape: solarSystem(HALL_HEIGHT - MOBILE_Y),
      interact: {
        label: 'Observer',
        actions: [
          { type: 'narrate', line: 'mobile_look' },
          {
            type: 'showPanel',
            panel: {
              title: 'Système solaire',
              subtitle: 'Maquette suspendue',
              text: 'Le Soleil et ses planètes, à une échelle qui n’a rien de réaliste. Texte provisoire.',
            },
          },
        ],
      },
    },
    ...exhibit({
      id: 'space_rocket',
      name: 'Maquette de fusée',
      at: [-2.6, -3.5],
      item: rocket(),
      plaque: {
        title: 'Maquette de fusée',
        subtitle: 'Métal peint · 1969',
        text: 'Une maquette offerte au musée l’année où l’on marcha sur la Lune. Texte provisoire.',
      },
      inspect: 'La peinture rouge s’écaille au bout des ailerons.',
    }),
    ...exhibit({
      id: 'space_meteorite',
      name: 'Météorite',
      at: [2.6, -3.5],
      item: meteorite(),
      plaque: {
        title: 'Météorite',
        subtitle: 'Fer et nickel · âge inconnu',
        text: 'Tombée du ciel bien avant que quiconque ne la ramasse. Texte provisoire.',
      },
      inspect: 'Elle est plus vieille que tout ce qui se trouve dans ce musée. Vous compris.',
    }),
    {
      id: 'space_telescope',
      name: 'Lunette astronomique',
      position: [2.8, 0, -9.2],
      collider: [0.9, 0.9],
      shape: telescope(),
      interact: { label: 'Regarder', actions: [{ type: 'narrate', line: 'telescope_look' }] },
      inspect: { description: 'Elle est pointée vers le plafond. Vers les étoiles peintes, faute de mieux.' },
    },
    wallPainting({
      id: 'space_painting_nebula',
      name: 'Nébuleuse',
      wall: 'end',
      along: 0,
      y: 2.1,
      size: [2.8, 1.8],
      palette: ['#0d0b1e', '#5a3a8a', '#c94f8a', '#e8d8f0', '#3f6fbf'],
      label: { title: 'Nébuleuse', artist: 'Anonyme', year: '1979' },
      inspect: 'Des nuages de couleur, là où naissent les étoiles.',
    }),
    wallPainting({
      id: 'space_painting_moon',
      name: 'Lune rousse',
      wall: 'left',
      along: -8.5,
      size: [1.0, 1.0],
      palette: ['#14162b', '#d98c5f', '#efe6d5', '#3a3f6b'],
      label: { title: 'Lune rousse', artist: 'Anonyme', year: '1924' },
      inspect: 'Une lune énorme, au-dessus d’un village endormi.',
    }),
  ],
});

import { blackHolePhoto, landedRocket, solarSystem, webbTelescope } from '../../prefabs';
import { buildSection, HALL_HEIGHT, wallPainting } from './section';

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
  lightIntensity: 8,
  stars: true,
  enterLine: 'enter_space',
  exhibits: [
    {
      id: 'space_blackhole',
      name: 'Première image d’un trou noir',
      at: [-2.6, -3.5],
      pedestal: { width: 0.7 },
      item: blackHolePhoto(),
      plaque: {
        title: 'Première image d’un trou noir',
        subtitle: '2019 · à 55 millions d’années-lumière',
        text: 'En 2019, un réseau de télescopes répartis sur toute la planète, travaillant ensemble comme un seul télescope de la taille de la Terre, a capturé la première image d’un trou noir, situé à 55 millions d’années-lumière. Image : collaboration Event Horizon Telescope (EHT), licence CC BY 4.0.',
      },
      voiceOver: 'vo_blackhole',
      inspect: 'Un anneau de lumière autour d’une ombre. Au centre, rien ne revient.',
    },
    {
      id: 'space_rocket',
      name: 'Fusée réutilisable',
      at: [2.6, -3.5],
      pedestal: { width: 0.7 },
      item: landedRocket(),
      plaque: {
        title: 'Fusées réutilisables',
        subtitle: '2015 · premier atterrissage réussi',
        text: 'Des fusées qui se posent d’elles-mêmes après le lancement pour pouvoir voler à nouveau, ce qui réduit considérablement le coût de l’accès à l’espace. Réussi pour la première fois en 2015.',
      },
      voiceOver: 'vo_rocket',
      inspect: 'Le bas est noirci par le retour. Le haut est intact, prêt à repartir.',
    },
    {
      id: 'space_webb',
      name: 'Télescope James Webb',
      at: [0, -9.5],
      pedestal: { width: 0.7 },
      item: webbTelescope(),
      plaque: {
        title: 'Télescope James Webb',
        subtitle: 'Lancé en 2021 · infrarouge',
        text: 'Le télescope spatial le plus puissant jamais construit, lancé en 2021. Il observe dans l’infrarouge et remonte plus de 13 milliards d’années en arrière, jusqu’aux premières galaxies.',
      },
      voiceOver: 'vo_webb',
      inspect: 'Dix-huit miroirs dorés, dépliés comme les pétales d’une fleur, au-dessus d’un bouclier contre le Soleil.',
    },
  ],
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
    wallPainting({
      id: 'space_painting_nebula',
      name: 'La Grande Nébuleuse d’Orion',
      wall: 'end',
      along: 0,
      y: 2.1,
      size: [2.8, 1.8],
      image: 'images/paintings/space-nebuleuse-orion.jpg',
      label: { title: 'La Grande Nébuleuse d’Orion', artist: 'Étienne Léopold Trouvelot', year: '1882' },
      inspect: 'Un nuage de gaz où naissent des étoiles, dessiné à la main, nuit après nuit, l’œil collé au télescope.',
    }),
    wallPainting({
      id: 'space_painting_moon',
      name: 'La Nuit étoilée',
      wall: 'left',
      along: -8.5,
      size: [1.26, 1.0],
      image: 'images/paintings/space-nuit-etoilee.jpg',
      label: { title: 'La Nuit étoilée', artist: 'Vincent van Gogh', year: '1889' },
      inspect: 'Une lune énorme au-dessus d’un village endormi. Van Gogh l’a peinte de mémoire, à Saint-Rémy-de-Provence.',
    }),
  ],
});

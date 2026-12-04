import { bookshelf, globe, lecternWithBook } from '../../prefabs';
import { buildSection, wallPainting } from './section';

/** South wing. Coordinates are wing coordinates (see section.ts). */
export const knowledge = buildSection({
  id: 'knowledge',
  name: 'Savoir & éducation',
  sign: { title: 'SAVOIR & ÉDUCATION', subtitle: 'Apprendre et transmettre' },
  placement: { origin: [0, 7], turn: 2 },
  walls: '#3e5a46',
  floor: '#5e4632',
  accent: '#ffe2a8',
  enterLine: 'enter_knowledge',
  objects: [
    {
      id: 'know_globe',
      name: 'Globe terrestre',
      position: [2.6, 0, -4],
      collider: [0.5, 0.5],
      shape: globe(),
      interact: { label: 'Faire tourner', actions: [{ type: 'narrate', line: 'globe_spin' }] },
      inspect: { description: 'Certaines frontières dessinées dessus n’existent plus depuis longtemps.' },
    },
    {
      id: 'know_bookshelf',
      name: 'Bibliothèque',
      position: [-4.75, 0, -6],
      rotation: [0, Math.PI / 2, 0],
      collider: [0.4, 1.6],
      shape: bookshelf(),
      inspect: { description: 'Des livres de toutes tailles. Aucun titre n’est lisible.' },
    },
    {
      id: 'know_book',
      name: 'Livre ancien',
      position: [1.6, 0, -8.6],
      collider: [0.45, 0.4],
      shape: lecternWithBook(),
      interact: {
        label: 'Lire',
        actions: [
          { type: 'narrate', line: 'book_read' },
          {
            type: 'showPanel',
            panel: {
              title: 'Livre ancien',
              subtitle: 'Ouvert à la page 112',
              text: '« Celui qui apprend sans réfléchir est perdu ; celui qui réfléchit sans apprendre est en danger. » Texte provisoire : remplacez-le par votre propre contenu.',
            },
          },
        ],
      },
      inspect: { description: 'Le papier jauni sent la poussière et la colle.' },
    },
    {
      id: 'know_blackboard',
      name: 'Tableau noir',
      position: [0, 1.8, -11.96],
      shape: {
        kind: 'sign',
        size: [3.4, 1.6],
        text: 'a² + b² = c²',
        subtitle: 'E = mc²   ·   π ≈ 3,14159',
        font: 'chalk',
        background: '#2d3b32',
        color: '#ecebe4',
        frame: '#5e4632',
        glow: 0.15,
      },
      inspect: { description: 'Quelqu’un a oublié d’effacer la leçon.' },
    },
    wallPainting({
      id: 'know_painting_school',
      name: 'L’École du soir',
      wall: 'right',
      along: -7,
      size: [1.5, 1.1],
      palette: ['#2b3a2e', '#e8d8b0', '#c97b63', '#56708a'],
      label: { title: 'L’École du soir', artist: 'Anonyme', year: '1887' },
      inspect: 'Des élèves penchés sur leurs cahiers, à la lueur d’une lampe.',
    }),
  ],
});

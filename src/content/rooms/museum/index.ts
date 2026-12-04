import type { LightDef, ObjectDef, RoomDef } from '../../../engine/types';
import { armillarySphere, bench, interrogationDesk } from '../../prefabs';
import { communication } from './communication';
import { knowledge } from './knowledge';
import { FUTURE_DOOR_ENTRY, medicine } from './medicine';
import { HALL_HEIGHT } from './section';
import { space } from './space';

/**
 * The museum hall: a 14 m × 14 m atrium (where the visit starts) with a wing on each side.
 *
 *               Espace (north)
 *   Communication   atrium   Médecine
 *          Savoir & éducation (south)
 *
 * Each wing lives in its own file and is written in wing coordinates (see section.ts).
 */
const sections = [space, medicine, knowledge, communication];

const ATRIUM = 7; // half-size of the atrium

/** Detective Kairo's desk, where the interrogation happens (see ui/Interrogation.tsx). */
const DETECTIVE_DESK = 'atrium_bureau_detective';

const atriumObjects: ObjectDef[] = [
  {
    id: 'atrium_socle',
    name: 'Plaque · Musée des Savoirs',
    position: [0, 0, 0],
    collider: [0.8, 0.8],
    shape: { kind: 'pedestal', size: [0.7, 1.05], plaque: { title: 'Musée des Savoirs', subtitle: 'Quatre ailes, un seul visiteur' } },
    interact: {
      label: 'Lire la plaque',
      actions: [
        { type: 'narrate', line: 'atrium_plaque' },
        {
          type: 'showPanel',
          panel: {
            title: 'Musée des Savoirs',
            subtitle: 'Plan de la visite',
            text: 'Au nord, l’Espace. À l’est, la Médecine. Au sud, le Savoir et l’Éducation. À l’ouest, la Communication. Texte provisoire : remplacez-le par votre propre histoire.',
          },
        },
      ],
    },
  },
  {
    id: 'atrium_armillary',
    name: 'Sphère armillaire',
    position: [0, 1.05, 0],
    shape: armillarySphere(),
    inspect: { description: 'Des anneaux de laiton qui décrivent le ciel, tel qu’on l’imaginait autrefois.' },
  },
  {
    // Under the north-west downlight, turned towards the middle of the atrium.
    id: DETECTIVE_DESK,
    name: 'Bureau du détective Kairo',
    position: [-4, 0, -3.5],
    rotation: [0, Math.PI / 4, 0],
    collider: [1.7, 1.7],
    shape: interrogationDesk(),
    interact: { label: 'S’asseoir', actions: [{ type: 'interrogate', desk: DETECTIVE_DESK }] },
    inspect: {
      description:
        'Des dossiers, une loupe, une lampe verte. Sur la plaque : « Détective Kairo ». Une chaise attend le suspect. Le suspect, c’est vous.',
    },
  },
  { id: 'atrium_bench_w', name: 'Banc', position: [-4, 0, 4.2], collider: [2.2, 0.5], shape: bench() },
  { id: 'atrium_bench_e', name: 'Banc', position: [4, 0, 4.2], collider: [2.2, 0.5], shape: bench() },
];

export const museum: RoomDef = {
  id: 'museum',
  name: 'Musée des Savoirs',
  height: HALL_HEIGHT,
  ceiling: '#5d5850',
  areas: [
    { id: 'atrium', name: 'Atrium', min: [-ATRIUM, -ATRIUM], max: [ATRIUM, ATRIUM], floor: '#8a7f70', walls: '#cdc4b2' },
    ...sections.map((s) => s.area),
  ],
  spawn: { position: [0, 5.2], yaw: 0 },
  entries: {
    // Back from the Musée du Futur, in front of its door at the end of the Médecine wing.
    from_future: FUTURE_DOOR_ENTRY,
  },
  lights: [
    // Low base light: the spotlights do the work, so there is contrast between lit and unlit.
    { kind: 'ambient', intensity: 0.25 },
    { kind: 'hemisphere', color: '#fff1dc', groundColor: '#3a3028', intensity: 0.35 },
    // Downlights making pools on the atrium floor (over the benches and towards the far corners).
    ...([
      [-4, 4.2],
      [4, 4.2],
      [-4, -3.5],
      [4, -3.5],
    ] as const).map(([x, z]): LightDef => ({
      kind: 'spot',
      position: [x, HALL_HEIGHT - 0.15, z],
      target: [x, 0, z],
      color: '#ffe9cc',
      intensity: 40,
      angle: 0.32,
      penumbra: 0.8,
    })),
    { kind: 'point', position: [0, HALL_HEIGHT - 1.2, 0], color: '#ffe6c4', intensity: 14 },
    // Spotlight on the central plaque and armillary sphere.
    { kind: 'spot', position: [0, HALL_HEIGHT - 0.15, 1.3], target: [0, 1.2, 0], color: '#ffe9cc', intensity: 30, angle: 0.3, penumbra: 0.75 },
    ...sections.flatMap((s) => s.lights),
  ],
  objects: [...atriumObjects, ...sections.flatMap((s) => s.objects)],
  triggers: [
    {
      id: 'intro',
      min: [-2, 3.5],
      max: [2, 6.5],
      actions: [
        { type: 'narrate', line: 'intro' },
        { type: 'narrate', line: 'intro_2' },
        { type: 'narrate', line: 'kairo_hello' },
      ],
    },
    ...sections.flatMap((s) => s.triggers),
  ],
};

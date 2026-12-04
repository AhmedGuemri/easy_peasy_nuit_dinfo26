import type { NarrationLine } from '../engine/types';

/**
 * Narrator lines. The key is the line id used by `narrate` actions.
 * Voice file: drop `public/audio/<id>.mp3` (or set `audio`). Without a file,
 * the subtitle is shown on its own for a duration based on its length.
 * All lines are placeholders until the real story arrives.
 */
export const narrationLines: Record<string, NarrationLine> = {
  /* ----- Atrium ----- */
  intro: {
    text: "Voici l'histoire de quelqu'un qui entra dans un musée désert. Ce quelqu'un, c'est vous.",
  },
  intro_2: {
    text: 'Quatre ailes s’offraient à vous. Une personne raisonnable commencerait par celle d’en face.',
  },
  atrium_plaque: {
    text: 'Vous avez lu la plaque. Vous connaissez désormais le plan, ce qui ne vous empêchera pas de vous perdre.',
  },

  /* ----- Entering each wing ----- */
  enter_communication: {
    text: "L'aile de la communication. Des siècles passés à chercher comment se parler, et vous voilà seul, dans une salle silencieuse.",
  },
  enter_medicine: {
    text: "L'aile de la médecine. Ne touchez à rien. Surtout pas aux bocaux.",
  },
  enter_knowledge: {
    text: "L'aile du savoir et de l'éducation. Vous sentiez que vous alliez apprendre quelque chose. Ou pas.",
  },
  enter_space: {
    text: "L'aile de l'espace. L'univers est immense. La salle, nettement moins.",
  },

  /* ----- Communication ----- */
  phone_pickup: {
    text: 'Vous avez décroché. Personne au bout du fil. Évidemment.',
  },
  radio_on: {
    text: 'Vous avez tourné le bouton. Rien. La radio, comme le reste du musée, avait cessé d’émettre depuis longtemps.',
  },
  tv_on: {
    text: "Vous avez allumé le téléviseur. Comme si vous n'aviez rien de mieux à faire.",
  },
  tv_off: {
    text: "Vous l'avez éteint. La pièce sembla soudain plus silencieuse.",
  },

  /* ----- Medicine ----- */
  microscope_look: {
    text: 'Vous avez collé votre œil à l’oculaire. Vous n’avez vu que votre propre cil.',
  },

  /* ----- Knowledge & education ----- */
  globe_spin: {
    text: 'Le globe tourna, tourna, puis s’arrêta sur l’océan. Comme toujours.',
  },
  book_read: {
    text: 'Vous vous êtes penché sur le livre. Une curiosité tout à fait admirable.',
  },

  /* ----- Space ----- */
  mobile_look: {
    text: 'Vous avez levé les yeux vers les planètes. Elles ne vous ont pas rendu votre regard.',
  },
  telescope_look: {
    text: 'Vous avez regardé dans la lunette. Elle était pointée sur le plafond. Les étoiles, ce soir, étaient en peinture.',
  },

  /* ----- The door to the future (end of the Médecine wing) ----- */
  future_door_near: {
    text: 'Au fond de l’aile, une porte lumineuse. Rien, dans un musée du XIXe siècle, ne justifiait sa présence. Vous alliez évidemment la franchir.',
  },

  /* ----- Musée du Futur ----- */
  futur_arrivee: {
    text: 'Vous avez franchi la porte. De l’autre côté : le futur. Il sentait le désinfectant et l’électricité.',
  },
  futur_alerte: {
    text: 'Une alarme. Rouge, bien sûr : le futur n’a pas réinventé les alarmes. Quelque part, un patient attend un vaccin.',
  },
  futur_galerie: {
    text: 'Trois inventions, trois dates. Le futur était rangé par ordre chronologique. C’était bien la seule chose rangée ici.',
  },
  soins_entree: {
    text: 'Un patient holographique, brûlant de fièvre. Son bracelet est rouge vif : il souffre beaucoup. Il lui faut un vaccin. Vous avez vu des moustiques, en passant.',
  },
  capsule_prise: {
    text: 'Vous avez pris une capsule de moustiques. Ils bourdonnent. Ils ont l’air très fiers de leur nouveau métier.',
  },
  essaim_bourdonne: {
    text: 'L’essaim bourdonne. Pour la première fois de l’histoire, ce bruit avait quelque chose de rassurant.',
  },
  patient_sans_vaccin: {
    text: 'Vous lui avez pris le pouls. Il est très rapide. Votre compassion est notée. Un vaccin serait plus efficace.',
  },
  patient_gueri: {
    text: 'Vous avez ouvert la capsule. Les moustiques ont piqué, une fois chacun, avec un grand professionnalisme. Le bracelet du patient passa du rouge au vert.',
  },
  musee_restaure: {
    text: 'Et, comme par magie (en réalité, par script), les alarmes se turent. Le musée du futur était réparé. Par vous. Et par des moustiques.',
  },
  patient_merci: {
    text: 'Le patient vous remercie. Il remercie aussi les moustiques, ce qui, admettez-le, est une première.',
  },
  bracelet_essai: {
    text: 'Vous avez mis le bracelet. Il est vert : aucune douleur. Le narrateur, lui, aurait parié sur un léger jaune.',
  },
  bracelet_retire: {
    text: 'Vous avez retiré le bracelet. Votre douleur redevient une affaire privée.',
  },
  pilule_avalee: {
    text: 'Vous avez avalé la pilule. Trente minutes de course, sans faire un pas. Votre cœur s’emballe. Vos jambes, elles, n’ont rien remarqué.',
  },
  pilule_deja: {
    text: 'Une seule par visite. Les médecins recommandent tout de même la marche. Pour la vue.',
  },
};

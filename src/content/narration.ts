import type { NarrationLine } from '../engine/types';

/**
 * Narrator lines. The key is the line id used by `narrate` actions.
 * The narrator is Kairo, the museum's floating hourglass: each line is spoken and shown as a
 * subtitle at the bottom of the screen, and `mood` sets the colour of its eyes (default 'idle').
 * Voice file: `public/audio/<id>.mp3`, generated with Deepgram by `npm run voices` (run it again
 * after adding or changing a line), or set `audio` to use another file. Without a file, the
 * subtitle is shown on its own for a duration based on its length.
 *
 * The `vo_*` lines are the exhibits' voice-overs, translated from the script
 * "Inventions That Changed Our Lives". Voice direction, by tone:
 * - Émotion: start slow and low, pause after the problem, then lift on the solution.
 * - Inspiration: warm and upbeat.
 * - Émerveillement: hushed and wondering, with a long pause before the last line.
 * The other lines (atrium, wing entrances, TV, mobile) are still placeholders.
 */
export const narrationLines: Record<string, NarrationLine> = {
  /* ----- Atrium ----- */
  intro: {
    text: "Voici l'histoire de quelqu'un qui entra dans un musée désert. Ce quelqu'un, c'est vous.",
    mood: 'happy',
  },
  intro_2: {
    text: 'Quatre ailes s’offraient à vous. Une personne raisonnable commencerait par celle d’en face.',
    mood: 'suspicious',
  },
  kairo_hello: {
    text: 'Et moi, c’est Kairo. Un sablier qui flotte et qui parle : le guide de ce musée. Je raconte, vous marchez. Et si vous doutez d’être humain, mon bureau est là, dans l’atrium.',
    mood: 'happy',
  },
  atrium_plaque: {
    text: 'Vous avez lu la plaque. Vous connaissez désormais le plan, ce qui ne vous empêchera pas de vous perdre.',
    mood: 'suspicious',
  },

  /* ----- Detective Kairo's desk (atrium) ----- */
  interro_quit: {
    text: 'Partir en plein interrogatoire ? Suspect… mais aussi très humain. L’affaire est suspendue.',
    mood: 'suspicious',
  },

  /* ----- Entering each wing ----- */
  enter_communication: {
    text: "L'aile de la communication. Des siècles passés à chercher comment se parler, et vous voilà seul, dans une salle silencieuse.",
  },
  enter_medicine: {
    text: "L'aile de la médecine. Ne touchez à rien. Surtout pas aux bocaux.",
    mood: 'worried',
  },
  enter_knowledge: {
    text: "L'aile du savoir et de l'éducation. Vous sentiez que vous alliez apprendre quelque chose. Ou pas.",
    mood: 'suspicious',
  },
  enter_space: {
    text: "L'aile de l'espace. L'univers est immense. La salle, nettement moins.",
    mood: 'happy',
  },

  /* ----- Médecine (voice-overs) ----- */
  // Émotion
  vo_mrna: {
    text: 'Le monde s’est tu. Les hôpitaux débordaient. Des familles se disaient adieu à travers une vitre. Puis, après des décennies d’un travail discret auquel presque personne ne croyait, un message fut écrit pour nos cellules. En moins d’un an, l’espoir est arrivé dans un minuscule flacon.',
    mood: 'worried',
  },
  // Émotion
  vo_hpv: {
    text: 'Pendant des générations, des mères, des sœurs et des filles ont été emportées par un cancer que nous ne savions pas arrêter. Aujourd’hui, une simple injection faite à un enfant peut l’arrêter avant même qu’il ne commence. Toute une génération pourrait grandir sans jamais connaître son nom.',
    mood: 'worried',
  },
  // Émotion
  vo_gene: {
    text: 'Certains enfants grandissaient en regardant le monde s’effacer peu à peu dans l’obscurité. Les médecins ne pouvaient que dire : il n’y a rien à faire. Jusqu’à aujourd’hui. Un traitement, un gène sain, et pour la première fois, ils ont pu voir les étoiles, et le visage de leur mère.',
    mood: 'worried',
  },

  /* ----- Communication (voice-overs) ----- */
  // Émotion
  vo_videocall: {
    text: 'La distance, c’était attendre des lettres, manquer les premiers pas, oublier le son d’une voix. Aujourd’hui, une grand-mère, à des océans de là, peut regarder son petit-enfant souffler ses bougies, en direct. Les kilomètres existent toujours, mais ils ne veulent plus dire adieu.',
    mood: 'worried',
  },
  // Inspiration
  vo_messaging: {
    text: 'Un message coûtait de l’argent. Et pour beaucoup de familles loin de chez elles, c’était de l’argent qu’elles n’avaient pas. Puis les mots sont devenus gratuits. Aujourd’hui, des milliards de personnes restent en contact, un message à la fois, où qu’elles soient.',
    mood: 'happy',
  },
  // Émotion
  vo_caption: {
    text: 'Imaginez une pièce pleine de rires, sans comprendre la blague. Pour des millions de personnes sourdes, c’était le quotidien. Aujourd’hui, chaque mot apparaît à l’instant où il est prononcé. Plus personne n’a à rester en dehors de la conversation.',
    mood: 'worried',
  },
  tv_on: {
    text: "Vous avez allumé le téléviseur. Comme si vous n'aviez rien de mieux à faire.",
    mood: 'suspicious',
  },
  tv_off: {
    text: "Vous l'avez éteint. La pièce sembla soudain plus silencieuse.",
    mood: 'sleepy',
  },

  /* ----- Savoir & éducation (voice-overs) ----- */
  // Inspiration
  vo_ereader: {
    text: 'Toute une bibliothèque, plus légère qu’un seul livre. N’importe quelle histoire, dans n’importe quelle langue, à n’importe quelle heure, avec un texte aussi grand que vos yeux en ont besoin. Lire ne dépend plus de l’endroit où l’on vit.',
    mood: 'happy',
  },
  // Inspiration
  vo_languages: {
    text: 'Apprendre une langue, c’était des cours coûteux et des années d’étude. Aujourd’hui, ça tient dans la poche. Cinq minutes par jour, et le monde devient un peu plus petit.',
    mood: 'happy',
  },
  // Inspiration
  vo_ai_tutor: {
    text: 'Tous les enfants ne peuvent pas se payer un professeur particulier. Toutes les questions ne peuvent pas attendre demain. Aujourd’hui, chaque élève a un guide patient, qui ne se lasse jamais de demander : « Tu veux que je t’explique autrement ? »',
    mood: 'happy',
  },

  /* ----- Espace (voice-overs) ----- */
  // Émerveillement
  vo_blackhole: {
    text: 'Pendant un siècle, les trous noirs n’étaient que des équations, invisibles, impossibles à voir. Puis la Terre est devenue un télescope. Et pour la première fois, l’humanité a regardé dans le noir… et l’a vu la regarder en retour.',
  },
  // Émerveillement
  vo_rocket: {
    text: 'Pendant soixante ans, chaque fusée construite était jetée après un seul vol. Puis l’une d’elles est revenue. Elle s’est posée debout, prête à repartir, et la porte de l’espace est enfin restée ouverte.',
  },
  // Émerveillement
  vo_webb: {
    text: 'Trente ans de rêve. Un miroir doré qui se déploie à un million et demi de kilomètres de chez nous. Et aujourd’hui, nous voyons une lumière partie des premières galaxies avant même que la Terre n’existe. Nous regardons l’aube du temps.',
  },
  mobile_look: {
    text: 'Vous avez levé les yeux vers les planètes. Elles ne vous ont pas rendu votre regard.',
    mood: 'sleepy',
  },

  /* ----- Médecine : la porte lumineuse, puis le Musée du Futur (2026 – 2046) ----- */
  future_door_near: {
    text: 'Au fond de l’aile, une porte lumineuse. Rien, dans un musée du XIXe siècle, ne justifiait sa présence. Vous alliez évidemment la franchir.',
    mood: 'suspicious',
  },
  porte_verrouillee: {
    text: 'La porte refusa de s’ouvrir. Une console clignotait à côté : « Audit de sécurité requis ». Même le futur avait des mots de passe.',
    mood: 'suspicious',
  },
  porte_audit_ouverte: {
    text: 'Faille trouvée, prouvée, corrigée. La porte s’ouvrit avec un petit bip satisfait. Le futur, désormais, vérifiait tout le monde. Même vous.',
    mood: 'happy',
  },
  futur_arrivee: {
    text: 'Vous avez franchi la porte. De l’autre côté : le futur. Il sentait le désinfectant et l’électricité.',
    mood: 'happy',
  },
  futur_alerte: {
    text: 'Une alarme. Rouge, bien sûr : le futur n’a pas réinventé les alarmes. Quelque part, un patient attend un vaccin.',
    mood: 'worried',
  },
  futur_galerie: {
    text: 'Trois inventions, trois dates. Le futur était rangé par ordre chronologique. C’était bien la seule chose rangée ici.',
  },
  soins_entree: {
    text: 'Un patient holographique, brûlant de fièvre. Son bracelet est rouge vif : il souffre beaucoup. Il lui faut un vaccin. Vous avez vu des moustiques, en passant.',
    mood: 'worried',
  },
  capsule_prise: {
    text: 'Vous avez pris une capsule de moustiques. Ils bourdonnent. Ils ont l’air très fiers de leur nouveau métier.',
    mood: 'happy',
  },
  essaim_bourdonne: {
    text: 'L’essaim bourdonne. Pour la première fois de l’histoire, ce bruit avait quelque chose de rassurant.',
  },
  patient_sans_vaccin: {
    text: 'Vous lui avez pris le pouls. Il est très rapide. Votre compassion est notée. Un vaccin serait plus efficace.',
    mood: 'suspicious',
  },
  patient_gueri: {
    text: 'Vous avez ouvert la capsule. Les moustiques ont piqué, une fois chacun, avec un grand professionnalisme. Le bracelet du patient passa du rouge au vert.',
    mood: 'happy',
  },
  musee_restaure: {
    text: 'Et, comme par magie (en réalité, par script), les alarmes se turent. Le musée du futur était réparé. Par vous. Et par des moustiques.',
    mood: 'happy',
  },
  patient_merci: {
    text: 'Le patient vous remercie. Il remercie aussi les moustiques, ce qui, admettez-le, est une première.',
    mood: 'happy',
  },
  bracelet_essai: {
    text: 'Vous avez mis le bracelet. Il est vert : aucune douleur. Le narrateur, lui, aurait parié sur un léger jaune.',
    mood: 'suspicious',
  },
  bracelet_retire: {
    text: 'Vous avez retiré le bracelet. Votre douleur redevient une affaire privée.',
  },
  pilule_avalee: {
    text: 'Vous avez avalé la pilule. Trente minutes de course, sans faire un pas. Votre cœur s’emballe. Vos jambes, elles, n’ont rien remarqué.',
    mood: 'worried',
  },
  pilule_deja: {
    text: 'Une seule par visite. Les médecins recommandent tout de même la marche. Pour la vue.',
    mood: 'suspicious',
  },
};

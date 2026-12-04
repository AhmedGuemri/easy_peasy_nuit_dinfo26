# Kairo · Comment nous avons construit la mascotte

**Nuit de l'Info 2026 · Le Musée Oublié**

Ce document raconte la construction de **Kairo**, le guide et narrateur du jeu : le personnage, son corps en 3D, son visage, sa façon de se déplacer, ses sous-titres et sa voix. Il s'adresse au jury et à toute personne qui voudrait reprendre le code.

Voir aussi : [ToIAOrnotToBE.md](ToIAOrnotToBE.md) (l'interrogatoire du Détective Kairo) et [CyberEscapeChallenge.md](CyberEscapeChallenge.md) (le projet et les énigmes).

![Kairo dans l'atrium, à droite, et son sous-titre en bas de l'écran](images/kairo-atrium.png)

*Kairo dans l'atrium (à droite) : un sablier flottant aux yeux orange. Sa réplique s'affiche en sous-titre, avec un liseré de la même couleur.*

---

## 1. Le personnage

### L'idée

Le musée est figé depuis 2006 ; le jeu parle du temps qui passe et des inventions des vingt dernières années. Il fallait un guide qui **incarne le temps** : nous avons choisi un **sablier**, le vieux sablier du musée, dont le sable s'est arrêté en 2006.

Pour qu'il puisse parler et montrer ses émotions, nous lui avons donné **un écran pour visage**, enroulé autour de sa taille : deux yeux et une bouche lumineux. Il flotte, porte une petite antenne, et commente tout avec un humour pince-sans-rire, dans l'esprit de *The Stanley Parable*.

Kairo est un **personnage original** de l'équipe. Il est né dans notre premier prototype, *Tech Museum*, puis a été reconstruit pour ce jeu.

### Son rôle

| Rôle | Ce que cela donne |
|---|---|
| **Narrateur** | Chaque réplique du jeu est dite à voix haute par Kairo et affichée en sous-titre. |
| **Guide** | Il accompagne le joueur et vole jusqu'à l'invention dont il raconte l'histoire. |
| **Détective** | À son bureau dans l'atrium, il interroge le joueur pour savoir s'il est humain (voir [ToIAOrnotToBE.md](ToIAOrnotToBE.md)). |

---

## 2. Le corps en 3D

### Pas de fichier 3D : tout est construit en code

Kairo n'est pas un modèle importé. Il est **assemblé à partir de formes simples** de Three.js (cônes, cylindres, sphères, une boîte) dans le composant React `src/scene/Kairo.tsx`. Ce choix a trois avantages : rien à télécharger, chaque pièce peut être animée séparément (yeux, bouche), et la mascotte se modifie en changeant quelques nombres.

| Pièce | Forme | Matière |
|---|---|---|
| Les deux ampoules de verre | deux cônes ouverts, pointes jointes à la taille | verre : blanc, transparent à 22 % |
| Le sable du haut (ce qui reste) | un cône à l'envers | sable : orange **lumineux** (`#f5a524`) |
| Le tas de sable du bas | un cône aplati | sable |
| Les deux capuchons | deux disques (cylindres très fins) | laiton : doré, métallique |
| La bande-écran | un cylindre autour de la taille | écran : presque noir |
| Les yeux | deux petites sphères sur l'écran | lumière pure, couleur de l'humeur |
| La bouche | une petite barre (boîte) | lumière pure, couleur de l'humeur |
| L'antenne | une tige fine et une boule au bout | laiton et sable |
| L'ombre | un disque flou posé au sol | noir transparent |

Le modèle mesure environ 60 cm, puis il est réduit à **62 %** : Kairo fait à peu près la taille d'une tête. Le sable est légèrement **émissif** (il produit sa propre lumière), pour que Kairo reste visible dans les ailes sombres du musée.

**Détails :**

- Les cinq matières sont créées **une seule fois** et partagées par toutes les pièces ; elles sont libérées de la mémoire quand Kairo disparaît.
- Kairo est **impossible à cliquer** : chaque pièce ignore les clics (lancer de rayon désactivé). Il ne gêne donc jamais le joueur qui clique sur le sol ou sur une œuvre à travers lui.
- Son **ombre** pâlit quand il monte : son opacité est divisée par sa hauteur.

---

## 3. Le visage : humeurs, clignements, bouche

### Les humeurs

Chaque réplique du jeu peut indiquer une **humeur** ; les yeux, la bouche et le sous-titre prennent sa couleur.

| Humeur | Couleur |
|---|---|
| Neutre | bleu `#5cc4ff` |
| Content | turquoise `#3dd6c2` |
| Inquiet | rose `#ff5cbe` |
| Soupçonneux | orange `#f5a524` |
| Endormi | gris `#5a6a66` |
| Bug | magenta `#ff4fb8` |

Les couleurs ne changent pas d'un coup : à chaque image, la couleur actuelle se rapproche un peu de la couleur visée (interpolation), ce qui donne un **fondu** d'environ un cinquième de seconde.

L'humeur vient, par ordre de priorité : de l'interrogatoire en cours, sinon de la réplique dite, sinon *neutre*.

### Le clignement

Toutes les **2,5 à 5,5 secondes** (au hasard, pour ne pas paraître mécanique), les yeux s'écrasent verticalement à 15 % de leur hauteur pendant 0,12 seconde.

### La bouche

Quand Kairo parle, la hauteur de sa bouche varie selon le produit de deux sinusoïdes de fréquences différentes :

```ts
hauteur = 1 + 2,2 × |sin(11 t)| × |sin(3,7 t + 1)|
```

Le résultat est irrégulier, comme une vraie syllabation, sans avoir besoin d'analyser le son. La bouche reste fermée pendant l'interrogatoire, où Kairo « écrit » au lieu de parler.

---

## 4. Le déplacement : un compagnon qui ne gêne pas

C'était la partie la plus délicate. Un compagnon qui suit le joueur doit être **visible**, mais jamais **dans le chemin**, jamais **dans un mur**, et jamais **entre le joueur et ce qu'il regarde**.

À chaque image (60 fois par seconde), Kairo choisit d'abord **où il veut être**, puis **s'y rend en douceur**.

### Où être : trois situations, par ordre de priorité

1. **Pendant l'interrogatoire :** au-dessus de son bureau, du côté opposé au joueur, pour que le bureau reste entre eux.
2. **Quand il raconte une invention** (et que le joueur est à moins de 8 m) : **à côté** de l'œuvre, un peu plus haut qu'elle, et légèrement tourné vers le joueur. Il essaie d'abord le côté droit du joueur, puis le gauche, puis devant l'œuvre ; il prend la première place qui n'est pas dans un mur. Ainsi, Kairo et l'œuvre sont visibles en même temps, et Kairo ne se met devant elle que si les deux côtés sont bloqués.
3. **Le reste du temps :** il suit le joueur. Il essaie quatre places, dans cet ordre :

| Essai | Position par rapport au joueur |
|---|---|
| 1 | 2,1 m devant, 1 m à droite |
| 2 | 1,4 m devant, 0,8 m à droite |
| 3 | 0,3 m devant, 0,9 m à droite |
| 4 | 0,3 m devant, 0,9 m à gauche |

Une place est acceptée seulement si elle n'est pas dans un obstacle (mur, vitrine, meuble) **et** si la ligne droite depuis le joueur ne traverse pas de mur (vérifiée tous les 25 cm). Sans cette deuxième vérification, Kairo pourrait se placer dans la salle voisine, derrière une cloison. Si aucune place n'est libre (le joueur est dans un coin, face au mur), Kairo reste où il est.

### S'y rendre en douceur

- **Mouvement amorti :** à chaque image, Kairo parcourt une fraction de la distance qui le sépare de sa cible. Il accélère quand il est loin et ralentit en arrivant, sans à-coups.
- **Vitesses différentes :** il suit le joueur vite, va au bureau un peu moins vite, et vole vers une œuvre plus lentement, comme un guide.
- **Téléportation :** au début d'une partie, au chargement d'une sauvegarde, en changeant de salle ou s'il est à plus de 30 m, Kairo apparaît directement à sa place au lieu de traverser tout le musée.
- **Espace personnel :** si le joueur se retourne ou lui fonce dessus, Kairo ne passe pas à travers sa tête. Sous 0,9 m, il **tourne autour du joueur** (au plus 3,5 radians par seconde) vers sa nouvelle place.
- **Flottement :** il monte et descend doucement de 5 cm (une sinusoïde).
- **Regard :** il se tourne toujours vers la caméra, pour que le joueur voie son visage.

---

## 5. Les sous-titres

Chaque réplique s'affiche en **sous-titre, toujours en bas et au centre de l'écran**, comme au cinéma. Le nom « Kairo » et le liseré gauche prennent la couleur de son humeur, comme ses yeux : on sait qui parle et sur quel ton, même quand Kairo est hors champ. Le texte est annoncé aux lecteurs d'écran (`aria-live`).

**Une place réservée.** Les sous-titres passent au-dessus des fenêtres du jeu (plaques, terminal, audit de la porte, vue d'inspection), mais ne les cachent pas. Tant qu'un sous-titre est affiché, sa hauteur est mesurée en continu (`ResizeObserver`) et publiée dans une variable CSS, `--subtitle-space`. Les fenêtres l'utilisent pour remonter et réduire leur hauteur, puis reviennent en place quand le sous-titre disparaît.

**Une première version, abandonnée.** Au début, la réplique s'affichait dans une **bulle de bande dessinée qui suivait Kairo** à l'écran. À chaque image, la position 3D de Kairo était projetée en pixels pour placer la bulle au-dessus de lui, à côté de lui, ou en bas de l'écran s'il était hors champ. Elle a été remplacée par des sous-titres fixes en même temps que l'arrivée de la voix : le texte est toujours au même endroit, et le code est plus simple.

Pendant l'interrogatoire, il n'y a pas de sous-titre : Kairo parle dans la fenêtre de discussion.

---

## 6. La voix : la file de narration

Toutes les répliques sont dans un seul fichier, `src/content/narration.ts`, avec leur texte et leur humeur. Le moteur de narration (`src/engine/narration.ts`) :

- **met les répliques en file d'attente** : elles sont dites l'une après l'autre, jamais coupées, avec une courte pause de 0,35 s entre deux ;
- **ignore les doublons** : une réplique déjà en cours ou déjà en attente n'est pas ajoutée une deuxième fois ;
- **joue le fichier de voix** `public/audio/<identifiant>.mp3`, et garde le sous-titre affiché pendant toute sa durée. S'il manque, le sous-titre reste affiché un temps calculé d'après la longueur du texte (65 ms par caractère, 2,5 s au minimum). Un fichier absent n'est cherché qu'une fois ;
- **se met en pause** avec le jeu et pendant l'interrogatoire, puis reprend là où elle s'était arrêtée ;
- **fait voler Kairo** : une réplique peut nommer une œuvre (`at`), vers laquelle Kairo se rend pendant qu'il parle.

### La voix de Kairo

La voix est générée par **synthèse vocale** avec l'API **Deepgram** (voix française `aura-2-hector-fr`), par le script `scripts/generate-voices.mjs` :

```bash
npm run voices                           # seulement les répliques nouvelles ou modifiées
npm run voices -- --only intro,vo_webb   # seulement ces répliques
npm run voices -- --force                # tout régénérer
```

- Le script lit toutes les répliques de `narration.ts` et crée un mp3 par réplique dans `public/audio/`.
- Il note dans `public/audio/voices.json` une **empreinte** (SHA-1) du texte et de la voix utilisés. Au lancement suivant, il ne régénère que les répliques dont le texte a changé : cela économise les appels à l'API.
- Le texte est nettoyé avant l'envoi (apostrophes typographiques, espaces en trop) pour une prononciation correcte.
- **La clé Deepgram ne quitte jamais l'ordinateur du développeur :** elle est lue dans `.env`, ignoré par Git. Les mp3 générés sont, eux, ajoutés au dépôt. Le site publié n'a donc besoin ni de clé, ni d'appel à Deepgram : il lit des fichiers audio ordinaires.

Aujourd'hui, **les 41 répliques** du jeu ont leur fichier de voix.

### Ajouter une réplique

Ajouter une réplique ne demande aucun code, seulement une entrée dans `narration.ts` :

```ts
porte_verrouillee: {
  text: 'La porte refusa de s’ouvrir. […] Même le futur avait des mots de passe.',
  mood: 'suspicious',
},
```

puis une action dans le contenu du jeu : `{ type: 'narrate', line: 'porte_verrouillee', at: 'med_porte_futur' }`.

Enfin, `npm run voices` génère sa voix.

---

## 7. Du prototype au jeu

Kairo vient du prototype *Tech Museum* de l'équipe (`mascot.js`, JavaScript sans framework). Dans ce prototype, il vivait surtout **dans un coin de l'écran**, en 2D, avec des réglages de bavardage.

| Repris et reconstruit | Laissé de côté, volontairement |
|---|---|
| Le personnage : sablier, écran-visage, sable orange, capuchons en laiton | L'avatar 2D dans le coin de l'écran |
| Les humeurs et leurs couleurs | Le panneau de réglages (niveau de bavardage, muet) |
| Le Détective Kairo et son interrogatoire | Le mode « Clippy » |
| Le ton : drôle, un peu sarcastique | La chasse aux anomalies |

Dans le jeu, Kairo est devenu **un personnage du monde en 3D**, qui se déplace avec le joueur, et **le narrateur unique** : il n'y a plus de sous-titres séparés, tout passe par sa voix et ses sous-titres. Le code a été réécrit en **React, TypeScript et React Three Fiber**, et les textes traduits en français.

---

## 8. Fichiers

| Fichier | Rôle |
|---|---|
| `src/scene/Kairo.tsx` | Le corps 3D, le visage et le déplacement, à chaque image. |
| `src/engine/kairo.ts` | Les humeurs et leurs couleurs, la hauteur de vol, la place au-dessus du bureau. |
| `src/ui/Hud.tsx` | Les sous-titres : texte, couleur d'humeur, place réservée en bas de l'écran. |
| `src/index.css` | Les fenêtres du jeu qui remontent pour laisser la place aux sous-titres. |
| `scripts/generate-voices.mjs` | La génération de la voix avec Deepgram (`npm run voices`). |
| `public/audio/` | Les 41 fichiers mp3 de la voix, et `voices.json` (d'après quel texte chacun a été généré). |
| `src/engine/narration.ts` | La file de narration : ordre, audio ou durée estimée, pause et reprise. |
| `src/content/narration.ts` | Toutes les répliques de Kairo, avec leur humeur. |
| `src/scene/Game.tsx` | Place Kairo dans la scène. |

---

## 9. Tests

| Vérification | Résultat |
|---|---|
| Au portage (jalon M1.9 du README) : batterie automatique de 56 vérifications, dont le suivi du joueur, le demi-tour sans traverser le joueur, le guidage vers les œuvres, le placement de la bulle (remplacée depuis par les sous-titres), et l'interrogatoire | ✅ 56 / 56 |
| Coût en performance mesuré au portage | aucun coût mesurable sur la fluidité |
| Capture d'écran en début de partie : Kairo suit le joueur, yeux orange (réplique « soupçonneuse »), sous-titre en bas avec le liseré orange | ✅ (image en haut de ce document) |
| Chaque réplique de `narration.ts` a son fichier de voix | ✅ 41 / 41 |
| Aucune erreur dans la console du navigateur | ✅ |

### Limites

- La voix est **synthétique** (Deepgram) : elle ne joue pas les émotions aussi bien qu'un comédien. Le format est prêt pour des enregistrements réels : il suffit de déposer d'autres mp3.
- Pendant l'interrogatoire, Kairo **écrit** et ne parle pas.
- Il n'y a **pas de recherche de chemin** : si toutes les places sont bloquées, Kairo attend au lieu de contourner l'obstacle.
- Kairo ne réagit pas encore à certains moments (joueur immobile longtemps, joueur qui fonce dans les murs). C'est prévu dans le backlog (jalon M2.1).

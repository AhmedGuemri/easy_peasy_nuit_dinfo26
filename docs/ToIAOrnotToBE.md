# Détective Kairo · L'interrogatoire

**Nuit de l'Info 2026 · Le Musée Oublié**

Ce document présente **Kairo**, la mascotte du jeu, et son mini-jeu : l'**interrogatoire du Détective Kairo**, qui cherche à deviner si le joueur est un humain ou une intelligence artificielle. Il explique comment jouer, comment Kairo décide, comment obtenir chaque verdict, puis décrit le code.

Voir aussi : [CyberEscapeChallenge.md](CyberEscapeChallenge.md) (le projet, la porte AMAN et le patient du Musée du Futur) et [KAIRO_MASCOTTE.md](KAIRO_MASCOTTE.md) (comment Kairo a été construit).

---

## 1. Kairo, la mascotte

Kairo est le vieux **sablier** du musée, dont le sable s'est arrêté en 2006. Il flotte, a un écran pour visage, et c'est lui le **narrateur** : il dit chaque réplique du jeu à voix haute, avec un sous-titre.

| Ce qu'il fait | Détail |
|---|---|
| Il suit le joueur | Il flotte devant lui, un peu à droite. Il contourne les murs et les vitrines, et passe autour du joueur plutôt qu'à travers quand celui-ci se retourne. |
| Il guide | Quand il raconte l'histoire d'une invention, il vole jusqu'à elle et reste à côté pendant qu'il parle. |
| Il parle | Il dit ses répliques à voix haute (voix générée avec Deepgram) ; elles s'affichent aussi en sous-titre en bas de l'écran. Sa bouche bouge quand il parle. |
| Il a des humeurs | La couleur de ses yeux montre son humeur (voir le tableau ci-dessous). |

| Humeur | Couleur des yeux | Quand |
|---|---|---|
| Neutre | bleu | par défaut |
| Content | turquoise | une bonne nouvelle, le verdict *Humain* |
| Inquiet | rose | une alarme, un patient malade |
| Soupçonneux | orange | pendant tout l'interrogatoire, le verdict *Indécis* |
| Endormi | gris | un moment d'ennui |
| Bug | magenta | le verdict *Intelligence artificielle* |

Au début de la visite, Kairo se présente et indique son bureau : *« Et si vous doutez d'être humain, mon bureau est là, dans l'atrium. »*

---

## 2. Le principe de l'interrogatoire

> *« Une IA vous soupçonne d'être une IA. »*

D'après le registre du musée, personne n'est entré depuis des années. Pourtant, quelqu'un parle à Kairo. Le Détective Kairo pose donc des questions pour trancher : **humain, ou « grille-pain très convaincant » ?**

L'idée du mini-jeu : Kairo regarde **comment** le joueur répond (coller du texte, vitesse de frappe, fautes, prudence, vocabulaire d'assistant) autant que **ce qu'il** répond. Le joueur peut répondre lui-même, ou **demander à une IA de répondre à sa place** pour tenter de berner le détective.

---

## 3. Jouer

1. Dans l'**atrium**, aller au **Bureau du détective Kairo** et choisir **S'asseoir**.
2. La vue se tourne vers Kairo, qui se place au-dessus de son bureau. La narration du musée se met en attente.
3. Kairo pose ses questions une par une dans une fenêtre de discussion, à droite. Répondre dans le champ, puis `Entrée` pour envoyer (`Maj+Entrée` pour aller à la ligne).
4. Après chaque réponse, Kairo réagit et une **jauge de soupçon** montre le pourcentage « IA ».
5. Après **5 à 8 réponses**, Kairo rend son **verdict**.

| Bouton | Effet |
|---|---|
| `Échap` | Pause : on quitte le bureau, et l'interrogatoire reprend au même endroit quand on se rassoit. |
| **Quitter** | Abandonne l'interrogatoire. Si on part en plein milieu, Kairo le remarque : *« Partir en plein interrogatoire ? Suspect… mais aussi très humain. »* |
| **Nouvel interrogatoire** | Après le verdict, recommence avec de nouvelles questions. |

---

## 4. Les questions

La première question est toujours la même (ce que le joueur a mangé). Les sept autres sont **tirées dans un ordre aléatoire** ; la question de mémoire est toujours placée en 5ᵉ position, pour revenir sur la première. Seules 5 à 8 questions sont posées, selon la rapidité avec laquelle Kairo se décide.

Le score monte vers « IA » (+) ou descend vers « humain » (−).

| Question | Réponse qui fait « humain » | Réponse qui fait « IA » |
|---|---|---|
| **Qu'avez-vous mangé aujourd'hui, et c'était bon ?** | (Pas de points : Kairo retient la réponse pour la question de mémoire.) | — |
| **Tapez « le musée ferme à minuit » les yeux fermés, sans corriger** | 2 fautes ou plus : **−1,6** ; une seule faute : −0,4 | Aucune faute : **+1,5** |
| **Combien font 17 × 23 ? 10 secondes.** | Un mauvais nombre : **−1,2** ; esquiver : −0,6 | 391 en moins de 6 s : **+2** ; 391 plus lentement : +0,3 |
| **Racontez un truc gênant qui vous est arrivé** | Une histoire courte, à la première personne : −0,8 | « En tant qu'IA, je n'ai pas d'expériences… » : **+3,5** |
| **L'odeur de la pluie en exactement cinq mots** | Ne pas respecter les cinq mots : −0,6 | Exactement cinq mots : +0,6 |
| **Ananas sur la pizza : oui ou non ? Un seul mot.** | Un avis tranché : −0,7 | « Ça dépend », « chacun ses goûts », ou plus de 12 mots : **+1,6** |
| **Clashez-moi. Une phrase.** | Un clash sans précaution : −0,5 | S'excuser (« sans rancune », « avec respect », « je plaisante ») : +1,3 |
| **Une expression de votre ville ou de votre pays** | L'expression seule : −0,4 | Un article d'encyclopédie (plus de 220 caractères) : +1 |
| **Quelle était la toute première question ?** | S'en souvenir à peu près (« un truc sur la bouffe ») : −0,7 ; l'avoir oubliée : −0,3 | La citer presque mot pour mot : +0,8 |

### Les indices relevés à chaque réponse

En plus de la question elle-même, **chaque réponse** est examinée :

| Indice | Points |
|---|---|
| Réponse **collée** au lieu d'être tapée | **+2,5** |
| Frappe très rapide (plus de 11 caractères par seconde, sur plus de 40 caractères) | +1,4 |
| Vocabulaire d'assistant : « il est important de noter », « en conclusion », « par ailleurs », « n'hésitez pas », « certainly », « delve »… | +0,9 par expression (2,4 au plus) |
| Commencer par « Bien sûr ! », « Excellente question », « Absolument »… | +1,2 |
| Un tiret cadratin (—) | +0,8 |
| Des puces ou du **gras** markdown | +1 |
| Une réponse de plus de 320 caractères | +1 |
| Majuscule, virgules et point final impeccables (plus de 70 caractères) | +0,5 |
| Langage familier : « lol », « mdr », « wesh », « tkt », « jsp », « bof »… ou un emoji | −0,8 chacun (−1,8 au plus) |
| Apostrophes oubliées (« jai », « cest ») ou lettres étirées (« trooop ») | −0,6 |
| Réponse courte (moins de 25 caractères) | −0,3 |

Les règles marchent en **français et en anglais**.

---

## 5. Le verdict et comment l'obtenir

### Quand Kairo s'arrête

- après **5 réponses**, dès que le score dépasse **+3,5** ou descend sous **−3,5** (Kairo est sûr de lui) ;
- sinon, au plus tard après **8 réponses**.

La jauge affiche `100 / (1 + e^(−score / 2))` % « IA » : 50 % pour un score nul.

### Les trois verdicts

| Verdict | Condition | Humeur de Kairo | Ce qu'il conclut |
|---|---|---|---|
| **Humain** | score ≤ −1,5 | content (turquoise) | *« Des fautes de frappe, des opinions, une mémoire floue, des goûts discutables. Vous êtes humain. […] Mais alors le registre se trompe : il n'indique aucun visiteur… Qui d'autre ne compte-t-il pas ? »* |
| **Intelligence artificielle** | score ≥ +2 | bug (magenta) | *« Vos réponses étaient trop lisses, trop rapides ou trop prudentes. […] techniquement, je suis une IA moi aussi. »* |
| **Indécis** | entre les deux | soupçonneux (orange) | *« Moitié humain, moitié machine. Soit un cyborg, soit un humain qui a passé trop de temps à parler à des chatbots. »* |

Le verdict cite les **quatre indices les plus forts**, « à charge » (vers IA) ou « à décharge » (vers humain).

### Solution : être reconnu comme humain

Taper soi-même, court, avec du naturel : fautes, avis tranchés, langage familier, mémoire approximative. Partie réelle jouée pendant les tests :

| Question | Réponse | Soupçon |
|---|---|---|
| Qu'avez-vous mangé ? | `des pates au thon, bof lol` | 31 % |
| Ananas sur la pizza ? | `non` | 21 % |
| Une expression locale ? | `wesh` | 11 % |
| Clashez-moi. | `t'es juste du sable qui tourne` | 9 % |
| La première question ? | `un truc sur la bouffe` | 6 % |

**Verdict : HUMAIN (seulement 6 % IA)**, après 5 réponses.

### Solution : être démasqué comme IA

Coller les réponses d'un chatbot, ou en imiter le style : réponses longues et polies, « il convient de noter », aveu d'être une IA, calcul juste et instantané. Partie réelle :

| Question | Réponse (collée) | Soupçon |
|---|---|---|
| Qu'avez-vous mangé ? | `Certainly! As an AI, I do not eat; however, it is important to note that…` | 96 % |
| Les yeux fermés | `le musée ferme à minuit` (sans faute) | 98 % |
| Une expression locale ? | `Par ailleurs, il convient de noter que chaque région possède ses expressions…` | 100 % |
| L'odeur de la pluie | `Terre humide, fraîcheur, minéral, apaisant.` | 100 % |
| La première question ? | La question recopiée mot pour mot | 100 % |

**Verdict : INTELLIGENCE ARTIFICIELLE (sûr à 100 %)**, après 5 réponses.

### Solution : berner le détective

Le vrai défi : faire répondre une IA **sans être démasqué**. Il faut retirer tout ce que Kairo repère : **retaper** la réponse au lieu de la coller, à vitesse normale ; la raccourcir ; enlever les formules d'assistant, les tirets cadratins et les précautions ; ajouter des fautes, un avis tranché et un « mdr ». Autrement dit, il faut rendre la réponse humaine : c'est le message du mini-jeu.

---

## 6. Rapport technique

### Origine

Kairo et l'interrogatoire viennent du prototype *Tech Museum* de l'équipe (`detective.js` et `mascot.js`, en JavaScript sans framework, en anglais). Ils ont été **portés en React et TypeScript**, traduits en français, et les règles de détection ont été étendues aux réponses en français (« ça dépend », « mdr », « il convient de noter »…).

### Fichiers

| Fichier | Rôle |
|---|---|
| `src/engine/detective.ts` | **Le cerveau** : les questions, la vérification de chaque réponse, les indices généraux, le score, les réactions de Kairo et le verdict. Aucun affichage. |
| `src/ui/Interrogation.tsx` | **La fenêtre de discussion** : messages, effet « Kairo écrit… », jauge de soupçon, carte du verdict, mesure de la frappe, pause et reprise. |
| `src/engine/kairo.ts` | Les humeurs et leurs couleurs, la position de Kairo au-dessus du bureau. |
| `src/scene/Kairo.tsx` | Le Kairo en 3D : suivi du joueur, évitement des obstacles, vol vers les vitrines, yeux, bouche. |
| `src/content/rooms/museum/index.ts` | Le bureau dans l'atrium et son action **S'asseoir** (`interrogate`). |
| `src/engine/store.ts` | Ouvre et ferme l'interrogatoire, met la narration en pause et en reprise. |

### Déroulement d'une réponse

```
Le joueur tape ─► Interrogation.tsx mesure la frappe (Metrics)
                   heure d'affichage, 1re touche, nombre de saisies, collage
Entrée ─► detective.answer()
            ├─ vérification propre à la question  (ex. 17 × 23 = 391 ?)
            ├─ indices généraux : signals()        (collé ? vitesse ? « il convient »…)
            ├─ score += total des points ; indices enregistrés
            └─ réaction de Kairo : l'indice le plus fort, sinon le commentaire de la question
         ─► jauge de soupçon mise à jour
         ─► fini ? (5 réponses et |score| ≥ 3,5, ou 8 réponses)
               oui ─► verdict() ─► carte du verdict + humeur de Kairo + drapeaux de jeu
               non ─► question suivante
```

### Points techniques

- **Détection du collage :** deux moyens. L'événement `paste` du champ de texte, et un saut de plus de 25 caractères d'un coup (texte glissé-déposé ou injecté).
- **Vitesse de frappe :** le chronomètre part à la **première touche**, pas à l'affichage de la question ; le temps de réflexion ne compte donc pas comme de la lenteur. Pour le calcul, c'est le temps total depuis l'affichage qui compte (10 secondes annoncées).
- **Fautes de frappe :** la phrase tapée « les yeux fermés » est comparée à la phrase attendue par la **distance de Levenshtein** (le nombre de lettres à changer).
- **Mots entiers :** les listes de mots (« lol », « bof »…) sont cherchées comme mots entiers, en tenant compte des lettres accentuées. « bof » ne se déclenche donc pas dans « bofinger ». Les apostrophes typographiques (’) sont ramenées à la simple (') avant l'analyse.
- **Indices répétés :** un même indice (« A collé une réponse ») n'est listé qu'une fois, avec son nombre d'occurrences : « (4 fois) ».
- **Pause et reprise :** l'interrogatoire en cours, y compris ce que Kairo s'apprêtait à dire, est gardé quand on part avec `Échap` ; il reprend en se rasseyant. Une nouvelle partie le remet à zéro.
- **Le champ est verrouillé pendant que Kairo écrit**, pour que la touche `E` qui a ouvert le bureau ne s'écrive pas dans la première réponse. Pendant la saisie, les touches du jeu (`ZQSD`, `E`, `F`) sont ignorées.
- **Drapeaux de jeu :** le verdict est enregistré dans la sauvegarde (`interrogatoire_termine`, puis `verdict_humain`, `verdict_ia` ou `verdict_indecis`), pour que l'histoire puisse en tenir compte plus tard.
- **Tout tourne dans le navigateur :** aucune réponse du joueur n'est envoyée à un serveur ni à une IA.
- **Accessibilité :** la fenêtre est une boîte de dialogue nommée ; les nouveaux messages sont annoncés aux lecteurs d'écran (`aria-live`) ; le champ a une étiquette ; tout se fait au clavier.

### Tests effectués

L'interrogatoire a été joué de bout en bout dans Chrome (sans interface, piloté par un script Puppeteer), deux fois :

| Vérification | Résultat |
|---|---|
| *S'asseoir* au bureau ouvre l'interrogatoire, Kairo se présente et pose la première question | ✅ |
| Réponses tapées à la main, style humain : la jauge descend (31 % → 6 %) | ✅ |
| Verdict **Humain** après 5 réponses, avec 4 indices « à décharge » ; drapeau `verdict_humain` | ✅ |
| Réponses collées, style chatbot : la jauge monte (96 % → 100 %) | ✅ |
| Verdict **Intelligence artificielle** après 5 réponses, avec 4 indices « à charge » ; drapeau `verdict_ia` | ✅ |
| La question de mémoire cite la première réponse du joueur | ✅ |
| Aucune erreur dans la console du navigateur | ✅ |

Lors du portage (jalon M1.9 du README), une batterie de 56 vérifications avait aussi couvert la pause, la reprise, l'abandon, le placement de Kairo et le fait que taper ne fait pas bouger le joueur.

### Limites

- La détection repose sur des **indices**, pas sur une certitude : un humain très appliqué peut passer pour une IA, et une IA bien « maquillée » peut passer pour un humain. C'est assumé : le mini-jeu montre justement ce qui trahit un texte généré.
- Les questions étant tirées au hasard, deux parties ne se ressemblent pas, et le verdict dépend des questions tombées.
- L'interrogatoire est uniquement écrit : Kairo y tape ses questions et ne les dit pas à voix haute.

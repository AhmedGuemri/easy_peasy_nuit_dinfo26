# Le Musée Oublié · Documentation

**Nuit de l'Info 2026 · Défi AMAN Technologies (cybersécurité)**

Ce document présente le projet, explique son fonctionnement et donne la solution détaillée de chaque énigme. La dernière partie décrit le code de l'énigme principale : la porte verrouillée entre le musée d'hier et le Musée du Futur.

| Livrable | Lien |
|---|---|
| Application web (jeu) | **À compléter : lien public après déploiement** |
| Code source | https://github.com/AhmedGuemri/nuit_dinfo26 |
| Cette documentation | `docs/CyberEscapeChallenge.md` dans le dépôt |
| Kairo et l'interrogatoire | `docs/ToIAOrnotToBE.md` dans le dépôt |
| La construction de Kairo | `docs/KAIRO_MASCOTTE.md` dans le dépôt |

---

## 1. Le projet

*Le Musée Oublié* est un jeu narratif en 3D, à la première personne, qui se joue dans le navigateur. Le joueur visite un musée désert, endormi depuis 2006. Son guide, **Kairo**, est un sablier flottant avec un écran pour visage : il commente chaque geste du joueur, avec humour.

Le parcours :

1. **Le site d'accueil** (`/`) présente le projet et mène au jeu.
2. **Le musée** (`/museum/`) : un atrium central et quatre ailes (Médecine, Communication, Savoir & éducation, Espace). Chaque aile présente trois inventions qui ont changé nos vies, avec une plaque et un commentaire de Kairo.
3. **La porte du futur**, au fond de l'aile Médecine, est **verrouillée**. Pour l'ouvrir, le joueur doit réussir l'**audit de sécurité AMAN** (énigme 1).
4. **Le Musée du Futur** (2028 – 2040) : un laboratoire médical en alerte, où un patient attend un vaccin (énigme 2).

Dans l'atrium, le bureau du **Détective Kairo** propose aussi un interrogatoire pour deviner si le joueur est un humain ou une IA. C'est un mini-jeu, pas une énigme : il n'a pas de « bonne réponse ». Il est décrit en détail, avec la façon d'obtenir chaque verdict, dans [ToIAOrnotToBE.md](ToIAOrnotToBE.md).

**Technologies :** React 19, Three.js avec React Three Fiber, Zustand (état du jeu), Tailwind CSS, Vite, TypeScript. Le terminal du musée et le guide du site utilisent Gemini, via une Cloud Function Firebase : la clé d'API ne quitte jamais le serveur.

---

## 2. Jouer

### Commandes

Le joueur choisit son mode de contrôle sur l'écran de départ. Il peut en changer à tout moment dans le menu pause (`Échap`).

| Mode | Commandes |
|---|---|
| Clavier et souris | `ZQSD`, `WASD` ou les flèches pour marcher, `Maj` pour courir, la souris pour regarder, `E` ou clic gauche pour interagir, `F` pour inspecter un objet. |
| Clic pour avancer | Cliquer sur le sol pour s'y rendre ; glisser pour regarder autour ; cliquer sur un objet pour ouvrir son menu. |

La partie est **sauvegardée automatiquement** dans le navigateur. *Continuer* reprend là où le joueur s'était arrêté.

### Lancer le projet en local

Il faut Node.js 22.

```bash
npm install
npm start          # construit le site et le sert sur http://127.0.0.1:5050/
```

---

## 3. Énigme 1 : la porte AMAN (audit de sécurité)

### Le scénario

Au fond de l'aile Médecine, une porte lumineuse mène au Musée du Futur. Elle est **rouge** et affiche « Verrouillée · audit de sécurité requis ». Kairo le remarque : *« Même le futur avait des mots de passe. »*

Pour l'ouvrir, le joueur doit faire le travail d'un auditeur en sécurité informatique, en trois étapes : **trouver** la faille, **analyser** la configuration, puis **corriger** le problème. Pour lancer l'énigme, il s'approche de la porte et choisit **Auditer la porte**.

### Étape 1 : reconnaissance (test d'intrusion)

**Ce que voit le joueur :** le code source de la page de connexion de la porte, puis un formulaire *Utilisateur / Mot de passe*.

```html
<!-- Porte temporelle · page de connexion v2.6 -->
<form action="http://timegate.museum/login" method="POST">
  <input name="user">
  <input name="password" type="password">
  <!-- TODO avant 2027 : supprimer le compte de test
       user: operator  /  password: chrono2026 -->
  <button>Ouvrir la porte</button>
</form>
```

**Solution :**

| Champ | Valeur |
|---|---|
| Utilisateur | `operator` |
| Mot de passe | `chrono2026` |

**Pourquoi :** un développeur a laissé un compte de test, avec son mot de passe, dans un **commentaire HTML**. Ce commentaire ne s'affiche pas sur la page, mais n'importe qui peut le lire dans le code source (clic droit, puis *Afficher le code source*). C'est l'un des premiers réflexes d'un pentesteur.

**Indices en cas d'erreur**, de plus en plus précis :

1. « Les développeurs laissent parfois des notes dans le code de la page, en gris. Tout le monde peut les lire. »
2. « Relisez les lignes grises du code. »
3. « Recopiez l'utilisateur et le mot de passe écrits après « TODO ». »

### Étape 2 : analyse de la configuration

**Ce que voit le joueur :** six lignes de la configuration de la porte. Il doit cocher **les 4 failles**.

**Solution :**

| Ligne | Faille ? | Explication |
|---|---|---|
| `protocol: http` | ✅ **Oui** | HTTP envoie les mots de passe en clair : n'importe qui sur le réseau peut les lire. Il faut HTTPS (TLS). |
| `test_account: enabled` | ✅ **Oui** | Un compte de test oublié, avec son mot de passe écrit dans la page. C'est par là que le joueur est entré à l'étape 1. |
| `mfa: false` | ✅ **Oui** | Sans authentification multifacteur, un seul mot de passe volé suffit. |
| `trust_internal_network: true` | ✅ **Oui** | Faire confiance à tout ce qui vient « de l'intérieur » est l'inverse du Zero Trust : un attaquant entré dans le réseau obtient tout. |
| `session_timeout: 15min` | ❌ Non | Des sessions courtes sont une **bonne pratique**. |
| `access_logs: enabled` | ❌ Non | Les journaux d'accès aident à **détecter** les attaques. On les garde. |

**Il faut cocher :** `protocol: http`, `test_account: enabled`, `mfa: false` et `trust_internal_network: true`, et rien d'autre.

**Retour en cas d'erreur :** le jeu indique combien de failles ont été trouvées, et si une bonne pratique a été cochée par erreur. Chaque ligne cochée affiche son explication, en vert si c'est bien une faille, en rouge sinon.

### Étape 3 : le correctif (Zero Trust)

**La question :** une demande d'ouverture arrive d'un ordinateur *à l'intérieur* du réseau du musée. Avec une politique **Zero Trust**, que doit faire la porte ?

| Réponse proposée | Correcte ? | Pourquoi |
|---|---|---|
| La laisser passer : elle vient de l'intérieur, donc elle est sûre. | ❌ | C'est exactement ce que faisait `trust_internal_network: true`. |
| **Vérifier qui demande, depuis quel appareil, et s'il en a le droit, à chaque fois.** | ✅ | C'est le principe du Zero Trust : *« ne jamais faire confiance, toujours vérifier »*. |
| Bloquer toutes les demandes, pour toujours. | ❌ | C'est sûr, mais inutile : le musée doit continuer de fonctionner. |

**Solution :** la deuxième réponse.

### Résultat

La console affiche la configuration corrigée, déployée par une chaîne DevSecOps :

```yaml
gate:
  protocol: https              # TLS partout
  test_account: removed        # plus d'identifiants oubliés
  mfa: true                    # deuxième facteur obligatoire
  trust_internal_network: false
  policy: zero_trust           # ne jamais faire confiance, toujours vérifier
  session_timeout: 15min
  access_logs: enabled

pipeline › scan de sécurité ✓ › tests ✓ › déploiement ✓   (DevSecOps)
```

La porte passe du rouge au bleu, Kairo commente l'ouverture, et le bouton **Entrer dans le futur** emmène le joueur au Musée du Futur.

### Ce que l'énigme enseigne

| Étape | Notion de cybersécurité |
|---|---|
| 1. Reconnaissance | Test d'intrusion ; fuite d'identifiants dans le code source ; comptes de test oubliés. |
| 2. Analyse | Audit de configuration : chiffrement (HTTPS), authentification multifacteur, confiance implicite ; savoir reconnaître une bonne pratique. |
| 3. Correctif | Le modèle **Zero Trust** ; corriger la cause plutôt que le symptôme ; déploiement sécurisé (DevSecOps). |

Le parcours suit la démarche réelle d'un auditeur : **trouver la faille, la prouver, puis la corriger** pour qu'elle ne puisse plus servir.

---

## 4. Énigme 2 : le patient du Musée du Futur

### Le scénario

En entrant dans le Musée du Futur, le joueur trouve un laboratoire en alerte : les lumières sont rouges et clignotent. Dans la salle de soins, un patient holographique a de la fièvre ; son bracelet de douleur est rouge et son moniteur cardiaque indique « TACHYCARDIE ». Kairo annonce qu'il lui faut un vaccin, et qu'il a « vu des moustiques, en passant ».

### Solution

1. Dans la galerie, aller à l'hologramme **Moustiques vaccinateurs · 2028** (à gauche en entrant) et choisir **Prendre une capsule**. Une capsule de moustiques est ajoutée à l'inventaire.
2. Aller dans la **salle de soins** (à droite de la galerie) et interagir avec le patient : **Libérer les moustiques**.
3. Le patient guérit : son bracelet passe au vert, son rythme cardiaque redevient normal, les alarmes s'arrêtent et la salle retrouve ses couleurs calmes.

Sans capsule, *Prendre son pouls* donne seulement un commentaire de Kairo : il faut d'abord aller chercher le vaccin.

---

## 5. Rapport technique : le code de la porte AMAN

### Origine

L'énigme vient du prototype *Tech Museum* de l'équipe (`tech-museum/gate.js`, en JavaScript sans framework, en anglais). Elle a été **portée en React et TypeScript**, traduite en français et branchée sur le moteur du jeu, sans en changer le contenu pédagogique.

### Fichiers concernés

| Fichier | Rôle |
|---|---|
| `src/ui/Gate.tsx` | **L'énigme elle-même** : la console d'audit en 3 étapes, la vérification des réponses, les indices et l'écran de fin. |
| `src/content/rooms/museum/medicine.ts` | La porte de l'aile Médecine : verrouillée tant que le drapeau `porte_futur_ouverte` n'est pas posé. |
| `src/scene/shapes/Portal.tsx` | Le rendu 3D de la porte : couleur et sous-titre qui changent selon l'état du jeu. |
| `src/engine/types.ts` | Deux ajouts au moteur : `gate` sur les panneaux, et `states` sur les portes. |
| `src/ui/Menus.tsx` | Ouvre la console quand l'action de la porte affiche un panneau `gate`. |
| `src/content/narration.ts` | Les deux répliques de Kairo : `porte_verrouillee` et `porte_audit_ouverte`. |
| `functions/knowledge.js` | Ce que sait le guide Gemini de l'énigme, pour donner des indices progressifs sans donner la réponse d'un coup. |

### Fonctionnement

```
Joueur ─► « Auditer la porte » (medicine.ts)
            │  porte verrouillée ?
            ├─ oui ─► 1re fois : Kairo commente (porte_verrouillee)
            │         └─► ouvre la console (panneau gate) ─► Gate.tsx
            │                étape 1 OK ─► drapeau audit_etape_1
            │                étape 2 OK ─► drapeau audit_etape_2
            │                étape 3 OK ─► drapeau porte_futur_ouverte
            │                              + Kairo commente (porte_audit_ouverte)
            └─ non ─► passage au Musée du Futur (goToRoom futur)
```

**1. La porte décrit son comportement par des données.** Le jeu est piloté par les données : la porte est un objet décrit dans `medicine.ts`, avec des conditions et des actions, sans code spécifique. Tant que `porte_futur_ouverte` est faux :

- elle s'affiche en rouge, avec « Verrouillée · audit de sécurité requis » (`states` du portail) ;
- son action s'appelle **Auditer la porte** (`labelWhen`) ;
- l'interaction ouvre la console au lieu de changer de salle (action `if`).

Une fois le drapeau posé, ces trois règles ne s'appliquent plus : la porte redevient bleue et mène au futur.

**2. La progression est stockée dans l'état du jeu.** L'étape courante n'est pas une variable locale : elle se déduit des drapeaux du store Zustand.

```ts
const step = flags[GATE_FLAG] ? 3 : flags['audit_etape_2'] ? 2 : flags['audit_etape_1'] ? 1 : 0;
```

Comme ces drapeaux font partie de la sauvegarde automatique, le joueur peut fermer la console, se promener ou recharger la page : il reprend à la même étape.

**3. La vérification des réponses.**

- **Étape 1 :** l'utilisateur est comparé sans tenir compte des majuscules ni des espaces autour (`operator`) ; le mot de passe est comparé exactement (`chrono2026`), aux espaces près. Le nombre d'échecs choisit l'indice affiché.
- **Étape 2 :** chaque ligne de configuration porte un booléen `bad`. La réponse est juste si **chaque** ligne est cochée exactement quand elle est une faille. On ne peut donc pas tout cocher pour gagner.
- **Étape 3 :** seule la politique Zero Trust est acceptée ; chaque mauvaise réponse a sa propre explication.

**4. Pourquoi les réponses sont dans le code.** C'est voulu, et c'est le sujet même de l'étape 1 : le joueur doit lire un code source pour trouver les identifiants. Ce n'est pas un vrai système d'authentification ; rien n'est à protéger, l'énigme est pédagogique. En production, une vérification de ce type se ferait côté serveur.

**5. Accessibilité.** La console est une boîte de dialogue (`role="dialog"`) avec un titre ; le focus va au premier champ de chaque étape ; les messages d'erreur sont annoncés aux lecteurs d'écran (`role="alert"`) ; tout se fait au clavier, et `Échap` ferme la console.

### Tests effectués

L'énigme a été jouée de bout en bout dans Chrome (sans interface, piloté par un script Puppeteer) :

| Vérification | Résultat |
|---|---|
| La porte est rouge et affiche « Verrouillée » au départ | ✅ |
| *Auditer la porte* ouvre la console et Kairo commente une seule fois | ✅ |
| Mauvais identifiants : refus et premier indice | ✅ |
| Bons identifiants : passage à l'étape 2 | ✅ |
| Sélection incomplète, avec une bonne pratique cochée : « 2 failles sur 4 », lignes en rouge et en vert | ✅ |
| Bonne sélection : passage à l'étape 3 | ✅ |
| Fermer puis rouvrir la console : on reprend à l'étape 3 | ✅ |
| Mauvaise politique : explication affichée | ✅ |
| Politique Zero Trust : porte ouverte, configuration corrigée affichée | ✅ |
| La porte devient bleue et mène au Musée du Futur | ✅ |
| Aucune erreur dans la console du navigateur | ✅ |
| Vérification des types TypeScript (`npm run typecheck`) | ✅ |

### Limite connue

Le site d'accueil propose un raccourci direct vers le Musée du Futur (`/museum/?salle=futur`). Ce lien ouvre le jeu dans le futur sans passer par la porte ; il est conservé pour que le futur reste accessible depuis la page d'accueil.

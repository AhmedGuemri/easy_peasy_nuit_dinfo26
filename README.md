# La Galerie

A narrative 3D first-person game that runs in the browser. You explore a deserted museum and touch, pick up or inspect its exhibits, while a narrator comments on what you do, in the spirit of *The Stanley Parable*. The narrator is **Kairo**, a floating hourglass with a screen for a face, who follows you around, speaks in a bubble and flies to each exhibit it talks about. At its desk in the atrium, *Detective Kairo* interrogates you to decide whether you are a human or an AI. Movement works either with keyboard and mouse or by clicking on the floor, like Google Maps Street View.

The museum is a central atrium with four wings, one per field:

```
                 Espace (north)
                 ┌──────────┐
┌────────────────┤          ├────────────────┐
│ Communication     atrium        Médecine   │
│    (west)                        (east)    │
└────────────────┤  start   ├────────────────┘
                 └──────────┘
          Savoir & éducation (south)
```

Each wing shows three inventions that changed our lives, taken from the script *Inventions That Changed Our Lives* and translated into French:

| Wing | Inventions |
|---|---|
| Médecine | mRNA vaccines, HPV vaccine, gene therapy for inherited blindness |
| Communication | video calling on phones, free internet messaging, Live Caption |
| Savoir & éducation | e-readers, language-learning apps, AI tutors |
| Espace | first photo of a black hole, reusable rockets, James Webb Space Telescope |

Each one stands on a pedestal with a plaque (the short description). Its narrator voice-over plays the first time you walk up to it and can be replayed with *Écouter*. The atrium script, the wing entrance lines and the decor are still **placeholder content**. The eight wall paintings are real public-domain works (see [Image credits](#image-credits)).

- **Stack:** React 19, React Three Fiber + drei, Three.js, Zustand, Tailwind CSS 4, Vite, TypeScript
- **Platform:** desktop browsers (mouse and keyboard)
- **Game language:** French (UI and narration). The interrogation also understands answers in English.

## Running it

One platform, one front door: every command starts on the landing page, and the game is reached from there.

```bash
npm install        # also installs the guide's packages (functions/)
npm run dev        # development: http://127.0.0.1:5050/ opens on the landing page; the game (/museum/) reloads live
npm start          # build the whole site, then serve it at http://127.0.0.1:5050/ (as it will be online)
npm run dev:game   # the game alone, as before (http://localhost:5173, no landing page, no guide)
npm run voices     # generate Kairo's missing or changed voice files with Deepgram (see Voice below)
```

The game's start, pause and end menus have an *Accueil du site* button back to the landing page.

## Run the whole website on another computer

Landing page (with its background films), the game with the Musée du Futur, and the Gemini guide, all on one local server:

1. Install [Node.js 22](https://nodejs.org) (LTS) and [Git](https://git-scm.com).
2. Get the code, on the website branch:
   ```bash
   git clone https://github.com/AhmedGuemri/nuit_dinfo26.git
   cd nuit_dinfo26
   git checkout site/landing-integration
   ```
3. Add the Gemini key (ask the team; never commit it). Create the file `functions/.secret.local` containing one line:
   ```
   GEMINI_API_KEY=the-key
   ```
   Without it the site works, but the guide says it is not configured. `GUIDE_MOCK=1` gives canned answers instead.
4. Install, then start (the first time takes a few minutes):
   ```bash
   npm install
   npm start
   ```
5. The browser opens on http://127.0.0.1:5050/, the landing page (not port 5000, which macOS uses for AirPlay). After pulling new changes, run `npm start` again.

To open it from a phone or another computer on the same Wi-Fi, start with `HOST=0.0.0.0 npm start` (Windows PowerShell: `$env:HOST="0.0.0.0"; npm start`) and open `http://<this computer's IP>:5050/`. Anyone on that network can then use the guide with your key, so only do this on a network you trust.

## The website (landing page + museum + future portal)

The repo also holds the public website around the game. Each part keeps its own code and can be worked on separately:

```
landing/
  index.html          landing page: background film (day/night), two portals, the 12 inventions in 3D (plain HTML, Three.js from a CDN)
  video/              the background films and their stills
  404.html
  future/index.html   redirect to /museum/?salle=futur (keeps the landing page's portal URL)
(repo root)           the museum game; it becomes /museum/ on the website. The Musée du Futur (2026 to 2046)
                      is one of its rooms (src/content/rooms/future/), behind the glowing door at the end
                      of the Médecine wing
scripts/build-site.mjs
firebase.json, .firebaserc
```

```bash
npm run build:site   # type check and build the game with base /museum/, then copy landing/ into dist/
```

`dist/` is what Firebase Hosting serves: `/` is the landing page, `/museum/` the game. The landing page links to `museum/index.html` and `future/index.html`; the second redirects to `/museum/?salle=futur`. A new game normally starts in the atrium; `?salle=<room id>` starts it in another room. `npm run dev` and `npm run build` work on the game alone, exactly as before (open `http://localhost:5173/?salle=futur` to start in the Musée du Futur).

Deploy: put the Firebase project ID in `.firebaserc` (or run `firebase use --add`), then `npm run build:site && firebase deploy`.

### Museum guide (Gemini Flash)

*Demander au musée* on the landing page and the *Terminal du musée* in the east wall of the Musée du Futur (between 2029 and 2040) are a chat with Gemini (`gemini-3.8-flash`, or `GEMINI_MODEL`). When that model is overloaded or takes more than 9 s, the guide falls back to `gemini-3.5-flash-lite`, then `gemini-3.1-flash-lite` (`GEMINI_FALLBACKS`), and always answers within 25 s. Both call `/api/guide`, a Firebase Cloud Function in `functions/`, so the API key never reaches the browser. What the guide knows (both museums, the 15 inventions, the future room's quest) and how it answers (in French by default, short, on topic) is in `functions/knowledge.js`: update it when exhibits change.

```bash
cd functions && npm install && cd ..
firebase functions:secrets:set GEMINI_API_KEY   # key from https://aistudio.google.com/apikey
npm run build:site && firebase deploy           # hosting + the guide function (needs the Blaze plan)
```

Test locally against the built site, with the same code as the function:

```bash
echo "GEMINI_API_KEY=your-key" > functions/.secret.local   # git-ignored
npm run dev                                                 # http://127.0.0.1:5050
GUIDE_MOCK=1 npm run dev                                    # no key: canned answers, to test the interface
```

`npm run dev` and `npm start` both answer `/api/guide`. Under `npm run dev:game` (the game alone) there is no `/api`, and the terminal says it is offline.

### Deploying somewhere else (Cloudflare Workers, …)

`dist/` from `npm run build:site` is a plain static site and can be served by any host (with Workers, as static assets). It is small: about 70 files and 19 MB, the largest a 3.2 MB landing film. Things to know:

- **Kairo's voices need no key and no build step.** The mp3 files are committed in `public/audio/` and copied into `dist/museum/audio/`. Do not add the Deepgram key to the host, and do not run `npm run voices` in the deploy build: it only runs on a developer's machine, after lines change, and the new files are committed.
- **Regenerated voice files keep their names** (`<line id>.mp3`). If you set cache headers (for example a Workers `_headers` file), do not give `/museum/audio/*` a long `max-age`, or players keep hearing an old version of a changed line. Cloudflare's default (revalidate with an ETag) is fine.
- **Credit for the black hole photo.** The EHT image is CC BY 4.0: its credit is on the exhibit's plaque in the game (and under *Image credits* below). Keep it there on any public deployment. The paintings are public domain and need no credit.
- **The guide (`/api/guide`) is a Firebase Cloud Function.** A static host does not run it: either port `functions/guide.js` to the host (on Workers, a route that calls `answer()`, with `GEMINI_API_KEY` as a Worker secret), or the guide chat says it is unavailable. The rest of the site does not need it.

## Features

| Area | What it does |
|---|---|
| Control modes | Chosen on the start screen and switchable from the pause menu (Esc). |
| Keyboard + mouse | ZQSD / WASD / arrows to walk, Shift to run, mouse to look (pointer lock), `E` or left click to interact, `F` to inspect. |
| Click to move | Click the floor to glide there in a straight line, stopping at the first obstacle. Drag to look around. Click an object within reach for an *interact / Inspecter* menu; a distant object makes you walk up to it first. |
| Narration | Lines are queued and play one after another, triggered by entering zones or by interactions. Each line is spoken by Kairo (`public/audio/<id>.mp3`, generated with Deepgram) and shown as a subtitle, always at the bottom centre of the screen. Without the file, the subtitle stays on screen for a time based on its length. |
| Kairo | The guide and narrator: a floating hourglass (brass caps, glass bulbs, amber sand, a screen face with eyes and a mouth). It floats ahead of you and to the right, stays clear of walls and exhibits, and goes round you rather than through you when you turn. While it tells an exhibit's story, it hovers beside that exhibit. Its eyes take the colour of the line's mood (so does the subtitle's border), it blinks, and its mouth moves while it speaks. Kairo cannot be clicked. |
| Detective Kairo | *S'asseoir* at the desk in the atrium opens an interrogation: 5 to 8 questions (what you ate, typing a sentence with your eyes closed, 17 × 23 in 10 seconds, an embarrassing story, the smell of rain in five words, pineapple on pizza, a roast, a local expression, and a memory question), then an argued verdict: *Humain*, *Intelligence artificielle* or *Indécis*, with the four strongest clues. Kairo judges how you type as much as what you write: pasting, typing speed, typos, hedging, assistant phrases, em dashes, bullet points, slang and emoji, in French or English. The view turns to Kairo, which floats over its desk; narration waits. *Échap* pauses the interrogation (sitting down again resumes it); *Quitter* abandons it, and Kairo comments. The verdict is saved as flags (`interrogatoire_termine`, `verdict_humain`, `verdict_ia` or `verdict_indecis`). |
| Interactions | Narrator lines, world changes (flags: lights, doors), info panels, and pick-up into an inventory. Conditions (flags, items held) choose what happens. |
| Inspection | A rotatable, zoomable 3D close-up of the object over the blurred room. |
| Museum hall | Atrium plus four wings. Each wing has its own wall colour and coloured light (Espace has a starry ceiling), a title sign over its entrance, and a narrator line the first time you walk in. The name of the section you are in is shown at the top left. |
| Object types | Signs (text panels, also used for the blackboard); paintings with an optional museum wall label (title, artist, year); a pedestal with an engraved brass plaque (short title in 3D, full text in a panel); an old CRT TV that switches on and off, plays an mp4 with sound coming from the set, and shows static until its video file exists. |
| AMAN security audit | The glowing door to the Musée du Futur, at the end of the Médecine wing, starts locked (red, *Verrouillée · audit de sécurité requis*). *Auditer la porte* opens AMAN Technologies' 3-step challenge, ported from the *Tech Museum* prototype (`gate.js`) and translated into French: **reconnaissance** (find the test account left in the login page's source and log in), **analyse** (tick the 4 weaknesses among 6 configuration lines), **correctif** (choose the Zero Trust policy). Wrong answers get hints that grow more precise. Progress is saved as flags (`audit_etape_1`, `audit_etape_2`, then `porte_futur_ouverte`, which turns the door blue and lets you through). Kairo comments the first time you meet the lock and when it opens. Code in `ui/Gate.tsx`. |
| Saving | Automatic, in the browser's `localStorage`: position, flags, inventory, triggers already fired, control mode, volume and graphics quality. *Continuer* on the start screen resumes; finishing the game clears the save. |

## Project layout

```
src/
  content/          story data: the only folder to edit for new content
    rooms/museum/
      index.ts          the hall: atrium, lights, start point, assembles the wings
      section.ts        wing builder and helpers: exhibit(), wallPainting()
      communication.ts  one file per wing, written in wing coordinates
      medicine.ts
      knowledge.ts
      space.ts
    prefabs.ts        exhibit shapes built from primitives (vials, phones, rocket, the detective's desk…)
    narration.ts      Kairo's lines (id → French text, mood, optional audio path)
    items.ts          inventory items
    index.ts          room registry, game title and tagline
  engine/           game logic, no story content
    types.ts          RoomDef, ObjectDef, TriggerDef, Action, Condition, …
    store.ts          Zustand store: game phase, saved state, UI overlays
    actions.ts        runs actions and evaluates conditions
    narration.ts      speech and audio queue
    kairo.ts          Kairo's moods and eye colours, its desk seat
    detective.ts      the interrogation: questions, clues, scoring, verdict
    walls.ts          builds walls around a room's areas, with openings where areas touch
    layout.ts         places content written in local coordinates (used for the wings)
    collision.ts      player circle against walls and object footprints
  scene/            React Three Fiber components (room, player, Kairo, objects, inspect view)
  ui/               HUD and Kairo's subtitles, menus, info panel, interrogation window
public/
  audio/            narrator voice files, <line id>.mp3, and voices.json (what each file was generated from)
  models/           .glb / .gltf models
  videos/           videos played by TVs (the demo TV uses videos/tv.mp4)
```

### Adding content

- **Exhibit in a wing:** open the wing's file and add to `exhibits` (pedestal exhibits) or `objects` (anything else). Positions are in wing coordinates: the entrance is at z = 0, the wing runs to z = −12, the left wall is x = −5 and the right wall x = +5. The wing is placed and turned into the hall automatically.
  - An entry in `exhibits` is `{ id, name, at: [x, z], item, plaque: { title, subtitle, text }, inspect, voiceOver?, interact?, pedestal? }`: an item on a pedestal with a readable plaque. With `voiceOver: '<line id>'`, the line plays the first time the player comes within 1.3 m, and *Écouter* on the item replays it. Keep plaque titles to two short lines.
  - `wallPainting({ id, name, wall: 'left' | 'right' | 'end', along, size, label, inspect })` hangs a labelled painting.
  - Object ids must be unique across the whole hall; prefix them with the wing (`comm_`, `med_`, `know_`, `space_`).
- **New wing or area:** a room is a list of non-overlapping rectangles (`areas`). Walls are built around them automatically, open where two areas touch. A wing is added with `buildSection({ … placement: { origin, turn } })` and listed in `rooms/museum/index.ts`.
- **Sign:** `shape: { kind: 'sign', size: [w, h], text, subtitle?, font?: 'serif' | 'sans' | 'chalk' }`. Text shrinks to fit on one line.
- **Narrator line:** add an entry to `content/narration.ts`, then use it with `{ type: 'narrate', line: '<id>' }`. Kairo says it. Give the entry a `mood` (`idle`, `happy`, `worried`, `suspicious`, `sleepy` or `glitch`) to colour Kairo's eyes, and add `at: '<object id>'` to the action to make Kairo fly to that object while it speaks (exhibit voice-overs do this automatically).
- **Interrogation:** any object can open it with `{ type: 'interrogate', desk: '<its own id>' }`; Kairo floats over that object. The questions and the scoring are in `engine/detective.ts`.
- **Voice:** after adding or changing a line in `content/narration.ts`, run `npm run voices`. It generates `public/audio/<id>.mp3` with Deepgram text-to-speech (French voice `aura-2-hector-fr`), only for lines that are new or whose text changed; `voices.json` beside the files records what each was made from. The key is read from `DEEPGRAM` (or `DEEPGRAM_API_KEY`) in `.env`, which is git-ignored. Options: `-- --force` (all lines again), `-- --only intro,vo_webb`, `-- --voice aura-2-agathe-fr` (the other French voice). A hand-made `public/audio/<id>.mp3` also works; set the line's `audio` field to keep the script from overwriting it. The exhibit voice-overs are `vo_mrna`, `vo_hpv`, `vo_gene`, `vo_videocall`, `vo_messaging`, `vo_caption`, `vo_ereader`, `vo_languages`, `vo_ai_tutor`, `vo_blackhole`, `vo_rocket` and `vo_webb`. The voice direction for each tone is at the top of `content/narration.ts`.
- **Object:** add an `ObjectDef` to the room's `objects`. Give it `interact` and/or `inspect` to make it interactive, `collider` to make it block movement, `visibleWhen` to show it conditionally, and `states` to give it other poses (an open door, for example).
- **Trigger zone:** add a floor rectangle to `triggers` with the actions it runs. It fires once by default.
- **Model:** use `shape: { kind: 'model', src: 'models/<file>.glb' }`.
- **Painting image:** use `shape: { kind: 'painting', size: [w, h], image: '<path in public>' }`.
- **Wall label:** add `label: { title, artist?, year?, side? }` to a painting shape. It hangs beside the frame, on the right by default.
- **Pedestal with plaque:** `shape: { kind: 'pedestal', size: [width, height], plaque: { title, subtitle? } }`. The object's position is the floor under it. Put the full plaque text in an `interact` with a `showPanel` action, and set the object on top at `y = height`.
- **Old TV:** `shape: { kind: 'tv', video: 'videos/<file>.mp4', on: [<conditions>], volume? }`. The TV is on while the conditions hold, usually a flag toggled by its `interact`. Use `labelWhen` on the interact to switch between *Allumer* and *Éteindre*. Put the video in `public/videos/`.
- **Interact label that changes:** `interact.labelWhen: [{ when: [<conditions>], label: '…' }]`; the first matching entry replaces `label`.

### Image credits

The wall paintings in `public/images/paintings/` are public-domain works (CC0 for the Fragonard), downloaded from Wikimedia Commons, then cropped to their frame's proportions and resized. Keep wall-label titles to two short lines: the label does not shrink long text.

| File | Work | Wing | Source |
|---|---|---|---|
| `comm-la-lettre.jpg` | Jean-Honoré Fragonard, *La Lettre d’amour*, about 1770 | Communication | [Commons](https://commons.wikimedia.org/wiki/File:The_Love_Letter_MET_DP-1014-001.jpg) (The Met, CC0) |
| `comm-le-signal.jpg` | J. M. W. Turner, *Tempête de neige : bateau à vapeur au large d’un port*, 1842 | Communication | [Commons](https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner_-_Snow_Storm_-_Steam-Boat_off_a_Harbour%27s_Mouth_-_WGA23178.jpg) |
| `comm-tour-de-babel.jpg` | Pieter Bruegel l’Ancien, *La Tour de Babel*, 1563 | Communication | [Commons](https://commons.wikimedia.org/wiki/File:Pieter_Bruegel_the_Elder_-_The_Tower_of_Babel_%28Vienna%29_-_Google_Art_Project_-_edited.jpg) |
| `med-mains-en-priere.jpg` | Albrecht Dürer, *Mains en prière*, 1508 | Médecine | [Commons](https://commons.wikimedia.org/wiki/File:Albrecht_D%C3%BCrer_-_Praying_Hands,_1508_-_Google_Art_Project.jpg) |
| `med-le-docteur.jpg` | Luke Fildes, *Le Docteur*, 1891 | Médecine | [Commons](https://commons.wikimedia.org/wiki/File:The_Doctor_Luke_Fildes_crop.jpg) |
| `know-planetaire.jpg` | Joseph Wright of Derby, *Un philosophe fait une conférence sur le planétaire*, about 1766 | Savoir & éducation | [Commons](https://commons.wikimedia.org/wiki/File:Wright_of_Derby,_The_Orrery.jpg) |
| `space-nebuleuse-orion.jpg` | Étienne Léopold Trouvelot, *La Grande Nébuleuse d’Orion*, 1882 | Espace | [Commons](https://commons.wikimedia.org/wiki/File:Trouvelot_-_The_Great_Nebula_of_Orion.jpg) |
| `space-nuit-etoilee.jpg` | Vincent van Gogh, *La Nuit étoilée*, 1889 | Espace | [Commons](https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg) |

The black hole exhibit (`space_blackhole`) shows the real photo in `public/images/exhibits/space-trou-noir-m87.jpg`: the first image of a black hole, M87*, 2019. Credit: **EHT Collaboration**, licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (published by ESO as [eso1907a](https://www.eso.org/public/images/eso1907a/); [Commons](https://commons.wikimedia.org/wiki/File:Black_hole_-_Messier_87_crop_max_res.jpg)). It is cropped to the ring and resized. The credit must stay with the image if the game is published.

## Milestones

### Done

| # | Milestone | Date | Notes |
|---|---|---|---|
| M0 | Plan and requirements | 2026-12-03 | World type, controls, narration, interactions, inspection, scope and assets agreed. |
| M1 | Engine and one demo room | 2026-12-03 | Both control modes, collision, trigger zones, narration queue, actions and conditions, info panel, inventory, 3D inspection, start, pause and end screens, auto-save. A scripted browser playthrough passed 25 of 25 checks. |
| M1.1 | Picture light | 2026-12-03 | Wall-mounted light and fixture above the main painting. |
| M1.2 | New object types | 2026-12-03 | Painting wall labels, pedestal with plaque, old TV with video and 3D sound, interact labels that change with state. The demo room gained a third painting, a plaque on the statuette's pedestal and a TV. Browser test: video plays, pauses with the game and stops when switched off. |
| M1.10 | AMAN Time Gate | 2026-12-04 | The cybersecurity challenge from the *Tech Museum* prototype (`gate.js`, left out of M1.9) now locks the door between the 19th-century museum and the Musée du Futur. See *AMAN security audit* in Features. Portals can change colour and subtitle with conditions (`states`). The Gemini guide knows the audit and gives hints. The landing page's future portal (`?salle=futur`) still goes straight to the Musée du Futur. Browser test: locked door, wrong and right answers at each step, progress kept after closing the console, door opens and leads to the future room, no console errors. |
| M1.9 | Kairo and Detective Kairo | 2026-12-04 | Brought over from the *Tech Museum* prototype, translated into French: only the 3D mascot and the interrogation. Kairo, a floating hourglass, is now the narrator: it follows the player, speaks every line in a bubble attached to it on screen, flies beside each exhibit while telling its story, and shows its mood in its eyes. New desk in the atrium (*Bureau du détective Kairo*) opens the interrogation: the questions, clues, scoring and verdicts of the original, with patterns for French and English answers. New lines: `kairo_hello` (Kairo introduces itself and points to its desk, after the intro) and `interro_quit`. Left out on purpose: the corner avatar, the settings panel, the "Clippy" mode, the anomaly hunt, the person-shaped shadow and the time gate. Browser test: 56 of 56 checks (follow, turning round, guiding, bubble placement, the full interrogation with pause, resume, verdict and abandon, typing not moving the player); the exhibit and quality tests still pass. No measurable frame-rate cost. |
| M1.11 | Kairo's voice, subtitles at the bottom | 2026-12-04 | All 39 narrator lines are voiced, with Deepgram's French voice `aura-2-hector-fr` (2.5 MB of mp3). `npm run voices` (`scripts/generate-voices.mjs`) reads the lines straight from `content/narration.ts` and regenerates only new or changed ones. Kairo's speech bubble no longer follows Kairo around the screen: the subtitle is always at the bottom centre, with the mood colour on its border. Browser test: the intro lines load and play in order, and the subtitle stays at the same place while the player turns. |
| M1.10 | Real paintings | 2026-12-04 | The eight generated placeholder paintings are replaced by public-domain works from Wikimedia Commons, chosen to fit each wing (Fragonard, Turner and Bruegel in Communication; Dürer and Fildes in Médecine; Wright of Derby in Savoir & éducation; Trouvelot and Van Gogh in Espace). Wall labels, names and inspect texts now name the real works. Images are cropped to their frames and kept under 500 kB each (2.2 MB in all). Two frames changed shape to avoid cropping: *La Tour de Babel* 2.6 × 1.9 m, *La Nuit étoilée* 1.26 × 1.0 m. Browser test: all eight images load with no errors, checked in screenshots. Credits are under *Image credits*. |
| M1.8 | Graphics quality setting | 2026-12-04 | *Qualité graphique* in the pause menu: *Basse* (default) or *Haute*, saved with the other settings. Low: base screen resolution, no anti-aliasing, 2 real spotlights instead of 4, no reflections, round shapes with half the segments. Presets are in `scene/quality.ts`, and switching recreates the 3D view. Measured with software rendering: 78 → 105 fps. Browser test: switching keeps the game running, is remembered after a reload, and the exhibit test still passes 37 of 37. |
| M1.7 | Lighting performance | 2026-12-04 | M1.6 cost about two thirds of the frame rate: 26 real spotlights were computed for every pixel. Spotlights are now cheap. Each draws its fixture and a painted pool of light (a disc on the floor, or a scallop on the wall above a painting), and only the 4 nearest the player are real lights, fading in as you walk. Shadow maps are replaced by a soft painted shadow under each pedestal, paintings glow slightly, and the screen resolution is capped at 1.5×. Measured with software rendering at 1280×720: 33 → 78 fps. Exhibit browser test still 37 of 37. |
| M1.6 | Gallery lighting | 2026-12-04 | Replaces the flat, even light of M1.5. A low base light; a warm ceiling spotlight with soft shadows on every exhibit; picture lights on paintings and the blackboard; downlights in the atrium; dimmer coloured wing lights hung lower; a faint reflection environment for metal and glass. New `spot` light type with a visible fixture. Spotlights are added automatically for exhibits and wall pieces. Shadows are drawn only after loading and after a flag changes, since nothing moves, so they cost nothing per frame. Checked with screenshots of the atrium and every wing. |
| M1.5 | Brighter hall | 2026-12-04 | Stronger ambient light, a new soft fill from above and below (`hemisphere` light type), and two coloured ceiling lights per wing instead of one, so the far ends are no longer dark. Checked with screenshots of the atrium and every wing. |
| M1.4 | Inventions in the wings | 2026-12-04 | Twelve inventions from the script *Inventions That Changed Our Lives* replace the placeholder exhibits, three per wing, with French plaques and voice-overs. Each has a prop built from primitives. Its voice-over plays the first time you approach it and can be replayed with *Écouter*. The decor, paintings and TV stay. Narrator lines no longer queue twice. Cylinders can now have a set number of sides (the Webb telescope's hexagonal mirrors). Browser test: 37 of 37 checks, covering approach, replay and plaque for every exhibit. |
| M1.3 | Museum hall | 2026-12-03 | The demo room is replaced by an atrium with four wings (Communication, Médecine, Savoir & éducation, Espace). Rooms are now built from several areas, and wings are written in their own coordinates. Each wing has its own colour and light, an entrance sign, entry narration, an on-screen section name and 3–6 placeholder exhibits. The old key, door, lamp and ending were removed, and saves from the old room are discarded. Browser test: walls and openings, walking between areas, entry narration once per wing. |

### In progress

None.

### Backlog

New milestones are added here as they come up, then moved to **Done** when finished.

| # | Milestone | Depends on | Scope |
|---|---|---|---|
| M2 | Real story | The story, from the project owner | The exhibits are done (M1.4). Still to replace: the atrium script, the wing entrance lines and the atrium plaque (the paintings are done, M1.10). Then add goals and an ending, possibly using the interrogation verdict flags (M1.9). |
| M3 | Video files and voice polish | M2 and the files | Kairo's voices are generated (M1.11); regenerate them when the story changes (M2). Still to do: the TV video(s), and checking in the game how the TV sound and the voice mix. The interrogation is text only. |
| M2.1 | Kairo reacts to the visit | Owner's go-ahead | Short Kairo lines for moments the original mascot reacted to (standing still for a long time, bumping into walls, coming back after the verdict), and the verdict changing how Kairo talks afterwards. |
| M4 | Several rooms | M2 | A `goToRoom` action, doors that lead between rooms, the saved room restored on load. |
| M5 | 3D models | Model files | Load the provided `.glb` models; add the hover highlight to models (only primitives have it today); size their colliders. |
| M6 | Branching and endings | M2, M4 | Narrator reactions to obeying or disobeying, several endings, a record of endings reached. |
| M7 | Sound and polish | — | Ambient sound and sound effects, transitions between rooms, loading screen. |
| M8 | Performance and release | — | Split the bundle (currently about 1.4 MB, 400 kB gzipped) and deploy a public build. |

## Known limitations

- Only one room is loaded at a time and no action moves the player between rooms yet (M4). The four wings are areas of the same room, so this only matters for separate rooms.
- The visit has no goal or ending yet: the old key-and-door puzzle was removed with the demo room. The `end` action and end screen still work.
- All areas share one ceiling height, and walls between areas are open for the full width of the narrower area (no doorways narrower than a wing).
- Models do not get the hover highlight that primitive shapes do (M5).
- Not yet tested in a real browser session: how the generated voices sound in play (automated tests confirmed the files load and play in order), mouse look in keyboard mode, loading of models, and how the TV sound actually sounds (automated tests confirmed the video plays and the audio starts, but nobody has listened to it).
- The TV restarts its video where it paused, not from the start; the playback position is not saved between sessions.
- The pause menu's volume slider controls only the narrator, not the TV.
- Desktop only: no touch controls.
- Kairo floats in straight lines: it avoids walls when choosing where to go, but can briefly cut through an exhibit or a doorway corner on the way.
- The interrogation's typing-speed and paste clues assume a keyboard; dictation or autocomplete can look like pasting.
- There are no real shadows: pedestals have a painted soft shadow and other objects have none. Only the 4 spotlights nearest the player light objects for real. Farther ones show only their painted pool, so an exhibit brightens a little as you approach it.

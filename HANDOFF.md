# Handoff: "La Galerie", a narrative 3D museum game

This document hands the project over to you. **You do not have the codebase.** Everything you need is here:

- **Sections 1–10** explain the project, the owner's preferences, the decisions already made, how the code works, the traps already found, how to check your work, and what comes next.
- **Appendix A** contains **every source file, verbatim**, as of 2026-12-04 (after milestone M1.3). Recreate each file at the path given, run `npm install`, then `npm run dev`, and you have the exact current game.

If the owner later gives you the real project folder, it is the source of truth and wins over this document.

---

## 1. The project

A first-person 3D game in the browser, in the spirit of *The Stanley Parable*:

- The player walks through a deserted museum.
- A narrator comments on what they do, triggered by where they go and what they touch.
- Objects can be interacted with (narration, world changes, info panels, pick-up into an inventory) and inspected (a rotatable 3D close-up).
- Movement works in either of two modes, which the player chooses:
  - **Keyboard and mouse:** WASD/ZQSD and mouse look.
  - **Click to move**, Google Street View style: click the floor to glide there.

The museum is a central **atrium** with four **wings**, one per field:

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

**All story content is placeholder:** exhibits built from primitive shapes, plaque texts ending in "Texte provisoire", and a joke narrator script. The owner will supply the real story, which will drive gameplay, plus narrator voice files, 3D models (.glb) and TV video(s). The engine is data-driven so content can be swapped without touching engine code.

- **Game language:** French only (UI, subtitles, plaques). Code and comments are in English.
- **Platform:** desktop browsers only (no touch).
- **Project folder:** `nuit_dinfo26`. It is **not** a git repository. The owner works on Windows 11 with PowerShell and Node 22; Google Chrome and ffmpeg are installed.

---

## 2. Working with the owner: read this first

1. **Ask before assuming.** The owner's first instruction was *"Make a plan first before implementing. Ask for clarification and do not make assumptions."* Every feature so far started with a few multiple-choice clarifying questions, which the owner answered precisely. Keep doing this whenever a request has real design choices: layout, behaviour, what plays when, where content comes from. Don't ask about things with an obvious default.
2. **Don't invent final content.** The story, voice audio, models and videos come from the owner. Mark placeholders clearly ("Texte provisoire…").
3. **Keep `README.md` up to date.** The owner asked (2026-12-03) that its **Milestones** section be maintained:
   - finished work moves to **Done**, with its date;
   - new work that comes up goes into **Backlog**, as a numbered milestone.
   
   Also keep "Known limitations" in step. The current README is in Appendix A.
4. **Leave the owner's dev server alone.** The owner often has `npm run dev` running on port **5173**. Don't kill it. Vite 8 refuses a second dev server for the same project ("Found another Vite dev process… Pass --bypass-lock"), so test against the running server on 5173.
5. **Open questions the owner has not answered yet:**
   - Rename the game? The title is still "La Galerie", from the first one-room demo.
   - Should the pause menu's volume slider (currently narrator only) also control the TV sound?

---

## 3. Decisions already made (do not re-ask)

| Topic | Decision |
|---|---|
| World | Real 3D rooms (not 360° panoramas). "Street View" refers only to the click-to-move feel. |
| Control mode | Chosen on the start screen; switchable any time in the pause menu (Esc). |
| Click to move | Glide in a **straight line** to the clicked floor point; **stop at the first obstacle** (no pathfinding). Drag to look around. |
| Keyboard mode | Pointer lock; WASD, ZQSD and arrow keys; Shift to run; `E` or left click to interact; `F` to inspect; a crosshair with an action prompt. |
| Narration | Subtitles plus one audio file per line (`public/audio/<lineId>.mp3`, supplied by the owner). Without the file, the subtitle stays up for a length-based time. Lines are queued, never cut off. |
| Interactions | All four kinds: narrator line, world change (flags), info panel, pick-up into inventory. |
| Inspection | 3D close-up of the object over the blurred game; drag to rotate, wheel to zoom. |
| Assets | Primitive shapes now. The owner supplies `.glb` models and audio later. |
| Code | Vite + React + TypeScript + React Three Fiber + Tailwind. |
| Saving | Automatic, in `localStorage` (added at the owner's request). |
| Painting | Has an optional museum **wall label** (title, artist, year) beside the frame. |
| Pedestal plaque | Short title engraved in 3D on the plaque; the full text opens in an info panel ("Lire la plaque"). |
| Old TV | Switches **on/off** by interacting. Plays an owner-supplied **mp4** with **positional 3D sound** (louder when closer). Shows static with a soft hiss until the file exists. |
| Museum hall | Atrium plus 4 wings. Each wing has its **own wall colour and light**, a **sign over its entrance**, a **narrator line on first entry**, and its **name in the HUD** while inside. Filled with themed placeholder exhibits. |
| Old demo puzzle | Key, locked door, lamp switch and ending were **removed** with the one-room demo. The visit currently has no goal or ending; the `end` action and end screen still exist. |

---

## 4. Stack and setup

| Package | Version (package.json) | Role |
|---|---|---|
| react, react-dom | ^19.3.1 | UI |
| three | ^0.187.0 | 3D engine |
| @react-three/fiber | ^9.8.2 | React renderer for three |
| @react-three/drei | ^10.7.9 | Helpers used: `useGLTF`, `useTexture`, `Bounds`, `Center`, `OrbitControls` |
| zustand | ^5.1.0 | Game state store, with the `persist` middleware for saves |
| vite | ^8.4.1 | Dev server and bundler (rolldown) |
| @vitejs/plugin-react | ^6.3.1 | |
| tailwindcss, @tailwindcss/vite | ^4.3.5 | Styling. v4, CSS-first config: theme tokens in `src/index.css` via `@theme` |
| typescript | ^7.0.2 | `strict`, `noUnusedLocals`, `noUnusedParameters` |
| @types/react, @types/react-dom, @types/three | matching | |

- **Scripts:**
  - `npm run dev` starts Vite on port 5173.
  - `npm run build` runs `tsc --noEmit && vite build`.
  - `npm run preview` serves the build.
  - `npm run typecheck` runs the type check only.
- **No** test framework, linter or formatter is installed. Verification is done with throwaway headless-browser scripts (section 9).
- The build warns that the bundle is over 500 kB (about 1.28 MB, 354 kB gzipped). This is expected and is backlog item M8.
- **Theme tokens** (Tailwind classes):
  - colours: `ink #0d0b09`, `ivory #efe6d5`, `brass #d9a45b`, `dust #9a8f7d`;
  - fonts: `font-display` (a Palatino/Georgia serif stack) for titles and subtitles; a system sans-serif for the UI.
- **Public folders:**
  - `public/audio/`: narrator mp3s;
  - `public/models/`: glb files;
  - `public/videos/`: TV mp4s; the demo TV uses `videos/tv.mp4`.
  
  All three are currently empty except for a `.gitkeep`.

---

## 5. Architecture

```
src/
  main.tsx, App.tsx      App = <Game/> canvas + <Hud/> + <InfoPanel/> + <InspectView/> + menus by phase
  index.css              Tailwind import, @theme tokens, .rise animation
  content/               DATA ONLY: the story lives here
    index.ts             game title/tagline, room registry, startRoomId, getRoom(), findObject()
    narration.ts         narrator lines: id → { text, audio?, duration? }
    items.ts             inventory items (currently empty)
    prefabs.ts           exhibit shapes built from primitives (telephone, radio, globe, rocket…)
    rooms/museum/
      index.ts           the hall: atrium area + objects, lights, spawn, intro trigger, assembles wings
      section.ts         wing builder buildSection() + helpers exhibit(), wallPainting()
      communication.ts, medicine.ts, knowledge.ts, space.ts   one wing each, in wing coordinates
  engine/                LOGIC: no React components
    types.ts             the data contract (ShapeDef, ObjectDef, RoomDef, AreaDef, Action, Condition…)
    store.ts             Zustand store useGame (phase, saved state, UI overlays) + persistence
    actions.ts           runActions(), check() for conditions, interactWith(), inspect(), interactLabel()
    narration.ts         narration queue (subtitle + audio, pause/resume, afterNarration)
    player.ts            mutable player pose singleton + registry of pickable scene objects
    pointerLock.ts       pointer-lock helpers
    walls.ts             walls generated around a room's areas; areaAt()
    collision.ts         roomColliders(), blocked()
    layout.ts            placement of content written in local coordinates (wings)
    audio.ts             shared THREE.AudioListener + generated noise buffer
  scene/                 React Three Fiber
    Game.tsx             <Canvas> with Room + Player
    Room.tsx             floors, ceilings (starry option), wall segments, lights, objects
    Player.tsx           camera, both control modes, picking/hover, areas, triggers, autosave
    Interactable.tsx     one object: visibility, states (eased), registration for picking
    ShapeView.tsx        renders any ShapeDef (dispatch by kind)
    InspectView.tsx      second <Canvas> for the close-up
    shapes/              Surface (material + hover highlight), Pedestal, WallLabel, Sign, OldTv,
                         textTexture (canvas text → texture), inspectContext
  ui/
    Hud.tsx              subtitles, crosshair + prompt, hover label, context menu, section name,
                         inventory, toast, pointer-lock hint
    Menus.tsx            start screen (mode picker), pause menu (mode + volume), end screen, info panel
```

### 5.1 State

- **`useGame` (Zustand)** is the single source of truth for game state.
  - **Persisted** to `localStorage` under the key `nuit-dinfo26-save` (persist `version: 2`; its `migrate` throws old saves away): `mode, volume, hasSave, roomId, flags, inventory, firedTriggers, pose`.
  - **Session only:** `phase` (`menu|playing|paused|ended`), `epoch`, `locked`, `areaId`, `subtitle`, `panel`, `inspecting`, `hovered`, `menu` (click-mode context menu), `moveTarget`, `toast`.
- **The player's pose** (`x, z, yaw, pitch`) is a **mutable singleton** (`engine/player.ts`), updated every frame. It is copied into the store's `pose` about once a second, only if it changed, which is how position is saved.
- **`syncLock()`** in the store asks for pointer lock only while `phase==='playing' && mode==='keyboard'` and no panel or inspect view is open; otherwise it releases the lock. Every phase or overlay change calls it.
- **Starting a game:**
  - `start(fresh)` with `fresh = true`, or with no save, resets flags, inventory and fired triggers and places the player at the spawn point.
  - Otherwise it restores the saved pose.
  - `end()` clears the save (`hasSave=false`).
- **Bumping the save version:** when the world changes enough that old saves stop making sense, increase `version` in the persist options.

### 5.2 Coordinates and conventions

- **Units and axes:** Y is up, the floor is at y=0, units are metres.
- **Player view:** the camera rotation order is `YXZ` and the eye height is 1.65 m. `yaw = 0` looks towards **−Z**; forward is `(−sin yaw, −cos yaw)`.
- **Shapes:** every shape faces **+Z** and has its **origin at its base** (pedestal tops are at `y = height`).
- **Rotating about Y** by +π/2 turns +Z into +X.
- **Colliders** are axis-aligned `[width on X, depth on Z]` footprints centred on the object.
- **Wall-hung objects** (paintings, signs) sit 0.04 m off the wall plane.

### 5.3 Actions and conditions (the scripting system)

- **`Condition`:** `flag` (an unset flag is false), `hasItem`, or `not`. A list of conditions means AND.
- **`Action`:** one of the following.
  - `narrate`: queue a line.
  - `setFlag`, `toggleFlag`.
  - `giveItem`: also shows a toast.
  - `removeItem`.
  - `showPanel`.
  - `end`: ends the game once the narration queue is empty.
  - `if { when, then, else }`.
- **Where actions are attached:**
  - an object's `interact.actions`;
  - an object's `inspect.onInspect`;
  - a trigger zone's `actions` (fires on entering the floor rectangle; once by default, recorded in `firedTriggers`);
  - an area's `onEnter` (fires the first time the area is entered; recorded as `area:<id>`).
- **Conditional display:**
  - `visibleWhen` shows or hides an object;
  - `states[]` give alternative poses, eased with lerp/slerp (a door opening, for example), and can turn the collider off;
  - `LightDef.when` switches a light;
  - `interact.labelWhen` changes the action label (*Allumer* becomes *Éteindre*, for example).

### 5.4 Rooms, walls and collision

- **A room is a set of non-overlapping axis-aligned rectangles (`areas`).** `walls.ts` builds wall segments along every area edge, minus the parts where another area lies just outside that edge. Those parts are the openings.
- **Rendering:** each segment is a plane facing into its area, in that area's wall colour, with a dark skirting strip. Floors are per area, with a two-tone tile canvas texture so movement is visible. Ceilings are per area; `stars: true` gives an emissive star texture.
- **Collision:** the player is a circle of radius 0.35. A position is blocked if:
  - it is outside every area, **or**
  - the circle overlaps any collider box. Walls are zero-thickness boxes; object footprints come from `collider`.
- **Sliding:** movement is tested one axis at a time, so the player slides along walls.
- **When colliders are rebuilt:** only when `flags` changes, since visibility and states depend on flags. Wall segments are cached per room.
- **Limitations:** all areas share the room's single `height`. An opening always spans the full shared edge, so there are no narrow doorways. Make one by adding a smaller connecting area, or by putting a box object with a collider across part of the opening.

### 5.5 Wings: local coordinates and placement

- **Wing coordinates.** Each wing is authored as if alone:
  - the entrance is the line z=0, on the atrium side;
  - the wing runs to z=−12 (`WING_DEPTH`);
  - x runs from −5 (left wall) to +5 (right wall) (`WING_WIDTH = 10`);
  - the hall height is 4.5 (`HALL_HEIGHT`).
- **Placement.** `buildSection(spec)` places the wing with `{ origin: [x, z], turn: 0..3 }` (`engine/layout.ts`). Local −Z becomes world −Z, −X, +Z or +X for turns 0, 1, 2 and 3.
  - Positions are rotated.
  - Rotations are composed with quaternions (turn × own rotation).
  - Colliders swap width and depth on odd turns, because they stay axis-aligned.
- **What `buildSection` adds:**
  - the wing's area, with its `onEnter` narration;
  - a beam across the entrance (a box, 0.9 m tall, at the top of the opening) carrying the section **sign**, which faces the atrium;
  - a coloured point light at the wing's centre (intensity 26 by default);
  - the wing's objects and lights, all placed.
- **Helpers:**
  - `exhibit({...})` returns **two objects**: a pedestal with a plaque (its interact is "Lire la plaque", which runs optional `onRead` actions and then opens a panel), and the item on top (inspectable, with an optional interact).
  - `wallPainting({ wall: 'left'|'right'|'end', along, size, label, … })` hangs a labelled painting.
- **Object ids must be unique across the whole room.** Prefix them with the wing: `comm_`, `med_`, `know_`, `space_`, `atrium_`.

### 5.6 Player controls (scene/Player.tsx)

- **Constants:** `EYE_HEIGHT 1.65`, `REACH 3` m, `WALK 3` m/s, `RUN 5`, `GLIDE 2.8`, `MAX_PITCH 1.45`, `DRAG_THRESHOLD 5` px. The frame delta is capped at 0.05 s.
- **Keyboard mode:**
  - mouse look while the pointer is locked;
  - hover is a raycast from the screen centre, limited to REACH;
  - `E` or a click interacts; `F` inspects.
  - If the pointer is not locked, the HUD shows "Cliquez pour prendre le contrôle de la vue". Browsers only grant lock on a user gesture.
- **Click mode:**
  - a press followed by a drag of more than 5 px rotates the view;
  - a press without a drag is a click:
    - on the **floor**: set `moveTarget` (a brass ring marks it) and glide there;
    - on an **object within REACH**: open the context menu (interact label / *Inspecter*);
    - on an **object further away**: walk towards it until 1.8 m away.
  - The glide cancels at the first blocked step.
- **Esc** closes, in this order: the inspect view, then the panel, then the context menu; otherwise it pauses. In the pause menu it resumes, except within 300 ms of losing pointer lock, because the browser's Esc that released the lock must not also resume.
- **Losing pointer lock** while playing in keyboard mode pauses the game.
- **Picking:** objects with `interact` or `inspect` register their THREE group in `registry.objects`. Floor meshes carry `userData.isFloor`; object groups carry `userData.objectId`.

### 5.7 Narration (engine/narration.ts)

- **The queue:** narrator lines play one at a time. Each line sets `subtitle` and tries `Audio(BASE_URL + (line.audio ?? 'audio/<id>.mp3'))`.
- **Missing files:** on an error or a failed `play()`, the URL is remembered as missing and the subtitle is timed instead: `duration` if set, otherwise `max(2.5 s, 65 ms × characters)`. There is a 350 ms gap between lines.
- **Pausing:** `pauseNarration`/`resumeNarration` follow the game pause, including the remaining subtitle time. `clearNarration` empties the queue.
- **`afterNarration(fn)`** runs `fn` once everything queued so far has been spoken. The `end` action uses it.
- **Volume:** the store's `volume` applies to the narrator only.

### 5.8 Text on 3D surfaces

Wall labels, plaques and signs are **canvas textures** (`shapes/textTexture.ts`):
- they use system font stacks (serif, sans, and "chalk" = Segoe Print/Comic Sans);
- text wraps to the width, or with `fit: true` shrinks to stay on one line (signs use this);
- `engraved` draws a light offset for brass plaques.

drei's `<Text>` (troika) was avoided on purpose: by default it fetches fonts from a CDN. Labels and signs also use the texture as an emissive map at a low intensity, so they stay readable in dim light.

### 5.9 The TV (scene/shapes/OldTv.tsx)

- **One `<video>` per file**, shared by the room and the inspect view, with its `VideoTexture` and status (`loading|ok|missing`).
- **Sound:**
  - Created **only when the TV is on and the game is playing**. That happens after a user gesture, so the AudioContext may start.
  - A `THREE.PositionalAudio` sits at the screen: `inverse` distance model, `refDistance 1.2`, `rolloff 1.6`.
  - With a video, the source is the video element through `createMediaElementSource`. That can be called **only once per element**, so the source node is cached on the video entry.
  - Without a video, a generated looping noise buffer plays at 20% volume, and the screen shows an animated noise canvas.
- **Light:** a bluish point light in front of the screen flickers while the TV is on. It stays mounted with intensity 0 when off, because changing the number of lights makes every material recompile.
- **Pausing:** pausing the game pauses the video; switching off pauses it. It resumes from where it stopped.
- **Inspect view:** inside the close-up (`InspectContext = true`), the TV renders its picture but no sound and no light.

### 5.10 Inspect view

- A second `<Canvas>` over the blurred, dimmed game: `Bounds fit` (margin 2.3), `Center`, `OrbitControls` without panning, and its own lights.
- It shows the object's name and its `inspect.description`.
- Close it with Esc, `F` or the *Fermer* button.

### 5.11 HUD and menus (French strings)

- **Start screen:**
  - "Récit interactif", the game title, the tagline;
  - "Comment voulez-vous vous déplacer ?" with two cards, *Clavier et souris* and *Clic pour avancer*;
  - buttons *Continuer* (only when a save exists) and *Nouvelle partie*;
  - a note about automatic saving.
- **Pause menu:** *Pause*, the mode picker, a *Volume de la voix* slider, and the buttons *Reprendre*, *Recommencer* and *Menu principal*.
- **End screen:** *Fin*, with *Rejouer* and *Menu principal*.
- **HUD:**
  - "Vous êtes ici" plus the area name (top left);
  - the inventory (top right);
  - subtitles (bottom centre, serif on a dark band);
  - the crosshair prompt with `E <label>` and `F Inspecter`;
  - the hover name (click mode);
  - the context menu;
  - the "<item> — ajouté à l'inventaire" toast;
  - the key hints "Échap Pause" and "Cliquer au sol pour avancer · Glisser pour regarder".
- **Hover highlight:** an orange emissive tint on primitive materials. Models don't get it yet.

---

## 6. Current content (all placeholder)

- **Room `museum`:** height 4.5, ceiling `#5d5850`. Spawn at (0, 5.2), yaw 0 (facing north, towards Espace). Lights: ambient 0.6, plus a warm point light (`#ffe6c4`, 34) at the atrium centre, plus one light per wing.
- **Intro trigger:** the floor rectangle (−2, 3.5)–(2, 6.5) plays `intro`, then `intro_2`.

| Area | Rectangle (x, z) | Walls / floor | Placement | Light colour | Contents (object ids) |
|---|---|---|---|---|---|
| atrium "Atrium" | (−7,−7)–(7,7) | `#cdc4b2` / `#8a7f70` | — | `#ffe6c4` | `atrium_socle` (plaque "Musée des Savoirs", panel with the museum plan), `atrium_armillary` (on top, inspectable), `atrium_bench_w/e` at (∓4, 4.2) |
| space "Espace" | (−5,−19)–(5,−7) | `#1d2340` / `#2a2a33`, starry ceiling | origin (0,−7), turn 0 | `#9aa6ff` (18) | `space_mobile` (hanging solar system, *Observer*), `space_rocket`, `space_meteorite` (exhibits), `space_telescope` (*Regarder*), paintings `space_painting_nebula` (end wall), `space_painting_moon` |
| medicine "Médecine" | (7,−5)–(19,5) | `#5f8a84` / `#9a958a` | origin (7,0), turn 3 | `#d8fff6` | `med_microscope` (*Regarder*), `med_heart` (exhibits), `med_shelf` (apothecary cabinet, end wall), paintings `med_painting_study`, `med_painting_remedy` |
| knowledge "Savoir & éducation" | (−5,7)–(5,19) | `#3e5a46` / `#5e4632` | origin (0,7), turn 2 | `#ffe2a8` | `know_globe` (*Faire tourner*), `know_bookshelf` (left wall), `know_book` (lectern, *Lire* opens a panel), `know_blackboard` (chalk sign on end wall), `know_painting_school` |
| communication "Communication" | (−19,−5)–(−7,5) | `#8c4f3f` / `#6b5a48` | origin (−7,0), turn 1 | `#ffc39a` | `comm_phone` (*Décrocher*), `comm_radio` (*Tourner le bouton*) (exhibits), `comm_tv` (TV, flag `tvOn`, *Allumer/Éteindre*), paintings `comm_painting_letter`, `comm_painting_signal`, `comm_painting_voices` (end wall) |

- **Narration line ids:** `intro`, `intro_2`, `atrium_plaque`, `enter_communication`, `enter_medicine`, `enter_knowledge`, `enter_space`, `phone_pickup`, `radio_on`, `tv_on`, `tv_off`, `microscope_look`, `globe_spin`, `book_read`, `mobile_look`, `telescope_look`. Their exact French text is in `src/content/narration.ts` in Appendix A.
- **Flags in use:** `tvOn`.
- **Items:** none (`items` is `{}`).

---

## 7. Traps already found

- **Vite HMR module identity (testing).** After a file is edited while the dev server runs, the app loads that module at a new URL such as `/src/engine/store.ts?t=…`. A test that does `import('/src/engine/store.ts')` gets a **second, separate store** and reads stale state. In test scripts, import the URL the page actually loaded:
  ```js
  window.__mod = (p) => import(performance.getEntriesByType('resource')
    .map(e => e.name).filter(n => new URL(n).pathname === p).pop() ?? p);
  ```
- **Headless Chrome is slow.** With `--enable-unsafe-swiftshader`, the hall renders at a low frame rate. Movement per frame is capped (dt ≤ 0.05 s), so walking tests need generous waits: about 3.5 s to walk 6 m.
- **Puppeteer and the store.** Returning `useGame.getState()` from `page.evaluate` loses the data, because the store holds functions. Return `JSON.parse(JSON.stringify(state))` or pick fields.
- **Expected 404s.** Missing voice and video files produce 404s in the console. This is expected; filter them out when checking for errors.
- **Pointer lock.** Real browsers grant it only on a click, and refuse to re-lock for about a second after Esc. The HUD hint covers this.
- **Lights.** Light intensities are physically based (three r155+, decay 2). Rooms of this size need point lights of roughly 20–35. Adding or removing lights at runtime forces shader recompiles: keep a light mounted and set its intensity to 0 instead.
- **Shared surfaces.** Two coplanar surfaces flicker against each other: keep text planes 2 mm in front of their backing, and wall items 0.04 m off the wall.
- **Shared rectangle edges.** `areaAt` uses inclusive bounds, so a point exactly on a shared edge belongs to whichever area is listed first; the atrium is listed first.
- **Strict TypeScript.** Unused imports or variables fail the build.

---

## 8. Known limitations

- Only one room is loaded at a time, and no `goToRoom` action exists yet. The four wings are areas of the same room.
- There is no goal or ending yet; the old puzzle was removed.
- Models (`kind: 'model'`) get no hover highlight, and their colliders must be set by hand.
- Never tried by a person in a real browser:
  - voice playback, since there are no audio files yet;
  - mouse look in keyboard mode;
  - loading models and image paintings;
  - how the TV sound actually sounds. Automated tests confirmed the video plays and pauses, and that the audio context runs.
- The TV doesn't save its playback position between sessions.
- The volume slider controls the narrator only.
- All areas share one ceiling height.
- Desktop only.

---

## 9. How to verify your work

There is no test suite. The approach used so far:

1. Run `npx tsc --noEmit`, or `npm run build`.
2. Use the dev server (the owner's, on 5173).
3. In a scratch folder **outside the project**, run `npm install puppeteer-core` and write throwaway scripts that:
   - launch the installed Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) headless, with `--enable-unsafe-swiftshader` (and `--autoplay-policy=no-user-gesture-required` for audio);
   - clear the save with `localStorage.removeItem('nuit-dinfo26-save')`, reload, then click *Clic pour avancer* and *Nouvelle partie*;
   - teleport by assigning to the player singleton (`Object.assign((await __mod('/src/engine/player.ts')).player, { x, z, yaw, pitch })`);
   - call `interactWith(id)` and `inspect(id)` from `/src/engine/actions.ts`, read the store, and press keys with `page.keyboard`;
   - take screenshots and **look at them**. Several visual problems were caught this way: labels too small to read, a sign wrapping off its board.
4. **To test the TV with a real video** without adding files to the project:
   - make a clip: `ffmpeg -f lavfi -i testsrc=size=320x240:rate=25 -f lavfi -i sine=frequency=440 -t 6 -c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart tv.mp4`;
   - serve it with Puppeteer request interception on URLs ending in `/videos/tv.mp4`;
   - wrap `HTMLMediaElement.prototype.play` in `evaluateOnNewDocument` to record media elements, and check their `paused` and `currentTime`.
5. Last results:
   - museum hall: 21 of 21 checks passed (wall count 20, openings walkable, outside and wall stubs blocked, entry line once per wing, section name in the HUD, no errors);
   - TV: plays, pauses with the game, stops when switched off.

---

## 10. What to do next

The milestones are in `README.md` (Appendix A). Open items:

| # | Milestone | Depends on | Scope |
|---|---|---|---|
| M2 | Real story | The owner's story | Replace the placeholder exhibits, plaques and script wing by wing; add goals and an ending. |
| M3 | Voice and video files | M2 + files | Add the narrator mp3s and TV video(s); check timing and the TV/narrator mix. |
| M4 | Several rooms | M2 | `goToRoom` action, doors between rooms, saved room restored on load. |
| M5 | 3D models | Model files | Load `.glb` exhibits; hover highlight for models; colliders. |
| M6 | Branching and endings | M2, M4 | Reactions to obeying or disobeying the narrator; several endings; record of endings reached. |
| M7 | Sound and polish | — | Ambient sound, sound effects, transitions, loading screen. |
| M8 | Performance and release | — | Split the bundle; deploy a public build. |

**Most likely next request:** the owner supplies the story (M2). Before you build it:
- ask how it maps onto the four wings;
- ask what the player's goal and ending are;
- ask whether the narrator should react to disobedience (that would pull in M6).

**When the owner supplies models:** a model shape is `{ kind: 'model', src: 'models/<file>.glb', scale }`. Swap it in for a prefab in the wing file.

---

## Appendix A: source files (verbatim)

Recreate each file at the path in its heading, relative to the project root. Not included:
- `package-lock.json`: `npm install` regenerates it from `package.json`.
- The empty `public/audio/.gitkeep`, `public/models/.gitkeep` and `public/videos/.gitkeep`: create these three folders.


### `package.json`

```json
{
  "name": "nuit-dinfo26",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@react-three/drei": "^10.7.9",
    "@react-three/fiber": "^9.8.2",
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "three": "^0.187.0",
    "zustand": "^5.1.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.3.5",
    "@types/react": "^19.3.3",
    "@types/react-dom": "^19.3.0",
    "@types/three": "^0.187.0",
    "@vitejs/plugin-react": "^6.3.1",
    "tailwindcss": "^4.3.5",
    "typescript": "^7.0.2",
    "vite": "^8.4.1"
  }
}
```

### `vite.config.ts`

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

### `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src"]
}
```

### `index.html`

```html
<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>La Galerie</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### `README.md`

~~~~markdown
# La Galerie

A narrative 3D first-person game that runs in the browser. You explore a deserted museum and touch, pick up or inspect its exhibits, while a narrator comments on what you do, in the spirit of *The Stanley Parable*. Movement works either with keyboard and mouse or by clicking on the floor, like Google Maps Street View.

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

The exhibits and script are **placeholder content**. The real story will be supplied later and plugged in through data files, without changing the engine.

- **Stack:** React 19, React Three Fiber + drei, Three.js, Zustand, Tailwind CSS 4, Vite, TypeScript
- **Platform:** desktop browsers (mouse and keyboard)
- **Game language:** French (UI and subtitles)

## Running it

```bash
npm install
npm run dev        # dev server, http://localhost:5173
npm run build      # type check + production build in dist/
npm run preview    # serve the production build
```

## Features

| Area | What it does |
|---|---|
| Control modes | Chosen on the start screen and switchable from the pause menu (Esc). |
| Keyboard + mouse | ZQSD / WASD / arrows to walk, Shift to run, mouse to look (pointer lock), `E` or left click to interact, `F` to inspect. |
| Click to move | Click the floor to glide there in a straight line, stopping at the first obstacle. Drag to look around. Click an object within reach for an *interact / Inspecter* menu; a distant object makes you walk up to it first. |
| Narration | Lines are queued and play one after another, triggered by entering zones or by interactions. Each line shows a subtitle and plays `public/audio/<id>.mp3` if that file exists. Without the file, the subtitle stays on screen for a time based on its length. |
| Interactions | Narrator lines, world changes (flags: lights, doors), info panels, and pick-up into an inventory. Conditions (flags, items held) choose what happens. |
| Inspection | A rotatable, zoomable 3D close-up of the object over the blurred room. |
| Museum hall | Atrium plus four wings. Each wing has its own wall colour and coloured light (Espace has a starry ceiling), a title sign over its entrance, and a narrator line the first time you walk in. The name of the section you are in is shown at the top left. |
| Object types | Signs (text panels, also used for the blackboard); paintings with an optional museum wall label (title, artist, year); a pedestal with an engraved brass plaque (short title in 3D, full text in a panel); an old CRT TV that switches on and off, plays an mp4 with sound coming from the set, and shows static until its video file exists. |
| Saving | Automatic, in the browser's `localStorage`: position, flags, inventory, triggers already fired, control mode and volume. *Continuer* on the start screen resumes; finishing the game clears the save. |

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
    prefabs.ts        exhibit shapes built from primitives (telephone, globe, rocket…)
    narration.ts      narrator lines (id → French text, optional audio path)
    items.ts          inventory items
    index.ts          room registry, game title and tagline
  engine/           game logic, no story content
    types.ts          RoomDef, ObjectDef, TriggerDef, Action, Condition, …
    store.ts          Zustand store: game phase, saved state, UI overlays
    actions.ts        runs actions and evaluates conditions
    narration.ts      subtitle and audio queue
    walls.ts          builds walls around a room's areas, with openings where areas touch
    layout.ts         places content written in local coordinates (used for the wings)
    collision.ts      player circle against walls and object footprints
  scene/            React Three Fiber components (room, player, objects, inspect view)
  ui/               HUD, menus, info panel
public/
  audio/            narrator voice files, <line id>.mp3
  models/           .glb / .gltf models
  videos/           videos played by TVs (the demo TV uses videos/tv.mp4)
```

### Adding content

- **Exhibit in a wing:** open the wing's file and add to `objects`. Positions are in wing coordinates: the entrance is at z = 0, the wing runs to z = −12, the left wall is x = −5 and the right wall x = +5. The wing is placed and turned into the hall automatically.
  - `exhibit({ id, name, at: [x, z], item, plaque: { title, subtitle, text }, inspect, interact? })` puts an item on a pedestal with a readable plaque.
  - `wallPainting({ id, name, wall: 'left' | 'right' | 'end', along, size, label, inspect })` hangs a labelled painting.
  - Object ids must be unique across the whole hall; prefix them with the wing (`comm_`, `med_`, `know_`, `space_`).
- **New wing or area:** a room is a list of non-overlapping rectangles (`areas`). Walls are built around them automatically, open where two areas touch. A wing is added with `buildSection({ … placement: { origin, turn } })` and listed in `rooms/museum/index.ts`.
- **Sign:** `shape: { kind: 'sign', size: [w, h], text, subtitle?, font?: 'serif' | 'sans' | 'chalk' }`. Text shrinks to fit on one line.
- **Narrator line:** add an entry to `content/narration.ts`, then use it with `{ type: 'narrate', line: '<id>' }`.
- **Voice:** drop `public/audio/<id>.mp3`; it is picked up automatically.
- **Object:** add an `ObjectDef` to the room's `objects`. Give it `interact` and/or `inspect` to make it interactive, `collider` to make it block movement, `visibleWhen` to show it conditionally, and `states` to give it other poses (an open door, for example).
- **Trigger zone:** add a floor rectangle to `triggers` with the actions it runs. It fires once by default.
- **Model:** use `shape: { kind: 'model', src: 'models/<file>.glb' }`.
- **Painting image:** use `shape: { kind: 'painting', size: [w, h], image: '<path in public>' }`.
- **Wall label:** add `label: { title, artist?, year?, side? }` to a painting shape. It hangs beside the frame, on the right by default.
- **Pedestal with plaque:** `shape: { kind: 'pedestal', size: [width, height], plaque: { title, subtitle? } }`. The object's position is the floor under it. Put the full plaque text in an `interact` with a `showPanel` action, and set the object on top at `y = height`.
- **Old TV:** `shape: { kind: 'tv', video: 'videos/<file>.mp4', on: [<conditions>], volume? }`. The TV is on while the conditions hold, usually a flag toggled by its `interact`. Use `labelWhen` on the interact to switch between *Allumer* and *Éteindre*. Put the video in `public/videos/`.
- **Interact label that changes:** `interact.labelWhen: [{ when: [<conditions>], label: '…' }]`; the first matching entry replaces `label`.

## Milestones

### Done

| # | Milestone | Date | Notes |
|---|---|---|---|
| M0 | Plan and requirements | 2026-12-03 | World type, controls, narration, interactions, inspection, scope and assets agreed. |
| M1 | Engine and one demo room | 2026-12-03 | Both control modes, collision, trigger zones, narration queue, actions and conditions, info panel, inventory, 3D inspection, start, pause and end screens, auto-save. A scripted browser playthrough passed 25 of 25 checks. |
| M1.1 | Picture light | 2026-12-03 | Wall-mounted light and fixture above the main painting. |
| M1.2 | New object types | 2026-12-03 | Painting wall labels, pedestal with plaque, old TV with video and 3D sound, interact labels that change with state. The demo room gained a third painting, a plaque on the statuette's pedestal and a TV. Browser test: video plays, pauses with the game and stops when switched off. |
| M1.3 | Museum hall | 2026-12-03 | The demo room is replaced by an atrium with four wings (Communication, Médecine, Savoir & éducation, Espace). Rooms are now built from several areas, and wings are written in their own coordinates. Each wing has its own colour and light, an entrance sign, entry narration, an on-screen section name and 3–6 placeholder exhibits. The old key, door, lamp and ending were removed, and saves from the old room are discarded. Browser test: walls and openings, walking between areas, entry narration once per wing. |

### In progress

None.

### Backlog

New milestones are added here as they come up, then moved to **Done** when finished.

| # | Milestone | Depends on | Scope |
|---|---|---|---|
| M2 | Real story | The story, from the project owner | Replace the placeholder exhibits, plaque texts and script with the real content, wing by wing; add goals and an ending. |
| M3 | Voice and video files | M2 and the files | Add the narrator voice files and the TV video(s); check timing and volume in the game, including how the TV sound and the narrator mix. |
| M4 | Several rooms | M2 | A `goToRoom` action, doors that lead between rooms, the saved room restored on load. |
| M5 | 3D models | Model files | Load the provided `.glb` models; add the hover highlight to models (only primitives have it today); size their colliders. |
| M6 | Branching and endings | M2, M4 | Narrator reactions to obeying or disobeying, several endings, a record of endings reached. |
| M7 | Sound and polish | — | Ambient sound and sound effects, transitions between rooms, loading screen. |
| M8 | Performance and release | — | Split the bundle (currently about 1.27 MB, 350 kB gzipped) and deploy a public build. |

## Known limitations

- Only one room is loaded at a time and no action moves the player between rooms yet (M4). The four wings are areas of the same room, so this only matters for separate rooms.
- The visit has no goal or ending yet: the old key-and-door puzzle was removed with the demo room. The `end` action and end screen still work.
- All areas share one ceiling height, and walls between areas are open for the full width of the narrower area (no doorways narrower than a wing).
- Models do not get the hover highlight that primitive shapes do (M5).
- Not yet tested in a real browser session: voice playback (no audio files yet), mouse look in keyboard mode, loading of models and image paintings, and how the TV sound actually sounds (automated tests confirmed the video plays and the audio starts, but nobody has listened to it).
- The TV restarts its video where it paused, not from the start; the playback position is not saved between sessions.
- The pause menu's volume slider controls only the narrator, not the TV.
- Desktop only: no touch controls.
~~~~

### `src/App.tsx`

```tsx
import { useGame } from './engine/store';
import { Game } from './scene/Game';
import { InspectView } from './scene/InspectView';
import { Hud } from './ui/Hud';
import { EndScreen, InfoPanel, PauseMenu, StartScreen } from './ui/Menus';

export default function App() {
  const phase = useGame((s) => s.phase);
  return (
    <div className="relative h-full w-full overflow-hidden">
      <Game />
      <Hud />
      <InfoPanel />
      <InspectView />
      {phase === 'menu' && <StartScreen />}
      {phase === 'paused' && <PauseMenu />}
      {phase === 'ended' && <EndScreen />}
    </div>
  );
}
```

### `src/content/index.ts`

```ts
import type { ObjectDef, RoomDef } from '../engine/types';
import { museum } from './rooms/museum';

export { narrationLines } from './narration';
export { items } from './items';

/** Shown on the start screen. */
export const game = {
  title: 'La Galerie',
  tagline: 'Un musée désert, quatre ailes, et quelqu’un qui raconte ce que vous faites.',
};

/** Register every room here. */
export const rooms: Record<string, RoomDef> = {
  [museum.id]: museum,
};

export const startRoomId = museum.id;

export function getRoom(id: string): RoomDef {
  return rooms[id] ?? rooms[startRoomId];
}

export function findObject(roomId: string, objectId: string | null): ObjectDef | undefined {
  if (!objectId) return undefined;
  return getRoom(roomId).objects.find((o) => o.id === objectId);
}
```

### `src/content/items.ts`

```ts
import type { ItemDef } from '../engine/types';

/**
 * Inventory items. The key is the item id used by `giveItem` / `hasItem`.
 * Example: key: { name: 'Clé en laiton', description: 'Une petite clé ancienne.', color: '#d9a45b' }
 */
export const items: Record<string, ItemDef> = {};
```

### `src/content/narration.ts`

```ts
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
};
```

### `src/content/prefabs.ts`

```ts
/**
 * Reusable exhibit shapes, built from primitives until real models arrive.
 * Every shape has its origin at its base, so it sits on whatever it is placed on, and faces +Z.
 */
import type { ShapeDef, Vec3 } from '../engine/types';

type Part = { shape: ShapeDef; position?: Vec3; rotation?: Vec3 };
const part = (shape: ShapeDef, position?: Vec3, rotation?: Vec3): Part => ({ shape, position, rotation });
const group = (...parts: Part[]): ShapeDef => ({ kind: 'group', parts });

const WOOD = { color: '#4a3424', roughness: 0.7 };
const DARK_WOOD = { color: '#3a2618', roughness: 0.6 };
const BRASS = { color: '#c9973f', metalness: 0.6, roughness: 0.35 };
const BLACK = { color: '#1c1b1a', roughness: 0.35, metalness: 0.2 };
const BAKELITE = { color: '#15120f', roughness: 0.3, metalness: 0.1 };

/* ---------- Communication ---------- */

export function telephone(): ShapeDef {
  return group(
    part({ kind: 'box', size: [0.24, 0.07, 0.2], ...BAKELITE }, [0, 0.035, 0]),
    part({ kind: 'box', size: [0.2, 0.06, 0.14], ...BAKELITE }, [0, 0.1, -0.02]),
    part({ kind: 'cylinder', radius: 0.058, height: 0.012, color: '#e8dfc8', roughness: 0.4 }, [0, 0.085, 0.07], [1.1, 0, 0]),
    part({ kind: 'cylinder', radius: 0.02, height: 0.2, ...BAKELITE }, [0, 0.165, -0.02], [0, 0, Math.PI / 2]),
    part({ kind: 'sphere', radius: 0.035, ...BAKELITE }, [-0.11, 0.155, -0.02]),
    part({ kind: 'sphere', radius: 0.035, ...BAKELITE }, [0.11, 0.155, -0.02]),
  );
}

export function radio(): ShapeDef {
  const cabinet = { color: '#7a4a27', roughness: 0.5 };
  return group(
    part({ kind: 'box', size: [0.5, 0.32, 0.22], ...cabinet }, [0, 0.16, 0]),
    // Arched top: a cylinder half sunk into the cabinet.
    part({ kind: 'cylinder', radius: 0.25, height: 0.22, ...cabinet }, [0, 0.32, 0], [Math.PI / 2, 0, 0]),
    part({ kind: 'box', size: [0.28, 0.34, 0.01], color: '#c9b48a', roughness: 1 }, [0, 0.31, 0.112]),
    part({ kind: 'box', size: [0.3, 0.05, 0.012], color: '#e8dcc0', emissive: '#ffcc80', emissiveIntensity: 0.25 }, [0, 0.07, 0.113]),
    part({ kind: 'cylinder', radius: 0.025, height: 0.03, color: '#3a2514' }, [-0.205, 0.07, 0.12], [Math.PI / 2, 0, 0]),
    part({ kind: 'cylinder', radius: 0.025, height: 0.03, color: '#3a2514' }, [0.205, 0.07, 0.12], [Math.PI / 2, 0, 0]),
  );
}

/* ---------- Medicine ---------- */

export function microscope(): ShapeDef {
  return group(
    part({ kind: 'box', size: [0.16, 0.03, 0.22], ...BLACK }, [0, 0.015, 0]),
    part({ kind: 'box', size: [0.04, 0.3, 0.05], ...BLACK }, [0, 0.17, -0.07], [-0.15, 0, 0]),
    part({ kind: 'box', size: [0.13, 0.015, 0.12], ...BLACK }, [0, 0.13, 0.02]),
    part({ kind: 'cylinder', radius: 0.012, height: 0.05, ...BRASS }, [0, 0.165, 0.03]),
    part({ kind: 'cylinder', radius: 0.024, height: 0.22, ...BRASS }, [0, 0.28, 0.0], [0.25, 0, 0]),
    part({ kind: 'cylinder', radius: 0.016, height: 0.06, ...BLACK }, [0, 0.41, -0.035], [0.25, 0, 0]),
  );
}

export function heartModel(): ShapeDef {
  const red = { color: '#9e2b25', roughness: 0.45 };
  return group(
    part({ kind: 'cylinder', radius: 0.08, height: 0.03, color: '#2b2622' }, [0, 0.015, 0]),
    part({ kind: 'cylinder', radius: 0.01, height: 0.18, color: '#8c8c8c', metalness: 0.6, roughness: 0.3 }, [0, 0.12, 0]),
    part({ kind: 'cylinder', radius: 0.008, radiusTop: 0.155, height: 0.22, ...red }, [0, 0.31, 0]),
    part({ kind: 'sphere', radius: 0.1, ...red }, [-0.06, 0.42, 0]),
    part({ kind: 'sphere', radius: 0.1, ...red }, [0.06, 0.42, 0]),
    part({ kind: 'cylinder', radius: 0.03, height: 0.12, color: '#7a1f1b', roughness: 0.5 }, [0.03, 0.55, 0], [0, 0, -0.3]),
    part({ kind: 'cylinder', radius: 0.022, height: 0.1, color: '#3f5d8a', roughness: 0.5 }, [-0.07, 0.54, 0.02], [0, 0, 0.35]),
  );
}

/** Open cabinet with shelves; `fill` returns the parts standing on shelf `level` (0 = bottom), whose top is at `y`. */
function cabinet(width: number, height: number, levels: number, fill: (level: number, y: number) => Part[]): ShapeDef {
  const depth = 0.36;
  const parts: Part[] = [
    part({ kind: 'box', size: [width, height, 0.03], ...DARK_WOOD }, [0, height / 2, -depth / 2 + 0.015]),
    part({ kind: 'box', size: [0.04, height, depth], ...DARK_WOOD }, [-width / 2 + 0.02, height / 2, 0]),
    part({ kind: 'box', size: [0.04, height, depth], ...DARK_WOOD }, [width / 2 - 0.02, height / 2, 0]),
    part({ kind: 'box', size: [width, 0.04, depth], ...DARK_WOOD }, [0, height - 0.02, 0]),
  ];
  const step = (height - 0.1) / levels;
  for (let i = 0; i < levels; i++) {
    const y = 0.05 + i * step;
    parts.push(part({ kind: 'box', size: [width - 0.08, 0.03, depth - 0.04], ...DARK_WOOD }, [0, y, 0.01]));
    parts.push(...fill(i, y + 0.015));
  }
  return group(...parts);
}

export function apothecaryShelf(): ShapeDef {
  const colours = ['#6f8f5a', '#a9773a', '#3d6f8c', '#8c3d3d', '#d8cfb8', '#5a4a7a'];
  return cabinet(1.6, 1.8, 3, (level, y) =>
    [-0.56, -0.28, 0, 0.28, 0.56].flatMap((x, i) => {
      const h = 0.2 + ((level * 3 + i) % 4) * 0.035;
      const colour = colours[(level * 5 + i) % colours.length];
      return [
        part({ kind: 'cylinder', radius: 0.07, height: h, color: colour, roughness: 0.15, metalness: 0.1 }, [x, y + h / 2, 0.02]),
        part({ kind: 'cylinder', radius: 0.05, height: 0.03, color: '#2b2622' }, [x, y + h + 0.015, 0.02]),
      ];
    }),
  );
}

/* ---------- Knowledge & education ---------- */

export function bookshelf(): ShapeDef {
  const colours = ['#7a2e2a', '#2e4a6b', '#3d5a3a', '#8a6a2a', '#5a3a5a', '#2b2b2b', '#a0522d'];
  return cabinet(1.6, 2.0, 4, (level, y) => {
    const books: Part[] = [];
    let x = -0.7;
    for (let i = 0; x < 0.66; i++) {
      const seed = level * 17 + i * 7;
      const w = 0.035 + (seed % 4) * 0.01;
      const h = 0.24 + (seed % 5) * 0.025;
      const lean = i % 9 === 8 ? 0.18 : 0;
      books.push(
        part({ kind: 'box', size: [w, h, 0.22], color: colours[seed % colours.length], roughness: 0.8 }, [x + w / 2, y + h / 2, 0.03], [0, 0, lean]),
      );
      x += w + 0.004 + (lean ? 0.05 : 0);
    }
    return books;
  });
}

export function globe(): ShapeDef {
  return group(
    part({ kind: 'cylinder', radius: 0.22, height: 0.05, ...WOOD }, [0, 0.025, 0]),
    part({ kind: 'cylinder', radius: 0.025, height: 0.72, ...WOOD }, [0, 0.41, 0]),
    part({ kind: 'sphere', radius: 0.32, color: '#2f5f8a', roughness: 0.35, metalness: 0.05 }, [0, 1.08, 0]),
    // A few "continents".
    part({ kind: 'sphere', radius: 0.12, color: '#6b8a4a', roughness: 0.6 }, [0.12, 1.2, 0.22]),
    part({ kind: 'sphere', radius: 0.1, color: '#6b8a4a', roughness: 0.6 }, [-0.18, 0.98, 0.2]),
    part({ kind: 'sphere', radius: 0.09, color: '#8a7a4a', roughness: 0.6 }, [0.2, 0.95, -0.17]),
    part({ kind: 'torus', radius: 0.36, tube: 0.012, ...BRASS }, [0, 1.08, 0], [0, Math.PI / 2, 0.41]),
  );
}

export function lecternWithBook(): ShapeDef {
  const top = group(
    part({ kind: 'box', size: [0.56, 0.03, 0.42], ...WOOD }),
    part({ kind: 'box', size: [0.44, 0.012, 0.31], color: '#6e1f1b', roughness: 0.6 }, [0, 0.02, 0]),
    part({ kind: 'box', size: [0.2, 0.01, 0.29], color: '#efe6d0', roughness: 0.9 }, [-0.105, 0.032, 0], [0, 0, 0.06]),
    part({ kind: 'box', size: [0.2, 0.01, 0.29], color: '#efe6d0', roughness: 0.9 }, [0.105, 0.032, 0], [0, 0, -0.06]),
  );
  return group(
    part({ kind: 'box', size: [0.44, 0.04, 0.36], ...WOOD }, [0, 0.02, 0]),
    part({ kind: 'box', size: [0.1, 1.0, 0.1], ...WOOD }, [0, 0.52, 0]),
    part(top, [0, 1.06, 0], [0.35, 0, 0]),
  );
}

/* ---------- Space ---------- */

export function rocket(): ShapeDef {
  const fins = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((a) =>
    part({ kind: 'box', size: [0.012, 0.16, 0.1], color: '#b8322a', roughness: 0.4 }, [Math.sin(a) * 0.11, 0.15, Math.cos(a) * 0.11], [0, a, 0]),
  );
  return group(
    part({ kind: 'cylinder', radius: 0.05, radiusTop: 0.06, height: 0.08, color: '#3a3a3a', metalness: 0.5, roughness: 0.4 }, [0, 0.04, 0]),
    part({ kind: 'cylinder', radius: 0.07, height: 0.55, color: '#ecebe6', roughness: 0.35 }, [0, 0.355, 0]),
    part({ kind: 'cylinder', radius: 0.07, radiusTop: 0.001, height: 0.22, color: '#b8322a', roughness: 0.4 }, [0, 0.74, 0]),
    part({ kind: 'sphere', radius: 0.025, color: '#6fa8d8', emissive: '#2a5f8a', emissiveIntensity: 0.6 }, [0, 0.5, 0.06]),
    ...fins,
  );
}

export function meteorite(): ShapeDef {
  return group(
    part({ kind: 'rock', radius: 0.17, color: '#3b3632', roughness: 0.9, metalness: 0.2 }, [0, 0.16, 0]),
    part({ kind: 'rock', radius: 0.09, color: '#4a423b', roughness: 0.9, metalness: 0.3 }, [0.12, 0.08, 0.05]),
  );
}

export function telescope(): ShapeDef {
  const tilt = 0.39;
  const legs = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((a) =>
    part({ kind: 'cylinder', radius: 0.015, height: 1.18, ...DARK_WOOD }, [Math.sin(a) * 0.22, 0.56, Math.cos(a) * 0.22], [
      -tilt * Math.cos(a),
      0,
      tilt * Math.sin(a),
    ]),
  );
  return group(
    ...legs,
    part({ kind: 'box', size: [0.1, 0.1, 0.1], ...BLACK }, [0, 1.12, 0]),
    part({ kind: 'cylinder', radius: 0.07, radiusTop: 0.08, height: 1.1, ...BRASS }, [0, 1.3, 0], [-0.9, 0, 0]),
    part({ kind: 'cylinder', radius: 0.02, height: 0.1, ...BLACK }, [0, 0.93, 0.47], [-0.9, 0, 0]),
  );
}

/** Hanging solar-system mobile. Origin at the sun; strings reach up `toCeiling` metres. */
export function solarSystem(toCeiling: number): ShapeDef {
  const planets = [
    { r: 0.06, d: 0.75, a: 0.3, y: 0.05, color: '#9c8f7a' },
    { r: 0.1, d: 1.05, a: 1.9, y: -0.08, color: '#d9b27a' },
    { r: 0.11, d: 1.4, a: 3.4, y: 0.1, color: '#3f7fbf' },
    { r: 0.08, d: 1.75, a: 4.6, y: -0.05, color: '#c2563a' },
    { r: 0.22, d: 2.25, a: 0.9, y: 0.12, color: '#c9a27a' },
    { r: 0.18, d: 2.75, a: 2.6, y: -0.1, color: '#e0c98f', ring: true },
  ];
  const string = (x: number, y: number, z: number, r: number) => {
    const length = toCeiling - y - r;
    return part({ kind: 'cylinder', radius: 0.004, height: length, color: '#d8d2c6' }, [x, y + r + length / 2, z]);
  };
  return group(
    part({ kind: 'sphere', radius: 0.35, color: '#ffb648', emissive: '#ff9a1f', emissiveIntensity: 1.3 }),
    string(0, 0, 0, 0.35),
    ...planets.flatMap((p) => {
      const x = Math.cos(p.a) * p.d;
      const z = Math.sin(p.a) * p.d;
      const parts = [part({ kind: 'sphere', radius: p.r, color: p.color, roughness: 0.6, emissive: p.color, emissiveIntensity: 0.15 }, [x, p.y, z]), string(x, p.y, z, p.r)];
      if (p.ring) parts.push(part({ kind: 'torus', radius: p.r * 1.7, tube: 0.025, color: '#d8c79a' }, [x, p.y, z], [Math.PI / 2 - 0.35, 0, 0]));
      return parts;
    }),
  );
}

/* ---------- Atrium ---------- */

export function armillarySphere(): ShapeDef {
  return group(
    part({ kind: 'cylinder', radius: 0.12, height: 0.03, ...BRASS }, [0, 0.015, 0]),
    part({ kind: 'cylinder', radius: 0.02, height: 0.16, ...BRASS }, [0, 0.11, 0]),
    part({ kind: 'sphere', radius: 0.06, color: '#2f5f8a', roughness: 0.4 }, [0, 0.42, 0]),
    part({ kind: 'torus', radius: 0.24, tube: 0.008, ...BRASS }, [0, 0.42, 0]),
    part({ kind: 'torus', radius: 0.24, tube: 0.008, ...BRASS }, [0, 0.42, 0], [Math.PI / 2, 0, 0]),
    part({ kind: 'torus', radius: 0.24, tube: 0.008, ...BRASS }, [0, 0.42, 0], [0, Math.PI / 2, 0]),
    part({ kind: 'torus', radius: 0.27, tube: 0.012, ...BRASS }, [0, 0.42, 0], [Math.PI / 2 - 0.41, 0, 0]),
  );
}

export function bench(): ShapeDef {
  return group(
    part({ kind: 'box', size: [2.2, 0.08, 0.5], ...WOOD }, [0, 0.45, 0]),
    part({ kind: 'box', size: [0.08, 0.41, 0.44], ...BLACK }, [-0.95, 0.205, 0]),
    part({ kind: 'box', size: [0.08, 0.41, 0.44], ...BLACK }, [0.95, 0.205, 0]),
  );
}
```

### `src/content/rooms/museum/communication.ts`

```ts
import { radio, telephone } from '../../prefabs';
import { buildSection, exhibit, wallPainting } from './section';

/** West wing. Coordinates are wing coordinates (see section.ts). */
export const communication = buildSection({
  id: 'communication',
  name: 'Communication',
  sign: { title: 'COMMUNICATION', subtitle: 'Se parler, de loin' },
  placement: { origin: [-7, 0], turn: 1 },
  walls: '#8c4f3f',
  floor: '#6b5a48',
  accent: '#ffc39a',
  enterLine: 'enter_communication',
  objects: [
    ...exhibit({
      id: 'comm_phone',
      name: 'Téléphone à cadran',
      at: [-2.6, -3.5],
      item: telephone(),
      plaque: {
        title: 'Téléphone à cadran',
        subtitle: 'Bakélite · vers 1950',
        text: 'Pour joindre quelqu’un, il fallait faire tourner le cadran chiffre par chiffre, et attendre. Texte provisoire : remplacez-le par votre propre contenu.',
      },
      inspect: 'Le cadran est encore souple. Le combiné, étonnamment lourd.',
      interact: { label: 'Décrocher', actions: [{ type: 'narrate', line: 'phone_pickup' }] },
    }),
    {
      id: 'comm_tv',
      name: 'Vieux téléviseur',
      position: [3.4, 0, -4],
      rotation: [0, -Math.PI / 2, 0],
      collider: [0.55, 0.72],
      shape: { kind: 'tv', video: 'videos/tv.mp4', on: [{ type: 'flag', flag: 'tvOn' }], volume: 0.8 },
      interact: {
        label: 'Allumer',
        labelWhen: [{ when: [{ type: 'flag', flag: 'tvOn' }], label: 'Éteindre' }],
        actions: [
          { type: 'toggleFlag', flag: 'tvOn' },
          {
            type: 'if',
            when: [{ type: 'flag', flag: 'tvOn' }],
            then: [{ type: 'narrate', line: 'tv_on' }],
            else: [{ type: 'narrate', line: 'tv_off' }],
          },
        ],
      },
      inspect: { description: 'Un poste à tube cathodique, avec ses antennes en oreilles de lapin.' },
    },
    ...exhibit({
      id: 'comm_radio',
      name: 'Poste de radio',
      at: [-2.6, -8],
      item: radio(),
      plaque: {
        title: 'Poste de radio',
        subtitle: 'Bois et tissu · vers 1935',
        text: 'Des familles entières se réunissaient autour de ce meuble pour écouter le monde. Texte provisoire.',
      },
      inspect: 'Le tissu du haut-parleur est usé à l’endroit où l’on posait la main.',
      interact: { label: 'Tourner le bouton', actions: [{ type: 'narrate', line: 'radio_on' }] },
    }),
    wallPainting({
      id: 'comm_painting_letter',
      name: 'La Lettre',
      wall: 'left',
      along: -5.8,
      size: [1.1, 1.4],
      palette: ['#3b2a22', '#e8dcc0', '#a6452f', '#c9973f'],
      label: { title: 'La Lettre', artist: 'Anonyme', year: 'XVIIIe siècle' },
      inspect: 'Quelqu’un écrit. On ne saura jamais à qui.',
    }),
    wallPainting({
      id: 'comm_painting_signal',
      name: 'Le Signal',
      wall: 'right',
      along: -8.6,
      size: [1.3, 1.0],
      palette: ['#1f2b3a', '#e6b450', '#efe6d5', '#8c4f3f'],
      label: { title: 'Le Signal', artist: 'Atelier anonyme', year: '1912' },
      inspect: 'Des ondes, ou peut-être des vagues.',
    }),
    wallPainting({
      id: 'comm_painting_voices',
      name: 'Les Voix lointaines',
      wall: 'end',
      along: 0,
      y: 2,
      size: [2.6, 1.7],
      palette: ['#2a1d18', '#d98c5f', '#efe6d5', '#4f6d8a', '#c9973f'],
      label: { title: 'Les Voix lointaines', artist: 'Anonyme', year: '1968' },
      inspect: 'Une foule de visages, tous tournés vers quelqu’un qui n’est pas là.',
    }),
  ],
});
```

### `src/content/rooms/museum/index.ts`

```ts
import type { ObjectDef, RoomDef } from '../../../engine/types';
import { armillarySphere, bench } from '../../prefabs';
import { communication } from './communication';
import { knowledge } from './knowledge';
import { medicine } from './medicine';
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
  lights: [
    { kind: 'ambient', intensity: 0.6 },
    { kind: 'point', position: [0, HALL_HEIGHT - 0.3, 0], color: '#ffe6c4', intensity: 34 },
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
      ],
    },
  ],
};
```

### `src/content/rooms/museum/knowledge.ts`

```ts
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
```

### `src/content/rooms/museum/medicine.ts`

```ts
import { apothecaryShelf, heartModel, microscope } from '../../prefabs';
import { buildSection, exhibit, wallPainting } from './section';

/** East wing. Coordinates are wing coordinates (see section.ts). */
export const medicine = buildSection({
  id: 'medicine',
  name: 'Médecine',
  sign: { title: 'MÉDECINE', subtitle: 'Soigner le corps' },
  placement: { origin: [7, 0], turn: 3 },
  walls: '#5f8a84',
  floor: '#9a958a',
  accent: '#d8fff6',
  enterLine: 'enter_medicine',
  objects: [
    ...exhibit({
      id: 'med_microscope',
      name: 'Microscope',
      at: [-2.6, -3.5],
      item: microscope(),
      plaque: {
        title: 'Microscope',
        subtitle: 'Laiton et fonte · vers 1890',
        text: 'Grâce à lui, on découvrit que l’on n’était jamais vraiment seul : des milliards d’êtres minuscules nous accompagnent. Texte provisoire.',
      },
      inspect: 'La lentille est rayée. Le monde minuscule, lui, n’a pas changé.',
      interact: { label: 'Regarder', actions: [{ type: 'narrate', line: 'microscope_look' }] },
    }),
    ...exhibit({
      id: 'med_heart',
      name: 'Modèle du cœur',
      at: [2.6, -3.5],
      item: heartModel(),
      plaque: {
        title: 'Modèle du cœur',
        subtitle: 'Plâtre peint · XIXe siècle',
        text: 'Un modèle pédagogique utilisé pour enseigner l’anatomie aux étudiants. Texte provisoire.',
      },
      inspect: 'Les couleurs distinguent le sang qui arrive de celui qui repart.',
    }),
    {
      id: 'med_shelf',
      name: 'Armoire d’apothicaire',
      position: [0, 0, -11.75],
      collider: [1.6, 0.4],
      shape: apothecaryShelf(),
      inspect: { description: 'Des bocaux aux étiquettes effacées. Mieux vaut ne pas savoir ce qu’ils contenaient.' },
    },
    wallPainting({
      id: 'med_painting_study',
      name: 'Étude anatomique',
      wall: 'left',
      along: -7.5,
      size: [1.2, 1.5],
      palette: ['#e8dcc0', '#8c3d3d', '#5f8a84', '#3b2a22'],
      label: { title: 'Étude anatomique', artist: 'Anonyme', year: '1793' },
      inspect: 'Une main, dessinée avec une précision presque inquiétante.',
    }),
    wallPainting({
      id: 'med_painting_remedy',
      name: 'Le Remède',
      wall: 'right',
      along: -7.5,
      size: [1.4, 1.0],
      palette: ['#2f4a46', '#d8cfb8', '#a9773a', '#6f8f5a'],
      label: { title: 'Le Remède', artist: 'Atelier anonyme', year: '1902' },
      inspect: 'Une table couverte de fioles, et une fenêtre ouverte.',
    }),
  ],
});
```

### `src/content/rooms/museum/section.ts`

```ts
/**
 * Tools for writing a museum wing in its own coordinates.
 *
 * Wing frame: the entrance is the line z = 0 (the atrium side, behind you as you walk in),
 * the wing runs towards −Z down to z = −WING_DEPTH, from x = −WING_WIDTH/2 (left wall)
 * to x = +WING_WIDTH/2 (right wall). `buildSection` moves it into place in the hall.
 */
import { placeObject, placeLight, placeRect, type Placement } from '../../../engine/layout';
import type { Action, AreaDef, LightDef, ObjectDef, ShapeDef, Vec2, WallLabelDef } from '../../../engine/types';

export const WING_WIDTH = 10;
export const WING_DEPTH = 12;
export const HALL_HEIGHT = 4.5;

const HALF = WING_WIDTH / 2;

/* ---------- Object helpers (wing coordinates) ---------- */

export interface ExhibitOptions {
  id: string;
  name: string;
  /** Floor position [x, z]. */
  at: Vec2;
  /** Turn about the vertical axis; 0 = plaque faces the entrance. */
  facing?: number;
  item: ShapeDef;
  pedestal?: { width?: number; height?: number; color?: string };
  plaque: { title: string; subtitle?: string; text: string };
  /** Run when the plaque is read, before the panel opens (e.g. a narrator line). */
  onRead?: Action[];
  inspect: string;
  interact?: ObjectDef['interact'];
}

/** An item on a pedestal with an engraved plaque: two objects, the plinth and the item on top. */
export function exhibit(o: ExhibitOptions): ObjectDef[] {
  const width = o.pedestal?.width ?? 0.6;
  const height = o.pedestal?.height ?? 1;
  const rotation: [number, number, number] = [0, o.facing ?? 0, 0];
  return [
    {
      id: `${o.id}_socle`,
      name: `Plaque · ${o.plaque.title}`,
      position: [o.at[0], 0, o.at[1]],
      rotation,
      collider: [width + 0.1, width + 0.1],
      shape: { kind: 'pedestal', size: [width, height], color: o.pedestal?.color, plaque: { title: o.plaque.title, subtitle: o.plaque.subtitle } },
      interact: {
        label: 'Lire la plaque',
        actions: [...(o.onRead ?? []), { type: 'showPanel', panel: { title: o.plaque.title, subtitle: o.plaque.subtitle, text: o.plaque.text } }],
      },
    },
    {
      id: o.id,
      name: o.name,
      position: [o.at[0], height, o.at[1]],
      rotation,
      shape: o.item,
      inspect: { description: o.inspect },
      interact: o.interact,
    },
  ];
}

export interface WallPaintingOptions {
  id: string;
  name: string;
  wall: 'left' | 'right' | 'end';
  /** Position along the wall: z for side walls, x for the end wall. */
  along: number;
  /** Height of the painting's centre (default 1.75). */
  y?: number;
  size: Vec2;
  palette?: string[];
  image?: string;
  label: WallLabelDef;
  inspect: string;
}

export function wallPainting(o: WallPaintingOptions): ObjectDef {
  const y = o.y ?? 1.75;
  const place = {
    left: { position: [-HALF + 0.04, y, o.along], rotation: [0, Math.PI / 2, 0] },
    right: { position: [HALF - 0.04, y, o.along], rotation: [0, -Math.PI / 2, 0] },
    end: { position: [o.along, y, -WING_DEPTH + 0.04], rotation: [0, 0, 0] },
  }[o.wall] as Pick<ObjectDef, 'position' | 'rotation'>;
  return {
    id: o.id,
    name: o.name,
    ...place,
    shape: { kind: 'painting', size: o.size, palette: o.palette, image: o.image, label: o.label },
    inspect: { description: o.inspect },
  };
}

/* ---------- Section ---------- */

export interface SectionSpec {
  id: string;
  /** Shown on screen while inside. */
  name: string;
  /** Sign over the entrance. */
  sign: { title: string; subtitle?: string };
  placement: Placement;
  walls: string;
  floor: string;
  /** Colour of the wing's light. */
  accent: string;
  /** Brightness of the wing's light (default 26). */
  lightIntensity?: number;
  stars?: boolean;
  /** Narrator line spoken the first time the player walks in. */
  enterLine: string;
  /** Exhibits, in wing coordinates. */
  objects: ObjectDef[];
  /** Extra lights, in wing coordinates. */
  lights?: LightDef[];
}

export interface BuiltSection {
  area: AreaDef;
  objects: ObjectDef[];
  lights: LightDef[];
}

export function buildSection(spec: SectionSpec): BuiltSection {
  const { min, max } = placeRect([-HALF, -WING_DEPTH], [HALF, 0], spec.placement);
  // Beam across the entrance, carrying the section's sign on its atrium side.
  const entrance: ObjectDef[] = [
    {
      id: `${spec.id}_linteau`,
      name: 'Linteau',
      position: [0, HALL_HEIGHT - 0.45, 0],
      shape: { kind: 'box', size: [WING_WIDTH, 0.9, 0.3], color: spec.walls, roughness: 0.9 },
    },
    {
      id: `${spec.id}_enseigne`,
      name: spec.sign.title,
      position: [0, HALL_HEIGHT - 0.45, 0.17],
      shape: { kind: 'sign', size: [4.8, 0.72], text: spec.sign.title, subtitle: spec.sign.subtitle, color: '#f6ecd8', background: '#1b1714', glow: 0.45 },
    },
  ];
  const lights: LightDef[] = [
    { kind: 'point', position: [0, HALL_HEIGHT - 0.4, -WING_DEPTH / 2], color: spec.accent, intensity: spec.lightIntensity ?? 26 },
    ...(spec.lights ?? []),
  ];
  return {
    area: {
      id: spec.id,
      name: spec.name,
      min,
      max,
      walls: spec.walls,
      floor: spec.floor,
      stars: spec.stars,
      onEnter: [{ type: 'narrate', line: spec.enterLine }],
    },
    objects: [...entrance, ...spec.objects].map((o) => placeObject(o, spec.placement)),
    lights: lights.map((l) => placeLight(l, spec.placement)),
  };
}
```

### `src/content/rooms/museum/space.ts`

```ts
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
```

### `src/engine/actions.ts`

```ts
import { findObject, items } from '../content';
import { afterNarration, narrate } from './narration';
import { useGame, type GameState } from './store';
import type { Action, Condition, ObjectDef } from './types';

type ConditionState = Pick<GameState, 'flags' | 'inventory'>;

function holds(c: Condition, s: ConditionState): boolean {
  switch (c.type) {
    case 'flag':
      return !!s.flags[c.flag] === (c.equals ?? true);
    case 'hasItem':
      return s.inventory.includes(c.item);
    case 'not':
      return !holds(c.condition, s);
  }
}

/** True when every condition holds (or there are none). */
export function check(conditions: Condition[] | undefined, s: ConditionState = useGame.getState()): boolean {
  return !conditions || conditions.every((c) => holds(c, s));
}

export function runActions(actions: Action[]) {
  for (const action of actions) {
    const s = useGame.getState();
    switch (action.type) {
      case 'narrate':
        narrate(action.line);
        break;
      case 'setFlag':
        useGame.setState({ flags: { ...s.flags, [action.flag]: action.value ?? true } });
        break;
      case 'toggleFlag':
        useGame.setState({ flags: { ...s.flags, [action.flag]: !s.flags[action.flag] } });
        break;
      case 'giveItem':
        if (!s.inventory.includes(action.item)) {
          const name = items[action.item]?.name ?? action.item;
          useGame.setState({ inventory: [...s.inventory, action.item], toast: `${name} — ajouté à l'inventaire` });
        }
        break;
      case 'removeItem':
        useGame.setState({ inventory: s.inventory.filter((i) => i !== action.item) });
        break;
      case 'showPanel':
        s.openPanel(action.panel);
        break;
      case 'end':
        afterNarration(() => useGame.getState().end());
        break;
      case 'if':
        runActions(check(action.when) ? action.then : (action.else ?? []));
        break;
    }
  }
}

/** The interact label to show for an object in the current state. */
export function interactLabel(obj: ObjectDef, s: ConditionState = useGame.getState()): string | null {
  if (!obj.interact) return null;
  return obj.interact.labelWhen?.find((l) => check(l.when, s))?.label ?? obj.interact.label;
}

export function interactWith(objectId: string) {
  const s = useGame.getState();
  const obj = findObject(s.roomId, objectId);
  if (obj?.interact) runActions(obj.interact.actions);
}

export function inspect(objectId: string) {
  const s = useGame.getState();
  const obj = findObject(s.roomId, objectId);
  if (!obj?.inspect) return;
  s.openInspect(objectId);
  if (obj.inspect.onInspect) runActions(obj.inspect.onInspect);
}
```

### `src/engine/audio.ts`

```ts
import * as THREE from 'three';

let listener: THREE.AudioListener | null = null;
let noiseBuffer: AudioBuffer | null = null;

/**
 * The ear for 3D sound, attached to the player's camera. Created on first use, which
 * happens after a click or key press, so browsers let its AudioContext start.
 */
export function getListener(camera: THREE.Camera): THREE.AudioListener {
  if (!listener) listener = new THREE.AudioListener();
  if (listener.parent !== camera) camera.add(listener);
  return listener;
}

/** Two seconds of soft static, looped by a TV that has no video file yet. */
export function getNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const length = ctx.sampleRate * 2;
  noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  let smooth = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    smooth = 0.85 * smooth + 0.15 * white;
    data[i] = smooth * 1.6 + white * 0.12;
  }
  return noiseBuffer;
}
```

### `src/engine/collision.ts`

```ts
import { check } from './actions';
import type { GameState } from './store';
import type { RoomDef } from './types';
import { areaAt, getWalls } from './walls';

export interface Box {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const PLAYER_RADIUS = 0.35;

/**
 * Blocking boxes for the room in its current state: its walls (as zero-thickness boxes) plus
 * object footprints. Hidden objects and open doors drop out.
 */
export function roomColliders(room: RoomDef, s: Pick<GameState, 'flags' | 'inventory'>): Box[] {
  const boxes: Box[] = getWalls(room).map((w) =>
    w.axis === 'x'
      ? { minX: w.at, maxX: w.at, minZ: w.from, maxZ: w.to }
      : { minX: w.from, maxX: w.to, minZ: w.at, maxZ: w.at },
  );
  for (const obj of room.objects) {
    if (!obj.collider || !check(obj.visibleWhen, s)) continue;
    const state = obj.states?.find((st) => check(st.when, s));
    if (state?.noCollider) continue;
    const [x, , z] = state?.position ?? obj.position;
    const [w, d] = obj.collider;
    boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  }
  return boxes;
}

/** Would a player standing at (x, z) be outside the room or overlap a wall or a collider? */
export function blocked(x: number, z: number, room: RoomDef, boxes: Box[]): boolean {
  if (!areaAt(room, x, z)) return true;
  for (const b of boxes) {
    const dx = x - Math.max(b.minX, Math.min(x, b.maxX));
    const dz = z - Math.max(b.minZ, Math.min(z, b.maxZ));
    if (dx * dx + dz * dz < PLAYER_RADIUS * PLAYER_RADIUS) return true;
  }
  return false;
}
```

### `src/engine/layout.ts`

```ts
import * as THREE from 'three';
import type { LightDef, ObjectDef, TriggerDef, Vec2, Vec3 } from './types';

/** Quarter turns about the vertical axis, counter-clockwise seen from above (0 = no turn). */
export type Turn = 0 | 1 | 2 | 3;

/**
 * Where a block of content authored in its own local coordinates goes in the room:
 * local (0, 0) lands on `origin`, then everything is turned by `turn` quarter turns.
 * With turn 0, local −Z stays world −Z; with turn 1 it becomes −X; 2 → +Z; 3 → +X.
 */
export interface Placement {
  origin: Vec2;
  turn: Turn;
}

export function placePoint([x, z]: Vec2, p: Placement): Vec2 {
  const angle = (p.turn * Math.PI) / 2;
  const c = Math.round(Math.cos(angle));
  const s = Math.round(Math.sin(angle));
  return [p.origin[0] + x * c + z * s, p.origin[1] - x * s + z * c];
}

function placeVec3(v: Vec3, p: Placement): Vec3 {
  const [x, z] = placePoint([v[0], v[2]], p);
  return [x, v[1], z];
}

function placeRotation(r: Vec3 | undefined, p: Placement): Vec3 {
  const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (p.turn * Math.PI) / 2);
  const own = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r ?? [0, 0, 0])));
  const e = new THREE.Euler().setFromQuaternion(turn.multiply(own));
  return [e.x, e.y, e.z];
}

export function placeRect(min: Vec2, max: Vec2, p: Placement): { min: Vec2; max: Vec2 } {
  const a = placePoint(min, p);
  const b = placePoint(max, p);
  return {
    min: [Math.min(a[0], b[0]), Math.min(a[1], b[1])],
    max: [Math.max(a[0], b[0]), Math.max(a[1], b[1])],
  };
}

/** Colliders stay axis-aligned, so they are authored in local axes and swapped on odd turns. */
export function placeObject(o: ObjectDef, p: Placement): ObjectDef {
  return {
    ...o,
    position: placeVec3(o.position, p),
    rotation: placeRotation(o.rotation, p),
    collider: o.collider && (p.turn % 2 ? [o.collider[1], o.collider[0]] : o.collider),
    states: o.states?.map((st) => ({
      ...st,
      position: st.position && placeVec3(st.position, p),
      rotation: st.rotation && placeRotation(st.rotation, p),
    })),
  };
}

export function placeLight(l: LightDef, p: Placement): LightDef {
  return { ...l, position: l.position && placeVec3(l.position, p) };
}

export function placeTrigger(t: TriggerDef, p: Placement): TriggerDef {
  return { ...t, ...placeRect(t.min, t.max, p) };
}
```

### `src/engine/narration.ts`

```ts
import { narrationLines } from '../content';
import { useGame } from './store';

type QueueItem = { kind: 'line'; id: string } | { kind: 'call'; fn: () => void };

interface Current {
  audio?: HTMLAudioElement;
  timer?: number;
  timerStart: number;
  remaining: number;
}

const GAP_MS = 350;
const queue: QueueItem[] = [];
const missingAudio = new Set<string>();
let current: Current | null = null;
let paused = false;

const estimateMs = (text: string) => Math.max(2500, text.length * 65);

/** Queue a narrator line; lines play one after another. */
export function narrate(id: string) {
  queue.push({ kind: 'line', id });
  if (!current) next();
}

/** Run `fn` once everything queued so far has been spoken. */
export function afterNarration(fn: () => void) {
  if (!current && queue.length === 0) fn();
  else queue.push({ kind: 'call', fn });
}

export function clearNarration() {
  queue.length = 0;
  if (current) {
    current.audio?.pause();
    window.clearTimeout(current.timer);
  }
  current = null;
  paused = false;
  useGame.setState({ subtitle: null });
}

export function pauseNarration() {
  paused = true;
  if (!current) return;
  if (current.audio) current.audio.pause();
  else if (current.timer !== undefined) {
    window.clearTimeout(current.timer);
    current.timer = undefined;
    current.remaining -= performance.now() - current.timerStart;
  }
}

export function resumeNarration() {
  paused = false;
  if (!current) return;
  if (current.audio) current.audio.play().catch(() => {});
  else wait(current, Math.max(0, current.remaining));
}

export function setNarrationVolume(volume: number) {
  if (current?.audio) current.audio.volume = volume;
}

function wait(c: Current, ms: number) {
  c.remaining = ms;
  c.timerStart = performance.now();
  if (paused) return;
  c.timer = window.setTimeout(() => {
    if (current === c) next();
  }, ms);
}

function next() {
  current = null;
  const item = queue.shift();
  if (!item) {
    useGame.setState({ subtitle: null });
    return;
  }
  if (item.kind === 'call') {
    item.fn();
    // The callback may have cleared or restarted the queue.
    if (!current) next();
    return;
  }

  const line = narrationLines[item.id];
  if (!line) {
    console.warn(`[narration] ligne inconnue : "${item.id}"`);
    next();
    return;
  }

  useGame.setState({ subtitle: line.text });
  const c: Current = { timerStart: 0, remaining: 0 };
  current = c;

  const textOnly = () => {
    if (current !== c) return;
    c.audio = undefined;
    wait(c, (line.duration ? line.duration * 1000 : estimateMs(line.text)) + GAP_MS);
  };

  const src = import.meta.env.BASE_URL + (line.audio ?? `audio/${item.id}.mp3`);
  if (missingAudio.has(src)) {
    textOnly();
    return;
  }

  const audio = new Audio(src);
  audio.volume = useGame.getState().volume;
  c.audio = audio;
  let failed = false;
  const fail = () => {
    if (failed) return;
    failed = true;
    missingAudio.add(src);
    textOnly();
  };
  audio.addEventListener('error', fail);
  audio.addEventListener('ended', () => {
    if (current !== c) return;
    c.audio = undefined;
    wait(c, GAP_MS);
  });
  if (!paused) audio.play().catch(fail);
}
```

### `src/engine/player.ts`

```ts
import type { Object3D } from 'three';
import { getRoom, startRoomId } from '../content';

export interface Pose {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
}

/** Live player pose. Mutated every frame, so it lives outside React state. */
export const player: Pose = { x: 0, z: 0, yaw: 0, pitch: 0 };

export function placeAtSpawn(roomId: string) {
  const { spawn } = getRoom(roomId);
  player.x = spawn.position[0];
  player.z = spawn.position[1];
  player.yaw = spawn.yaw;
  player.pitch = 0;
}

placeAtSpawn(startRoomId);

/** Scene objects the player can point at, filled in by the scene components. */
export const registry = {
  objects: new Map<string, Object3D>(),
  floor: null as Object3D | null,
};
```

### `src/engine/pointerLock.ts`

```ts
let element: HTMLElement | null = null;

export function setLockElement(el: HTMLElement | null) {
  element = el;
}

export function isLocked() {
  return !!element && document.pointerLockElement === element;
}

/** Browsers may refuse (no user gesture, or too soon after Esc); the HUD then asks for a click. */
export function requestLock() {
  if (!element || isLocked()) return;
  try {
    const result = element.requestPointerLock() as unknown as Promise<void> | undefined;
    result?.catch?.(() => {});
  } catch {
    /* ignored: the HUD hint covers it */
  }
}

export function releaseLock() {
  if (document.pointerLockElement) document.exitPointerLock();
}
```

### `src/engine/store.ts`

```ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { startRoomId } from '../content';
import { clearNarration, pauseNarration, resumeNarration, setNarrationVolume } from './narration';
import { placeAtSpawn, player, type Pose } from './player';
import { releaseLock, requestLock } from './pointerLock';
import type { ControlMode, PanelDef, Phase } from './types';

export interface MoveTarget {
  x: number;
  z: number;
  /** Stop when this close to the target (used when walking up to an object). */
  stopAt: number;
}

export interface GameState {
  /* Saved to localStorage */
  mode: ControlMode;
  volume: number;
  hasSave: boolean;
  roomId: string;
  flags: Record<string, boolean>;
  inventory: string[];
  firedTriggers: string[];
  pose: Pose | null;

  /* Session only */
  phase: Phase;
  /** Incremented each time a game starts or resumes from the menu. */
  epoch: number;
  locked: boolean;
  /** Area of the room the player is standing in. */
  areaId: string | null;
  subtitle: string | null;
  panel: PanelDef | null;
  inspecting: string | null;
  hovered: string | null;
  menu: { objectId: string; x: number; y: number } | null;
  moveTarget: MoveTarget | null;
  toast: string | null;

  start: (fresh: boolean) => void;
  pause: () => void;
  resume: () => void;
  end: () => void;
  toMenu: () => void;
  setMode: (mode: ControlMode) => void;
  setVolume: (volume: number) => void;
  openPanel: (panel: PanelDef) => void;
  closePanel: () => void;
  openInspect: (objectId: string) => void;
  closeInspect: () => void;
}

const overlaysClosed = { panel: null, inspecting: null, menu: null, moveTarget: null, hovered: null, toast: null };

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      /** Keyboard mode owns the pointer only while the player is actually walking around. */
      const syncLock = () => {
        const s = get();
        if (s.phase === 'playing' && s.mode === 'keyboard' && !s.panel && !s.inspecting) requestLock();
        else releaseLock();
      };

      return {
        mode: 'keyboard',
        volume: 1,
        hasSave: false,
        roomId: startRoomId,
        flags: {},
        inventory: [],
        firedTriggers: [],
        pose: null,

        phase: 'menu',
        epoch: 0,
        locked: false,
        areaId: null,
        subtitle: null,
        ...overlaysClosed,

        start: (fresh) => {
          clearNarration();
          const saved = get().pose;
          if (fresh || !get().hasSave || !saved) {
            placeAtSpawn(startRoomId);
            set({ roomId: startRoomId, flags: {}, inventory: [], firedTriggers: [], pose: null });
          } else {
            Object.assign(player, saved);
          }
          set({ ...overlaysClosed, areaId: null, phase: 'playing', hasSave: true, epoch: get().epoch + 1 });
          syncLock();
        },

        pause: () => {
          if (get().phase !== 'playing') return;
          pauseNarration();
          set({ phase: 'paused', menu: null, hovered: null });
          syncLock();
        },

        resume: () => {
          if (get().phase !== 'paused') return;
          set({ phase: 'playing' });
          resumeNarration();
          syncLock();
        },

        end: () => {
          set({ ...overlaysClosed, phase: 'ended', hasSave: false, pose: null });
          syncLock();
        },

        toMenu: () => {
          clearNarration();
          set({ ...overlaysClosed, phase: 'menu' });
          syncLock();
        },

        setMode: (mode) => {
          set({ mode, moveTarget: null, menu: null, hovered: null });
          syncLock();
        },

        setVolume: (volume) => {
          set({ volume });
          setNarrationVolume(volume);
        },

        openPanel: (panel) => {
          set({ panel, menu: null, moveTarget: null });
          syncLock();
        },
        closePanel: () => {
          set({ panel: null });
          syncLock();
        },
        openInspect: (objectId) => {
          set({ inspecting: objectId, menu: null, moveTarget: null });
          syncLock();
        },
        closeInspect: () => {
          set({ inspecting: null });
          syncLock();
        },
      };
    },
    {
      name: 'nuit-dinfo26-save',
      // Bump when the world changes so much that old saves no longer make sense.
      // v2: the single room became the museum hall.
      version: 2,
      migrate: () => ({}) as GameState,
      partialize: (s) => ({
        mode: s.mode,
        volume: s.volume,
        hasSave: s.hasSave,
        roomId: s.roomId,
        flags: s.flags,
        inventory: s.inventory,
        firedTriggers: s.firedTriggers,
        pose: s.pose,
      }),
    },
  ),
);
```

### `src/engine/types.ts`

```ts
export type Vec3 = [number, number, number];
/** A point or size on the floor plane: [x, z]. */
export type Vec2 = [number, number];

export type ControlMode = 'keyboard' | 'click';
export type Phase = 'menu' | 'playing' | 'paused' | 'ended';

/* ---------- Conditions and actions ---------- */

export type Condition =
  /** True when the flag equals `equals` (default: true). Unset flags are false. */
  | { type: 'flag'; flag: string; equals?: boolean }
  | { type: 'hasItem'; item: string }
  | { type: 'not'; condition: Condition };

export type Action =
  /** Queue a narrator line (id from content/narration.ts). */
  | { type: 'narrate'; line: string }
  | { type: 'setFlag'; flag: string; value?: boolean }
  | { type: 'toggleFlag'; flag: string }
  | { type: 'giveItem'; item: string }
  | { type: 'removeItem'; item: string }
  | { type: 'showPanel'; panel: PanelDef }
  /** End the game once the narrator has finished speaking. */
  | { type: 'end' }
  | { type: 'if'; when: Condition[]; then: Action[]; else?: Action[] };

export interface PanelDef {
  title: string;
  subtitle?: string;
  text: string;
  /** Optional image path, relative to /public. */
  image?: string;
}

/* ---------- Shapes ---------- */

interface Surface {
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
}

export type ShapeDef =
  | ({ kind: 'box'; size: Vec3 } & Surface)
  | ({ kind: 'sphere'; radius: number } & Surface)
  | ({ kind: 'cylinder'; radius: number; height: number; radiusTop?: number } & Surface)
  /** Ring lying in the XY plane (around the Z axis). */
  | ({ kind: 'torus'; radius: number; tube: number } & Surface)
  /** Faceted lump, for stones and meteorites. */
  | ({ kind: 'rock'; radius: number } & Surface)
  /**
   * Flat panel with centred text, facing +Z (section titles, blackboards…).
   * `font`: 'serif' (default), 'sans' or 'chalk'. `glow` lifts it out of dim light (default 0.3).
   */
  | {
      kind: 'sign';
      size: Vec2;
      text: string;
      subtitle?: string;
      background?: string;
      color?: string;
      frame?: string;
      font?: 'serif' | 'sans' | 'chalk';
      glow?: number;
    }
  /** Flat framed picture facing +Z. Uses `image` if given, otherwise generated abstract art. */
  | { kind: 'painting'; size: Vec2; image?: string; palette?: string[]; frameColor?: string; label?: WallLabelDef }
  /**
   * Display plinth standing on the floor (origin at its base). `size` is [width, height], default [0.6, 1].
   * The plaque on its front shows a short engraved title; put the full text in an interact `showPanel`.
   */
  | { kind: 'pedestal'; size?: Vec2; color?: string; plaque?: { title: string; subtitle?: string } }
  /**
   * Old CRT television on legs (origin on the floor, screen facing +Z). It is on while every `on`
   * condition holds. `video` is an mp4 path relative to /public; without the file it shows static.
   * Sound comes from the set and fades with distance.
   */
  | { kind: 'tv'; video?: string; on?: Condition[]; volume?: number }
  /** A .glb/.gltf file path, relative to /public (e.g. "models/vase.glb"). */
  | { kind: 'model'; src: string; scale?: number }
  | { kind: 'group'; parts: { shape: ShapeDef; position?: Vec3; rotation?: Vec3 }[] };

/** Museum label hung beside a painting. */
export interface WallLabelDef {
  title: string;
  artist?: string;
  year?: string;
  /** Which side of the painting (default: right). */
  side?: 'left' | 'right';
}

/* ---------- Room content ---------- */

export interface ObjectDef {
  id: string;
  /** Name shown to the player. */
  name: string;
  position: Vec3;
  rotation?: Vec3;
  shape: ShapeDef;
  /** Object exists only while all conditions hold. */
  visibleWhen?: Condition[];
  /** Blocking footprint [width on X, depth on Z], centred on the object. */
  collider?: Vec2;
  /** Alternative poses: the first state whose conditions hold wins (e.g. an open door). */
  states?: { when: Condition[]; position?: Vec3; rotation?: Vec3; noCollider?: boolean }[];
  interact?: {
    label: string;
    /** Other labels, used when their conditions hold (e.g. "Éteindre" once a TV is on). */
    labelWhen?: { when: Condition[]; label: string }[];
    actions: Action[];
  };
  inspect?: { description: string; onInspect?: Action[] };
}

export interface TriggerDef {
  id: string;
  /** Floor rectangle corners: [x, z]. */
  min: Vec2;
  max: Vec2;
  /** Fire only the first time (default: true). */
  once?: boolean;
  when?: Condition[];
  actions: Action[];
}

export interface LightDef {
  kind: 'ambient' | 'point';
  position?: Vec3;
  color?: string;
  intensity: number;
  when?: Condition[];
}

/**
 * A rectangle of floor. A room is the union of its areas: walls are built around the outline,
 * with openings where two areas touch. Areas must not overlap.
 */
export interface AreaDef {
  id: string;
  /** Shown on screen while the player is inside. */
  name: string;
  /** Floor rectangle corners: [x, z]. */
  min: Vec2;
  max: Vec2;
  floor: string;
  walls: string;
  /** Overrides the room's ceiling colour. */
  ceiling?: string;
  /** Starry ceiling. */
  stars?: boolean;
  /** Runs the first time the player enters the area. */
  onEnter?: Action[];
}

export interface RoomDef {
  id: string;
  name: string;
  /** Ceiling height, in metres. */
  height: number;
  ceiling: string;
  areas: AreaDef[];
  spawn: { position: Vec2; yaw: number };
  lights: LightDef[];
  objects: ObjectDef[];
  triggers: TriggerDef[];
}

export interface NarrationLine {
  text: string;
  /** Audio path relative to /public. Defaults to "audio/<id>.mp3". */
  audio?: string;
  /** Seconds on screen when there is no audio file. Defaults to a length-based estimate. */
  duration?: number;
}

export interface ItemDef {
  name: string;
  description: string;
  color: string;
}
```

### `src/engine/walls.ts`

```ts
import type { AreaDef, RoomDef } from './types';

/** A straight piece of wall on an area's edge, facing into the area. */
export interface WallSegment {
  area: AreaDef;
  /** 'x': the wall lies on the line x = `at`; 'z': on z = `at`. */
  axis: 'x' | 'z';
  at: number;
  /** Extent along the other axis. */
  from: number;
  to: number;
  /** +1 if the wall faces the positive direction of its axis. */
  facing: 1 | -1;
}

type Edge = Omit<WallSegment, 'area'> & { opens: (b: AreaDef) => boolean };

/** Walls around the union of the room's areas: every area edge minus the parts shared with a neighbour. */
function buildWalls(room: RoomDef): WallSegment[] {
  const walls: WallSegment[] = [];
  for (const a of room.areas) {
    const [x0, z0] = a.min;
    const [x1, z1] = a.max;
    // `opens` is true when another area lies just outside this edge.
    const edges: Edge[] = [
      { axis: 'x', at: x0, from: z0, to: z1, facing: 1, opens: (b) => b.min[0] < x0 && b.max[0] >= x0 },
      { axis: 'x', at: x1, from: z0, to: z1, facing: -1, opens: (b) => b.min[0] <= x1 && b.max[0] > x1 },
      { axis: 'z', at: z0, from: x0, to: x1, facing: 1, opens: (b) => b.min[1] < z0 && b.max[1] >= z0 },
      { axis: 'z', at: z1, from: x0, to: x1, facing: -1, opens: (b) => b.min[1] <= z1 && b.max[1] > z1 },
    ];
    for (const { opens, ...edge } of edges) {
      let parts: [number, number][] = [[edge.from, edge.to]];
      for (const b of room.areas) {
        if (b === a || !opens(b)) continue;
        const [b0, b1] = edge.axis === 'x' ? [b.min[1], b.max[1]] : [b.min[0], b.max[0]];
        parts = parts.flatMap(([p0, p1]): [number, number][] => {
          const lo = Math.max(p0, b0);
          const hi = Math.min(p1, b1);
          if (lo >= hi) return [[p0, p1]];
          const kept: [number, number][] = [];
          if (lo - p0 > 1e-3) kept.push([p0, lo]);
          if (p1 - hi > 1e-3) kept.push([hi, p1]);
          return kept;
        });
      }
      for (const [from, to] of parts) walls.push({ ...edge, area: a, from, to });
    }
  }
  return walls;
}

const cache = new WeakMap<RoomDef, WallSegment[]>();

export function getWalls(room: RoomDef): WallSegment[] {
  let walls = cache.get(room);
  if (!walls) cache.set(room, (walls = buildWalls(room)));
  return walls;
}

export function areaAt(room: RoomDef, x: number, z: number): AreaDef | undefined {
  return room.areas.find((a) => x >= a.min[0] && x <= a.max[0] && z >= a.min[1] && z <= a.max[1]);
}
```

### `src/index.css`

```css
@import 'tailwindcss';

@theme {
  --color-ink: #0d0b09;
  --color-ivory: #efe6d5;
  --color-brass: #d9a45b;
  --color-dust: #9a8f7d;
  --font-display: 'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif;
}

html,
body,
#root {
  height: 100%;
  margin: 0;
  overflow: hidden;
  background: var(--color-ink);
  color: var(--color-ivory);
  font-family: system-ui, 'Segoe UI', sans-serif;
  user-select: none;
}

button {
  cursor: pointer;
}

button:focus-visible,
input:focus-visible {
  outline: 2px solid var(--color-brass);
  outline-offset: 2px;
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.rise {
  animation: rise 0.35s ease-out both;
}

@media (prefers-reduced-motion: reduce) {
  .rise {
    animation: none;
  }
}
```

### `src/main.tsx`

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

### `src/scene/Game.tsx`

```tsx
import { Canvas } from '@react-three/fiber';
import { getRoom } from '../content';
import { useGame } from '../engine/store';
import { Player } from './Player';
import { Room } from './Room';

export function Game() {
  const roomId = useGame((s) => s.roomId);
  const room = getRoom(roomId);
  return (
    <Canvas className="absolute inset-0" camera={{ fov: 70, near: 0.05, far: 100 }} dpr={[1, 2]}>
      <color attach="background" args={['#0d0b09']} />
      <Room key={room.id} room={room} />
      <Player room={room} />
    </Canvas>
  );
}
```

### `src/scene/InspectView.tsx`

```tsx
import { Bounds, Center, OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { findObject } from '../content';
import { useGame } from '../engine/store';
import { ShapeView } from './ShapeView';
import { InspectContext } from './shapes/inspectContext';

/** Close-up of one object over the dimmed game: drag to rotate, wheel to zoom. */
export function InspectView() {
  const roomId = useGame((s) => s.roomId);
  const inspecting = useGame((s) => s.inspecting);
  const close = useGame((s) => s.closeInspect);
  const obj = findObject(roomId, inspecting);
  if (!obj?.inspect) return null;

  return (
    <div className="absolute inset-0 z-30 bg-ink/70 backdrop-blur-md rise">
      <Canvas className="absolute inset-0 cursor-grab active:cursor-grabbing" camera={{ position: [0, 0.2, 3], fov: 40 }} dpr={[1, 2]}>
        <ambientLight intensity={1.1} />
        <directionalLight position={[2, 3, 4]} intensity={2.6} />
        <directionalLight position={[-3, -1, -2]} intensity={0.9} color="#ffd9a8" />
        <InspectContext.Provider value={true}>
          <Suspense fallback={null}>
            <Bounds fit clip margin={2.3}>
              <Center>
                <ShapeView shape={obj.shape} />
              </Center>
            </Bounds>
          </Suspense>
        </InspectContext.Provider>
        <OrbitControls makeDefault enablePan={false} />
      </Canvas>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-6 pb-10 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-brass">Inspection</p>
        <h2 className="font-display text-4xl">{obj.name}</h2>
        <p className="max-w-xl text-ivory/80">{obj.inspect.description}</p>
        <p className="mt-2 text-xs text-dust">Glisser pour tourner · Molette pour zoomer · Échap ou F pour fermer</p>
      </div>

      <button
        onClick={close}
        className="absolute right-6 top-6 border border-ivory/30 px-4 py-2 text-sm text-ivory/90 transition hover:border-brass hover:text-brass"
      >
        Fermer
      </button>
    </div>
  );
}
```

### `src/scene/Interactable.tsx`

```tsx
import { useFrame } from '@react-three/fiber';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { check } from '../engine/actions';
import { registry } from '../engine/player';
import { useGame } from '../engine/store';
import type { ObjectDef } from '../engine/types';
import { ShapeView } from './ShapeView';

const ZERO: [number, number, number] = [0, 0, 0];

/** One room object: shows its shape, eases between its states, and registers itself for pointing. */
export function Interactable({ obj }: { obj: ObjectDef }) {
  const ref = useRef<THREE.Group>(null);
  const visible = useGame((s) => check(obj.visibleWhen, s));
  const highlight = useGame((s) => s.hovered === obj.id);
  const stateIndex = useGame((s) => obj.states?.findIndex((st) => check(st.when, s)) ?? -1);

  const target = useMemo(() => {
    const state = stateIndex >= 0 ? obj.states![stateIndex] : undefined;
    return {
      position: new THREE.Vector3(...(state?.position ?? obj.position)),
      quaternion: new THREE.Quaternion().setFromEuler(new THREE.Euler(...(state?.rotation ?? obj.rotation ?? ZERO))),
    };
  }, [obj, stateIndex]);

  // Start directly in the current state (matters when loading a save).
  const initial = useRef(target);
  useLayoutEffect(() => {
    ref.current?.position.copy(initial.current.position);
    ref.current?.quaternion.copy(initial.current.quaternion);
  }, [visible]);

  useEffect(() => {
    const group = ref.current;
    if (!group || !(obj.interact || obj.inspect)) return;
    registry.objects.set(obj.id, group);
    return () => {
      registry.objects.delete(obj.id);
    };
  }, [obj, visible]);

  useFrame((_, delta) => {
    const group = ref.current;
    if (!group) return;
    const t = 1 - Math.exp(-6 * delta);
    group.position.lerp(target.position, t);
    group.quaternion.slerp(target.quaternion, t);
    initial.current = target;
  });

  if (!visible) return null;
  return (
    <group ref={ref} userData={{ objectId: obj.id }}>
      <Suspense fallback={null}>
        <ShapeView shape={obj.shape} highlight={highlight} />
      </Suspense>
    </group>
  );
}
```

### `src/scene/Player.tsx`

```tsx
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { check, inspect, interactWith, runActions } from '../engine/actions';
import { blocked, roomColliders, type Box } from '../engine/collision';
import { areaAt } from '../engine/walls';
import { player, registry } from '../engine/player';
import { isLocked, requestLock, setLockElement } from '../engine/pointerLock';
import { useGame } from '../engine/store';
import type { RoomDef } from '../engine/types';

const EYE_HEIGHT = 1.65;
const REACH = 3;
const WALK_SPEED = 3;
const RUN_SPEED = 5;
const GLIDE_SPEED = 2.8;
const MAX_PITCH = 1.45;
const DRAG_THRESHOLD = 5;

type Pick = { kind: 'object'; id: string; point: THREE.Vector3; distance: number } | { kind: 'floor'; point: THREE.Vector3 };

const canAct = () => {
  const s = useGame.getState();
  return s.phase === 'playing' && !s.panel && !s.inspecting;
};

const clampPitch = (p: number) => Math.max(-MAX_PITCH, Math.min(MAX_PITCH, p));

/** First-person camera plus both control schemes, trigger zones and position saving. */
export function Player({ room }: { room: RoomDef }) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const moveTarget = useGame((s) => s.moveTarget);
  const epoch = useGame((s) => s.epoch);

  const keys = useRef(new Set<string>());
  const pointer = useRef({ x: 0, y: 0, inside: false, down: false, moved: 0 });
  const activeTriggers = useRef(new Set<string>());
  const saveClock = useRef(0);
  const lastUnlock = useRef(0);
  const colliders = useRef<{ flags: unknown; boxes: Box[] } | null>(null);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);

  useEffect(() => {
    activeTriggers.current.clear();
    keys.current.clear();
  }, [epoch]);

  /** What is under the given screen point (in normalised device coordinates)? */
  const pick = (x: number, y: number, withFloor: boolean): Pick | null => {
    ndc.set(x, y);
    raycaster.setFromCamera(ndc, camera);
    const targets = [...registry.objects.values()];
    if (withFloor && registry.floor) targets.push(registry.floor);
    const hit = raycaster.intersectObjects(targets, true)[0];
    if (!hit) return null;
    if (hit.object.userData.isFloor) return { kind: 'floor', point: hit.point };
    for (let o: THREE.Object3D | null = hit.object; o; o = o.parent) {
      const id = o.userData.objectId as string | undefined;
      if (id) return { kind: 'object', id, point: hit.point, distance: hit.distance };
    }
    return null;
  };

  useEffect(() => {
    const el = gl.domElement;
    const ptr = pointer.current;
    setLockElement(el);
    camera.rotation.order = 'YXZ';

    const setPointer = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const s = useGame.getState();
      if (e.code === 'Escape') {
        if (s.inspecting) s.closeInspect();
        else if (s.panel) s.closePanel();
        else if (s.menu) useGame.setState({ menu: null });
        else if (s.phase === 'playing') s.pause();
        // Leaving pointer lock with Esc already paused the game; do not undo it at once.
        else if (s.phase === 'paused' && performance.now() - lastUnlock.current > 300) s.resume();
        return;
      }
      if (e.repeat) return;
      if (e.code === 'KeyE') {
        if (s.panel) s.closePanel();
        else if (canAct() && s.hovered) interactWith(s.hovered);
      } else if (e.code === 'KeyF') {
        if (s.inspecting) s.closeInspect();
        else if (canAct() && s.hovered) inspect(s.hovered);
      }
      keys.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => keys.current.delete(e.code);
    const onBlur = () => keys.current.clear();

    const onLockChange = () => {
      const locked = isLocked();
      const s = useGame.getState();
      useGame.setState({ locked });
      if (!locked) {
        lastUnlock.current = performance.now();
        keys.current.clear();
        if (s.mode === 'keyboard' && canAct()) s.pause();
      }
    };

    // Keyboard mode: mouse look while the pointer is locked.
    const onMouseMove = (e: MouseEvent) => {
      if (!isLocked() || !canAct()) return;
      player.yaw -= e.movementX * 0.0022;
      player.pitch = clampPitch(player.pitch - e.movementY * 0.0022);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const s = useGame.getState();
      if (s.mode === 'keyboard') {
        if (!canAct()) return;
        if (!isLocked()) requestLock();
        else if (s.hovered) interactWith(s.hovered);
        return;
      }
      if (s.menu) useGame.setState({ menu: null });
      ptr.down = true;
      ptr.moved = 0;
      el.setPointerCapture(e.pointerId);
    };

    // Click mode: drag to look around.
    const onPointerMove = (e: PointerEvent) => {
      setPointer(e);
      ptr.inside = true;
      if (!ptr.down || useGame.getState().mode !== 'click' || !canAct()) return;
      ptr.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
      if (ptr.moved > DRAG_THRESHOLD) {
        player.yaw += e.movementX * 0.004;
        player.pitch = clampPitch(player.pitch + e.movementY * 0.004);
      }
    };

    // Click mode: a press without a drag is a click on the floor or on an object.
    const onPointerUp = (e: PointerEvent) => {
      if (!ptr.down) return;
      ptr.down = false;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      if (ptr.moved > DRAG_THRESHOLD || useGame.getState().mode !== 'click' || !canAct()) return;
      setPointer(e);
      const hit = pick(ptr.x, ptr.y, true);
      if (!hit) return;
      if (hit.kind === 'floor') {
        // Clicks next to a wall still work: the glide stops where the wall blocks it.
        useGame.setState({ moveTarget: { x: hit.point.x, z: hit.point.z, stopAt: 0.05 } });
      } else if (Math.hypot(hit.point.x - player.x, hit.point.z - player.z) <= REACH) {
        useGame.setState({ menu: { objectId: hit.id, x: e.clientX, y: e.clientY }, moveTarget: null });
      } else {
        // Too far to reach: walk up to it first.
        useGame.setState({ moveTarget: { x: hit.point.x, z: hit.point.z, stopAt: REACH * 0.6 } });
      }
    };
    const onPointerLeave = () => {
      ptr.inside = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('pointerlockchange', onLockChange);
    document.addEventListener('mousemove', onMouseMove);
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointerleave', onPointerLeave);
    return () => {
      setLockElement(null);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('mousemove', onMouseMove);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointerleave', onPointerLeave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, camera, room]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const s = useGame.getState();
    const acting = canAct();

    if (colliders.current?.flags !== s.flags) {
      colliders.current = { flags: s.flags, boxes: roomColliders(room, s) };
    }
    const boxes = colliders.current.boxes;

    /* ----- Movement ----- */
    if (acting && s.mode === 'keyboard') {
      const k = keys.current;
      const forward = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
      const strafe = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
      if (forward || strafe) {
        const speed = (k.has('ShiftLeft') || k.has('ShiftRight') ? RUN_SPEED : WALK_SPEED) / Math.hypot(forward, strafe);
        const sin = Math.sin(player.yaw);
        const cos = Math.cos(player.yaw);
        const dx = (-sin * forward + cos * strafe) * speed * dt;
        const dz = (-cos * forward - sin * strafe) * speed * dt;
        // Axis by axis, so the player slides along walls instead of sticking.
        if (!blocked(player.x + dx, player.z, room, boxes)) player.x += dx;
        if (!blocked(player.x, player.z + dz, room, boxes)) player.z += dz;
      }
    } else if (acting && s.mode === 'click' && s.moveTarget) {
      const t = s.moveTarget;
      const dx = t.x - player.x;
      const dz = t.z - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= t.stopAt) {
        useGame.setState({ moveTarget: null });
      } else {
        const step = Math.min(GLIDE_SPEED * dt, dist);
        const nx = player.x + (dx / dist) * step;
        const nz = player.z + (dz / dist) * step;
        // Straight-line glide: stop at the first obstacle.
        if (blocked(nx, nz, room, boxes)) useGame.setState({ moveTarget: null });
        else {
          player.x = nx;
          player.z = nz;
        }
      }
    }

    camera.position.set(player.x, EYE_HEIGHT, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0);

    /* ----- What is the player pointing at? ----- */
    let hovered: string | null = null;
    if (acting && !s.menu) {
      if (s.mode === 'keyboard') {
        if (s.locked) {
          const hit = pick(0, 0, false);
          if (hit?.kind === 'object' && hit.distance <= REACH) hovered = hit.id;
        }
      } else if (pointer.current.inside && !(pointer.current.down && pointer.current.moved > DRAG_THRESHOLD)) {
        const hit = pick(pointer.current.x, pointer.current.y, false);
        if (hit?.kind === 'object') hovered = hit.id;
      }
    } else if (s.menu) {
      hovered = s.menu.objectId;
    }
    if (hovered !== s.hovered) useGame.setState({ hovered });
    const cursor = s.mode === 'click' && s.phase === 'playing' ? (hovered ? 'pointer' : 'grab') : 'default';
    if (gl.domElement.style.cursor !== cursor) gl.domElement.style.cursor = cursor;

    if (s.phase !== 'playing') return;

    /* ----- Current area: on-screen name, and its narration on first entry ----- */
    const area = areaAt(room, player.x, player.z);
    if ((area?.id ?? null) !== s.areaId) {
      useGame.setState({ areaId: area?.id ?? null });
      const key = `area:${area?.id}`;
      const fired = useGame.getState().firedTriggers;
      if (area?.onEnter && !fired.includes(key)) {
        useGame.setState({ firedTriggers: [...fired, key] });
        runActions(area.onEnter);
      }
    }

    /* ----- Trigger zones (fire when the player enters) ----- */
    for (const trigger of room.triggers) {
      const inside =
        player.x >= trigger.min[0] && player.x <= trigger.max[0] && player.z >= trigger.min[1] && player.z <= trigger.max[1];
      const active = inside && check(trigger.when, s);
      const wasActive = activeTriggers.current.has(trigger.id);
      if (active && !wasActive) {
        activeTriggers.current.add(trigger.id);
        const once = trigger.once ?? true;
        const fired = useGame.getState().firedTriggers;
        if (once && fired.includes(trigger.id)) continue;
        if (once) useGame.setState({ firedTriggers: [...fired, trigger.id] });
        runActions(trigger.actions);
      } else if (!active && wasActive) {
        activeTriggers.current.delete(trigger.id);
      }
    }

    /* ----- Save the position once a second ----- */
    saveClock.current += dt;
    if (saveClock.current >= 1 && useGame.getState().phase === 'playing') {
      saveClock.current = 0;
      const p = useGame.getState().pose;
      if (!p || p.x !== player.x || p.z !== player.z || p.yaw !== player.yaw || p.pitch !== player.pitch) {
        useGame.setState({ pose: { ...player } });
      }
    }
  });

  return moveTarget ? (
    <mesh position={[moveTarget.x, 0.02, moveTarget.z]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.16, 0.24, 40]} />
      <meshBasicMaterial color="#d9a45b" transparent opacity={0.9} />
    </mesh>
  ) : null;
}
```

### `src/scene/Room.tsx`

```tsx
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { check } from '../engine/actions';
import { registry } from '../engine/player';
import { useGame } from '../engine/store';
import type { AreaDef, LightDef, RoomDef } from '../engine/types';
import { getWalls, type WallSegment } from '../engine/walls';
import { Interactable } from './Interactable';

/** Two-tone tiles: flat colour alone gives no sense of motion when walking. */
function useTileTexture(color: string, repeatX: number, repeatZ: number) {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const base = new THREE.Color(color);
    const dark = base.clone().multiplyScalar(0.82);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = `#${((i + j) % 2 ? dark : base).getHexString()}`;
        ctx.fillRect(i * 64, j * 64, 64, 64);
      }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatZ);
    texture.anisotropy = 8;
    return texture;
  }, [color, repeatX, repeatZ]);
}

/** White dots on black, used as an emissive map so the stars glow on a dark ceiling. */
function useStarTexture(repeatX: number, repeatZ: number) {
  return useMemo(() => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 260; i++) {
      const r = Math.random() < 0.08 ? 1.8 : Math.random() * 1.1 + 0.4;
      ctx.globalAlpha = 0.4 + Math.random() * 0.6;
      ctx.fillStyle = Math.random() < 0.15 ? '#ffd9a8' : '#ffffff';
      ctx.beginPath();
      ctx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatZ);
    return texture;
  }, [repeatX, repeatZ]);
}

function Light({ light }: { light: LightDef }) {
  const on = useGame((s) => check(light.when, s));
  if (!on) return null;
  return light.kind === 'ambient' ? (
    <ambientLight color={light.color ?? '#ffffff'} intensity={light.intensity} />
  ) : (
    <pointLight position={light.position} color={light.color ?? '#ffffff'} intensity={light.intensity} decay={2} />
  );
}

const areaSize = (a: AreaDef) => [a.max[0] - a.min[0], a.max[1] - a.min[1]] as const;
const areaCentre = (a: AreaDef) => [(a.min[0] + a.max[0]) / 2, (a.min[1] + a.max[1]) / 2] as const;

function Floor({ area }: { area: AreaDef }) {
  const [w, d] = areaSize(area);
  const [cx, cz] = areaCentre(area);
  const tiles = useTileTexture(area.floor, w / 2, d / 2);
  return (
    <mesh position={[cx, 0, cz]} rotation={[-Math.PI / 2, 0, 0]} userData={{ isFloor: true }}>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial map={tiles} roughness={0.85} />
    </mesh>
  );
}

function StarCeiling({ w, d }: { w: number; d: number }) {
  const stars = useStarTexture(w / 6, d / 6);
  return <meshStandardMaterial color="#0a0f22" emissive="#ffffff" emissiveMap={stars} emissiveIntensity={1.4} roughness={1} />;
}

function Ceiling({ area, room }: { area: AreaDef; room: RoomDef }) {
  const [w, d] = areaSize(area);
  const [cx, cz] = areaCentre(area);
  return (
    <mesh position={[cx, room.height, cz]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[w, d]} />
      {area.stars ? <StarCeiling w={w} d={d} /> : <meshStandardMaterial color={area.ceiling ?? room.ceiling} roughness={1} />}
    </mesh>
  );
}

function Wall({ wall, height }: { wall: WallSegment; height: number }) {
  const length = wall.to - wall.from;
  const mid = (wall.from + wall.to) / 2;
  const position: [number, number, number] = wall.axis === 'x' ? [wall.at, height / 2, mid] : [mid, height / 2, wall.at];
  const rotationY = wall.axis === 'x' ? (wall.facing > 0 ? Math.PI / 2 : -Math.PI / 2) : wall.facing > 0 ? 0 : Math.PI;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh>
        <planeGeometry args={[length, height]} />
        <meshStandardMaterial color={wall.area.walls} roughness={0.95} />
      </mesh>
      {/* Skirting board */}
      <mesh position={[0, -height / 2 + 0.06, 0.006]}>
        <planeGeometry args={[length, 0.12]} />
        <meshStandardMaterial color="#1f1a15" roughness={0.7} />
      </mesh>
    </group>
  );
}

export function Room({ room }: { room: RoomDef }) {
  const floor = useRef<THREE.Group>(null);
  const walls = useMemo(() => getWalls(room), [room]);

  useEffect(() => {
    registry.floor = floor.current;
    return () => {
      registry.floor = null;
    };
  }, []);

  return (
    <group>
      {room.lights.map((light, i) => (
        <Light key={i} light={light} />
      ))}

      <group ref={floor}>
        {room.areas.map((area) => (
          <Floor key={area.id} area={area} />
        ))}
      </group>
      {room.areas.map((area) => (
        <Ceiling key={area.id} area={area} room={room} />
      ))}
      {walls.map((wall, i) => (
        <Wall key={i} wall={wall} height={room.height} />
      ))}

      {room.objects.map((obj) => (
        <Interactable key={obj.id} obj={obj} />
      ))}
    </group>
  );
}
```

### `src/scene/shapes/inspectContext.ts`

```ts
import { createContext } from 'react';

/** True inside the inspect close-up, where shapes must not play sound or light the room. */
export const InspectContext = createContext(false);
```

### `src/scene/shapes/OldTv.tsx`

```tsx
import { useFrame, useThree } from '@react-three/fiber';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { check } from '../../engine/actions';
import { getListener, getNoiseBuffer } from '../../engine/audio';
import { useGame } from '../../engine/store';
import type { ShapeDef } from '../../engine/types';
import { InspectContext } from './inspectContext';
import { SurfaceMaterial } from './Surface';

type TvShape = Extract<ShapeDef, { kind: 'tv' }>;
type Status = 'none' | 'loading' | 'ok' | 'missing';

/* ---------- Dimensions (metres; origin on the floor, screen facing +Z) ---------- */
const LEG_H = 0.42;
const BODY: [number, number, number] = [0.66, 0.52, 0.48];
const BODY_Y = LEG_H + BODY[1] / 2;
const FRONT = BODY[2] / 2;
const SCREEN = { x: -0.07, y: BODY_Y, w: 0.42, h: 0.315 };
const WOOD = '#6b4528';

/* ---------- One <video> per file, shared by the room and the inspect view ---------- */
interface VideoEntry {
  video: HTMLVideoElement;
  texture: THREE.VideoTexture;
  status: Status;
  source?: MediaElementAudioSourceNode;
}
const videos = new Map<string, VideoEntry>();

function getVideo(src: string): VideoEntry {
  const existing = videos.get(src);
  if (existing) return existing;
  const video = document.createElement('video');
  video.crossOrigin = 'anonymous';
  video.loop = true;
  video.playsInline = true;
  video.preload = 'auto';
  const texture = new THREE.VideoTexture(video);
  texture.colorSpace = THREE.SRGBColorSpace;
  const entry: VideoEntry = { video, texture, status: 'loading' };
  video.addEventListener('loadeddata', () => (entry.status = 'ok'));
  video.addEventListener('error', () => (entry.status = 'missing'));
  video.src = import.meta.env.BASE_URL + src;
  video.load();
  videos.set(src, entry);
  return entry;
}

/** A media element can be routed into Web Audio only once, so the node is kept with the video. */
function mediaSource(entry: VideoEntry, ctx: AudioContext) {
  entry.source ??= ctx.createMediaElementSource(entry.video);
  return entry.source;
}

function useVideoStatus(entry: VideoEntry | null): Status {
  const [status, setStatus] = useState<Status>(entry?.status ?? 'none');
  useEffect(() => {
    if (!entry) return setStatus('none');
    const update = () => setStatus(entry.status);
    update();
    entry.video.addEventListener('loadeddata', update);
    entry.video.addEventListener('error', update);
    return () => {
      entry.video.removeEventListener('loadeddata', update);
      entry.video.removeEventListener('error', update);
    };
  }, [entry]);
  return status;
}

/* ---------- Static shown when the TV is on but has no video yet ---------- */
let noise: { texture: THREE.CanvasTexture; ctx: CanvasRenderingContext2D; image: ImageData; last: number } | null = null;

function getNoise() {
  if (noise) return noise;
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 120;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  noise = { texture, ctx, image: ctx.createImageData(160, 120), last: -1 };
  return noise;
}

function updateNoise(time: number) {
  const n = getNoise();
  if (time - n.last < 1 / 30) return;
  n.last = time;
  const { data, width, height } = n.image;
  const band = (time * 40) % height;
  for (let y = 0; y < height; y++) {
    const boost = Math.abs(y - band) < 6 ? 50 : 0;
    for (let x = 0; x < width; x++) {
      const v = Math.min(255, Math.random() * 200 + 25 + boost);
      const i = (y * width + x) * 4;
      data[i] = v * 0.92;
      data[i + 1] = v;
      data[i + 2] = v * 1.05;
      data[i + 3] = 255;
    }
  }
  n.ctx.putImageData(n.image, 0, 0);
  n.texture.needsUpdate = true;
}

/* ---------- The TV ---------- */
export function OldTv({ shape, highlight }: { shape: TvShape; highlight?: boolean }) {
  const inInspect = useContext(InspectContext);
  const on = useGame((s) => check(shape.on, s));
  const running = useGame((s) => s.phase === 'playing');
  const camera = useThree((s) => s.camera);
  const entry = useMemo(() => (shape.video ? getVideo(shape.video) : null), [shape.video]);
  const status = useVideoStatus(entry);
  const speaker = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const volume = shape.volume ?? 0.8;
  const showVideo = on && status === 'ok' && !!entry;

  // Picture and sound in the room. The sound is positional: it comes from the set
  // and gets louder as the player walks closer.
  useEffect(() => {
    const group = speaker.current;
    if (inInspect || !on || !running || status === 'loading' || !group) return;
    const listener = getListener(camera);
    void listener.context.resume();
    const audio = new THREE.PositionalAudio(listener);
    audio.setDistanceModel('inverse');
    audio.setRefDistance(1.2);
    audio.setRolloffFactor(1.6);
    group.add(audio);

    let stop: () => void;
    if (status === 'ok' && entry) {
      audio.setNodeSource(mediaSource(entry, listener.context) as unknown as AudioBufferSourceNode);
      audio.setVolume(volume);
      entry.video.play().catch(() => {});
      stop = () => {
        entry.video.pause();
        audio.disconnect();
      };
    } else {
      audio.setBuffer(getNoiseBuffer(listener.context));
      audio.setLoop(true);
      audio.setVolume(volume * 0.2);
      audio.play();
      stop = () => audio.stop();
    }
    return () => {
      stop();
      audio.gain.disconnect();
      group.remove(audio);
    };
  }, [inInspect, on, running, status, entry, camera, volume]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (on && !showVideo) updateNoise(t);
    if (light.current) light.current.intensity = on ? 1.6 + Math.sin(t * 23) * 0.15 + Math.sin(t * 7.3) * 0.1 : 0;
  });

  const screenMap = on ? (showVideo ? entry!.texture : getNoise().texture) : null;
  const leg = (x: number, z: number) => (
    <mesh key={`${x}${z}`} position={[x, LEG_H / 2, z]} rotation={[z > 0 ? 0.08 : -0.08, 0, x > 0 ? -0.08 : 0.08]}>
      <cylinderGeometry args={[0.014, 0.018, LEG_H, 10]} />
      <SurfaceMaterial color="#2a2420" metalness={0.5} roughness={0.4} highlight={highlight} />
    </mesh>
  );
  const rod = (tilt: number) => {
    const length = 0.45;
    const dir: [number, number] = [-Math.sin(tilt), Math.cos(tilt)];
    const base = BODY_Y + BODY[1] / 2 + 0.02;
    return (
      <group key={tilt}>
        <mesh position={[(dir[0] * length) / 2, base + (dir[1] * length) / 2, -0.06]} rotation={[0, 0, tilt]}>
          <cylinderGeometry args={[0.004, 0.006, length, 6]} />
          <SurfaceMaterial color="#b9b3a8" metalness={0.8} roughness={0.3} highlight={highlight} />
        </mesh>
        <mesh position={[dir[0] * length, base + dir[1] * length, -0.06]}>
          <sphereGeometry args={[0.012, 10, 8]} />
          <SurfaceMaterial color="#b9b3a8" metalness={0.8} roughness={0.3} highlight={highlight} />
        </mesh>
      </group>
    );
  };

  return (
    <group>
      {[-0.27, 0.27].flatMap((x) => [-0.17, 0.17].map((z) => leg(x, z)))}

      <mesh position={[0, BODY_Y, 0]}>
        <boxGeometry args={BODY} />
        <SurfaceMaterial color={WOOD} roughness={0.55} highlight={highlight} />
      </mesh>

      {/* Bezel and screen */}
      <mesh position={[SCREEN.x, SCREEN.y, FRONT + 0.01]}>
        <boxGeometry args={[SCREEN.w + 0.08, SCREEN.h + 0.08, 0.02]} />
        <SurfaceMaterial color="#2a2420" roughness={0.5} highlight={highlight} />
      </mesh>
      <mesh position={[SCREEN.x, SCREEN.y, FRONT + 0.0215]}>
        <planeGeometry args={[SCREEN.w, SCREEN.h]} />
        {screenMap ? (
          <meshBasicMaterial key={showVideo ? 'video' : 'static'} map={screenMap} toneMapped={false} />
        ) : (
          <meshStandardMaterial key="off" color="#1b2420" roughness={0.12} metalness={0.25} />
        )}
      </mesh>

      {/* Control panel: two knobs and a speaker grille */}
      {[0.78, 0.67].map((y) => (
        <mesh key={y} position={[0.255, y, FRONT + 0.015]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.028, 0.03, 0.03, 20]} />
          <SurfaceMaterial color="#cbbd9f" roughness={0.4} highlight={highlight} />
        </mesh>
      ))}
      <mesh position={[0.255, 0.53, FRONT + 0.003]}>
        <boxGeometry args={[0.1, 0.1, 0.006]} />
        <meshStandardMaterial color="#3a2f25" roughness={1} />
      </mesh>

      {/* Rabbit-ear antenna */}
      <mesh position={[0, BODY_Y + BODY[1] / 2 + 0.015, -0.06]}>
        <sphereGeometry args={[0.035, 16, 10]} />
        <SurfaceMaterial color="#2a2420" roughness={0.4} highlight={highlight} />
      </mesh>
      {rod(0.5)}
      {rod(-0.55)}

      <group ref={speaker} position={[SCREEN.x, SCREEN.y, FRONT]} />
      {!inInspect && (
        <pointLight ref={light} position={[SCREEN.x, SCREEN.y, FRONT + 0.4]} color="#a9c8ff" intensity={0} distance={4} decay={2} />
      )}
    </group>
  );
}
```

### `src/scene/shapes/Pedestal.tsx`

```tsx
import { useMemo } from 'react';
import type { ShapeDef } from '../../engine/types';
import { SurfaceMaterial } from './Surface';
import { makeTextTexture, type TextLine } from './textTexture';

type PedestalShape = Extract<ShapeDef, { kind: 'pedestal' }>;

/** Display plinth standing on the floor, with an optional engraved brass plaque on its front (+Z). */
export function Pedestal({ shape, highlight }: { shape: PedestalShape; highlight?: boolean }) {
  const [w, h] = shape.size ?? [0.6, 1];
  const color = shape.color ?? '#d8d2c6';
  const plaqueW = w * 0.72;
  const plaqueH = w * 0.3;

  const texture = useMemo(() => {
    if (!shape.plaque) return null;
    const lines: TextLine[] = [{ text: shape.plaque.title, size: 64, weight: 600, color: '#3a270e', gap: 6 }];
    if (shape.plaque.subtitle) lines.push({ text: shape.plaque.subtitle, size: 36, style: 'italic', color: '#4a3415' });
    return makeTextTexture({
      width: 600,
      height: Math.round((600 * plaqueH) / plaqueW),
      background: ['#e6bd72', '#a47431'],
      padding: 28,
      align: 'center',
      valign: 'middle',
      engraved: true,
      lines,
    });
  }, [shape.plaque, plaqueW, plaqueH]);

  return (
    <group>
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[w + 0.08, 0.08, w + 0.08]} />
        <SurfaceMaterial color={color} roughness={0.85} highlight={highlight} />
      </mesh>
      <mesh position={[0, (h - 0.06) / 2, 0]}>
        <boxGeometry args={[w, h - 0.06, w]} />
        <SurfaceMaterial color={color} roughness={0.9} highlight={highlight} />
      </mesh>
      <mesh position={[0, h - 0.03, 0]}>
        <boxGeometry args={[w + 0.06, 0.06, w + 0.06]} />
        <SurfaceMaterial color={color} roughness={0.85} highlight={highlight} />
      </mesh>
      {texture && (
        <group position={[0, h * 0.68, w / 2 + 0.004]}>
          <mesh>
            <boxGeometry args={[plaqueW + 0.012, plaqueH + 0.012, 0.006]} />
            <meshStandardMaterial color="#6e4b1c" metalness={0.4} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.0035]}>
            <planeGeometry args={[plaqueW, plaqueH]} />
            <meshStandardMaterial map={texture} metalness={0.25} roughness={0.35} />
          </mesh>
        </group>
      )}
    </group>
  );
}
```

### `src/scene/shapes/Sign.tsx`

```tsx
import { useMemo } from 'react';
import type { ShapeDef } from '../../engine/types';
import { makeTextTexture, type TextLine } from './textTexture';

type SignShape = Extract<ShapeDef, { kind: 'sign' }>;

/** Framed text panel facing +Z. The text is centred and sized from the panel's height. */
export function Sign({ shape }: { shape: SignShape }) {
  const [w, h] = shape.size;
  const texture = useMemo(() => {
    const width = 1024;
    const height = Math.round((width * h) / w);
    const color = shape.color ?? '#f3ead8';
    const lines: TextLine[] = [
      {
        text: shape.text,
        size: Math.round(height * (shape.subtitle ? 0.34 : 0.46)),
        weight: shape.font === 'chalk' ? 400 : 600,
        color,
        family: shape.font,
        gap: Math.round(height * 0.05),
        fit: true,
      },
    ];
    if (shape.subtitle) {
      lines.push({ text: shape.subtitle, size: Math.round(height * 0.17), style: 'italic', color, family: shape.font, fit: true });
    }
    return makeTextTexture({
      width,
      height,
      background: shape.background ?? '#1d1a17',
      padding: Math.round(height * 0.08),
      align: 'center',
      valign: 'middle',
      lines,
    });
  }, [shape.text, shape.subtitle, shape.background, shape.color, shape.font, w, h]);

  return (
    <group>
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[w + 0.08, h + 0.08, 0.04]} />
        <meshStandardMaterial color={shape.frame ?? '#2a241d'} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial
          map={texture}
          emissiveMap={texture}
          emissive="#ffffff"
          emissiveIntensity={shape.glow ?? 0.3}
          roughness={0.8}
        />
      </mesh>
    </group>
  );
}
```

### `src/scene/shapes/Surface.tsx`

```tsx
export const HIGHLIGHT = '#ffb347';

export interface SurfaceProps {
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  highlight?: boolean;
  /** Faceted shading, for rocks. */
  flat?: boolean;
}

/** Standard material with the hover highlight used by every interactive object. */
export function SurfaceMaterial({ color, emissive, emissiveIntensity, roughness, metalness, highlight, flat }: SurfaceProps) {
  return (
    <meshStandardMaterial
      flatShading={flat}
      color={color}
      roughness={roughness ?? 0.8}
      metalness={metalness ?? 0}
      emissive={highlight ? HIGHLIGHT : (emissive ?? '#000000')}
      emissiveIntensity={highlight ? 0.45 : emissive ? (emissiveIntensity ?? 1) : 0}
    />
  );
}
```

### `src/scene/shapes/textTexture.ts`

```ts
import * as THREE from 'three';

const FAMILIES = {
  serif: "'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif",
  sans: "'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
  chalk: "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive",
};

export interface TextLine {
  text: string;
  /** Font size in canvas pixels. */
  size: number;
  style?: 'italic' | 'normal';
  weight?: number;
  color?: string;
  family?: keyof typeof FAMILIES;
  /** Keep the line on one row, shrinking the font until it fits, instead of wrapping. */
  fit?: boolean;
  /** Extra space after this line, in canvas pixels. */
  gap?: number;
}

export interface TextCard {
  width: number;
  height: number;
  /** A colour, or two colours for a diagonal gradient. */
  background: string | [string, string];
  lines: TextLine[];
  padding?: number;
  align?: 'left' | 'center';
  valign?: 'top' | 'middle';
  /** Light offset under the text, so it reads as cut into metal. */
  engraved?: boolean;
}

const fontOf = (l: TextLine) => `${l.style ?? 'normal'} ${l.weight ?? 400} ${l.size}px ${FAMILIES[l.family ?? 'serif']}`;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const rows: string[] = [];
  let row = '';
  for (const word of text.split(/\s+/)) {
    const next = row ? `${row} ${word}` : word;
    if (row && ctx.measureText(next).width > maxWidth) {
      rows.push(row);
      row = word;
    } else row = next;
  }
  if (row) rows.push(row);
  return rows;
}

/** Renders text onto a canvas texture, so labels need no font files. Text wraps to the card width. */
export function makeTextTexture(card: TextCard): THREE.CanvasTexture {
  const { width: w, height: h } = card;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (Array.isArray(card.background)) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, card.background[0]);
    g.addColorStop(1, card.background[1]);
    ctx.fillStyle = g;
  } else ctx.fillStyle = card.background;
  ctx.fillRect(0, 0, w, h);

  const pad = card.padding ?? 32;
  const rows: { text: string; line: TextLine; last: boolean }[] = [];
  for (const original of card.lines) {
    const line = { ...original };
    ctx.font = fontOf(line);
    if (line.fit) {
      while (line.size > 8 && ctx.measureText(line.text).width > w - pad * 2) {
        line.size = Math.floor(line.size * 0.92);
        ctx.font = fontOf(line);
      }
    }
    const wrapped = line.fit ? [line.text] : wrap(ctx, line.text, w - pad * 2);
    wrapped.forEach((text, i) => rows.push({ text, line, last: i === wrapped.length - 1 }));
  }
  const rowHeight = (r: (typeof rows)[number]) => r.line.size * 1.22 + (r.last ? (r.line.gap ?? 0) : 0);
  const total = rows.reduce((sum, r) => sum + rowHeight(r), 0) - (rows.at(-1)?.line.gap ?? 0);

  ctx.textBaseline = 'top';
  ctx.textAlign = card.align === 'center' ? 'center' : 'left';
  const x = card.align === 'center' ? w / 2 : pad;
  let y = card.valign === 'middle' ? (h - total) / 2 : pad;
  for (const r of rows) {
    ctx.font = fontOf(r.line);
    if (card.engraved) {
      ctx.fillStyle = 'rgba(255, 238, 200, 0.55)';
      ctx.fillText(r.text, x + 2, y + 2);
    }
    ctx.fillStyle = r.line.color ?? '#1d1a16';
    ctx.fillText(r.text, x, y);
    y += rowHeight(r);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
```

### `src/scene/shapes/WallLabel.tsx`

```tsx
import { useMemo } from 'react';
import type { WallLabelDef } from '../../engine/types';
import { makeTextTexture, type TextLine } from './textTexture';

const W = 0.34;
const H = 0.2;

/** Museum label beside a painting, bottom-aligned with the frame. Coordinates are the painting's. */
export function WallLabel({ label, paintingSize, frame }: { label: WallLabelDef; paintingSize: [number, number]; frame: number }) {
  const texture = useMemo(() => {
    const lines: TextLine[] = [{ text: label.title, size: 54, style: 'italic', weight: 600, color: '#15120f', gap: 12 }];
    if (label.artist) lines.push({ text: label.artist, size: 38, color: '#2e2922', gap: 4 });
    if (label.year) lines.push({ text: label.year, size: 34, color: '#5a5248' });
    return makeTextTexture({ width: 544, height: 320, background: '#f6f1e6', padding: 32, lines });
  }, [label.title, label.artist, label.year]);

  const [w, h] = paintingSize;
  const side = label.side === 'left' ? -1 : 1;
  const x = side * (w / 2 + frame + 0.1 + W / 2);
  const y = -h / 2 - frame + H / 2;

  return (
    <group position={[x, y, -0.03]}>
      <mesh>
        <boxGeometry args={[W, H, 0.01]} />
        <meshStandardMaterial color="#d9d1c0" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.0055]}>
        <planeGeometry args={[W - 0.008, H - 0.008]} />
        {/* A little self-lighting keeps the text legible on dim walls. */}
        <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={0.35} roughness={0.9} />
      </mesh>
    </group>
  );
}
```

### `src/scene/ShapeView.tsx`

```tsx
import { useGLTF, useTexture } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { ShapeDef } from '../engine/types';
import { OldTv } from './shapes/OldTv';
import { Pedestal } from './shapes/Pedestal';
import { Sign } from './shapes/Sign';
import { HIGHLIGHT, SurfaceMaterial } from './shapes/Surface';
import { WallLabel } from './shapes/WallLabel';

const FRAME = 0.07;

/** Deterministic abstract artwork, so placeholder paintings need no image files. */
function useGeneratedArt(palette: string[], aspect: number) {
  return useMemo(() => {
    let seed = 0;
    for (const ch of palette.join('')) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const h = 512;
    const w = Math.round(h * aspect);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = palette[0];
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      ctx.save();
      ctx.globalAlpha = 0.55 + rnd() * 0.45;
      ctx.fillStyle = palette[1 + Math.floor(rnd() * (palette.length - 1))] ?? palette[0];
      ctx.translate(rnd() * w, rnd() * h);
      ctx.rotate((rnd() - 0.5) * 1.2);
      const size = 40 + rnd() * 220;
      if (rnd() < 0.4) {
        ctx.beginPath();
        ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-size / 2, -size / 6, size, size / 3 + rnd() * size * 0.6);
      }
      ctx.restore();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [palette, aspect]);
}

const DEFAULT_PALETTE = ['#2a3a4a', '#d9a45b', '#a63d2f', '#efe6d5'];

function GeneratedCanvas({ palette, size }: { palette: string[]; size: [number, number] }) {
  const map = useGeneratedArt(palette, size[0] / size[1]);
  return <meshStandardMaterial map={map} roughness={0.9} />;
}

function ImageCanvas({ image }: { image: string }) {
  const map = useTexture(import.meta.env.BASE_URL + image);
  map.colorSpace = THREE.SRGBColorSpace;
  return <meshStandardMaterial map={map} roughness={0.9} />;
}

function Painting({ shape, highlight }: { shape: Extract<ShapeDef, { kind: 'painting' }>; highlight?: boolean }) {
  const [w, h] = shape.size;
  return (
    <group>
      <mesh>
        <boxGeometry args={[w + FRAME * 2, h + FRAME * 2, 0.05]} />
        <meshStandardMaterial
          color={shape.frameColor ?? '#2b2019'}
          roughness={0.6}
          emissive={highlight ? HIGHLIGHT : '#000000'}
          emissiveIntensity={highlight ? 0.6 : 0}
        />
      </mesh>
      <mesh position={[0, 0, 0.027]}>
        <planeGeometry args={[w, h]} />
        {shape.image ? (
          <ImageCanvas image={shape.image} />
        ) : (
          <GeneratedCanvas palette={shape.palette ?? DEFAULT_PALETTE} size={shape.size} />
        )}
      </mesh>
      {shape.label && <WallLabel label={shape.label} paintingSize={shape.size} frame={FRAME} />}
    </group>
  );
}

function Model({ src, scale }: { src: string; scale?: number }) {
  const { scene } = useGLTF(import.meta.env.BASE_URL + src);
  const clone = useMemo(() => scene.clone(true), [scene]);
  return <primitive object={clone} scale={scale ?? 1} />;
}

/** Renders a ShapeDef. Wrap in <Suspense> because images and models load asynchronously. */
export function ShapeView({ shape, highlight }: { shape: ShapeDef; highlight?: boolean }) {
  switch (shape.kind) {
    case 'box':
      return (
        <mesh>
          <boxGeometry args={shape.size} />
          <SurfaceMaterial {...shape} highlight={highlight} />
        </mesh>
      );
    case 'sphere':
      return (
        <mesh>
          <sphereGeometry args={[shape.radius, 32, 24]} />
          <SurfaceMaterial {...shape} highlight={highlight} />
        </mesh>
      );
    case 'cylinder':
      return (
        <mesh>
          <cylinderGeometry args={[shape.radiusTop ?? shape.radius, shape.radius, shape.height, 32]} />
          <SurfaceMaterial {...shape} highlight={highlight} />
        </mesh>
      );
    case 'torus':
      return (
        <mesh>
          <torusGeometry args={[shape.radius, shape.tube, 12, 64]} />
          <SurfaceMaterial {...shape} highlight={highlight} />
        </mesh>
      );
    case 'rock':
      return (
        <mesh>
          <icosahedronGeometry args={[shape.radius, 1]} />
          <SurfaceMaterial {...shape} flat highlight={highlight} />
        </mesh>
      );
    case 'sign':
      return <Sign shape={shape} />;
    case 'painting':
      return <Painting shape={shape} highlight={highlight} />;
    case 'pedestal':
      return <Pedestal shape={shape} highlight={highlight} />;
    case 'tv':
      return <OldTv shape={shape} highlight={highlight} />;
    case 'model':
      return <Model src={shape.src} scale={shape.scale} />;
    case 'group':
      return (
        <group>
          {shape.parts.map((part, i) => (
            <group key={i} position={part.position} rotation={part.rotation}>
              <ShapeView shape={part.shape} highlight={highlight} />
            </group>
          ))}
        </group>
      );
  }
}
```

### `src/ui/Hud.tsx`

```tsx
import { useEffect, type ReactNode } from 'react';
import { findObject, getRoom, items } from '../content';
import { inspect, interactLabel, interactWith } from '../engine/actions';
import { requestLock } from '../engine/pointerLock';
import { useGame } from '../engine/store';

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded border border-ivory/40 bg-ink/70 px-1.5 font-sans text-xs font-semibold text-ivory">
      {children}
    </kbd>
  );
}

function Subtitles() {
  const subtitle = useGame((s) => s.subtitle);
  if (!subtitle) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-10 z-20 flex justify-center px-6">
      <p
        key={subtitle}
        aria-live="polite"
        className="rise max-w-3xl bg-ink/75 px-6 py-3 text-center font-display text-2xl leading-snug text-ivory shadow-lg"
      >
        {subtitle}
      </p>
    </div>
  );
}

/** Keyboard mode: crosshair plus the actions available on the object in front of the player. */
function Crosshair() {
  const roomId = useGame((s) => s.roomId);
  const hovered = useGame((s) => s.hovered);
  const obj = findObject(roomId, hovered);
  const label = useGame((s) => (obj ? interactLabel(obj, s) : null));
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
      <div
        className={`mx-auto rounded-full border transition-all duration-150 ${
          obj ? 'h-4 w-4 border-brass bg-brass/30' : 'h-1.5 w-1.5 border-ivory/80 bg-ivory/80'
        }`}
      />
      {obj && (
        <div className="absolute left-1/2 top-8 flex -translate-x-1/2 flex-col items-center gap-2 whitespace-nowrap">
          <span className="font-display text-xl text-ivory drop-shadow">{obj.name}</span>
          <span className="flex items-center gap-4 text-sm text-ivory/90">
            {label && (
              <span className="flex items-center gap-1.5">
                <Key>E</Key> {label}
              </span>
            )}
            {obj.inspect && (
              <span className="flex items-center gap-1.5">
                <Key>F</Key> Inspecter
              </span>
            )}
          </span>
        </div>
      )}
    </div>
  );
}

/** Click mode: name of the object under the cursor. */
function HoverLabel() {
  const roomId = useGame((s) => s.roomId);
  const hovered = useGame((s) => s.hovered);
  const menu = useGame((s) => s.menu);
  const obj = findObject(roomId, hovered);
  if (!obj || menu) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-6 z-10 flex justify-center">
      <span className="bg-ink/70 px-4 py-1.5 font-display text-xl">{obj.name}</span>
    </div>
  );
}

/** Click mode: actions offered after clicking an object within reach. */
function ContextMenu() {
  const roomId = useGame((s) => s.roomId);
  const menu = useGame((s) => s.menu);
  const obj = findObject(roomId, menu?.objectId ?? null);
  const label = useGame((s) => (obj ? interactLabel(obj, s) : null));
  if (!menu || !obj) return null;
  const close = () => useGame.setState({ menu: null });
  const left = Math.min(menu.x + 8, window.innerWidth - 200);
  const top = Math.min(menu.y + 8, window.innerHeight - 140);
  const item = 'block w-full px-4 py-2 text-left text-sm transition hover:bg-brass hover:text-ink';
  return (
    <div className="rise absolute z-20 w-44 border border-ivory/25 bg-ink/95 shadow-xl" style={{ left, top }}>
      <p className="border-b border-ivory/15 px-4 py-2 font-display text-lg text-brass">{obj.name}</p>
      {label && (
        <button
          className={item}
          onClick={() => {
            close();
            interactWith(obj.id);
          }}
        >
          {label}
        </button>
      )}
      {obj.inspect && (
        <button
          className={item}
          onClick={() => {
            close();
            inspect(obj.id);
          }}
        >
          Inspecter
        </button>
      )}
    </div>
  );
}

/** Name of the section the player is standing in. */
function AreaIndicator() {
  const roomId = useGame((s) => s.roomId);
  const areaId = useGame((s) => s.areaId);
  const area = getRoom(roomId).areas.find((a) => a.id === areaId);
  if (!area) return null;
  return (
    <div className="pointer-events-none absolute left-5 top-5 z-10">
      <p className="text-[11px] uppercase tracking-[0.3em] text-dust">Vous êtes ici</p>
      <p key={area.id} className="rise mt-0.5 font-display text-2xl text-ivory drop-shadow">
        {area.name}
      </p>
    </div>
  );
}

function Inventory() {
  const inventory = useGame((s) => s.inventory);
  if (inventory.length === 0) return null;
  return (
    <div className="pointer-events-none absolute right-6 top-6 z-10 flex flex-col items-end gap-2">
      <p className="text-[11px] uppercase tracking-[0.25em] text-dust">Inventaire</p>
      {inventory.map((id) => {
        const item = items[id];
        return (
          <div key={id} className="rise flex items-center gap-2.5 border border-ivory/20 bg-ink/75 px-3 py-1.5" title={item?.description}>
            <span className="h-2.5 w-2.5 rotate-45" style={{ background: item?.color ?? '#efe6d5' }} />
            <span className="text-sm">{item?.name ?? id}</span>
          </div>
        );
      })}
    </div>
  );
}

function Toast() {
  const toast = useGame((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => useGame.setState({ toast: null }), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);
  if (!toast) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-20 z-20 flex justify-center">
      <p role="status" className="rise border border-brass/60 bg-ink/85 px-4 py-2 text-sm text-brass">
        {toast}
      </p>
    </div>
  );
}

/** Keyboard mode needs the pointer; browsers only grant it on a click. */
function LockHint() {
  return (
    <button
      onClick={requestLock}
      className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-ink/40 text-ivory"
    >
      <span className="border border-ivory/30 bg-ink/80 px-6 py-3 font-display text-xl">Cliquez pour prendre le contrôle de la vue</span>
    </button>
  );
}

export function Hud() {
  const phase = useGame((s) => s.phase);
  const mode = useGame((s) => s.mode);
  const locked = useGame((s) => s.locked);
  const overlay = useGame((s) => !!s.panel || !!s.inspecting);
  if (phase !== 'playing') return phase === 'ended' ? null : <Subtitles />;

  return (
    <>
      {!overlay && mode === 'keyboard' && (locked ? <Crosshair /> : <LockHint />)}
      {!overlay && mode === 'click' && (
        <>
          <HoverLabel />
          <ContextMenu />
        </>
      )}
      <AreaIndicator />
      <Inventory />
      <Toast />
      <Subtitles />
      {!overlay && (
        <p className="pointer-events-none absolute bottom-3 left-4 z-10 flex items-center gap-2 text-xs text-ivory/60">
          <Key>Échap</Key> Pause
          {mode === 'click' && <span className="ml-3">Cliquer au sol pour avancer · Glisser pour regarder</span>}
        </p>
      )}
    </>
  );
}
```

### `src/ui/Menus.tsx`

```tsx
import { game } from '../content';
import { useGame } from '../engine/store';
import type { ControlMode } from '../engine/types';

const MODES: { id: ControlMode; title: string; lines: string[] }[] = [
  {
    id: 'keyboard',
    title: 'Clavier et souris',
    lines: ['ZQSD / WASD ou flèches pour marcher', 'Souris pour regarder', 'E pour interagir, F pour inspecter'],
  },
  {
    id: 'click',
    title: 'Clic pour avancer',
    lines: ['Cliquer au sol pour s’y rendre', 'Glisser pour regarder', 'Cliquer un objet pour agir'],
  },
];

const primary =
  'bg-brass px-6 py-3 text-sm font-semibold uppercase tracking-[0.15em] text-ink transition hover:bg-ivory';
const secondary =
  'border border-ivory/30 px-6 py-3 text-sm uppercase tracking-[0.15em] text-ivory/90 transition hover:border-brass hover:text-brass';

function ModePicker() {
  const mode = useGame((s) => s.mode);
  const setMode = useGame((s) => s.setMode);
  return (
    <div role="radiogroup" aria-label="Mode de contrôle" className="grid gap-3 sm:grid-cols-2">
      {MODES.map((m) => {
        const selected = m.id === mode;
        return (
          <button
            key={m.id}
            role="radio"
            aria-checked={selected}
            onClick={() => setMode(m.id)}
            className={`border p-4 text-left transition ${
              selected ? 'border-brass bg-brass/10' : 'border-ivory/20 hover:border-ivory/50'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <span className={`h-2.5 w-2.5 rounded-full border ${selected ? 'border-brass bg-brass' : 'border-ivory/50'}`} />
              <span className="font-display text-xl">{m.title}</span>
            </span>
            <ul className="mt-2 space-y-0.5 text-sm text-ivory/70">
              {m.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </button>
        );
      })}
    </div>
  );
}

export function StartScreen() {
  const hasSave = useGame((s) => s.hasSave);
  const start = useGame((s) => s.start);
  return (
    <div className="absolute inset-0 z-40 flex items-center bg-gradient-to-r from-ink via-ink/90 to-ink/40 px-8 sm:px-16">
      <div className="rise w-full max-w-xl">
        <p className="text-xs uppercase tracking-[0.35em] text-brass">Récit interactif</p>
        <h1 className="mt-3 font-display text-7xl italic leading-none">{game.title}</h1>
        <p className="mt-5 max-w-md font-display text-xl text-ivory/75">{game.tagline}</p>

        <h2 className="mb-3 mt-10 text-xs uppercase tracking-[0.25em] text-dust">Comment voulez-vous vous déplacer ?</h2>
        <ModePicker />

        <div className="mt-8 flex flex-wrap gap-3">
          {hasSave && (
            <button className={primary} onClick={() => start(false)}>
              Continuer
            </button>
          )}
          <button className={hasSave ? secondary : primary} onClick={() => start(true)}>
            Nouvelle partie
          </button>
        </div>
        <p className="mt-4 text-xs text-dust">
          {hasSave
            ? 'Une partie est sauvegardée dans ce navigateur. Une nouvelle partie l’effacera.'
            : 'La progression est sauvegardée automatiquement dans ce navigateur.'}
        </p>
      </div>
    </div>
  );
}

export function PauseMenu() {
  const resume = useGame((s) => s.resume);
  const start = useGame((s) => s.start);
  const toMenu = useGame((s) => s.toMenu);
  const volume = useGame((s) => s.volume);
  const setVolume = useGame((s) => s.setVolume);
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-ink/80 px-6 backdrop-blur-sm">
      <div className="rise w-full max-w-xl">
        <h1 className="font-display text-5xl italic">Pause</h1>

        <h2 className="mb-3 mt-8 text-xs uppercase tracking-[0.25em] text-dust">Mode de contrôle</h2>
        <ModePicker />

        <label className="mt-6 flex items-center gap-4 text-sm text-ivory/80">
          <span className="w-40 text-xs uppercase tracking-[0.25em] text-dust">Volume de la voix</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="flex-1 accent-[#d9a45b]"
          />
          <span className="w-10 text-right tabular-nums">{Math.round(volume * 100)}%</span>
        </label>

        <div className="mt-8 flex flex-wrap gap-3">
          <button className={primary} onClick={resume}>
            Reprendre
          </button>
          <button className={secondary} onClick={() => start(true)}>
            Recommencer
          </button>
          <button className={secondary} onClick={toMenu}>
            Menu principal
          </button>
        </div>
        <p className="mt-4 text-xs text-dust">Progression sauvegardée automatiquement.</p>
      </div>
    </div>
  );
}

export function EndScreen() {
  const start = useGame((s) => s.start);
  const toMenu = useGame((s) => s.toMenu);
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-ink/90 px-6">
      <div className="rise text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-brass">{game.title}</p>
        <h1 className="mt-3 font-display text-8xl italic">Fin</h1>
        <div className="mt-10 flex justify-center gap-3">
          <button className={primary} onClick={() => start(true)}>
            Rejouer
          </button>
          <button className={secondary} onClick={toMenu}>
            Menu principal
          </button>
        </div>
      </div>
    </div>
  );
}

export function InfoPanel() {
  const panel = useGame((s) => s.panel);
  const close = useGame((s) => s.closePanel);
  if (!panel) return null;
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-ink/60 px-6 backdrop-blur-sm" onClick={close}>
      <div
        role="dialog"
        aria-label={panel.title}
        className="rise w-full max-w-lg border border-ivory/20 bg-ink/95 p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {panel.image && <img src={import.meta.env.BASE_URL + panel.image} alt="" className="mb-6 max-h-64 w-full object-contain" />}
        <h2 className="font-display text-4xl">{panel.title}</h2>
        {panel.subtitle && <p className="mt-1 text-sm text-brass">{panel.subtitle}</p>}
        <p className="mt-5 leading-relaxed text-ivory/85">{panel.text}</p>
        <button className={`${secondary} mt-8`} onClick={close}>
          Fermer
        </button>
      </div>
    </div>
  );
}
```

### `src/vite-env.d.ts`

```ts
/// <reference types="vite/client" />
```

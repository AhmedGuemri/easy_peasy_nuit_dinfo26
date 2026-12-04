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

At the end of the Médecine wing, a glowing door leads to a second room, the **Musée du Futur** (*Médecine de demain*): a dark neon gallery with holograms of three inventions (2028 vaccinating mosquitoes, 2029 pain wristband, 2040 exercise pill), a timeline wall, live demos and a small quest. A patient needs a vaccine, and while he waits the room is in red alert.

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
| Several rooms | A `goToRoom` action moves the player to another room, at a named entry point, with a short fade showing the room's name. The current room is saved and restored. |
| Musée du Futur | Dark neon room with glowing floor grids and wall trims, holograms that turn and glitch, glass info screens, a heart monitor, a timeline wall and sci-fi doors. Lights, trims and screens can change colour or flicker with the game state (red alarm until the quest is solved). |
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
    rooms/future/
      index.ts          Musée du Futur: layout, the three inventions, the patient quest
    prefabs.ts        exhibit shapes built from primitives (telephone, globe, rocket…)
    prefabsFuture.ts  mosquito, pill, wristband holograms, patient figures, hospital bed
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
- **Door to another room:** an object whose interact runs `{ type: 'goToRoom', room: '<room id>', entry: '<entry name>' }`. List arrival points in the target room's `entries: { name: { position: [x, z], yaw } }`. Register new rooms in `content/index.ts`. Area ids must be unique across all rooms (first-entry narration is recorded per area id).
- **Futuristic shapes:**
  - `{ kind: 'portal', color, label?, sublabel?, size? }`: sci-fi doorway standing on the floor.
  - `{ kind: 'hologram', color, content: <any shape>, lift?, spin?, base?, bob? }`: the content floats and glows above an emitter.
  - `{ kind: 'screen', size, accent, header?, year?, title, text? }`: glass display; `states` swap its colours and texts.
  - `{ kind: 'ecg', size, color, bpm, label? }`: animated heart monitor.
  - `{ kind: 'wristband', level? | levels? | demo?, scale? }`: pain wristband, green (0) to red (1).
  - `{ kind: 'timeline', size, from, to, events: [{ year, title }], now?, tick?, color }`: wall timeline.
  - `{ kind: 'neon', size, color }`: light strip. `{ kind: 'swarm', count?, radius? }`: flying mosquitoes.
  - Many of these accept `states: [{ when, color?, flicker? }]`, for example to turn them red during an alarm.
- **Neon room:** on an area, `grid: '<colour>'` gives a glowing floor grid and `trim: { color, states? }` puts light strips along its walls. On a light, `states: [{ when, color?, intensity?, flicker? }]` changes it without remounting.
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

| M4 | Several rooms | 2026-12-04 | `goToRoom` action with named entry points, doors between rooms, fade with the room's name, current room saved and restored. Colliders and trigger zones reset per room. |
| M9 | Musée du Futur: Médecine de demain | 2026-12-04 | New room behind a glowing door at the end of the Médecine wing. Dark neon style, three inventions (2028, 2029, 2040) as animated holograms with live demos and info screens, a timeline wall, and a placeholder quest: take a capsule of vaccinating mosquitoes and cure the patient to stop the alarm. New shapes: portal, hologram, screen, ecg, wristband, swarm, timeline, neon. Lights, trims and screens can change with game state. Checked with a type check against stand-in type stubs and a walkability test of the new room; **not yet run in a browser**. |

### In progress

None.

### Backlog

New milestones are added here as they come up, then moved to **Done** when finished.

| # | Milestone | Depends on | Scope |
|---|---|---|---|
| M2 | Real story | The story, from the project owner | Replace the placeholder exhibits, plaque texts and script with the real content, wing by wing; add goals and an ending. |
| M3 | Voice and video files | M2 and the files | Add the narrator voice files and the TV video(s); check timing and volume in the game, including how the TV sound and the narrator mix. |
| M5 | 3D models | Model files | Load the provided `.glb` models; add the hover highlight to models (only primitives have it today); size their colliders. |
| M6 | Branching and endings | M2, M4 | Narrator reactions to obeying or disobeying, several endings, a record of endings reached. |
| M7 | Sound and polish | — | Ambient sound and sound effects, transitions between rooms, loading screen. |
| M8 | Performance and release | — | Split the bundle (currently about 1.28 MB, 354 kB gzipped) and deploy a public build. |
| M10 | Musée du Futur: more inventions | M9 and the inventions | More futuristic inventions (Espace, Communication, Savoir & éducation?) and the matching narration. |
| M11 | Neon glow | — | Optional bloom post-processing, so neon and holograms actually glow (needs `@react-three/postprocessing`). |

## Known limitations

- Only one room is loaded at a time. Area ids must be unique across rooms.
- Neon and holograms are bright, self-lit materials without real bloom (M11). Holograms are one colour.
- The Musée du Futur has not been run in a browser yet: layout, readability of the screens and timeline, and the look of the holograms still need checking by eye.
- The visit has no goal or ending yet: the old key-and-door puzzle was removed with the demo room. The `end` action and end screen still work.
- All areas share one ceiling height, and walls between areas are open for the full width of the narrower area (no doorways narrower than a wing).
- Models do not get the hover highlight that primitive shapes do (M5).
- Not yet tested in a real browser session: voice playback (no audio files yet), mouse look in keyboard mode, loading of models and image paintings, and how the TV sound actually sounds (automated tests confirmed the video plays and the audio starts, but nobody has listened to it).
- The TV restarts its video where it paused, not from the start; the playback position is not saved between sessions.
- The pause menu's volume slider controls only the narrator, not the TV.
- Desktop only: no touch controls.

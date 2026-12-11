# Kit notes

Moved from CLAUDE.md (Dec 2026). How the 3D kit, camera and tooling work.

### Episode tooling (8 Dec)
- ONE COMMAND: `python tools/episode.py samples/<dir> voice|build|stills <frames..>|render|post [now|ISO]|all`. script.json adds `comp`, `out`, `post {title, description, tags}`, optional `seed`. build auto-picks takes (shortest passing hearing check), builds the mix and auto-chunks captions (no regroup.py needed). stills → samples/<dir>/sheet.png. post uploads via tools/upload_short.mts and appends a CLAUDE.md line. Hearing check now lives at tools/qwen-voice/hearcheck.py.
- CITY v2 (kit/City3D.tsx): gradient sky dome + drifting clouds, real low-poly cars (wheels/glass/lights), storefront ground floors + awnings, parapets, rooftop AC units / water tanks, fake base shading, walking pedestrians, street lamps, traffic lights, crosswalks, asphalt texture, fitted billboard text, night mode (`<City night>` + `CITY_NIGHT` stage: lit windows, glowing lamps). Pass `frame` to <City>.
- AUTO-FRAMING: `frameShot(subjects, {yaw, pitch, fov, pad, avoid})` returns a camera that fits all subjects in 9:16 and slides around listed obstacles.
- Note: samples/speedbump was rebuilt by the pipeline test (different takes) after #35 was posted; the posted mp4 is unchanged.

### Camera / polish / acting kit (8 Dec)
- kit/CameraFX.ts: `handheld`, `impact` (crash shake), `snapZoom`, `whip`, `dollyZoom`, `slowmo` (time remap), `follow`, `cameraBlur(camAt, frame)` (motion-blur amount from camera change; hard cuts get none). Write the shot list as `camAt(f): Cam` so cameraBlur can sample it.
- Stage3D `polish` prop (Style3D `Polish`/`POLISH`): bloom on bright things, depth blur (`blur`), screen-space motion blur (`polish.motion`), warm/teal grade, vignette, grain. CITY_STAGE includes POLISH by default; scenes add `motion: cameraBlur(camAt, frame)`. Bloom threshold is high (emissives/lamps/night windows); keep bloom ≤0.6.
- Characters: `talk` (mouth open 0..1, `talkAt(tl, frame, scenes?)` flaps on narration word timings), `squash` (+stretch/−squash, `react(frame, at)` = cartoon pop), bigger shocked/angry/worried faces. Test comp: FxTest (samples/fx-test.png).

### Upgrades 1-3 (8 Dec): auto-unblock camera, opening moves, golden hour + grime
- **Auto-unblock:** `<Stage3D avoid>` (on in CITY_STAGE / CITY_GOLDEN / CITY_NIGHT). Raycasts camera→target after the scene mounts; if a big opaque mesh (bounding radius ≥ 1.4 m, instance scale included — props and characters never trigger it) is in the way, the camera moves to just past the farthest blocker. Skip a mesh with `userData={{noOcclude: true}}`. Test: UpgradeTest frames 22 (off, wall blocks) vs 27 (on, clear).
- **Openers:** `opener(kind, subjectFeet, frame, {yaw, dist, height, look, fov, dur})` in kit/CameraFX — 'push' | 'crash' | 'whip' | 'swoop' | 'orbit'. Frame 0 already moving; settles on the rest shot after `dur` and holds. Use for every hook shot.
- **Golden hour:** `{...CITY_GOLDEN}` on Stage3D + `<City golden />` (warm low sun, peach horizon haze, warm clouds/buildings). Stage3D gained `sun` and `hemi` overrides.
- **Grime:** window-sill rain streaks + weathering blotches on all buildings, patched asphalt, cracks and oil stains on roads/highway (automatic in every city shot).
### Upgrade 4 (8 Dec): physics — kit/Physics3D.tsx
Deterministic (pure function of frame) gravity in metres, bounces, friction, air drag, tumble spin, landing squash. `fly(p0, v0, frame, at, opts)` → {p, r, landed, sinceHit}; `launch(p0, frame, at, {up, forward, heading})` (ramp/bump launch with tumble); `squash(sinceHit)` → scale; `burst(center, n, frame, at)`; `<MoneyBurst center frame at power scale/>` (bills flutter down, coins bounce); `<Debris center n frame at piece={(i) => …}/>` (bricks, glass, popcorn). Test comp: PhysicsTest (samples/physics-test/sheet.png). Use for every launch / crash / explosion instead of hand-animated arcs.

### Upgrade 5 (8 Dec): walking, falling, tumbling — kit/Motion3D.tsx
`<Actor {...HERO} m={motion} expression=… />` renders a Character driven by a Motion. `walkPath(points, frame, start, {speed, run})` (feet don't skate: leg cycle advances with distance, eases in/out, smooth corners); `fallDown(pos, facing, frame, at, {back, getUp})` (stumble → face-plant/back-flop with bounce → optional get-up); `tumble(feet, velocity, frame, at, {getUp})` (ragdoll launch via Physics3D: spins with flailing limbs, lands flat, bounces). `headingOf(dx, dz)` gives a facing. Test comp: MotionTest (samples/motion-test/sheet.png). Use instead of sliding characters with static poses.

### Sets and textures (11 Dec): kit/RoomsPlus.tsx
`BankHall` (marble floor, teller glass, TELLER signs, round vault door, `vaultOpen`), `Laundromat` (washers, stacked dryers, folding table, change machine), `Museum` (framed paintings with spotlights, plinths, ropes), `WaterTower` (about 22 m; `fill` spills bills), `GradientSky` (shader sky sphere; `SKY_COLORS` day/golden/dusk/night), `LabelShelf`, `RopeLine`, `SIGNS_2010`. Rooms3D gained `brickTex`, `fabricTex`, `asphaltTex` and a `signs` prop on `Street`. MotionPlus crowds vary each person with `person(seed)` and add `chant` and `cheer` modes.

### Big places and big crowds (11 Dec): kit/Venues3D.tsx
`Stadium` (running track with six lanes, finish line, hurdles, tiered stands round the far straight and both ends filled with people, floodlights, big screen; `crowd` + `crowdAt` + `focus` drive the stands), `MassCrowd` (hundreds of instanced people, six draw calls; modes idle, cheer, chant, stare, turn, run, stroll), `areaSpots(center, size, n, yaw, seed, keepOut)` (people spread in loose rows, clear of keep-out circles), `fillMass` / `massLooks` (pure helpers, checkable in node), `JokeSign` (a sign on two posts, or a hanging price tag for text starting "$"; pops up at `at`). Characters3D: `deadpan` expression and a planted-foot `walkPose` / `runPose` (two-bone leg solve; feet stay put in stance). BuyLow3D: `deadpan` goat face. MotionPlus `CrowdSim`: modes `run`, `turn`, `dogpile`, spacing (`CROWD_GAP` 0.55 m), `avoid` circles, `crowdAgents` / `pushOut` helpers.

# Brief for the AI building the look overhaul

**Task:** build the items in `docs/LOOK_OVERHAUL.md` (sections 1–10 plus "8 (expanded). The motion bible").
**What this is:** a Remotion + three.js 3D kit for the Money Mistakes comedy Shorts (1080×1920, 30 fps).

## Where things are
- **Kit (reusable pieces):** `src/components/three/kit/`
  - Stage3D (lighting, polish, blur)
  - Characters3D (people, faces, poses, `person(seed)`)
  - Rooms3D / RoomsPlus (interiors)
  - City3D / CityLife / Buildings3D (city)
  - Venues3D (stadium, crowds)
  - Physics3D / PhysicsPlus / MotionPlus (physics and motion)
  - CameraFX / CameraPlus (camera)
  - Vending3D and BuyLow3D (Chewbert the goat)
  - Scoreboard3D (the YOU 0 | GOAT N board)
- **Scenes:**
  - **Engine:** `src/components/three/scenes/EngineEpisode3D.tsx`.
  - **Hand-built Shorts:** e.g. `Yawn3D.tsx`, `Breath3D.tsx`. This is the owner's preferred style: close-ups and coloured light.
- **Compositions:** `src/compositions/`, registered in `src/Root.tsx`.

## How to work
1. **Branch:** work on a new branch, `look-overhaul`, not `main`. The owner's other AI reviews and merges.
2. **Order:** follow the build order at the top of LOOK_OVERHAUL.md: colour, light and haze, then faces, rooms, movement basics, streets, city tools, new buildings, city animations.
3. **One step at a time:**
   - Build it as kit pieces with props, so every Short can reuse them.
   - Add a showcase composition, e.g. `LookShowcase`.
   - Render stills, look at them, fix, and commit.
4. **Stills:** `node tools/stills.cjs <Comp> <outdir> 0.4 <frame> <frame> ...` or `npx remotion still src/index.ts <Comp> out.png --frame=N`.
5. **Before every commit:** `npx tsc --noEmit` must be clean.
6. **Don't break existing Shorts.**
   - New looks are opt-in props or new components.
   - Defaults only change when they clearly improve every scene.
   - Check that `Yawn`, `Breath` and `EngineEpisode` still render.
7. **Flicker:** nothing may pop for a single frame. No white flashes, freeze frames or per-frame shake (owner rule). Thin lines thick enough not to shimmer.
8. **Speed:** instancing and distance detail (LOD) for anything repeated. A 20 s Short should still render in a few minutes on an RTX 5080.
9. **Physics:** pre-compute it per shot with fixed seeds, so re-renders and stills match exactly.

## Owner rules (do not change)
- **On screen:** captions only. No money counter, brand pill, cards, overlay scoreboard or disclaimer. Money is shown in 3D.
- **Hero:** the yellow-tee hero and Chewbert keep their identity. No copying the reference channel's premises, catchphrase ("genius"), hero or exact look.
- **Fiction:** generic characters only, no real people or brands, no real currency designs.
- **Language:** no swearing anywhere.

## Never
- Upload or post videos, or touch YouTube (`tools/episode.py post`, the YouTube API).
- Read, print or commit secrets: `workspace/config/` (OAuth), `samples/channel-report/prof/` (browser login profile), `.env` files, API keys.
- Force-push, rewrite history, or delete other people's work.
- Commit large renders (`*.mp4`, `out/`). Commit code, docs and small preview PNGs only.

## When done with each step
Write a short status under the step in `docs/LOOK_OVERHAUL.md`: what was built, which components, and the showcase still paths. Push the branch.

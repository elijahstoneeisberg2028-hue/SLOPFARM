# Retention engine — "run the video engine"

The engine turns one idea into a finished Money Mistakes Short with as little PC work as possible.
Claude does the thinking in chat (steps 2–4); the owner runs two commands on the PC.

## The channel format (owner, Dec 11) — every Short

1. **Opener:** Chewbert stares into the camera: "Chewbert has a deal for you." then the offer (the first line always starts with that sentence; the hook lab scores only the offer).
2. **Middle:** the hero takes the deal and it goes wrong; one turn near the middle (`"twist": true`) holds viewers.
3. **Reveal:** one line lands on "It's always the goat." (the hero turns, Chewbert is lounging on the money). Put it in the last half, never as the last line.
4. **Loop + engagement:** the last line runs back into "Chewbert has a deal for you."; the engagement question goes in the description and the pinned comment (never on screen); the description ends with "Not financial advice. Goat advice."

**Every Short (owner, 10 Dec 2026):**
1. First line: "You + the whole premise" with the money in it (e.g. "You get $1,000,000, but every time you blink, you lose $1,000.").
2. Signature line by about 6 s: "Don't worry. Chewbert has a deal for you." Chewbert pitches it to camera. `plan --write` adds it as line 2; `check` fails without it or if it starts after 6.5 s. (The opener A/B test is over.)
3. Reveal: "It's always the goat." The reveal shot has the scoreboard, a real board standing in the set reading YOU 0 | GOAT N; the goat's number ticks up by one early in the shot. N comes from `scoreboard.goat` (plan sets it to the latest posted number + 1).

**Overlays (owner, Dec 2026): captions only.** The money is shown in 3D (a cash stack on screen from frame 0, signs in the set), not as a number. No "MONEY MISTAKES" label, no cards (comment / question / freeze labels), no "Goat: N. You: 0." overlay (the scoreboard is a 3D board in the set), no disclaimer line, no white flash. On-screen cards read as AI-made. This applies to every new video, engine or hand-built. The goat count is still tracked in `engine/playbook.json`.

`npm run engine -- check <dir>` refuses a script that breaks 1 or 3.

## What each part does

| Part | Where | What it does |
|---|---|---|
| Trend scout | `npm run engine -- scout` (PC) | This week's top niche Shorts, ranked by views per hour; trending title words go into the playbook. Uses `YOUTUBE_API_KEY` if set, else the existing YouTube connection. The key never goes through chat. |
| Hook lab | `npm run engine -- hooks <dir>` | `samples/<dir>/hooks.txt` holds one offer per line; each gets the opener in front and the offer is ranked against past "stayed to watch" results. Scores rank; they are not promises. |
| Script rules | `npm run engine -- check <dir>` | Under 25 s, hook ≤ 14 words, one twist at 35–70 %, last line runs into the first (loop), Chewbert in it, every line has a gold/red caption word, an engagement ending. |
| Shot planner | `npm run engine -- plan <dir> --write` | Gives every line a set, time of day, camera move, action (smash, spill, chase, goat eats…), hit word, money amount (spoken, not drawn) and sound effect. Twist gets a crash zoom + slow motion; the last line copies the first shot so the loop is seamless. |
| Renderer | `EngineEpisode` composition | Plays any engine script on the city kit with the usual hero and Chewbert. The camera never sits behind props: big blockers move the camera (`avoid`), small props between the camera and the hero are hidden for that frame (`clearView`). |
| Learning loop | `npm run engine -- learn` (PC) | Pulls views, % viewed, likes, comments, shares, subscribers and the retention curve per video; ties each drop-off to the exact line; learns which endings bring comments and subscribers. Writes `engine/learn/latest.md` and updates `engine/playbook.json`. |
| Stayed % | `npm run engine -- stayed <dir> <pct> [--apv P] [--views N] [--at 24\|48]` | "Stayed to watch" is only in YouTube Studio, not the API, so type it in; hook weights re-learn from it. Studio is the source of truth: the API lagged at about a third of the views, so `learn` prefers these numbers. Every row also lands in `engine/scoreboard.csv`; `--at 24` / `--at 48` fill that row's 24 h and 48 h columns, so both sit side by side. |
| Opener A/B | `npm run engine -- ab` | `abTest` in the playbook says which opener each Goat number gets: #52–53 "Chewbert has a deal for you", #54–55 "You get $X every time…". `plan` fills `opener` in; a "you" episode needs its hook rewritten to "You get $X every time…" (`plan` prints REWRITE). `learn` reports which opener won. The hook lab is a tiebreaker only until about 15 videos have a stayed %. |
| Stills first | `npm run engine -- hits <dir>` | One frame per line on its hit word; `episode.py <dir> stills` uses it so you can look before a full render. |

## Checks added after the engine demo review (Dec 2026)

`check` now also looks at timing and known flops:
- **Money by 1.5 s:** the first money word must land by 1.5 s (warning for the "deal" opener, error for "you"); the offer must be spoken by 2.5 s (error). A hook line over 3.2 s is a warning (the demo hook ran 3.86 s).
- **Frame 0:** the hero and a cash stack are on screen from frame 0, in both openers; a wide hook camera is a warning.
- **Escalation:** a winning story should grow at least 10× from the hook's stake (warning); a losing story passes.
- **Re-hooks:** a gap of more than 3 s between events (hits, money changes, twist) is a warning.
- **Flop patterns (warnings):** penny/pizza hooks, maths-lesson words and percentages, news echoes in the hook, fragment openers ("A million dollars.").
- **Loop seam:** `episode.py render` compares the last frame with frame 0 (SSIM 0.8 or more counts as seamless).

The planner also adds: seeded shot palettes (a different look per episode), a jump-scare close-up (`scare` cam) on scare words, speed ramps on money events, a contract prop for signing lines, `music: "tension"` for blink/breath/heart hooks (heartbeat, then silence before the goat line, then the music back on the last line), and `look` flags: `creep` (Chewbert creeps closer each line), `moneyPile` (cash piles up beside the hero), `coldAfterTwist` (cold blue light after the twist).

The renderer keeps the captions inside the Shorts safe zone (top 12 %, bottom 20 %) and pulls the camera back when the hero would be cut off (auto-framing; skipped for the goat-pitch, goat-rich, chase, scare and skydive cameras).

## Upgrades from the second review (Dec 11)

- **Captions:** about 80 % of the width, 2 lines at most, thick outline, one yellow key word (the first gold or red word), the rest white. No money number. Watermark: none (off unless the owner asks).
- **Framing:** the hero fills about 60 % of the frame height with the face in the top third. New cams `worm` (ground level, looking up) and `aerial` (high, looking down). `"cut": true` on a shot cuts to a tight angle on the hit word; `plan` sets it on lines of 8 words or more.
- **Look:** brick, fabric and asphalt textures, a gradient dusk sky (`time: "dusk"`), richer grade, background blur on close-ups.
- **Sets:** `living`, `office`, `shop`, `bedroom`, `kitchen`, `bank` (teller glass, vault door), `laundromat`, `museum`, `city`, plus the giant sets `ocean`, `tower` (water tower that spills cash) and `skyline` (rooftop). `"era": "2010"` on the script dresses the street as 2010 (video rental, MP3 players, a "BITCOIN 8¢" board). `plan` picks sets from keywords and moves to a giant set as the money escalates.
- **Crowd:** every crowd member gets their own hair, skin and clothes; modes `chant` (pointing, angry) and `cheer` (bouncing) join `point` and `flee`.
- **Pauses:** `plan` adds a short `beat` silence before the twist and reveal hit words.
- **Frame check:** `episode.py render` fails a render where the picture is mostly one colour (a wall or empty sky) for more than 0.3 s, with the time range; shorter flashes only print a note. `FRAME_CHECK=0` skips it. On the old renders it caught speedbump's empty "into orbit" sky at 3.4–4.0 s.
- Deadpan faces: done in the third round (below).

## Third round: the status list (Dec 11)

- **A new place every story step:** `plan` gives every middle line without a set its own place. It climbs three tiers as the money grows (bedroom, kitchen, living room, laundromat, shop → street, bank, office, museum, suburb → city, stadium, tower, skyline, ocean), never repeats the place before, prefers places not used yet, and sends chases and crashes outdoors. Words still win ("bank", "stadium", "beach").
- **Quick cut on each change of place:** the first 6 frames of a line on a new place start 22 % closer and snap out (a punch-in), and `plan` adds a `swish` on that frame.
- **Signs for the joke:** `plan` writes `"sign"` on a shot from the line: WORLD RECORD (record, fastest, biggest), SOLD OUT, BANKRUPT, CLOSED, WINNER, DEBT, SALE, FREE, or a price tag (`"$3"`) when the line buys or prices something. The sign pops up beside the hero on the hit word. Set `"sign"` yourself to write any text.
- **Crowds of hundreds:** `"bigCrowd": true` on an outdoor shot (set by `plan` when a line has a crowd outdoors) adds 60–300 people behind the hero, drawn as instanced figures, still doing the line's crowd action.
- **Crowd actions:** new `crowd` modes `run` (everyone runs past), `turn` (everyone turns to look, nearest first) and `dogpile` (everyone runs in and piles on; on Chewbert when he is in the shot). `plan` picks them from words ("run", "turns to look", "dogpile", "piles on").
- **Impact sounds:** an `impact` on every hit word that has no other sound (shock, walk-in, stand, the goat's pitch); a sad trombone on sad lines.
- **Background sound for each place:** `ambience` entries can name the scenes they play under: `["murmur", 0.2, ["bank1", "bank2"]]`. `plan` writes one bed per place (city noise, wind up high, birds in the suburb, waves, crowd noise in the stadium, chatter in the bank, shop, office and museum, a washer hum in the laundromat, room tone at home), and the mix fades each one in and out with its scenes. New sounds in `public/audio/comedy`: impact, murmur, crowdamb, waves, washer, roomtone, birds (made by `tools/sfx/make_sfx.py`).
- **Stadium set:** `set: "stadium"`: a running track (six lanes, finish line, hurdles), stands with hundreds of people round the far side and both ends, floodlights and a big screen. The stands do the line's crowd action (cheer by default).
- **Bright daylight:** `time: "day"` is now a clear midday: blue gradient sky, a high white sun, a lighter grade.
- **Deadpan faces:** the hero's resting face and Chewbert's plain face are deadpan (half-closed eyes, flat brows, flat mouth). Everything else about how they look is unchanged; reactions (shocked, angry, happy, smug, chewing) still play on the hit.
- **Walking and running:** the leg cycle is a planted-foot gait: each foot stays put on the ground while the body passes over it, then swings forward, so feet never slide or sink. Checked numerically: 0 slide on planted feet, 4 cm hip bob walking, 6 cm running.
- **No clipping:** each set lists its furniture as floor circles; the hero, Chewbert and the crowd are pushed clear of them every frame, crowd members keep 0.55 m apart and clear of the hero and Chewbert, and in a chase the hero runs a lane beside Chewbert instead of through him. The smoke check counts 0 overlaps over 8,772 frames on every set.
- **Not checked here:** stills; this container can't run the renderer. Run `episode.py <dir> stills` on the PC to look at the new sets.

## Script switches (script.json)

| Field | What it does |
|---|---|
| `opener` | `"deal"` or `"you"`; `plan` sets it from the A/B schedule. |
| `say` (on a line) | The exact words sent to the voice, when the caption should read differently (e.g. `"Chew-bert"`). |
| `hear` | Extra "heard -> script" words for the hearing check, e.g. `{"shoe bert": "chewbert"}`. Common ones (Schubert → Chewbert, Lamborghini → Lambo) are in `tools/qwen-voice/pronounce.json`. |
| `beat` (on a scene) | `"Blink"` or `["Blink", 0.4]` puts a silence before that word. |
| `music` | `"tension"` or the bouncy default. |
| `look` | `{"creep": true, "moneyPile": true, "coldAfterTwist": true}`. |
| `era` | `"2010"` dresses the street sets as 2010. |
| `cut` (on a shot) | Cut to a tight angle on the hit word. |
| `sign` (on a shot) | Text on a sign beside the hero (`"WORLD RECORD"`), or a price tag (`"$3"`). |
| `bigCrowd` (on a shot) | Hundreds of people behind the hero (outdoor sets). |
| `ambience` | `[[sound, volume, [scene ids]]]`: a background bed under those scenes only. |
| `take` (on a line) | Pins that take so a rebuild never swaps it (`episode.py <dir> pin` writes these). |

## "Run the video engine" (what Claude does in chat)

1. Read `engine/playbook.json`, `engine/trends/latest.md` and `engine/learn/latest.md` if they exist.
2. **Hooks:** write about 12 offers (what Chewbert offers) into `samples/<dir>/hooks.txt`, run `hooks`, pick the top one unless a lower one is clearly funnier (say why).
3. **Script:** `samples/<dir>/script.json` with `comp: "EngineEpisode"`, in the channel format above, under 25 s, one `"twist": true` line near the middle, last line with `pause: 0` and no full stop so it runs into the hook, `engage` (question / choice / part2), `post`. Run `check` until it has no errors.
4. **Shots:** `plan <dir> --write`, read the plan, fix any line where the action doesn't fit, `check` again.
5. Commit and hand the owner the one command below.

## Owner's commands (PC)

```
python tools/episode.py samples/<dir> all
```
Voice + timing + render → `samples/<out>.mp4`. Engine episodes pass their script as props automatically.

What `voice` does now: 3 takes a line (5 for the hook), a hearing check on every take, and up to 5 fresh takes for any line that still fails. It warns about lines that still fail and **stops** if the hook still fails. The hook take is picked on clarity first, then speed. After the mix is built, the final sped-up voice is heard again (`finalcheck.json`).

Other steps: `pin` (freeze the picked takes), `stills` (one frame per hit word), `clean` (delete unpicked takes). `render` honours `RENDER_CONCURRENCY` (try 8) and `RENDER_GL` (angle, vulkan or egl), prints the render time, checks the loop seam and makes a preview under 30 MiB in `samples/<out>-preview.mp4` when the mp4 is bigger.

After posting (`python tools/episode.py samples/<dir> post`) the tool logs the upload in `docs/EPISODE_LOG.md`, records the video for the scoreboard and the A/B test, and prints the engagement comment (no emoji) and its command for you to read first; pin that comment in YouTube Studio (the API can't pin). `post` refuses to upload an mp4 that is already in the log; `POST_AGAIN=1` overrides that.

At 24 h and 48 h after each post: `npm run engine -- stayed <dir> <pct> --apv <avg % viewed> --views <views> --at 24` (then `--at 48`), from YouTube Studio.

Weekly: `npm run engine -- scout` and `npm run engine -- learn`. The learn report shows which opener won, the five lines that lost the most viewers and the next three pitches.

## Files

- `src/engine/plan.ts` — script/shot types, sets, cams, estimated timeline, beats.
- `src/components/three/scenes/EngineEpisode3D.tsx`, `src/compositions/EngineEpisode.tsx` — the renderer.
- `tools/engine/lib.ts`, `tools/engine/cli.mts` — hook scoring, rules, planner, scout, learning.
- `engine/playbook.json` — what the engine has learned (seeded with the owner's Studio numbers, Dec 8–10).
- `engine/scoreboard.csv` — one row per posted video: stayed %, avg % viewed and views, each also at 24 h and 48 h (`stayed24`, `apv24`, `views24`, `stayed48`…), comments, opener.
- `tools/qwen-voice/speech.py`, `pronounce.json` — how numbers, years and names are spoken and heard.
- `docs/EPISODE_LOG.md` — every upload; `docs/KIT_NOTES.md` — kit notes moved out of CLAUDE.md.
- `samples/engine-demo/` — the example (Chewbert's blink deal, "Goat: 52. You: 0.").

# Retention engine — "run the video engine"

The engine turns one idea into a finished Money Mistakes Short with as little PC work as possible.
Claude does the thinking in chat (steps 2–4); the owner runs two commands on the PC.

## The channel format (owner, Dec 11) — every Short

1. **Opener:** Chewbert stares into the camera: "Chewbert has a deal for you." then the offer (the first line always starts with that sentence; the hook lab scores only the offer).
2. **Middle:** the hero takes the deal and it goes wrong; one turn near the middle (`"twist": true`) holds viewers.
3. **Reveal:** one line lands on "It's always the goat." (the hero turns, Chewbert is lounging on the money). Put it in the last half, never as the last line.
4. **Loop + engagement:** the last line runs back into "Chewbert has a deal for you."; the engagement question goes in the description and the pinned comment (never on screen); the description ends with "Not financial advice. Goat advice."

**Overlays (owner, Dec 2026): captions and the bare money number only.** No "MONEY MISTAKES" label, no cards (comment / question / freeze labels), no "Goat: N. You: 0." scoreboard, no disclaimer line, no white flash. On-screen cards read as AI-made. This applies to every new video, engine or hand-built. The goat count is still tracked in `engine/playbook.json`.

`npm run engine -- check <dir>` refuses a script that breaks 1 or 3.

## What each part does

| Part | Where | What it does |
|---|---|---|
| Trend scout | `npm run engine -- scout` (PC) | This week's top niche Shorts, ranked by views per hour; trending title words go into the playbook. Uses `YOUTUBE_API_KEY` if set, else the existing YouTube connection. The key never goes through chat. |
| Hook lab | `npm run engine -- hooks <dir>` | `samples/<dir>/hooks.txt` holds one offer per line; each gets the opener in front and the offer is ranked against past "stayed to watch" results. Scores rank; they are not promises. |
| Script rules | `npm run engine -- check <dir>` | Under 25 s, hook ≤ 14 words, one twist at 35–70 %, last line runs into the first (loop), Chewbert in it, every line has a gold/red caption word, an engagement ending. |
| Shot planner | `npm run engine -- plan <dir> --write` | Gives every line a set, time of day, camera move, action (smash, spill, chase, goat eats…), hit word, money counter and sound effect. Twist gets a crash zoom + slow motion; the last line copies the first shot so the loop is seamless. |
| Renderer | `EngineEpisode` composition | Plays any engine script on the city kit with the usual hero and Chewbert. The camera never sits behind props: big blockers move the camera (`avoid`), small props between the camera and the hero are hidden for that frame (`clearView`). |
| Learning loop | `npm run engine -- learn` (PC) | Pulls views, % viewed, likes, comments, shares, subscribers and the retention curve per video; ties each drop-off to the exact line; learns which endings bring comments and subscribers. Writes `engine/learn/latest.md` and updates `engine/playbook.json`. |
| Stayed % | `npm run engine -- stayed <dir> <pct>` | "Stayed to watch" is only in YouTube Studio, not the API, so type it in; hook weights re-learn from it. |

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

After posting (`python tools/episode.py samples/<dir> post`) the tool prints the engagement comment command; pin that comment in YouTube Studio (the API can't pin).

Weekly: `npm run engine -- scout` and `npm run engine -- learn`, then `npm run engine -- stayed <dir> <pct>` for each new video's Studio number.

## Files

- `src/engine/plan.ts` — script/shot types, estimated timeline, beats, money counter.
- `src/components/three/scenes/EngineEpisode3D.tsx`, `src/compositions/EngineEpisode.tsx` — the renderer.
- `tools/engine/lib.ts`, `tools/engine/cli.mts` — hook scoring, rules, planner, scout, learning.
- `engine/playbook.json` — what the engine has learned (seeded with the owner's Studio numbers, Dec 8–10).
- `samples/engine-demo/` — the example (Chewbert's blink deal, "Goat: 52. You: 0.").

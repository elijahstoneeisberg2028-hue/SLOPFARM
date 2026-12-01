# Design system

The look: an independent financial-documentary studio. Charcoal and ink grounds, cream editorial type, muted gold for structure, crimson only for loss and alarm. Archival paper, terminal data and cinematic light, never neon or stock-template gloss.

## Palette (`src/design/tokens.ts`)

| Token | Hex | Use |
|---|---|---|
| ink | `#0A0A0B` | deepest ground, end card |
| charcoal | `#121214` | default ground |
| graphite / slate | `#1B1B1E` / `#26262B` | panels |
| cream | `#EFE6D2` | primary text |
| muted | `#8F897D` | secondary text, axis labels |
| paper / paperShade / paperInk | `#E6D9BC` / `#C9B993` / `#1E1A14` | archival documents, newspapers |
| gold / goldBright / goldDeep | `#C4A25C` / `#DDBF7A` / `#7A6332` | rules, labels, emphasis, positive values |
| crimson / crimsonBright / crimsonDeep | `#B0242C` / `#DA3A41` / `#5E1216` | losses, alarms, verdicts, falling markets |

Rules: crimson is never decorative, and there is no green for "up" (cream/gold instead). At most one accent glow per scene.

## Typography

| Role | Face | Setting |
|---|---|---|
| Display / headlines / names | **Newsreader** (variable, OFL) | 560–700, tracking −1.5%, line-height ~1.02; italics for emphasis |
| Labels, kickers, captions | **Archivo** (variable width) | labels: 640, stretch 76%, tracking 0.24em, uppercase; captions: 780, stretch 88% |
| Data, tickers, documents, dates | **IBM Plex Mono** | 400–600, tabular |

Headlines auto-fit their box (`fitWrapped`), measured after fonts load; overflow is reported to QC.

## Layout & safe zones (1080×1920)

- Content column x = 84 → 960 (keeps clear of the Shorts action buttons on the right).
- Channel bug y ≈ 120; case-file label top right; progress ruler y = 186.
- Subtitle baselines: `lower` y = 1335 (default), `top` y = 380, `middle` y = 960. The bottom ~20% is left for the Shorts UI.
- Visual stage: y 250 → 1150 when subtitles are lower; 520 → 1500 when they are on top; content is vertically centred in the stage.
- 8 px spacing grid; cards use 1 px rules at 14% cream, panels 2 px gold for evidence.

## Motion language (`src/design/motion.ts`)

- Entrance: rise 36 px + fade + focus pull (blur 8 → 0) over 22 frames with the documentary ease `cubic-bezier(0.16, 1, 0.3, 1)`; staggered 4–6 frames.
- Rules and lines draw on (scaleX / stroke-dashoffset). Stamps slam in with overshoot and −6° rotation.
- Numbers roll on an odometer, digit by digit. Charts reveal left to right with a glowing head and annotations that appear as the line reaches them.
- Camera: every scene drifts (`slow` 2.5% push, `push` 7%, `pull`), never static. Emphasis punch-ins add a brief push on key words (≤ +4.5 % × profile intensity, total scale ≤ 1.08; see ANIMATION_LIBRARY.md).
- Ambient life: film grain at 12 fps, drifting dust, a slow light sweep, flickering windows.

## Transitions

`ledger` (ruled bands wipe in), `wipe` (gold edge), `iris`, `slideUp`/`slideLeft`/`push` (with parallax darkening of the outgoing scene), `fade`, `dip` (to ink), `flash` (crimson flare, for the biggest reveal), `shutter` (gold-edged blades), `cut`. Each has a matching whoosh or impact.

## Subtitles

Editorial style: Archivo 780 cream with a hard drop shadow. Emphasised phrases switch to **Newsreader italic** in gold (`*…*`) or crimson (`**…**`); the spoken word gets a gold underline that draws on in sync; unspoken words wait at 50% opacity. Pages are 1–5 words, balanced across phrases, broken at punctuation and pauses, never across scenes. `boxed` and `minimal` styles are available, plus `punch` (uppercase condensed sans at 1.1× size, the spoken word on a gold block in ink, no underline) and `clean` (no underline, no dimming, a subtle shadow).

- **Auto-emphasis** (`captions.autoEmphasis`, default on): money (`£827 million`), percentages, years, large numbers and identifier-like numbers (`88888`) turn gold when the markup has not already emphasised them — markup always wins.
- **Safe zone** (`captions.safeZone: "shorts"`, default): the caption block stays inside x 84–960 and its bottom at or above y 1480; the line count is estimated from font size and text length and the block moves up when needed. `none` disables the clamp.

## Backgrounds

`charcoal` (top-left light pool), `spotlight` (overhead cone + dust), `vault` (warm floor glow), `terminal` (grid + amber scanline), `grid` (chart paper), `paper` (archival texture), `ink`. Optional `crimson` or `gold` floor glow, vignette and grain on every scene.

## Branding

- Mark: a gold ledger square holding a serif **IT**, cut by a falling crimson price line.
- Wordmark: INTERESTING **TRADES** (Archivo, stretch 72%, tracking 0.26em, TRADES in gold).
- Every video: corner bug, "CASE 00X · period" label, a ruler-style progress bar with one tick per scene, end card "Financial history, documented."
- With `branding.revealAfterHook` (default) the bug, case file and progress ruler stay off the hook frame and fade in from 0.2 s after the first narrated scene's narration ends (otherwise 0.4–1.0 s).
- Thumbnails: gold frame, case kicker, a crimson mono figure, a big Newsreader headline and the subject silhouette or illustration.

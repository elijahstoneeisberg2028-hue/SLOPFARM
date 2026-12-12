# Look overhaul: fix list after the first PC render (11 Dec 2026)

Your steps 1–9 on branch `look-overhaul` were rendered on the PC for the first time: 8 stills from each showcase. The stills are at
`samples/overhaul-check.jpg` on main; one row per showcase, in this order: Look, Faces, DressedRooms, Moves, Streets, Areas,
Buildings, Lair, CityAnims.

About 60% looks good. The lair, the dressed rooms, the casino, gym and newsroom interiors, the street kit and the night city
animations are strong. Keep them as they are. Fix the items below on the same branch, one commit per numbered group.
The rules in docs/OVERHAUL_BRIEF.md still apply.

You can't render, so for each fix describe in the commit message what the frame should show (subject, framing, colour).
The PC side re-renders and checks it.

---

## 0. Crash (fix first; nothing renders without it)

**0.1 Sky shader compile error.** In `kit/Look3D.tsx` (~line 470, the `GradientSky` fragment shader), `#include <colorspace_fragment>`
was on the same line as `gl_FragColor = ...;`. GLSL preprocessor directives must start their own line, so every scene with
a grade or `GradientSky` failed to compile and the render aborted.
- Fix: `gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}`.
- Then search every `ShaderMaterial` string in the new files (Look3D, Streets3D, CityFX3D, Areas3D, Lair3D, LairZones3D,
  CityAnims3D, Faces3D) for any `#include`, `#define` or `#ifdef` that isn't at the start of its own line, and fix them all.
- This was patched only in a local test copy, not pushed, so you must make the fix on the branch yourself.

## 1. Chewbert HD is missing (FacesShowcase, last two cards)

**1.1** Where Chewbert should be, the frame shows only a thin floating pole/stick and a flat shape at the top. Either the goat
body isn't rendering in `hd` mode, or the camera targets the wrong point or scale.
- Check that `Goat`/`Chewbert` with `hd` still mounts the body, head and legs.
- Check that the fur-clump instancing doesn't replace the body.
- Check the card's camera position against the goat's actual size.

**1.2** Old vs HD must show both goats side by side, full body, filling about 60% of the frame height, at the same scale.

**1.3** After the fix, the HD goat must keep the same silhouette as the old one, so he reads as the same character.
That means the same horn shape, ear position, body proportions and the green bow tie.

## 2. Faces framing (FacesShowcase)

**2.1 Old vs New:** both heroes are cut off at the frame edges and only half of each body shows. Frame both from the waist up,
side by side, with 10% margin on each side.

**2.2 Acting face** is good (eyes, brows, lids). Keep it. Show the 10 moods as clearly separate poses held for 0.8 s each,
so each one reads.

**2.3** In the hair + faces and uniforms line-ups, the back row is half hidden. Use two rows with the back row raised, or
one row with the camera pulled back.

## 3. Movement demos are unreadable (MovesShowcase, all 16 cards)

The whole reel is tiny figures far away on an empty beige floor, which shows none of the motion work. LAUNCH ARC, EFFECTS and
CAR SUSPENSION show nothing at all at the sampled frames.

**3.1** Every card needs a real set (a street, room or park from your own kit), not a bare plane. Movement only reads
against things that don't move.

**3.2** The camera must frame the subject at 40–60% of frame height. For a full-body move, use a medium-wide shot. For effects,
use a close shot.

**3.3** Each card must show its move clearly in the middle of the card, not just at the edges. Laid out per card:
- anticipation in the first 0.5 s
- the move from 0.5 to 1.8 s
- the settle up to 2.5 s

**3.4 LAUNCH ARC:** the camera follows the figure through the arc so it stays in frame.

**3.5 EFFECTS:** puffs, dust ring, sparks, steam, cartoon fire and flutter bills must each be big enough to see. At most
2 effects per card. Split the card if needed.

**3.6 BREAKAGE:** show the wood break / screen crack happening at the centre of the frame.

**3.7 CAR SUSPENSION:** a car at medium distance doing speed-up, brake with nose dip, and stop rock, filmed from the side.

**3.8 VILLAIN WALK:** the goat must be in front of and separate from the human figure, not overlapping it.

**3.9 REACTIONS:** each reaction must be held long enough to read, with the face visible.

## 4. Haze far too strong (AreasShowcase, CityAnims "Rising" and "2010 to 2026", Streets "Rooftops")

**4.1** DOWNTOWN, SUBURB, THE PARK, INDUSTRIAL, CITY HALL and AIRPORT are nearly white. Buildings 50 m away disappear into fog.
- Limit `DistanceHaze`/fog so that at 100 m it adds at most 25% haze colour.
- Fully white only beyond 400 m.

**4.2** Keep colours saturated. The midday preset reads washed-out grey. Target the look of the "Old Town" card: warm, clear,
with depth but not foggy.

**4.3 WATERFRONT** and **ROOFTOPS** are flooded orange. Lower the golden-hour grade strength by about half.

**4.4 2010 TO 2026** and **RISING** (CityAnimsShowcase) are almost all fog. Same fix as 4.1.

**4.5 CITY MIDDAY** (LookShowcase last card): the hero is tiny in a white frame. Put him at 50% frame height with the
street behind him.

## 5. Camera inside or behind objects

**5.1 LIFT** (DressedRoomsShowcase): the frame is solid black, because the camera is outside the closed doors or inside
a wall. Show the inside of the lift: the hero, the button panel and the floor display, with doors open or the camera inside.

**5.2 CLASSROOM:** the hero is hidden behind a desk with only his head showing. Move the camera above desk height, or put the
hero at the board.

**5.3 STREETS "City vehicles" and "Sky life":** a lamp/utility pole fills the foreground and blocks the subject. Before
each shot, check that nothing within 2 m of the camera crosses the frame centre.

**5.4 LANDMARK** (BuildingsShowcase): just a dark silhouette on dark blue. Light it: floodlights from below, lit windows and
a lit top. It's the city's hero building.

**5.5 THE MOUNTAIN / THE DIVE** (LairShowcase): flat dark shapes. Add a moonlit rim on the mountain, lit lair windows and
the door glow, so it reads as an evil lair from outside.

## 6. Smaller polish

**6.1 CLUB grade** (LookShowcase): it tints the whole frame pink, including the skin. Coloured light should hit the set and
the rim, with skin kept near natural.

**6.2 CHURCH and FIRE STATION** (BuildingsShowcase): washed orange. Same grade fix as 4.3.

**6.3 GYM:** the hero is far back and small. Bring him to the middle distance.

**6.4 NEWSROOM:** signs are cut at the frame edges ("N BRC", "BOAT NEWS"). Frame the desk so the main sign is fully readable.

**6.5 PRICES UP** (CityAnims): the $ price sign is good. Make the people bigger and nearer.

**6.6 Captions over the showcase cards** are fine for showcases only. Make sure none of these labels can show up in an
episode.

## 7. Before you finish

- `npx tsc --noEmit` clean.
- Yawn, Breath and EngineEpisode must render exactly as before (all new looks stay opt-in).
- No one-frame pops: every flicker, blink and light change eases over 3 frames or more.
- In `docs/LOOK_OVERHAUL.md` "Build status", list each fix above with its number and one line on what changed.
- Push to `look-overhaul` only. Don't merge to main and don't force-push.

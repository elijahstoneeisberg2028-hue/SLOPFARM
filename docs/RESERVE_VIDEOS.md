# Reserve videos

Finished Money Mistakes episodes that are NOT live. Each is already uploaded as PRIVATE with no schedule, so
posting one = open it in YouTube Studio and set it public (or ask Claude to schedule it:
`npx tsx tools/...` / `python tools/episode.py samples/<dir> post <ISO>` creates a NEW upload, so don't re-run it; ask for the existing id to be scheduled).

| Video | Private upload | Files | Notes |
|---|---|---|---|
| #45 "Would You Press It? $1,000,000,000 vs. The Goat" (The 1-Second Auction) | https://youtu.be/C1J-4hvhXqY (id C1J-4hvhXqY) | samples/auction/, samples/money-mistakes-45-one-second-auction.mp4, scenes/Auction3D.tsx, compositions/Auction.tsx | 17.8 s, camera orbited ~9 degrees. Unscheduled 9 Dec 2026 at the owner's request (was Wed 8:45 AM PST). The first version GJa0Knqn_zE was deleted. Known nits: plate text slightly clipped, 3 lines fail the exact hearing check ("Chewbert" -> "Schubert"). |
| #48 "You Sold Your Face for $1 Million. Chewbert Is Wearing It." | NOT uploaded (the scheduled upload 2EQImgAk1V4 was DELETED 9 Dec 2026 at the owner's request); upload a fresh copy with `python tools/episode.py samples/face post <ISO>` (check CLAUDE.md first) | samples/face/, samples/money-mistakes-48-sold-face.mp4, scenes/Face3D.tsx, compositions/Face.tsx | 18.4 s, red-carpet walk + ~1,400 instanced JUPITER INCIDENT 2011 posters, was scheduled 6 PM PST 9 Dec. Proposed fixes before posting: blank face on the hero, end question "WHAT'S YOUR FACE WORTH?", typo poster as rewatch clue, morning slot. |

Remove a row when it goes public.

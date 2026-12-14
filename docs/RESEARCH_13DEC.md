# Research findings, 13 Dec 2026

Five research agents (niche trends, Studio export, opening frames, engagement, loops) on the 13 Dec Studio export (`samples/channel-report/studio-13dec/Table data.csv`) and `engine/learn/latest.md`. Use these as context for every new Money Mistakes Short.

## Headline numbers (Studio, 28 days to 13 Dec)
- Channel: 230,361 views, 66.0% stayed, 96.4% avg viewed, 1,756 likes, 24 comments, 65 subs gained.
- Best: Tap 2010 75.3% stayed / 107.7% apv / 30.4K; Blink 69.0% / 16 subs; Backyard 71.0%; Heart Skips 70.6%; Breath 73.4%; Beatcoin 74.6%.
- Declining body-money run: Hiccup 62.9% (78.6 apv), Sneeze 61.6%, Asleep 57.5% (74.6 apv). All three opened 'But you never/can't X' with nothing happening on frame 0.
- Hook weights learned: per_unit +6.3, time_travel +5.6, crypto +5.6; Chewbert in the hook -5.1; pun -8.7.

## Openings / frame 0 (visual audit)

### Rules
- FRAME 0 = THE TRIGGER FIRING ON THE HERO. Open on the exact premise action at its most extreme pose: mouth fully open, cheeks puffed, heart huge and pumping, phone mid-tap, shovel mid-dig. Never a neutral or droopy face. If the script line is 'But you never X', still show X firing in frame 0. Yawn did and held 70.3%; hiccup, sneeze and asleep showed nothing and held 57-63%.
- PAYOUT VISIBLE AND FIRING AT LEAST TWICE BY 1.5 s, IN-WORLD (overlays stay banned). Each trigger fires a physical cash burst or rain, plus an in-scene 3D display (wall screen, register display, price sign, billboard) showing a dollar number that jumps on every trigger. Targets: breath ticked every 2 frames ($100K to $430K by 1.75 s); beatcoin went 1 to 3 BTC in 1.75 s; heartbeat popped +$50,000 on frame 0. Make the in-world number at least as tall as the caption, or the cash at least 25% of frame area.
- ONE PREMISE OBJECT DOMINATES FRAME 0: a single big, centred, readable thing at least 40% of frame width that states the deal on its own (heart, puffed face, eyes, phone plus register, shovel plus USB, clock). Mute test before posting: from frame 0 and the 1.0 s frame alone, a stranger can say what pays and what the money is.
- HERO OWNS 0-3 s; CHEWBERT ENTERS ON THE SIGNATURE LINE. Show the yellow-shirt hero clearly and from the front, with the full head inside the frame and nothing cropped at the top edge. No goat-first, aftermath or 'you just watched' openers: pizza 39.2% and face 49.3% both opened without the hero.
- ONE CONTINUOUS SHOT FOR AT LEAST THE FIRST 2.5-3 s. No cuts, whips or transitions before the deal line; pizza's whip at 0.9 s was the worst opening on the channel. A static camera, or one slow push-in or pull-back, is enough: Tap 2010 (75.3%) barely moves. Spend the motion on the trigger and the money, not the camera.
- SYNC PICTURE TO WORDS. The on-screen action must hit exactly when its word is spoken or captioned: trigger pose when the trigger word lands, money burst when the money word lands. Yawn put a second yawn on the caption 'YAWN' at 1.5 s. Aim for 2 to 4 trigger-plus-payout cycles inside 0-3 s.
- STRONG FIGURE-GROUND COLOUR. Put the yellow shirt and orange face against a contrasting cool or clean background (deep purple, sky blue, lavender, bright white store). Never cream or yellow wallpaper behind a close-up: hiccup and sneeze blended into the wall. No bloom haze or blown-out glow on faces (face, pizza). No empty black thirds.
- CLOSE-UP EXPRESSIONS MUST MATCH THE PREMISE. Puffed cheeks for breath, gaping yawn for yawn, sleeping or zonked for sleep. Blank white 'shocked' eyes read as fear and fight the premise (asleep, 57.5%). No masks, swapped faces or uncanny looks.
- CAPTIONS: 2-3 word chunks, white heavy font with black stroke, letters about 80-90 px tall at 1080x1920. Colour the money word and the trigger word yellow. Place them at 55-68% of frame height over the shirt or empty space. Never cover the mouth, eyes, premise object or in-world money display, and stay clear of the bottom ~22% (Shorts title/UI).
- CLEAN LOOP SEAM. Frame 0 must equal the last frame's pose and camera, and already be the trigger pose. Hiccup and sneeze opened on one stray pose that snapped to a different face and angle on frame 1. Check frames 0-5 against the final frame before upload.
- DON'T REPEAT THE SAME OPENING LOOK BACK-TO-BACK. Hiccup and sneeze used the identical living-room set, framing and neutral face a day apart and both dipped. Give each new upload a different set, colour and big premise object in frame 0, even inside a running series.
- Use frame 0 as the preview thumbnail of the whole deal. It should hold, in one still: hero mid-trigger, the trigger object big, in-world money visible, and a clean high-contrast background. Brightness and saturation are not levers (winners 107-200 luma, 22-58 saturation); the content of frame 0 is.

### Findings

VISUAL AUDIT OF OPENINGS: 13 Shorts, frames at 0.0/0.5/1.0/1.5/2.0/3.0 s plus 0.25 s strips, with ffmpeg signalstats on 0-2 s.
Mapping used: blink2 = money-mistakes-49-blink-pay.mp4 (17.43 s, matches the 18 s Studio entry), backyard = 42b, beatcoin = 51 (not v1). I added yawn (52) because it is the only Short made after overlays were dropped that still held 70%.
Scratch files (none in the repo):
- Tiles: C:\Users\Elijah\AppData\Local\Temp\claude\s\386456013928\scratchpad\tiles\<name>.jpg
- 0.25 s strips: C:\Users\Elijah\AppData\Local\Temp\claude\s\386456013928\scratchpad\strips\win3.jpg, win2.jpg, weak3.jpg
- Loop seams: C:\Users\Elijah\AppData\Local\Temp\claude\s\386456013928\scratchpad\loop\all.jpg

1) THE MEASURABLE PICTURE STATS DO NOT SEPARATE WINNERS FROM LOSERS
- Brightness (frame-0 average luma): winners 107-200, losers 123-166.
- Colour strength (saturation): winners 22-58, losers 27-56.
- Motion (average frame-to-frame change over 0-1.5 s): the best Short has the least. Tap 2010 is 1.03 and spend30 is 1.11 (nearly static). Beatcoin is 8.3. The losers sit at 4.7-6.0.
- Only pizza (39.2%) has a cut or whip in the first 1.5 s: 8 frames above the change threshold at 0.90-1.13 s, peaking at 59.
- Face size does not decide it either. Tap (75.3%) and backyard (71.0%) have a head under 10% of frame height; blink2 (69.0%) fills the frame with the face.
- Conclusion: what is shown in frame 0 matters, not how bright, colourful or busy it is.

2) WHAT EVERY WINNER (68-75%) HAS IN FRAMES 0-1.5 s
- tap 75.3%: medium-wide shot, hero already mid-action tapping his phone on a register. In-world "BITCOIN 8¢" sign and "$0.08" register screen. The premise reads from the still alone. Camera nearly static.
- beatcoin 74.6%: a giant glowing pumping heart about 60% of frame width, arms up, a coin flying out on each beat. Counter goes 1 -> 2 -> 3 BTC by 1.75 s. Warm sunset light.
- breath 73.4%: the face fills about 85% of the width with PUFFED CHEEKS (instantly reads "holding breath"). Money number ticks every 2 frames: $100K at 0.0 s, $130K at frame 5, $430K at 1.75 s, $630K at 3 s.
- backyard 71.0%: brightest frame (luma 200), sky blue and green. Full-body hero shovelling, USB stick dropping into the hole on frame 0, flag planted.
- heartbeat 70.6%: hero leaping on the couch with hands on head, popcorn exploding, "+$50,000" popping on frame 0.
- yawn 70.3%, no overlays: frame 0 is a wide-open yawn. Deep purple wall, the most contrast of any opener against the yellow shirt and orange face. Big green bills rain from 0.5 s. A second yawn lands at 1.5 s, exactly when the caption says "YAWN".
- blink2 69.0%: frame 0 is all face, so the eyes ARE the subject, with "$100,000 PER BLINK".
- spend30 68.3%: hero holding cash out while a 0:30 clock ticks.
- Shared traits:
  (a) The money trigger is visibly happening on the hero in frame 0.
  (b) One big object that states the premise (heart, cheeks, eyes, phone + register, shovel + USB, clock).
  (c) The money is visible as a number or physical cash, and in 7 of 8 it changes during 0-1.5 s.
  (d) One continuous shot to at least 2-3 s.
  (e) The hero, not the goat, owns frame 0.

3) WHAT THE WEAK ONES DID
- hiccup 62.9% (strip weak3 row 1):
  - Close-up of a NEUTRAL, droopy-eyed face for all of 0-1.75 s. No hiccup ever happens on screen.
  - The only money is a few faint bills in the top-left corner.
  - Orange face and yellow shirt against cream/yellow wallpaper: the colours blend together.
- sneeze 61.6%:
  - Identical living-room set, framing and neutral face as hiccup, uploaded the next day.
  - Frame 0 is a single stray sneeze pose. The caption covers the open mouth, and on frame 1 it snaps to a neutral face.
  - No sneeze until 1.75 s. Money is barely visible.
- asleep 57.5%:
  - Wide white shocked eyes and an open mouth. That reads as scared or awake, the opposite of "fall asleep".
  - Head sits on the top edge of the frame, and the grey/brown palette is flat.
  - The cash stacks are big (good), but the sleep trigger only flickers at 1.5 s.
- All three use the "But you never/can't X" line. The picture shows the trigger NOT happening, so nothing happens on screen.
- Yawn used the same structure but showed the yawn anyway, and held 70.3%.
- Comparison: Shorts made after overlays were dropped (yawn, hiccup, sneeze, asleep) average 63.1%. The 7 counter-era winners average 71.6%. Once the overlay counter went, the money also left the picture unless it was physically raining (yawn).
- face 49.3%: the hero is absent. The goat wears a square face that does not match the hero's round head. Bloom haze washes the frame out, and it is uncanny.
- pizza 39.2%:
  - Opens on the goat with a blown-out glowing head and a black top third.
  - The hero is absent until 2.0 s, and even then tiny and from behind.
  - Whip transition at 0.9 s, and an aftermath hook ("You just watched").

4) CAPTIONS
- Every Short uses the same style: 2-3 word chunks, white heavy font with black stroke. The letters are about 4.4% of frame height (about 85 px at 1920), with a yellow or red keyword.
- Vertical position (59%, 67% or 77% of frame height) does not track stayed %.
- The real problem is overlap: in sneeze frame 0 the caption hides the mouth, which is the action.
- The 77% position also sits close to the Shorts title/UI area at the bottom.

5) TIMING OF THE SPOKEN WORDS
- The money word is spoken at 0.5-1.0 s in winners and losers alike. The trigger word ("blink" / "hiccup" / "sneeze" / "fall asleep") lands at 1.5-2.0 s in both.
- So the audio timing is already equal. What differs is whether the PICTURE explains the deal before the words finish.
- None of the past Shorts combined every winning trait at once. The rules below stack all of them, which is the route from 75% toward 90%.

## Engagement: comments, subs, likes

### Rules
- End each Short with one in-story question from Chewbert that can be answered in one word and also starts the loop. After 'It's always the goat.' and the YOU 0 | GOAT N board, Chewbert turns to camera holding the same contract or cash seen at frame 0 and says 'Your turn. Deal?' (about 1 s). Hard cut to frame 0, 'You get $X every time you Y...', so the replay is the viewer taking the deal. Never say 'comment', 'like' or 'subscribe' out loud.
- In the other Short, test a deadpan statement viewers will want to argue with instead of a question: 'And you'd still take it.' then loop to 'You get $X...'. That gives a clean A/B: question vs statement.
- Owner posts and pins a comment within 5 minutes of upload that repeats the spoken choice with one-word answers, e.g. 'Would you take Chewbert's deal? YES or NO'. Reply to and heart every comment in the first 60 minutes. Around 24 h, pin the funniest viewer reply instead.
- Build one rule into each premise that viewers will try to beat in the comments ('unless someone sees you' / 'only while...'). The hero uses the dumbest workaround, and the clever loophole is never said, so viewers post it. Blink and Backyard, our two most-commented big Shorts, both have this shape.
- Hide Chewbert in the first 1.5 s shot (small, funny, same prop or pose as the reveal) and pay it off with 'He was there from the start.' That sends viewers back to rewatch (helps the 130% APV goal) and draws timestamp comments. Keep it comic, never creepy.
- Make the scoreboard the reason to subscribe. The pinned comment or description says 'YOU 0 | GOAT N. Subscribe for the day it says YOU 1.' Set the Shorts 'Related video' link on both new Shorts to Tap 2010 (best stayed %). Make a non-serial 'It's Always the Goat' playlist and feature it on the channel page. Convert it to a Shorts series with the 'watch series' button once the channel is in the Partner Program.
- End the description with 'Give Chewbert his next deal. Best reply becomes a future Short.' then 'Not financial advice. Goat advice.' When a viewer's premise is used, credit them in the voiceover or description, not with the reply-with-Short comment sticker (it breaks captions-only).
- Put a question at the end of the title on only one of the two Shorts (e.g. '...Would You Take It?'), since the feed shows titles. Compare comments per 1K against the other.
- Do not use: spoken like/subscribe/comment asks, 'part 2' or cliffhangers (they break the loop), deliberate mistakes, giveaways or 'comment to win' (against YouTube's fake-engagement and spam policies), or number-pick or quiz prompts (they read as maths lessons).
- Judge each Short in Studio at 24-48 h on rates per 1K views. Targets at 500K views: likes 2.0 (already met at 3.6-9.8), comments 0.20 (now 0.08), subs 1.0 (now 0.25; best 0.54 on Blink). Expect all three rates to drop by about 20-35% as views scale.

### Findings

ENGAGEMENT RESEARCH: comments, subs and likes for Money Mistakes (read-only; no repo files changed)

1) WHERE WE STAND (Studio export, 13 Dec, 28 days)
- The 11 Shorts with 5K+ views add up to 173,897 views and 85,287 engaged views. Across them: 990 likes (5.7 per 1K views), 14 comments (0.08 per 1K), 43 subs (0.25 per 1K) and only 2 shares. Whole channel: 24 comments (0.10 per 1K), 65 subs (0.28 per 1K), 1,756 likes (7.6 per 1K).
- Biggest Shorts:
  - Tap 2010: 30.4K views, 3.6 likes per 1K, 1 comment, 5 subs.
  - Blink: 29.6K views, 151 likes, 4 comments, 16 subs (0.54 per 1K, the best sub rate of any big Short).
  - Backyard: 23.0K views, 225 likes (9.8 per 1K), 6 comments (the most on the channel).
  - Heart Skip: 22.4K views, 0 comments, 6 subs.
- Our rates fall as views grow (Spearman rho: likes per 1K vs views = -0.61, likes per 1K vs stayed % = -0.43). Small Shorts get 15-30 likes per 1K; the 20-30K Shorts get 3-10.
- What the owner's targets need per 1K views at 500K views:
  - Likes: 1,000 = 2.0 per 1K. We already beat this at 20-30K scale (3.6-9.8 per 1K), so likes come on their own if the views come.
  - Comments: 100 = 0.20 per 1K. That is about 2.5x our big-Short rate (0.08).
  - Subs: 500 = 1.0 per 1K. That is about 4x our big-Short rate (0.25) and 2x our best (Blink 0.54). This is the hardest target.

2) OUTSIDE BENCHMARKS
- OverseerOS comments study: 16,063 Shorts, Sep-Oct 2026, overseeros.com/blog/good-comment-to-view-ratio-youtube-shorts.
  - Median 0.518 comments per 1K views; 25th percentile 0.108.
  - Shorts of 1-30 s: median 0.269. Shorts with 100K-999K views: median 0.342.
  - Within the same channel, Shorts with 100K+ views get 0.635x the comment rate of their 10K-99K Shorts.
  - So we sit at roughly the bottom quartile, and 0.2 per 1K at 500K views is a median-level result, not a moonshot.
- OverseerOS likes study: 17,185 Shorts, overseeros.com/blog/good-like-to-view-ratio-youtube-shorts.
  - Median 20.8 likes per 1K; Shorts of 1-30 s: 14.6; Shorts with 100K-1M views: 18.0. Same-channel ratio for bigger Shorts: 0.80x.
  - Our 3.6-9.8 per 1K is low, partly because Shorts views count every replay since 31 Mar 2025 (techcrunch.com/2025/03/26/youtube-is-changing-how-youtube-shorts-views-are-counted). Our 100%+ APV loops inflate views. Per engaged view our like rate is 11.6 per 1K.
- Large study of 9.9M Shorts (arxiv.org/abs/2403.00454): Shorts get more likes per view but fewer comments per view than long videos.
- Sub-rate benchmarks are all vendor figures and disagree:
  - Fluxnote: 0.5-5 subs per 1K Shorts views.
  - Stripo: about 1.7 per 1K.
  - vidIQ (relayed by a Rosetta post): about 505 views per sub, roughly 2 per 1K.
  - On any of these, our 0.25 is low.
- YouTube does not publish weights for comments. Its recommendation help page lists appeal, engagement and satisfaction (support.google.com/youtube/answer/16559650). Asking viewers to comment, like or subscribe is explicitly allowed. Offering rewards for engagement is not (spam policy: support.google.com/youtube/answer/2801973; fake engagement policy: support.google.com/youtube/answer/3399767).

3) TACTICS RANKED BY EXPECTED EFFECT
Evidence strength is in brackets. Most evidence is practitioner or vendor, not controlled tests, so the multipliers are my estimates.

#1 In-story binary "deal" question as the last spoken line, plus the same question pinned. Est. comments 2-4x. [moderate]
- Evidence:
  - Practitioners agree that specific, low-effort either-or prompts beat vague "thoughts?".
  - MilX: "the easier it is to answer, the more replies".
  - GhostShorts claims "would you rather" gets 10-50x the comments, with no method given.
  - In an arXiv preprint on about 10K brand TikToks (arxiv.org/abs/2606.16053), call-to-action type had the largest modelled effect on comments, led by engagement bait at about +10.6 comments. Treat as provisional.
  - Virlo's list of the most-commented Shorts: every top one uses a one-word, zero-effort ask or a shared goal.
- Fit: the channel's whole format is "Chewbert has a deal for you", so "Deal?" is native, not bolted on.
- Loop: Chewbert, to camera: "Your turn. Deal?" cuts to frame 0, "You get $X every time you Y...". The replay is the deal starting, so it works as words, picture and story.
- Our only "Would You Press It?" title (auction) shows 0 views in the learning log and is not in Studio, so there is no channel data either way.

#2 An "indirect friction" statement instead of a question. Est. comments 1.5-3x; can stack with #1. [weak-moderate]
- A deadpan claim viewers want to argue with, e.g. "And you'd still take it." It then loops into "You get...".
- Vendor blogs say debatable statements beat direct "comment below" asks. Unverified.
- It never sounds like an outro. Subscribr says clear outro signals cause swipes.

#3 Loophole-bait premise. Est. comments 1.5-2x and it supports stayed %. [weak, but on-channel]
- Give the premise one rule that viewers will try to beat in the comments ("unless someone sees you", "only in 2010"). The hero uses the dumbest workaround, and the smart one is never said.
- Our two most-commented big Shorts both have that shape: Blink (4 comments, 16 subs) and Backyard (6 comments).

#4 Spot-the-goat: hide Chewbert in the first 1.5 s shot and pay it off at the end ("He was there from the start."). Est. +APV, +comments with timestamps. [anecdotal]
- This raises rewatches, which helps the 130% APV target, and draws timestamp comments.
- Lore-dissection comments drove Skibidi Toilet and Amazing Digital Circus (cartoonbrew.com/animators/dafuqboom-youtube-alexey-gerasimov-skibidi-toilet-230239.html; blog.youtube/creator-and-artist-stories/amazing-digital-circus). No hard rate data.
- Must stay funny, not creepy.

#5 Series and lore as the reason to subscribe. Est. subs 1.5-3x; the biggest lever we have for subs. [direction well supported, sizes unverified]
- Vendor figures: series convert 67% better; cliffhangers 3-5x. Both unverified.
- New YouTube feature, Sep 2026: Shorts series (support.google.com/youtube/answer/16590581). A "watch series" button appears on episodes in the feed and opens a swipeable series feed. Non-serial is the default.
  - TechCrunch says it rolls out to YouTube Partner Program creators (techcrunch.com/2026/09/23/youtubes-new-short-series-feature-brings-episodic-viewing-to-shorts/). At 96 subs we are probably not eligible yet.
  - Fallback: the "Related video" link under the channel handle works for any channel (support.google.com/youtube/answer/14075157). Point it at the best Chewbert Short.
- The YOU 0 | GOAT N board is already a running series counter. "The day it says YOU 1" is a subscribe promise that costs no screen space.

#6 Owner comment handling. Est. comments +10-30%. [weak]
- Pinned question: AIR claims up to 30% more replies (unverified).
- Reply to and heart comments in the first hour; a pinned question with no creator replies loses momentum (Webiano).
- Later, pin the funniest viewer reply.

#7 "Give Chewbert his next deal" ask, plus making a viewer's premise into a later Short. Small effect on these two Shorts; builds comments and subs over time. [YouTube-recommended, no numbers]
- YouTube's own post (5 ways to grow with Shorts, Jul 2026) recommends polls, Q&A and video replies to comments. With a video reply, the commenter gets a notification.
- Catch: the reply-with-Short feature puts a comment sticker on screen, which clashes with "captions only". Credit the viewer in the voiceover or description instead.

#8 A question at the end of the title. Low-medium, untested.
- The title shows in the feed's UI, so it is not an overlay card. Test it on one of the two Shorts only.

AVOID
- Spoken "like / comment / subscribe". It is an outro signal and the retention dips are anecdotally reported.
- "Part 2" or cliffhangers. They break the required loop and risk a weak payoff.
- Deliberate mistakes. Descript lists this as a bad tip and IMPACT warns about credibility; it also clashes with the voice-accuracy rule.
- Giveaways or "comment to win". Rewards for engagement are against YouTube policy.
- Number-picks or quizzes. They read as maths lessons.

SHARES ARE NEAR ZERO (2 in 174K views), a separate gap.

TEEN ANGLE (inference, no source found): one-token replies (YES/NO, W/L) suit a 13-17 male feed audience better than open questions.

SOURCES
overseeros.com comment and like studies; arxiv.org/abs/2403.00454; arxiv.org/abs/2606.16053; techcrunch.com Shorts view-count change 2025 and Shorts series 2026; support.google.com/youtube answers 16590581, 14075157, 16559650, 2801973 and 3399767; blog.youtube/creator-and-artist-stories/grow-youtube-channel-interactive-shorts; virlo.ai/blog/most-commented-youtube-short; ghostshorts.com/blog/how-to-make-would-you-rather-videos-for-tiktok-2026; fluxnote.io/guides/youtube-shorts-to-subscribers-strategy-2026; research.stripo.email/youtube-benchmarks; subscribr.ai/youtube-strategy/youtube-shorts-low-watch-time-boost; air.io pinned-comment study; milx.app pinned-comment guide; descript.com/blog/article/worst-youtube-tips; impactplus.com/blog/youtube-mistakes; journalism.co.uk/are-call-to-actions-on-social-videos-worth-it/.

Scratch scripts: C:/Users/Elijah/AppData/Local/Temp/claude/s/386456013928/scratchpad/eng.py and C:/Users/Elijah/AppData/Local/Temp/claude/s/386456013928/scratchpad/agg.py

## Loops and avg % viewed

### Rules
- LENGTH: target 16.0 s total (hard window 15.5-17.5 s), about 64-70 spoken words at tempo 1.2 (about 4.2 words per second). Every second over 16 s raises the replay seconds needed for 130% (about 0.35 x length). Never pad: the final word ends on the last 1-3 frames of the video (loop line pause = 0).
- TIME BUDGET (16 s): 0-2.8 s hook ('You get $X every time you Y. But you never Y.', money word by 1.5 s) | 2.8-4.5 s 'Don't worry. Chewbert has a deal for you.' | 4.5-6.0 s catch rule | 6.0-10.8 s escalation chain of 3-4 beats at 1.1-1.5 s each | 10.8-12.0 s 'Balance: zero.' (twist at about 70%) | 12.0-13.3 s 'It's always the goat.' with the real 3D YOU 0 | GOAT N board standing in the shot | 13.3-16.0 s one bridge line that sets up the opening again.
- WORD LOOP (sentence split): the last line is an unfinished clause and the hook's first words complete it. Read last line + first line aloud as one sentence; it must be grammatical AND causally true. Proven bridges are 'So' (Tuesday, 272%), '...notice that' (Price99, 114%) and '...which is why' (Speed Bump, 116%). A non-causal bridge does nothing: Asleep's 'guard it all night, which is why' gave 74.6%.
- STORY LOOP: the ending must CAUSE the opening's problem half. Example: the goat takes your ability to Y, so 'you never Y'. Then the replay's 'Don't worry. Chewbert has a deal for you.' plays as the punchline of round two (the scam restarts). Template bridge: '[goat keeps the money and takes your Y]. So now' + 'You get $X every time you Y. But you never Y.' Alternative: 'He slides you a new contract. It says:' + hook.
- NEVER CLOSE THE STORY BEFORE THE SEAM: no closing tag after the reveal ('He just says, bless you', 'he's right behind you', 'now he's yawning at you' gave 75-96% APV). The reveal flows straight into the bridge within 1.5 s, and the bridge opens a new question. Put no engagement question, call to action, goodbye, 'the end' beat, held scoreboard, freeze or slow-down in the last 3 s. The engagement question goes in the pinned comment and description only.
- PICTURE LOOP: from 'It's always the goat.' on, the camera travels back so the last frame is exactly the frame-0 composition (same camera, hero pose, cash stack, lighting), with the board in the reveal shot before that. Keep the engine's seam check at a similarity score of 0.95 or higher. It is necessary but not sufficient: four Shorts at 0.95 still got 75-96%.
- SOUND LOOP: no silence at the seam. Loudness of the last 0.4 s within about 2 dB of the first 0.4 s; music bed continuous across the cut (render the bed as a seamless loop of exactly the video length; no final stinger or closing note). Generate the bridge in the same TTS take as the hook's first words (e.g. 'So now you get fifty thousand...') and keep only 'So now', so it carries rising mid-sentence intonation instead of a final fall.
- REWATCH BAIT 1, the goat was there all along: Chewbert is visible but unannounced in frame 0 and in every escalation shot (small in the background, playful, e.g. munching behind the cash stack or in a crowd; never creepy, never an overlay arrow). 'It's always the goat.' then sends viewers back to spot him. This also seeds comments like 'he's at 0:02'.
- REWATCH BAIT 2, density: 11-12 caption beats in 16 s (about 0.7 beats per second, Tuesday's pace), each beat visibly caused by the one before, money climbing in 3D cash or in-world screens. The opening 6 s must also be worth seeing twice: the replay is where 130% is won or lost (about 5.6 s of replay per stayer at 16 s).
- REWATCH BAIT 3, meaning flip: the bridge adds one new detail that changes how the opening plays on the second pass. Tap 2010's 'This time with your watch.' gave 75.3% stayed + 108% APV, the best mix on the channel. Max 1-2 such details, each readable in 0.5 s, all in 3D (captions-only rule).
- LOUDNESS: master to about -14 to -16 LUFS integrated with the first word at full level. The newest Shorts (Hiccup, Sneeze, Asleep) sit at -20.7 to -22.6 LUFS and about -25 dB in the first 0.4 s, against about -19 LUFS / -14 to -19 dB for the hits, and their stayed % fell. This is a correlation, not proven cause, but there is no upside to being quiet.
- NEVER TRADE STAYED % FOR LOOPS: views track stayed % (rho +0.87) far more than APV (+0.31). The first frame stays the clean 'You + premise + money' hook; no aftermath or mid-action opener (Pizza, 39% stayed). The bridge lives only in the last 1.5-2.7 s.
- MEASURE: read Studio APV at 2 h and 24 h. APV drops as reach grows (Speed Bump about 180% early to 116% at 7K views; Yawn 99% to 92% in a day), so an early reading of about 150% or more is needed to finish near 130%. A flat or rising end on the retention curve confirms the loop works.

### Findings

LOOPS AND AVG % VIEWED (APV): channel data from the Studio export of 13 Dec, plus web research

1) What APV measures here. For Shorts, Studio computes APV and average view duration over engaged views, meaning only the viewers who stayed. Swipers are left out (sources: ContentStudio and YouTube Help). Our own numbers agree. For Tap 2010, watch time divided by engaged views is 112% of its length, against a reported APV of 108%. Divided by all views it is only 56%. So 130% APV means the average viewer who stays plays the Short 1.3 times. If about 95% of each Short is watched on the first pass, the replay has to hold each stayer for about 0.35 x the length:
- 15 s Short: about 5.3 s of replay
- 16 s: about 5.6 s
- 18 s: about 6.3 s
- 20 s: about 7 s
- 25 s: about 8.8 s
At 16 s, the replay has to carry stayers through the hook (0 to 2.8 s), through "Don't worry. Chewbert has a deal for you." (ends about 4.7 s) and into the catch line.

2) Channel APV facts. The 43 Shorts with at least 300 views were compared using Spearman rank correlation (rho), where +1 means the two always rise together.
- Views track stayed % strongly (rho +0.87) and APV only weakly (rho +0.31). APV and stayed % are nearly independent of each other (+0.31). APV and length lean slightly negative (-0.25).
- 130%+ APV has only happened on small, low-stayed Shorts:
  - Tuesday: 271.7% APV, 43.5% stayed, 1.1K views, 27 s, average view duration 1:13
  - Santa: 210% APV, 48.6% stayed, 947 views, 20 s
- Among Shorts with 65%+ stayed, the best APV is 116%:
  - Speed Bump: 115.9%, 20 s
  - Banana: 115.1%, 29 s
  - Tap 2010: 107.7%, 23 s
  - Brick 2016: 103.3%
  - Spend30: 100.2%
  - Blink: 100.1%
  - Heartbeat: 99.3%
  - Breath: 98.1%
  - Backyard: 95.0%
- APV drops as reach grows. Speed Bump read about 180% early and settled at 116% at 7.1K views. Yawn went from 99% to 92% in one day. To end near 130% at scale, the first 1-2K views probably need to read about 150% or more.

3) The type of loop alone did not move APV. I sorted every script by how it ends. Median APV for the Shorts with 65%+ stayed:
- "Bridge" (the last line is unfinished and the first line completes it): 99.3% (Speed Bump, Brick, Heartbeat, Backyard, Buy Low)
- "Restart" (a full sentence that sets up the opening again): 100.2% (Banana, Tap 2010, Spend30, Bank, Pocket)
- "Punch" (ends on a punchline with no loop): 98.1% (Broke 2010, Blink, Breath, Beatcoin, Yawn)
The visual seam is also not the bottleneck. Asleep, Sneeze, Hiccup and Yawn all passed the engine's first-frame-vs-last-frame similarity check at 0.95 ("seamless"), yet their APV was only 74.6%, 96.4%, 78.6% and 91.9%.

4) What the 110%+ Shorts actually had in common:
- **The ending causes the opening, and the joined sentence is grammatical.**
  - Price99: "Tomorrow, you walk in and notice that" + "Every price ends in 99." = 114%.
  - Tuesday: "So" + "You sell next Tuesday..." = 272%.
  - Speed Bump: "...steal his last speed bump, which is why" + "You buy a speed bump..." = 116%.
  - Mansion and Banana: the ending repeats the same mistake in the hook's own words = 113% and 115%.
  - Tap 2010: "This time with your watch." changes how "You tap your phone to pay" plays on the replay; this gave 75.3% stayed and 108% APV, the best mix of the two.
- **Density.** Tuesday packs 20 linked beats into 26 s (about 0.77 beats per second) and got 2.7 plays per stayer. The recent formula Shorts run 9-10 beats in 17-20 s (about 0.5 beats per second).
- **A rich world to re-check.** The playbook notes that the bigger city set lifted rewatches on Speed Bump.

5) Why the current formula Shorts underperform on loops:
- **The story closes before the video ends.** "It's always the goat." lands at 14.4 to 17.7 s, followed by a tag that closes the story: "He just says, bless you.", "And he's right behind you.", "And now he's yawning at you." That ending gives the viewer closure, so they swipe at the start of the replay.
- **Asleep's bridge didn't make sense.** "So you guard it all night. Which is why" + "You get a million dollars every time you fall asleep" is not causal, and it got 74.6% APV.
- **The formula Shorts did worse than the earlier money-for-a-body-action ones on both stats.** Averages:

| Shorts | Stayed | APV |
|---|---|---|
| Formula: Yawn, Hiccup, Sneeze, Asleep | 63.1% | 85.4% |
| Earlier: Heartbeat, Blink, Breath, Beatcoin | 71.9% | 97.7% |

- **Side finding (correlation only, not proven to cause the drop): the newest three are quieter.** Hiccup, Sneeze and Asleep measure -22.6, -21.7 and -20.7 LUFS, against -18.5 to -19.7 for the hits. Their first 0.4 s is about -25 dB, against -14 to -19 dB for the hits. YouTube does not boost quiet uploads.

6) Timing budget, measured from timeline.json at tempo 1.2, which runs about 3.8-4.4 words per second:
- Hook: 2.7-3.1 s
- Deal line: about 1.8 s
- Catch line: about 2.0 s
- Each escalation beat: 1.4-2.6 s
- "You check your balance. Zero.": about 1.4 s
- "It's always the goat.": about 1.2 s
- Loop line: about 1.3 s
With the required lines and 3-4 escalation beats, the floor is about 15.5-16 s.
- The trending animated comedy Shorts in the 12 Dec scout run 13-23 s (Hello Mom 22 s / 17.6M; Commas Matter 23 s / 7.1M; It My Turn 13 s / 2.1M; When Friends Work Together 14 s / 1.8M).
- Our only Shorts of 15 s or less (Face, Pizza, Catapult, Piggy, Haircut) flopped because of their premises, not their length.
- Sneeze (17 s) had the best APV of the formula Shorts at 96.4%.
- The ideal length is 16 s, within a 15.5-17.5 s range. Above 18 s, every extra second raises the replay seconds needed.

7) Web research. These are practitioner sources, not controlled studies. They agree on the following:
- The most-used technique is a sentence split across the cut: the last line is completed by the first.
- Write the ending first.
- Combine a narrative loop with a visual match (last frame = first frame) and continuous audio.
- Kill hard stops, freeze frames, goodbyes, call-to-action lines, closing music notes and visible resets.
- Loops work best under about 20-25 s and rarely work above 35 s.
- Wellness Shorts average about 1.16x their length (Dash Social, via eMarketer).
- One animator's APV went from 96.8% to 187.1% after he started looping (single anecdote, via vidIQ).
- Loops add views but not engaged views.
Sources:
- https://contentstudio.io/blog/youtube-shorts-analytics-guide
- https://support.google.com/youtube/answer/9314415
- https://vidiq.com/blog/post/double-youtube-watch-time-looping-shorts
- https://virvid.ai/blog/looping-structure-shorts-retention-2026
- https://shortsfast.com/blog/write-a-loop-ending-for-youtube-shorts/
- https://www.capcut.com/create/looping-narrative-hooks-watch-time
- https://www.bizcommunity.com/article/the-30-second-rule-what-goes-viral-decided-by-algorithms-172566a
- https://www.emarketer.com/content/emarketer-exclusive-data-shows-wellness-brands-dominate-youtube-shorts-engagement
- https://www.skool.com/communitybuilders/how-to-make-any-short-go-viral

Files used:
- C:/Users/Elijah/Desktop/it/SLOPFARM/samples/channel-report/studio-13dec/Table data.csv
- C:/Users/Elijah/Desktop/it/SLOPFARM/samples/{tuesday,santa,speedbump,asleep,sneeze,hiccup,tap-2010,...}/script.json and timeline.json
- C:/Users/Elijah/Desktop/it/SLOPFARM/samples/*/finalcheck.json and render.out (loop seam check)
- Analysis script: C:/Users/Elijah/AppData/Local/Temp/claude/s/386456013928/scratchpad/loops.py
- Analysis output: C:/Users/Elijah/AppData/Local/Temp/claude/s/386456013928/scratchpad/loops.json

## Niche trends this week

### Rules
- Use the hottest teen format of the week, the rule-world ("every time X, you get $Y"), but in our 15-20 s version. Keep the HARD first line: "You" + rule + money in one sentence, e.g. "You get $10,000 every time someone in your town says [word]." Never open with "In this town" or a fragment.
- Make the trigger something OTHER PEOPLE do (say a common word, laugh, clap, say no), not another body function of yours. The body lane is flattening (Hiccup 62.9%, Sneeze 61.6%, Asleep 57.5% vs Breath 73.4% and Beatcoin 74.6%), and social triggers give crowd escalation plus a hero exploit.
- Pay off the rule on screen by 1.5-2 s: the first trigger happens and a big 3D cash stack or coin pops onto the hero, in-world. playit gets its giant coin pop at 2 s and the HUSS video floats a 3D "$1" sign over the avatar by 1.5 s. Frame 0 is a bright, saturated, wide low-poly town or room with the cash already visible (DeyX shows the open cash briefcase at frame 0).
- Escalate in 3 quick beats (exploit, crowd, chaos), then Chewbert turns the rule against you. The goat is the loophole (he triggers it, owns the word, or gets paid instead). Say "It's always the goat." with the real 3D YOU 0 | GOAT N board. Viewers' loophole comments ("could've just said I refuse", 811-like "mom isn't a name") prove a rule with a loophole feeds the comment section.
- Build a seamless loop: the last frame equals frame 0 and the last line runs straight into the first. BloxXtreme's 67-comments-per-1K Short ends on its exact opening frame. Our only APVs over 100% are loops (Tap 107.7%, Speed Bump 115.9%). 130% APV needs 15-18 s plus a loop.
- Hide a Chewbert easter egg in frame 0 (in the background, already holding the money) that you only notice on the loop. "Did anyone notice..." is the top-liked comment type on playit's 2.1M Short, and it drives rewatches.
- Add a comment mechanic, because pure stories get 0.05-0.5 comments per 1K (we get 0.10) while choice and team prompts get 2-68 per 1K. The owner pins two first comments, "TEAM YOU 👇" and "TEAM GOAT 👇" (HUSS team comments drew 1,000 replies each). Optionally the in-world scoreboard or Chewbert's sign asks a numbered pick. No question-only endings or description questions (1 comment on 30K).
- For subs, sell the rivalry as a series: the title or description carries a running count ("Goat: N. You: 0.") and every Short ends with the goat one point ahead. Serial framing ("Part 1-4" Sheru stories at 986K/295K/128K/111K) is what turns swipers into followers. Ask for nothing on screen.
- Title = the first line, with stakes plus a twist clause, in the Rulo Town pattern ("Every Time You Say No, Your Legs Grow Longer. I've Never Said No."): e.g. "You Get $10,000 Every Time Someone Says Bro. The Goat Learned to Talk." Add a #goat hashtag to ride the GOAT slang, but never make GOAT a pun in the hook.
- Don't use HUSS, "someone says your name", GTA/Roblox branding, double meanings like "crack", penny-doubled or pizza-bitcoin. They are other creators' premises, peaking memes or familiar premises. Borrow the feeling (grind vs party, car chaos, December words), never the premise.
- Keep the house style: tempo about 1.2, deadpan Chatterbox voice, captions only, a smooth zoom punch instead of flashes, no swears or bleeps. The description ends "Not financial advice. Goat advice."

### Findings

NICHE SCAN, 14 Dec 2026. Sources: the repo scout (`npx tsx tools/engine/cli.mts scout --days 7`, which wrote engine/trends/2026-12-14.json and latest.json/md), two read-only scratch scouts with 16 extra YouTube API queries over the last 14-21 days (C:\Users\Elijah\AppData\Local\Temp\claude\s\386456013928\scratchpad\scout2.json and scout3.json), top comments pulled on 12 videos, frame 0 / 1.5-2 s / last frame checked in the browser on 13 Shorts, and WebSearch / Know Your Meme coverage of the HUSS meme.
Side effect to know about: scout also rewrote engine/playbook.json "trendWords" to [shorts, comedy, funny, 3danimation, money, sheru, part, mistakes]. Most of those come from Indian-language Sheru content, so they slightly skew the hook lab's trend-word bonus. Quota used: about 1,800 units of search across the 3 runs (plus small videos/comment calls), so two uploads still fit today.

1) THE BIG FINDING: "In this town / In this world, every time X happens, Y happens" (rule-world stories) is the dominant teen-guy format this week. It is our per-unit premise wearing different clothes. It started on TikTok on 13 Nov 2026 (@larpniverse, the "everybody goes out partying except me ... HUSS HUSS HUSS" clip). By Dec 10 the press was calling the sound "irritating", and "how to make In This Town shorts with AI/Claude" tutorials exist, so a flood is coming. Almost all of these are Roblox-style blocky 3D running 70-180 s. Nobody runs a tight 15-22 s, polished, deadpan, recurring-villain version. That is the gap.

2) TOP 15 RELEVANT SHORTS / FORMATS (views | length | comments per 1K views):
1. "Send it to your bestie" (pio the platypus, 89DKdNzOvNw) | 20.8M in 101 h (205K/h) | 17 s | 283K likes, 1,738 comments (0.08/1K).
   - Hook: on-screen "Send it to your bestie" plus a choice labelled Money vs YOU.
   - Frame 0: a blank heart, two colour swatches (Money / YOU) and a hand holding a marker. At 8 s the heart is coloured in for MONEY.
   - Why it spread: share-bait plus a betrayal twist, and it's about money.
   - Comments: retargeting jokes ("send to someone you hate", "what if your bestie is money", 894 likes).
2. "Hello Mom (Animation Meme)" (Nutshell Animations, anim Mansurella) | 17.6M | 22 s | 343K likes, 3,641 comments.
   - Frame 0: red "WAIT FOR IT..." text plus a simple 2D kid walking up to mom.
   - Why it spread: viewers expect a roast and get a wholesome reversal, with a singable lyric.
   - Comments: "she'd ask what do you want" jokes (5.1K likes) and people pasting the lyrics.
3. "In This WORLD Everytime You Say HUSS You Get $$$" (Tyrone Vitelli reaction to a Huss Hero clip) | 5.31M | 128 s | 101K likes, 59,332 comments (11.2/1K).
   - Frame 0: aerial shot of a bright low-poly town. At 1.5 s: avatar close-up with a floating 3D "$1" sign and a "HUSS!" bubble.
   - Comments: "Infinite Huss team here 👇" (6.2K likes, 1,000 replies).
4. "In this town, If you Comment HUSS HUSS HUSS..." (BloxXtreme) | 979K | 71 s | 25.8K likes, 67,000 comments (68/1K).
   - Frame 0: a park full of townspeople, with the hero's arm in the foreground. The last frame is the same image (a seamless loop).
   - Comments: the title tells you to comment, and the top comment is "HUSS HUSS HUSS TEAM 👇" (1,001 replies).
5. "Every Time Someone Says Your Name You Get A DOLLAR..." (playit, NWCEk6DcM6Q) | 2.12M | 163 s | 53K likes, 353 comments.
   - Frame 0: a crowd outside a school with the big caption "In this world, every time" already on screen. At 2 s: an "AVA!" shout bubble and a giant 3D gold $ coin pop in.
   - Comments: easter-egg spotting ("whenever the narrator says a name they get a coin") and loophole arguments ("mom isn't a name, it's a title", 811 likes).
6. "In This Town, Every Time Someone Says Your Name, You Get $1" (Part) | 897K | 91 s | 378 comments.
   - Twist: his name is Huss, so the whole town chanting makes him rich.
   - Comments: viewers write their own "in this town" premises.
7. "Every Time You Say No, Your Legs Grow Longer. I've Never Said No." (Rulo Town) | 722K in 112 h | 145 s.
   - Frame 0: the absurd end state, a giant with impossibly long legs towering over a house. At 2 s it cuts back to normal size.
   - Title pattern: rule + "I've never..." contradiction.
   - Comments: loopholes ("could've just said I refuse").
8. "Everytime You CRACK, You Get TALLER" (Inexplicable Stories, 3D) | 2.21M | 68 s | 69.5K likes, 1,155 comments.
   - Frame 0: a "KEEP OUT" door plus a big single-word caption, framed as "What if every time...".
   - Why it spread: a double meaning we must NOT use (comments are "dirty-minded" jokes).
9. "Every Time My Brother Crashes in GTA 6, He Pays Me ₹500" (Scalpo, live action) | 7.25M in 162 h (44.9K/h) | 157 s | 245K likes, 3,991 comments.
   - Why it spread: per-unit money plus GTA 6, the biggest gaming topic right now (GTA 6 titles fill the results).
10. "Would You Go 1 Year Without This For $1 Million?" (Sambucha) | 1.41M | 50 s | 49.9K likes, 1,047 comments.
    - Frame 0: split screen, a question card on top and the host below.
    - Comments: self-insert lists ("1. Phone: yes 2...") and arguing with his picks.
11. "Which Bed Would You Sleep In for $1,000,000?" (DeyX) | 133.5K in 64 h | 46 s | 11.6K likes (87/1K), 1,457 comments (10.9/1K).
    - Frame 0: all three options laid out, an OPEN cash briefcase hanging from a crane, and the avatar facing camera.
    - Comments: numbered picks ("3", "Team grandma 👇").
12. "OG vs YN would you choose the girl or $1 million?" (King Imprint) | 437K | 152 s | 1,659 comments (3.8/1K). A binary choice.
13. "I Sank Deeper Every Time Someone Said 'TROUBLE'" (BloxDaze) | 924K | 73 s | 2,096 comments (2.3/1K).
    - Frame 0: hero already sunk to the neck next to a boat of laughing family, with a "Trouble!" bubble. The trigger is a word OTHER people say.
14. "Every time Mario jumps, he gets FLATTER!" (Level UP) | 1.41M | 159 s | 816 comments. Per-event escalation on a known character.
15. Serial 3D Sheru stories (jbr2well): "Rich Brother Disrespected at Sister House" Parts 1-4 at 986K / 295K / 111K / 128K, and "Two Best Friends Part 1" at 1.73M. "Part N" binge framing drives follows.

Seasonal: "Rudolph is the GOAT" (2.36M, 21 s, 1,465 comments) and "Bye Bye 2026" (577K) show the feed is rewarding Christmas and New Year this week.

Weak signals that back up our rules: "$1 Million Now or 1 Penny Doubled" got 53.6K, "Every time you say no you get $1 million" got 28.8K, and "Press the Button, Get $1,000,000" got 89K. Familiar money premises stay small.

3) OUR NUMBERS AGAINST THE TARGETS (Studio 13 Dec, 28 days):
- Channel: 230,361 views, 1,756 likes (7.6/1K), 24 comments (0.10/1K), 65 subs (0.28/1K), 10 shares.
- Best Shorts:
  - Tap 2010: 30.4K views, 75.3% stayed, 107.7% APV, 3.6 likes/1K, 1 comment, 5 subs.
  - Blink: 29.6K, 69.0%, 16 subs (0.54/1K, our best sub rate).
  - Backyard: 23.0K, 71.0%, 9.8 likes/1K, 6 comments.
  - Breath 73.4%, Beatcoin 74.6%.
- The body-function per-unit lane is flattening: Heart 70.6 → Yawn 70.3 → Hiccup 62.9 → Sneeze 61.6 → Asleep 57.5. Sneeze and Asleep are under 2 days old, so they may climb, but the trend is down.
- APV goes over 100% only on loops: Tap 107.7, Speed Bump 115.9, Banana 115.1.
- What the targets need per 1K views:
  - 1,000 likes at 500K = 2/1K. We already exceed that, so likes follow views.
  - 100 comments = 0.2/1K at 500K, or 3.3/1K at 30K. Pure-story Shorts in the niche get 0.05-0.5/1K. Choice and "would you" Shorts get 1-11/1K. Explicit comment-a-word or team rallies get 11-68/1K. The 0.10/1K we get now won't hit the target without a comment mechanic.
  - 500 subs = 1/1K. That is 2-6x our rate and needs a series hook (recurring rivalry or a "Part" framing).
- Our description question ("What would you bring...") produced 1 comment on 30K views. Questions in the description don't work.

4) GAPS MONEY MISTAKES CAN OWN:
- (a) The 15-20 s polished low-poly rule-world money Short, opened "You" + rule + money in one sentence, with a recurring goat who always exploits the rule. Competitors take 70-180 s to get there.
- (b) Triggers that OTHER people do (someone says a word, laughs, says "no"). This gives crowd escalation, a hero exploit plan and loophole comments, and it is fresh against our own body-function series.
- (c) The YOU 0 | GOAT N scoreboard is a ready-made "team" comment rally (the HUSS team comments got 1,000 replies each). Nobody in money comedy uses team comments.
- (d) A hidden-goat easter egg in frame 0 that you only notice on the loop. This copies playit's "did anyone notice" comment engine and pushes APV past 100%.
- (e) Choice crossover: put every option plus the 3D cash at frame 0 (DeyX gets 10.9 comments/1K and 87 likes/1K).
- (f) Timely teen vocabulary without copying: GTA-6-style car chaos in our own city kit, Roblox-Plus-days, the grind-vs-party feeling behind HUSS, "the GOAT" slang (hashtag/title only, never the hook), and December trigger words.

Do NOT build on the HUSS word itself or "someone says your name". Both are other creators' premises, and the meme is already peaking.

## Channel data: what separates hits from declines

### Rules
- First payoff by about 3.0 s: by 2.3-4.5 s the hero is already exploiting the rule and a money amount is said and shown (hits averaged 3.4 s; the Yawn-to-Asleep template 6.8 s). Never put a setup-only line between the hook and the first payoff.
- Signature line 'Don't worry. Chewbert has a deal for you.' goes AFTER the first payoff, landing at 4.5-6.0 s, as the turn when a problem arrives. The deal becomes a superpower that later backfires. It is not the fix for a 'you never X' negation, and no 'catch' line restating the rule follows it.
- Line 1 is 9-13 words: 'You get $X every time you [universal action]' plus a threat or catch clause ('Unless…', '…only in 2010', '…and you lose it all'). Money by about 0.5 s, sentence finished by about 2.3 s. Never use 'But you never/can't X' (4 of 4 decline Shorts used it, mean 63.1 vs 71.9).
- Stack the strongest hook features: every time/second (+6.4 refit, +6.9 joint) plus Bitcoin/2010 (crypto +7.8 refit, +9.7 joint). Keep Chewbert/goat out of line 1 (-2.2/-3.2), and no pun or literal phrase (-4.2). Ceiling for wording alone is about 81, so the other rules must supply the rest.
- Frame 0: hero mid-action on the premise, close up, with a big readable money amount IN the 3D world (screen, sign, price board, ATM display). All 6 hits had a readable $ figure on frame 0; the 4 decline Shorts had none. No overlay counter: captions only.
- The hero must actively exploit the rule, and the scale must grow each beat (one person, then a crowd, then a stadium or the city, money rising). Things happening TO the hero (Asleep 57.5) or a beat reused from an earlier Short (Hiccup reran Heartbeat's jump scare: 62.9 stayed, 2.2 likes/1K) lose viewers.
- Hide the goat until the twist. Chewbert's deal can be pitched, but nothing before the reveal may give the outcome away (Asleep's 'someone goes shopping' did). Use a new backfire mechanism, not 'Balance: zero. The money goes to whoever X first' (used 4 times in a row). No dark, empty goat-on-black shot in the 3-6 s window.
- Reveal 'It's always the goat.' with the real 3D YOU 0 | GOAT N board in shot at about 80-88% of runtime, then a loop: the last line is an unfinished clause that line 1 completes, the ending causes the opening, and the last frame equals frame 0.
- To push avg % viewed past 110: pack hidden details and Easter eggs that reward a rewatch (Speed Bump city 116, Banana 115, Tuesday's 20-link chain 272), and keep it short. Among Shorts at 60%+ stayed, avg % viewed falls slightly with length (rho -0.22) and with line count (-0.29).
- Run time 17-21 s, about 3.9 words/s, tempo 1.2, 13 sfx or fewer. The 19-23 s band has median stayed 64-71%; 26 s and longer has median 58.7% and 1.4K views.
- End on a concrete, specific, absurd image (mall over the backyard 'under the pretzel stand', an 80,000-yawn stadium), not arithmetic. These Shorts get 15-20 likes per 1K engaged views vs 4-7 for maths or reused endings.
- Description opens with a viewer question or an eye-test Easter egg ('Watch the first second again 👀' / 'Would you take the deal?'): 0.185 comments/1K vs 0.01 without, and comments need 0.2/1K. Pin the same question. End the description with 'Not financial advice. Goat advice.'
- The two uploads must be different premise families, not two near-identical 'every time you [body]' Shorts. The same-shape run fell in publish order (74.6, 70.3, 62.9, 61.6, 57.5) with two uploads on 13 Dec. Judge at 24-48 h in Studio (early stayed % climbs: Speed Bump went 46 to 70).
- Recalibrate the engine: the playbook's genius +5.3 is now -1.2 on 50 Shorts, and Yawn, Hiccup, Sneeze and Asleep have no stayed % in playbook.json yet. Refit before trusting hook scores.

### Findings

DATA BASE: I joined 50 Money Mistakes Shorts (each with at least 80 views) from the 13 Dec Studio CSV to their script.json and timeline.json word timings. Together they have 227.6K views, 7.4 likes/1K, 0.09 comments/1K, 0.27 subs/1K and 0.02 shares/1K. Two caveats: Sneeze (2,560 views) and Asleep (1,351) were exported less than a day old. The API later showed 6,277 and 2,969, so their stayed % is not final yet (Speed Bump went from 46 to 70). Hiccup, at 9,382 views, is a settled number. Studio's avg % viewed is roughly per engaged (non-swiped) view, so it measures how often the people who stay rewatch, not the swipe.

VIEWS ARE DRIVEN BY STAYED %. Stayed vs views: rho +0.87 (n=50). Fit: log10(views) = 1.187 + 0.037 x stayed, so every +5 points is about 1.53x views. Median views by band:
- 70% or more: 10.2K (max 30.4K)
- 65-70%: 5.6K
- 60-65%: 2.1K
- under 60%: 1.1K
On this curve, even 90% stayed gives about 33K, so 500K means breaking out of the channel's current distribution. The niche has done it with the same format: "every time you crack you get taller" 2.2M, Roblox "says your name, a dollar" 2.1M, Semigenius knees 9.9M.

Distance to target per Short (best so far vs target):
- Stayed: 75.3 vs 90 (+14.7 points)
- Avg % viewed (at 65%+ stayed): 115.9 vs 130
- Views: 30.4K vs 500K (16x)
- Likes: 225 vs 1,000
- Comments: 6 vs 100
- Subs: 16 vs 500

(1) WHAT SEPARATES 70%+ FROM 62% OR LESS
Groups: 7 Shorts at 70%+ (Tap 75.3, Beatcoin 74.6, Breath 73.4, Banana 71.2, Backyard 71.0, Heart 70.6, Yawn 70.3) vs 34 at 62% or less.
- **First sentence:** median 9 words (hits) vs 6.5 (losers), rho +0.41. It ends at 1.9 s vs 1.25 s, rho +0.40. A complete 9-12 word premise sentence beats a short fragment.
- **Money-word timing does not separate them:** median 0.50 s vs 1.00 s, rho -0.08. 28 of 48 Shorts land money by 1.0 s. It is a floor, not the difference.
- **Hook features, share of hits vs losers:**
  - "every time/second": 57% vs 6%
  - Bitcoin in line 1: 57% vs 12%
  - time travel or a year: 43% vs 15%
  - first word exactly "You": 86% vs 59%
  - Chewbert in line 1: 0% vs 21%
  - fragment openers ("2016." / "Ten bucks." / "One dollar."): 0% of hits
- **Lanes (median stayed / median views):**
  - body: 65.9 / 6.7K (n=10)
  - Bitcoin time travel: about 65 / 2.5K. Non-crypto time travel fails (Grandma 45.9, Dollar 2010 43.9).
  - literal phrase: 61.9 / 1.7K
  - other absurd: 53.2 / 1.3K (n=22)
  - city schemes: 51.2 / 0.9K (Speed Bump 69.6 is the exception)
- **Length:** the 19-23 s band has median stayed 64-71 and median views 2.5K-23K. 26 s and longer has median 58.7 stayed and 1.4K views. Hits run 17.4-22.9 s at 3.8-4.1 words/s; tempo 1.2 on 86% of hits. Median sfx is 13 for hits vs 16.5 for losers (rho -0.25).
- **Frame 0 (contact sheets, scratchpad/frames/sheet1.png and sheet2.png):**
  - All 6 hits I checked showed a big readable money figure on frame 0: $0 YOUR BITCOIN with an 8¢ board, $800, $50,000, $100,000 PER BLINK, $100,000 BREATH HELD, 1 BTC. These were overlay counters, which are now banned.
  - In all 6 the hero was already doing the premise: tapping a phone at a register, shovelling, cash flying off a heart monitor, eye close-up, puffed cheeks, glowing heart.
  - After the counter was dropped on 10 Dec, Yawn, Hiccup, Sneeze and Asleep had no readable amount on frame 0. Hiccup's frame 0 is a neutral face doing nothing.

(2) AVERAGE % VIEWED OVER 110%
- **The ending type alone does not move it.** Among Shorts with 65%+ stayed, avg % viewed sits at 93-116 whatever the ending:
  - "It's Chewbert" stinger: 97.1
  - unfinished-clause loop: 98.4
  - "So/Anyway" restart: 97.0
  - plain stinger: 97.9
- **The Shorts over 110%:**
  - Tuesday 272: 43.5% stayed; 20 links in 26 s, each causing the next, last word "So".
  - Santa 210: 48.6% stayed; dense, needs a rewatch.
  - Speed Bump 115.9: detailed city; about 180% early.
  - Banana 115.1 and Mansion 113.1: 12-14 escalating lines, and the last line repeats line 1 as a consequence ("...So you buy one. On a credit card." into "You buy a mansion. On a credit card.").
  - Price99 114: "...you walk in and notice that" into "Every price ends in 99".
- **Two ingredients:**
  - The last clause is unfinished and line 1 completes it, with the ending causing the opening.
  - Enough density or hidden detail to reward a second watch.
- **Other patterns:**
  - The extreme ones (Tuesday, Santa) are low-stayed Shorts where a few people loop many times.
  - Shorter helps a little: among 60%+ Shorts, avg % viewed vs length rho -0.22, vs line count -0.29.
  - It decays as reach widens: Broke 2010 went 130 to 104, Speed Bump about 180 to 116.
  - Only Banana has combined 70%+ stayed with 110+ (71.2 / 115.1, but 1.7K views).
- **The decline Shorts ended on stingers that do not cause the opening:**
  - Hiccup: "And he's right behind you." (78.6)
  - Sneeze: "He just says, bless you."
  - Asleep: "So you guard it all night. Which is why" (74.6, early number)

(3) LIKES, COMMENTS AND SUBS PER 1K
**Targets as rates:**
- 1,000 likes = 2.0/1K. Every Short is already at 2.2/1K or more, so likes come with views.
- 100 comments = 0.20/1K. Channel is 0.09; best is Backyard at 0.26.
- 500 subs = 1.0/1K. Channel is 0.27; best large Short is Blink at 0.54 (16 subs); Speed Bump 0.56, Banana 0.58.

**Likes:**
- Likes/1K fall as views grow (rho -0.44) and are slightly negative against stayed (-0.33).
- Likes per 1K engaged views, Shorts with 5K+ views:

| Short | Likes per 1K engaged |
|---|---|
| Yawn | 20.0 |
| Backyard | 19.4 |
| Brick | 16.4 |
| Speed Bump | 15.0 |
| Heart | 12.9 |
| Blink | 11.1 |
| Breath | 10.1 |
| Beatcoin | 10.1 |
| Tap | 7.3 |
| Spend30 | 4.9 |
| Hiccup | 4.3 |

- The top ones pay off on a concrete, specific absurd image: the mall over your backyard "right under the pretzel stand", an 80,000-yawn stadium, a house turned to brick.
- The bottom ones end on arithmetic ("that dollar would be twelve million") or a recycled beat (Hiccup reran Heartbeat's horror-movie jump scare).

**Comments:**
- Descriptions with a question or an eye test ("Watch the first second again 👀", "Would you take the deal?", "How long could you hold it?", "Read the lease at the end 👀") got 15 comments on 80.9K views = 0.185/1K.
- Statement or no description (Tap, Heartbeat, Yawn, Hiccup, Sneeze, Speed Bump, Spend30) got 1 comment on 100.2K = 0.01/1K, about 18x less.
- Backyard's Easter-egg prompt got 6, the most of any Short.

**Subs and shares:**
- Subs/1K is unrelated to stayed (rho +0.09) and avg % viewed (+0.14), and the counts are tiny.
- The in-world YOU 0 | GOAT N board on Yawn to Asleep did not lift subs: 0.39, 0.21, 0.78, 0.00 per 1K.
- The only double-digit sub count is Blink: mirror twist ("that's not you in the mirror. It's Chewbert.") plus a question in the description.
- Shares are 10 in total on 230K views.

(4) WHY HICCUP, SNEEZE AND ASLEEP DECLINED
**Body lane in publish order:**

| Short | Published | Stayed | Format |
|---|---|---|---|
| Heart | 8 Dec | 70.6 | earlier body Shorts |
| Blink | 9 Dec | 69.0 | earlier body Shorts |
| Breath | 10 Dec | 73.4 | earlier body Shorts |
| Beatcoin | 10 Dec | 74.6 | earlier body Shorts |
| Yawn | 11 Dec | 70.3 | new template |
| Hiccup | 12 Dec | 62.9 | new template |
| Sneeze | 13 Dec | 61.6 | new template |
| Asleep | 13 Dec | 57.5 | new template |

The first four average 71.9, the last four 63.1 (-8.8 points). Yawn, Hiccup, Sneeze and Asleep all use one template; the four before do not.

a) **Setup lines push the first payoff back.** Line 2 is the signature line (2.67-3.57 s) and line 3 is a "catch" that restates the rule ("Now you hiccup every time you get scared.").
- First payoff, template Shorts: Yawn 6.77 s, Hiccup 7.23, Sneeze 6.80, Asleep 6.37 (mean 6.8 s).
- First payoff, the four body Shorts before Yawn plus Tap and Backyard: Tap 3.20 ("Nothing happens. It's 2010."), Backyard 3.60, Heartbeat 2.73/4.30, Blink 3.73 ("print money"), Breath 4.03 ("One million"), Beatcoin 3.00 (mean 3.4 s).
- Retention curves in that 3-7 s window: loss is 0.065/s (Yawn) and 0.074/s (Hiccup), vs 0.047-0.049/s for Heartbeat, Blink and Breath (about +45%).
- Hiccup's single biggest drop is the catch line (0.076/s); its deal line lost 0.071/s.

b) **The hook's second sentence became a negation.** Hits used a threat or catch: "Unless someone sees you." / "Breathe, and you lose it all." / "But only in 2010." All four template Shorts used "But you never get hiccups." / "But you never sneeze." / "But you can't sleep." / "But you're never tired." That cancels the premise, so the deal and catch lines are needed just to restart it.

c) **Chewbert is announced at about 3 s, which spoils the twist.**
- Earlier Shorts reveal him late, as the payoff: Heartbeat 6.7 s, Tap 11.4, Backyard 11.5, Blink 16.8, Beatcoin 18.3, Breath 20.1.
- At the 3.5 s decision point, Yawn, Sneeze and Asleep show the goat on a dark, empty stage.
- The same ending mechanism was used four times in a row: "You check your balance. Zero. The money goes to whoever X first. It's always the goat."

d) **Hero agency and scale fell in step with stayed %.**
- Yawn: the hero exploits the rule and the scale explodes (one kid, then a bus, then an 80,000-person stadium): 70.3.
- Hiccup: reruns Heartbeat's horror-movie beat and shrinks back to a bedroom: 62.9, with 2.2 likes/1K (worst of any 5K+ Short).
- Sneeze: only two escalation beats and 16.9 s, the shortest: 61.6.
- Asleep: the goat triggers everything ("fall asleep every time a goat yells", face in soup, face in cake), so the hero is passive. "Every time you sleep, someone goes shopping" also gives away the twist before the reveal: 57.5.

e) **No readable money on frame 0** in any of the four (see section 1).

f) **Same lane and same sentence shape for four days running, with two uploads on 13 Dec.** Stayed fell in exact publish order.

**Not the cause:** money-word timing (0.33-0.50 s, same as hits), first-sentence length (9-10 words, ending 1.77-2.17 s), tempo 1.2, and length (16.9-19.8 s) all match the earlier body Shorts.

(5) HOOK WEIGHTS: THE FORMULA WITH NUMBERS
**Engine formula** (tools/engine/lib.ts, scoreHook):

predicted stayed = 59.3 + sum of the weights for features in the offer + min(4, 2 x trend words) - 0.8 x (words over 14)

Each weight = (mean stayed with the feature - overall mean) x n/(n+3). They were fitted on only 15 videos, before Yawn to Asleep had stayed numbers.

| Feature | Weight |
|---|---|
| per_unit | +6.3 |
| time_travel | +5.6 |
| crypto | +5.6 |
| genius | +5.3 |
| catch_rule | +3.7 |
| money | +1.1 |
| you_first | +0.9 |
| deal | +0.7 |
| short (12 words or fewer) | -1.2 |
| chewbert/goat | -5.1 |
| pun | -8.7 |

Worked scores vs actual:
- Beatcoin's hook: 59.3 + 0.9 + 6.3 + 3.7 + 5.6 + 5.6 = 81.4 (actual 74.6)
- Hiccup: 59.3 + 0.9 + 1.1 + 6.3 = 67.6 (actual 62.9)
- Tap: 71.4 (actual 75.3)
- Blink: 71.3 (actual 69.0)

**Refit on all 50 Studio rows, same rule** (base 55.4):

| Feature | Refit weight | n |
|---|---|---|
| crypto | +7.8 | 10 |
| catch_rule | +6.5 | 2 |
| per_unit | +6.4 | 9 |
| time_travel | +4.6 | 10 |
| deal | +1.5 | |
| money | +0.9 | |
| you_first | +0.8 | |
| genius | -1.2 | |
| short | -1.3 | |
| chewbert | -2.2 | 8 |
| pun | -4.2 | 5 |

The playbook's genius +5.3 is now wrong (refit -1.2). The four "But you never X" hooks average 63.1.

**Joint ridge regression** (lambda 3, n=50, intercept 49.7):

| Feature | Joint weight |
|---|---|
| crypto | +9.7 |
| per_unit | +6.9 |
| you_first | +3.1 |
| negation | +2.0 |
| question | +1.9 |
| time_travel | +1.1 |
| short | +0.9 |
| genius | -1.1 |
| pun | -2.2 |
| chewbert | -3.2 |

- Time travel's lift is really the Bitcoin.
- R² is 0.28 and MAE 8.7, so hook wording explains about 28% of stayed.
- All four template hooks predict 61.6, yet they scored 70.3, 62.9, 61.6 and 57.5. The rest is structure, frame 0 and premise.
- The best a rule-legal hook gets (You + $ + every time + "unless"/"only in 2010" + Bitcoin) is 81.4 on the playbook formula, about 82 refit-additive, and about 70 on the ridge. The best actual is 75.3.
- The extra 15 points to 90 has to come from the other levers: first payoff by 3 s, money visible in the 3D set on frame 0, an active hero with scale escalation, a fresh twist, and no setup-only lines.

Scratch files are in C:/Users/Elijah/AppData/Local/Temp/claude/s/386456013928/scratchpad/:
- build_ds.py and ds.json (joined data)
- analyze.py, refit2.py, misc.py
- frames/sheet1.png and frames/sheet2.png (frames at 0, 1, 3.5 and 5.5 s for Tap, Backyard, Heart, Blink, Breath, Beatcoin, Yawn, Hiccup, Sneeze, Asleep)

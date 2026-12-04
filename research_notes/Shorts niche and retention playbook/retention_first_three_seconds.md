# Retention optimisation for short-form vertical video (YouTube Shorts first), with depth on the first three seconds

Research date: 2 December 2026. Client format: faceless, AI-narrated (British male), 35–45 s "case file" documentary Shorts on powerful people and money scandals.

Evidence grades used on every finding:
- **[A]** Peer-reviewed study, or official platform policy/definition (for what a metric *is*).
- **[B]** Platform first-party research (TikTok/Meta/Google marketing science) with undisclosed method, or large observational datasets in non-peer-reviewed form. Usually ads, not organic.
- **[C]** Vendor or practitioner analysis with a stated dataset but thin method (quso.ai, OpusClip, vidIQ, Paddy Galloway).
- **[D]** Secondary, anecdotal, or unverifiable claim (no traceable method, or a number repeated across blogs).

Platform tags: **[YT]** YouTube Shorts, **[TT]** TikTok, **[IG]** Instagram/Facebook Reels, **[KS]** Kuaishou/Douyin-type feeds, **[X]** cross-platform or lab evidence.

Bottom line up front: there is **no public, peer-reviewed second-by-second drop-off curve for YouTube Shorts**. YouTube publishes no benchmarks. The strongest evidence that the opening decides the outcome comes from (a) recommender-system papers on Kuaishou-type datasets (most skips happen in the first ~5 s), (b) TikTok's own ad research (about half of ad impact lands in the first 2 s; >63% of top-CTR ads state the key message in ≤3 s), and (c) practitioner data on YouTube's "Viewed vs swiped away" metric. Most precise-sounding numbers on hooks, like "1.3 seconds" or "+19%", can't be traced to a method.

## 1. First 1–3 seconds: drop-off, hook types, spoken vs on-screen hooks, the first frame

### Takeaway
The evidence converges on one point: the swipe decision is made in roughly the first 1–5 s, and front-loading the key message is linked to better ad and feed performance. The house rules "frame 0 already shows the hook" and "WHO + $ within 3 s" are **confirmed in direction**. No source tests the specific claim that a dollar figure beats other hook types. Exact percentages of viewers who leave in second 1 or by second 3 on Shorts are not publicly documented. The circulating vendor figures can't be verified.

### Cited Findings
**Drop-off timing (academic / platform-adjacent)**
- [A][KS] Lee, Park & Lee (AAAI 2025; arXiv 4 Apr 2025) plotted skip timing on two public micro-video datasets, MVA and KuaiRand-Pure (Kuaishou). They found that "most skips occur within the first five seconds of the video", even though video durations are spread fairly evenly. They used 5 s as the boundary between a strong-negative "quick skip" and a "less positive" delayed skip. They also note that on KuaiRec "many skips occur even after 10 seconds", so the threshold varies by platform — [arXiv 2504.03107](https://arxiv.org/pdf/2504.03107)
- [A][KS] A Kuaishou paper labels watch time under 3 s as *negative feedback* when training its recommender. This means a sub-3-second exit is read as active dislike, not neutral, at least on that platform (reported via search summary of the paper) — [arXiv 2308.13249](https://arxiv.org/html/2308.13249v2)
- [A][X] A RecSys '25 industrial short-video paper reports bimodal watch-time distributions for some content: "disinterested users exit early, whereas engaged users keep watching" (reported via search summary) — [arXiv 2508.12665](https://arxiv.org/pdf/2508.12665v2)
- [B][TT] TikTok "Value of a View" (internal meta-analysis by MediaScience, US, 2021; published in a TikTok blog on 26 Sep 2023): "50% of the impact from a TikTok ad is realized in the first 2 seconds". The first 6 s capture about 90% of cumulative ad-recall impact and about 80% of awareness impact. This measures *ad recall*, not retention — [TikTok for Business](https://ads.tiktok.com/business/en/blog/resonance-key-factor-ad-effectiveness)
- [B][TT] TikTok's "Auction Ads: 9 Creative Tips" PDF (undated, retrieved Dec 2026): "over 63% of all videos with the highest click-through rate (CTR) highlight their key message or product within the first 3 seconds". Also: "TikToks shot vertically have an average 25% higher 6-second watch-through rate" — [TikTok PDF](https://ads.tiktok.com/business/library/Auction_Ads_Creative_Tips.pdf)
- [C][YT] Paddy Galloway (practitioner; thread of 14 Apr 2023; 5,400 Shorts, 33 channels, 3.3B views, checked against medians): Shorts under 60% "Viewed vs swiped away" (VVSA) "rarely performed well". The best were typically at 70–90%. He adds: "If you get under 60% here though, you're probably in trouble!" His hook advice: "make your first second really punchy" and "Treat your intro like a thumbnail." The data predates YouTube's March 2025 change to how views are counted — [Threadreader](https://threadreaderapp.com/thread/1646898356419981315.html)
- [C/D][YT] Jenny Hoyos (practitioner, Creator Science podcast, c. 2023): "you have one second to hook someone, especially on Shorts". She also says "retention doesn't matter as much as people think" (quotes via search summary) — [Creator Science](https://podcast.creatorscience.com/jenny-hoyos/)
- [D][YT] OpusClip claims 50–60% of viewers who drop off do so within the first 3 s (its own analysis of "thousands of Shorts", no method). Zebracat (2025) claims Shorts with an immediate hook in the first 2 s retain 19% more viewers. A "1.3-second scroll decision, Meta 2025 Attention Study" circulates, but I could not find the original. All three are unverified — [QuickReel summary](https://quickreel.io/blog/clip-hook-length-data); [search aggregate incl. GrowIT](https://www.grow-it.se/en/resources/short-form-video-retention-benchmarks)

**Platform guidance on the opening**
- [B][IG] Instagram (creator editing tips reported 5 Aug 2026): the opening seconds "decide everything". It tells creators to "open with the moment that makes someone stop scrolling" and to cut anything that slows the start. Its diagnostic: "If viewers are dropping off at the 4-second mark, the hook needs work." It also says to monitor the **skip rate** metric — [Social Media Today](https://socialmediatoday.com/news/instagram-shares-tips-on-video-creation/827172)
- [B][YT] YouTube's Shorts creator guide (8 Apr 2025, via secondary report): "Capture attention in the first few seconds to prevent viewers from scrolling." I could not find the wording on blog.youtube itself — [PPC Land](https://ppc.land/insider-tips-for-creating-viral-youtube-shorts-revealed/)
- [B][YT] Google's ABCDs for YouTube ads, now extended to Shorts ads: "Attention: hook and sustain attention with an immersive story." Kantar modelling (n = 11,000 ads, Apr 2021) linked following the ABCDs to a 30% lift in *predicted* short-term sales likelihood. That is a modelled prediction, not measured campaign results — [YouTube ABCDs](https://www.youtube.com/intl/en_ae/ads/abcds-of-effective-video-ads); [Kantar](https://cdne.kantar.com/industries/technology-and-telecoms/validating-googles-abcd-framework-with-the-power-of-artificial-intelligence); [Google blog](https://blog.google/products/ads-commerce/youtube-shorts-ads-select-lineups-abcds/)

**Hook types**
- [C][X] OpusClip's analysis of 13.5M clips (published 3 Jun 2026) found "shock/surprise" openers were the most common hook in high-performing clips, followed by direct questions and intriguing promises. It gives no percentages or performance threshold — [OpusClip](https://www.opus.pro/blog/video-editing-tips)
- [A][X] Robertson et al., *Nature Human Behaviour* (16 Mar 2023), studied Upworthy A/B headline tests: about 105,000 headline variants, ~370M impressions, ~5.7M clicks, with story content held constant. Negative words *increased* click-through and positive words *decreased* it. Per Nieman Lab, each extra negative word in an average-length headline raised CTR by about 2.3% (relative to a 1.07% median CTR). The coverage also reports that sad words worked better than angry or scary ones — [Nature](https://www.nature.com/articles/s41562-023-01538-4); [Nieman Lab](https://www.niemanlab.org/2023/03/negative-words-in-news-headlines-generate-more-clicks-but-sad-words-are-more-effective-than-angry-or-scary-ones/)
- [C][TT] A 2021 arXiv study classified 400 TikToks as viral or not. On-screen text, point of view, and close-up/medium shot scale were important predictors (logistic regression AUC 0.93). The sample is small — [arXiv 2111.02452](https://arxiv.org/abs/2111.02452v1)
- [B][TT] TikTok: 33% of the highest-VTR auction ads "break the 4th wall" by addressing the viewer directly — [TikTok PDF](https://ads.tiktok.com/business/library/Auction_Ads_Creative_Tips.pdf)
- [C][X] Some vendors claim curiosity-gap hooks reach "68% first-3-second retention" and that pain-point openers beat generic ones by about 23%. The first is one creator's 120 videos; OpusClip itself labels the second as estimates — [dev.to](https://dev.to/bulkdl/hook-engineering-the-science-of-the-first-3-seconds-in-short-form-video-2026-2jp9); [OpusClip via search](https://www.opus.pro/blog/instagram-reels-hook-formulas)

**Spoken vs on-screen hook**
- [B][TT] TikTok calls itself "a sound-on experience" — [TikTok PDF](https://ads.tiktok.com/business/library/Auction_Ads_Creative_Tips.pdf)
- [B][IG] Instagram (Aug 2026) recommends on-screen text for key points "since many viewers watch with sound off" — [Social Media Today](https://socialmediatoday.com/news/instagram-shares-tips-on-video-creation/827172)
- [C][X] A 2019 Verizon Media/Publicis Media study (via 3Play) found about 69% of viewers watch with sound off in public and 25% even in private — [3Play Media](https://www.3playmedia.com/blog/verizon-media-and-publicis-media-find-viewers-want-captions/)

### Inferences
- **"Frame 0 shows the hook": CONFIRM.** Skips cluster in the first ~5 s (Kuaishou data). Sub-3-second exits are treated as negative signals. TikTok puts about half of ad impact in the first 2 s. Galloway says to "treat the intro like a thumbnail". All of these support a fully formed hook on the very first frame, with no fade-in, logo or black frame.
- **Refine: make the hook work in two channels at once.** The big on-screen number and the spoken line should both land in the first second. Shorts and TikTok are largely sound-on, but a meaningful share of viewers are muted, so the visual hook has to be readable without audio. The narration should start at t = 0, with no musical lead-in.
- **"Famous WHO + $ in ≤3 s": CONFIRM with a refinement.** The negativity finding is the strongest causal evidence on wording here (Upworthy A/B tests, transferred from headlines to spoken/on-screen copy). It supports *loss/scandal framing* ("lost", "hid", "stole", "vanished") more than a neutral dollar figure. Suggested formula: WHO + $ + a negative or contradiction verb (e.g., "[Name] hid $4.2B from his own auditors"). Nothing tests whether a number on its own beats a question. Treat it as an A/B variable.
- Practical target, inference from Galloway: aim for VVSA ≥ 70%. Below 60% is the "rewrite the hook" zone.

### Gaps
- No public, method-disclosed **second-by-second drop-off curve for YouTube Shorts**: what % swipe in second 1 vs by second 3. YouTube publishes no benchmarks, and the vendor numbers (50–60%, 80–90% three-second hold, 1.3 s) have no method.
- No controlled study comparing hook *types* (question vs bold claim vs number vs contradiction vs in medias res) on Shorts retention. No evidence on **static vs moving first frames**, **text density** or **contrast** in frame 0.
- Face vs text openings: the evidence (TikTok's 4th-wall stat, the 2021 virality study) comes from face-on content and doesn't directly transfer to a faceless format.
- TikTok's 63% statistic is from an undated ads PDF with no sample size.

## 2. Captions and on-screen text

### Takeaway
Burned-in captions are close to universal in successful short-form content, and platforms push on-screen text for sound-off viewers. However, there is **no rigorous evidence isolating the retention effect** of word-by-word or kinetic captions, font size, or placement on Shorts. The one widely cited effect size (Facebook's +12% view time) is old, secondhand and about ads. Placement rules are well documented only for Meta *ads*.

### Cited Findings
- [C][X] OpusClip, 13.5M clips (3 Jun 2026): captions appear in 80.2% of clips, the most-used feature. 78.6% use animated captions (word-by-word or pop-on). Separate text overlays appear in about 4.5%. It recommends the lower third, avoiding roughly the bottom 15% where platform UI sits (no source for the 15%). This shows prevalence, not effect — [OpusClip](https://www.opus.pro/blog/video-editing-tips)
- [B][TT] TikTok: "40% of auction ads with the highest VTR have adopted" text overlays. Its advice: "Overlay concise and informative text" — [TikTok PDF](https://ads.tiktok.com/business/library/Auction_Ads_Creative_Tips.pdf)
- [C/D][IG] Facebook internal study (undated in secondary sources): captions "boost video view time by 12% on average". Other secondary sources describe it as +12% *views*, so what was measured is unclear — [3Play Media](https://www.3playmedia.com/blog/captions-increase-viewership-for-facebook-video-ads/)
- [C][X] Verizon Media/Publicis (2019, via 3Play): about 69% watch with sound off in public; 1 in 3 turn captions on in public settings — [3Play Media](https://www.3playmedia.com/blog/verizon-media-and-publicis-media-find-viewers-want-captions/)
- [B][IG] Instagram (Aug 2026): use on-screen text to highlight key points. "Every visual element should help the viewer understand and stay with the content", with no clutter — [Social Media Today](https://socialmediatoday.com/news/instagram-shares-tips-on-video-creation/827172)
- [B/C][IG] Meta's safe zone for Reels **ads** (reported from Meta's Reels Ads Guide): keep 14% at the top, 35% at the bottom and 6% on each side clear. On 1080×1920 that is about 269 px top, 672 px bottom and 65 px per side. With a disclaimer, about 40% at the bottom. Meta publishes no organic Reels margins — [Lilach Bullock](https://www.lilachbullock.com/instagram-reels-safe-zone/); [Meta developer blog, 7 Nov 2024](https://developers.facebook.com/blog/post/2024/11/07/unlock-the-power-of-reel-ads/)
- [D][IG] Third-party organic safe zones conflict: top 14% / bottom 35% (Captions.ai), bottom 20% / top 10% (InVideo), or "centre square" (Microsoft) — [search aggregate](https://quso.ai/blog/instagram-reels-best-practices)
- [A][X] Eye-tracking subtitle research covers segmentation and reading in long-form subtitling (e.g., Gerber-Morón & Szarkowska 2018, *Journal of Eye Movement Research*). One paper argues that showing words one or a few at a time in sequence reduces eye movement, but this is an argument, not a short-form retention test — [JEMR 2018](https://ddd.uab.cat/pub/artpub/2018/238546/joueyemov_a2018v11n3p2.pdf); [Clemson chunking paper](https://andrewd.ces.clemson.edu/research/vislab/docs/perspectives.pdf)

### Inferences
- **Burned-in captions: CONFIRM** as table stakes. With about 80% prevalence among performing clips, leaving captions out is the risky choice.
- For the client's dense "case file" graphics, the main risk is **competition for visual attention**: kinetic numbers, charts and quote cards all compete with captions. Keep captions in one fixed band, roughly the 55–70% height band of the frame, which sits above the bottom-35% Meta-ads danger zone and clear of the Shorts title/channel UI. Don't stack a caption on top of a chart label.
- Word-by-word highlighting is the format standard, but there's no causal evidence it beats phrase-chunked captions. A reasonable test: 2–4-word chunks vs single-word pops.

### Gaps
- No peer-reviewed or platform study of **word-by-word or kinetic captions vs static captions** on short-form retention, and none on **font size** or **YouTube Shorts-specific placement**.
- **No official YouTube Shorts safe-zone spec** was found. The figures in circulation come from vendors.
- The original Facebook 12% study and the original Verizon/Publicis report were not retrieved.

## 3. Pacing: cuts, visual change, speech rate, music, sound effects

### Takeaway
The best peer-reviewed short-form evidence shows an **inverted-U** for both the number of shots and visual complexity: more cuts help up to a point, then hurt. On speech rate, faster narration retains viewers better up to a comprehension ceiling of roughly 200–270 wpm and has a positive effect on shares. There is no evidence-based "optimal cuts per second" for Shorts, and none on sound effects.

### Cited Findings
- [A][TT] Xiao, Li & Mou, *Internet Research* (online 3 Dec 2024; 2,511 TikTok product-promotion videos from 60 sellers, Jan 2020–Nov 2021, regression). **Number of shots** has an inverted-U relationship with engagement, and so does **pixel-level image complexity**. **Speech rate** has a *positive* effect on shares and no significant effect on likes or comments. Vertical format helps comments and shares. A higher average spectral centroid ("brighter" audio) hurts likes and comments — [Emerald](https://www.emerald.com/intr/article/doi/10.1108/INTR-07-2023-0521/1255369/Exploring-user-engagement-behavior-with-short-form)
- [B][X] Guo, Kim & Rubin (2014; 6.9M MOOC video sessions): faster speakers, up to 254 wpm, "usually retained viewers twice as long" as those below 166 wpm. The differences shrink after about 12 minutes. This is educational long-form content, transferred here by inference — [Delta State summary](https://www.deltastate.edu/fordctl/wp-content/uploads/sites/71/2019/09/Viewer-Retention-in-Videos.pdf)
- [A][X] Comprehension ceiling: speech at 1× is about 150 wpm, comprehension declines around 200–270 wpm, and about 275 wpm is the phonological-loop limit (Foulke & Sticht 1969, cited in a 2024 review) — [Educational Psychology Review 2024](https://link.springer.com/article/10.1007/s10648-024-09917-7)
- [A][X] Speech rate and persuasion: six studies (N = 3,958) found a curvilinear relationship. Faster speech strengthens strong arguments relative to weak ones at the *low* end of the speech-rate range — [J. Nonverbal Behavior 2024](https://link.springer.com/article/10.1007/s10919-024-00477-6)
- [B][X] Kickstarter campaign videos: "When the narration was too rapid, the video was less effective" (SMU research summary) — [SMU](https://research.smu.edu.sg/news/persuasive-crowdfunding-video-voiceovers)
- [B][TT] TikTok: "fast-paced tracks above 120 BPM… often drive higher view-through rate (VTR)" (undated ads PDF) — [TikTok PDF](https://ads.tiktok.com/business/library/Auction_Ads_Creative_Tips.pdf)
- [B][IG] Instagram (Aug 2026): cut on the beat. "A well-timed cut synced to a beat drop keeps people watching." — [Social Media Today](https://socialmediatoday.com/news/instagram-shares-tips-on-video-creation/827172)
- [B][YT] YouTube (19 Jul 2026, via Social Media Today): suggests the Shorts **template** feature for copying the timing, cuts and music of a proven style. This is the only official YouTube pacing advice found — [Social Media Today](https://www.socialmediatoday.com/news/youtube-offers-tips-on-working-with-shorts-videos/)
- [C][X] OpusClip 13.5M clips (2026): music in under 2% of clips, B-roll in about 6%. The advice to "cut every few seconds" is not backed by measured cut rates — [OpusClip](https://www.opus.pro/blog/video-editing-tips)
- [A][X] Music bed level: WCAG technique G56 recommends non-speech audio at least **20 dB below** speech. German public broadcasters require a speech-to-background loudness difference of **at least 7 LU** (per a Salford/Fraunhofer paper). These are intelligibility standards, not retention evidence — [W3C G56](https://www.w3.org/WAI/WCAG21/Techniques/general/G56.html); [Salford repository](https://salford-repository.worktribe.com/OutputFile/1488623)
- [D][X] The "8-second attention span" (Microsoft, 2015) "doesn't prove (or even attempt to prove)" any such span. Don't build rules on it — [Biteable](https://biteable.com/blog/video-scene-length/)

### Inferences
- For 35–45 s of narration, about **165–200 wpm** sits above the slow band that lost viewers in Guo et al. and below the 200–270 wpm comprehension cliff. That works out to roughly **100–145 words per Short**. Dense numbers like "$4.2B" and dates take longer to process, so slow slightly on figures and speed up on connective lines. (Inference.)
- Cut density: the inverted-U argues against maximal cutting. The house "punch-ins + motion graphics" style is in range as long as each visual change carries information (a new number, date or quote). Gratuitous movement on every beat risks the downslope. A practical heuristic, not an evidence-based number: one meaningful visual change every ~1.5–3 s.
- Music: keep the bed well under the voice, about −20 dB relative to speech (WCAG), or at least 7 LU lower by broadcast practice. A dark ambient bed fits the genre. TikTok's >120 BPM finding is about ads and may not suit documentary tone.

### Gaps
- No controlled evidence on **cuts per second** or **visual-change frequency** for Shorts.
- No evidence found on **sound effects** (whooshes, risers, typewriter ticks) and retention.
- No short-form-specific speech-rate study measuring *retention*. Xiao et al. measured engagement (shares); Guo et al. covered long-form education.

## 4. Re-hooks, open loops and the curiosity gap

### Takeaway
The psychology behind open loops holds up for **curiosity and reward-seeking**: Loewenstein's information gap theory and Kang et al. 2009. It **does not** hold up for the Zeigarnik "unfinished tasks are remembered better" claim, which a 2025 meta-analysis found doesn't replicate. The related Ovsiankina effect (the urge to *resume* interrupted tasks) does hold. There is **no evidence for a specific re-hook interval**: the 8–10 s cadence is a practitioner heuristic.

### Cited Findings
- [A][X] Kang, Hsu, Krajbich, Loewenstein, McClure, Wang & Camerer, *Psychological Science* (2009), fMRI plus behavioural trivia studies. Curiosity correlated with caudate activity, a region linked to anticipated reward. People spent more scarce tokens or waiting time to learn answers when more curious. Curiosity raised memory-region activity after incorrect guesses, and higher curiosity predicted better recall of surprising answers 1–2 weeks later — [Berkeley abstract](https://neuroecon.berkeley.edu/papers/papers_files/Kang_PsychSci_2009.html); [PubMed](https://pubmed.ncbi.nlm.nih.gov/19619181/)
- [A][X] The full Kang et al. paper also reports that curiosity is an **inverted-U function of confidence**: highest when people are moderately sure of the answer. This is from the paper, not the abstract I retrieved, so verify before quoting — [CMU PDF](https://www.cmu.edu/dietrich/sds/docs/loewenstein/WickCandleLearning.pdf)
- [A][X] Loewenstein (1994, *Psychological Bulletin*), information gap theory: curiosity arises from a gap between what one knows and what one wants to know. The size of the perceived gap predicts how intense the curiosity is (summarised in later reviews retrieved via search) — [PMC review](https://pmc.ncbi.nlm.nih.gov/articles/PMC7286947); [Springer](https://link.springer.com/article/10.1007%2Fs00429-020-02074-x)
- [A][X] Ghibellini & Meier, *Humanities and Social Sciences Communications* 12:962 (Jul 2025), meta-analysis: **no memory advantage for unfinished tasks** (Zeigarnik), but a general tendency to **resume** interrupted tasks (Ovsiankina). "The Ovsiankina effect represents a general tendency, whereas the Zeigarnik effect lacks universal validity." — [IDEAS/RePEc](https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html)
- [A][X] Loewenstein, Raghunathan & Heath, *Journal of Marketing* (2011), "repetition-break" plot structure: set up a pattern, then break it with a final event that reframes it. Ads with this structure were more likely to be singled out by industry judges, shared and viewed on YouTube, and to improve brand opinion. About 4% of TV ads use it. The press release reports direction only, not effect sizes — [University of Illinois](https://news.illinois.edu/repetition-break-plot-structure-makes-effective-tv-ads-research-shows/)
- [A][TT] Luo et al. (ICIS 2023): the engagement penalty from AI voice was largest at the **rising-action** stage. This suggests that mid-video escalation is where viewers are most sensitive to delivery quality — [AIS eLibrary](https://aisel.aisnet.org/icis2023/user_behav/user_behav/24)
- [B][IG] Instagram (Aug 2026): use Insights to find the drop-off point. A dip at a specific second means that section needs work — [Social Media Today](https://socialmediatoday.com/news/instagram-shares-tips-on-video-creation/827172)
- [A][YT] YouTube's definition of retention "dips": "viewers are abandoning or skipping at that specific part of your video." — [YouTube Help](https://support.google.com/youtube/answer/9314415?hl=en)
- [C][X] OpusClip (2026) recommends moving a strong moment to wherever your own retention graph drops (advice, no data) — [OpusClip](https://www.opus.pro/blog/video-editing-tips)

### Inferences
- **Re-hook every 8–10 s: KEEP as a heuristic, but re-ground it.** Base the re-hook on the information gap, not on Zeigarnik "memory" claims. Each re-hook should open a *small, closable* gap the viewer feels close to closing, such as "the auditors found it in one ledger…". Per Kang's inverted-U, moderate confidence gives maximum curiosity. Vague mega-teases make poor re-hooks.
- Place re-hooks where your own retention graphs dip, rather than on a fixed clock. Over 20–40 videos, a stable dip pattern (e.g., at 9–12 s, where the "setup" ends) should decide the cadence.
- Repetition-break is a natural fit for the scandal format: three escalating "case file" beats, then a reframe ("…and none of it was illegal").
- Avoid "promise inflation". Curiosity that is never paid off risks breaking trust. I found no direct short-form evidence on this; see the gap below.

### Gaps
- No short-form study tests **re-hook frequency** (e.g., every 5 vs 10 vs 15 s) or **open-loop scripting** against retention.
- No evidence found on **curiosity-gap "bait" backlash** (perceived manipulation, negative comments, "not interested" signals) in short-form.
- Galloway has a separate "open loop" thread that I did not retrieve.

## 5. Endings and loops

### Takeaway
Since **31 March 2025**, YouTube counts a Shorts view on every start *and replay*. Seamless loops therefore raise public view counts and can push average percentage viewed above 100%. However, loops **don't add "engaged views"**, which YouTube Partner Program eligibility and Shorts revenue use. Evidence that loops cause better *distribution* is anecdotal. There is no evidence either way on end cards in Shorts, or on audience backlash against loops.

### Cited Findings
- [A][YT] From 31 Mar 2025, Shorts views count "each time a Short starts playing or replaying", with no minimum watch time. The old metric became "**engaged views**" (in Advanced Mode). YPP eligibility and revenue sharing still use engaged views, and YouTube says to use engaged views when comparing against content from before the change — [TechCrunch, 26 Mar 2025](https://techcrunch.com/2025/03/26/youtube-is-changing-how-youtube-shorts-views-are-counted); [Search Engine Journal](https://www.searchenginejournal.com/youtube-changes-shorts-view-counts-no-change-to-monetization/543005/); [Digital Music News](https://www.digitalmusicnews.com/2025/03/27/how-does-youtube-shorts-count-views-2025/)
- [C][YT] vidIQ (2026 revision of its 2021 post): replays can add watch time but "do not guarantee a doubling or count as additional engaged views". The 2021 original's case study (one animator's APV going from about 100% to about 200% after looping) is a single anecdote — [vidIQ](https://vidiq.com/blog/post/double-youtube-watch-time-looping-shorts)
- [A][YT] YouTube Help (long-form retention page): segment views can exceed the video's overall view count because "within a single view the same viewer may watch portions of your content multiple times". "Spikes" mean watching, rewatching or sharing — [YouTube Help](https://support.google.com/youtube/answer/9314415?hl=en)
- [C][YT] CoSchedule: Shorts replay automatically and replays count, so APV can exceed 100% — [CoSchedule](https://coschedule.com/social-media-marketing/youtube-metrics)
- [C/D][YT] Jenny Hoyos treats storytelling plus looping as the core of a good Short and asks "is this something people will rewatch?" — [Skool summary](https://www.skool.com/communitybuilders/how-to-make-any-short-go-viral); [vidIQ interview](https://vidiq.com/blog/post/how-jenny-hoyos-gets-10m-views-per-youtube-short)
- [C][X] OpusClip 13.5M clips: **outros appear in only 4.6%** and branded intros in about 1%. This is prevalence among clips, not a causal test — [OpusClip](https://www.opus.pro/blog/video-editing-tips)
- [B][YT] YouTube (19 Jul 2026) recommends the Shorts **Related Video** link and an on-screen CTA ("Point at the link so they know where to click") to bridge to long-form. The long video's opening seconds "should confirm they made the right choice" — [Social Media Today](https://www.socialmediatoday.com/news/youtube-offers-tips-on-working-with-shorts-videos/)
- [C][YT] Galloway (2023): Shorts converted subscribers worse per 10k views than long-form overall, except on channels above 1M subs. His hypothesis is that those channels use better CTAs — [Threadreader](https://threadreaderapp.com/thread/1646898356419981315.html)
- [A][YT] Shorts-feed watch hours don't count toward the 4,000-hour YPP threshold, and looping doesn't change that (via search summary of vidIQ/YouTube guidance) — [vidIQ](https://vidiq.com/blog/post/double-youtube-watch-time-looping-shorts)
- [C][YT] Creators were sceptical of the March 2025 view inflation and expected RPM per thousand views to fall — [Digiday](https://digiday.com/media/youtube-shorts-view-count-update-wins-over-brands-but-creators-arent-sold/)

### Inferences
- **Ironic last line that loops back: CONFIRM, with honest expectations.** It mechanically raises public views and APV, which is likely a satisfaction signal. It doesn't raise engaged views or revenue directly. The ironic callback also fits the repetition-break and twist literature (see sections 4 and 8).
- **No end card: CONFIRM for the loop.** A verbal "follow for more" breaks the seamless loop, and outros are rare among performing clips. To send viewers to long-form, use the Related Video link field, which is non-intrusive and recommended by YouTube, rather than a spoken or visual CTA.
- Track **engaged views ÷ views** as a "loop factor". A rising ratio of views to engaged views indicates replays.

### Gaps
- No controlled evidence that seamless loops increase **Shorts feed distribution** (vs simply inflating view counts).
- No evidence on **perceived manipulation** or negative sentiment from obvious loop-baiting.
- No study compares **end card / CTA vs none** on Shorts retention or subscriber conversion.

## 6. Length vs completion

### Takeaway
Shorts have been allowed up to **3 minutes since 15 Oct 2024**. Vendor datasets consistently find the highest **retention %** and **median views** at **about 11–30 s**. Practitioner data (Galloway, 2023, pre-3-minute era) finds longer Shorts and those with higher *absolute* view duration got more views. The client's 35–45 s sits just above the vendor "sweet spot". That is defensible for narrative content, but completion % will be structurally lower. No source gives a clean 15/30/45/60/90 s completion table for Shorts.

### Cited Findings
- [A][YT] YouTube announced on 3 Oct 2024 that Shorts can run up to 3 minutes (square or vertical), effective **15 Oct 2024**. The previous limit was 60 s. Uploads of 3 minutes or less now register as Shorts — [YouTube Help](https://support.google.com/youtube/answer/15424877?hl=en); [TechCrunch](https://techcrunch.com/2024/10/03/youtube-takes-on-tiktok-with-longer-shorts-templates-trends-and-more)
- [C][YT] quso.ai (29 Jun 2026; about 508k posts, 1,900+ creators, 80+ countries, 12 months, posts at least 14 days old). Shorts **median average view-through about 45%**; top 10% about 91%; bottom 90% about 40%. The **11–20 s** band had the highest median *views*, and it recommends 11–30 s — [quso.ai](https://quso.ai/research/video-retention-benchmarks)
- [C][YT] OverseerOS (16,537 videos, date unknown), median public views by length: **16–30 s: 36,970**; 1–15 s: 21,913; 31–45 s: 22,947; 46–60 s: 20,938 — [OverseerOS](https://www.overseeros.com/blog/best-youtube-shorts-length)
- [C][YT] Galloway (Apr 2023; 5,400 Shorts): most Shorts were 20–40 s, and "Longer shorts in the study performed much better on average". Shorts with **AVD above 50 s averaged 4.1M views**. "Just making a long short isn't the goal, making a short that holds people for as long as possible is." Length made no meaningful difference to RPM — [Threadreader](https://threadreaderapp.com/thread/1646898356419981315.html)
- [C][YT] vidIQ's own channel (2.39M subs; June 2026 trailing 12 months): Shorts **73.6% APV**, vs 30.3% for its long-form. "Do not compare the two formats directly." — [vidIQ](https://vidiq.com/blog/post/increase-audience-retention-youtube/)
- [D][YT] OpusClip claims 15–30 s Shorts "consistently achieve the highest retention rates, often exceeding 80%" (no method). Zebracat claims "60–70% of Shorts viewers watch a video until the end" (no method). Hoyos's Shorts are reportedly about 34 s (secondary summary) — [OpusClip](https://www.opus.pro/blog/ideal-youtube-shorts-length-format-retention); [Zebracat](https://www.zebracat.ai/post/youtube-shorts-statistics); [Knowt summary](https://knowt.com/note/e40546ff-6565-4b65-acd6-6d3d2717dabe/Meet-the-YouTuber-Who-Solved-Shorts-Jen)
- [B][TT] TikTok ads (2021 blog): ads of 21–34 s saw "a 280% lift in conversion" vs shorter or longer ads. Another TikTok claim: "1 in 4 top-performing videos have a duration between 21 and 34 seconds", with a +1.6% lift in impressions. Shopify notes behaviour may be shifting away from this window — [TikTok for Business](https://ads.tiktok.com/business/en-US/blog/creative-that-drives-conversions); [Shopify](https://www.shopify.com/blog/how-long-can-a-tiktok-be)
- [C][YT] Metricool 2026 study (reported 3 Aug 2026; 799,718 videos, 71,177 accounts, US): Shorts made up 61% of measured views, Shorts traffic more than doubled year on year, and Shorts AVD "has fallen sharply" (no figure given) — [Tubefilter](https://www.tubefilter.com/2026/08/03/youtube-shorts-long-form-study-metricool/)
- [A][KS] A 2026 QoE paper reports a **median video length of 22 s** in its short-video sessions — [arXiv 2603.18575](https://arxiv.org/abs/2603.18575)

### Inferences
- Expect APV in the **~55–75%** range at 35–45 s for a well-made narrative Short, vs 80%+ that sub-25 s loops can reach. This is an inference from quso.ai's median of 45% and top-decile 91%, plus vidIQ's 73.6%. The ranking system appears to weigh *both* VVSA and how long people stay (Galloway).
- Test a 25–32 s cut of the same story against the 35–45 s house length on matched topics. If absolute AVD holds while APV rises, shorten. If AVD drops, keep the length.

### Gaps
- No public **completion rate by length bucket** (15/30/45/60/90 s) for YouTube Shorts with disclosed method.
- No post-October-2024 study of **60–180 s Shorts** performance.
- Galloway's 2023 white paper (if it was published) was not found.

## 7. Faceless format and AI voice: does synthetic narration hurt retention or trust?

### Takeaway
The best short-form evidence (TikTok panel data) finds a **modest engagement penalty** for AI-generated voice: about 5–7% fewer likes, comments and shares, largest at the rising-action stage. Lab studies show trust depends more on **delivery quality and disclosure** than on whether the voice is human or synthetic: an AI label reduces credibility. British "standard" (RP/SSBE) accents carry high prestige and perceived competence among UK listeners, but not necessarily higher trust. YouTube's July 2025 "inauthentic content" monetisation policy is a structural risk for templated AI-narrated channels. No study measures AI voice vs human voice on *retention* (APV/VVSA) directly.

### Cited Findings
- [A/B][TT] Luo, Zheng, Yin & Teo, ICIS 2023 (short paper, preliminary; panel of 21,541 TikTok videos from 3,647 creators; fixed-effects regressions). AI-generated voice reduced **likes by 5.4%, comments by 5.2% and shares by 7.4%**. The effect was "especially pronounced at the rising action stage" — [AIS eLibrary](https://aisel.aisnet.org/icis2023/user_behav/user_behav/24)
- [B][TT] Zhang, Zhou & Lee (UBC Sauder; CIST 2023; news 16 May 2024; 554,252 TikTok videos). AI-voice adopters made **24% more videos per week** with **63% more** total weekly duration. They appeared on camera less, and their videos became **more negative in sentiment**. The news release gives no engagement metrics. A lab-blog summary reports mixed engagement effects: positive for less-experienced creators, negative for established ones. Another summary gives 21.8% for the productivity figure, a discrepancy between versions — [UBC News](https://news.ubc.ca/2024/05/tiktok-users-more-productive-and-negative-when-they-use-ai-voice/); [UBC lab blog](https://blogs.ubc.ca/genemoolee/2022/07/06/how-does-ai-generated-voice-affect-online-content-creation-evidence-from-text-to-speech-adoption-in-tiktok/)
- [A][X] Maltezou-Papastylianou et al. (Essex): synthetic voices were rated less trustworthy than human voices delivered *with deliberate trustworthy intent*, but could be rated **more** trustworthy than *neutrally* delivered human voices — [Essex repository](https://repository.essex.ac.uk/41541/1/Trustworthiness_Maltezou-Papastylianou_et_al.pdf)
- [A][X] Cognitive Science Society paper: explicit AI labelling reduces perceived credibility and social engagement. Human recordings had higher emotion-recognition accuracy than TTS (79.82% vs 72.65%) and were rated more natural — [CogSci](https://journalpub.escholarship.org/cognitivesciencesociety/article/49426/galley/37388/download)
- [B][X] A 2026 study (Kipp et al., per search summary) found labels shifted ratings regardless of the actual source: AI voices labelled "human" outscored human voices labelled "AI". I couldn't confirm which retrieved link is this paper — [arXiv 2605.28064](https://arxiv.org/pdf/2605.28064)
- [B][X] Odyssey 2026 workshop paper: fully synthetic speech was detected at **below-chance** levels — [ISCA archive](https://www.isca-archive.org/odyssey_2026/erscoi26_odyssey.pdf)
- [D][X] A vendor-commissioned study of over 10,000 listeners ranked a MiniMax voice highly for trust. It compared AI voices only, and the vendor commissioned it — [TechRadar](https://www.techradar.com/pro/people-dont-trust-bad-ai-voices-listeners-rated-a-chinese-startups-synthetic-voices-higher-for-trust-and-realism-than-those-from-microsoft-google-and-amazon)
- [A][YT] YouTube Partner Program update effective **15 Jul 2025**: "repetitious content" was renamed "**inauthentic content**", targeting mass-produced or repetitive videos. YouTube's examples include narrated stories with only superficial differences and slideshows with the same narration. Channels that *use AI* remain eligible; the target is low-effort mass production — [TechCrunch, 9 Jul 2025](https://techcrunch.com/2025/07/09/youtube-prepares-crackdown-on-mass-produced-and-repetitive-videos-as-concern-over-ai-slop-grows); [Social Media Today](https://www.socialmediatoday.com/news/youtube-clarifies-monetization-update-inauthentic-repeated-content/752892/)
- [B][X] British accents: a QMUL 2019 survey of 38 accents found Received Pronunciation ("the Queen's English") still attracts top prestige. SSBE tends to be rated more favourably within the British Isles. Working-class accents were judged about 14% less intelligent in a UK study. *Trust* results vary: a small UCLA student study rated West Country highest for trust, RP moderate, and RP highest for education — [QMUL](https://www.qmul.ac.uk/news/latest-news/2019/hss/british-people-still-think-some-accents-are-smarter-than-others--what-that-means-in-the-workplace.html); [Chalmers](https://research.chalmers.se/publication/538646/file/538646_Fulltext.pdf); [Yahoo/UK study](https://uk.news.yahoo.com/working-class-accent-seen-sign-130948675.html); [UCLA](https://languagedlife.ucla.edu/?p=3881)
- [A][X] Speech rate: see section 3. Faster narration retains better up to roughly 200–270 wpm. Speech rate has a positive effect on TikTok shares (Xiao et al. 2024) — [Emerald](https://www.emerald.com/intr/article/doi/10.1108/INTR-07-2023-0521/1255369/Exploring-user-engagement-behavior-with-short-form)

### Inferences
- The likely cost of AI narration is **single-digit-percent engagement**, not a collapse. Delivery is the main lever. Trust studies show deliberate, expressive delivery beats neutral. Use the most expressive TTS available, with emphasis on numbers and names, and tune pauses before reveals. Because the penalty peaks at **rising action**, the escalation section is where prosody work pays off most.
- A British RP/SSBE "documentary" voice likely reads as competent and authoritative to UK listeners. That fits the case-file genre. Whether US or global audiences make the same association was not tested in what I found.
- **Policy risk outweighs the voice-quality risk.** A templated pipeline with the same voice, music bed and structure on every video is the pattern YouTube's inauthentic-content examples describe. Vary script structure, visuals and openings across videos, and make the original research and editorial angle visible.
- Disclosure: labels lower credibility in labs, but YouTube's altered/synthetic disclosure rules apply to realistic depictions. Coordinate with the policy/compliance research stream; this note doesn't cover the disclosure rules.

### Gaps
- No study measures **AI vs human narration on APV or VVSA** for Shorts.
- No study of **British vs American narration** on retention for global or US short-form audiences.
- No evidence on whether audiences detect or penalise "faceless" channels specifically, as distinct from AI voice.
- YouTube's later (2026) clarification of inauthentic-content categories was mentioned in one result but not verified.

## 8. Storytelling structures that retain in short-form documentary

### Takeaway
Rigorous structure evidence comes from **advertising**, not Shorts. Complete dramatic arcs (five-act form) predict higher ad liking. "Repetition-break" structures (pattern, then twist) predict sharing and recognition. Platforms advise storytelling in general terms. For the house format, the evidence supports **cold open (stakes) → escalation → reframing twist → ironic payoff that loops**. No study tests "in medias res" against chronological openings on Shorts.

### Cited Findings
- [A][X] Quesenberry & Coolsen, *Journal of Marketing Theory and Practice* (2014; 108 Super Bowl ads over 2 years). Ads with full **five-act dramatic form** (exposition, rising action, climax, falling action, denouement) had significantly higher consumer favourability: mean 0.68 vs −0.53 without it. The number of acts was positively associated with favourability. These are ratings polls, not sales — [Messiah Mosaic](https://mosaic.messiah.edu/bus_ed/31); [JHU Hub](https://hub.jhu.edu/2014/01/31/super-bowl-ads/)
- [A][X] Repetition-break structure (Loewenstein, Raghunathan & Heath, *Journal of Marketing*, 2011): more likely to be shared, viewed on YouTube and singled out by judges. About 4% of TV ads use it — [University of Illinois](https://news.illinois.edu/repetition-break-plot-structure-makes-effective-tv-ads-research-shows/)
- [B][TT] TikTok: "TikTok users still value a great story over anything else". "Almost half of the best performing auction ads" tell their stories "in emotionally appealing ways" — [TikTok PDF](https://ads.tiktok.com/business/library/Auction_Ads_Creative_Tips.pdf)
- [B][YT] Google ABCDs: "hook and sustain attention with an immersive story". Kantar-modelled +30% short-term sales likelihood and +17% long-term brand contribution (n = 11,000 ads, Apr 2021) — [YouTube ABCDs](https://www.youtube.com/intl/en_ae/ads/abcds-of-effective-video-ads); [Kantar](https://cdne.kantar.com/industries/technology-and-telecoms/validating-googles-abcd-framework-with-the-power-of-artificial-intelligence)
- [A][TT] The AI-voice penalty concentrates at the **rising action** stage, which means narrative stage interacts with delivery (Luo et al., ICIS 2023) — [AIS eLibrary](https://aisel.aisnet.org/icis2023/user_behav/user_behav/24)
- [A][X] Negativity in headlines increases consumption (Robertson et al. 2023), which supports scandal and loss framing at the stakes step — [Nature](https://www.nature.com/articles/s41562-023-01538-4)
- [A][X] Curiosity improves memory for surprising answers (Kang et al. 2009), which supports building towards a *surprising* reveal or twist rather than an expected one — [PubMed](https://pubmed.ncbi.nlm.nih.gov/19619181/)
- [C/D][YT] Hoyos: storytelling plus looping is the core of what makes a good Short — [Skool summary](https://www.skool.com/communitybuilders/how-to-make-any-short-go-viral)

### Inferences
- A 40 s template consistent with the evidence (inference):
  - **0–3 s: cold open / stakes.** WHO + $ + negative verb, on screen and spoken at t = 0.
  - **3–12 s: context in one breath.** The "how it was supposed to work".
  - **12–30 s: escalation.** Two or three repetition beats, each a bigger number, date or document. Re-hook at each beat.
  - **30–38 s: the break or twist** that reframes everything.
  - **38–40+ s: the ironic line** that semantically connects back to frame 0, for the loop.
- This compresses the five-act form; falling action and denouement merge into the ironic line. In a 35–45 s runtime, the denouement should be a single line.

### Gaps
- No Shorts- or TikTok-specific study of narrative structure (cold open vs chronological, twist vs no twist) against retention.
- No evidence comparing **"in medias res"** openings to "thesis-first" openings in short-form documentary.

## 9. Measurement: reading Shorts retention data and benchmarks

### Takeaway
YouTube defines **Viewed vs swiped away** but publishes **no benchmarks**. Since March 2025, "views" include replays and **engaged views** are the comparable legacy metric. Long-form tools such as "Intro" (30-second retention) and "Key moments" (videos of at least 60 s only) don't map cleanly onto Shorts. The practitioner benchmarks are VVSA ≥ 60% to survive and 70–90% to win (Galloway, 2023). APV medians in vendor data range from about 45% (quso.ai, many creators) to 73.6% (vidIQ, one channel). Compare against your own channel, by length bucket.

### Cited Findings
- [A][YT] YouTube Help: "Viewed (vs. swiped away): The percentage of times viewers viewed your Shorts versus swiped away", shown in the Reach and Overview reports — [YouTube Help](https://support.google.com/youtube/answer/9314355?hl=en)
- [C][YT] "YouTube publishes no official benchmarks for viewed vs swiped away, retention, or any other Shorts metric" — [1of10](https://1of10.com/blog/youtube-shorts-analytics/)
- [A][YT] YouTube Help on formats: "Audience behavior is different across formats, therefore success may look different". Compare like with like — [YouTube Help](https://support.google.com/youtube/answer/12942217)
- [A][YT] YouTube Help on retention (long-form page): "Intro tells you what percentage of your audience still watched your video after the first 30 seconds". "Typical retention" compares against your 10 latest videos of similar length. Key moments need a video of at least 60 s and at least 100 views. Spikes mean rewatching or sharing; dips mean abandoning or skipping — [YouTube Help](https://support.google.com/youtube/answer/9314415?hl=en)
- [A][YT] Views vs engaged views (from 31 Mar 2025): views include replays; engaged views exclude loops and are used for YPP and revenue — [TechCrunch](https://techcrunch.com/2025/03/26/youtube-is-changing-how-youtube-shorts-views-are-counted)
- [C][YT] Galloway (2023): VVSA under 60% "rarely performed well", and the best were at 70–90%. Likes, shares and comments showed "no strong relationship" with performance — [Threadreader](https://threadreaderapp.com/thread/1646898356419981315.html)
- [C][YT] quso.ai (Jun 2026): Shorts median average view-through about 45%, top decile about 91%. Its rough guide: 40–45% is average, 50–60% is doing well — [quso.ai](https://quso.ai/research/video-retention-benchmarks)
- [C][YT] vidIQ (Jun 2026 trailing 12 months, own channel): Shorts APV 73.6%. For Shorts, it advises watching loop and rewatch behaviour, not APV alone — [vidIQ](https://vidiq.com/blog/post/increase-audience-retention-youtube/)
- [D][X] Conflicting third-party three-second "hold" targets: about 80% (Humble & Brag), ≥70% (JMLTech), 60%+ (GrowIT), and ">70% strong, <50% rewrite" (Go-Viral). None has a disclosed method — [GrowIT](https://www.grow-it.se/en/resources/short-form-video-retention-benchmarks); [JML Tech](https://www.jmltechstudios.com/blog/why-first-3-seconds-decide-your-video); [Go-Viral](https://www.go-viral.app/blog/hook-first-3-seconds/)
- [B][IG] Instagram: use **skip rate**, and a drop at about 4 s signals a weak hook. High saves with low shares means the content needs to be more shareable — [Social Media Today](https://socialmediatoday.com/news/instagram-shares-tips-on-video-creation/827172)
- [A][KS] Industry convention: watch time under 3 s is treated as negative feedback (Kuaishou) — [arXiv 2308.13249](https://arxiv.org/html/2308.13249v2)

### Inferences
- **Diagnostic order for each Short:**
  1. **VVSA.** This measures frame 0 plus the first spoken line. Below 60%: rewrite the hook. Target ≥70%.
  2. The **shape of the retention curve in the first 3–5 s.** The steepness of the initial cliff after the swipe decision shows whether the promise was kept.
  3. **Mid-video dips.** Map these to script beats to place re-hooks.
  4. **End-of-video behaviour.** A rise or plateau at the end, or APV above 100%, indicates a working loop.
  5. **Engaged views ÷ views** as the loop factor.
- Benchmark against your own trailing 20–30 Shorts **within a length band** (e.g., 35–45 s). Don't use cross-channel vendor medians, which mix lengths and niches.
- Pre- and post-March-2025 comparisons must use engaged views.
- Summary of house-rule verdicts, drawn from all sections:
  - **Frame 0 hook:** confirmed (strong convergent evidence).
  - **WHO + $ ≤3 s:** confirmed, refined to add negative or contradiction verbs.
  - **Re-hook every 8–10 s:** plausible heuristic; tie it to observed dips.
  - **Ironic loop-back:** confirmed mechanically (replays count as views); no direct revenue effect.
  - **No end card:** confirmed for loop integrity; use the Related Video link instead.
  - **35–45 s:** defensible, but A/B test against 25–32 s.
  - **AI British voice:** small engagement penalty likely; invest in expressive delivery and avoid templated sameness (inauthentic-content policy).

### Gaps
- YouTube's Shorts-specific help on the **retention graph** (relative vs absolute, how loops render above 100%) was not retrieved. The help pages I retrieved describe long-form retention.
- No public Shorts benchmark for "typical" VVSA by niche (documentary or finance).
- No public data on how YouTube weighs VVSA vs APV vs engaged views in Shorts ranking. Practitioner inference only.

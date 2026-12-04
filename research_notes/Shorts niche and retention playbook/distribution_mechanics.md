# YouTube Shorts Distribution Mechanics (current to 2 Dec 2026)

Evidence grades used on every claim: **[A]** YouTube official (Help Center, Official Blog, TeamYouTube post). **[B]** a named YouTube employee (Todd Sherman, Rene Ritchie, Todd Beaupré), on Creator Insider or quoted by press. **[C]** peer-reviewed or systematic academic data (arXiv/KDD). **[D]** vendor or tool-company data. **[E]** creator anecdote, analyst theory or SEO blog. "(via X)" means I could not open the primary page and am relying on a secondary that quotes it. **OUTDATED** marks advice that later changes have superseded.

Client case: a faceless documentary Shorts channel, 35–45 s videos. Seven Shorts went up in about 15 hours on 2 Dec 2026. The first two got about 250 views each and the rest got 0–5.

## 1. Feed mechanics: seed audiences, viewed vs swiped away, signals, and what a "view" is

### Takeaway
YouTube's own account has stayed the same since 2023. Each Short is shown to a small "seed" group of viewers who are likely to enjoy it. Whether it then expands or fades depends on how that group reacts, mainly whether they stay to watch or swipe away. Since **24 Aug 2026**, a public "view" on every format counts from the first frame, so a Short's view count is now close to the number of times it started playing in someone's feed. The stricter "engaged view" still drives analytics and pay. YouTube says this change did not alter recommendations.

### Cited Findings
- **[B] 25 Aug 2023.** Todd Sherman (Shorts product lead) said: "There are parts of the algorithm that try and find people, find creators an audience." The system looks for a "seed audience" that might enjoy a video. Depending on how that audience responds, the video may get much more traffic or taper off. Rising-then-falling views come from this process, not from a fixed cap. — [TechCrunch](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)
- **[B] 23 Aug 2023, Creator Insider Q&A.** Sherman: the system tries to "find a set of people that may enjoy your video and depending on how that goes…". Also: "The audience is the algorithm." A new creator's early views are "exploratory." On a Short that flops: "learn from it and move forward and try again." — timestamped transcription of [Creator Insider video](https://www.youtube.com/watch?v=n3jsYK_-aRU) (via [OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/))
- **[B] 2023.** Sherman described the main difference from long-form: in the Shorts feed people swipe without knowing what comes next, so most views come from the feed itself rather than from a viewer choosing a thumbnail. — [vidIQ summary of the interview](https://vidiq.com/blog/post/youtube-shorts-algorithm/); [Fliki/TechCrunch-attributed summary](https://fliki.ai/blog/youtube-shorts-algorithm)
- **[B] 2023.** Sherman said the Shorts feed favours diversity, because people swipe through hundreds of Shorts in a session against 10–20 long-form videos. — [TechCrunch](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)
- **[B] 2023.** Rene Ritchie said early Shorts views feel "more like impression than traditional views." — (via [OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/))
- **[A] 2023, "Viewed vs swiped away."** YouTube added two Studio metrics, "Shown in feed" and "Viewed (vs. swiped away)," in Advanced and content-level analytics on web and mobile. — [YouTube Community video post](https://support.google.com/youtube/community-video/273390203/new-youtube-shorts-metric-viewed-vs-swiped-away?hl=en). OutlierKit quotes Help article 12942217 as saying the metric "Highlights the percentage of times that viewers viewed your Shorts versus swiped away" ([OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/)). **Conflict:** when I fetched that Help page on 2 Dec 2026, its current version did not mention the metric ([YouTube Help 12942217](https://support.google.com/youtube/answer/12942217?hl=en)). One blog says Studio now calls it "Stayed to watch" ([Prepublish, E](https://prepublish.ai/blog/viewed-vs-swiped-away-youtube-shorts)). That rename is unverified.
- **[E] Benchmarks.** YouTube publishes no official target for viewed-vs-swiped. A critical blog calls widely repeated cutoffs (such as "70% swipe-away is fatal") SEO fabrications. — [Prepublish](https://prepublish.ai/blog/viewed-vs-swiped-away-youtube-shorts) and search summary of [1of10](https://1of10.com/blog/youtube-shorts-analytics/)
- **[A] Signals, Help Center, 2026 version.** Recommendations use: videos a viewer watches, ignores or dismisses; "how long and how much of a video they watch"; "Not interested"; searches, likes, shares, comments and survey responses; subscriptions and language; inferred topic and format interests, plus what "similar viewers also enjoyed"; and real-time context (device, time of day). The page does not name swipes or skips explicitly. — [YouTube Help: YouTube's recommendation system](https://support.google.com/youtube/answer/16533387?hl=en)
- **[A] 2026.** The same page says the system "uses fresh performance data for each individual video, rather than relying on past results," and "aims to give as many videos as possible a chance to be discovered." — [YouTube Help 16533387](https://support.google.com/youtube/answer/16533387?hl=en)
- **[A] 2026.** The Shorts feed is "snackable and trendy" and "leans on recency." — [YouTube Help: Good to know about recommendations](https://support.google.com/youtube/answer/16559651?hl=en)
- **[A/B] 25 Jun 2026, feedback controls.** YouTube removed the dislike button from the Shorts player and replaced the thumbs-up with a heart. Viewers now steer the feed with "Not interested" and "Don't recommend this channel." YouTube said it would "rely on our more precise controls." — (via [OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/), citing [Engadget](https://www.engadget.com/2202221/youtube-shorts-nixes-dislikes-adds-double-playback-speed/)). Secondary only.
- **[C] Skip signals in short-video recommenders.** Google researchers built a "not-to-recommend" loss that trains retrieval on items users reject, for sequential recommenders (2023). The abstract does not confirm the product it was tested on. — [arXiv 2308.12256](https://arxiv.org/abs/2308.12256v1). Kuaishou reports that in short-video feeds, skips are often the only feedback, because users seldom like or dislike. — [arXiv 2308.13249](https://arxiv.org/pdf/2308.13249). Treating passive skips naively can hurt model quality. — [arXiv 2308.04086 (SINE)](https://arxiv.org/pdf/2308.04086)
- **View definition, step 1. [B] 2023 (OUTDATED):** a Shorts view required some intent to watch, a "meaningful threshold" that YouTube kept secret and adjusted from time to time. — [TechCrunch 2023](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)
- **View definition, step 2. [A] 31 Mar 2025:** a Shorts view counts whenever a Short starts to play or replay, with no minimum watch time, so each loop adds a view. The old metric became "engaged views," shown in Analytics Advanced Mode. YPP earnings still use engaged views and engaged watch hours, and YPP eligibility still uses "qualified views." YouTube advised using engaged views when comparing against content published before 31 Mar 2025. — [TechCrunch, 26 Mar 2025](https://techcrunch.com/2025/03/26/youtube-is-changing-how-youtube-shorts-views-are-counted); [SEJ](https://www.searchenginejournal.com/youtube-changes-shorts-view-counts-no-change-to-monetization/543005/)
- **View definition, step 3. [A] Blog of 19 Aug 2026, effective 24 Aug 2026:** a view now counts from the first frame on Shorts, long-form, podcasts and live. A Short "is counted as a view" "the moment it starts to play." An engaged view means the viewer clicked to watch or watched past the initial seconds. Most analytics (CTR, AVD, retention) are still calculated on engaged views. YouTube says "the algorithm is unchanged," recommendations are not affected, and YPP eligibility is unchanged. — [YouTube Official Blog: What are "Engaged" Views](https://blog.youtube/inside-youtube/engaged-views-youtube-explained/); [SEJ](https://www.searchenginejournal.com/youtube-changes-how-it-counts-views-on-long-form-live/586166/)
- **First frame / hook.** I found no official YouTube statement about the first frame as such. The "first 3 seconds are crucial" claim comes from vendors. — [vidIQ, D/E](https://vidiq.com/blog/post/youtube-shorts-algorithm/)

### Inferences
- Since 24 Aug 2026, a Short's view count roughly equals the number of times it was served and began playing. The client's figures therefore mean:
  - The first two Shorts were each served about 250 times. That is a typical small seed test that then tapered off (Sherman's model).
  - The later Shorts showing 0–5 views were barely served at all. They did not fail a swipe test; they hardly entered the feed.
  - That distinction should drive the diagnosis (see section 8).
- In a feed with no thumbnail choice, the opening frames act as the "thumbnail" for the stay-or-swipe decision. That makes viewed-vs-swiped the most direct test signal. This is inferred from the mechanism; YouTube has not stated it.
- After 25 Jun 2026, "Not interested" and "Don't recommend channel" are the explicit negative signals. Shock-bait openings that trigger them probably cost more than one swipe-away. This is inference.

### Gaps
- YouTube has never published the size of the seed audience, how long the test window lasts, or the thresholds for expanding a Short. Figures such as "24–72 h seed window" are unsourced blog claims ([search summary of revid / sendshort blogs](https://www.revid.ai/blog/youtube-shorts-getting-no-views)).
- I could not confirm the current Studio name and location of "viewed vs swiped away" from a primary page.
- No official statement says how loops, rewatches, shares or subscribes are weighted against stayed-to-watch. YouTube lists them only as signals.

## 2. What YouTube and its staff have said: frequency, consistency, timing, topics, deleting and re-uploading, long-form, "the audience is the algorithm"

### Takeaway
Since 2023 YouTube has said consistently that posting volume earns no algorithmic bonus or penalty. The stated priorities are quality over quantity, posting time does not matter (except for news), and deleting and re-uploading Shorts risks being treated as spam. Trying Shorts does not inherently confuse or penalise a channel. The biggest 2026 change was not about cadence. On 1 Oct 2026 YouTube said Shorts recommendations will reduce the reach of re-uploaded or unoriginal content, and in July 2026 it tightened the wording of its "generic/repetitive" and AI-slop monetisation rules.

### Cited Findings
- **[B] 23–25 Aug 2023, Sherman on frequency:** "There is nothing in our systems that's like when you hit the five video or 10 short threshold per day" that unlocks anything. — [Creator Insider](https://www.youtube.com/watch?v=n3jsYK_-aRU) (via [OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/)). He also said effort is "probably better spent in just making a better video and fewer of them," and that nothing in the algorithm expands or reduces reach because you post more. — [Benzinga](https://www.benzinga.com/news/23/08/34020532/youtube-shorts-chief-debunks-popular-myths-no-posting-10-videos-a-day-doesnt-affect-your-performance); [TechCrunch](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)
- **[B] 2023, Sherman on posting time:** "It's not something that we think about optimizing for." News creators are the exception, because freshness matters. — [Creator Insider](https://www.youtube.com/watch?v=n3jsYK_-aRU) (via [OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/)); [TechCrunch](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)
- **[B] 2023, Sherman on delete and re-upload:** "There is a risk there that that gets seen as spam in our systems." He advised against deleting and reposting to make a Short take off. — [Creator Insider](https://www.youtube.com/watch?v=n3jsYK_-aRU) (via [OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/)); [TechCrunch](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)
- **[B] 2023, Sherman on hashtags:** they can be useful, but it is "hard to generalize this advice." On thumbnails: custom thumbnails are mostly unnecessary in the feed. **Partly OUTDATED:** custom thumbnail uploads for Shorts arrived around Jul 2026 ([Creator Insider](https://www.youtube.com/watch?v=IsoUDk7m3yA), via [OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/)). — [TechCrunch 2023](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)
- **[B] 2023, "The audience is the algorithm."** — Sherman, [Creator Insider](https://www.youtube.com/watch?v=n3jsYK_-aRU) (via [OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/)); [SEJ](https://searchenginejournal.com/youtube-explains-how-shorts-algorithm-works/494953)
- **[A] 2026, frequency and consistency:** "Prioritize consistent quality content over a high frequency of uploads." The algorithm "doesn't penalize creators" for taking breaks. A caution: frequently sharing content that doesn't resonate "can, over time, affect your channel's overall performance." — [YouTube Help 16533387](https://support.google.com/youtube/answer/16533387?hl=en)
- **[A] 2026, posting time:** "Publish time is not known to impact a video's long-term performance." Timing still matters for Premieres and live streams. — [YouTube Help 16533387](https://support.google.com/youtube/answer/16533387?hl=en)
- **[A] 2026, Shorts and long-form:** experimenting with formats "will not inherently confuse the algorithm." Drops usually come from how viewers react, not from a penalty. Long-form viewers may be shown your Shorts but don't always engage across formats. — [YouTube Help 16559651](https://support.google.com/youtube/answer/16559651?hl=en)
- **[A] 2026, single flops:** one underperforming video does not penalise the whole channel. Long-term damage can happen if viewers consistently stop watching a channel's recommended videos. — [YouTube Help 16559651](https://support.google.com/youtube/answer/16559651?hl=en)
- **[A] 2026, niche:** viewers are drawn to channels that have shown expertise or a clear niche. New channels benefit from "developing a critical mass of content." — [YouTube Help 16559651](https://support.google.com/youtube/answer/16559651?hl=en)
- **[A] 2026, other myths:** the algorithm doesn't favour monetised videos, and uploading as unlisted first shouldn't significantly affect performance. — [YouTube Help 16559651](https://support.google.com/youtube/answer/16559651?hl=en)
- **[B/E] 2025, unverified:** a quote attributed to Sherman at a 2025 Creator Summit, "we do not reduce distribution of your long-form content if you post Shorts," appears only on blogs. One blog flags it as unverified. — [search summary of creaticalc / marketmakermgmt](https://creaticalc.com/blog/do-youtube-shorts-hurt-long-form). Treat as unconfirmed.
- **[A] ~1 Oct 2026, originality (Shorts recommendations).** A TeamYouTube post, "Prioritizing original content on Shorts," says YouTube will "further prioritize original content and reduce the reach of content re-uploaded from other creators." Channels that "primarily repost or re-upload other creators' videos without adding their own unique elements" may lose Shorts-feed visibility. Added value means "your own commentary, editing, storytelling." This is a recommendation change; monetisation stays under the reused-content policy. — [TeamYouTube post](https://support.google.com/youtube/blog/470890423/prioritizing-original-content-on-shorts?hl=en) (body would not load for me; quotes via [OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/) and [Gigazine, 6 Oct 2026](https://gigazine.net/gsc_news/en/20261006-prioritizing-original-content-on-youtube-shorts/))
- **[B, via secondary] ~1 Oct 2026.** In a Creator Insider video, Rene Ritchie reportedly said that voice-over narration, minor technical edits and template-based bulk changes do not make a reused clip original. No rollout date, numeric threshold or recovery window was given. — search summary of [OutlierKit](https://outlierkit.com/resources/youtube-shorts-original-content-update/) / [Relevant Audience](https://www.relevantaudience.com/youtube/youtube-shorts-original-content-reach-update/). I have not verified this against the video.
- **[A, via secondary] 13 Jul 2026, monetisation wording.** YouTube regrouped its inauthentic-content guidance into three groups:
  - "Generic or Repetitive Content," including "AI-generated content made with generic or unoriginal templates," "image slideshows and templated storylines," and low-educational-value content with little commentary.
  - "Unsatisfying or Off-putting Content," including stitched "unrelated or inconsistent AI clips to surprise or shock viewers."
  - "AI personas on sensitive topics."

  Tubefilter calls it a clarification, not a new rule, and does not say whether it affects recommendations. — [Tubefilter](https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/); policy page [YouTube Help 1311392](https://support.google.com/youtube/answer/1311392?hl=en) (body would not load for me). The renaming of "repetitious" to "inauthentic content" dates from 15 Jul 2025 ([OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/)).
- **[A, via secondary] 21 Jan 2026.** CEO Neal Mohan's annual letter listed action on low-quality AI videos as a 2026 priority. — [YouTube blog](https://blog.youtube/inside-youtube/the-future-of-youtube-2026/) (via [OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/))
- **[B, via secondary] 1 Sep 2026.** Todd Beaupré (growth and discovery lead) explained the recommendation system in a 40-minute Creator Insider video. No ranking rule changed. — [Creator Insider](https://www.youtube.com/watch?v=rHLjxrbXmmY) (via [OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/))

### Inferences
- The official line on cadence (no penalty, quality over quantity) has not changed in three years and was restated in 2026 Help pages.
- The more relevant 2026 risk for a faceless documentary channel is the originality and "generic/templated" framing, not posting volume. Stock or archival footage with an AI voice-over and a repeated template is the profile YouTube's 2026 language targets. Per Ritchie's reported comments, voice-over alone may not count as transformation.
- "Don't delete and re-upload" applies directly: the stalled Shorts should be left up, not reposted.

### Gaps
- I could not read the full text of the 1 Oct 2026 TeamYouTube originality post or watch Ritchie's video. Exact wording on narration and stock footage is second-hand.
- I could not confirm from a primary source whether the July 2026 "generic/repetitive" categories feed into recommendation suppression or only monetisation.
- I found no Made on YouTube 2023–2026 keynote statement on cadence, posting time or "the algorithm follows the audience."

## 3. Upload frequency and pacing: does posting many Shorts in a day hurt each one?

### Takeaway
YouTube officially denies any per-day threshold, throttle or bonus (2023, restated 2026). No primary or academic source shows same-day Shorts cannibalising one another. The "they compete for the same test audience" claim comes from vendors and creators and has not been shown. YouTube's own guidance favours consistent quality over volume and warns that repeatedly shipping content that doesn't resonate can hurt a channel over time. For a small channel, a steady rhythm of 1–2 Shorts a day, spaced several hours apart, is a defensible default. That is an inference, not a YouTube rule.

### Cited Findings
- **[B] 2023.** No posting threshold exists, and posting more neither expands nor reduces reach. Make "a better video and fewer of them." — Sherman ([Benzinga](https://www.benzinga.com/news/23/08/34020532/youtube-shorts-chief-debunks-popular-myths-no-posting-10-videos-a-day-doesnt-affect-your-performance); [Creator Insider via OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/))
- **[A] 2026.** "Prioritize consistent quality content over a high frequency of uploads." Also: "frequently sharing content that doesn't resonate… can, over time, affect your channel's overall performance." — [YouTube Help 16533387](https://support.google.com/youtube/answer/16533387?hl=en)
- **[A] 2026.** Each video is assessed on "fresh performance data… rather than relying on past results." — [YouTube Help 16533387](https://support.google.com/youtube/answer/16533387?hl=en)
- **[B] Jul 2024.** Rene Ritchie ran a month of three Shorts a day on @youtubeliaison (a tip, a Q&A and a highlight clip). No results were reported. — [YouTube Blog, Rene's Top Five, 25 Jul 2024](https://blog.youtube/creator-and-artist-stories/renes-top-five-july-25-2024/)
- **[A] Oct 2026, Shorts Bonus pilot.** This invite-only pilot pays monetised creators for uploading at least an invited number of public Shorts per month, plus a bonus based on valid engaged Shorts views. It sets no schedule rule beyond that monthly minimum. — [YouTube Help 18336041](https://support.google.com/youtube/answer/18336041?hl=en). OutlierKit says it started 16 Oct 2026 in six countries including the UK ([OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/)). **Conflict:** the Help page names no countries and no date.
- **[D] Undated, published 2026.** vidIQ (Nate Black, sample of 35 bn Shorts views) found that channels with at least 200 Shorts tended to see steady view growth over time. This is correlational and gives no per-day cadence. — [vidIQ](https://vidiq.com/blog/post/youtube-shorts-algorithm/)
- **[E] 2025–26.** Vendor blogs say back-to-back uploads compete for audience attention and recommend spacing Shorts 4–6 hours apart ([Flowshorts](https://flowshorts.app/blog/how-many-shorts-per-day)). Another says batch posting doesn't multiply reach because the videos draw from the same small initial test audience ([ShortsAutomator](https://shortsautomator.com/blog/how-often-to-post-youtube-shorts)). Neither cites YouTube or data.
- **[C] 2023, fresh-content exploration.** A KDD 2023 paper describes a production system with a dedicated fresh-content recommendation stack. It uses multi-funnel nomination (two-tower plus a near-real-time sequence model) and uncertainty-aware ranking to "bootstrap" content with little exposure, on a platform with billions of users. Co-authors include Cristos Goodrow and Minmin Chen. The abstract does not name YouTube. — [arXiv 2306.01720 (Wang et al., KDD 2023)](https://arxiv.org/abs/2306.01720)

### Inferences
- **Client case.** YouTube's stated position does not support a hard throttle on 7 uploads in 15 hours. Three non-official mechanisms could still explain why the later Shorts got almost no serving:
  - Fresh-content exploration capacity per channel is finite and uncertainty-weighted. A brand-new channel with no audience profile may get only small exploration slots, and uploads close together share them (plausible given the KDD design; unproven for Shorts).
  - The first two Shorts' seed results may have told the system little or nothing positive about who to show this channel to. YouTube says each video is judged on its own data, but audience-matching for new videos still draws on what the channel's viewers have done.
  - Spam or originality classifiers may react to a burst of near-identical templated videos (see section 2).
- **Practical default for a small channel (inference):**
  - Post 1 Short a day (2 at most), spaced at least 4–8 hours apart.
  - Keep the cadence steady for weeks.
  - Judge each Short on viewed-vs-swiped and engaged views rather than raw views.
  - Use YouTube's "critical mass of content" point as the reason to keep publishing rather than bursting.

### Gaps
- I found no controlled or academic study of same-day Shorts cannibalisation, and no YouTube statement that directly addresses "7 in a day" for a new channel.
- No official cadence number exists. The Bonus pilot's minimum count is private to each invite.

## 4. Posting time and time zones (UK-leaning audience)

### Takeaway
YouTube officially says posting time does not matter for long-term performance and that it does not optimise for it, except for news (Sherman 2023; Help Center 2026). Vendor data puts the best Shorts engagement in late afternoon and evening local time, peaking on Fridays. For a UK audience that means roughly 4–9 pm UK time. Treat timing as a minor lever.

### Cited Findings
- **[B] 2023.** Time of day is "not something that we think about optimizing for." News is the exception. — Sherman ([TechCrunch](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/); [Creator Insider via OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/))
- **[A] 2026.** "Publish time is not known to impact a video's long-term performance." Real-time context, including time of day, is a recommendation input on the viewer side. — [YouTube Help 16533387](https://support.google.com/youtube/answer/16533387?hl=en)
- **[D] Buffer, 24 Jul 2026, about 1.8M long-form and Shorts videos.** The metric is median engagement, not views, in the poster's local time.
  - Best Shorts slot: Friday 4 pm, then Friday 6 pm and 7 pm. Best days: Friday, Saturday, Thursday. Worst: Monday and Tuesday.
  - Engagement generally peaks 6–11 pm, and afternoons are weak except late Friday.
  - Buffer says Shorts are "continuously resurfaced," so publish time is "less make-or-break."
  - No significance tests are reported, and Buffer sells a scheduler.
  
  — [Buffer](https://buffer.com/resources/best-time-to-post-on-youtube/)
- **[D] Buffer, Apr 2025, about 1M videos including Shorts, median views.** Best was Wednesday at 4 pm, with a 3–5 pm window Wednesday to Friday. — [Buffer 2025](https://buffer.com/library/best-time-to-post-on-youtube/) (via search summary)
- **[D] SocialPilot, 301k videos.** Friday 4–7 pm was the strongest Shorts window. — [SocialPilot](https://www.socialpilot.co/insights/best-time-to-post-on-youtube) (via search summary)
- **[D] Buffer recommends** checking Studio's "When your viewers are on YouTube" report for channel-specific timing. — [Buffer](https://buffer.com/resources/best-time-to-post-on-youtube/)

### Inferences
- Because the first test serving happens within hours of upload, posting when the target audience is active may modestly help the seed test. This is plausible but unproven, and YouTube denies a long-term effect.
- **For a UK-leaning audience:** post around 4–8 pm UK time (GMT in winter, BST in summer). That is 11 am–3 pm US Eastern, which also catches US daytime.
- If analytics later show a US-majority audience, shift towards 11 pm–1 am UK (6–8 pm ET) or keep UK evening and accept the trade-off.
- Spreading 2 Shorts across the day (for example 12:30 and 19:00 UK) is consistent with both the timing data and the spacing guidance in section 3.

### Gaps
- No study measures posting time for UK-audience Shorts specifically, and none uses distribution (impressions) rather than engagement as the outcome.

## 5. Topic and niche consistency: does YouTube cluster channels by audience?

### Takeaway
YouTube officially describes recommendations as audience-based: what similar viewers enjoyed, inferred topics and formats, and "the audience is the algorithm." It says viewers are drawn to channels with a clear niche. No official statement says a consistent niche directly boosts Shorts reach. The benefit is that a clear niche makes the seed audience easier to find and the audience signal cleaner. That is official framing plus inference, not a stated ranking factor.

### Cited Findings
- **[A] 2026.** Signals include "inferred and explicit topics, formats, and themes" and what "similar viewers also enjoyed." Studio's Audience tab shows "channels and content your audience is also watching." — [YouTube Help 16533387](https://support.google.com/youtube/answer/16533387?hl=en)
- **[A] 2026.** Viewers are drawn to channels that have shown expertise or a clear niche, and preferences vary by topic and format. — [YouTube Help 16559651](https://support.google.com/youtube/answer/16559651?hl=en)
- **[B] 2023.** "The audience is the algorithm," and the system tries to "find creators an audience." — Sherman ([Creator Insider via OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/); [TechCrunch](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/))
- **[D/E] 2026.** vidIQ recommends keeping a consistent audience and niche so the system knows who to show each Short to, but gives no data for this. — [vidIQ](https://vidiq.com/blog/post/youtube-shorts-algorithm/). OutlierKit says its "stay in one topic" advice is the author's own, not YouTube's. — [OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/)

### Inferences
- For a documentary channel, consistency of audience matters more than identical topics. History, true crime and science explainers may draw different viewer clusters. Keeping a coherent "who watches this" lets later Shorts inherit a better seed audience.
- Seven different topics in one day would give the system seven weak, conflicting audience hypotheses. This is inference.

### Gaps
- I found no official or academic quantification of a niche-consistency effect on Shorts reach.

## 6. Length: up to 3 minutes since October 2024, and retention targets

### Takeaway
Shorts can be up to 3 minutes long (since 15 Oct 2024). YouTube says there is no ideal length: use what the story needs and read your own retention curves. Vendor data conflicts, with peaks reported at around 13 s, 30–45 s and around 60 s. YouTube publishes no official average-percentage-viewed target, and published benchmarks are unreliable. 35–45 s is within every vendor's "good" range.

### Cited Findings
- **[A] 15 Oct 2024.** Square or vertical videos up to 3 minutes count as Shorts. — [YouTube Help 15424877](https://support.google.com/youtube/answer/15424877?hl=en) (via [OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/))
- **[B] 2023.** "To what length do you need to tell your story?" There is no ideal length for reach. **OUTDATED** part: Sherman said Shorts would stay at 60 seconds or under. — [Creator Insider via OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/); [TechCrunch 2023](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)
- **[A] 2026.** No universal ideal video length; use audience retention curves. — [YouTube Help 16559651](https://support.google.com/youtube/answer/16559651?hl=en)
- **[D] vidIQ (35 bn Shorts views, published 2026).** "Shorts that are either 13 or 60 seconds long tend to perform best." — [vidIQ](https://vidiq.com/blog/post/youtube-shorts-algorithm/)
- **[D/E] 2026 vendor blogs.** These disagree:
  - 15–30 s is best for retention; another blog says 30–45 s is best for completion plus views ([OpusClip](https://www.opus.pro/blog/ideal-youtube-shorts-length-format-retention), [Toptal](https://www.toptal.com/creator/post/youtube-shorts-length)).
  - A 1,100-channel dataset says most niches peak at 35–58 s and that 60–90 s narrative Shorts out-earn 15 s meme Shorts on RPM ([FacelessGenie](https://www.facelessgenie.ai/blog/youtube-shorts-length-2026)).
  - Retention "benchmarks" by length are >60% for under 15 s, >50% for 15–30 s and >40% for 30–60 s ([GoFaceless](https://www.gofaceless.ai/en/blog/youtube-shorts-retention-rate-benchmarks)).
  
  Methods and samples for these are unclear.
- **[C] 2024.** Across 9.9M Shorts and 6.9M regular videos (Jan 2021–Dec 2022), Shorts had more views and more likes per view, and averaged 110 times more views than regular videos from the same channel. Median views for 10–30 minute videos were still higher than for Shorts. — [arXiv 2403.00454](https://arxiv.org/abs/2403.00454). This is pre-2024 data and does not cover length within Shorts.

### Inferences
- Under the post-2025 counting rules, loops add views. Under engaged views, retention past the first seconds is what counts. For 35–45 s documentary Shorts, the important number is the share of viewers who stay to watch in the first 1–3 s, more than total length.
- Extending to 60–90 s is only worth it if the story holds. There is no official reason to.

### Gaps
- No peer-reviewed study of Shorts retention or distribution by length exists. No official APV target exists.

## 7. Subscribers and Shorts-to-long-form conversion

### Takeaway
Subscriptions are an official personalisation signal, but the Shorts feed is mainly a discovery surface for people who don't follow you. YouTube gives no figure for how much subscribers drive Shorts distribution. YouTube says Shorts don't inherently confuse the algorithm about a long-form channel, though audiences often don't cross formats. Academic evidence is mixed and non-causal.

### Cited Findings
- **[A] 2026.** Subscriptions are a recommendation signal. Subscriber count "reflects the number of times people have subscribed," so active audience should be judged with "Unique Viewers." — [YouTube Help 16533387](https://support.google.com/youtube/answer/16533387?hl=en); [YouTube Help 16559651](https://support.google.com/youtube/answer/16559651?hl=en)
- **[B] 2023.** Shorts views mostly come from the feed, through a seed-audience process, not from subscribers choosing to watch. — Sherman (via [vidIQ](https://vidiq.com/blog/post/youtube-shorts-algorithm/); [TechCrunch](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/))
- **[A] 2026.** Long-form viewers may be shown your Shorts, but viewers don't always engage across formats. Format experiments "will not inherently confuse the algorithm." — [YouTube Help 16559651](https://support.google.com/youtube/answer/16559651?hl=en)
- **[A, via secondary].** Watch hours from Shorts-feed views don't count towards the 4,000-hour YPP path. Shorts channels qualify through the Shorts-views path. — (search summary citing the YPP page; [vidIQ/creaticalc summary](https://creaticalc.com/blog/do-youtube-shorts-hurt-long-form))
- **[A, via secondary] 10 Aug 2026, YPP from 1 Feb 2027.** New applicants need 8,000 watch hours in 365 days or 20M Shorts views in 90 days. Partner channels need 10M Shorts views per 90 days to keep earning Shorts revenue. — [YouTube blog](https://blog.youtube/news-and-events/youtube-partner-program-updates-2027-new-opportunities-earn/) (via [OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/)). Not verified against the primary.
- **[C] 2024.** A study of 250 large creators reports significant declines in long-form views and engagement after the channel began posting Shorts. It used no control group and gives no effect sizes, so the result is not causal. — [arXiv 2402.18208 (Rajendran et al.)](https://arxiv.org/abs/2402.18208)
- **[A, via secondary] 2023 onward, related video link.** Creators can attach a related video to a Short to direct viewers to other content. — [vidIQ](https://vidiq.com/blog/post/youtube-shorts-algorithm/) (no primary date found)

### Inferences
- For a Shorts-only faceless channel, subscriber count is a lagging indicator, not a distribution lever. Shorts-feed distribution depends on per-Short viewer response.
- If the client later adds long-form, the related-video link is the official bridge. Conversion should be expected to be low.

### Gaps
- No official or independent estimate exists of how much subscriber count raises a Short's initial seed size.
- I found no reliable Shorts-to-long-form conversion rate.

## 8. New-channel dynamics: early bursts, plateaus, "second wave" resurfacing, and stalled Shorts

### Takeaway
Officially, a new channel's early Shorts get "exploratory" seed views that expand or taper off depending on response (Sherman 2023). YouTube says each video is judged on its own fresh data and that a critical mass of content builds credibility (2026). Creators widely report Shorts reviving weeks later, but YouTube has not confirmed a "second wave" mechanism. YouTube's 2026 Help text says the Shorts feed "leans on recency." A late-2025 analyst theory holds that Shorts older than about 30 days now get far fewer impressions.

### Cited Findings
- **[B] 2023.** Early views for new creators are "exploratory." The system seeds a Short to a likely audience, and traffic "may get much more… or taper off." This is what creators call "getting stuck." — Sherman ([TechCrunch](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/); [Creator Insider via OutlierKit](https://outlierkit.com/resources/youtube-shorts-algorithm/))
- **[A] 2026.** "Developing a critical mass of content" builds credibility. One underperformer doesn't penalise the channel, but persistent non-watching of recommended videos can. — [YouTube Help 16559651](https://support.google.com/youtube/answer/16559651?hl=en)
- **[A] 2026.** The Shorts feed "leans on recency." — [YouTube Help 16559651](https://support.google.com/youtube/answer/16559651?hl=en)
- **[C] 2023.** Production fresh-content stacks use uncertainty-aware ranking to give under-exposed new items exploration traffic. This explains why near-zero-history content gets an initial burst at all. — [arXiv 2306.01720](https://arxiv.org/abs/2306.01720)
- **[D] 2026.** Buffer says Shorts are "continuously resurfaced" over days or weeks. — [Buffer](https://buffer.com/resources/best-time-to-post-on-youtube/)
- **[E] 2025–26.** Blogs claim Shorts can pick up traction days or weeks later when the algorithm finds a new audience segment. — (search summary of [revid](https://www.revid.ai/blog/youtube-shorts-getting-no-views) and similar blogs)
- **[E] 5 Dec 2025, contradicting resurfacing.** Retention strategist Mario Joos theorised that since mid-Sep 2025, Shorts older than about 28–30 days receive far fewer impressions, calling it "a carefully constructed working theory and not a confirmed fact." Creator Tim Chesney reported evergreen Shorts dropping in September. YouTube did not confirm any change. — [Search Engine Journal](https://www.searchenginejournal.com/youtube-shorts-algorithm-may-now-favor-fresh-over-evergreen/562661/)
- **[A, via secondary] 14 Sep 2025.** When large channels reported sharp view drops, YouTube said its view systems were working correctly. — [YouTube Help thread](https://support.google.com/youtube/thread/373195597?hl=en) (via [OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/))
- **[E] 2026, community advice for Shorts that "stopped reaching the Shorts feed."** Check that each Short is Public and not set (or auto-flagged) as Made for Kids, which blocks feed placement, and don't repeatedly delete and re-upload. — [YouTube Community thread](https://support.google.com/youtube/thread/468329844/shorts-suddenly-stopped-reaching-the-shorts-feed) (community answer, not staff-verified)

### Inferences
- **Client diagnosis.** Under first-frame counting, the first two Shorts' ~250 views is a normal seed test that tapered. The later 0–5 views means near-zero serving. Check in this order:
  - (a) Visibility, Made for Kids setting, and any processing or copyright claim on each later Short.
  - (b) Studio traffic source and "Shown in feed" for each Short. If it shows about 0, the Short wasn't tested. If it shows hundreds of feed impressions with views low, that contradicts first-frame counting and needs a closer look.
  - (c) Viewed-vs-swiped and engaged views on the first two, to see whether the seed test was failed on the hook.
  - (d) Whether the seven Shorts look templated or near-identical, or rely on third-party or archival footage with only narration added. After Oct 2026, originality suppression in the Shorts feed is plausible.
- Do not delete and re-upload the stalled Shorts. Sherman (2023) said that can read as spam.
- Low-served Shorts may still get exploration later as the channel builds an audience profile. Given the Help Center's "leans on recency" and the late-2025 reports, don't plan around revival. Plan around the next upload.

### Gaps
- No primary YouTube statement confirms or denies systematic "second wave" resurfacing of old Shorts as of December 2026.
- No official data says whether a burst of uploads from a day-old channel changes exploration allocation.

## 9. 2024–2026 changes relevant to Shorts distribution

### Takeaway
The changes that matter most for a faceless documentary Shorts channel in late 2026:
- the 1 Oct 2026 originality priority in Shorts recommendations;
- the 13 Jul 2026 rewording of the "generic/templated/AI" monetisation rules;
- first-frame view counting across all formats (24 Aug 2026), with engaged views still the analytics and pay metric;
- removal of dislikes from the Shorts player (Jun 2026);
- custom Shorts thumbnails (Jul 2026);
- new YPP Shorts thresholds announced for Feb 2027.

### Cited Findings
- **[A] 18 Mar 2024.** Creators must label realistic altered or synthetic (including generative-AI) content. — [YouTube blog](https://blog.youtube/news-and-events/disclosing-ai-generated-content/) (via [OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/))
- **[A] 15 Oct 2024.** Shorts can be up to 3 minutes. — [YouTube Help 15424877](https://support.google.com/youtube/answer/15424877?hl=en)
- **[A] 31 Mar 2025.** Shorts views count on play or replay; engaged views introduced. — [TechCrunch](https://techcrunch.com/2025/03/26/youtube-is-changing-how-youtube-shorts-views-are-counted)
- **[A] 15 Jul 2025.** The "repetitious content" policy was renamed "inauthentic content." — [YouTube Help 1311392](https://support.google.com/youtube/answer/1311392?hl=en) (via [OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/))
- **[A, via secondary] 26 Aug 2025.** Hype launched globally, letting viewers boost smaller channels' videos onto a leaderboard. I could not confirm whether Shorts are eligible. — [TechCrunch](https://techcrunch.com/2025/08/26/youtubes-hype-feature-that-boosts-smaller-creators-launches-globally/) (via [OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/))
- **[B] Jul 2024.** Ritchie: "Shorts can and do appear in Search, on the Home and Channel pages." — [YouTube Blog](https://blog.youtube/creator-and-artist-stories/renes-top-five-july-25-2024/)
- **[A, via secondary] 25 Jun 2026.** Shorts dislike button removed and the like became a heart. — [Engadget via OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/)
- **[B, via secondary] Jul 2026.** Custom thumbnail uploads for Shorts. — [Creator Insider](https://www.youtube.com/watch?v=IsoUDk7m3yA) (via [OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/))
- **[A] 13 Jul 2026.** Inauthentic-content guidance regrouped into generic/repetitive, unsatisfying/off-putting and AI personas on sensitive topics. — [Tubefilter](https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/)
- **[A] 24 Aug 2026.** First-frame views on all formats. "The algorithm is unchanged." — [YouTube Blog](https://blog.youtube/inside-youtube/engaged-views-youtube-explained/)
- **[A] 23 Sep 2026, Made on YouTube 2026.** Announcements: structured Shorts series (watchable on TV), a conversational AI editing partner in Shorts, "better feedback in YouTube Studio," custom mood-based feeds, Ask YouTube, and expanded likeness detection. — [Google blog recap](https://blog.google/products-and-platforms/products/youtube/made-on-youtube-updates-2026/)
- **[A] ~1 Oct 2026.** Shorts recommendations prioritise original content. — [TeamYouTube post](https://support.google.com/youtube/blog/470890423/prioritizing-original-content-on-shorts?hl=en) (via [Gigazine](https://gigazine.net/gsc_news/en/20261006-prioritizing-original-content-on-youtube-shorts/))
- **[A] Oct 2026.** Shorts Bonus pilot (invite-only, a monthly minimum of public Shorts). — [YouTube Help 18336041](https://support.google.com/youtube/answer/18336041?hl=en)
- **[A, via secondary] 22 Oct 2026.** Subscriptions moved into a "Subs" tab on Home in the US mobile app, and custom feeds launched for signed-in US English viewers. — [OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/) citing [YouTube Help 17081258](https://support.google.com/youtube/answer/17081258)
- **[A, via secondary] 10 Aug 2026.** YPP thresholds change on 1 Feb 2027 (see section 7). — [YouTube blog via OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/)
- **[E] Unverified.** Blogs claim an April 2026 shift away from watch time as the main ranking signal. Neither OutlierKit nor aituber could confirm it, and both list the October originality update as the only confirmed 2026 ranking change. — [search summary: OutlierKit](https://outlierkit.com/resources/youtube-algorithm-updates/), [aituber](https://aituber.app/blog/youtube-algorithm-changes/)

### Inferences
- **OUTDATED in 2026:**
  - any advice that treats raw Shorts views as "intentional views" (pre-Mar 2025);
  - Shorts ≤60 s (pre-Oct 2024);
  - "dislikes are a negative signal" on Shorts (pre-Jun 2026);
  - "thumbnails don't matter for Shorts," which is now partly outdated for the Home, search and channel surfaces.
- For a faceless documentary channel, the policy risk sits in originality and templated-AI framing, not in cadence. Distinct narrative, original analysis or footage, and visible editorial value are the defensible posture.

### Gaps
- I did not find primary details on a Shorts "trends" page, Shorts "Remix" changes in 2025–26, or whether Hype applies to Shorts.
- Made on YouTube 2023–2025 Shorts announcements beyond those listed were not fetched (outside the tool budget).

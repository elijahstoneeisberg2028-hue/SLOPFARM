# Virality Source Catalogue: what predicts breakout on YouTube Shorts and short-form video (graded, as of Dec 2026)

Scope: breadth catalogue of credible sources on what makes short-form video go viral, with each source graded. Other researchers are covering distribution mechanics, retention and hook tactics, naming and packaging, and policy in depth, so this file focuses on virality and breakout prediction. Client context: small faceless documentary Shorts channel (powerful people and big-money scandals, UK-leaning).

**Grading rubric used throughout**
- **A**: peer-reviewed, with a large sample or a randomized or causal design, or corroborated across independent datasets. For official platform sources, "A (mechanism)" means authoritative on what the platform says its system does. It is not evidence of effect sizes, and the source is self-interested.
- **B**: peer-reviewed but small, older, or not about short video; transparent large-N preprints; vendor studies with disclosed, reasonably robust methods (e.g., within-account fixed effects).
- **C**: vendor benchmarks with partial or undisclosed methods, selection bias, or non-comparable metrics; practitioner studies with a disclosed sample.
- **D**: practitioner opinion, single-channel anecdote, unsourced claims, or secondary summaries.
- +/− adjusts within a grade.

**Verification note**: every URL below was opened during this research. Some publisher pages (PNAS, Science, SAGE, INFORMS, PubMed) returned 403 or cookie walls. For those, abstracts were verified through Europe PMC REST records, which are cited as:
- [EPMC batch A](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json): Salganik 2006, Brady 2017, Brady 2021, Vosoughi 2018, Robertson 2023.
- [EPMC batch B](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1038/srep00335%20OR%20DOI:10.1073/pnas.2025334119%20OR%20DOI:10.1093/pnasnexus/pgaf062%20OR%20DOI:10.1038/s41562-023-01582-0%20OR%20DOI:10.1038/srep02522&resultType=core&format=json): Weng 2012, Weng 2013, Huszár 2022, Milli 2025, Brady 2023.
- [EPMC batch C](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.aaf5239%20OR%20DOI:10.1038/s41586-018-0315-8%20OR%20DOI:10.1038/s41467-021-25477-8%20OR%20DOI:10.1140/epjds/s13688-020-00227-w%20OR%20DOI:10.1037/0033-295x.104.1.66&resultType=core&format=json): Sinatra 2016, Liu 2018, Liu 2021.

---

## Q1. The graded catalogue: what credible sources exist, and how strong is each?

### Takeaway
I catalogued 63 sources: 36 academic or quasi-academic (peer-reviewed, preprints and large-scale random-sample studies), 10 official platform sources, 11 vendor or large-scale data studies, and 8 practitioner sources (two items double as supporting summaries). The strongest evidence is academic and concerns sharing psychology (arousal, moral and out-group language, novelty), heavy-tailed and luck-driven outcomes, and the dominance of broadcast-style distribution. Very little peer-reviewed work is specific to YouTube Shorts virality.

### Cited Findings

#### A. Peer-reviewed / preprint / academic random-sample studies

1. **"What Makes Online Content Viral?"**
   - Author/date: Jonah Berger & Katherine Milkman (Wharton), *Journal of Marketing Research*, 2012.
   - Type: peer-reviewed.
   - Sample/method: nearly 7,000 NYT articles over 3 months (about 20% made the most-emailed list), plus lab experiments. A later study used 800+ scientists' summaries and 7,000+ lay readers.
   - Claims: high-arousal emotions (awe, anger, anxiety, amusement) increase sharing. Sadness, a deactivating emotion, decreases it. Positive content is shared more than negative overall, and useful, interesting or surprising content is shared more.
   - Grade: **A−** (classic, 3,288 citations, but about email sharing of news text before algorithmic feeds). I could not open the full text: the PDF did not parse, so effect sizes are unverified.
   - Sources: [Scientific American summary, 2015](https://www.scientificamerican.com/article/the-secret-to-online-success-what-makes-content-go-viral/); [Semantic Scholar record](https://api.semanticscholar.org/graph/v1/paper/DOI:10.1509/jmr.10.0353?fields=title,authors,year,venue,abstract,citationCount,externalIds); [author PDF (opened, binary)](https://jonahberger.com/wp-content/uploads/2013/02/ViralityB.pdf).

2. **"Emotion shapes the diffusion of moralized content in social networks"**
   - Author/date: Brady, Wills, Jost, Tucker & Van Bavel, *PNAS* 114(28), 2017.
   - Type: peer-reviewed.
   - Sample/method: 563,312 messages on 3 polarizing issues.
   - Claims: each additional moral-emotional word raises diffusion by about 20% ("moral contagion"). The effect is bounded by group membership: such content spreads within liberal or conservative networks more than between them.
   - Grade: **A−**.
   - Source: DOI 10.1073/pnas.1618923114, via [EPMC batch A](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json).

3. **"Out-group animosity drives engagement on social media"**
   - Author/date: Rathje, Van Bavel & van der Linden, *PNAS* 118(26), 2021.
   - Type: peer-reviewed.
   - Sample/method: about 2.73M posts across 8 Facebook and Twitter datasets (media and US Congress accounts), meta-analysed.
   - Claims:
     - Each out-group word raises the odds of a share by about 67% (35–57% for media accounts, 65–180% for Congress accounts).
     - That is about 4.8 times the effect of negative-affect words (about 14% per word) and about 6.7 times the effect of moral-emotional words (about 10% per word). In-group words had no significant effect.
     - Out-group language strongly predicts "angry" reactions (OR ≈ 2.19).
   - Grade: **A**.
   - Source: [PMC8256037](https://pmc.ncbi.nlm.nih.gov/articles/PMC8256037/).

4. **"Negativity drives online news consumption"**
   - Author/date: Robertson, Pröllochs, Schwarzenegger, Pärnamets, Van Bavel & Feuerriegel, *Nature Human Behaviour*, 2023.
   - Type: peer-reviewed, causal (RCT data).
   - Sample/method: about 105,000 Upworthy headline variants in randomized tests, with about 5.7M clicks over 370M+ impressions.
   - Claims: each additional negative word raises click-through rate by 2.3% for an average-length headline. Positive words lower CTR.
   - Grade: **A**.
   - Source: DOI 10.1038/s41562-023-01538-4, via [EPMC batch A](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json).

5. **"The spread of true and false news online"**
   - Author/date: Vosoughi, Roy & Aral, *Science* 359, 2018.
   - Type: peer-reviewed.
   - Sample/method: about 126,000 rumour cascades tweeted by about 3M people more than 4.5M times (2006–2017).
   - Claims: false news spread farther, faster and deeper, most strongly for political news. False news was more **novel** and elicited surprise, fear and disgust. Humans, not bots, drove the difference.
   - Grade: **A**.
   - Source: DOI 10.1126/science.aap9559, via [EPMC batch A](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json).

6. **"How social learning amplifies moral outrage expression in online social networks"**
   - Author/date: Brady, McLoughlin, Doan & Crockett, *Science Advances*, 2021.
   - Type: peer-reviewed.
   - Sample/method: 7,331 users and 12.7M tweets, plus two preregistered experiments (N=240).
   - Claims: positive feedback such as likes for outrage increases future outrage expression (reinforcement learning). Users also conform to their network's outrage norms.
   - Grade: **A−**.
   - Source: DOI 10.1126/sciadv.abe5641, via [EPMC batch A](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json).

7. **"Overperception of moral outrage in online social networks inflates beliefs about intergroup hostility"**
   - Author/date: Brady et al., *Nature Human Behaviour*, 2023.
   - Type: peer-reviewed.
   - Sample/method: Twitter field survey plus preregistered experiments.
   - Claims: observers overperceive authors' outrage, which inflates beliefs about polarization and hostile norms. The effect is stronger among heavy social-media users. This is a risk finding, not a virality finding.
   - Grade: **B+**.
   - Source: DOI 10.1038/s41562-023-01582-0, via [EPMC batch B](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1038/srep00335%20OR%20DOI:10.1073/pnas.2025334119%20OR%20DOI:10.1093/pnasnexus/pgaf062%20OR%20DOI:10.1038/s41562-023-01582-0%20OR%20DOI:10.1038/srep02522&resultType=core&format=json).

8. **"Algorithmic amplification of politics on Twitter"**
   - Author/date: Huszár et al. (Twitter researchers), *PNAS*, 2022.
   - Type: peer-reviewed, randomized.
   - Sample/method: control group of nearly 2M daily accounts on a chronological feed, covering legislators in 7 countries.
   - Claims: the mainstream political right was amplified more than the left in 6 of 7 countries. No evidence that algorithms amplify far-left or far-right groups more than moderates.
   - Grade: **A** (not short video).
   - Source: DOI 10.1073/pnas.2025334119, via [EPMC batch B](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1038/srep00335%20OR%20DOI:10.1073/pnas.2025334119%20OR%20DOI:10.1093/pnasnexus/pgaf062%20OR%20DOI:10.1038/s41562-023-01582-0%20OR%20DOI:10.1038/srep02522&resultType=core&format=json).

9. **"Engagement, user satisfaction, and the amplification of divisive content on social media"**
   - Author/date: Milli, Carroll, Wang, Pandey, Zhao & Dragan, *PNAS Nexus*, 2025.
   - Type: peer-reviewed, preregistered audit.
   - Sample/method: Twitter engagement ranking compared with a chronological baseline.
   - Claims: engagement ranking amplified emotionally charged, out-group-hostile content that made users feel worse about the out-group. Users did not prefer the political tweets the algorithm selected.
   - Grade: **A−**.
   - Source: DOI 10.1093/pnasnexus/pgaf062, via [EPMC batch B](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1038/srep00335%20OR%20DOI:10.1073/pnas.2025334119%20OR%20DOI:10.1093/pnasnexus/pgaf062%20OR%20DOI:10.1038/s41562-023-01582-0%20OR%20DOI:10.1038/srep02522&resultType=core&format=json).

10. **"What Drives Virality (Sharing) of Online Digital Content? The Critical Role of Information, Emotion, and Brand Prominence"**
    - Author/date: Tellis, MacInnis, Tirunillai & Zhang, *Journal of Marketing* 83(4), 2019.
    - Type: peer-reviewed.
    - Sample/method: YouTube video ads; 2 field studies plus a validation study; 11 emotions and 60+ ad characteristics.
    - Claims:
      - Positive emotions (amusement, excitement, inspiration, warmth) increase sharing. Informational content reduces it except in high-risk contexts.
      - Drama elements (surprise, plot, characters) evoke emotion. Prominent branding hurts sharing.
      - Sharing peaks at moderate length (1–1.7 min).
      - Only 7% of ads evoke strong positive emotion.
    - Grade: **A−** (video, but ads).
    - Source: [AMA research insight](https://ama.org/research-insights/research-insight-what-drives-sharing-of-digital-content).

11. **"Experimental study of inequality and unpredictability in an artificial cultural market" (MusicLab)**
    - Author/date: Salganik, Dodds & Watts, *Science* 311, 2006.
    - Type: peer-reviewed experiment.
    - Sample/method: 14,341 participants in parallel "worlds".
    - Claims: social influence increases both inequality and unpredictability of success. Quality matters only partly: the best songs rarely did poorly and the worst rarely did well, but anything else was possible.
    - Grade: **A**.
    - Sources: [EPMC batch A](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json); [Princeton PDF](https://www.princeton.edu/~mjs3/salganik_dodds_watts06_full.pdf).

12. **"Can cascades be predicted?"**
    - Author/date: Cheng, Adamic, Dow, Kleinberg & Leskovec, 2014 (WWW '14).
    - Type: peer-reviewed conference.
    - Sample/method: Facebook photo reshare cascades.
    - Claims:
      - Whether a cascade keeps growing is predictable once early reshares are observed. Temporal features (speed) and structural features matter most.
      - Early **breadth** is a better signal than depth.
      - Among copies of the same content, which copy becomes largest is predictable.
    - Grade: **A−**.
    - Source: [arXiv 1403.4608](https://arxiv.org/abs/1403.4608).

13. **"Predicting the popularity of online content"**
    - Author/date: Szabó & Huberman, arXiv 2008.
    - Type: preprint (classic).
    - Sample/method: Digg and YouTube.
    - Claims: early views forecast long-run popularity. Two hours of data suffices on Digg; YouTube needed about 10 days. Prediction is less accurate for evergreen content.
    - Grade: **B+**.
    - Source: [arXiv 0811.0405](https://arxiv.org/abs/0811.0405).

14. **"Exploring limits to prediction in complex social systems"**
    - Author/date: Martin, Hofman, Sharma, Anderson & Watts, 2016 (WWW 2016).
    - Type: peer-reviewed conference.
    - Sample/method: Twitter cascades plus simulations.
    - Claims: the best models explain less than half the variance in cascade size even with rich data. There is inherent unpredictability, and small uncertainty about quality sharply limits prediction.
    - Grade: **A−**.
    - Source: [arXiv 1602.01013](https://arxiv.org/abs/1602.01013).

15. **"The Structural Virality of Online Diffusion"**
    - Author/date: Goel, Anderson, Hofman & Watts, *Management Science* 62(1), 2016.
    - Type: peer-reviewed.
    - Sample/method: about 1 billion Twitter diffusion events (news, videos, images, petitions).
    - Claims: structural virality (person-to-person chains) is typically low regardless of size. Popularity is largely driven by the size of the largest **broadcast**, and big events mix broadcast and viral spread.
    - Grade: **A**.
    - Sources: [Microsoft Research page](https://www.microsoft.com/en-us/research/publication/the-structural-virality-of-online-diffusion/); [Semantic Scholar record](https://api.semanticscholar.org/graph/v1/paper/DOI:10.1287/mnsc.2015.2158?fields=title,authors,year,venue,abstract,citationCount).

16. **"Competition among memes in a world with limited attention"**
    - Author/date: Weng, Flammini, Vespignani & Menczer, *Scientific Reports*, 2012.
    - Type: peer-reviewed (agent-based model plus Twitter data).
    - Claims: most memes fail and a few go viral. The heterogeneity can be explained by limited attention plus network structure, without assuming that ideas differ in intrinsic value.
    - Grade: **B+**.
    - Source: [EPMC batch B](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1038/srep00335%20OR%20DOI:10.1073/pnas.2025334119%20OR%20DOI:10.1093/pnasnexus/pgaf062%20OR%20DOI:10.1038/s41562-023-01582-0%20OR%20DOI:10.1038/srep02522&resultType=core&format=json).

17. **"Virality prediction and community structure in social networks"**
    - Author/date: Weng, Menczer & Ahn, *Scientific Reports*, 2013.
    - Type: peer-reviewed.
    - Claims: memes that spread early across **many communities** become viral. Memes trapped in one community behave like complex contagions.
    - Grade: **B+**.
    - Source: [EPMC batch B](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1038/srep00335%20OR%20DOI:10.1073/pnas.2025334119%20OR%20DOI:10.1093/pnasnexus/pgaf062%20OR%20DOI:10.1038/s41562-023-01582-0%20OR%20DOI:10.1038/srep02522&resultType=core&format=json).

18. **"Slapping Cats, Bopping Heads, and Oreo Shakes: Understanding Indicators of Virality in TikTok Short Videos"**
    - Author/date: Ling, Blackburn, De Cristofaro & Stringhini, arXiv 2021 (ACM WebSci '22).
    - Type: peer-reviewed conference.
    - Sample/method: 400 hand-coded TikToks plus classifiers.
    - Claims: follower count is the strongest predictor. Close-up and medium shots, video lifespan, on-screen text and point of view also matter. Per search-result summaries of the full paper (not on the abstract page): virality was measured by likes, and trending hashtags helped.
    - Grade: **B−** (small N).
    - Source: [arXiv 2111.02452](https://arxiv.org/abs/2111.02452).

19. **"Shorts vs. Regular Videos on YouTube: A Comparative Analysis of User Engagement and Content Creation Trends"**
    - Author/date: Violot, Elmas, Bilogrevic (Google) & Humbert, WebSci '24, 2024.
    - Type: peer-reviewed conference.
    - Sample/method: about 70,000 channels; 9.9M Shorts and 6.9M regular videos (2021–2022).
    - Claims: Shorts get more views and more likes per view, but fewer comments per view. Shorts' engagement advantage is **smaller in political and education categories**.
    - Grade: **B+**.
    - Source: [arXiv 2403.00454](https://arxiv.org/abs/2403.00454).

20. **"Investigating Algorithmic Bias in YouTube Shorts"**
    - Author/date: Cakmak, Agarwal & Poudel, arXiv, Jul 2025.
    - Type: preprint.
    - Sample/method: 685,842 Shorts in 3 domains (South China Sea, Taiwan election, general); generative-AI classification.
    - Claims: recommendations drift from political toward entertainment content. The system shows a systematic preference for joyful or neutral tone, and highly viewed and liked videos are disproportionately promoted (popularity bias).
    - Grade: **B−**.
    - Source: [arXiv 2507.04605](https://arxiv.org/abs/2507.04605).

21. **"Understanding Virality: A Rubric based Vision-Language Model Framework for Short-Form Edutainment Evaluation"**
    - Author/date: Gupta et al., arXiv, Dec 2025 (under review).
    - Type: preprint.
    - Sample/method: curated YouTube Shorts edutainment set (search snippet says about 11,000 Shorts; not confirmed on the abstract page); VLM-extracted audiovisual features feeding a regression.
    - Claims: interpretable audiovisual features correlate strongly with engagement. No numbers in the abstract.
    - Grade: **C+**.
    - Source: [arXiv 2512.21402](https://arxiv.org/abs/2512.21402).

22. **"Will It Go Viral? Grounding Micro-Video Popularity Prediction on the Open Web"**
    - Author/date: Heo & Lee (Yonsei), arXiv, May 2026 (work in progress).
    - Type: preprint.
    - Sample/method: WEBSHORTS dataset, about 14K videos with web context and 7-day views.
    - Claims: popularity depends on **external trends**, not content alone. Trend-aware web context beats content-only models.
    - Grade: **C+**.
    - Source: [arXiv 2605.18653](https://arxiv.org/abs/2605.18653).

23. **"What we can learn from TikTok through its Research API"**
    - Author/date: Corso, Pierri & De Francisci Morales, arXiv, 2024.
    - Type: preprint.
    - Sample/method: random sample of TikToks over 6 years.
    - Claims: caveats about API geography; viral and conspiratorial hashtags are globally prevalent.
    - Grade: **C**.
    - Source: [arXiv 2402.13855](https://arxiv.org/abs/2402.13855).

24. **"Just Another Hour on TikTok: ID sampling to obtain a complete slice of TikTok"**
    - Author/date: Steel, Schirmer, Ruths & Pfeffer, arXiv 2025, revised 2026; listed as *JQD:DM* 2026.
    - Type: peer-reviewed / random census.
    - Sample/method: more than 99% of all posts from one hour, plus one minute of every hour of one day (about 269M posts per day estimated).
    - Claims: view counts peak (mode) at about 100 views and like counts at about 50 likes. Mean views are 2,533 (hourly dataset). Median comments are 0.
    - Grade: **B+**.
    - Sources: [arXiv abstract](https://arxiv.org/abs/2504.13279); [HTML v5](https://arxiv.org/html/2504.13279v5).

25. **"Dialing for Videos: A Random Sample of YouTube"**
    - Author/date: McGrady, Zheng, Curran, Baumgartner & Zuckerman (UMass), *JQD:DM* 3, 2023.
    - Type: peer-reviewed / random sample.
    - Sample/method: 10,000+ truly random YouTube videos found by guessing IDs.
    - Claims: median views are **39**. About 4% of videos have 10,000+ views, and those account for most views.
    - Grade: **A−**.
    - Sources: [journal page](https://journalqd.org/article/view/4066); [Zuckerman blog with view figures](https://ethanzuckerman.com/2023/12/22/how-big-is-youtube/).

26. **"How U.S. Adults Use TikTok"**
    - Author/date: Pew Research Center, 22 Feb 2024.
    - Type: large-scale data (probability panel).
    - Sample/method: 2,745 US adult TikTok users, 869 with verified handles.
    - Claims: the top 25% of users produce 98% of public videos. The median poster has 6 videos and 149 likes in total.
    - Grade: **A−**.
    - Source: [Pew](https://www.pewresearch.org/internet/2024/02/22/how-u-s-adults-use-tiktok/).

27. **"TikTok's recommendations skewed towards Republican content during the 2024 U.S. presidential race"**
    - Author/date: Ibrahim et al. (NYU Abu Dhabi), arXiv, Jan 2025, revised May 2025.
    - Type: preprint audit.
    - Sample/method: 323 sock-puppet experiments; about 394,000 videos.
    - Claims: Republican-seeded accounts got about 11.8% more co-partisan recommendations. The skew is driven mainly by **negative partisanship** content.
    - Grade: **B**.
    - Source: [arXiv 2501.17831](https://arxiv.org/abs/2501.17831).

28. **"Toxic politics and TikTok engagement in the 2024 U.S. election"**
    - Author/date: Biswas, Javadian Sabet & Lin (Pittsburgh), *HKS Misinformation Review*, 20 Aug 2025.
    - Type: peer-reviewed.
    - Sample/method: 51,680 political TikToks from 15,344 users; mixed-effects models with author, music and time random effects.
    - Claims: partisan videos get about **2.2 times** the median engagement of nonpartisan ones. Toxic videos get about 2.3% more interactions (about 3.5% for immigration). Associational, not platform-representative.
    - Grade: **B+**.
    - Source: [HKS MR](https://misinforeview.hks.harvard.edu/article/toxic-politics-and-tiktok-engagement-in-the-2024-u-s-election/).

29. **"Political Content Engagement Model: A large-scale analysis of TikTok political video content features and audience engagement"**
    - Author/date: Cheng & Li, *Computers in Human Behavior*, 2025.
    - Type: peer-reviewed, read via secondary coverage.
    - Sample/method: 578,000+ TikToks (2019–2023) from about 10,000 "elite" accounts.
    - Claims: criticizing the opposing party is the strongest engagement predictor for both left and right. Incivility increases comments and shares, and negative tone is generally more engaging. Own-party praise lifts likes but not shares.
    - Grade: **B** (effect sizes not seen; paper not opened directly).
    - Source: [PsyPost coverage](https://www.psypost.org/negativity-drives-engagement-on-political-tiktok/).

30. **"TikTok Rewards Divisive Political Messaging During the 2025 German Federal Election"**
    - Author/date: Solovev, Drolsbach, Demirel & Pröllochs, arXiv, Sep 2025.
    - Type: preprint.
    - Sample/method: 25,292 TikToks by German politicians.
    - Claims: negative emotions (anger, disgust) and out-group hostility predict more engagement than positivity or relatability. Extreme parties post more of this content and gain more from it.
    - Grade: **B−**.
    - Source: [arXiv 2509.10336](https://arxiv.org/abs/2509.10336).

31. **"Quantifying the evolution of individual scientific impact"**
    - Author/date: Sinatra, Wang, Deville, Song & Barabási, *Science*, 2016.
    - Type: peer-reviewed.
    - Claims: the **random-impact rule**: a creator's biggest hit falls randomly within their sequence of works. Impact separates into a stable ability parameter Q, productivity, and luck.
    - Grade: **A−** (science careers, used here as an analogy).
    - Source: [EPMC batch C](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.aaf5239%20OR%20DOI:10.1038/s41586-018-0315-8%20OR%20DOI:10.1038/s41467-021-25477-8%20OR%20DOI:10.1140/epjds/s13688-020-00227-w%20OR%20DOI:10.1037/0033-295x.104.1.66&resultType=core&format=json).

32. **"Hot streaks in artistic, cultural, and scientific careers"**
    - Author/date: Liu, Wang, Sinatra, Giles, Song & Wang, *Nature* 559, 2018.
    - Type: peer-reviewed.
    - Claims: hit works cluster in hot streaks that start at random points in a career, without any detectable change in productivity.
    - Grade: **A−**.
    - Source: [EPMC batch C](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.aaf5239%20OR%20DOI:10.1038/s41586-018-0315-8%20OR%20DOI:10.1038/s41467-021-25477-8%20OR%20DOI:10.1140/epjds/s13688-020-00227-w%20OR%20DOI:10.1037/0033-295x.104.1.66&resultType=core&format=json).

33. **"Understanding the onset of hot streaks across artistic, cultural, and scientific careers"**
    - Author/date: Liu, Dehmamy, Chown, Giles & Wang, *Nature Communications*, 2021.
    - Type: peer-reviewed.
    - Claims: hot streaks are preceded by **exploration**, meaning diverse styles or topics, followed by **exploitation**, meaning focus.
    - Grade: **B+**.
    - Source: [EPMC batch C](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.aaf5239%20OR%20DOI:10.1038/s41586-018-0315-8%20OR%20DOI:10.1038/s41467-021-25477-8%20OR%20DOI:10.1140/epjds/s13688-020-00227-w%20OR%20DOI:10.1037/0033-295x.104.1.66&resultType=core&format=json).

34. **"Success and luck in creative careers"**
    - Author/date: Janosov, Battiston & Sinatra, *EPJ Data Science* 9, 2020 (arXiv 2019).
    - Type: peer-reviewed.
    - Sample/method: about 803K film, 379K music, 2.07M book and 1.2M science careers (28 fields).
    - Claims: in every field, luck-term variance exceeds ability-term variance. The randomness index R is about 0.51–0.56. The timing of the biggest hit is random.
    - Grade: **B+** (not short video).
    - Source: [ar5iv 1909.07956](https://ar5iv.arxiv.org/html/1909.07956).

35. **"Strict equal odds: A useful reference to study the relationship between quality and quantity"**
    - Author/date: Forthmann, Szardenings, Dumas & Feist, *Creativity Research Journal*, 2020.
    - Type: peer-reviewed.
    - Claims: the equal-odds baseline (hits proportional to output) has "strong heuristic value" but is testable and can be rejected. Treat it as a baseline, not a law.
    - Grade: **B**.
    - Source: [SJSU ScholarWorks](https://scholarworks.sjsu.edu/faculty_rsca/2145).

36. **"News influencers 2025: United Kingdom"**
    - Author/date: Reuters Institute (Oxford), 28 Oct 2025.
    - Type: survey-based (Digital News Report).
    - Claims:
      - 39% of UK respondents use social media for news weekly. 12% pay attention to creators or influencers, versus 16% for news brands.
      - Politics dominates. Short-form explainers (e.g., News Daddy, 17M TikTok followers) and the Blackbelt Barrister (law explainer on YouTube) are among the named creators.
      - 14 of the top 15 are men. The rankings are indicative only.
    - Grade: **B+**.
    - Source: [Reuters Institute UK page](https://reutersinstitute.politics.ox.ac.uk/news-creators-influencers/2025/United-Kingdom).

#### B. Official platform and YouTube-employee sources

37. **"On YouTube's recommendation system"**
    - Author/date: Cristos Goodrow (VP Engineering, YouTube), 15 Sep 2021.
    - Type: official.
    - Claims:
      - Signals are clicks (with caveats), watch time, survey responses ("valued watchtime" means rated 4–5 stars), shares, likes and dislikes, weighted differently per user.
      - Borderline content is demoted, which cut US watch time on recommended borderline content by 70% in 2019.
      - "Sensationalistic tabloid" content was demoted in 2015.
    - Grade: **A− (mechanism)**; dated, and long-form era.
    - Source: [blog.youtube](https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/).

38. **"YouTube demystifies the Shorts algorithm, views and answers other creator questions"**
    - Author/date: TechCrunch (Sarah Perez) reporting Todd Sherman (Shorts product lead), 25 Aug 2023.
    - Type: YouTube employee, via press.
    - Claims:
      - The system finds a **seed audience**; its response decides whether traffic grows or tapers, which is why Shorts spike then stall.
      - Quality matters more than quantity; publishing count does not drive traction.
      - Don't delete and re-upload (it can look like spam). Hashtags can help but advice is hard to generalize.
      - Time of day is not a factor **except for news**, where freshness matters. No length is favoured.
    - Grade: **B+** (secondary report of an official video; 2023).
    - Source: [TechCrunch](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/).

39. **"YouTube Shorts deep dive" (Jenny Hoyos × Todd Sherman, Creator Insider)**
    - Author/date: YouTube Official Blog, 28 Jan 2025.
    - Type: official blog with a practitioner.
    - Claims:
      - Hoyos: "one second to hook someone"; a shock, intrigue, satisfy formula; each Short as small story "bits".
      - Hoyos: thumbnails are unimportant for discovery because "99.9% of the views are coming from the Shorts feed". Sherman agrees thumbnails matter less for Shorts.
    - Grade: **B**.
    - Source: [blog.youtube](https://blog.youtube/creator-and-artist-stories/youtube-shorts-deep-dive/).

40. **"Five tips to master Shorts" (Jordan Howlett, Todd Sherman, Rene Ritchie)**
    - Author/date: YouTube Official Blog, 4 Aug 2025.
    - Type: official blog with a practitioner.
    - Claims:
      - Howlett usually knows "within the first hour" whether a Short will do well (likes-to-views ratio). Sherman, now "former" Shorts lead, says the new view counting speeds up feedback.
      - Use trends as a tool, but original ideas last longer. Persistence and authenticity.
    - Grade: **C+** (anecdote on an official channel).
    - Source: [blog.youtube](https://blog.youtube/creator-and-artist-stories/five-tips-to-master-shorts/).

41. **"YouTube is changing how YouTube Shorts views are counted"**
    - Author/date: TechCrunch, 26 Mar 2025, reporting a YouTube announcement.
    - Type: official change, via press.
    - Claims:
      - From 31 Mar 2025, a public Shorts view counts on every play or replay, with no minimum watch time.
      - The old metric becomes "engaged views" (Advanced Mode). Monetization and YPP eligibility still use engaged views.
    - Grade: **A−** (fact).
    - Source: [TechCrunch](https://techcrunch.com/2025/03/26/youtube-is-changing-how-youtube-shorts-views-are-counted).

42. **"How TikTok recommends videos #ForYou"**
    - Author/date: TikTok Newsroom, 18 Jun 2020.
    - Type: official.
    - Claims:
      - Signals are interactions (likes, shares, follows, comments, watching to the end of longer videos is strong), video information (captions, sounds, hashtags) and weakly-weighted device settings.
      - Follower count and past hits are **not direct factors**.
      - TikTok diversifies the feed (no back-to-back same creator or sound) and limits shocking content.
    - Grade: **A− (mechanism)**; dated 2020.
    - Source: [TikTok newsroom](https://newsroom.tiktok.com/en-us/how-tiktok-recommends-videos-for-you).

43. **TikTok Community Guidelines: For You feed standards**
    - Author/date: TikTok; released 25 Aug 2026, effective 24 Sep 2026.
    - Type: official.
    - Claims: some content "not suitable for a broad audience" is made ineligible for the FYF. The recommender avoids repetition of certain topics. Detailed categories sit in other sections, which I did not open.
    - Grade: **B**.
    - Source: [TikTok FYF standards](https://www.tiktok.com/community-guidelines/en/fyf-standards).

44. **"Instagram Ranking Explained"**
    - Author/date: Adam Mosseri (Head of Instagram), 31 May 2023.
    - Type: official.
    - Claims:
      - Reels ranking predicts the likelihood that you reshare, watch to the end, like, or visit the audio page.
      - Signals are your activity, your history with the poster, reel information and poster information.
      - Reach is reduced for watermarks, low resolution, muted reels, borders, mostly-text reels, reels already posted, and repeated guideline breaches.
    - Grade: **A− (mechanism)**.
    - Source: [about.instagram.com](https://about.instagram.com/blog/announcements/instagram-ranking-explained).

45. **"Instagram algorithm shift: why sends matter more than ever"**
    - Author/date: Search Engine Journal, 3 Jul 2024, quoting Mosseri.
    - Type: Meta exec, via press.
    - Claims: "One of the most important signals we use in ranking is sends per reach" (DM shares); "don't force it."
    - Grade: **B+**.
    - Source: [SEJ](https://www.searchenginejournal.com/instagram-algorithm-shift-why-sends-matter-more-than-ever/521389/).

46. **YouTube Culture & Trends: 2025 year-end summary**
    - Author/date: YouTube, Dec 2025.
    - Type: official.
    - Claims: pop culture is driven by creator and fan remix (skits, challenge recreations, Squid Game, KPop Demon Hunters, "Brainrot"). The only Shorts data is a top-songs list; there are no virality metrics.
    - Grade: **C** for virality purposes.
    - Source: [blog.youtube](https://blog.youtube/culture-and-trends/end-of-year-summary-2025/).

#### C. Large-scale data / vendor studies

47. **"How Often Should You Post on TikTok? Data From 11 Million+ Posts"**
    - Author/date: Buffer (Kirsti Lang; analysis by Julian Winternheimer), 8 Oct 2025.
    - Type: vendor, large-scale data.
    - Sample/method: 11.4M posts from 150K+ accounts; **within-account fixed effects**.
    - Claims:
      - Versus 1 post a week, posting 2–5 times gives up to +17% views per post; 6–10 times, +29%; 11+ times, +34%.
      - **Median stays flat (about 459–506 views)**, while p90 rises from 3,722 to 14,401. The p90/median ratio goes from 7.6x to 31.4x.
      - "TikTok is heavy-tailed."
    - Grade: **B**.
    - Source: [Buffer](https://buffer.com/resources/how-often-should-you-post-on-tiktok/).

48. **"YouTube first 10 videos study"**
    - Author/date: vidIQ Research, 28 Jul 2026.
    - Type: vendor, large-scale data.
    - Sample/method: 448,413 channels created Jan–Jun 2025 with 10+ uploads of a format in 90 days; views measured at 30 days.
    - Claims:
      - Median Shorts views: 1,362 for the first upload, 1,344 for the tenth (no growth). Best of first ten: 8,832.
      - **20.9% of individual Shorts reach 10K views**, and 48.0% of channels have at least one Short at 10K+ within their first ten.
      - Long-form medians rise 51% from the first to the tenth upload.
      - Observational, with survivor selection.
    - Grade: **B**.
    - Source: [vidIQ](https://vidiq.com/research/youtube-first-10-videos-study/).

49. **"YouTube Trends 2026: What 799,718 Videos Tell Us"**
    - Author/date: Metricool, 29 Jul 2026.
    - Type: vendor.
    - Sample/method: 799,718 videos from 71,177 accounts, 2025 versus 2026.
    - Claims:
      - Shorts views rose 127%+ while AVD fell about 67% to about 16 s. The Shorts feed provides 61%+ of organic views.
      - Shorts per-post performance peaks at 2–4 a week, but monthly totals keep rising with volume.
      - Shorts with hashtags got about 10% fewer views but about 9% more engagement.
      - Videos peak within 3 days, and 83% of interactions arrive within 10 days.
    - Grade: **C+**. Note: the 2025→2026 view rise is likely inflated by the March 2025 view-count change (source 41).
    - Source: [Metricool](https://metricool.com/youtube-trends/).

50. **"How Short-Form Video Performs on Social Media: 2026 Data and Trends"**
    - Author/date: Metricool, 26 Aug 2026.
    - Type: vendor.
    - Sample/method: 6.18M videos from 375,462 accounts; methodology gated.
    - Claims: TikTok gets up to 42% more views than Reels and more than 6 times as many as Shorts (baseline unclear). Reels lead in shares.
    - Grade: **C**.
    - Source: [Metricool](https://metricool.com/short-video-report/).

51. **"TikTok vs. Reels vs. Shorts: 2026 Engagement Data"**
    - Author/date: Socialinsider, 5 Aug 2026, updated 11 Nov 2026.
    - Type: vendor.
    - Sample/method: 36.7M Reels, 35.6M TikToks and 7.5M Shorts from brands with 1K–1M followers (Jan 2025–Jun 2026).
    - Claims:
      - Engagement by followers: TikTok 2.60%, Reels 0.45%, Shorts 0.30%. The formulas differ by platform.
      - Shorts average views are highest at every account size (e.g., 15,160 for under 5K followers).
      - Views scale strongly with account size.
      - The page's stated scope is internally inconsistent.
    - Grade: **C+**.
    - Source: [Socialinsider](https://www.socialinsider.io/blog/tiktok-vs-reels-vs-shorts/).

52. **"The Anatomy of a Viral TikTok in 2026: What 13.5M Clips Reveal"**
    - Author/date: OpusClip (Derek Coleman), 17 Apr 2026.
    - Type: vendor.
    - Sample/method: subsets of 10K–35K processed clips, plus a **1,449-video** public scrape. "Viral" means the top 10% by views.
    - Claims:
      - Viral-tier median length 41 s; 15–30 s over-represented.
      - 80.2% of the viral tier use burned-in captions. 77.8% use third-person perspective.
      - Viral posts average 10.4 hashtags (correlational). Story-setup openers performed worst among hook types.
    - Grade: **C−** (vendor sells clipping; small public sample; internal inconsistencies).
    - Source: [OpusClip](https://www.opus.pro/blog/anatomy-of-a-viral-tiktok-2026).

53. **"Tube Trends: over 75% of YouTube views came from Shorts in 2025" (Tubular Labs data)**
    - Author/date: TVREV, Jan 2026.
    - Type: data vendor, via trade press.
    - Claims:
      - Under-1-minute videos took 77% of global YouTube views in 2025, up from 66% in 2023; 27T views came from videos of 1–30 s.
      - US media companies get only 44% of their views from under-1-minute videos.
      - MrBeast averaged 200M+ views per upload with fewer uploads.
    - Grade: **C+** (methods undisclosed).
    - Source: [TVREV](https://www.tvrev.com/news/tube-trends-over-75-of-youtube-views-came-from-shorts-in-2025-tubular).

54. **Little Dot Studios whitepaper, "Understanding the New Era of YouTube Viewing in 2026"**
    - Author/date: Tubefilter coverage, 12 Feb 2026.
    - Type: MCN data.
    - Sample/method: 800+ managed channels, 11.2B monthly views.
    - Claims:
      - A Jan 2025 algorithm update cut ultra-long-form viewing by more than 90% within 3 months.
      - By 2025, average views per video were roughly even across formats.
      - Audiences are drawn to "real human storytelling" and fandoms. Don't over-rely on one structural choice, because incentives shift.
    - Grade: **C+**.
    - Source: [Tubefilter](https://tubefilter.com/2026/02/12/little-dot-youtube-video-length-whitepaper-viewer-habits-2026).

55. **"2025 Social Media Industry Benchmark Report"**
    - Author/date: Rival IQ, 25 Feb 2025.
    - Type: vendor.
    - Sample/method: 4M+ posts; 150 companies per industry across 14 industries; engagement per follower.
    - Claims: TikTok still leads engagement but fell 34%. Reels led for Media at more than 3 times the rate of video.
    - Grade: **C** (brand accounts; not about virality).
    - Source: [Rival IQ](https://www.rivaliq.com/blog/social-media-industry-benchmark-report/).

56. **"Social Media Benchmarks 2026"**
    - Author/date: Emplifi, undated page covering data to Q4 2025.
    - Type: vendor.
    - Sample/method: thousands of brand accounts.
    - Claims: TikTok median engagement peaked at 35.9% in Q3 2025 (definition unclear). "Instagram reach is driven by shares — not passive likes."
    - Grade: **C**.
    - Source: [Emplifi](https://emplifi.io/resources/blog/social-media-benchmarks).

57. **"The best social media platforms for video content in 2026"**
    - Author/date: HubSpot, updated 31 Aug 2026.
    - Type: vendor survey of marketers.
    - Claims: marketers report short-form as the top format on Instagram (62%) and on TikTok. On TikTok, 30% say humour drives the most engagement. Sample size undisclosed.
    - Grade: **D+**.
    - Source: [HubSpot](https://blog.hubspot.com/marketing/go-to-social-media-video-platforms).

#### D. Practitioner sources (label: practitioner)

58. **Paddy Galloway & Chris Gileta, Shorts study thread**
    - Date: 14 Apr 2023.
    - Type: practitioner study.
    - Sample/method: 5,400 Shorts from 33 channels (3.3B views); medians checked.
    - Claims:
      - Longer Shorts averaged more views, but outliers appear at every length.
      - Shorts with viewed-vs-swiped-away (VVSA) below 60% rarely performed; top performers sat at 70–90%. High VVSA does not guarantee success.
      - Likes, shares and comments showed **no strong relationship** with performance.
      - RPM about $0.06. Long-form converts subscribers better except for channels over 1M subscribers.
    - Grade: **C+**.
    - Source: [Thread Reader](https://threadreaderapp.com/thread/1646898356419981315.html).

59. **"Are Shorts Really Worth It?"**
    - Author/date: The Publish Press (Hannah Doyle & Nate Graber-Lipperman), 17 Apr 2023.
    - Type: practitioner newsletter (secondary summary of source 58).
    - Claims: 50–60 s Shorts "averaged 1.7M views". This **conflicts** with the thread's "AVD above 50 s → 4.1M". Long-form converts 22.7 subscribers per 10K views versus 16.9 for Shorts.
    - Grade: **C**.
    - Source: [Publish Press](https://news.thepublishpress.com/p/are-shorts-worth-it).

60. **"Shorts powered"**
    - Author/date: Colin & Samir, The Publish Press, 29 May 2022.
    - Type: practitioner, single channel.
    - Claims:
      - Looping Shorts averaged 143% more views. One 26 s loop was rewatched by 68% of viewers.
      - Top Shorts ran 34–43 s.
      - Story-fitted subscribe CTAs raised conversion without hurting virality.
    - Grade: **D+** (one channel, 2022, before the 2025 view-count change).
    - Source: [Publish Press](https://news.thepublishpress.com/p/shorts-powered).

61. **"The new rules of YouTube from Paddy Galloway"**
    - Author/date: Colin & Samir resource page, 9 Apr (year not stated; podcast dated 2025 in search listings).
    - Type: practitioner.
    - Claims:
      - Top creators spend about 30% of their time on ideation and packaging, versus 5% for small creators.
      - "Familiar but unexpected"; reuse proven formats ("run it until they stop you"); about 80% core and 20% experiments.
      - Predict expected performance before upload and don't panic over flops. Outliers come from broader framing.
    - Grade: **D+**.
    - Source: [colinandsamir.com](https://www.colinandsamir.com/resources/the-new-rules-of-youtube-from-paddy-galloway).

62. **Paddy Galloway, 12-month growth plan thread**
    - Date: 18 Jun 2024.
    - Type: practitioner.
    - Claims: quantity before quality early on (about 32 videos in 4 months), then optimise. Brainstorm around other channels' 3–4x "outliers"; generate about 100 ideas a week; review the top 5 and bottom 5 videos. No data.
    - Grade: **D**.
    - Source: [Thread Reader](https://threadreaderapp.com/thread/1803096396083396633.html).

63. **"How to succeed in MrBeast production" (leaked internal memo)**
    - Author/date: Simon Willison commentary, 15 Sep 2024.
    - Type: practitioner (internal doc, long-form).
    - Claims: the title and thumbnail determine what gets made. AVD is the key promotion factor. Show the "wow factor" early and prove the thumbnail promise in the first minute. "Make the best YOUTUBE videos possible."
    - Grade: **C−** (long-form; secondary; leaked).
    - Source: [simonwillison.net](https://simonwillison.net/2024/Sep/15/how-to-succeed-in-mrbeast-production/).

Additional practitioner entries:

- **vidIQ, "How Jenny Hoyos Gets 10M Views Per YouTube Short"**, 29 Nov 2023. Practitioner.
  - Claims:
    - A roughly 3 s hook that is understandable on mute and foreshadows the payoff.
    - Three-beat conflict structure linked with "but/so"; alternating pace.
    - "Blue ocean" angle selection; repeatable content "buckets" so the algorithm links videos.
  - Grade: **D+**.
  - Source: [vidIQ blog](https://vidiq.com/blog/post/how-jenny-hoyos-gets-10m-views-per-youtube-short/).
- **Kallaway, "Rhythm, Hooks, and a Billion Views"** (Castmagic "Uploading..." podcast, undated). Practitioner.
  - Claims:
    - Repeated curiosity loops and rehooks, with varied sentence rhythm.
    - A unique angle on news topics (e.g., the business angle on culture stories). Topics sourced from curated newsletters.
    - About 90 "content minutes" (about 270 twenty-second shorts) to turn a stranger into a superfan.
  - Grade: **D**.
  - Source: [Castmagic](https://www.castmagic.io/podcast/rhythm-hooks-and-a-billion-views-kane-kallaways-short-form-video-content-secrets).

### Inferences
- The evidence base is lopsided. Sharing psychology and diffusion dynamics are well studied (grade A, mostly Twitter, Facebook and news). YouTube Shorts-specific virality predictors are thinly studied: the best are Violot 2024 at B+ and a few preprints. Most Shorts-specific advice comes from vendors and practitioners (C–D).
- Engagement-rate benchmarks are not comparable across vendors. Socialinsider divides by followers, uses different numerators per platform, and Emplifi's definitions differ again. A client should not judge itself against a single benchmark number.

### Gaps
- I could not open the full texts of Berger & Milkman 2012 or Goel 2016 because the PDFs did not parse. Specific effect sizes commonly quoted for Berger & Milkman are therefore unverified here.
- Primary sources not opened, so excluded:
  - Hootsuite Social Trends 2026 and Sprout Social Index (gated).
  - Dash Social PDFs (did not parse; HTML page returned 404).
  - YouTube Culture & Trends global report beyond the year-end summary.
  - Think Media, Ali Abdaal and Film Booth (no primary Shorts-virality source found).
  - Douyin and Kuaishou popularity papers surfaced in search but were not opened.

---

## Q2. Academic: what do peer-reviewed and preprint studies say predicts virality or popularity of (short) videos?

### Takeaway
Across independent strong sources, sharing is predicted by high-arousal emotion, moral and out-group language, novelty and surprise. Early-momentum signals (speed and breadth of early spread) predict eventual size far better than content does, yet even the best models explain less than half the variance. Creator audience size is the strongest content-independent predictor in correlational short-video studies. Virality on algorithmic platforms is mostly "broadcast" (the recommender), not person-to-person chains.

### Cited Findings
- High-arousal emotions (awe, anger, anxiety, amusement) increase sharing. Sadness reduces it, and useful or surprising content is shared more. — [Scientific American on Berger & Milkman](https://www.scientificamerican.com/article/the-secret-to-online-success-what-makes-content-go-viral/)
- In YouTube video ads, positive emotions (amusement, excitement, inspiration, warmth) and drama elements (surprise, plot, characters) increase sharing. Information-heavy content and prominent branding reduce it. — [AMA / Tellis et al. 2019](https://ama.org/research-insights/research-insight-what-drives-sharing-of-digital-content)
- Each moral-emotional word increases diffusion by about 20%, mostly within ideological groups. — [EPMC batch A, Brady 2017](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json)
- Out-group words raise share odds by about 67% per word, roughly 5–7 times the effect of generic negative or moral-emotional words. — [Rathje et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8256037/)
- Causal headline tests: each negative word raises CTR by 2.3%, and positive words reduce it. — [EPMC batch A, Robertson 2023](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json)
- Novelty and surprise (plus fear and disgust) characterize the content that spreads farthest and fastest, especially political news. — [EPMC batch A, Vosoughi 2018](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json)
- On TikTok, follower count is the strongest virality predictor, followed by close-up or medium shots, on-screen text, point of view and lifespan. — [Ling et al. 2021/22](https://arxiv.org/abs/2111.02452)
- Early temporal and structural features (speed, first-level breadth) predict cascade growth. — [Cheng et al. 2014](https://arxiv.org/abs/1403.4608)
- Early views predict long-run popularity (about 10 days of data needed on YouTube). — [Szabó & Huberman](https://arxiv.org/abs/0811.0405)
- Spreading across many communities early predicts virality. — [EPMC batch B, Weng et al. 2013](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1038/srep00335%20OR%20DOI:10.1073/pnas.2025334119%20OR%20DOI:10.1093/pnasnexus/pgaf062%20OR%20DOI:10.1038/s41562-023-01582-0%20OR%20DOI:10.1038/srep02522&resultType=core&format=json)
- Best models explain less than half the variance in cascade size, and there are inherent limits to prediction. — [Martin et al. 2016](https://arxiv.org/abs/1602.01013)
- Popularity is mostly driven by the size of the largest broadcast. Structural virality stays low regardless of size (about 1B Twitter events). — [Goel et al. 2016](https://www.microsoft.com/en-us/research/publication/the-structural-virality-of-online-diffusion/)
- Micro-video popularity depends on external trend context, not content alone. — [Heo & Lee 2026 preprint](https://arxiv.org/abs/2605.18653)
- Shorts get more views and likes per view than regular videos, but the advantage shrinks in political and education categories. — [Violot et al. 2024](https://arxiv.org/abs/2403.00454)
- The Shorts recommender favours joyful or neutral tone and already-popular videos, and drifts away from political topics. — [Cakmak et al. 2025 preprint](https://arxiv.org/abs/2507.04605)
- VLM-derived audiovisual features correlate with Shorts engagement for edutainment. No numbers were published in the abstract. — [Gupta et al. 2025 preprint](https://arxiv.org/abs/2512.21402)

### Inferences
- For a scandal or documentary channel, the robust levers are emotional arousal (awe at scale, anger at injustice, anxiety about consequences), novelty or surprise (a "you didn't know this" reveal), and a clear antagonist or out-group. All three are corroborated across independent A-grade studies, though mostly on text and news.
- "Arousal beats valence" is the more defensible reading. Berger finds positive content beats negative and sadness hurts; Robertson finds negative words lift clicks; Tellis finds positive emotion drives ad sharing. Anger and awe both work, while sad or deflating framing likely underperforms.
- Because algorithmic virality is mostly broadcast, the operative question on Shorts is "does the seed audience respond well enough for the recommender to widen distribution?" (see Q3). Early-momentum findings (Cheng, Szabó) map onto the "first hour" feedback practitioners describe.

### Gaps
- No peer-reviewed study found that isolates content predictors of YouTube Shorts breakout (hook type, narration, topic) with a large sample. Violot covers engagement differences, not breakout prediction.
- Douyin and Kuaishou papers appeared in search but were not opened.
- I am aware a published reanalysis questioned the robustness of the 2017 "moral contagion" effect (Burton et al., *Nature Human Behaviour*, 2021), but I did not open it. Verify before relying on the exact 20% figure.

---

## Q3. Official: what do YouTube, TikTok and Meta say about how virality happens?

### Takeaway
All three platforms describe virality as personalized recommendation driven by viewer responses. YouTube: a seed audience whose response expands or stops distribution. TikTok: interactions plus completion, with follower count "not a direct factor". Instagram: predicted watch-through, likes and especially sends or shares. YouTube explicitly says quality beats quantity and timing doesn't matter except for news. All three state they demote borderline, shocking, sensational or unoriginal content.

### Cited Findings
- Shorts distribution tests a seed audience, and the response decides whether traffic grows or tapers. Publishing more doesn't drive traction. Don't re-upload. No length is favoured. Timing matters only for news. — [TechCrunch reporting Todd Sherman, 2023](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)
- 99.9% of a top Shorts creator's views come from the Shorts feed, so thumbnails matter little for discovery (YouTube's Shorts lead agrees). — [YouTube blog, Jan 2025](https://blog.youtube/creator-and-artist-stories/youtube-shorts-deep-dive/)
- Since 31 Mar 2025, public Shorts views count every play or replay. "Engaged views" (the old metric) still govern monetization. — [TechCrunch 2025](https://techcrunch.com/2025/03/26/youtube-is-changing-how-youtube-shorts-views-are-counted)
- The faster view counting gives creators quicker feedback, and a top creator says he knows within the first hour. — [YouTube blog, Aug 2025](https://blog.youtube/creator-and-artist-stories/five-tips-to-master-shorts/)
- YouTube ranks on watch time, valued watch time (surveys), shares, likes and dislikes. It demotes borderline content (70% cut in 2019) and demoted "sensationalistic tabloid" content in 2015. — [YouTube blog, 2021](https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/)
- TikTok weights interactions and completion. Follower count and past hits are not direct factors. It diversifies feeds and limits shocking content. — [TikTok newsroom, 2020](https://newsroom.tiktok.com/en-us/how-tiktok-recommends-videos-for-you)
- TikTok makes some content "not suitable for a broad audience" ineligible for the For You feed (FYF). The FYF standards became effective Sep 2026. — [TikTok FYF standards](https://www.tiktok.com/community-guidelines/en/fyf-standards)
- Instagram Reels ranking predicts reshare, watch-through, like and audio-page visits. It downranks watermarked, reposted and mostly-text reels. — [Instagram Ranking Explained, 2023](https://about.instagram.com/blog/announcements/instagram-ranking-explained)
- "Sends per reach" is "one of the most important signals." — [SEJ quoting Mosseri, 2024](https://www.searchenginejournal.com/instagram-algorithm-shift-why-sends-matter-more-than-ever/521389/)
- YouTube's 2025 cultural trends were driven by creator and fan remix. No Shorts virality metrics were published. — [YouTube Culture & Trends 2025](https://blog.youtube/culture-and-trends/end-of-year-summary-2025/)

### Inferences
- Freshness matters for news-adjacent content. Sherman's one stated exception to "timing doesn't matter" is news. A scandal channel that reacts to breaking stories (court rulings, resignations, leaks) may be the one Shorts genre where speed to publish is a real variable.
- After March 2025, public Shorts view counts are inflated by replays. For testing and comparing videos, the client should use **engaged views** and viewed-vs-swiped-away, not public views.
- Official sources are authoritative on mechanism but vague on magnitudes, and several are dated: TikTok 2020, YouTube 2021, Sherman 2023. Sherman is described as "former" Shorts lead by Aug 2025.

### Gaps
- I found no 2025–2026 official YouTube document detailing Shorts ranking signals. Other researchers are covering distribution mechanics in depth.
- The YouTube Culture & Trends 2024 and 2026 reports were not opened.

---

## Q4. Large-scale data: what do vendor and benchmark studies say about short-form engagement and breakout rates?

### Takeaway
Large datasets consistently show heavy-tailed outcomes: typical posts get hundreds of views, while the 90th percentile is 7–31 times the median. On YouTube, about 1 in 5 Shorts from new channels reaches 10K views in 30 days. Higher posting frequency raises the ceiling (top-percentile results) more than the typical post. Cross-platform engagement-rate benchmarks are inconsistent and mostly brand-account data, so use them only directionally.

### Cited Findings
- Within-account TikTok data shows median views flat at about 459–506 regardless of posting frequency. p90 rises from 3,722 (1 post a week) to 14,401 (11+ a week), and views per post rise up to 34%. — [Buffer 2025](https://buffer.com/resources/how-often-should-you-post-on-tiktok/)
- New YouTube channels (2025 cohort):
  - Median Shorts views: 1,362 for the first upload, 1,344 for the tenth. Best of ten: 8,832.
  - 20.9% of Shorts hit 10K, and 48.0% of channels have a 10K+ Short within their first ten.
  - Shorts don't improve over the first ten uploads; long-form medians rise 51%.
  - Source: [vidIQ 2026](https://vidiq.com/research/youtube-first-10-videos-study/)
- Shorts feed is 61%+ of organic views. Per-post Shorts performance peaks at 2–4 a week, but monthly totals keep rising. Hashtags on Shorts show about 10% fewer views. Views peak within 3 days. — [Metricool YouTube 2026](https://metricool.com/youtube-trends/)
- Shorts average views exceed TikTok and Reels at every brand-account size, and views rise steeply with account size. Engagement rates are TikTok 2.6%, Reels 0.45%, Shorts 0.30%, with differing formulas. — [Socialinsider 2026](https://www.socialinsider.io/blog/tiktok-vs-reels-vs-shorts/)
- TikTok delivers far more views than Shorts for 6.18M videos, per Metricool's comparison (baseline unclear). — [Metricool short-form 2026](https://metricool.com/short-video-report/); this conflicts directionally with [Socialinsider 2026](https://www.socialinsider.io/blog/tiktok-vs-reels-vs-shorts/), which finds higher average views on Shorts. The samples and metrics differ.
- Viral-tier TikToks (top 10%) have a median length of 41 s, 80% use burned-in captions, 78% are third-person, and they carry more hashtags. All correlational, from a small public sample. — [OpusClip 2026](https://www.opus.pro/blog/anatomy-of-a-viral-tiktok-2026)
- 77% of global YouTube views in 2025 were on under-1-minute videos. — [TVREV / Tubular Labs](https://www.tvrev.com/news/tube-trends-over-75-of-youtube-views-came-from-shorts-in-2025-tubular)
- An MCN with 800+ channels found a Jan 2025 algorithm change cut ultra-long-form viewing by more than 90%. It advises against over-relying on one structural choice because incentives shift. — [Tubefilter / Little Dot](https://tubefilter.com/2026/02/12/little-dot-youtube-video-length-whitepaper-viewer-habits-2026)
- TikTok engagement fell 34% year on year in brand data. Reels led for Media. — [Rival IQ 2025](https://www.rivaliq.com/blog/social-media-industry-benchmark-report/)
- "Instagram reach is driven by shares — not passive likes." — [Emplifi 2026](https://emplifi.io/resources/blog/social-media-benchmarks)
- Marketers self-report short-form as the top format on Instagram and TikTok. — [HubSpot 2026](https://blog.hubspot.com/marketing/go-to-social-media-video-platforms)

### Inferences
- The best breakout-rate base rate for a new Shorts channel is vidIQ's: about 21% of individual Shorts reach 10K views in 30 days, and about half of channels get at least one 10K Short in their first ten. Note the 2025 cohort was measured after the March 2025 view-count change, so these are public (replay-inclusive) views.
- The gap between vidIQ's per-video and per-channel rates suggests **hits cluster by channel**. If each Short independently had a 20.9% chance, about 90% of channels would hit 10K within ten tries (1 − 0.791¹⁰ ≈ 0.90), but only 48% do. This is my calculation, not vidIQ's. It is consistent with a stable channel-level quality or niche factor plus luck, as in the Q-model of Sinatra and Janosov.
- Vendor engagement benchmarks are mostly brand accounts and are not comparable to a faceless documentary channel. They should not drive decisions.

### Gaps
- No vendor I opened reports breakout rates by niche (news, documentary, true crime, finance) or for established channels.
- Tubular Labs and the Little Dot whitepaper methodologies were not disclosed in the pages opened.
- Dash Social, Sprout and Hootsuite primary data was not accessible.

---

## Q5. Practitioner sources: what do leading practitioners claim, and how credible are they?

### Takeaway
Practitioners converge on:
- an instant, mute-legible hook that foreshadows the payoff;
- mini-story structure with repeated curiosity loops;
- repeatable formats or "buckets";
- angle selection (a "blue ocean" gap, or "familiar but unexpected");
- for long-form, packaging-first ideation.

Only Galloway's 2023 study has a disclosed sample. Most other claims are single-creator experience. Practitioners partly contradict each other on length, engagement signals and volume.

### Cited Findings
- 5,400 Shorts from 33 channels:
  - VVSA below 60% rarely performs and top Shorts sit at 70–90%.
  - Likes, shares and comments show no strong relationship with performance.
  - Longer Shorts average more views, with outliers at all lengths.
  - Source: [Galloway thread 2023](https://threadreaderapp.com/thread/1646898356419981315.html)
- The same study is summarised with a conflicting figure (50–60 s → 1.7M average views versus the thread's 4.1M for AVD above 50 s). — [Publish Press 2023](https://news.thepublishpress.com/p/are-shorts-worth-it)
- Looping Shorts averaged 143% more views on one channel in Q1 2022, and top Shorts ran 34–43 s. — [Colin & Samir, Publish Press 2022](https://news.thepublishpress.com/p/shorts-powered)
- Hoyos:
  - A roughly 3 s mute-legible hook that foreshadows the ending.
  - A three-beat conflict structure linked with "but/so".
  - "Blue ocean" angles; repeatable content buckets so the algorithm links videos.
  - Source: [vidIQ on Jenny Hoyos, 2023](https://vidiq.com/blog/post/how-jenny-hoyos-gets-10m-views-per-youtube-short/)
- Hoyos: "one second to hook someone"; a shock, intrigue, satisfy formula. — [YouTube blog 2025](https://blog.youtube/creator-and-artist-stories/youtube-shorts-deep-dive/)
- Kallaway:
  - Repeated curiosity loops and rehooks; varied rhythm.
  - A unique angle on culture or news (e.g., the business side of a celebrity story); topics from curated newsletters.
  - About 270 Shorts of exposure to create a superfan.
  - Source: [Castmagic podcast page](https://www.castmagic.io/podcast/rhythm-hooks-and-a-billion-views-kane-kallaways-short-form-video-content-secrets)
- Galloway (long-form): about 30% of time on ideation and packaging; "familiar but unexpected"; reuse proven formats; 80/20 core versus experiments; predict expected performance and don't panic over flops. — [Colin & Samir resource](https://www.colinandsamir.com/resources/the-new-rules-of-youtube-from-paddy-galloway)
- Galloway: early quantity before quality; mine other channels' 3–4x outliers for ideas; about 100 ideas a week. — [Galloway thread 2024](https://threadreaderapp.com/thread/1803096396083396633.html)
- MrBeast memo (long-form): the title and thumbnail decide what gets made; AVD is the key; deliver the thumbnail promise and the "wow" early. — [Simon Willison on the memo](https://simonwillison.net/2024/Sep/15/how-to-succeed-in-mrbeast-production/)
- Howlett: trends are a tool, but originality lasts; the first-hour signal. — [YouTube blog 2025](https://blog.youtube/creator-and-artist-stories/five-tips-to-master-shorts/)

### Inferences
- The practitioner "hook + story + loop" consensus is consistent with official mechanics (seed-audience response and swipe-away behaviour) and with the academic emotion and surprise findings. However, it is not independently tested in public data beyond Galloway's VVSA correlation.
- Galloway's finding that engagement metrics show no strong relationship with Shorts performance contrasts with Instagram's emphasis on sends and YouTube's use of shares and likes as satisfaction signals. Treat "optimise for comments and likes" as unproven for Shorts; treat shareability as plausible but platform-dependent.
- Several practitioner claims predate the March 2025 view-count change (loops, length). Loop-driven view gains now inflate public views but not necessarily engaged views or monetization.

### Gaps
- No primary transcript or verifiable source was opened for Think Media, Ali Abdaal or Film Booth on Shorts virality, so they are omitted rather than guessed.
- The Jenny Hoyos and Kallaway material comes from secondary summaries; the original videos were not transcribed.
- The MrBeast memo is long-form-focused and was read via commentary, not the full PDF.

---

## Q6. Luck and variance: how much do they matter, and what does that imply for testing (volume vs quality, how many videos before judging)?

### Takeaway
Luck is a large, well-evidenced driver. In experiments, social influence makes success unpredictable. In creative careers, luck accounts for slightly more than half of impact variance, and the biggest hit lands at a random point. Real platform distributions are extremely skewed: median YouTube video 39 views; TikTok mode about 100 views. Judge strategy on batches of videos and on rates and distributions (median, p90, hit rate), not on single uploads. Volume raises the odds of an outlier, but official guidance and the data both say volume does not lift the typical video, and low-quality volume is discouraged.

### Cited Findings
- Social influence increases both inequality and unpredictability. The best items rarely flop, but outcomes for the rest vary widely across identical "worlds". — [EPMC batch A, Salganik 2006](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json)
- Most memes fail and a few go viral, explainable without differences in intrinsic quality. — [EPMC batch B, Weng 2012](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1038/srep00335%20OR%20DOI:10.1073/pnas.2025334119%20OR%20DOI:10.1093/pnasnexus/pgaf062%20OR%20DOI:10.1038/s41562-023-01582-0%20OR%20DOI:10.1038/srep02522&resultType=core&format=json)
- Best models explain less than half the variance in cascade size. — [Martin et al. 2016](https://arxiv.org/abs/1602.01013)
- Across 28 creative fields, luck variance exceeds ability variance (R ≈ 0.51–0.56), and the biggest hit's timing is random. — [Janosov et al.](https://ar5iv.arxiv.org/html/1909.07956)
- The random-impact rule: the biggest hit is random within a career; a stable ability parameter Q persists. — [EPMC batch C, Sinatra 2016](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.aaf5239%20OR%20DOI:10.1038/s41586-018-0315-8%20OR%20DOI:10.1038/s41467-021-25477-8%20OR%20DOI:10.1140/epjds/s13688-020-00227-w%20OR%20DOI:10.1037/0033-295x.104.1.66&resultType=core&format=json)
- Hot streaks start at random points, without a change in productivity. — [EPMC batch C, Liu 2018](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.aaf5239%20OR%20DOI:10.1038/s41586-018-0315-8%20OR%20DOI:10.1038/s41467-021-25477-8%20OR%20DOI:10.1140/epjds/s13688-020-00227-w%20OR%20DOI:10.1037/0033-295x.104.1.66&resultType=core&format=json)
- Hot streaks are preceded by exploration (diverse topics or styles), then exploitation (focus). — [EPMC batch C, Liu 2021](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.aaf5239%20OR%20DOI:10.1038/s41586-018-0315-8%20OR%20DOI:10.1038/s41467-021-25477-8%20OR%20DOI:10.1140/epjds/s13688-020-00227-w%20OR%20DOI:10.1037/0033-295x.104.1.66&resultType=core&format=json)
- The equal-odds baseline (hits proportional to output) is a useful heuristic but testable and rejectable. — [Forthmann et al. 2020](https://scholarworks.sjsu.edu/faculty_rsca/2145)
- Random YouTube sample: median views 39; about 4% of videos have 10K+ views and get most views. — [Zuckerman 2023](https://ethanzuckerman.com/2023/12/22/how-big-is-youtube/); [McGrady et al. 2023](https://journalqd.org/article/view/4066)
- Full-hour TikTok census: view mode about 100, mean about 2,533. — [Steel et al.](https://arxiv.org/html/2504.13279v5)
- Top 25% of US adult TikTok users produce 98% of public videos. — [Pew 2024](https://www.pewresearch.org/internet/2024/02/22/how-u-s-adults-use-tiktok/)
- More TikTok posts raise p90 views (ratio to median from 7.6x to 31.4x) while the median stays flat. — [Buffer 2025](https://buffer.com/resources/how-often-should-you-post-on-tiktok/)
- Best-of-ten Shorts for new channels is about 6.5 times the first upload. Shorts medians don't improve over the first ten. — [vidIQ 2026](https://vidiq.com/research/youtube-first-10-videos-study/)
- Shorts monthly views keep rising with volume, while per-post views peak at 2–4 a week. — [Metricool 2026](https://metricool.com/youtube-trends/)
- Contrary official view: publishing count doesn't drive traction; quality over quantity. — [TechCrunch / Sherman 2023](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)
- Practitioner view: early volume builds skill; review top and bottom performers after a batch. — [Galloway 2024](https://threadreaderapp.com/thread/1803096396083396633.html)
- Practitioner view: predict expected performance and don't panic over flops. — [Colin & Samir / Galloway](https://www.colinandsamir.com/resources/the-new-rules-of-youtube-from-paddy-galloway)

### Inferences
- **Volume vs quality is a false binary.** The evidence supports volume as "more lottery tickets": it raises p90 and best-of-N, not the median. Quality, meaning the channel's Q, shifts the whole distribution. Official YouTube guidance warns against low-quality volume. A defensible policy is a sustainable cadence (data suggests 2–5 a week is where per-post returns are efficient) with a quality floor, rather than maximum output.
- **How many before judging?** With luck at roughly half of impact variance (Janosov) and per-video 10K hit rates around 21% (vidIQ), single videos say little. Under a simple independence assumption, 10 Shorts at a 21% hit rate would give about a 90% chance of at least one 10K hit. Observed channel data shows only 48%, which implies hits cluster by channel.
  - Practical reading: judge a format or angle on batches of about 10–20 Shorts, using median engaged views, VVSA and hit rate.
  - If a batch of 10–20 produces no outlier, treat it as evidence of a channel, format or topic problem, not just bad luck.
  - These thresholds are my inference from the cited numbers, not a tested rule.
- The Liu 2021 "explore then exploit" finding supports a two-phase plan: test diverse angles or topics within the niche first, then concentrate on the format that produced the outlier. This matches the practitioner "run it until they stop you" advice.
- Because Shorts outcomes peak within about 3 days (Metricool) and seed-audience tests resolve quickly, judgement windows for individual Shorts can be short (days). Format-level judgements still need many videos.

### Gaps
- No public study gives breakout-rate distributions for established Shorts channels or for documentary or news niches specifically.
- No study I found directly tests a posting-frequency effect on YouTube Shorts with within-channel fixed effects; Buffer's study is TikTok.

---

## Q7. Political and scandal content: does outrage or partisanship drive sharing, and what are the risks?

### Takeaway
Yes. Out-group animosity, moral-emotional language, negativity and incivility reliably increase engagement, including on TikTok. On TikTok, partisan videos earn about 2.2 times the engagement of nonpartisan ones, and out-party criticism is the strongest predictor. The risks are material:
- platforms demote borderline, sensational and shocking content;
- the Shorts recommender has been found to drift away from political content toward joyful or neutral content;
- engagement-optimized outrage leaves users less satisfied and more polarized;
- outrage expression is self-reinforcing and overperceived by audiences.

### Cited Findings
- Out-group words raise share odds by about 67% per word and strongly predict "angry" reactions. — [Rathje 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8256037/)
- Moral-emotional words add about 20% diffusion per word, within ideological groups. — [EPMC batch A, Brady 2017](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json)
- TikTok, 578K videos: criticizing the opposing party is the top engagement predictor across the spectrum, and incivility boosts comments and shares. — [PsyPost on Cheng & Li 2025, CHB](https://www.psypost.org/negativity-drives-engagement-on-political-tiktok/)
- TikTok 2024 US election: partisan videos get about 2.2 times the median engagement; toxic content gets about 2.3% more interactions. — [HKS Misinformation Review 2025](https://misinforeview.hks.harvard.edu/article/toxic-politics-and-tiktok-engagement-in-the-2024-u-s-election/)
- TikTok German election: anger, disgust and out-group hostility outperform positivity. — [Solovev et al. 2025](https://arxiv.org/abs/2509.10336)
- TikTok recommendation skew was driven mainly by negative-partisanship content. — [Ibrahim et al. 2025](https://arxiv.org/abs/2501.17831)
- Engagement ranking amplifies out-group-hostile content that users don't prefer and that worsens out-group feelings. — [EPMC batch B, Milli 2025](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1038/srep00335%20OR%20DOI:10.1073/pnas.2025334119%20OR%20DOI:10.1093/pnasnexus/pgaf062%20OR%20DOI:10.1038/s41562-023-01582-0%20OR%20DOI:10.1038/srep02522&resultType=core&format=json)
- Positive feedback reinforces outrage expression. — [EPMC batch A, Brady 2021](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json)
- Audiences overperceive outrage, which inflates perceived polarization. — [EPMC batch B, Brady 2023](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1038/srep00335%20OR%20DOI:10.1073/pnas.2025334119%20OR%20DOI:10.1093/pnasnexus/pgaf062%20OR%20DOI:10.1038/s41562-023-01582-0%20OR%20DOI:10.1038/srep02522&resultType=core&format=json)
- False and novel political news spreads farthest. Fear, disgust and surprise are associated. — [EPMC batch A, Vosoughi 2018](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json)
- Twitter's algorithm amplified the mainstream right in 6 of 7 countries, with no extra amplification of extremes. — [EPMC batch B, Huszár 2022](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1038/srep00335%20OR%20DOI:10.1073/pnas.2025334119%20OR%20DOI:10.1093/pnasnexus/pgaf062%20OR%20DOI:10.1038/s41562-023-01582-0%20OR%20DOI:10.1038/srep02522&resultType=core&format=json)
- YouTube Shorts recommendations drift from political to entertainment content, preferring joyful or neutral tone. — [Cakmak et al. 2025](https://arxiv.org/abs/2507.04605)
- Shorts' engagement advantage over long-form is smaller in political and education categories. — [Violot et al. 2024](https://arxiv.org/abs/2403.00454)
- YouTube demotes borderline content and has demoted "sensationalistic tabloid" content. — [YouTube blog 2021](https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/)
- TikTok limits shocking content in recommendations. — [TikTok 2020](https://newsroom.tiktok.com/en-us/how-tiktok-recommends-videos-for-you)
- UK context: 12% of UK respondents pay attention to news creators. Politics dominates the most-mentioned figures, and short-form explainers (News Daddy) and a law-explainer YouTuber (Blackbelt Barrister) are among them. — [Reuters Institute UK 2025](https://reutersinstitute.politics.ox.ac.uk/news-creators-influencers/2025/United-Kingdom)

### Inferences
- For a "powerful people + big money scandals" channel, the evidence favours **moral outrage aimed at wrongdoing by the powerful** (accountability framing: "they got away with X") over **partisan out-group attacks** (left vs right). The first captures the corroborated arousal, moral-emotion and novelty effects. The second carries the strongest engagement lift in the studies, but it is exactly what YouTube Shorts appears to deprioritize (political drift, joyful or neutral preference), what platforms demote when it becomes borderline or sensational, and what lowers satisfaction.
- Grounding claims in documented facts (court records, official reports) matters for virality as well as for reputation and policy. False and novel political claims spread fastest (Vosoughi), and platforms specifically demote borderline and misinformation content (YouTube), so unverified scandal claims face both a distribution penalty and a legal and reputational downside. UK defamation exposure is a policy matter for the other researchers.
- UK-leaning political or scandal content has a credible audience: UK news-creator attention is concentrated in politics and in explainer formats. The evidence does not show that UK scandal Shorts specifically outperform.

### Gaps
- No study found specifically on YouTube Shorts engagement for scandal or corruption content, or on UK audiences' response to outrage-framed Shorts.
- Most outrage studies are on Twitter and Facebook text, or US/German TikTok politics. Transfer to non-partisan corporate or elite scandal content is an inference.
- The Cheng & Li 2025 CHB effect sizes were not available from the secondary source.

---

## Q8. Synthesis: which claims are corroborated across independent strong sources, which are contested, and which are myths?

### Takeaway
Corroborated (A/B across independent sources):
- arousal, moral-emotional and novelty content spreads more;
- outcomes are heavy-tailed and partly luck;
- early response predicts eventual reach while ex-ante prediction is weak;
- algorithmic virality is broadcast-like (seed audience, then expansion);
- volume raises the ceiling, not the typical result;
- platforms penalize unoriginal, reposted and borderline content.

Contested: ideal length, hashtags, the role of engagement signals, loops, cross-platform reach comparisons, and whether follower count matters on Shorts. Myths: timing tricks (outside news), re-upload resets, hashtags as virality drivers, and "posting more boosts each video".

### Cited Findings

**Corroborated (multiple independent strong sources)**
1. **High-arousal emotion, moral and out-group language, and novelty increase sharing.**
   - [Berger & Milkman via SciAm](https://www.scientificamerican.com/article/the-secret-to-online-success-what-makes-content-go-viral/); [Tellis 2019](https://ama.org/research-insights/research-insight-what-drives-sharing-of-digital-content); [Rathje 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8256037/)
   - Brady 2017, Robertson 2023 and Vosoughi 2018 via [EPMC batch A](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json)
   - TikTok replications: [HKS MR 2025](https://misinforeview.hks.harvard.edu/article/toxic-politics-and-tiktok-engagement-in-the-2024-u-s-election/); [Cheng & Li via PsyPost](https://www.psypost.org/negativity-drives-engagement-on-political-tiktok/); [Solovev 2025](https://arxiv.org/abs/2509.10336)
   - Grade of the claim: **A**.
2. **Outcomes are extremely heavy-tailed, and most uploads get little.**
   - [Zuckerman/McGrady](https://ethanzuckerman.com/2023/12/22/how-big-is-youtube/); [Steel et al.](https://arxiv.org/html/2504.13279v5); [Pew 2024](https://www.pewresearch.org/internet/2024/02/22/how-u-s-adults-use-tiktok/); [Buffer 2025](https://buffer.com/resources/how-often-should-you-post-on-tiktok/); [vidIQ 2026](https://vidiq.com/research/youtube-first-10-videos-study/)
   - Grade of the claim: **A**.
3. **Luck is a large component, and ex-ante prediction is capped.**
   - Salganik 2006 via [EPMC batch A](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json); [Martin 2016](https://arxiv.org/abs/1602.01013); [Janosov](https://ar5iv.arxiv.org/html/1909.07956)
   - Sinatra 2016 via [EPMC batch C](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.aaf5239%20OR%20DOI:10.1038/s41586-018-0315-8%20OR%20DOI:10.1038/s41467-021-25477-8%20OR%20DOI:10.1140/epjds/s13688-020-00227-w%20OR%20DOI:10.1037/0033-295x.104.1.66&resultType=core&format=json); Weng 2012 via [EPMC batch B](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1038/srep00335%20OR%20DOI:10.1073/pnas.2025334119%20OR%20DOI:10.1093/pnasnexus/pgaf062%20OR%20DOI:10.1038/s41562-023-01582-0%20OR%20DOI:10.1038/srep02522&resultType=core&format=json)
   - Grade of the claim: **A**.
4. **Early response predicts eventual reach.**
   - [Cheng 2014](https://arxiv.org/abs/1403.4608); [Szabó & Huberman](https://arxiv.org/abs/0811.0405); Weng 2013 via [EPMC batch B](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1038/srep00335%20OR%20DOI:10.1073/pnas.2025334119%20OR%20DOI:10.1093/pnasnexus/pgaf062%20OR%20DOI:10.1038/s41562-023-01582-0%20OR%20DOI:10.1038/srep02522&resultType=core&format=json)
   - Consistent with the official seed-audience description ([TechCrunch/Sherman](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)) and practitioner "first hour" reports ([YouTube blog 2025](https://blog.youtube/creator-and-artist-stories/five-tips-to-master-shorts/)).
   - Grade of the claim: **A−**.
5. **Virality is mostly broadcast, not chains of sharing.**
   - [Goel 2016](https://www.microsoft.com/en-us/research/publication/the-structural-virality-of-online-diffusion/); platform descriptions of recommender-led distribution ([TikTok 2020](https://newsroom.tiktok.com/en-us/how-tiktok-recommends-videos-for-you); [Instagram 2023](https://about.instagram.com/blog/announcements/instagram-ranking-explained))
   - Grade of the claim: **A−**.
6. **Volume raises the ceiling and best-of-N, not the median.**
   - [Buffer 2025](https://buffer.com/resources/how-often-should-you-post-on-tiktok/); [vidIQ 2026](https://vidiq.com/research/youtube-first-10-videos-study/); [Metricool 2026](https://metricool.com/youtube-trends/)
   - Official YouTube: count doesn't drive traction ([TechCrunch/Sherman](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)).
   - Grade of the claim: **B**.
7. **Shorts discovery is feed-driven and thumbnails barely matter for discovery.**
   - [YouTube blog 2025](https://blog.youtube/creator-and-artist-stories/youtube-shorts-deep-dive/); Metricool's 61%+ feed share ([Metricool](https://metricool.com/youtube-trends/))
   - Grade of the claim: **B+**.
8. **Unoriginal, reposted and borderline or sensational content is penalized.**
   - [Instagram 2023](https://about.instagram.com/blog/announcements/instagram-ranking-explained); [TikTok 2020](https://newsroom.tiktok.com/en-us/how-tiktok-recommends-videos-for-you); [YouTube 2021](https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/)
   - Grade of the claim: **A− (mechanism)**.
9. **Shareability or sends drive reach to non-followers, at least on Instagram.**
   - [SEJ/Mosseri](https://www.searchenginejournal.com/instagram-algorithm-shift-why-sends-matter-more-than-ever/521389/); [Emplifi](https://emplifi.io/resources/blog/social-media-benchmarks); [Instagram 2023](https://about.instagram.com/blog/announcements/instagram-ranking-explained)
   - Grade of the claim: **B+** for Instagram, **B−** for transfer to Shorts.

**Contested**
1. **Ideal Shorts length.**
   - Longer is better per [Galloway 2023](https://threadreaderapp.com/thread/1646898356419981315.html), conflicting with [OpusClip](https://www.opus.pro/blog/anatomy-of-a-viral-tiktok-2026) (viral median 41 s; 15–30 s over-represented).
   - [Colin & Samir](https://news.thepublishpress.com/p/shorts-powered): 34–43 s.
   - YouTube: no length is favoured ([TechCrunch/Sherman](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)).
   - Length is confounded with retention.
2. **Hashtags.**
   - Helpful but hard to generalize ([TechCrunch/Sherman](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)).
   - Shorts with hashtags got about 10% fewer views ([Metricool](https://metricool.com/youtube-trends/)).
   - Viral TikToks carry more hashtags, correlationally ([OpusClip](https://www.opus.pro/blog/anatomy-of-a-viral-tiktok-2026)).
3. **Follower or channel size.**
   - TikTok says it is "not a direct factor" ([TikTok 2020](https://newsroom.tiktok.com/en-us/how-tiktok-recommends-videos-for-you)).
   - But it is the strongest correlational predictor ([Ling 2021/22](https://arxiv.org/abs/2111.02452)), and views scale with account size ([Socialinsider](https://www.socialinsider.io/blog/tiktok-vs-reels-vs-shorts/)).
   - Instagram uses poster information ([Instagram 2023](https://about.instagram.com/blog/announcements/instagram-ranking-explained)).
4. **Engagement signals (likes, comments) as drivers.**
   - No strong relationship for Shorts ([Galloway 2023](https://threadreaderapp.com/thread/1646898356419981315.html)).
   - Versus YouTube's use of likes and shares as satisfaction signals ([YouTube 2021](https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/)) and the creator "likes-to-views" first-hour heuristic ([YouTube blog 2025](https://blog.youtube/creator-and-artist-stories/five-tips-to-master-shorts/)).
5. **Loops.**
   - +143% views on one channel ([Colin & Samir 2022](https://news.thepublishpress.com/p/shorts-powered)).
   - Since March 2025, replays inflate public views but monetization uses engaged views ([TechCrunch 2025](https://techcrunch.com/2025/03/26/youtube-is-changing-how-youtube-shorts-views-are-counted)).
6. **Which platform gives the most reach.**
   - TikTok is more than 6 times Shorts ([Metricool](https://metricool.com/short-video-report/)), versus Shorts having the highest average views at every account size ([Socialinsider](https://www.socialinsider.io/blog/tiktok-vs-reels-vs-shorts/)).
7. **Valence.**
   - Negative words lift clicks (Robertson via [EPMC batch A](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json)).
   - Versus positive content shared more overall ([SciAm/Berger](https://www.scientificamerican.com/article/the-secret-to-online-success-what-makes-content-go-viral/)), and the Shorts recommender's preference for joyful or neutral tone ([Cakmak 2025](https://arxiv.org/abs/2507.04605)).
8. **Political content on Shorts.**
   - Strong engagement lift on TikTok ([HKS MR](https://misinforeview.hks.harvard.edu/article/toxic-politics-and-tiktok-engagement-in-the-2024-u-s-election/)), versus deprioritization and a smaller Shorts advantage for political content on YouTube ([Cakmak](https://arxiv.org/abs/2507.04605); [Violot](https://arxiv.org/abs/2403.00454)).

**Myths or weakly supported (for Shorts)**
1. "Post at the perfect time of day." Not a factor except for news ([TechCrunch/Sherman](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)). Vendor time-slot findings are correlational ([OpusClip](https://www.opus.pro/blog/anatomy-of-a-viral-tiktok-2026)).
2. "Delete and re-upload to get a second shot." Discouraged as potentially spammy ([TechCrunch/Sherman](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)).
3. "Posting more boosts every video." The median is flat ([Buffer](https://buffer.com/resources/how-often-should-you-post-on-tiktok/)), Shorts medians don't improve over the first 10 ([vidIQ](https://vidiq.com/research/youtube-first-10-videos-study/)), and YouTube says count doesn't drive traction ([TechCrunch/Sherman](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/)).
4. "Virality is predictable from content if you follow the formula." Prediction is capped below 50% of variance ([Martin 2016](https://arxiv.org/abs/1602.01013)), and outcomes vary across identical worlds (Salganik via [EPMC batch A](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1126/science.1121066%20OR%20DOI:10.1073/pnas.1618923114%20OR%20DOI:10.1509/jmr.10.0353%20OR%20DOI:10.1038/s41562-023-01538-4%20OR%20DOI:10.1126/science.aap9559%20OR%20DOI:10.1126/sciadv.abe5641&resultType=core&format=json)).
5. "Viral means people sharing to people." Mostly broadcast ([Goel 2016](https://www.microsoft.com/en-us/research/publication/the-structural-virality-of-online-diffusion/)).
6. "Hashtags make Shorts go viral." No supportive Shorts data, and a negative view correlation ([Metricool](https://metricool.com/youtube-trends/)).
7. "There's a universal engagement-rate benchmark." Vendor formulas differ ([Socialinsider](https://www.socialinsider.io/blog/tiktok-vs-reels-vs-shorts/); [Rival IQ](https://www.rivaliq.com/blog/social-media-industry-benchmark-report/); [Emplifi](https://emplifi.io/resources/blog/social-media-benchmarks)).
8. "Public Shorts view counts are comparable before and after March 2025." They aren't; use engaged views ([TechCrunch 2025](https://techcrunch.com/2025/03/26/youtube-is-changing-how-youtube-shorts-views-are-counted)).

### Inferences
Decision-grade guidance for the client, resting only on A/B-corroborated claims:
1. Build each Short around a high-arousal moral or novelty payload: awe at the scale of money, anger at an injustice by the powerful, or a surprising reveal. Lead with it immediately, since seed-audience response decides distribution.
2. Prefer accountability framing over partisan left-versus-right framing, to avoid the Shorts political drift and the demotion of sensational or borderline content.
3. Keep claims documentable.
4. Evaluate in batches using engaged views, VVSA and hit rate. Expect most Shorts to flop and a few to carry the channel.
5. Explore angles first, then exploit the format that produces an outlier.
6. Use a sustainable cadence with a quality floor rather than maximum volume.
7. Exploit news freshness, the one timing effect YouTube acknowledges.

Everything else (length, hashtags, loops, posting time) should be A/B-tested on the channel, not adopted from vendors or practitioners.

### Gaps
- There is no rigorous public evidence on which specific Shorts content features (narration style, faceless vs face, music, captions) cause breakouts on YouTube; the evidence is correlational vendor data or small studies.
- I found no data on documentary or scandal Shorts niches in the UK.
- Official 2025–2026 YouTube statements on Shorts ranking signals were not found in this breadth pass; distribution-mechanics researchers may have them.

# Connect your YouTube channel

Once connected, the studio can **upload finished episodes** to your channel (only after every approval check passes) and **pull your analytics every day** (views, watch time, average percentage viewed, retention curves, likes, shares, subscribers).

You do this once. It takes about 10 minutes and needs no programming. You need the Google account that owns the channel.

## Part 1 — Google Cloud (once)

1. Open **https://console.cloud.google.com** and sign in with the Google account that owns the channel.
2. At the top left, click the project picker → **New project**. Name it anything (for example `Studio`) → **Create**. Make sure the new project is selected at the top.
3. Switch on the two YouTube APIs:
   - Menu ☰ → **APIs & Services → Library**. Search **YouTube Data API v3** → open it → **Enable**.
   - Back to the Library. Search **YouTube Analytics API** → open it → **Enable**.
4. Set up the sign-in screen: Menu ☰ → **Google Auth Platform** (if asked, click **Get started**).
   - **Branding**: app name (e.g. `Studio`), your email as support and developer contact → **Save**.
   - **Audience**: user type **External**. Under **Test users** click **Add users** and add your own Google address (the one that owns the channel) → **Save**.
5. Create the key file: **Google Auth Platform → Clients → Create client**.
   - Application type: **Desktop app**. Name: anything → **Create**.
   - In the dialog (or the client's page) click **Download JSON**.
6. Rename the downloaded file to **`google-client.json`** and move it into the studio folder **`workspace/config/`**.
   (The file is listed in `.gitignore`, so it is never committed. Do not share it.)

## Part 2 — Connect (in the studio)

- Dashboard: **Settings → YouTube → Connect**. A Google page opens in a new tab.
- Or the command line: `npm run it -- youtube connect` (the browser opens; the link is also printed).

On Google's page:
1. Pick the Google account that owns the channel (if the channel is a Brand Account, pick the channel when asked).
2. You may see **"Google hasn't verified this app"** — that is expected for your own private app. Click **Continue**.
3. **Tick every permission box** (upload videos, view your YouTube account, view YouTube Analytics reports, manage your YouTube videos — the last one is needed to add captions) → **Continue**.
4. The tab says **Connected**. Close it; the studio shows your channel name.

The studio stores the sign-in in `workspace/config/youtube-token.json` (git-ignored, never printed). **Disconnect** (Settings or `npm run it -- youtube disconnect`) removes it and revokes the access at Google.

## Things worth knowing

- **7-day expiry in "Testing" mode.** Google ends the connection of apps whose audience is *External* and whose publishing status is *Testing* after **7 days** ("a refresh token expiring in 7 days" — [Google OAuth 2.0 docs](https://developers.google.com/identity/protocols/oauth2)). The studio then says *"Your YouTube connection has expired"* and you click **Reconnect**. To stop this, open **Google Auth Platform → Audience → Publish app** (for an app only you use this is normally fine without Google's app verification: you keep seeing the "unverified app" notice, and unverified apps are limited to a small number of users — not re-checked against Google's docs for this guide).
- **Private-until-audit rule (history).** From 28 July 2020, videos uploaded through `videos.insert` from *unverified* API projects created after that date were locked to **Private** until the project passed a YouTube API compliance audit. The [YouTube Data API revision history](https://developers.google.com/youtube/v3/revision_history) entry of **2 November 2026** says such uploads "are no longer restricted to private viewing mode", and the `videos.insert` page now says the same. The studio still checks: if YouTube keeps a video Private although you asked for Public/Unlisted, the upload record shows `privacyLocked` and the dashboard explains what to do (YouTube Studio → Content → visibility).
- **Quota (daily allowance of your Google Cloud project).** Uploads have their own bucket since 1 June 2026: `videos.insert` costs 1 unit of the "Video Uploads" bucket, 100 uploads per day by default. Everything else shares 10,000 units per day: adding captions (`captions.insert`) costs 400 units; channel/upload/video lookups cost 1 unit each. Allowances reset at midnight Pacific time; the studio says so in plain English when one runs out.
- **Analytics lag.** YouTube Analytics data usually arrives 1–2 days after a video is published. A video without data yet is reported as "no data yet" — nothing is filled in.
- **Shorts "Stayed to watch / Swiped away"** and per-Short impressions are not provided by the API. Those still come from YouTube Studio CSV exports (Performance → Import).

## Uploading an episode

Dashboard: open the episode → **Packaging** tab → **Upload to YouTube**. Command line:

```
npm run it -- youtube upload <episode-id> [--privacy private|unlisted|public] [--publish-at 2026-12-24T18:00:00Z] [--dry-run] [--force] [--use-recommended-title]
```

Before anything is sent, every check must pass (✓/✗ list with the fix for each):

| Check | Passes when | Fix |
|---|---|---|
| Final video rendered | `render/<id>.mp4` exists | Render the episode |
| Quality check passed | the latest `render/qc-report.json` passed, has categories (current QC) and is newer than the video | Run QC again |
| Every fact approved by you | every claim cited by a scene (and the thumbnail figure) has `review.status: approved` | Approve them in the **Sources** tab |
| Title chosen | a title is selected in Packaging, or you confirm the recommended one (`--use-recommended-title` / checkbox) | Select a title |
| Channel connected | Settings → YouTube shows *connected* | Connect / Reconnect |

What is sent (preview it with **Preview** / `--dry-run`, which uploads nothing):
- title (≤ 100 characters), description with sources (≤ 5000 bytes) and tags (≤ 500 characters) from `lab/publish/metadata.json` (created/refreshed automatically);
- category **27 (Education)** unless `workspace/config/settings.json` sets `youtube.categoryId`;
- `selfDeclaredMadeForKids: false`; `containsSyntheticMedia` from `youtube.containsSyntheticMedia` (default `false` — set it to `true` if a video shows realistic altered or synthetic scenes of real people or events);
- privacy (default **Private**); a schedule (`publishAt`) keeps the video Private until that time — YouTube only allows schedules on Private videos;
- the video as a resumable upload (8 MB pieces; interrupted pieces are resumed);
- then the episode's `.srt` captions (if that fails, the video is still uploaded and the dashboard says how to add captions in YouTube Studio).

Afterwards `lab/publish/youtube.json` records the video id, link, visibility and time, and the video is linked to the episode in Performance. The studio **never uploads an episode twice** unless you choose "Upload a second copy" / `--force`.

## Analytics sync

- Automatic: while the dashboard runs and the channel is connected, it syncs once a day (first check two minutes after start; set `IT_YOUTUBE_AUTO_SYNC=0` to switch off).
- Manual: **Performance → Sync now**, or `npm run it -- youtube sync [--days N]` (default: lifetime totals; `--days 28` = last 28 days).

For each video with a YouTube id it stores one `source: api` snapshot per day (syncing again the same day refreshes that day's snapshot) and the retention curve:

| YouTube Analytics metric | Stored as |
|---|---|
| `views`, `engagedViews` | `views`, `engagedViews` |
| `estimatedMinutesWatched` | `watchTimeHours` (÷ 60) |
| `averageViewDuration` (seconds) | `avgViewDuration` |
| `averageViewPercentage` | `avgPctViewed` |
| `likes`, `comments`, `shares`, `subscribersGained`, `subscribersLost` | same names |
| `audienceWatchRatio` + `relativeRetentionPerformance` by `elapsedVideoTimeRatio` | `retention.points` (`ratio`, `relative`) |

Channel Shorts (≤ 3 minutes) that the studio does not know yet are added and linked to an episode when their title matches (same rule as CSV imports). `viewedPct`, `swipedAwayPct`, `impressions` and `impressionsCtr` are never written by the sync.

## Troubleshooting

| Message | What to do |
|---|---|
| "The Google setup file is missing" | Part 1, step 6 — the file must be `workspace/config/google-client.json`. |
| "… is a Web application client" | Create a **Desktop app** client instead (Part 1, step 5). |
| "You cancelled … or your account is not listed as a test user" | Add your address under Google Auth Platform → Audience → Test users. |
| "Some permissions were not ticked" | Reconnect and tick every box. |
| "Your YouTube connection has expired" | Reconnect (see the 7-day note above). |
| "An API is not switched on" | Part 1, step 3. |
| "used up today's YouTube API allowance" | Wait until after midnight Pacific time. |

Technical reference: `pipeline/intel/youtube/{auth,upload,sync}.ts`, CLI `pipeline/intel/commands/youtube.ts`, API `dashboard/routes/youtube.ts`, UI `dashboard/client/sections/YouTubePanels.tsx`, tests `pipeline/intel/tests/youtube.ts` (local mock of every Google endpoint via `IT_GOOGLE_*` / `IT_YOUTUBE_*_URL`, honoured only for 127.0.0.1/localhost).

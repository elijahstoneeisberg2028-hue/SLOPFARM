/**
 * CLI commands — YouTube channel connection, uploads and analytics sync (see docs/YOUTUBE.md).
 *   `it youtube status` · `it youtube connect` · `it youtube disconnect`
 *   `it youtube upload <id> [--privacy private|unlisted|public] [--publish-at <ISO>] [--dry-run] [--force] [--use-recommended-title]`
 *   `it youtube sync [--days N]`
 */
import type {Command} from 'commander';
import {PipelineError, log, style} from '../../log';
import {run} from '../run';
import {SETUP_DOC, connectYouTube, disconnectYouTube, youtubeStatus} from '../youtube/auth';
import {PRIVACY, uploadEpisode, type Privacy} from '../youtube/upload';
import {syncAnalytics} from '../youtube/sync';

/** Register this module's commands on the `it` program. */
export function register(program: Command): void {
	const y = program.command('youtube').description('Connect your YouTube channel, upload episodes and sync analytics (docs/YOUTUBE.md)');

	y.command('status')
		.description('Is the studio connected to your channel? What to do next')
		.action(
			run(() => {
				const s = youtubeStatus();
				(s.connected ? log.ok : log.warn)(s.reason);
				if (!s.clientFile) log.info(`Setup guide: ${SETUP_DOC}`);
			}),
		);

	y.command('connect')
		.description('Sign in with Google in your browser and connect the channel')
		.action(
			run(async () => {
				log.step('Connecting your YouTube channel');
				const s = await connectYouTube({
					openBrowser: true,
					onUrl: (url) => {
						log.info('Your browser is opening Google\'s sign-in page. If it does not, copy this link into your browser:');
						log.raw(`  ${url}`);
						log.info(style.dim('Waiting for you to finish on Google\'s page (up to 5 minutes)…'));
					},
				});
				log.ok(s.reason);
			}),
		);

	y.command('disconnect')
		.description('Remove the connection (revokes the studio\'s access at Google and deletes the saved sign-in)')
		.action(
			run(async () => {
				const r = await disconnectYouTube();
				log.ok(`Disconnected${r.revoked ? ' — Google access revoked' : ' — the saved sign-in was deleted (Google could not be reached to revoke it; you can remove access at myaccount.google.com → Security → Third-party connections)'}.`);
			}),
		);

	y.command('upload <id>')
		.description('Upload an episode after checking the approval gates (QC, approved facts, chosen title)')
		.option('--privacy <p>', 'private | unlisted | public', 'private')
		.option('--publish-at <iso>', 'schedule: ISO date-time, e.g. 2026-12-24T18:00:00Z (video stays private until then)')
		.option('--dry-run', 'show exactly what would be sent; upload nothing')
		.option('--force', 'upload again even if this episode is already on YouTube (creates a second video)')
		.option('--use-recommended-title', 'confirm the recommended title when none is selected')
		.action(
			run(async (id: string, o: {privacy: string; publishAt?: string; dryRun?: boolean; force?: boolean; useRecommendedTitle?: boolean}) => {
				if (!(PRIVACY as string[]).includes(o.privacy)) throw new PipelineError(`--privacy must be private, unlisted or public (got "${o.privacy}").`);
				let last = -1;
				const r = await uploadEpisode(id, {
					privacy: o.privacy as Privacy,
					publishAt: o.publishAt,
					dryRun: !!o.dryRun,
					force: !!o.force,
					useRecommendedTitle: !!o.useRecommendedTitle,
					onProgress: (p) => {
						const pct = Math.floor(p.fraction * 10) * 10;
						if (pct !== last) {
							last = pct;
							log.info(`uploaded ${pct} %`);
						}
					},
				});
				if (r.dryRun) {
					(r.wouldUpload ? log.ok : log.warn)(r.wouldUpload ? 'Everything is ready — run the same command without --dry-run to upload.' : 'Not ready yet — fix the items marked ! above, then try again.');
					return;
				}
				log.ok(`Done: ${r.record.url} (${r.record.privacy}${r.record.publishAt ? `, goes public ${r.record.publishAt}` : ''})`);
			}),
		);

	y.command('sync')
		.description('Pull views, watch time, retention and more for every video from YouTube Analytics')
		.option('--days <n>', 'only the last N days (default: lifetime totals)')
		.action(
			run(async (o: {days?: string}) => {
				const days = o.days == null ? undefined : Number(o.days);
				if (days != null && !Number.isFinite(days)) throw new PipelineError(`--days must be a number (got "${o.days}").`);
				await syncAnalytics({days});
			}),
		);
}

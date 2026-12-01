/**
 * FEATURE: Insights — what the channel's own data says about production decisions (with sample sizes and caveats).
 * Owner: analytics/experiments/insights workstream.
 *
 * Joins every linked video (latest value per metric across its snapshots) with its episode's
 * production features (lab/features.json, else extracted on the fly without writing) and runs
 * the pure analysis in intel/insights.ts.
 */
import type {Insight, MetricKey} from '../../intel/schema';
import {analysisMetrics, computeInsightsFrom, recommendExperiments, type Observation, type RecommendedExperiment} from '../../intel/insights';
import {listVideos} from './analytics';
import {featuresFor} from './features';

/**
 * One observation per linked episode. When several videos link to the same episode, the one
 * with the most views is used (re-uploads must not double-count an episode).
 */
export function observations(): {observations: Observation[]; videos: number; linked: number; withMetrics: number} {
	const videos = listVideos();
	const linked = videos.filter((v) => v.episodeId);
	const withMetrics = linked.filter((v) => v.snapshots.length > 0);
	const byEpisode = new Map<string, Observation>();
	for (const v of withMetrics) {
		const features = featuresFor(v.episodeId!);
		if (!features) continue;
		const metrics = analysisMetrics(v.snapshots);
		const prev = byEpisode.get(v.episodeId!);
		if (prev && (prev.metrics.views ?? 0) >= (metrics.views ?? 0)) continue;
		byEpisode.set(v.episodeId!, {episodeId: v.episodeId!, videoId: v.videoId, title: v.title, publishedAt: v.publishedAt, features, metrics});
	}
	return {observations: [...byEpisode.values()], videos: videos.length, linked: linked.length, withMetrics: withMetrics.length};
}

/** Per-episode analysis metrics (for experiments; counts per 1 000 views). */
export function episodeMetrics(): Map<string, Partial<Record<MetricKey, number>>> {
	return new Map(observations().observations.map((o) => [o.episodeId, o.metrics]));
}

/** Relate episode features to video metrics. */
export function computeInsights(): {insights: Insight[]; sample: {videos: number; linked: number; withMetrics: number}; generatedAt: string} {
	return computeInsightsReport();
}

/** computeInsights plus recommended experiments and suppressed groups (dashboard / CLI). */
export function computeInsightsReport(): {
	insights: Insight[];
	sample: {videos: number; linked: number; withMetrics: number; episodes: number};
	generatedAt: string;
	recommendations: RecommendedExperiment[];
	suppressed: Array<{feature: string; metric: MetricKey; label: string; n: number}>;
} {
	const o = observations();
	const {insights, suppressed} = computeInsightsFrom(o.observations);
	return {
		insights,
		sample: {videos: o.videos, linked: o.linked, withMetrics: o.withMetrics, episodes: o.observations.length},
		generatedAt: new Date().toISOString(),
		recommendations: o.observations.length ? recommendExperiments(o.observations, insights) : [],
		suppressed,
	};
}

/**
 * Timeline maths shared by the renderer, the dashboard preview and the QC
 * system. Scenes overlap by their transition length; narration for each scene
 * starts after a short pad so that consecutive scenes always leave a natural
 * pause between sentences.
 */
import type {Episode, Scene, TransitionType} from '../schema/episode';
import type {NarrationManifest, NarrationScene} from './types';

export interface SceneTiming {
	id: string;
	index: number;
	from: number;
	durationInFrames: number;
	narrationFrom: number; // absolute frame
	narrationFrames: number;
	narrationFile: string | null;
	transitionIn: {type: TransitionType; frames: number};
	transitionOut: {type: TransitionType; frames: number};
}

export interface Timeline {
	fps: number;
	totalFrames: number;
	scenes: SceneTiming[];
}

const SCENE_GAP = 0.3; // seconds of silence between two scenes' narration
const DEFAULT_SILENT = 2.6;

export function narrationFor(manifest: NarrationManifest | null, id: string): NarrationScene | undefined {
	return manifest?.scenes.find((s) => s.id === id);
}

function transitionSeconds(scene: Scene, isLast: boolean): number {
	if (isLast) return 0;
	return scene.transition.type === 'cut' ? 0 : scene.transition.duration;
}

export function computeTimeline(episode: Episode, manifest: NarrationManifest | null): Timeline {
	const fps = episode.format.fps;
	const scenes = episode.scenes;
	const n = scenes.length;
	const tOut = scenes.map((s, i) => transitionSeconds(s, i === n - 1));
	const tIn = scenes.map((_, i) => (i === 0 ? 0 : tOut[i - 1]));

	const padBefore = scenes.map((s, i) => {
		if (s.duration.padBefore !== undefined) return s.duration.padBefore;
		if (i === 0) return episode.voice.leadIn;
		return Math.min(0.22, tIn[i] * 0.5);
	});

	const out: SceneTiming[] = [];
	let cursor = 0;
	for (let i = 0; i < n; i++) {
		const s = scenes[i];
		const narr = narrationFor(manifest, s.id);
		const audio = narr && narr.file ? narr.duration : 0;
		const hasNarration = audio > 0;
		const nextPad = i < n - 1 ? padBefore[i + 1] : 0;
		const padAfter =
			s.duration.padAfter !== undefined
				? s.duration.padAfter
				: i === n - 1
					? 0.8
					: Math.max(0.3, tOut[i] + SCENE_GAP - nextPad);

		let seconds: number;
		if (s.duration.fixed !== undefined) seconds = s.duration.fixed;
		else if (hasNarration) seconds = padBefore[i] + audio + padAfter;
		else seconds = s.duration.min ?? DEFAULT_SILENT;
		if (s.duration.min !== undefined) seconds = Math.max(seconds, s.duration.min);
		// A scene must be long enough to contain both of its transitions.
		seconds = Math.max(seconds, tIn[i] + tOut[i] + 0.4);

		const durationInFrames = Math.max(1, Math.round(seconds * fps));
		const from = cursor;
		const narrationFrom = from + Math.round(padBefore[i] * fps);
		out.push({
			id: s.id,
			index: i,
			from,
			durationInFrames,
			narrationFrom,
			narrationFrames: hasNarration ? Math.ceil(audio * fps) : 0,
			narrationFile: hasNarration ? narr!.file : null,
			transitionIn: {type: i === 0 ? 'cut' : scenes[i - 1].transition.type, frames: Math.round(tIn[i] * fps)},
			transitionOut: {type: s.transition.type, frames: Math.round(tOut[i] * fps)},
		});
		cursor = from + durationInFrames - Math.round(tOut[i] * fps);
	}
	const last = out[out.length - 1];
	return {fps, totalFrames: last.from + last.durationInFrames, scenes: out};
}

export function sceneAtFrame(timeline: Timeline, frame: number): SceneTiming {
	let current = timeline.scenes[0];
	for (const s of timeline.scenes) if (frame >= s.from) current = s;
	return current;
}

export const secondsToTimecode = (s: number) => {
	const m = Math.floor(s / 60);
	const sec = s - m * 60;
	return `${m}:${sec.toFixed(2).padStart(5, '0')}`;
};

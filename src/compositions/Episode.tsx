/**
 * The master documentary composition: scenes on a shared timeline with
 * overlapping transitions, narration, ducked music, sound design, subtitles
 * and persistent branding.
 */
import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, interpolate, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CalculateMetadataFunction} from 'remotion';
import type {Episode} from '../schema/episode';
import type {EpisodeProps} from '../lib/types';
import {computeTimeline, type SceneTiming, type Timeline} from '../lib/timeline';
import {buildCaptionPages, PUNCH, punchAmount, punchIntensity, resolveCaptionPosition, scenePunches} from '../lib/captions';
import {useFontsReady} from '../design/fonts';
import {asset, episodeAsset} from '../design/assets';
import {CAMERA_ORIGIN, color, stageFor} from '../design/tokens';
import {easeInOut} from '../design/motion';
import {SceneBackground, Grain, Vignette} from '../components/Background';
import {Captions} from '../components/Captions';
import {brandReveal, CaseFile, ChannelBug, ProgressRuler} from '../components/Brand';
import {VisualRenderer, autoSfx} from '../visuals';
import {enterState, exitState, TransitionOverlay, transitionSfx} from '../transitions';
import {SceneProvider} from './SceneContext';

/**
 * Slow camera drift over the scene, composed with emphasis punch-ins: a brief
 * push (up to +4.5 % × intensity, eased in over 0.18 s, decaying over 0.9 s) at
 * each punch time (seconds from scene start). Total scale is capped at 1.08.
 */
const CameraDrift: React.FC<{
	mode: Episode['scenes'][number]['background']['drift'];
	punches?: number[];
	intensity?: number;
	origin?: string;
	children: React.ReactNode;
}> = ({mode, punches = [], intensity = 0, origin = CAMERA_ORIGIN, children}) => {
	const frame = useCurrentFrame();
	const {durationInFrames, fps} = useVideoConfig();
	const t = interpolate(frame, [0, durationInFrames], [0, 1], {extrapolateRight: 'clamp', easing: easeInOut});
	const drift = mode === 'push' ? 1 + 0.07 * t : mode === 'pull' ? 1.07 - 0.07 * t : mode === 'slow' ? 1 + 0.025 * t : 1;
	const scale = Math.min(PUNCH.maxScale, Math.max(drift, drift * (1 + punchAmount(frame / fps, punches, intensity))));
	const y = mode === 'none' ? 0 : -8 * t;
	return <AbsoluteFill style={{transform: `scale(${scale}) translateY(${y}px)`, transformOrigin: origin}}>{children}</AbsoluteFill>;
};

/** Frames the first scene's visual is advanced by, so its entrance animation has finished at frame 0. */
export const HOT_OPEN_FRAMES = 18;

const SceneLayer: React.FC<{episode: Episode; t: SceneTiming; data: EpisodeProps['data']; punches: number[]}> = ({episode, t, data, punches}) => {
	const frame = useCurrentFrame();
	const scene = episode.scenes[t.index];
	const captionPosition = resolveCaptionPosition(episode, t.index);
	const inP = t.transitionIn.frames > 0 ? frame / t.transitionIn.frames : 1;
	const outStart = t.durationInFrames - t.transitionOut.frames;
	const outP = t.transitionOut.frames > 0 ? (frame - outStart) / t.transitionOut.frames : 0;
	const enter = inP < 1 ? enterState(t.transitionIn.type, inP) : {style: {}};
	const exit = outP > 0 ? exitState(t.transitionOut.type, outP) : {style: {}};
	const style: React.CSSProperties = {
		...enter.style,
		...exit.style,
		transform: [enter.style.transform, exit.style.transform].filter(Boolean).join(' ') || undefined,
		opacity: (enter.style.opacity ?? 1) as number * ((exit.style.opacity ?? 1) as number),
	};
	return (
		<SceneProvider
			value={{
				episode,
				scene,
				index: t.index,
				durationInFrames: t.durationInFrames,
				narrationFrom: t.narrationFrom - t.from,
				narrationFrames: t.narrationFrames,
				stage: stageFor(captionPosition),
				captionPosition,
				data,
			}}
		>
			<AbsoluteFill style={{...style, overflow: 'hidden'}}>
				<SceneBackground cfg={scene.background} seed={scene.id} />
				<CameraDrift
					mode={scene.background.drift}
					punches={punches}
					intensity={punchIntensity(episode, t.index)}
					origin={scene.camera?.focus ? `${scene.camera.focus[0] * 100}% ${scene.camera.focus[1] * 100}%` : CAMERA_ORIGIN}
				>
					{t.index === 0 ? (
						// Hot open: the feed decides on the first frames, so the hook visual starts already drawn.
						<Sequence from={-HOT_OPEN_FRAMES} layout="none">
							<VisualRenderer visual={scene.visual} />
						</Sequence>
					) : (
						<VisualRenderer visual={scene.visual} />
					)}
				</CameraDrift>
				<Vignette strength={scene.background.vignette} />
				{enter.overlay}
			</AbsoluteFill>
		</SceneProvider>
	);
};

/** Music volume with narration ducking and fades. */
const useMusicVolume = (episode: Episode, timeline: Timeline) => {
	const {fps} = timeline;
	// Merge narration ranges separated by short gaps so the music stays ducked instead of pumping.
	const ranges: Array<[number, number]> = [];
	for (const s of timeline.scenes.filter((x) => x.narrationFrames > 0)) {
		const r: [number, number] = [s.narrationFrom, s.narrationFrom + s.narrationFrames];
		const last = ranges[ranges.length - 1];
		if (last && r[0] - last[1] < fps * 1.2) last[1] = r[1];
		else ranges.push(r);
	}
	const {volume, duckTo} = episode.audio.music;
	const ramp = Math.round(fps * 0.35);
	return (f: number) => {
		let duck = 0;
		for (const [a, b] of ranges) {
			if (f >= a - ramp && f <= b + ramp) {
				const k = f < a ? (f - (a - ramp)) / ramp : f > b ? 1 - (f - b) / ramp : 1;
				duck = Math.max(duck, Math.min(1, Math.max(0, k)));
			}
		}
		const fadeIn = Math.min(1, f / (fps * 1.2));
		const fadeOut = Math.min(1, (timeline.totalFrames - f) / (fps * 1.8));
		return (volume - (volume - duckTo) * duck) * fadeIn * Math.max(0, fadeOut);
	};
};

export const EpisodeComposition: React.FC<EpisodeProps> = (props) => {
	const fontsReady = useFontsReady();
	return fontsReady ? <EpisodeInner {...props} /> : <AbsoluteFill style={{background: color.ink}} />;
};

const EpisodeInner: React.FC<EpisodeProps> = (props) => {
	const frame = useCurrentFrame();
	const episode = props.episode as Episode;
	const manifest = props.manifest;
	const timeline = useMemo(() => computeTimeline(episode, manifest), [episode, manifest]);
	const pages = useMemo(() => buildCaptionPages(episode, timeline, manifest), [episode, timeline, manifest]);
	const punches = useMemo(() => timeline.scenes.map((t) => scenePunches(episode, timeline, manifest, t.index)), [episode, timeline, manifest]);
	const musicVolume = useMusicVolume(episode, timeline);
	const {fps} = timeline;

	const lastScene = timeline.scenes[timeline.scenes.length - 1];
	const isEnd = episode.scenes[lastScene.index].visual.type === 'endCard' && frame >= lastScene.from;
	// With revealAfterHook the branding waits until the first narrated scene has been spoken.
	const hook = timeline.scenes.find((s) => s.narrationFrames > 0);
	const revealAfter = episode.branding.revealAfterHook && hook ? (hook.narrationFrom + hook.narrationFrames) / fps : null;
	const brandO = brandReveal(frame, fps, revealAfter) * (isEnd ? interpolate(frame - lastScene.from, [0, 10], [1, 0], {extrapolateRight: 'clamp'}) : 1);
	const sfxVol = episode.audio.sfx.volume;

	// Active overlays for flash/shutter/dip transitions.
	const overlays = timeline.scenes.slice(1).map((t) => {
		const p = t.transitionIn.frames > 0 ? (frame - t.from) / t.transitionIn.frames : -1;
		return p > 0 && p < 1 ? <TransitionOverlay key={`ov-${t.id}`} type={t.transitionIn.type} p={p} /> : null;
	});

	return (
		<AbsoluteFill style={{background: color.ink}}>
			{timeline.scenes.map((t) => (
				<Sequence key={t.id} from={t.from} durationInFrames={t.durationInFrames} name={`${t.index + 1}. ${t.id}`}>
					<SceneLayer episode={episode} t={t} data={props.data} punches={punches[t.index]} />
				</Sequence>
			))}
			{overlays}
			<Grain amount={0.5} />
			{episode.branding.showBug ? <ChannelBug opacity={brandO * 0.92} /> : null}
			{episode.branding.showCaseFile ? <CaseFile caseNumber={episode.caseNumber} period={episode.meta.period} opacity={brandO * 0.9} /> : null}
			{episode.branding.showProgress ? (
				<ProgressRuler progress={frame / timeline.totalFrames} marks={timeline.scenes.slice(1).map((s) => s.from / timeline.totalFrames)} opacity={brandO * 0.8} />
			) : null}
			<Captions pages={pages} cfg={episode.captions} />

			{props.mute ? null : (
				<>
					{timeline.scenes.map((t) =>
						t.narrationFile ? (
							<Sequence key={`vo-${t.id}`} from={t.narrationFrom} durationInFrames={t.narrationFrames + 2} name={`VO ${t.id}`}>
								<Audio src={episodeAsset(episode.id, t.narrationFile)} volume={episode.audio.narrationVolume} />
							</Sequence>
						) : null,
					)}
					{episode.audio.music.track ? (
						<Audio src={asset(`audio/music/${episode.audio.music.track}.wav`)} loop volume={musicVolume} name="Music" />
					) : null}
					{episode.audio.sfx.enabled
						? timeline.scenes.flatMap((t) => {
								const scene = episode.scenes[t.index];
								const cues = scene.sfx ?? autoSfx(scene.visual, t.durationInFrames / fps);
								const out: React.ReactNode[] = cues.map((c, i) => (
									<Sequence key={`sfx-${t.id}-${i}`} from={t.from + Math.round(c.at * fps)} durationInFrames={fps * 4} name={`SFX ${c.name}`}>
										<Audio src={asset(`audio/sfx/${c.name}.wav`)} volume={c.volume * sfxVol} />
									</Sequence>
								));
								const tr = transitionSfx(t.transitionIn.type);
								if (t.index > 0 && tr) {
									out.push(
										<Sequence key={`tr-${t.id}`} from={Math.max(0, t.from - Math.round(fps * 0.12))} durationInFrames={fps * 2} name={`SFX ${tr}`}>
											<Audio src={asset(`audio/sfx/${tr}.wav`)} volume={0.7 * sfxVol} />
										</Sequence>,
									);
								}
								return out;
							})
						: null}
				</>
			)}
		</AbsoluteFill>
	);
};

export const calculateEpisodeMetadata: CalculateMetadataFunction<EpisodeProps> = ({props}) => {
	const episode = props.episode as Episode;
	const timeline = computeTimeline(episode, props.manifest);
	return {
		durationInFrames: timeline.totalFrames,
		fps: episode.format.fps,
		width: episode.format.width,
		height: episode.format.height,
	};
};

/** ffmpeg / ffprobe helpers. */
import {spawn, spawnSync} from 'node:child_process';
import {PipelineError} from './log';

export interface ProbeStream {
	codec_type: string;
	codec_name: string;
	profile?: string;
	width?: number;
	height?: number;
	r_frame_rate?: string;
	avg_frame_rate?: string;
	pix_fmt?: string;
	sample_rate?: string;
	channels?: number;
	duration?: string;
	nb_frames?: string;
	bit_rate?: string;
	color_space?: string;
}

export interface Probe {
	streams: ProbeStream[];
	format: {duration: string; size: string; bit_rate: string; format_name: string};
}

export const hasBinary = (bin: string) => spawnSync(bin, ['-version'], {encoding: 'utf8'}).status === 0;

export const probe = (file: string): Probe => {
	const r = spawnSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', file], {encoding: 'utf8'});
	if (r.status !== 0) throw new PipelineError(`ffprobe failed on ${file}`, [r.stderr]);
	return JSON.parse(r.stdout) as Probe;
};

export const ffmpeg = (args: string[], onStderr?: (s: string) => void): Promise<string> =>
	new Promise((resolve, reject) => {
		const child = spawn('ffmpeg', ['-hide_banner', ...args]);
		let err = '';
		child.stderr.on('data', (d: Buffer) => {
			const s = d.toString();
			err += s;
			onStderr?.(s);
		});
		child.on('error', (e) => reject(new PipelineError(`ffmpeg could not start: ${e.message}`)));
		child.on('close', (code) => (code === 0 ? resolve(err) : reject(new PipelineError('ffmpeg failed', err.split('\n').slice(-10)))));
	});

/** Two-pass EBU R128 loudness normalisation; video is stream-copied. */
export const normalizeLoudness = async (input: string, output: string, target: number, truePeak = -1.5) => {
	const pass1 = await ffmpeg(['-i', input, '-af', `loudnorm=I=${target}:TP=${truePeak}:LRA=11:print_format=json`, '-f', 'null', '-']);
	const json = pass1.slice(pass1.lastIndexOf('{'), pass1.lastIndexOf('}') + 1);
	const m = JSON.parse(json) as Record<string, string>;
	const filter = `loudnorm=I=${target}:TP=${truePeak}:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=json`;
	const pass2 = await ffmpeg(['-y', '-i', input, '-c:v', 'copy', '-af', filter, '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', output]);
	const j2 = JSON.parse(pass2.slice(pass2.lastIndexOf('{'), pass2.lastIndexOf('}') + 1)) as Record<string, string>;
	return {before: {integrated: Number(m.input_i), truePeak: Number(m.input_tp), lra: Number(m.input_lra)}, after: {integrated: Number(j2.output_i), truePeak: Number(j2.output_tp), lra: Number(j2.output_lra)}};
};

/** Measure integrated loudness and true peak with ebur128. */
export const measureLoudness = async (file: string) => {
	const out = await ffmpeg(['-nostats', '-i', file, '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-']);
	const summary = out.slice(out.lastIndexOf('Summary:'));
	const I = /I:\s+(-?[\d.]+) LUFS/.exec(summary);
	const TP = /Peak:\s+(-?[\d.]+) dBFS/.exec(summary);
	const LRA = /LRA:\s+(-?[\d.]+) LU/.exec(summary);
	return {integrated: I ? Number(I[1]) : NaN, truePeak: TP ? Number(TP[1]) : NaN, lra: LRA ? Number(LRA[1]) : NaN};
};

export const detect = async (file: string) => {
	const out = await ffmpeg(['-nostats', '-i', file, '-vf', 'blackdetect=d=0.4:pix_th=0.06,freezedetect=n=0.0008:d=2.5', '-af', 'silencedetect=n=-50dB:d=2.5', '-f', 'null', '-']);
	const black = [...out.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => ({start: Number(m[1]), end: Number(m[2])}));
	const freezeStarts = [...out.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => Number(m[1]));
	const freezeEnds = [...out.matchAll(/freeze_end: ([\d.]+)/g)].map((m) => Number(m[1]));
	const silenceStarts = [...out.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Number(m[1]));
	const silenceEnds = [...out.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
	return {
		black,
		freezes: freezeStarts.map((s, i) => ({start: s, end: freezeEnds[i] ?? NaN})),
		silences: silenceStarts.map((s, i) => ({start: s, end: silenceEnds[i] ?? NaN})),
	};
};

export const decodeErrors = async (file: string): Promise<string[]> => {
	const out = await ffmpeg(['-v', 'error', '-i', file, '-f', 'null', '-']).catch((e: PipelineError) => e.details.join('\n'));
	return out
		.split('\n')
		.map((l) => l.trim())
		.filter(Boolean);
};

export const extractFrame = (file: string, seconds: number, out: string, width = 540) =>
	ffmpeg(['-y', '-v', 'error', '-ss', seconds.toFixed(3), '-i', file, '-frames:v', '1', '-vf', `scale=${width}:-2`, '-q:v', '3', out]);

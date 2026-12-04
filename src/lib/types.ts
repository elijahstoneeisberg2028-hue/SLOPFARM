/** Shared runtime types between the Node pipeline and the Remotion compositions. */

export type Emphasis = 'gold' | 'crimson' | null;

/** One displayed word with its timing, relative to the start of the scene's narration audio (seconds). */
export interface WordTiming {
	text: string;
	start: number;
	end: number;
	charStart: number;
	charEnd: number;
	emphasis?: Emphasis;
}

export interface NarrationScene {
	id: string;
	/** Path relative to the episode folder (e.g. "audio/narration/cold-open.wav"), or null for silent scenes. */
	file: string | null;
	duration: number;
	hash: string;
	source: 'chatterbox' | 'kokoro' | 'import' | 'silent';
	text: string;
	words: WordTiming[];
	/** model = reported by the voice model; aligned = forced alignment to the audio; estimated = energy heuristic. */
	timing: 'model' | 'aligned' | 'estimated' | 'none';
	/** Speech-recognition check of each generated sentence (studio engine). */
	verification?: Array<{text: string; cer: number | null; attempts: number | null}>;
	/** Hash of the text-to-speech rules (numbers, abbreviations, sentences) used; a mismatch makes `narrate` re-voice the scene. */
	textRules?: string;
}

export interface NarrationManifest {
	version: 1;
	episodeId: string;
	engine?: string;
	voice: string;
	speed: number;
	generatedAt: string;
	scenes: NarrationScene[];
}

export interface CaptionWord {
	text: string;
	start: number;
	end: number;
	emphasis: Emphasis;
}

export interface CaptionPage {
	sceneId: string;
	start: number;
	end: number;
	position: 'top' | 'middle' | 'lower';
	words: CaptionWord[];
}

export type DataTable = Record<string, Array<{x: string | number; y: number}>>;

/** Everything the Episode composition needs, serialisable as input props. */
export interface EpisodeProps {
	episode: unknown; // validated Episode (typed as unknown to keep props JSON-friendly)
	manifest: NarrationManifest | null;
	data: DataTable;
	assetBase?: string;
	/** Render without audio (fast previews). */
	mute?: boolean;
	[key: string]: unknown;
}

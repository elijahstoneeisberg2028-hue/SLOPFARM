/**
 * INTERESTING TRADES — design tokens.
 * A restrained archival palette: charcoal and ink grounds, cream type,
 * muted gold for structure and emphasis, crimson reserved for loss and alarm.
 */
import type {Accent} from '../schema/episode';

export const color = {
	ink: '#0A0A0B',
	charcoal: '#121214',
	graphite: '#1B1B1E',
	slate: '#26262B',
	rule: 'rgba(239, 230, 210, 0.14)',
	ruleStrong: 'rgba(239, 230, 210, 0.32)',
	cream: '#EFE6D2',
	creamDim: 'rgba(239, 230, 210, 0.62)',
	muted: '#8F897D',
	paper: '#E6D9BC',
	paperShade: '#C9B993',
	paperInk: '#1E1A14',
	gold: '#C4A25C',
	goldBright: '#DDBF7A',
	goldDeep: '#7A6332',
	crimson: '#B0242C',
	crimsonBright: '#DA3A41',
	crimsonDeep: '#5E1216',
} as const;

export const accentColor = (a: Accent | undefined, fallback: string = color.cream): string => {
	switch (a) {
		case 'gold':
			return color.goldBright;
		case 'crimson':
			return color.crimsonBright;
		case 'muted':
			return color.muted;
		case 'cream':
			return color.cream;
		default:
			return fallback;
	}
};

export const font = {
	serif: '"Newsreader", "Georgia", serif',
	sans: '"Archivo", "Helvetica Neue", Arial, sans-serif',
	mono: '"IBM Plex Mono", "Menlo", monospace',
} as const;

/** Label style: condensed, tracked capitals. */
export const label = (size = 26, c: string = color.gold): React.CSSProperties => ({
	fontFamily: font.sans,
	fontSize: size,
	fontWeight: 650,
	fontStretch: '78%',
	letterSpacing: '0.22em',
	textTransform: 'uppercase',
	color: c,
});

/** Canvas geometry for 1080×1920 vertical video. YouTube Shorts overlays UI on the right edge and the bottom ~22%. */
export const SAFE = {
	left: 84,
	right: 960, // keep clear of the Shorts action column
	top: 190,
	bottom: 1540,
} as const;

/** Stage (main visual area) depending on where subtitles sit. */
export const stageFor = (captions: 'top' | 'middle' | 'lower' | 'hidden') => {
	switch (captions) {
		case 'top':
			return {top: 520, bottom: 1500};
		case 'middle':
			return {top: 240, bottom: 1500};
		case 'hidden':
			return {top: 260, bottom: 1500};
		default:
			return {top: 250, bottom: 1150};
	}
};

export const CAPTION_Y = {top: 380, middle: 960, lower: 1335} as const;

export const ease = {
	/** Documentary entrance: quick start, long settle. */
	out: [0.16, 1, 0.3, 1] as const,
	inOut: [0.65, 0, 0.35, 1] as const,
	in: [0.55, 0, 1, 0.45] as const,
};

/** Default camera origin for drift and emphasis punch-ins (scene.camera.focus overrides it). */
export const CAMERA_ORIGIN = '50% 42%';

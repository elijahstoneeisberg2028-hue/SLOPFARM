import {staticFile} from 'remotion';

declare global {
	interface Window {
		__IT_ASSET_BASE__?: string;
	}
}

/**
 * Resolve a file in the public directory. In the dashboard preview the
 * server publishes the same tree under a base URL, set on window.
 */
export const asset = (path: string): string => {
	const clean = path.replace(/^\/+/, '');
	if (typeof window !== 'undefined' && window.__IT_ASSET_BASE__) return window.__IT_ASSET_BASE__ + clean;
	return staticFile(clean);
};

/** Resolve a file inside an episode folder (audio, images, data). */
export const episodeAsset = (episodeId: string, rel: string) => asset(`episodes/${episodeId}/${rel.replace(/^\/+/, '')}`);

import {useEffect, useState} from 'react';
import {continueRender, delayRender} from 'remotion';
import {asset} from './assets';

const FACES: Array<{family: string; file: string; descriptors: FontFaceDescriptors}> = [
	{family: 'Newsreader', file: 'fonts/Newsreader-Variable.woff2', descriptors: {weight: '200 800', style: 'normal'}},
	{family: 'Newsreader', file: 'fonts/Newsreader-Variable-Italic.woff2', descriptors: {weight: '200 800', style: 'italic'}},
	{family: 'Archivo', file: 'fonts/Archivo-Variable.woff2', descriptors: {weight: '100 900', stretch: '62% 125%', style: 'normal'}},
	{family: 'IBM Plex Mono', file: 'fonts/ibm-plex-mono-latin-400-normal.woff2', descriptors: {weight: '400'}},
	{family: 'IBM Plex Mono', file: 'fonts/ibm-plex-mono-latin-500-normal.woff2', descriptors: {weight: '500'}},
	{family: 'IBM Plex Mono', file: 'fonts/ibm-plex-mono-latin-600-normal.woff2', descriptors: {weight: '600'}},
];

let loaded = false;
let ready = false;
const listeners = new Set<() => void>();

/** Load the brand fonts once, blocking the first frame until they are ready. */
export const ensureFonts = () => {
	if (loaded || typeof document === 'undefined') return;
	loaded = true;
	const handle = delayRender('Loading brand fonts');
	Promise.all(
		FACES.map((f) => {
			const face = new FontFace(f.family, `url(${asset(f.file)}) format('woff2')`, f.descriptors);
			return face.load().then((ff) => {
				document.fonts.add(ff);
			});
		}),
	)
		.then(() => {
			ready = true;
			listeners.forEach((l) => l());
			continueRender(handle);
		})
		.catch((err) => {
			console.error('[QC:font] failed to load fonts', err);
			ready = true;
			listeners.forEach((l) => l());
			continueRender(handle);
		});
};

/** True once brand fonts are loaded. Compositions render nothing before that, so text measurement is exact. */
export const useFontsReady = (): boolean => {
	ensureFonts();
	const [ok, setOk] = useState(ready);
	// Hold the frame until React has committed the fonts-ready render.
	const [commit] = useState(() => (ready ? null : delayRender('Committing font-ready render')));
	useEffect(() => {
		if (ok && commit !== null) continueRender(commit);
	}, [ok, commit]);
	useEffect(() => {
		if (ready) {
			setOk(true);
			return;
		}
		const l = () => setOk(true);
		listeners.add(l);
		return () => {
			listeners.delete(l);
		};
	}, []);
	return ok;
};

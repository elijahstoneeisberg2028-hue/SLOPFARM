/**
 * SoundMap (49–51): which sound goes with which hit, so impacts always sound like what they are.
 * The wavs live in public/audio/comedy (made by tools/sfx/make_sfx.py, no downloads).
 *
 *   hitSound('glass')                    → {name: 'glass', vol: 0.8}
 *   <HitSounds hits={[{at: 40, mat: 'wood'}]}/>   plays them inside a composition (preview / showcase)
 *   sfxRow('glass', 'scene', 'word')     → a script.json "sfx" row for build_comedy.py episodes
 *   AMBIENCE.city                        → the "ambience" entry for script.json (city bed under the music)
 */
import React from 'react';
import {Audio, Sequence} from 'remotion';
import {asset} from '../../../design/assets';

export type HitMat = 'glass' | 'wood' | 'metal' | 'coin' | 'coins' | 'car' | 'body' | 'water' | 'paper' | 'domino' | 'boom' | 'pop' | 'dog' | 'birds' | 'horn';
const MAP: Record<HitMat, {name: string; vol: number}> = {
	glass: {name: 'glass', vol: 0.8},
	wood: {name: 'woodhit', vol: 0.8},
	metal: {name: 'metalhit', vol: 0.6},
	coin: {name: 'coinhit', vol: 0.5},
	coins: {name: 'coinpour', vol: 0.6},
	car: {name: 'carcrash', vol: 0.85},
	body: {name: 'cartoonfall', vol: 0.7},
	water: {name: 'splash', vol: 0.7},
	paper: {name: 'swish', vol: 0.4},
	domino: {name: 'dominoes', vol: 0.7},
	boom: {name: 'boom', vol: 0.8},
	pop: {name: 'pop', vol: 0.5},
	dog: {name: 'bark', vol: 0.7},
	birds: {name: 'pigeons', vol: 0.6},
	horn: {name: 'honk', vol: 0.55},
};
/** The sound for a hit; louder for harder hits (speed in m/s, 0..1 boost). */
export const hitSound = (mat: HitMat, speed = 3) => {
	const m = MAP[mat];
	return {name: m.name, vol: Math.min(1, m.vol * (0.7 + Math.min(1, speed / 8) * 0.5))};
};
/** A row for script.json "sfx": [name, scene, word, offset_s, volume]. */
export const sfxRow = (mat: HitMat, scene: string, word: string | null, offset = 0, speed = 3): [string, string, string | null, number, number] => {
	const s = hitSound(mat, speed);
	return [s.name, scene, word, offset, Math.round(s.vol * 100) / 100];
};
/** Ambience beds for script.json "ambience" (they duck under the voice and stop/return with the music). */
export const AMBIENCE = {
	city: [['cityamb', 0.12]] as Array<[string, number]>,
	rain: [['cityamb', 0.08], ['rain', 0.1]] as Array<[string, number]>,
	windy: [['cityamb', 0.08], ['wind', 0.1]] as Array<[string, number]>,
};

/** A hit by material, or any wav in public/audio/comedy by name. */
export type Hit = {at: number; mat?: HitMat; speed?: number; name?: string; vol?: number};
/** Play hit sounds at frames (for test scenes and showcases; real episodes mix sfx in build_comedy.py). */
export const HitSounds: React.FC<{hits: Hit[]; offset?: number}> = ({hits, offset = 0}) => (
	<>
		{hits.map((h, i) => {
			const s = h.mat ? hitSound(h.mat, h.speed) : {name: h.name ?? 'pop', vol: 0.6};
			const vol = h.vol ?? s.vol;
			return (
				<Sequence key={i} from={Math.max(0, h.at + offset)} layout="none">
					<Audio src={asset(`audio/comedy/${s.name}.wav`)} volume={vol} />
				</Sequence>
			);
		})}
	</>
);
/** A looping ambience bed for test scenes. */
export const AmbienceBed: React.FC<{name?: string; volume?: number}> = ({name = 'cityamb', volume = 0.15}) => <Audio src={asset(`audio/comedy/${name}.wav`)} volume={volume} loop />;

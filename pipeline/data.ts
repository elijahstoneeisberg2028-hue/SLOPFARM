/** Load CSV data referenced by chart visuals into the composition's data table. */
import fs from 'node:fs';
import path from 'node:path';
import type {Episode} from '../src/schema/episode';
import type {DataTable} from '../src/lib/types';
import {episodePaths} from './paths';

const splitCsvLine = (line: string): string[] => {
	const out: string[] = [];
	let cur = '';
	let q = false;
	for (let i = 0; i < line.length; i++) {
		const ch = line[i];
		if (q) {
			if (ch === '"' && line[i + 1] === '"') {
				cur += '"';
				i++;
			} else if (ch === '"') q = false;
			else cur += ch;
		} else if (ch === '"') q = true;
		else if (ch === ',') {
			out.push(cur);
			cur = '';
		} else cur += ch;
	}
	out.push(cur);
	return out.map((s) => s.trim());
};

export const loadCsv = (file: string, xCol: string, yCol: string): Array<{x: string | number; y: number}> => {
	const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
	if (!lines.length) throw new Error(`${path.basename(file)} is empty.`);
	const header = splitCsvLine(lines[0]);
	const xi = header.indexOf(xCol);
	const yi = header.indexOf(yCol);
	if (xi < 0 || yi < 0) throw new Error(`${path.basename(file)} has no column "${xi < 0 ? xCol : yCol}" (columns: ${header.join(', ')}).`);
	const rows: Array<{x: string | number; y: number}> = [];
	for (const l of lines.slice(1)) {
		const cells = splitCsvLine(l);
		const yRaw = cells[yi];
		if (yRaw === undefined || yRaw === '' || yRaw === '.') continue; // FRED marks holidays with "" or "."
		const y = Number(yRaw.replace(/,/g, ''));
		if (!Number.isFinite(y)) continue;
		const xr = cells[xi];
		rows.push({x: /^-?\d+(\.\d+)?$/.test(xr) ? Number(xr) : xr, y});
	}
	return rows;
};

export const loadEpisodeData = (ep: Episode): DataTable => {
	const p = episodePaths(ep.id);
	const table: DataTable = {};
	for (const s of ep.scenes) {
		const v = s.visual;
		if (v.type === 'lineChart' && v.data && !table[v.data.file]) {
			const fp = path.join(p.dir, v.data.file);
			if (fs.existsSync(fp)) table[v.data.file] = loadCsv(fp, v.data.x, v.data.y);
		}
	}
	return table;
};

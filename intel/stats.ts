/**
 * Small, deterministic statistics toolkit for channel analytics (isomorphic: no Node imports).
 *
 * Everything here is written for tiny samples (a channel has tens of episodes, not thousands):
 *  - sample standard deviation (n − 1),
 *  - quantiles by linear interpolation (Hyndman–Fan type 7, as in R / NumPy defaults),
 *  - a seeded PRNG (mulberry32) so bootstrap intervals are reproducible for the same data,
 *  - percentile bootstrap intervals (default 90 %, 2000 resamples),
 *  - Welch's unequal-variance t interval with a series approximation of the t quantile,
 *  - Pearson and Spearman correlation (average ranks for ties),
 *  - empirical-Bayes shrinkage of group means toward the grand mean.
 */

/** Finite numbers only. */
export const finite = (xs: ReadonlyArray<number | null | undefined>): number[] => xs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x));

/** Arithmetic mean; NaN for an empty array. */
export function mean(xs: ReadonlyArray<number>): number {
	if (!xs.length) return NaN;
	let s = 0;
	for (const x of xs) s += x;
	return s / xs.length;
}

/** Sample variance (n − 1 denominator); NaN below n = 2. */
export function variance(xs: ReadonlyArray<number>): number {
	if (xs.length < 2) return NaN;
	const m = mean(xs);
	let s = 0;
	for (const x of xs) s += (x - m) ** 2;
	return s / (xs.length - 1);
}

/** Sample standard deviation (n − 1 denominator); NaN below n = 2. */
export function sd(xs: ReadonlyArray<number>): number {
	return Math.sqrt(variance(xs));
}

/** Quantile q ∈ [0, 1] by linear interpolation between order statistics (type 7). NaN for an empty array. */
export function quantile(xs: ReadonlyArray<number>, q: number): number {
	if (!xs.length) return NaN;
	const s = [...xs].sort((a, b) => a - b);
	const h = (s.length - 1) * Math.min(1, Math.max(0, q));
	const lo = Math.floor(h);
	const hi = Math.ceil(h);
	return s[lo] + (h - lo) * (s[hi] - s[lo]);
}

/** Median (quantile 0.5). */
export const median = (xs: ReadonlyArray<number>): number => quantile(xs, 0.5);

/** 32-bit FNV-1a hash of a string — used to seed the PRNG from the data itself. */
export function hashString(s: string): number {
	let h = 0x811c9dc5;
	for (let i = 0; i < s.length; i++) {
		h ^= s.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return h >>> 0;
}

/** Seed derived from numeric data (same data → same seed → same bootstrap interval). */
export const seedFrom = (...groups: ReadonlyArray<ReadonlyArray<number>>): number => hashString(groups.map((g) => g.map((x) => x.toPrecision(12)).join(',')).join('|'));

/** mulberry32: tiny, fast, deterministic PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export interface BootstrapOptions {
	/** Two-sided coverage, default 0.9. */
	level?: number;
	/** Resamples, default 2000. */
	resamples?: number;
	/** PRNG seed; default derived from the data. */
	seed?: number;
}

const resample = (xs: ReadonlyArray<number>, rnd: () => number): number[] => {
	const out = new Array<number>(xs.length);
	for (let i = 0; i < xs.length; i++) out[i] = xs[Math.floor(rnd() * xs.length)];
	return out;
};

/** Percentile bootstrap interval for the mean. null below n = 2. */
export function bootstrapMeanCI(xs: ReadonlyArray<number>, opts: BootstrapOptions = {}): [number, number] | null {
	if (xs.length < 2) return null;
	const level = opts.level ?? 0.9;
	const B = opts.resamples ?? 2000;
	const rnd = mulberry32(opts.seed ?? seedFrom(xs));
	const stats: number[] = [];
	for (let b = 0; b < B; b++) stats.push(mean(resample(xs, rnd)));
	return [quantile(stats, (1 - level) / 2), quantile(stats, 1 - (1 - level) / 2)];
}

/** Percentile bootstrap interval for mean(b) − mean(a) (arms resampled independently). null when either arm has n < 2. */
export function bootstrapDiffCI(a: ReadonlyArray<number>, b: ReadonlyArray<number>, opts: BootstrapOptions = {}): [number, number] | null {
	if (a.length < 2 || b.length < 2) return null;
	const level = opts.level ?? 0.9;
	const B = opts.resamples ?? 2000;
	const rnd = mulberry32(opts.seed ?? seedFrom(a, b));
	const stats: number[] = [];
	for (let i = 0; i < B; i++) stats.push(mean(resample(b, rnd)) - mean(resample(a, rnd)));
	return [quantile(stats, (1 - level) / 2), quantile(stats, 1 - (1 - level) / 2)];
}

/** Standard-normal quantile (Acklam's rational approximation, |error| < 1.2e-9). */
export function normalQuantile(p: number): number {
	if (p <= 0) return -Infinity;
	if (p >= 1) return Infinity;
	const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
	const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
	const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
	const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
	const pl = 0.02425;
	if (p < pl) {
		const q = Math.sqrt(-2 * Math.log(p));
		return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
	}
	if (p > 1 - pl) return -normalQuantile(1 - p);
	const q = p - 0.5;
	const r = q * q;
	return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/**
 * Student-t quantile via the Cornish–Fisher expansion around the normal quantile.
 * Accurate to about 1 % for df ≥ 3; for df < 3 the exact closed forms are used.
 */
export function tQuantile(p: number, df: number): number {
	if (!Number.isFinite(df) || df > 1e6) return normalQuantile(p);
	if (df <= 1) return Math.tan(Math.PI * (p - 0.5));
	if (df <= 2) {
		const a = 4 * p * (1 - p);
		return (2 * p - 1) * Math.sqrt(2 / a);
	}
	const z = normalQuantile(p);
	const z3 = z ** 3;
	const z5 = z ** 5;
	const z7 = z ** 7;
	const z9 = z ** 9;
	return (
		z +
		(z3 + z) / (4 * df) +
		(5 * z5 + 16 * z3 + 3 * z) / (96 * df ** 2) +
		(3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * df ** 3) +
		(79 * z9 + 776 * z7 + 1482 * z5 - 1920 * z3 - 945 * z) / (92160 * df ** 4)
	);
}

export interface WelchResult {
	/** mean(b) − mean(a). */
	diff: number;
	se: number;
	/** Welch–Satterthwaite degrees of freedom. */
	df: number;
	t: number;
	ci: [number, number];
}

/** Welch's unequal-variance t interval for mean(b) − mean(a). null when either arm has n < 2. */
export function welch(a: ReadonlyArray<number>, b: ReadonlyArray<number>, level = 0.9): WelchResult | null {
	if (a.length < 2 || b.length < 2) return null;
	const va = variance(a) / a.length;
	const vb = variance(b) / b.length;
	const diff = mean(b) - mean(a);
	const se = Math.sqrt(va + vb);
	if (se === 0) return {diff, se: 0, df: a.length + b.length - 2, t: diff === 0 ? 0 : Infinity, ci: [diff, diff]};
	const df = (va + vb) ** 2 / (va ** 2 / (a.length - 1) + vb ** 2 / (b.length - 1));
	const tc = tQuantile(1 - (1 - level) / 2, df);
	return {diff, se, df, t: diff / se, ci: [diff - tc * se, diff + tc * se]};
}

/** Average ranks (1-based), ties share the mean rank. */
export function ranks(xs: ReadonlyArray<number>): number[] {
	const idx = xs.map((x, i) => [x, i] as const).sort((p, q) => p[0] - q[0]);
	const out = new Array<number>(xs.length);
	for (let i = 0; i < idx.length; ) {
		let j = i;
		while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
		const r = (i + j) / 2 + 1;
		for (let k = i; k <= j; k++) out[idx[k][1]] = r;
		i = j + 1;
	}
	return out;
}

export interface Correlation {
	r: number;
	n: number;
}

/** Pearson correlation of paired values; null when n < 3 or either side has zero variance. */
export function pearson(x: ReadonlyArray<number>, y: ReadonlyArray<number>): Correlation | null {
	const n = Math.min(x.length, y.length);
	if (n < 3) return null;
	const mx = mean(x.slice(0, n));
	const my = mean(y.slice(0, n));
	let sxy = 0;
	let sxx = 0;
	let syy = 0;
	for (let i = 0; i < n; i++) {
		sxy += (x[i] - mx) * (y[i] - my);
		sxx += (x[i] - mx) ** 2;
		syy += (y[i] - my) ** 2;
	}
	if (sxx === 0 || syy === 0) return null;
	return {r: sxy / Math.sqrt(sxx * syy), n};
}

/** Spearman rank correlation (Pearson on average ranks); null when n < 3 or a side is constant. */
export function spearman(x: ReadonlyArray<number>, y: ReadonlyArray<number>): Correlation | null {
	const n = Math.min(x.length, y.length);
	if (n < 3) return null;
	return pearson(ranks(x.slice(0, n)), ranks(y.slice(0, n)));
}

/** Percentile bootstrap interval for a correlation (pairs resampled together). null when n < 4. */
export function bootstrapCorrelationCI(x: ReadonlyArray<number>, y: ReadonlyArray<number>, method: 'pearson' | 'spearman' = 'spearman', opts: BootstrapOptions = {}): [number, number] | null {
	const n = Math.min(x.length, y.length);
	if (n < 4) return null;
	const level = opts.level ?? 0.9;
	const B = opts.resamples ?? 2000;
	const rnd = mulberry32(opts.seed ?? seedFrom(x, y));
	const f = method === 'pearson' ? pearson : spearman;
	const stats: number[] = [];
	for (let b = 0; b < B; b++) {
		const xs: number[] = [];
		const ys: number[] = [];
		for (let i = 0; i < n; i++) {
			const k = Math.floor(rnd() * n);
			xs.push(x[k]);
			ys.push(y[k]);
		}
		const c = f(xs, ys);
		if (c) stats.push(c.r);
	}
	if (stats.length < B / 2) return null;
	return [quantile(stats, (1 - level) / 2), quantile(stats, 1 - (1 - level) / 2)];
}

export interface ShrunkGroup {
	label: string;
	n: number;
	mean: number;
	/** Posterior (shrunk) mean. */
	shrunk: number;
	/** Weight on the group's own mean, 0..1 (1 = no shrinkage). */
	weight: number;
}

/**
 * Empirical-Bayes (normal–normal) shrinkage of group means toward the grand mean.
 * σ² = pooled within-group variance; τ² = max(0, variance of group means − mean(σ²/nᵢ)) (method of moments);
 * shrunk = w·meanᵢ + (1 − w)·grand with w = τ² / (τ² + σ²/nᵢ). Small groups move most.
 * With fewer than 2 groups, or no within-group variance, the means are returned unchanged.
 */
export function shrinkGroups(groups: ReadonlyArray<{label: string; values: ReadonlyArray<number>}>): {grand: number; tau2: number; sigma2: number; groups: ShrunkGroup[]} {
	const all = groups.flatMap((g) => [...g.values]);
	const grand = mean(all);
	const base = groups.map((g) => ({label: g.label, n: g.values.length, mean: mean(g.values)}));
	let ssw = 0;
	let dfw = 0;
	for (const g of groups) {
		if (g.values.length < 2) continue;
		ssw += variance(g.values) * (g.values.length - 1);
		dfw += g.values.length - 1;
	}
	const sigma2 = dfw > 0 ? ssw / dfw : NaN;
	if (groups.length < 2 || !Number.isFinite(sigma2) || sigma2 === 0) return {grand, tau2: NaN, sigma2, groups: base.map((g) => ({...g, shrunk: g.mean, weight: 1}))};
	const means = base.map((g) => g.mean);
	const tau2 = Math.max(0, variance(means) - mean(base.map((g) => sigma2 / g.n)));
	return {
		grand,
		tau2,
		sigma2,
		groups: base.map((g) => {
			const w = tau2 / (tau2 + sigma2 / g.n);
			return {...g, weight: w, shrunk: w * g.mean + (1 - w) * grand};
		}),
	};
}

/** true when two intervals overlap (touching counts as overlap). */
export const overlaps = (a: [number, number] | null, b: [number, number] | null): boolean => !a || !b || (a[0] <= b[1] && b[0] <= a[1]);

/** Round for display. */
export const round = (x: number, digits = 2): number => (Number.isFinite(x) ? Math.round(x * 10 ** digits) / 10 ** digits : x);

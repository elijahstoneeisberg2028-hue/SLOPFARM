import fs from 'node:fs';
import path from 'node:path';

/**
 * Pick a headless Chromium. Order: IT_BROWSER env var, a Playwright-installed
 * chrome-headless-shell, otherwise let Remotion download its own (default on
 * a normal workstation).
 */
export const findBrowser = (): string | null => {
	if (process.env.IT_BROWSER && fs.existsSync(process.env.IT_BROWSER)) return process.env.IT_BROWSER;
	const roots = ['/opt/pw-browsers', path.join(process.env.HOME ?? '', '.cache', 'ms-playwright')];
	for (const r of roots) {
		if (!fs.existsSync(r)) continue;
		for (const d of fs.readdirSync(r).sort().reverse()) {
			if (!d.startsWith('chromium_headless_shell')) continue;
			const p = path.join(r, d, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
			if (fs.existsSync(p)) return p;
		}
	}
	return null;
};

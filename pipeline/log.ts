const tty = process.stdout.isTTY;
const c = (code: number) => (s: string) => (tty ? `\x1b[${code}m${s}\x1b[0m` : s);

export const style = {
	dim: c(2),
	bold: c(1),
	red: c(31),
	green: c(32),
	yellow: c(33),
	blue: c(34),
	gold: c(33),
	cyan: c(36),
};

export type LogSink = (line: string) => void;
let sink: LogSink | null = null;
/** The dashboard installs a sink to stream pipeline logs to the browser. */
export const setLogSink = (s: LogSink | null) => {
	sink = s;
};

const emit = (line: string) => {
	console.log(line);
	sink?.(line.replace(/\x1b\[[0-9;]*m/g, ''));
};

export const log = {
	step: (msg: string) => emit(`${style.gold('▸')} ${style.bold(msg)}`),
	info: (msg: string) => emit(`  ${msg}`),
	ok: (msg: string) => emit(`  ${style.green('✓')} ${msg}`),
	warn: (msg: string) => emit(`  ${style.yellow('!')} ${msg}`),
	error: (msg: string) => emit(`  ${style.red('✗')} ${msg}`),
	raw: emit,
};

export class PipelineError extends Error {
	constructor(
		message: string,
		public details: string[] = [],
	) {
		super(message);
	}
}

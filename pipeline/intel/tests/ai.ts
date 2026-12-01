/**
 * Suite "ai": provider status, JSON schema conversion, manual briefs and the
 * Claude API path (pipeline/intel/ai.ts) against a LOCAL MOCK server
 * (node:http via ANTHROPIC_BASE_URL). Never calls the real API.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type {AddressInfo} from 'node:net';
import {z} from 'zod';
import {PipelineError} from '../../log';
import {EPISODES} from '../../paths';
import {DEFAULT_MODEL, FALLBACK_BETA, aiStatus, briefMarkdown, generateStructured, jsonSchemaFor, writeBrief} from '../ai';
import {workspacePaths} from '../paths';
import type {Check} from './types';

const ENV_KEYS = ['IT_AI_PROVIDER', 'IT_AI_MODEL', 'ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_BASE_URL'] as const;

const Shape = z.object({title: z.string(), facts: z.array(z.object({id: z.string(), n: z.number()})), note: z.string().optional()});

type Scenario = {status?: number; body: unknown};
const message = (text: string, stop_reason = 'end_turn', stop_details: unknown = null) => ({
	id: 'msg_test',
	type: 'message',
	role: 'assistant',
	model: DEFAULT_MODEL,
	content: [{type: 'text', text}],
	stop_reason,
	stop_sequence: null,
	stop_details,
	usage: {input_tokens: 10, output_tokens: 5},
});

const rejects = async (fn: () => Promise<unknown>, match: RegExp): Promise<{ok: boolean; message: string; details: string[]}> => {
	try {
		await fn();
		return {ok: false, message: 'did not throw', details: []};
	} catch (e) {
		const message = (e as Error).message;
		return {ok: e instanceof PipelineError && match.test(message), message, details: e instanceof PipelineError ? e.details : []};
	}
};

export async function run(check: Check): Promise<void> {
	const saved: Record<string, string | undefined> = {};
	for (const k of ENV_KEYS) saved[k] = process.env[k];
	const tempEpisode = path.join(EPISODES, `zz-test-ai-${process.pid}`);
	const wsBrief = path.join(workspacePaths.briefs, `zz-test-ai-${process.pid}.md`);
	let scenario: Scenario = {body: message('{}')};
	const requests: Array<{url: string; headers: http.IncomingHttpHeaders; body: any}> = [];
	const server = http.createServer((req, res) => {
		let data = '';
		req.on('data', (c) => (data += c));
		req.on('end', () => {
			let body: any = null;
			try {
				body = JSON.parse(data || 'null');
			} catch {
				body = data;
			}
			requests.push({url: req.url ?? '', headers: req.headers, body});
			res.writeHead(scenario.status ?? 200, {'content-type': 'application/json', 'x-should-retry': 'false', 'request-id': 'req_test'});
			res.end(JSON.stringify(scenario.body));
		});
	});
	await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
	const port = (server.address() as AddressInfo).port;
	try {
		// ------------------------------------------------ schema
		const js = jsonSchemaFor(Shape) as any;
		check('jsonSchemaFor: no $schema, additionalProperties:false on every object', !('$schema' in js) && js.additionalProperties === false && js.properties.facts.items.additionalProperties === false);
		check('jsonSchemaFor: required fields kept, optional ones not required', js.required.includes('title') && js.required.includes('facts') && !js.required.includes('note'));

		// ------------------------------------------------ status
		process.env.IT_AI_PROVIDER = 'none';
		const sNone = aiStatus();
		check('aiStatus: provider none → unavailable', sNone.provider === 'none' && !sNone.available);
		check('generateStructured with provider none → PipelineError', (await rejects(() => generateStructured({task: 't', system: 's', prompt: 'p', schema: Shape}), /provider is "none"/)).ok);

		// ------------------------------------------------ manual briefs
		process.env.IT_AI_PROVIDER = 'manual';
		const sMan = aiStatus();
		check('aiStatus: manual → available, explains briefs', sMan.provider === 'manual' && sMan.available && /brief/i.test(sMan.reason));
		const man = await rejects(() => generateStructured({task: 'zz-unit-brief', system: 'SYSTEM RULES', prompt: 'DO THE TASK', schema: Shape, episodeId: path.basename(tempEpisode), importHint: 'run the import command'}), /^manual provider: brief written to /);
		const briefFile = path.join(tempEpisode, 'lab', 'briefs', 'zz-unit-brief.md');
		const brief = fs.existsSync(briefFile) ? fs.readFileSync(briefFile, 'utf8') : '';
		check('manual provider writes an episode brief and throws "manual provider: brief written to …"', man.ok && !!brief, man.message);
		check('brief contains task, instructions, the JSON response shape and how to import', brief.includes('SYSTEM RULES') && brief.includes('DO THE TASK') && brief.includes('"additionalProperties": false') && brief.includes('"facts"') && brief.includes('run the import command'));
		const ws = writeBrief({episodeId: null}, path.basename(wsBrief, '.md'), briefMarkdown({task: 'x', system: 's', prompt: 'p', schema: Shape}));
		check('writeBrief without an episode writes to workspace/briefs', path.resolve(ws) === path.resolve(wsBrief) && fs.existsSync(wsBrief));

		// ------------------------------------------------ anthropic via mock server
		process.env.IT_AI_PROVIDER = 'anthropic';
		process.env.ANTHROPIC_API_KEY = 'sk-ant-test-not-a-real-key';
		delete process.env.ANTHROPIC_AUTH_TOKEN;
		delete process.env.IT_AI_MODEL;
		process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${port}`;
		const sA = aiStatus();
		check('aiStatus: anthropic with a key → available, default model claude-opus-5-5', sA.provider === 'anthropic' && sA.available && sA.model === DEFAULT_MODEL && sA.reason.includes(String(port)), sA.reason);

		scenario = {body: message(JSON.stringify({title: 'Barings', facts: [{id: 'C21', n: 827}]}))};
		const ok = await generateStructured({task: 'unit', system: 'SYS', prompt: 'PROMPT', schema: Shape, effort: 'medium'});
		check('success: JSON parsed and validated', ok.data.title === 'Barings' && ok.data.facts[0].n === 827 && ok.model === DEFAULT_MODEL);
		const req = requests[requests.length - 1];
		check('request goes to the beta messages endpoint with the fallback beta header', /\/v1\/messages/.test(req.url) && String(req.headers['anthropic-beta'] ?? '').includes(FALLBACK_BETA), `${req.url} ${req.headers['anthropic-beta']}`);
		check(
			'request body: model, max_tokens 16000, fallbacks "default", output_config {effort, json_schema}',
			req.body.model === DEFAULT_MODEL && req.body.max_tokens === 16000 && req.body.fallbacks === 'default' && req.body.output_config?.effort === 'medium' && req.body.output_config?.format?.type === 'json_schema' && req.body.output_config.format.schema.additionalProperties === false,
			JSON.stringify(req.body).slice(0, 300),
		);
		check('request body: system + one user message, no sampling params, no thinking budget, no betas field', req.body.system === 'SYS' && req.body.messages?.[0]?.content === 'PROMPT' && !('temperature' in req.body) && !('top_p' in req.body) && !('top_k' in req.body) && !('thinking' in req.body) && !('betas' in req.body));

		scenario = {body: message('', 'refusal', {type: 'refusal', category: 'cyber', explanation: 'Declined for testing.'})};
		const ref = await rejects(() => generateStructured({task: 'unit', system: 's', prompt: 'p', schema: Shape}), /declined.*category cyber/);
		check('refusal stop_reason → PipelineError with category and explanation', ref.ok && ref.details.includes('Declined for testing.'), ref.message);

		scenario = {body: message('{"title": "Bar', 'max_tokens')};
		check('max_tokens stop_reason → PipelineError', (await rejects(() => generateStructured({task: 'unit', system: 's', prompt: 'p', schema: Shape}), /max_tokens/)).ok);

		scenario = {body: message('this is not json')};
		check('invalid JSON → PipelineError', (await rejects(() => generateStructured({task: 'unit', system: 's', prompt: 'p', schema: Shape}), /invalid JSON/)).ok);

		scenario = {body: message(JSON.stringify({title: 3}))};
		const shape = await rejects(() => generateStructured({task: 'unit', system: 's', prompt: 'p', schema: Shape}), /does not match/);
		check('schema mismatch → PipelineError listing the zod issues', shape.ok && shape.details.some((d) => d.startsWith('title')), shape.details.join(' | '));

		scenario = {status: 401, body: {type: 'error', error: {type: 'authentication_error', message: 'invalid x-api-key'}}};
		const auth = await rejects(() => generateStructured({task: 'unit', system: 's', prompt: 'p', schema: Shape}), /authentication failed \(401\)/);
		check('401 → authentication PipelineError', auth.ok, auth.message);

		scenario = {status: 429, body: {type: 'error', error: {type: 'rate_limit_error', message: 'slow down'}}};
		const rl = await rejects(() => generateStructured({task: 'unit', system: 's', prompt: 'p', schema: Shape}), /rate limited \(429\)/);
		check('429 → rate-limit PipelineError', rl.ok, rl.message);

		process.env.ANTHROPIC_BASE_URL = 'http://127.0.0.1:1';
		const conn = await rejects(() => generateStructured({task: 'unit', system: 's', prompt: 'p', schema: Shape}), /could not connect/);
		check('connection failure → PipelineError', conn.ok, conn.message);
	} finally {
		for (const k of ENV_KEYS) {
			if (saved[k] === undefined) delete process.env[k];
			else process.env[k] = saved[k];
		}
		await new Promise<void>((r) => server.close(() => r()));
		fs.rmSync(tempEpisode, {recursive: true, force: true});
		fs.rmSync(wsBrief, {force: true});
	}
	check('temp files removed', !fs.existsSync(tempEpisode) && !fs.existsSync(wsBrief));
}

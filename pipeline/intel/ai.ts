/**
 * FEATURE: AI provider — optional Claude API generation plus "manual" prompt briefs for any assistant.
 * Owner: script-versions/AI workstream. Settings: workspace/config/settings.json → ai. Briefs: lab/briefs/ or workspace/briefs/.
 * Nothing in the studio requires a paid API: provider 'none' and 'manual' must always work.
 *
 * Provider resolution (aiStatus):
 *  - env IT_AI_PROVIDER (none | manual | anthropic) overrides everything (CI/tests);
 *  - else settings.ai.provider when the settings file sets it explicitly;
 *  - else 'anthropic' when ANTHROPIC_API_KEY / ANTHROPIC_AUTH_TOKEN is set and the SDK is installed;
 *  - else the settings default ('manual').
 *
 * The Anthropic SDK (@anthropic-ai/sdk) is loaded with a dynamic import, so the
 * rest of the studio works without it. ANTHROPIC_BASE_URL is honoured (tests
 * point it at a local mock server).
 */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import type {z} from 'zod';
import {zodToJsonSchema} from 'zod-to-json-schema';
import {slugify} from '../../intel/text';
import {PipelineError, log} from '../log';
import {ensureDir, rel} from '../paths';
import {formatZodError} from '../validate';
import {labPaths, workspacePaths} from './paths';
import {loadSettings} from './store';

export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';
export type AiProvider = 'none' | 'manual' | 'anthropic';

/** Default Claude model (exact id, no date suffix). */
export const DEFAULT_MODEL = 'claude-opus-5-5';
/** Server-side refusal fallback beta (with `fallbacks: 'default'`). */
export const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

const PROVIDERS: AiProvider[] = ['none', 'manual', 'anthropic'];

/** True when @anthropic-ai/sdk can be resolved from this project. */
export function sdkInstalled(): boolean {
	try {
		createRequire(import.meta.url).resolve('@anthropic-ai/sdk');
		return true;
	} catch {
		return false;
	}
}

const hasCredentialEnv = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

/** Raw `ai.provider` from the settings file, when it is set there explicitly. */
function explicitProvider(): AiProvider | null {
	try {
		const raw = JSON.parse(fs.readFileSync(workspacePaths.settings, 'utf8'));
		const p = raw?.ai?.provider;
		return PROVIDERS.includes(p) ? p : null;
	} catch {
		return null;
	}
}

function settingsAi(): {provider: AiProvider; model: string; effort: Effort} {
	try {
		return loadSettings().ai;
	} catch {
		return {provider: 'manual', model: DEFAULT_MODEL, effort: 'high'};
	}
}

/** Which provider is configured and whether it can be used right now. */
export function aiStatus(): {provider: 'none' | 'manual' | 'anthropic'; available: boolean; model: string; reason: string} {
	const ai = settingsAi();
	const model = process.env.IT_AI_MODEL || ai.model || DEFAULT_MODEL;
	const envProvider = process.env.IT_AI_PROVIDER as AiProvider | undefined;
	let provider: AiProvider;
	let how: string;
	if (envProvider && PROVIDERS.includes(envProvider)) {
		provider = envProvider;
		how = 'IT_AI_PROVIDER';
	} else if (explicitProvider()) {
		provider = explicitProvider()!;
		how = 'settings';
	} else if (hasCredentialEnv() && sdkInstalled()) {
		provider = 'anthropic';
		how = 'API credentials in the environment';
	} else {
		provider = ai.provider;
		how = 'default';
	}
	if (provider === 'none') return {provider, available: false, model, reason: `AI is off (provider "none", from ${how}); the deterministic engine is used.`};
	if (provider === 'manual') return {provider, available: true, model, reason: `Manual provider (from ${how}): prompt briefs are written for any assistant; import its JSON reply.`};
	if (!sdkInstalled()) return {provider, available: false, model, reason: 'Provider "anthropic" needs @anthropic-ai/sdk — run `npm install @anthropic-ai/sdk`.'};
	if (hasCredentialEnv()) {
		const which = process.env.ANTHROPIC_API_KEY ? 'ANTHROPIC_API_KEY' : 'ANTHROPIC_AUTH_TOKEN';
		return {provider, available: true, model, reason: `Claude API via ${which}${process.env.ANTHROPIC_BASE_URL ? ` at ${process.env.ANTHROPIC_BASE_URL}` : ''} (provider from ${how}).`};
	}
	return {
		provider,
		available: true,
		model,
		reason: `Provider "anthropic" (from ${how}) with no ANTHROPIC_API_KEY / ANTHROPIC_AUTH_TOKEN set — the SDK will use an \`ant auth login\` profile if one exists; otherwise calls fail with an authentication error.`,
	};
}

/* ================================================================ JSON schema */

/** JSON Schema (draft 7, no $refs) for a zod schema, with additionalProperties:false on every object and no $schema key. */
export function jsonSchemaFor(schema: z.ZodTypeAny): Record<string, unknown> {
	const js = zodToJsonSchema(schema, {target: 'jsonSchema7', $refStrategy: 'none'}) as Record<string, unknown>;
	delete js.$schema;
	const walk = (node: unknown) => {
		if (Array.isArray(node)) return node.forEach(walk);
		if (!node || typeof node !== 'object') return;
		const o = node as Record<string, unknown>;
		if (o.type === 'object' || (o.properties && typeof o.properties === 'object')) o.additionalProperties = false;
		for (const v of Object.values(o)) walk(v);
	};
	walk(js);
	return js;
}

/* ================================================================ briefs */

/** Markdown brief for a structured task: instructions, prompt, the exact JSON response shape and how to import it. */
export function briefMarkdown(req: {task: string; system: string; prompt: string; schema: z.ZodTypeAny; importHint?: string}): string {
	const schema = JSON.stringify(jsonSchemaFor(req.schema), null, 2);
	return [
		`# AI brief — ${req.task}`,
		'',
		`Generated ${new Date().toISOString()} by the INTERESTING TRADES studio. Paste everything below the line into any capable assistant (Claude, etc.).`,
		'',
		'---',
		'',
		'## Instructions',
		'',
		req.system.trim(),
		'',
		'## Task',
		'',
		req.prompt.trim(),
		'',
		'## Response format',
		'',
		'Reply with a single JSON object and nothing else (no prose, no code fences). It must validate against this JSON Schema:',
		'',
		'```json',
		schema,
		'```',
		'',
		'## How to import the reply',
		'',
		req.importHint?.trim() ||
			'Save the assistant\'s JSON reply to a file and import it with the studio command for this task. The import is validated against the schema above and fact-checked against research.json; anything unsupported is rejected.',
		'',
	].join('\n');
}

/** Write a Markdown prompt brief (episode-scoped or channel-wide) and return its path. */
export function writeBrief(scope: {episodeId?: string | null}, task: string, markdown: string): string {
	const dir = scope.episodeId ? labPaths(scope.episodeId).briefsDir : workspacePaths.briefs;
	const name = slugify(task, 64) || 'brief';
	ensureDir(dir);
	const file = path.join(dir, `${name}.md`);
	fs.writeFileSync(file, markdown.endsWith('\n') ? markdown : markdown + '\n');
	return file;
}

/* ================================================================ generation */

type Sdk = typeof import('@anthropic-ai/sdk');

async function loadSdk(): Promise<Sdk> {
	try {
		return (await import('@anthropic-ai/sdk')) as Sdk;
	} catch (e) {
		throw new PipelineError('The Anthropic SDK is not installed — run `npm install @anthropic-ai/sdk`, or set the AI provider to "manual".', [(e as Error).message]);
	}
}

/** Map an SDK error to a PipelineError (most specific class first). */
function mapSdkError(sdk: Sdk, e: unknown, model: string): PipelineError {
	const A = sdk.default;
	if (e instanceof A.AuthenticationError) {
		return new PipelineError('Claude API: authentication failed (401) — set ANTHROPIC_API_KEY (or run `ant auth login`).', [e.message]);
	}
	if (e instanceof A.PermissionDeniedError) return new PipelineError(`Claude API: permission denied (403) for model ${model}.`, [e.message]);
	if (e instanceof A.NotFoundError) return new PipelineError(`Claude API: not found (404) — check the model id "${model}".`, [e.message]);
	if (e instanceof A.RateLimitError) return new PipelineError('Claude API: rate limited (429) — wait a moment and retry.', [e.message]);
	if (e instanceof A.BadRequestError) return new PipelineError('Claude API: the request was rejected (400).', [e.message]);
	// APIConnectionError extends APIError, so it must be tested first.
	if (e instanceof A.APIConnectionError) return new PipelineError('Claude API: could not connect — check the network (or ANTHROPIC_BASE_URL).', [e.message]);
	if (e instanceof A.APIError) return new PipelineError(`Claude API error${e.status ? ` (${e.status})` : ''}.`, [e.message]);
	return new PipelineError(`Claude API call failed: ${(e as Error)?.message ?? String(e)}`);
}

/**
 * Ask the configured model for JSON matching `schema`.
 *  - provider 'none' → PipelineError;
 *  - provider 'manual' → writes a brief (episode-scoped when `episodeId` is given) and throws
 *    PipelineError('manual provider: brief written to <path>');
 *  - provider 'anthropic' → one structured-output call (beta messages API with server-side
 *    refusal fallbacks), validated with the zod schema.
 */
export async function generateStructured<T>(req: {
	task: string;
	system: string;
	prompt: string;
	schema: z.ZodType<T, any, any>;
	maxTokens?: number;
	effort?: Effort;
	/** Scope of the brief written by the manual provider (default: workspace/briefs). */
	episodeId?: string | null;
	/** "How to import" text for the manual brief. */
	importHint?: string;
}): Promise<{data: T; model: string}> {
	const status = aiStatus();
	if (status.provider === 'none') throw new PipelineError('AI provider is "none" — enable "manual" or "anthropic" in Settings to use AI generation.');
	if (status.provider === 'manual') {
		const file = writeBrief({episodeId: req.episodeId ?? null}, req.task, briefMarkdown(req));
		throw new PipelineError(`manual provider: brief written to ${rel(file)}`, ['Paste the brief into any assistant, save its JSON reply and import it.']);
	}
	if (!status.available) throw new PipelineError(`Claude API unavailable: ${status.reason}`);

	const sdk = await loadSdk();
	const ai = settingsAi();
	const model = status.model;
	const effort: Effort = req.effort ?? ai.effort ?? 'high';
	const client = new sdk.default({...(process.env.ANTHROPIC_BASE_URL ? {baseURL: process.env.ANTHROPIC_BASE_URL} : {})});
	const schema = jsonSchemaFor(req.schema);
	// The installed SDK types `fallbacks` and `output_config` on beta.messages.create; the params object
	// is still assembled as a plain value so older SDK typings (without them) only need this one cast.
	const params = {
		model,
		max_tokens: req.maxTokens ?? 16000,
		betas: [FALLBACK_BETA],
		fallbacks: 'default' as const,
		system: req.system,
		messages: [{role: 'user' as const, content: req.prompt}],
		output_config: {effort, format: {type: 'json_schema' as const, schema}},
	};
	log.info(`Claude API · ${model} · effort ${effort} · ${req.task}`);
	let response: Awaited<ReturnType<InstanceType<Sdk['default']>['beta']['messages']['create']>>;
	try {
		response = await client.beta.messages.create(params as Parameters<typeof client.beta.messages.create>[0]);
	} catch (e) {
		throw mapSdkError(sdk, e, model);
	}
	const msg = response as unknown as {
		model: string;
		stop_reason: string | null;
		stop_details?: {category?: string | null; explanation?: string | null} | null;
		content: Array<{type: string; text?: string}>;
	};
	if (msg.stop_reason === 'refusal') {
		const d = msg.stop_details ?? {};
		throw new PipelineError(`Claude declined the request (refusal${d.category ? `, category ${d.category}` : ''}).`, [d.explanation ?? 'No explanation given.']);
	}
	if (msg.stop_reason === 'max_tokens') throw new PipelineError(`Claude's reply was cut off at max_tokens (${params.max_tokens}) — raise maxTokens or simplify the task.`);
	const text = msg.content.find((b) => b.type === 'text')?.text;
	if (!text) throw new PipelineError('Claude returned no text block.');
	let json: unknown;
	try {
		json = JSON.parse(text);
	} catch (e) {
		throw new PipelineError('Claude returned invalid JSON.', [(e as Error).message, text.slice(0, 200)]);
	}
	const parsed = req.schema.safeParse(json);
	if (!parsed.success) throw new PipelineError(`Claude's JSON does not match the expected shape (${parsed.error.issues.length} problem(s)).`, formatZodError(parsed.error));
	return {data: parsed.data, model: msg.model ?? model};
}

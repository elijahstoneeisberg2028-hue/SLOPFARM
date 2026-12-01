/**
 * Research dossier schema. Every factual statement in an episode must trace
 * back to a claim here, and every claim to one or more sources.
 */
import {z} from 'zod';

export const SourceType = z.enum(['primary', 'official', 'contemporaneous', 'secondary', 'reference', 'data', 'memoir']);
export const Reliability = z.enum(['high', 'medium', 'low']);

export const Source = z.object({
	id: z.string().regex(/^S\d{2,3}$/),
	title: z.string(),
	publisher: z.string(),
	author: z.string().optional(),
	url: z.string().url().optional(),
	published: z.string().optional().describe('Publication date (YYYY or YYYY-MM-DD).'),
	accessed: z.string().optional(),
	type: SourceType,
	reliability: Reliability,
	notes: z.string().optional(),
});
export type Source = z.infer<typeof Source>;

export const ClaimStatus = z.enum([
	'verified', // supported by at least one reliable source, no unresolved conflict
	'disputed', // sources disagree — must be presented with care or avoided
	'unverified', // not yet supported — cannot be used on screen in strict mode
	'interpretation', // analysis/opinion, supported by the cited evidence
	'allegation', // accusation not proven in court
]);
export type ClaimStatus = z.infer<typeof ClaimStatus>;

export const Claim = z.object({
	id: z.string().regex(/^[A-Z]\d{2,3}$/),
	claim: z.string(),
	category: z.enum(['fact', 'figure', 'date', 'quote', 'interpretation', 'legal']),
	evidence: z.string().describe('Verbatim excerpt(s) from the source(s), in quotation marks.'),
	sourceIds: z.array(z.string().regex(/^S\d{2,3}$/)).min(1),
	historicalDate: z.string().optional(),
	value: z.number().optional(),
	unit: z.string().optional(),
	context: z.string().optional(),
	caveats: z.string().optional(),
	status: ClaimStatus,
	confidence: Reliability.default('high'),
	discrepancy: z.string().optional().describe('How sources disagree, if they do.'),
	legalStage: z
		.enum(['none', 'accusation', 'charge', 'finding', 'settlement', 'conviction', 'appeal', 'sentence'])
		.default('none')
		.describe('For legal matters, the exact procedural stage the claim describes.'),
	review: z
		.object({
			status: z.enum(['pending', 'approved', 'rejected']).default('pending'),
			reviewer: z.string().optional(),
			date: z.string().optional(),
			notes: z.string().optional(),
		})
		.default({}),
});
export type Claim = z.infer<typeof Claim>;

export const Research = z.object({
	episodeId: z.string(),
	title: z.string(),
	preparedBy: z.string(),
	preparedOn: z.string(),
	summary: z.string(),
	method: z.string().optional(),
	sources: z.array(Source).min(1),
	claims: z.array(Claim).min(1),
	excluded: z
		.array(z.object({claim: z.string(), reason: z.string(), sourceIds: z.array(z.string()).default([])}))
		.default([])
		.describe('Popular details deliberately NOT used, and why.'),
	data: z
		.array(
			z.object({
				id: z.string(),
				file: z.string(),
				description: z.string(),
				sourceId: z.string(),
				license: z.string().optional(),
				retrieved: z.string().optional(),
			}),
		)
		.default([]),
});
export type Research = z.infer<typeof Research>;

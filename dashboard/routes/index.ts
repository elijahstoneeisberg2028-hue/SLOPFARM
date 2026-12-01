/**
 * Feature route registry. Each module owns one URL namespace (see its doc comment);
 * server.ts calls registerFeatureRoutes before the SPA fallback route.
 */
import type {Express} from 'express';
import type {RouteContext} from '../context';
import {register as hooks} from './hooks';
import {register as retention} from './retention';
import {register as scripts} from './scripts';
import {register as shots} from './shots';
import {register as qc} from './qc';
import {register as packaging} from './packaging';
import {register as radar} from './radar';
import {register as analytics} from './analytics';
import {register as ai} from './ai';
import {register as settings} from './settings';
import {register as home} from './home';
import {register as youtube} from './youtube';

/** Register every feature module's routes and jobs, in a fixed order. */
export function registerFeatureRoutes(app: Express, ctx: RouteContext): void {
	for (const register of [hooks, retention, scripts, shots, qc, packaging, radar, analytics, ai, settings, home, youtube]) register(app, ctx);
}

import React from 'react';
import type {SfxName, Visual} from '../schema/episode';
import {BarChart, Comparison, Counter, LineChart, Pie} from './charts';
import {
	BalanceSheet,
	CompanyCard,
	Consequences,
	DateCard,
	DocumentCard,
	EndCard,
	Evidence,
	Headlines,
	IllustrationScene,
	ImageScene,
	Kinetic,
	MapScene,
	Newspaper,
	PersonCard,
	QuoteCard,
	Split,
	Ticker,
	TimelineScene,
	TitleCard,
	VerdictCard,
} from './story';

export const VisualRenderer: React.FC<{visual: Visual}> = ({visual: v}) => {
	switch (v.type) {
		case 'title':
			return <TitleCard v={v} />;
		case 'headlines':
			return <Headlines v={v} />;
		case 'newspaper':
			return <Newspaper v={v} />;
		case 'document':
			return <DocumentCard v={v} />;
		case 'evidence':
			return <Evidence v={v} />;
		case 'person':
			return <PersonCard v={v} />;
		case 'company':
			return <CompanyCard v={v} />;
		case 'date':
			return <DateCard v={v} />;
		case 'map':
			return <MapScene v={v} />;
		case 'lineChart':
			return <LineChart v={v} />;
		case 'barChart':
			return <BarChart v={v} />;
		case 'pie':
			return <Pie v={v} />;
		case 'counter':
			return <Counter v={v} />;
		case 'ticker':
			return <Ticker v={v} />;
		case 'timeline':
			return <TimelineScene v={v} />;
		case 'balanceSheet':
			return <BalanceSheet v={v} />;
		case 'quote':
			return <QuoteCard v={v} />;
		case 'verdict':
			return <VerdictCard v={v} />;
		case 'consequences':
			return <Consequences v={v} />;
		case 'kinetic':
			return <Kinetic v={v} />;
		case 'illustration':
			return <IllustrationScene v={v} />;
		case 'split':
			return <Split v={v} />;
		case 'comparison':
			return <Comparison v={v} />;
		case 'image':
			return <ImageScene v={v} />;
		case 'endCard':
			return <EndCard v={v} />;
		default: {
			const never: never = v;
			throw new Error(`Unknown visual ${(never as {type: string}).type}`);
		}
	}
};

/** Automatic sound design per visual type (seconds from scene start). */
export const autoSfx = (v: Visual, sceneSeconds: number): Array<{name: SfxName; at: number; volume: number}> => {
	switch (v.type) {
		case 'counter':
			return [
				{name: 'riser', at: 0.1, volume: 0.6},
				{name: 'impact', at: 0.33 + v.rollSeconds, volume: 0.9},
			];
		case 'document':
			return [{name: 'paper', at: 0, volume: 0.8}, {name: 'typewriter', at: 0.35, volume: 0.55}, ...(v.stamp ? [{name: 'stamp' as const, at: 0.5 + v.lines.length * 0.3, volume: 0.8}] : [])];
		case 'newspaper':
		case 'headlines':
			return [{name: 'paper', at: 0.05, volume: 0.9}];
		case 'date':
			return [{name: v.style === 'stamp' ? 'stamp' : 'impactLow', at: 0.25, volume: 0.7}];
		case 'verdict':
			return [{name: 'impact', at: 0.6, volume: 0.9}];
		case 'lineChart':
			return [{name: 'pulse', at: 0.3, volume: 0.5}];
		case 'barChart':
		case 'comparison':
			return [{name: 'tick', at: 0.4, volume: 0.6}];
		case 'map':
			return [{name: 'whooshSoft', at: 0.3, volume: 0.6}];
		case 'person':
		case 'company':
			return [{name: 'impactLow', at: 0.2, volume: 0.6}];
		case 'split':
			return v.verdict ? [{name: 'stamp', at: 1.5, volume: 0.7}] : [];
		case 'kinetic':
			return v.style === 'impact' ? [{name: 'impactLow', at: 0.15, volume: 0.6}] : [];
		case 'endCard':
			return [{name: 'bell', at: 0.2, volume: 0.6}];
		case 'image':
			return [{name: 'paper', at: 0, volume: 0.6}];
		case 'illustration':
			return v.name === 'seismograph' ? [{name: 'impactLow', at: Math.max(0.4, sceneSeconds * 0.3), volume: 1}] : [];
		default:
			return [];
	}
};

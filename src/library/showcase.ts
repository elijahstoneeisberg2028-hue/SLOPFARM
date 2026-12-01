/**
 * A silent episode that exercises every visual type in the animation
 * library. Rendered as the "Library" composition and shown in the dashboard.
 * All values here are ILLUSTRATIVE demo content.
 */
import {Episode, type EpisodeInput} from '../schema/episode';

const demo: EpisodeInput = {
	id: 'library-showcase',
	caseNumber: 'LIB',
	meta: {
		title: 'Animation Library',
		description: 'Every visual in the INTERESTING TRADES library, with illustrative demo content.',
		subject: 'Design system',
		period: 'DEMO',
		location: 'Studio',
		hook: 'Library reel',
	},
	audio: {music: {track: null}, sfx: {enabled: false}},
	captions: {enabled: false},
	scenes: [
		{id: 'title', duration: {fixed: 3.2}, visual: {type: 'title', kicker: 'Case LIB · Demo', title: 'The *Animation* Library', subtitle: 'Every visual, illustrated', date: '2026'}},
		{id: 'headlines', duration: {fixed: 3.4}, transition: {type: 'ledger', duration: 0.6}, background: {style: 'paper'}, visual: {type: 'headlines', items: [{text: 'Markets tumble as fears spread', label: 'CITY · DEMO'}, {text: 'Regulators open an inquiry', label: 'WESTMINSTER · DEMO'}, {text: 'A household name, gone overnight', label: 'ARCHIVE · DEMO'}]}},
		{id: 'newspaper', duration: {fixed: 3.4}, transition: {type: 'flash', duration: 0.4}, visual: {type: 'newspaper', masthead: 'THE FINANCIAL RECORD', date: 'MONDAY · DEMO EDITION', headline: 'Bank collapses after secret losses', subhead: 'Illustrative front page', illustration: 'bankFacade', stamp: 'Demo'}},
		{id: 'document', duration: {fixed: 3.6}, visual: {type: 'document', header: 'INTERNAL AUDIT · DEMO', title: 'Findings summary', docType: 'report', lines: [{text: 'Trading and settlement: one manager.'}, {text: 'Recommendation: separate duties.', highlight: true}, {text: 'Status: not implemented.', accent: 'crimson'}, {text: 'confidential', redact: true}], stamp: 'Ignored'}},
		{id: 'evidence', duration: {fixed: 3.2}, transition: {type: 'iris', duration: 0.6}, visual: {type: 'evidence', label: 'EXHIBIT A', title: 'A hidden account', body: 'Losses were *booked out of sight*.', items: [{k: 'Account', v: 'XXXXX'}, {k: 'Status', v: 'Concealed', accent: 'crimson'}], stamp: 'Hidden'}},
		{id: 'person', duration: {fixed: 3.2}, visual: {type: 'person', name: 'J. Doe', role: 'Head trader · Demo', detail: 'A composite character', silhouette: 'male', caseNumber: 'FILE 00', facts: [{k: 'Born', v: '19XX'}, {k: 'Role', v: 'Trader'}]}},
		{id: 'company', duration: {fixed: 3.2}, transition: {type: 'slideUp', duration: 0.6}, visual: {type: 'company', name: 'Example & Co.', founded: '1800', location: 'London', tagline: 'A *venerable* name', facts: [{k: 'Business', v: 'Merchant bank'}]}},
		{id: 'date', duration: {fixed: 2.8}, visual: {type: 'date', date: '1995-01-17', label: 'Calendar style', sublabel: 'The date *everything* changed'}},
		{id: 'date-type', duration: {fixed: 2.6}, transition: {type: 'dip', duration: 0.5}, visual: {type: 'date', date: '1995-02-23', style: 'typewriter', label: 'Typewriter style', accent: 'gold'}},
		{id: 'map', duration: {fixed: 3.6}, visual: {type: 'map', center: [60, 25], zoom: 1.4, zoomTo: 1.8, highlight: ['United Kingdom', 'Singapore', 'Japan'], markers: [{label: 'London', at: [-0.12, 51.5]}, {label: 'Singapore', at: [103.8, 1.35], accent: 'crimson', delay: 0.6}], routes: [{from: [-0.12, 51.5], to: [103.8, 1.35], label: 'Demo route'}], title: 'Map · routes · highlights'}},
		{id: 'line', duration: {fixed: 3.8}, background: {style: 'grid'}, visual: {type: 'lineChart', title: 'An illustrative series', subtitle: 'Line chart', illustrative: true, points: [{x: 'D1', y: 100}, {x: 'D2', y: 104}, {x: 'D3', y: 101}, {x: 'D4', y: 92}, {x: 'D5', y: 95}, {x: 'D6', y: 84}, {x: 'D7', y: 80}], annotations: [{x: 'D4', label: 'Shock'}]}},
		{id: 'bars', duration: {fixed: 3.4}, visual: {type: 'barChart', title: 'Illustrative bars', illustrative: true, bars: [{label: 'Year 1', value: 2}, {label: 'Year 2', value: 20}, {label: 'Year 3', value: 80, accent: 'crimson'}]}},
		{id: 'counter', duration: {fixed: 3.6}, background: {style: 'vault', accent: 'crimson'}, visual: {type: 'counter', label: 'Odometer counter', to: 123456, prefix: '£', illustrative: true, sublabel: 'Rolls digit by digit'}},
		{id: 'comparison', duration: {fixed: 3.4}, visual: {type: 'comparison', title: 'Comparison bars', a: {label: 'Capital', value: 40, display: '40'}, b: {label: 'Losses', value: 90, display: '90'}, ratioLabel: 'More than double.', illustrative: true}},
		{id: 'pie', duration: {fixed: 3.2}, visual: {type: 'pie', title: 'Donut chart', illustrative: true, slices: [{label: 'A', value: 60}, {label: 'B', value: 25, accent: 'crimson'}, {label: 'C', value: 15, accent: 'muted'}], centerLabel: '60%'}},
		{id: 'ticker', duration: {fixed: 3.2}, background: {style: 'terminal'}, visual: {type: 'ticker', headline: 'Terminal ticker', illustrative: true, focus: {symbol: 'DEMO 225', name: 'Illustrative index', value: '17,472', change: '-1.9%', direction: 'down'}, tape: [{symbol: 'AAA', value: '101.2', direction: 'up'}, {symbol: 'BBB', value: '88.4', direction: 'down'}, {symbol: 'CCC', value: '12.9', direction: 'down'}]}},
		{id: 'timeline', duration: {fixed: 3.8}, visual: {type: 'timeline', title: 'Timeline', events: [{date: 'STEP 1', label: 'Something begins'}, {date: 'STEP 2', label: 'It escalates', accent: 'crimson'}, {date: 'STEP 3', label: 'It ends'}]}},
		{id: 'balance', duration: {fixed: 3.6}, visual: {type: 'balanceSheet', title: 'Reported vs actual', columns: ['Reported', 'Actual'], rows: [{label: 'Profit', values: ['+10', '-20'], accent: 'crimson'}, {label: 'Capital', values: ['40', '40']}], total: {label: 'Net', values: ['50', '20']}, illustrative: true}},
		{id: 'split', duration: {fixed: 3.8}, visual: {type: 'split', title: 'Separation of duties', left: {title: 'Front office', items: ['Places trades']}, right: {title: 'Back office', items: ['Checks trades']}, center: 'One person', verdict: 'No separation'}},
		{id: 'verdict', duration: {fixed: 3.6}, transition: {type: 'shutter', duration: 0.5}, visual: {type: 'verdict', court: 'Demo Court', date: '01 JAN 2000', defendant: 'J. Doe', outcome: '5 YEARS', charges: ['Illustrative charge one', 'Illustrative charge two']}},
		{id: 'consequences', duration: {fixed: 3.6}, visual: {type: 'consequences', title: 'Aftermath', items: [{label: 'Bank sold', value: '£1', accent: 'gold'}, {label: 'Staff affected', value: '4,000'}, {label: 'Rules rewritten', accent: 'crimson'}]}},
		{id: 'kinetic', duration: {fixed: 3.4}, background: {style: 'spotlight'}, visual: {type: 'kinetic', lines: ['Two centuries', 'of *history*.', '**Gone.**'], style: 'impact'}},
		{id: 'illus-a', duration: {fixed: 3.0}, visual: {type: 'illustration', name: 'tradingPit', kicker: 'Illustration', headline: 'The trading floor'}},
		{id: 'illus-b', duration: {fixed: 3.0}, visual: {type: 'illustration', name: 'seismograph', kicker: 'Illustration', headline: 'Seismograph'}},
		{id: 'illus-c', duration: {fixed: 2.6}, visual: {type: 'illustration', name: 'skyline', kicker: 'Illustration'}},
		{id: 'illus-d', duration: {fixed: 2.6}, visual: {type: 'illustration', name: 'airplane', kicker: 'Illustration'}},
		{id: 'illus-e', duration: {fixed: 2.6}, visual: {type: 'illustration', name: 'banknotes', kicker: 'Illustration'}},
		{id: 'illus-f', duration: {fixed: 2.6}, visual: {type: 'illustration', name: 'ledger', kicker: 'Illustration'}},
		{id: 'illus-g', duration: {fixed: 2.6}, visual: {type: 'illustration', name: 'prisonBars', kicker: 'Illustration'}},
		{id: 'illus-h', duration: {fixed: 2.6}, visual: {type: 'illustration', name: 'quoteBoard', kicker: 'Illustration'}},
		{id: 'illus-i', duration: {fixed: 2.6}, visual: {type: 'illustration', name: 'documents', kicker: 'Illustration'}},
		{id: 'end', duration: {fixed: 3.4}, visual: {type: 'endCard', next: 'Your next episode'}},
	],
	thumbnail: {headline: 'The Animation Library', kicker: 'Demo', figure: '24', figureLabel: 'visual types'},
};

export const SHOWCASE = Episode.parse(demo);

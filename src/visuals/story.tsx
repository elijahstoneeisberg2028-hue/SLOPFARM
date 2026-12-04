/**
 * Storytelling visuals: title cards, archival paper, dossiers, maps,
 * timelines, verdicts and kinetic typography.
 */
import React from 'react';
import {Img, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {z} from 'zod';
import type * as S from '../schema/episode';
import {accentColor, color, font, SAFE} from '../design/tokens';
import {easeInOut, easeOut, prog, rise, slideIn, stampIn, typed} from '../design/motion';
import {useScene} from '../compositions/SceneContext';
import {HonestyTag, Logo, Stamp, Wordmark} from '../components/Brand';
import {Headline, Label, Marked, Rule} from '../components/Text';
import {stageBox} from '../components/Stage';
import {Illustration, SilhouetteArt} from '../components/Illustrations';
import {WorldMap} from '../components/WorldMap';
import {fmtDate} from './charts';
import {markupSegments} from '../lib/markup';
import {episodeAsset} from '../design/assets';

const W = SAFE.right - SAFE.left;
type V<T extends z.ZodTypeAny> = {v: z.infer<T>};

const KVRows: React.FC<{items: Array<{k: string; v: string; accent?: S.Accent}>; delay: number; dark?: boolean}> = ({items, delay, dark}) => {
	const frame = useCurrentFrame();
	return (
		<div style={{display: 'flex', flexDirection: 'column'}}>
			{items.map((it, i) => (
				<div
					key={i}
					style={{
						display: 'flex',
						justifyContent: 'space-between',
						gap: 24,
						padding: '18px 0',
						borderTop: `1px solid ${dark ? 'rgba(30,26,20,0.25)' : color.rule}`,
						...slideIn(frame, delay + i * 5, 30),
					}}
				>
					<div style={{fontFamily: font.sans, fontWeight: 600, fontStretch: '78%', letterSpacing: '0.18em', fontSize: 26, textTransform: 'uppercase', color: dark ? '#5a4f3c' : color.muted}}>
						{it.k}
					</div>
					<div style={{fontFamily: font.mono, fontWeight: 500, fontSize: 34, color: dark ? color.paperInk : accentColor(it.accent, color.cream), textAlign: 'right'}}>{it.v}</div>
				</div>
			))}
		</div>
	);
};

/* ------------------------------------------------------------- title */
export const TitleCard: React.FC<V<typeof S.TitleVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage, scene} = useScene();
	return (
		<>
			{v.illustration ? (
				<div style={{position: 'absolute', left: 90, top: stage.top - 20, opacity: 0.28}}>
					<Illustration name={v.illustration} width={900} height={790} />
				</div>
			) : null}
			<div style={{position: 'absolute', left: SAFE.left, width: W, top: stage.top + (stage.bottom - stage.top) * 0.42}}>
				{v.kicker ? <div style={rise(frame, 0)}><Label size={26}>{v.kicker}</Label></div> : null}
				<Rule progress={prog(frame, 4, 24)} style={{margin: '22px 0 26px'}} />
				<div style={rise(frame, 8, {blur: 14})}>
					<Headline id={`${scene.id}-title`} text={v.title} maxWidth={W} maxLines={3} maxSize={124} minSize={64} weight={600} />
				</div>
				{v.subtitle ? (
					<div style={{marginTop: 26, fontFamily: font.serif, fontStyle: 'italic', fontSize: 46, color: color.creamDim, ...rise(frame, 18)}}>{v.subtitle}</div>
				) : null}
				{v.date ? <div style={{marginTop: 26, fontFamily: font.mono, fontSize: 30, color: color.goldBright, ...rise(frame, 24)}}>{v.date}</div> : null}
			</div>
		</>
	);
};

/* ------------------------------------------------------------- headlines */
export const Headlines: React.FC<V<typeof S.HeadlinesVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage, scene} = useScene();
	const n = v.items.length;
	const step = Math.min(270, (stage.bottom - stage.top - 380) / Math.max(1, n - 1));
	return (
		<div style={{...stageBox(stage), left: SAFE.left - 10, width: W + 20}}>
			<div style={{position: 'relative', height: (n - 1) * step + 360}}>
			{v.items.map((it, i) => {
				const d = 4 + i * 14;
				const p = prog(frame, d, 18);
				const rot = (i % 2 ? 1.6 : -1.4) * (1 - 0.3 * p);
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							top: i * step,
							left: i % 2 ? 26 : 0,
							width: W - 26,
							padding: '26px 34px 30px',
							background: `linear-gradient(180deg, #EDE2C8 0%, ${color.paper} 100%)`,
							boxShadow: '0 30px 60px rgba(0,0,0,0.55), 0 2px 0 rgba(255,255,255,0.4) inset',
							transform: `translateY(${(1 - p) * 120}px) rotate(${rot}deg) scale(${1.15 - 0.15 * p})`,
							opacity: p,
						}}
					>
						<div style={{display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #2a241a', paddingBottom: 8, marginBottom: 14}}>
							<div style={{fontFamily: font.sans, fontWeight: 700, fontStretch: '75%', letterSpacing: '0.2em', fontSize: 18, color: '#4a4030'}}>{it.label ?? 'ARCHIVE'}</div>
							<div style={{fontFamily: font.mono, fontSize: 18, color: '#4a4030'}}>{it.date ?? ''}</div>
						</div>
						<Headline id={`${scene.id}-hl${i}`} text={it.text} maxWidth={W - 94} maxLines={3} maxSize={64} minSize={38} weight={700} color={color.paperInk} lineHeight={1.04} />
					</div>
				);
			})}
			{v.reconstruction ? (
				<div style={{position: 'absolute', top: (n - 1) * step + 290, left: 0}}>
					<HonestyTag text="Reconstructed headlines · not facsimiles" delay={20 + n * 14} />
				</div>
			) : null}
			</div>
		</div>
	);
};

/* ------------------------------------------------------------- newspaper */
export const Newspaper: React.FC<V<typeof S.NewspaperVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const {stage, scene} = useScene();
	const p = prog(frame, 0, 22);
	const zoom = interpolate(frame, [0, durationInFrames], [1, 1.12], {easing: easeInOut});
	const pageW = W + 40;
	return (
		<div style={{position: 'absolute', left: SAFE.left - 20, top: stage.top - 10, width: pageW, height: stage.bottom - stage.top + 40, overflow: 'hidden'}}>
			<div
				style={{
					width: pageW,
					minHeight: '100%',
					background: `linear-gradient(180deg, #EEE4CB 0%, ${color.paper} 60%, ${color.paperShade} 100%)`,
					padding: '34px 40px',
					boxSizing: 'border-box',
					transform: `scale(${zoom * (0.94 + 0.06 * p)}) rotate(${(1 - p) * -3}deg)`,
					transformOrigin: '50% 30%',
					opacity: p,
					color: color.paperInk,
				}}
			>
				<div style={{textAlign: 'center', fontFamily: font.serif, fontWeight: 800, fontSize: 66, letterSpacing: '-0.01em', lineHeight: 1}}>{v.masthead}</div>
				<div style={{display: 'flex', justifyContent: 'space-between', borderTop: '3px double #2a241a', borderBottom: '1px solid #2a241a', marginTop: 16, padding: '6px 0', fontFamily: font.mono, fontSize: 18}}>
					<span>{v.date}</span>
					<span>LATE EDITION</span>
				</div>
				<div style={{marginTop: 22, ...rise(frame, 8, {blur: 0})}}>
					<Headline id={`${scene.id}-np`} text={v.headline} maxWidth={pageW - 80} maxLines={3} maxSize={96} minSize={52} weight={800} color={color.paperInk} lineHeight={0.98} align="center" />
				</div>
				{v.subhead ? (
					<div style={{marginTop: 16, textAlign: 'center', fontFamily: font.serif, fontStyle: 'italic', fontSize: 34, color: '#3d3526', ...rise(frame, 14, {blur: 0})}}>{v.subhead}</div>
				) : null}
				<div style={{display: 'flex', gap: 22, marginTop: 24}}>
					<div style={{flex: 1.3, height: 300, background: '#1d1a15', position: 'relative', overflow: 'hidden', filter: 'grayscale(1) contrast(1.15)'}}>
						{v.illustration ? <Illustration name={v.illustration} width={(pageW - 80) * 0.56} height={300} delay={6} /> : null}
					</div>
					<div style={{flex: 1}}>
						{new Array(13).fill(0).map((_, i) => (
							<div key={i} style={{height: 9, margin: '0 0 13px', background: '#6f634b', opacity: 0.45, width: `${i % 5 === 4 ? 60 : 100}%`}} />
						))}
					</div>
				</div>
				<div style={{display: 'flex', gap: 22, marginTop: 18}}>
					{[0, 1, 2].map((c) => (
						<div key={c} style={{flex: 1}}>
							{new Array(8).fill(0).map((_, i) => (
								<div key={i} style={{height: 8, margin: '0 0 12px', background: '#6f634b', opacity: 0.4, width: `${(i + c) % 4 === 3 ? 70 : 100}%`}} />
							))}
						</div>
					))}
				</div>
			</div>
			{v.stamp ? (
				<div style={{position: 'absolute', right: 40, top: 300}}>
					<Stamp text={v.stamp} delay={26} />
				</div>
			) : null}
			{v.reconstruction ? (
				<div style={{position: 'absolute', left: 30, bottom: 24}}>
					<HonestyTag text="Reconstruction · not a real front page" delay={24} />
				</div>
			) : null}
		</div>
	);
};

/* ------------------------------------------------------------- document */
export const DocumentCard: React.FC<V<typeof S.DocumentVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const {stage} = useScene();
	const p = prog(frame, 0, 20);
	const perLine = 9;
	const mono = v.docType === 'telex' || v.docType === 'ledger';
	return (
		<div style={stageBox(stage)}>
			<div
				style={{
					background: `linear-gradient(180deg, #EFE6CF 0%, ${color.paper} 100%)`,
					color: color.paperInk,
					padding: '42px 46px 46px',
					boxShadow: '0 40px 80px rgba(0,0,0,0.6)',
					transform: `translateY(${(1 - p) * 80}px) rotate(${(1 - p) * 2 - 0.8}deg)`,
					opacity: p,
					position: 'relative',
				}}
			>
				<div style={{display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #2a241a', paddingBottom: 12}}>
					<div style={{fontFamily: font.sans, fontWeight: 700, fontStretch: '75%', letterSpacing: '0.22em', fontSize: 20}}>{v.header}</div>
					<div style={{fontFamily: font.mono, fontSize: 20}}>{v.docType.toUpperCase()}</div>
				</div>
				<div style={{fontFamily: mono ? font.mono : font.serif, fontWeight: 700, fontSize: mono ? 46 : 58, marginTop: 22, lineHeight: 1.1}}>{v.title}</div>
				<div style={{marginTop: 22}}>
					{v.lines.map((ln, i) => {
						const d = 10 + i * perLine;
						const shown = typed(ln.text, frame, d, 48, fps);
						const hl = ln.highlight ? prog(frame, d + 6, 14) : 0;
						const c = ln.accent ? accentColor(ln.accent, color.paperInk) : color.paperInk;
						return (
							<div key={i} style={{position: 'relative', fontFamily: font.mono, fontSize: 34, lineHeight: 1.45, minHeight: 50, color: ln.accent === 'crimson' ? color.crimson : c}}>
								{ln.highlight ? (
									<div style={{position: 'absolute', left: -8, right: -8, top: 4, bottom: 4, background: 'rgba(196,162,92,0.45)', transformOrigin: 'left', transform: `scaleX(${hl})`}} />
								) : null}
								{ln.redact ? (
									<div style={{position: 'relative', height: 30, marginTop: 6, background: '#111', width: `${Math.min(100, 30 + ln.text.length * 2.2) * prog(frame, d, 10)}%`}} />
								) : (
									<span style={{position: 'relative'}}>{shown}</span>
								)}
							</div>
						);
					})}
				</div>
				{v.footer ? <div style={{marginTop: 22, fontFamily: font.mono, fontSize: 20, color: '#5a4f3c', paddingRight: v.stamp ? 300 : 0}}>{v.footer}</div> : null}
				{v.stamp ? (
					<div style={{position: 'absolute', right: 40, bottom: 40}}>
						<Stamp text={v.stamp} delay={14 + v.lines.length * perLine} size={40} />
					</div>
				) : null}
			</div>
			{v.reconstruction ? (
				<div style={{marginTop: 22}}>
					<HonestyTag text="Stylised reconstruction" delay={20} />
				</div>
			) : null}
		</div>
	);
};

/* ------------------------------------------------------------- evidence */
export const Evidence: React.FC<V<typeof S.EvidenceVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage, scene} = useScene();
	const p = prog(frame, 0, 18);
	return (
		<div style={stageBox(stage)}>
			<div style={{border: `2px solid ${color.gold}`, background: 'rgba(18,18,20,0.88)', padding: '36px 40px', position: 'relative', opacity: p, transform: `scale(${0.96 + 0.04 * p})`}}>
				<div style={{position: 'absolute', top: -18, left: 30, background: color.gold, color: color.ink, padding: '6px 16px', fontFamily: font.sans, fontWeight: 800, fontStretch: '75%', letterSpacing: '0.22em', fontSize: 20}}>
					{v.label}
				</div>
				{v.illustration ? (
					<div style={{height: 300, marginBottom: 10, display: 'flex', justifyContent: 'center', opacity: 0.9}}>
						<Illustration name={v.illustration} width={W - 80} height={300} delay={4} />
					</div>
				) : null}
				<div style={rise(frame, 6)}>
					<Headline id={`${scene.id}-ev`} text={v.title} maxWidth={W - 80} maxLines={3} maxSize={78} minSize={46} />
				</div>
				{v.body ? <div style={{marginTop: 18, fontFamily: font.serif, fontSize: 44, lineHeight: 1.28, color: color.creamDim, ...rise(frame, 12)}}><Marked text={v.body} /></div> : null}
				{v.items.length ? (
					<div style={{marginTop: 24}}>
						<KVRows items={v.items} delay={16} />
					</div>
				) : null}
				{v.stamp ? (
					<div style={{position: 'absolute', right: 30, bottom: -30}}>
						<Stamp text={v.stamp} delay={28} size={38} />
					</div>
				) : null}
			</div>
		</div>
	);
};

/* ------------------------------------------------------------- person */
export const PersonCard: React.FC<V<typeof S.PersonVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const {stage, scene} = useScene();
	const scan = interpolate(frame % 60, [0, 60], [0, 1]);
	const artH = Math.min(520, (stage.bottom - stage.top) * 0.5);
	return (
		<div style={stageBox(stage)}>
			<div style={{display: 'flex', justifyContent: 'space-between', ...rise(frame, 0)}}>
				<Label size={22}>Subject file</Label>
				{v.caseNumber ? <Label size={22} color={color.muted}>{v.caseNumber}</Label> : null}
			</div>
			<div style={{position: 'relative', height: artH, marginTop: 14, border: `1px solid ${color.rule}`, overflow: 'hidden', background: 'rgba(0,0,0,0.25)'}}>
				<div style={{position: 'absolute', left: (W - artH * 0.77) / 2, top: 10, transform: `scale(${interpolate(frame, [0, durationInFrames], [1, 1.06])})`}}>
					<SilhouetteArt width={artH * 0.77} height={artH} variant={v.silhouette} />
				</div>
				<div style={{position: 'absolute', left: 0, right: 0, top: `${scan * 100}%`, height: 2, background: color.gold, opacity: 0.35, boxShadow: `0 0 18px ${color.gold}`}} />
				{[
					[16, 16],
					[W - 46, 16],
					[16, artH - 46],
					[W - 46, artH - 46],
				].map(([x, y], i) => (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: x,
							top: y,
							width: 30,
							height: 30,
							borderColor: color.gold,
							borderStyle: 'solid',
							borderWidth: `${i < 2 ? 2 : 0}px ${i % 2 ? 2 : 0}px ${i >= 2 ? 2 : 0}px ${i % 2 ? 0 : 2}px`,
						}}
					/>
				))}
				<div style={{position: 'absolute', left: 20, bottom: 18}}>
					<HonestyTag text="Silhouette · not a likeness" delay={16} />
				</div>
			</div>
			<div style={{marginTop: 26, ...rise(frame, 8, {blur: 10})}}>
				<Headline id={`${scene.id}-name`} text={v.name} maxWidth={W} maxLines={2} maxSize={104} minSize={60} weight={620} />
			</div>
			<div style={{marginTop: 8, ...rise(frame, 14)}}>
				<Label size={26} color={color.goldBright}>{v.role}</Label>
			</div>
			{v.detail ? <div style={{marginTop: 14, fontFamily: font.serif, fontStyle: 'italic', fontSize: 38, color: color.creamDim, ...rise(frame, 18)}}>{v.detail}</div> : null}
			{v.facts.length ? <div style={{marginTop: 18}}><KVRows items={v.facts} delay={22} /></div> : null}
		</div>
	);
};

/* ------------------------------------------------------------- company */
export const CompanyCard: React.FC<V<typeof S.CompanyVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage, scene} = useScene();
	const artH = Math.min(460, (stage.bottom - stage.top) * 0.44);
	return (
		<div style={stageBox(stage)}>
			<div style={{display: 'flex', justifyContent: 'center', height: artH}}>
				<Illustration name={v.illustration} width={artH * 1.14} height={artH} />
			</div>
			<div style={{display: 'flex', gap: 24, marginTop: 16, ...rise(frame, 10)}}>
				{v.founded ? <Label size={24}>Est. {v.founded}</Label> : null}
				{v.location ? <Label size={24} color={color.muted}>{v.location}</Label> : null}
			</div>
			<div style={{marginTop: 12, ...rise(frame, 14, {blur: 12})}}>
				<Headline id={`${scene.id}-name`} text={v.name} maxWidth={W} maxLines={2} maxSize={124} minSize={64} weight={620} />
			</div>
			{v.tagline ? <div style={{marginTop: 10, fontFamily: font.serif, fontStyle: 'italic', fontSize: 40, color: color.creamDim, ...rise(frame, 20)}}><Marked text={v.tagline} /></div> : null}
			{v.facts.length ? <div style={{marginTop: 20}}><KVRows items={v.facts} delay={24} /></div> : null}
		</div>
	);
};

/* ------------------------------------------------------------- date */
export const DateCard: React.FC<V<typeof S.DateVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const {stage} = useScene();
	const c = accentColor(v.accent, color.crimsonBright);
	const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.date);
	const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
	const day = iso ? String(Number(iso[3])) : '';
	const month = iso ? MONTHS[Number(iso[2]) - 1] : v.date;
	const year = iso ? iso[1] : '';
	const weekday = iso ? new Date(Date.UTC(+iso[1], +iso[2] - 1, +iso[3])).toLocaleDateString('en-GB', {weekday: 'long', timeZone: 'UTC'}) : '';

	if (v.style === 'typewriter') {
		const full = iso ? `${day} ${month.toUpperCase()} ${year}` : v.date;
		return (
			<div style={stageBox(stage)}>
				{v.label ? <div style={rise(frame, 0)}><Label size={26}>{v.label}</Label></div> : null}
				<div style={{fontFamily: font.mono, fontWeight: 600, fontSize: 92, color: c, marginTop: 20}}>
					{typed(full, frame, 6, 16, fps)}
					<span style={{opacity: Math.floor(frame / 8) % 2 ? 1 : 0}}>▌</span>
				</div>
				{v.sublabel ? <div style={{marginTop: 20, fontFamily: font.serif, fontStyle: 'italic', fontSize: 42, color: color.creamDim, ...rise(frame, 20)}}>{v.sublabel}</div> : null}
			</div>
		);
	}
	if (v.style === 'stamp') {
		return (
			<div style={{...stageBox(stage), textAlign: 'center'}}>
				{v.label ? <div style={rise(frame, 0)}><Label size={26}>{v.label}</Label></div> : null}
				<div style={{marginTop: 40}}>
					<Stamp text={iso ? `${day} ${month.slice(0, 3).toUpperCase()} ${year}` : v.date} delay={8} accent={c} size={96} />
				</div>
				{v.sublabel ? <div style={{marginTop: 40, fontFamily: font.serif, fontStyle: 'italic', fontSize: 42, color: color.creamDim, ...rise(frame, 22)}}>{v.sublabel}</div> : null}
			</div>
		);
	}
	const drop = prog(frame, 4, 20);
	const cardW = 520;
	return (
		<div style={stageBox(stage)}>
			{v.label ? <div style={{textAlign: 'center', ...rise(frame, 0)}}><Label size={26}>{v.label}</Label></div> : null}
			<div
				style={{
					width: cardW,
					margin: '30px auto 0',
					background: `linear-gradient(180deg, #F1E9D6 0%, ${color.paper} 100%)`,
					boxShadow: '0 40px 80px rgba(0,0,0,0.6)',
					transform: `perspective(1400px) rotateX(${(1 - drop) * -70}deg)`,
					transformOrigin: '50% 0%',
					opacity: drop,
				}}
			>
				<div style={{background: c, color: color.cream, textAlign: 'center', padding: '16px 0 12px', fontFamily: font.sans, fontWeight: 750, fontStretch: '78%', letterSpacing: '0.26em', fontSize: 34}}>
					{month.toUpperCase()} {year}
				</div>
				<div style={{textAlign: 'center', fontFamily: font.serif, fontWeight: 650, fontSize: 280, lineHeight: 1.05, color: color.paperInk}}>{day}</div>
				<div style={{textAlign: 'center', paddingBottom: 22, fontFamily: font.mono, fontSize: 26, color: '#5a4f3c', letterSpacing: '0.1em'}}>{weekday.toUpperCase()}</div>
			</div>
			{v.sublabel ? (
				<div style={{marginTop: 40, textAlign: 'center', fontFamily: font.serif, fontStyle: 'italic', fontSize: 46, color: color.cream, ...rise(frame, 20)}}>
					<Marked text={v.sublabel} />
				</div>
			) : null}
		</div>
	);
};

/* ------------------------------------------------------------- map */
export const MapScene: React.FC<V<typeof S.MapVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage} = useScene();
	const h = stage.bottom - stage.top;
	return (
		<div style={{position: 'absolute', left: 0, top: stage.top, width: 1080, height: h}}>
			<div style={{position: 'absolute', inset: 0, opacity: prog(frame, 0, 16)}}>
				<WorldMap width={1080} height={h} center={v.center} zoom={v.zoom} zoomTo={v.zoomTo} highlight={v.highlight} markers={v.markers} routes={v.routes} />
			</div>
			<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 140, background: 'linear-gradient(180deg, rgba(10,10,11,0.9), rgba(10,10,11,0))'}} />
			<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 140, background: 'linear-gradient(0deg, rgba(10,10,11,0.95), rgba(10,10,11,0))'}} />
			{v.title ? (
				<div style={{position: 'absolute', left: SAFE.left, top: 20, ...rise(frame, 4)}}>
					<Label size={26}>{v.title}</Label>
				</div>
			) : null}
		</div>
	);
};

/* ------------------------------------------------------------- ticker */
export const Ticker: React.FC<V<typeof S.TickerVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage, scene} = useScene();
	const up = v.focus.direction === 'up';
	const c = up ? color.goldBright : color.crimsonBright;
	const tape = [...v.tape, ...v.tape, ...v.tape];
	return (
		<div style={stageBox(stage)}>
			{v.headline ? <div style={rise(frame, 0)}><Headline id={`${scene.id}-tk`} text={v.headline} maxWidth={W} maxLines={2} maxSize={66} minSize={44} /></div> : null}
			<div style={{marginTop: 30, border: `1px solid ${color.goldDeep}`, background: 'rgba(8,8,8,0.9)', padding: '28px 32px', ...rise(frame, 6)}}>
				<div style={{display: 'flex', justifyContent: 'space-between'}}>
					<div style={{fontFamily: font.mono, fontSize: 30, color: color.goldBright}}>{v.focus.symbol}</div>
					<div style={{fontFamily: font.mono, fontSize: 22, color: color.muted}}>{v.focus.name}</div>
				</div>
				<div style={{fontFamily: font.mono, fontWeight: 600, fontSize: 120, color: color.cream, marginTop: 8, letterSpacing: '-0.03em'}}>{v.focus.value}</div>
				<div style={{fontFamily: font.mono, fontSize: 44, color: c}}>
					{up ? '▲' : '▼'} {v.focus.change}
				</div>
			</div>
			<div style={{marginTop: 26, overflow: 'hidden', whiteSpace: 'nowrap', borderTop: `1px solid ${color.rule}`, borderBottom: `1px solid ${color.rule}`, padding: '14px 0'}}>
				<div style={{display: 'inline-block', transform: `translateX(${-(frame * 4) % 1200}px)`}}>
					{tape.map((t, i) => (
						<span key={i} style={{fontFamily: font.mono, fontSize: 28, marginRight: 46, color: t.direction === 'up' ? color.cream : color.crimsonBright}}>
							{t.symbol} {t.value} {t.direction === 'up' ? '▲' : '▼'}
						</span>
					))}
				</div>
			</div>
			{v.illustrative ? <div style={{marginTop: 18}}><HonestyTag text="Illustrative values" /></div> : null}
		</div>
	);
};

/* ------------------------------------------------------------- timeline */
export const TimelineScene: React.FC<V<typeof S.TimelineVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const {stage} = useScene();
	const n = v.events.length;
	const avail = stage.bottom - stage.top - (v.title ? 100 : 20);
	const step = Math.min(240, avail / n);
	const per = Math.max(8, Math.min(22, (durationInFrames - 30) / n));
	return (
		<div style={stageBox(stage)}>
			{v.title ? <div style={rise(frame, 0)}><Label size={26}>{v.title}</Label></div> : null}
			<div style={{position: 'relative', marginTop: v.title ? 40 : 10}}>
				<div style={{position: 'absolute', left: 14, top: 10, width: 2, height: step * (n - 0.6) * prog(frame, 4, per * n), background: color.gold}} />
				{v.events.map((e, i) => {
					const d = 6 + i * per;
					const c = accentColor(e.accent, color.goldBright);
					return (
						<div key={i} style={{position: 'absolute', top: i * step, left: 0, width: W, ...slideIn(frame, d, 40)}}>
							<div style={{position: 'absolute', left: 4, top: 6, width: 22, height: 22, borderRadius: 22, background: color.ink, border: `3px solid ${c}`}} />
							<div style={{marginLeft: 60}}>
								<div style={{fontFamily: font.mono, fontSize: 32, color: c}}>{e.date}</div>
								<div style={{fontFamily: font.serif, fontWeight: 560, fontSize: 58, color: color.cream, lineHeight: 1.08, marginTop: 4}}>{e.label}</div>
								{e.detail ? <div style={{fontFamily: font.sans, fontSize: 30, color: color.muted, marginTop: 6}}>{e.detail}</div> : null}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
};

/* ------------------------------------------------------------- balance sheet */
export const BalanceSheet: React.FC<V<typeof S.BalanceSheetVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage, scene} = useScene();
	const cols = v.columns.length;
	return (
		<div style={stageBox(stage)}>
			<div style={rise(frame, 0)}><Headline id={`${scene.id}-bs`} text={v.title} maxWidth={W} maxLines={2} maxSize={68} minSize={44} /></div>
			<div style={{marginTop: 30, border: `1px solid ${color.rule}`, background: 'rgba(12,12,13,0.85)', padding: '20px 26px'}}>
				<div style={{display: 'grid', gridTemplateColumns: `1.4fr repeat(${cols}, 1fr)`, gap: 12, paddingBottom: 12, borderBottom: `2px solid ${color.gold}`}}>
					<div />
					{v.columns.map((c, i) => (
						<Label key={i} size={20} style={{textAlign: 'right'}}>{c}</Label>
					))}
				</div>
				{v.rows.map((r, i) => (
					<div key={i} style={{display: 'grid', gridTemplateColumns: `1.4fr repeat(${cols}, 1fr)`, gap: 12, padding: '16px 0', borderBottom: `1px solid ${color.rule}`, ...rise(frame, 8 + i * 6, {dist: 16, blur: 0})}}>
						<div style={{fontFamily: font.sans, fontSize: 32, color: color.cream}}>{r.label}</div>
						{r.values.map((val, j) => (
							<div key={j} style={{fontFamily: font.mono, fontSize: 36, textAlign: 'right', color: accentColor(r.accent, color.cream)}}>{val}</div>
						))}
					</div>
				))}
				{v.total ? (
					<div style={{display: 'grid', gridTemplateColumns: `1.4fr repeat(${cols}, 1fr)`, gap: 12, padding: '18px 0 6px', borderTop: `3px double ${accentColor(v.total.accent)}`, ...rise(frame, 12 + v.rows.length * 6, {dist: 16})}}>
						<div style={{fontFamily: font.sans, fontWeight: 700, fontSize: 30, color: color.cream}}>{v.total.label}</div>
						{v.total.values.map((val, j) => (
							<div key={j} style={{fontFamily: font.mono, fontWeight: 600, fontSize: 34, textAlign: 'right', color: accentColor(v.total!.accent)}}>{val}</div>
						))}
					</div>
				) : null}
			</div>
			{v.illustrative ? <div style={{marginTop: 18}}><HonestyTag text="Illustrative figures" /></div> : null}
		</div>
	);
};

/* ------------------------------------------------------------- quote */
export const QuoteCard: React.FC<V<typeof S.QuoteVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage, scene} = useScene();
	return (
		<div style={stageBox(stage)}>
			<div style={{fontFamily: font.serif, fontSize: 260, lineHeight: 0.6, color: color.gold, opacity: prog(frame, 0, 14)}}>“</div>
			<div style={rise(frame, 6, {blur: 10})}>
				<Headline id={`${scene.id}-q`} text={v.text} maxWidth={W} maxLines={6} maxSize={74} minSize={42} italic weight={480} lineHeight={1.14} />
			</div>
			<Rule progress={prog(frame, 16, 20)} width={180} style={{marginTop: 30}} />
			<div style={{marginTop: 18, ...rise(frame, 20)}}>
				<Label size={24} color={color.cream}>{v.attribution}</Label>
				{v.context ? <div style={{fontFamily: font.mono, fontSize: 22, color: color.muted, marginTop: 8}}>{v.context}</div> : null}
			</div>
		</div>
	);
};

/* ------------------------------------------------------------- verdict */
export const VerdictCard: React.FC<V<typeof S.VerdictVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage, scene} = useScene();
	return (
		<div style={stageBox(stage)}>
			<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', ...rise(frame, 0)}}>
				<div>
					<Label size={22}>{v.court}</Label>
					<div style={{fontFamily: font.mono, fontSize: 30, color: color.muted, marginTop: 8}}>{v.date}</div>
				</div>
				<div style={{width: 200, height: 170, marginBottom: -10}}>
					<Illustration name="gavel" width={200} height={175} delay={4} />
				</div>
			</div>
			<div style={{height: 2, background: color.ruleStrong, margin: '18px 0 26px'}} />
			<Label size={24} color={color.muted}>{v.defendant}</Label>
			<div
				style={{
					marginTop: 10,
					opacity: prog(frame, 22, 8),
					transform: `scale(${1.5 - 0.5 * prog(frame, 22, 14)})`,
					transformOrigin: 'left center',
					filter: `blur(${(1 - prog(frame, 22, 10)) * 8}px)`,
				}}
			>
				<Headline id={`${scene.id}-out`} text={v.outcome} maxWidth={W} maxLines={1} maxSize={190} minSize={80} weight={700} color={color.crimsonBright} />
			</div>
			{v.charges.length ? (
				<div style={{marginTop: 24, display: 'flex', flexDirection: 'column', gap: 10}}>
					{v.charges.map((ch, i) => (
						<div key={i} style={{display: 'flex', gap: 16, alignItems: 'baseline', ...slideIn(frame, 34 + i * 6, 30)}}>
							<div style={{fontFamily: font.mono, fontSize: 22, color: color.goldBright}}>{String(i + 1).padStart(2, '0')}</div>
							<div style={{fontFamily: font.serif, fontSize: 42, color: color.cream, lineHeight: 1.2}}>{ch}</div>
						</div>
					))}
				</div>
			) : null}
			{v.note ? <div style={{marginTop: 22, fontFamily: font.sans, fontSize: 24, color: color.muted, ...rise(frame, 46)}}>{v.note}</div> : null}
		</div>
	);
};

/* ------------------------------------------------------------- consequences */
export const Consequences: React.FC<V<typeof S.ConsequencesVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const {stage} = useScene();
	const n = v.items.length;
	const per = Math.max(8, Math.min(24, (durationInFrames - 40) / n));
	return (
		<div style={stageBox(stage)}>
			{v.title ? <div style={rise(frame, 0)}><Label size={26}>{v.title}</Label></div> : null}
			<div style={{marginTop: 26, display: 'flex', flexDirection: 'column'}}>
				{v.items.map((it, i) => {
					const d = 6 + i * per;
					const c = accentColor(it.accent, color.cream);
					return (
						<div key={i} style={{display: 'flex', gap: 26, alignItems: 'center', padding: '28px 0', borderTop: `1px solid ${color.rule}`, ...slideIn(frame, d, 50)}}>
							<div style={{width: 14, alignSelf: 'stretch', background: c, opacity: 0.9}} />
							<div style={{flex: 1}}>
								<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 20}}>
									<div style={{fontFamily: font.serif, fontWeight: 560, fontSize: 56, color: color.cream, lineHeight: 1.08}}>{it.label}</div>
									{it.value ? <div style={{fontFamily: font.mono, fontWeight: 600, fontSize: 54, color: c, whiteSpace: 'nowrap'}}>{it.value}</div> : null}
								</div>
								{it.detail ? <div style={{fontFamily: font.sans, fontSize: 30, color: color.muted, marginTop: 6}}>{it.detail}</div> : null}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
};

/* ------------------------------------------------------------- kinetic */
export const Kinetic: React.FC<V<typeof S.KineticVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	const {stage, scene, narrationFrames} = useScene();
	const n = v.lines.length;
	const span = Math.max(narrationFrames, durationInFrames * 0.6);
	const per = Math.max(6, Math.min(40, span / n));
	const h = stage.bottom - stage.top;
	return (
		<div style={{position: 'absolute', left: SAFE.left, top: stage.top, width: W, height: h, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: v.align}}>
			{v.kicker ? <div style={{marginBottom: 30 * v.scale, ...rise(frame, 0)}}><Label size={Math.round(24 * Math.max(1, v.scale * 0.85))}>{v.kicker}</Label></div> : null}
			{v.lines.map((line, i) => {
				const d = v.instant ? -60 : 4 + i * per; // instant: fully drawn from frame 0
				const segs = markupSegments(line);
				let style: React.CSSProperties;
				if (v.style === 'impact') {
					const p = prog(frame, d, 10);
					style = {opacity: p, transform: `scale(${1.35 - 0.35 * p})`, transformOrigin: v.align === 'center' ? 'center' : 'left center', filter: `blur(${(1 - p) * 6}px)`};
				} else if (v.style === 'reveal') {
					const p = prog(frame, d, 18, easeOut);
					style = {clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`};
				} else {
					style = rise(frame, d, {dist: 50, blur: 10});
				}
				const fullText = segs.map((s) => s.text).join('');
				const shownChars = v.style === 'typewriter' ? typed(fullText, frame, d, 30, fps).length : fullText.length;
				let used = 0;
				return (
					<div key={i} style={{...style, marginBottom: 14}}>
						<span style={{fontFamily: font.serif, fontWeight: 560, fontSize: Math.round(92 * v.scale), lineHeight: 1.05, letterSpacing: '-0.02em', color: color.cream}}>
							{segs.map((s, k) => {
								const remain = Math.max(0, shownChars - used);
								const txt = s.text.slice(0, remain);
								used += s.text.length;
								const c = s.kind === 'crimson' ? color.crimsonBright : s.kind === 'gold' ? color.goldBright : color.cream;
								return (
									<span key={k} style={{color: c, fontStyle: s.kind ? 'italic' : 'normal'}}>
										{txt}
									</span>
								);
							})}
						</span>
					</div>
				);
			})}
			<KineticFitGuard id={`${scene.id}-kinetic`} />
		</div>
	);
};
const KineticFitGuard: React.FC<{id: string}> = () => null;

/* ------------------------------------------------------------- illustration */
export const IllustrationScene: React.FC<V<typeof S.IllustrationVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage, scene} = useScene();
	const h = stage.bottom - stage.top;
	const artH = v.headline ? h * 0.66 : h * 0.85;
	return (
		<div style={stageBox(stage)}>
			{v.kicker ? <div style={rise(frame, 0)}><Label size={24}>{v.kicker}</Label></div> : null}
			<div style={{display: 'flex', justifyContent: 'center', marginTop: 16}}>
				<Illustration name={v.name} width={Math.min(W + 40, artH * 1.14)} height={artH} delay={2} />
			</div>
			{v.headline ? <div style={{marginTop: 10, ...rise(frame, 12)}}><Headline id={`${scene.id}-ill`} text={v.headline} maxWidth={W} maxLines={2} maxSize={80} minSize={48} /></div> : null}
			{v.caption ? <div style={{marginTop: 12, fontFamily: font.mono, fontSize: 22, color: color.muted, ...rise(frame, 18)}}>{v.caption}</div> : null}
		</div>
	);
};

/* ------------------------------------------------------------- split */
export const Split: React.FC<V<typeof S.SplitVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {stage, scene} = useScene();
	const colW = (W - 40) / 2;
	const box = (side: 'left' | 'right', d: number) => {
		const data = v[side];
		return (
			<div style={{width: colW, border: `2px solid ${color.ruleStrong}`, background: 'rgba(14,14,16,0.9)', padding: '26px 24px', ...rise(frame, d)}}>
				<div style={{fontFamily: font.sans, fontWeight: 750, fontStretch: '76%', letterSpacing: '0.16em', fontSize: 32, color: color.goldBright}}>{data.title.toUpperCase()}</div>
				<div style={{height: 2, background: color.gold, margin: '14px 0 16px', width: `${prog(frame, d + 6, 16) * 100}%`}} />
				{data.items.map((it, i) => (
					<div key={i} style={{fontFamily: font.serif, fontSize: 40, color: color.cream, lineHeight: 1.2, marginBottom: 10, ...rise(frame, d + 10 + i * 4, {dist: 14, blur: 0})}}>
						{it}
					</div>
				))}
			</div>
		);
	};
	const linkP = prog(frame, 30, 20);
	return (
		<div style={stageBox(stage)}>
			{v.title ? <div style={rise(frame, 0)}><Headline id={`${scene.id}-split`} text={v.title} maxWidth={W} maxLines={2} maxSize={70} minSize={44} /></div> : null}
			{v.center ? (
				<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 30, ...rise(frame, 24)}}>
					<div style={{border: `2px solid ${color.crimsonBright}`, padding: '12px 26px', fontFamily: font.sans, fontWeight: 750, fontStretch: '80%', letterSpacing: '0.16em', fontSize: 30, color: color.cream, background: 'rgba(94,18,22,0.55)'}}>
						{v.center.toUpperCase()}
					</div>
					<svg width={W} height={80}>
						<path d={`M ${W / 2} 0 L ${W / 2} 30 L ${colW / 2} 30 L ${colW / 2} 80`} fill="none" stroke={color.crimsonBright} strokeWidth={3} strokeDasharray={900} strokeDashoffset={900 * (1 - linkP)} />
						<path d={`M ${W / 2} 0 L ${W / 2} 30 L ${W - colW / 2} 30 L ${W - colW / 2} 80`} fill="none" stroke={color.crimsonBright} strokeWidth={3} strokeDasharray={900} strokeDashoffset={900 * (1 - linkP)} />
					</svg>
				</div>
			) : null}
			<div style={{display: 'flex', gap: 40, marginTop: v.center ? 0 : 40}}>
				{box('left', 8)}
				{box('right', 16)}
			</div>
			{v.verdict ? (
				<div style={{marginTop: 40, display: 'flex', justifyContent: 'center'}}>
					<Stamp text={v.verdict} delay={44} size={40} />
				</div>
			) : null}
		</div>
	);
};

/* ------------------------------------------------------------- end card */
export const EndCard: React.FC<V<typeof S.EndCardVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const draw = prog(frame, 0, 30, easeInOut);
	return (
		<div style={{position: 'absolute', left: SAFE.left, width: W, top: 560, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'}}>
			<Logo size={190} draw={draw} />
			<div style={{marginTop: 46, ...rise(frame, 18)}}>
				<Wordmark size={46} />
			</div>
			<div style={{marginTop: 30, fontFamily: font.serif, fontStyle: 'italic', fontSize: 50, color: color.creamDim, ...rise(frame, 26)}}>{v.headline}</div>
			<Rule progress={prog(frame, 30, 24)} width={260} style={{marginTop: 40}} />
			<div style={{marginTop: 34, ...rise(frame, 36)}}>
				<Label size={24} color={color.cream}>{v.cta}</Label>
			</div>
			{v.next ? (
				<div style={{marginTop: 54, ...rise(frame, 44)}}>
					<Label size={20} color={color.muted}>Next case</Label>
					<div style={{fontFamily: font.serif, fontSize: 46, color: color.cream, marginTop: 10}}>{v.next}</div>
				</div>
			) : null}
		</div>
	);
};

/* ------------------------------------------------------------- image */
const TREATMENT: Record<string, string> = {
	archival: 'grayscale(0.9) sepia(0.6) contrast(1.1) brightness(0.9)',
	duotone: 'grayscale(1) contrast(1.15) brightness(0.9) sepia(0.35) hue-rotate(5deg)',
	mono: 'grayscale(1) contrast(1.12)',
	none: 'none',
};

export const ImageScene: React.FC<V<typeof S.ImageVisual>> = ({v}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const {stage, episode} = useScene();
	const t = interpolate(frame, [0, durationInFrames], [0, 1], {extrapolateRight: 'clamp', easing: easeInOut});
	const kb = v.kenBurns;
	const scale = kb === 'in' ? 1.04 + 0.12 * t : kb === 'out' ? 1.16 - 0.12 * t : kb === 'none' ? 1 : 1.12;
	const dx = kb === 'left' ? 4 - 8 * t : kb === 'right' ? -4 + 8 * t : 0;
	const p = prog(frame, 0, 18);
	const full = v.frame === 'full';
	const h = stage.bottom - stage.top;
	const boxH = full ? h - 120 : Math.min(h - 220, 820);
	return (
		<div style={stageBox(stage)}>
			{v.kicker ? <div style={{marginBottom: 18, ...rise(frame, 0)}}><Label size={24}>{v.kicker}</Label></div> : null}
			<div
				style={{
					position: 'relative',
					height: boxH,
					background: full ? 'transparent' : '#EDE3CC',
					padding: full ? 0 : 18,
					paddingBottom: full ? 0 : 64,
					boxShadow: full ? 'none' : '0 40px 80px rgba(0,0,0,0.6)',
					transform: `rotate(${full ? 0 : -1.2 + (1 - p) * -2}deg) translateY(${(1 - p) * 40}px)`,
					opacity: p,
				}}
			>
				<div style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#111'}}>
					<Img
						src={episodeAsset(episode.id, v.src)}
						style={{
							position: 'absolute',
							inset: 0,
							width: '100%',
							height: '100%',
							objectFit: 'cover',
							objectPosition: `${v.focus[0] * 100}% ${v.focus[1] * 100}%`,
							transformOrigin: `${v.focus[0] * 100}% ${v.focus[1] * 100}%`,
							transform: `scale(${scale}) translateX(${dx}%)`,
							filter: TREATMENT[v.treatment],
						}}
					/>
					{v.treatment === 'duotone' ? <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(196,162,92,0.25), rgba(10,10,11,0.35))', mixBlendMode: 'multiply'}} /> : null}
					<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 80% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)'}} />
				</div>
				{!full ? (
					<div style={{position: 'absolute', left: 22, right: 22, bottom: 14, display: 'flex', justifyContent: 'space-between', gap: 16, fontFamily: font.mono, fontSize: 19, color: '#4a4030'}}>
						<span>{v.caption ?? ''}</span>
					</div>
				) : null}
			</div>
			<div style={{marginTop: 18, fontFamily: font.mono, fontSize: 19, color: color.muted, ...rise(frame, 10, {blur: 0})}}>{v.credit}</div>
			{full && v.caption ? <div style={{marginTop: 8, fontFamily: font.serif, fontStyle: 'italic', fontSize: 38, color: color.cream, ...rise(frame, 12)}}>{v.caption}</div> : null}
		</div>
	);
};

/** Optional custom image layer for thumbnails and future visuals. */
export const EpisodeImage: React.FC<{episodeId: string; src: string; style?: React.CSSProperties}> = ({episodeId, src, style}) => (
	<Img src={episodeAsset(episodeId, src)} style={{objectFit: 'cover', ...style}} />
);

export const _fmtDate = fmtDate;

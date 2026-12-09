/**
 * FICTIONAL 3D comedy: "The Blink Tax." Made-up characters and rules only.
 * You get $100,000 every minute you don't blink; Chewbert enforces the fine print (1 blink = lose everything + owe 2x),
 * chops onions to break your streak, and restarts the timer when you blink.
 * Last frame matches frame 0 via PRE = 6 mapFrame. Keyed to samples/blink/timeline.json.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage3D} from '../kit/Stage3D';
import {HERO, POSES, mixPose} from '../kit/Characters3D';
import {B, LivingRoom} from '../kit/Rooms3D';
import {Chewbert} from '../kit/Vending3D';
import {Sign} from '../kit/Buildings3D';
import {Banknote, CashPile, GoldBarStack} from '../kit/Money3D';
import {mixCam, type Cam} from '../kit/City3D';
import {handheld, impact, snapZoom, toStage} from '../kit/CameraFX';
import {Actor, type Motion} from '../kit/Motion3D';
import {Debris, MoneyBurst} from '../kit/Physics3D';
import {clamp01, ease, type Vec3} from '../kit/materials';
import {cueOf, type LotteryTimeline as Timeline} from './LotteryWinner3D';

export type {Timeline};
export const SHOTS = ['hook', 'stack', 'contract', 'onions', 'crash', 'loop'] as const;
export type Shot = (typeof SHOTS)[number];

export const shotCues = (tl: Timeline): Record<Shot, number> => {
const c = {} as Record<Shot, number>;
for (const s of SHOTS) c[s] = s === 'hook' ? 0 : cueOf(tl, s);
return c;
};

export const shotAt = (cues: Record<Shot, number>, frame: number): Shot =>
SHOTS.reduce<Shot>((acc, s) => (frame >= cues[s] ? s : acc), 'hook');

export const PRE = 6;

/** Shared timing anchors for Blink3D and Blink.tsx HUD overlays. */
export const phases = (tl: Timeline) => {
const at = (s: string, w: string) => cueOf(tl, s, w) + 2;
const last = tl.end - 1;
return {
at,
last,
sixMil: at('stack', 'six'),
contractSlam: at('contract', 'slams'),
onionsStart: cueOf(tl, 'onions'),
twitchStart: at('onions', 'twitching'),
sweatDrop: at('crash', 'sweat'),
blinkHit: at('crash', 'blink'),
loopReset: at('loop', 'again'),
mapFrame: (frame: number) => (frame > last - PRE ? frame - last : frame),
};
};

const cam = (p: Vec3, t: Vec3, fov = 46): Cam => ({p, t, fov});
const sm = (x: number) => ease.inOut(clamp01(x));

/** Duct-tape strips worn across the hero's forehead/cheeks in head space. */
const EyeTape: React.FC = () => (
<group position={[0, 0.03, 0.14]}>
<B p={[-0.075, 0.055, 0]} s={[0.07, 0.022, 0.015]} c="#C8CDD4" r={[0, 0, 0.25]} />
<B p={[0.075, 0.055, 0]} s={[0.07, 0.022, 0.015]} c="#C8CDD4" r={[0, 0, -0.25]} />
<B p={[-0.075, -0.055, 0]} s={[0.07, 0.022, 0.015]} c="#C8CDD4" r={[0, 0, -0.2]} />
<B p={[0.075, -0.055, 0]} s={[0.07, 0.022, 0.015]} c="#C8CDD4" r={[0, 0, 0.2]} />
</group>
);

/** Low-poly onion prop for Chewbert's sabotage beat. */
const OnionProp: React.FC<{spin?: number}> = ({spin = 0}) => (
<group rotation={[0, spin, 0]}>
<mesh position={[0, 0.04, 0]}>
<dodecahedronGeometry args={[0.09, 0]} />
<meshStandardMaterial color="#B97A3D" roughness={0.6} />
</mesh>
<B p={[0, 0.14, 0]} s={[0.025, 0.07, 0.025]} c="#4E8B3D" />
</group>
);

export const Blink3D: React.FC<{width: number; height: number; tl: Timeline}> = ({width, height, tl}) => {
const rawFrame = useCurrentFrame();
const P = phases(tl);
const fr = P.mapFrame(rawFrame);
const cues = shotCues(tl);
const shot = fr < 0 ? 'hook' : shotAt(cues, fr);
const local = Math.max(0, fr - cues[shot]);

// Hero state across shots
const hasTape = fr >= cues.stack - 2 || fr < 0;
const blinked = fr >= P.blinkHit && fr < P.loopReset;
const twitching = fr >= P.twitchStart && fr < P.blinkHit;
const twitchBlink = twitching && Math.sin(fr * 1.9) > 0.92;

let heroExpression: 'neutral' | 'happy' | 'worried' | 'shocked' | 'angry' | 'smug' = 'shocked';
let heroPose = POSES.shocked;
if (shot === 'hook') {
heroExpression = 'smug';
heroPose = POSES.holdMoney;
} else if (shot === 'stack') {
heroExpression = 'happy';
heroPose = POSES.cheer;
} else if (shot === 'contract') {
heroExpression = 'shocked';
heroPose = POSES.shocked;
} else if (shot === 'onions') {
heroExpression = 'worried';
heroPose = mixPose(POSES.panic, POSES.shocked, 0.5 + 0.5 * Math.sin(local * 0.4));
} else if (shot === 'crash') {
heroExpression = blinked ? 'angry' : 'worried';
heroPose = blinked ? POSES.panic : POSES.worried;
} else if (shot === 'loop') {
heroExpression = 'smug';
heroPose = POSES.holdMoney;
}

const heroMotion: Motion = {
position: [-0.45, 0, 0.4],
facing: 0.28,
pose: heroPose,
squash: blinked ? -0.12 * Math.max(0, 1 - (fr - P.blinkHit) / 8) : 0,
};

// Chewbert state & placement (elevated on a crate so his face stays cleanly in the 340..1050px safe zone)
const chewX = shot === 'contract' ? 0.42 : shot === 'onions' ? 0.25 : 0.62;
const chewZ = shot === 'onions' ? 0.55 : 0.45;
const chewFacing = shot === 'onions' ? -0.85 : -0.45;
const chewFace = shot === 'contract' || shot === 'crash' ? 'smug' : 'chew';

// Camera framing per shot (subjects centered around y = 1.05..1.25m -> screen y ~ 550..850px)
let camera: Cam = cam([0.05, 1.32, 2.55], [0.05, 1.12, 0.4], 44);
if (shot === 'hook') {
const t = sm(local / 45);
camera = mixCam(
cam([0.05, 1.32, 2.35], [0.05, 1.15, 0.4], 42),
cam([0.12, 1.35, 2.65], [0.05, 1.12, 0.4], 45),
t,
);
} else if (shot === 'stack') {
camera = mixCam(
cam([-0.15, 1.45, 3.15], [0.05, 1.05, 0.3], 48),
cam([0.15, 1.35, 2.85], [0.05, 1.1, 0.3], 46),
sm(local / 55),
);
} else if (shot === 'contract') {
camera = cam([0.2, 1.38, 2.45], [0.22, 1.2, 0.35], 42);
camera = snapZoom(camera, fr, P.contractSlam, 0.82, 5);
camera = impact(camera, fr, P.contractSlam, 1.2, 10);
} else if (shot === 'onions') {
camera = mixCam(
cam([-0.1, 1.36, 2.15], [-0.12, 1.22, 0.45], 40),
cam([-0.22, 1.4, 1.85], [-0.28, 1.26, 0.42], 36),
sm(local / 65),
);
} else if (shot === 'crash') {
camera = cam([-0.25, 1.38, 1.95], [-0.25, 1.24, 0.4], 38);
camera = snapZoom(camera, fr, P.blinkHit, 0.78, 4);
camera = impact(camera, fr, P.blinkHit, 1.6, 14);
} else if (shot === 'loop') {
const t = sm(local / Math.max(1, P.last - cues.loop));
camera = mixCam(
cam([0.15, 1.35, 2.55], [0.05, 1.12, 0.4], 44),
cam([0.05, 1.32, 2.35], [0.05, 1.15, 0.4], 42),
t,
);
}
camera = handheld(camera, fr, 0.45, 44);

// Cash pile level grows until blinkHit, then vanishes on reset
const pileLevel =
fr >= P.blinkHit && fr < P.loopReset
? 0
: fr >= cues.stack
? Math.min(1, 0.35 + ((fr - cues.stack) / Math.max(1, P.blinkHit - cues.stack)) * 0.65)
: 0.3;

// Contract board drops in at contractSlam
const contractDrop =
fr >= P.contractSlam && fr < P.onionsStart
? ease.out(clamp01((fr - P.contractSlam) / 6))
: 0;

// Sweat drop falling toward hero's eye right before blinkHit
const sweatActive = fr >= P.sweatDrop && fr <= P.blinkHit;
const sweatT = sweatActive ? clamp01((fr - P.sweatDrop) / Math.max(1, P.blinkHit - P.sweatDrop)) : 0;

return (
<Stage3D
width={width}
height={height}
camera={toStage(camera)}
look="day"
lowPoly
dim={0.82}
floor={0}
sky="#BFE3F2"
ground="#7DAF6A"
fogNear={80}
fogFar={350}
far={450}
avoid={false}
alarm={blinked ? Math.max(0, 1 - (fr - P.blinkHit) / 24) : 0}
>
<LivingRoom frame={fr} />

{/* Hero ("You") */}
<Actor
{...HERO}
m={heroMotion}
expression={heroExpression}
blink={blinked || twitchBlink}
headProp={hasTape ? <EyeTape /> : undefined}
rightHand={shot === 'hook' || shot === 'loop' ? <Banknote scale={1.1} /> : undefined}
/>

{/* Crate podium + Chewbert */}
<group position={[chewX, 0, chewZ]}>
<B p={[0, 0.22, 0]} s={[0.68, 0.44, 0.68]} c="#9C6B3B" />
<group position={[0, 0.44, 0]} rotation={[0, chewFacing, 0]} scale={0.95}>
<Chewbert
frame={fr}
face={chewFace}
chewing={shot !== 'onions'}
headTurn={shot === 'onions' ? -0.35 : 0.15}
headTilt={shot === 'contract' ? 0.12 : 0}
mouth={
shot === 'onions' ? (
<OnionProp spin={fr * 0.15} />
) : (
<Banknote scale={0.85} bend={0.3} />
)
}
/>
</group>
</group>

{/* Growing Cash Pile + Gold Bars */}
<group position={[0.02, 0, -0.25]}>
<CashPile level={pileLevel} width={1.35} depth={0.95} height={0.85} showEmpty={blinked} seed="blink-pile" />
{pileLevel > 0.65 && <group position={[0.75, 0, 0.1]}><GoldBarStack base={3} rows={1} /></group>}
</group>

{/* Fine-Print Contract Sign (includes subtle 2010 comment-bait detail) */}
{contractDrop > 0 && (
<group position={[0.25, 1.55 + (1 - contractDrop) * 1.8, -0.15]} rotation={[0, -0.12, 0]}>
<Sign
p={[0, 0, 0]}
w={1.45}
h={0.88}
text={'FINE PRINT (2010)\n1 BLINK = LOSE ALL\n+ OWE DOUBLE (-$28M)'}
lit
opts={{fg: '#FFF7D6', bg: '#9E1422', face: 'sans', weight: 900, border: '#FFD400'}}
res={140}
/>
</group>
)}

{/* Falling Sweat Drop in Crash Shot */}
{sweatActive && (
<mesh position={[-0.36, 1.56 - sweatT * 0.13, 0.56]}>
<sphereGeometry args={[0.022, 8, 8]} />
<meshStandardMaterial color="#4CC9F0" roughness={0.15} />
</mesh>
)}

{/* Money bursts on payouts */}
<MoneyBurst center={[0.05, 0.9, 0.1]} frame={fr} at={2} bills={22} coins={10} power={0.9} seed="b1" />
<MoneyBurst center={[0.05, 1.0, 0.1]} frame={fr} at={P.sixMil} bills={34} coins={16} power={1.15} seed="b2" />

{/* Onion particles during sabotage */}
{fr >= P.onionsStart && fr < P.blinkHit && (
<Debris
center={[0.1, 1.05, 0.45]}
n={16}
frame={fr}
at={P.onionsStart}
opts={{gravity: 0.35, drag: 1.4}}
piece={(i) => (
<mesh>
<boxGeometry args={[0.04, 0.04, 0.02]} />
<meshStandardMaterial color={i % 2 === 0 ? '#E9D8A6' : '#8AC926'} />
</mesh>
)}
/>
)}
</Stage3D>
);
};

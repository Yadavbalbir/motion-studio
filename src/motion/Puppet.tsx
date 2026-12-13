import { clamp } from "./core";

/**
 * A friendly cartoon developer (soft-shaded "sticker" style): big head, large eyes behind dev glasses, a full neat beard,
 * tidy hair, a blue tee with a </> mark and the sudoengineer.ai print with a verified tick, puffy pill sleeves.
 * Built from parts so it can gesture: each arm has a shoulder and an elbow angle plus a hand shape. Poses blend smoothly,
 * the mouth opens with the voice's loudness, the eyes blink and glance, and the body keeps a small idle sway.
 */
export type HandKind = "open" | "point" | "thumb" | "fist" | "count";
export interface ArmPose { up: number; fore: number; hand: HandKind; n?: number }
export interface Pose { L: ArmPose; R: ArmPose; tilt?: number; brow?: number; wave?: number; look?: [number, number] }

// Angles in degrees, screen coordinates (0 = right, 90 = down, 180 = left, 270 = up). L = viewer's left arm.
export const POSES = {
  rest: { L: { up: 112, fore: 100, hand: "open" }, R: { up: 68, fore: 80, hand: "open" } },
  explain: { L: { up: 142, fore: 252, hand: "open" }, R: { up: 38, fore: 288, hand: "open" }, tilt: -2 },
  handsUp: { L: { up: 160, fore: 246, hand: "open" }, R: { up: 20, fore: 294, hand: "open" }, brow: 1, tilt: 2, look: [0, -3] },
  pointR: { L: { up: 112, fore: 100, hand: "open" }, R: { up: 330, fore: 310, hand: "point" }, tilt: 4, look: [8, -5] },
  pointL: { L: { up: 210, fore: 230, hand: "point" }, R: { up: 68, fore: 80, hand: "open" }, tilt: -4, look: [-8, -5] },
  one: { L: { up: 112, fore: 100, hand: "open" }, R: { up: 24, fore: 278, hand: "count", n: 1 }, tilt: 3, look: [4, -4] },
  two: { L: { up: 112, fore: 100, hand: "open" }, R: { up: 24, fore: 278, hand: "count", n: 2 }, tilt: 3, look: [4, -4] },
  three: { L: { up: 112, fore: 100, hand: "open" }, R: { up: 24, fore: 278, hand: "count", n: 3 }, tilt: -2, look: [4, -4] },
  four: { L: { up: 112, fore: 100, hand: "open" }, R: { up: 24, fore: 278, hand: "count", n: 4 }, tilt: 2, brow: .5, look: [4, -4] },
  five: { L: { up: 112, fore: 100, hand: "open" }, R: { up: 24, fore: 278, hand: "open" }, tilt: 3, brow: .6, look: [4, -4] },
  wag: { L: { up: 112, fore: 100, hand: "open" }, R: { up: 18, fore: 276, hand: "count", n: 1 }, wave: 14, tilt: -3, brow: 1, look: [2, -2] },
  thumb: { L: { up: 112, fore: 100, hand: "open" }, R: { up: 56, fore: 284, hand: "thumb" }, tilt: 3, brow: .5, look: [2, 0] },
  shrug: { L: { up: 158, fore: 206, hand: "open" }, R: { up: 22, fore: 334, hand: "open" }, brow: 1, tilt: -3 },
  wave: { L: { up: 112, fore: 100, hand: "open" }, R: { up: 345, fore: 282, hand: "open" }, wave: 16, tilt: 3 },
} satisfies Record<string, Pose>;
export type PoseName = keyof typeof POSES;

const OUT = "#2a1a12", SKIN = "#dfa173", SKIN_D = "#c07f52", SKIN_HI = "#f1bf93";
const HAIR = "#1a1311", HAIR_HI = "#7a6a62", BEARD = "#1d1511", FRAME = "#2a2321";
const TEE = "#3b6be0", TEE_D = "#2547ad", TEE_HI = "#6890f0", COLLAR = "#5a85ec", TICK = "#1d9bf0";
const SH_L = [420, 1524] as const, SH_R = [660, 1524] as const, SR = 31, UPPER = 142, FORE = 132, PILL = 112;
const ARM_W = 30;

const rad = (d: number) => d * Math.PI / 180;
const lerpAngle = (a: number, b: number, u: number) => { const d = ((b - a + 540) % 360) - 180; return a + d * u; };
const ease = (u: number) => { const t = clamp(u); return t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; };

/** The pose at time t from a cue list [[time, pose], ...] (each change blends over `blend` seconds). */
export function poseAt(cues: [number, PoseName][], t: number, blend = .38): { a: Pose; b: Pose; u: number } {
  let k = 0;
  for (let i = 0; i < cues.length; i++) if (t >= cues[i][0]) k = i;
  const b = POSES[cues[k][1]] as Pose, a = POSES[cues[Math.max(0, k - 1)][1]] as Pose;
  return { a, b, u: k === 0 ? 1 : ease((t - cues[k][0]) / blend) };
}

function blendArm(a: ArmPose, b: ArmPose, u: number): ArmPose {
  return { up: lerpAngle(a.up, b.up, u), fore: lerpAngle(a.fore, b.fore, u), hand: u < .5 ? a.hand : b.hand, n: u < .5 ? a.n : b.n };
}

/** A hand in local coordinates: wrist at the origin, fingers pointing up (-y). Drawn big and friendly. */
function Hand({ kind, n = 1 }: { kind: HandKind; n?: number }) {
  const fingers: [number, number, number][] = []; // [x, length, spread angle]
  const all: [number, number, number][] = [[-18, 40, -.34], [-6, 48, -.11], [6, 47, .1], [18, 38, .32]];
  if (kind === "open") fingers.push(...all);
  if (kind === "point") fingers.push([-12, 56, 0]);
  if (kind === "count") fingers.push(...all.slice(0, Math.min(4, n)).map(([x, l]) => [x, l, 0] as [number, number, number]));
  const thumb = kind === "open" ? [-22, -18, -48, -44] : kind === "thumb" ? [-14, -42, -14, -96] : [-24, -22, -4, -36];
  const palm = "M -26 -6 Q -30 -40 -24 -50 Q 0 -58 24 -50 Q 30 -40 26 -6 Q 0 6 -26 -6 Z";
  const parts = (c: string, extra: number) => <g stroke={c} strokeLinecap="round" fill={c}>
    {fingers.map(([x, l, a], i) => <line key={i} x1={x * .9} y1={-46} x2={x + Math.sin(a) * l} y2={-46 - Math.cos(a) * l} strokeWidth={15 + extra} />)}
    <line x1={thumb[0]} y1={thumb[1]} x2={thumb[2]} y2={thumb[3]} strokeWidth={16 + extra} />
    <path d={palm} strokeWidth={extra} strokeLinejoin="round" />
  </g>;
  return <g>
    {parts(OUT, 7)}
    {parts(SKIN, 0)}
    {kind !== "open" && <path d="M -20 -36 Q -6 -42 8 -36 M -18 -22 Q -4 -28 10 -22" stroke={SKIN_D} strokeWidth={3.5} fill="none" strokeLinecap="round" />}
    {kind === "open" && <path d="M -10 -20 Q 2 -12 14 -22" stroke={SKIN_D} strokeWidth={3} fill="none" strokeLinecap="round" opacity={.7} />}
  </g>;
}

function armGeom(side: "L" | "R", pose: ArmPose, t: number, wave: number) {
  const [sx, sy] = side === "L" ? SH_L : SH_R;
  const fore = pose.fore + (side === "R" ? 1 : -1) * wave * Math.sin(t * 9);
  const ex = sx + Math.cos(rad(pose.up)) * UPPER, ey = sy + Math.sin(rad(pose.up)) * UPPER;
  const wx = ex + Math.cos(rad(fore)) * FORE, wy = ey + Math.sin(rad(fore)) * FORE;
  return { sx, sy, ex, ey, wx, wy, fore };
}

/** Arm skin (upper arm under the sleeve, forearm), the smartwatch on the left wrist, and the hand. */
function Arm({ side, pose, t, wave }: { side: "L" | "R"; pose: ArmPose; t: number; wave: number }) {
  const { sx, sy, ex, ey, wx, wy, fore } = armGeom(side, pose, t, wave);
  return <g>
    <line x1={sx} y1={sy} x2={ex} y2={ey} stroke={OUT} strokeWidth={ARM_W + 7} strokeLinecap="round" />
    <line x1={ex} y1={ey} x2={wx} y2={wy} stroke={OUT} strokeWidth={ARM_W + 6} strokeLinecap="round" />
    <line x1={sx} y1={sy} x2={ex} y2={ey} stroke={SKIN} strokeWidth={ARM_W} strokeLinecap="round" />
    <line x1={ex} y1={ey} x2={wx} y2={wy} stroke={SKIN} strokeWidth={ARM_W - 1} strokeLinecap="round" />
    <g transform={`translate(${ex} ${ey}) rotate(${fore})`}>
      <line x1={6} y1={side === "R" ? 8 : -8} x2={FORE - 8} y2={side === "R" ? 8 : -8} stroke={SKIN_D} strokeWidth={6} strokeLinecap="round" opacity={.5} />
      {side === "L" && <g transform={`translate(${FORE - 22} 0)`}>
        <rect x={-9} y={-21} width={18} height={42} rx={6} fill="#1b1d22" />
        <rect x={-13} y={-14} width={26} height={28} rx={8} fill="#22252b" stroke="#111" strokeWidth={3} />
        <rect x={-9} y={-10} width={18} height={20} rx={5} fill="#0f1d2e" />
        <path d="M -5 2 L -1 -4 L 2 1 L 6 -5" stroke="#7fd4ff" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>}
    </g>
    <g transform={`translate(${wx} ${wy}) rotate(${fore + 90}) ${side === "L" ? "scale(-1 1)" : ""}`}><Hand kind={pose.hand} n={pose.n} /></g>
  </g>;
}

/** A puffy pill sleeve. Its round inner end is the shoulder ball, so it turns with the arm and stays on the body. */
function Sleeve({ side, pose }: { side: "L" | "R"; pose: ArmPose }) {
  const [sx, sy] = side === "L" ? SH_L : SH_R;
  const h = SR;
  return <g transform={`translate(${sx} ${sy}) rotate(${pose.up})`}>
    <path d={`M 0 ${-h} L ${PILL - h} ${-h} A ${h} ${h} 0 0 1 ${PILL - h} ${h} L 0 ${h} A ${h} ${h} 0 0 1 0 ${-h} Z`} fill="url(#pp-pill)" />
    <path d={`M ${-h * .5} ${-h * .87} Q 0 ${-h} ${PILL - h} ${-h} A ${h} ${h} 0 0 1 ${PILL - h} ${h} L ${h * .2} ${h}`} stroke={OUT} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d={`M ${PILL - h - 6} ${-h + 3} Q ${PILL - h + 4} 0 ${PILL - h - 6} ${h - 3}`} stroke={TEE_D} strokeWidth={4} fill="none" strokeLinecap="round" />
    <path d={`M 6 ${-h * .52} L ${PILL - h - 16} ${-h * .52}`} stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={.22} />
  </g>;
}

/** Eyes open (1) or shut (0): a quick blink every few seconds, on an uneven but deterministic rhythm. */
function eyeOpen(t: number) {
  const gaps = [3.1, 2.4, 3.8, 2.9], cycle = gaps.reduce((x, y) => x + y, 0);
  let p = ((t % cycle) + cycle) % cycle;
  for (const g of gaps) { if (p < g) break; p -= g; }
  return p < .16 ? Math.max(.08, Math.abs(p - .08) / .08) : 1;
}

/** A big round cartoon eye; dir = -1 for the viewer's left eye, 1 for the right (sets the lash side). */
function Eye({ id, cx, cy, dir, open, look }: { id: string; cx: number; cy: number; dir: number; open: number; look: [number, number] }) {
  const ix = cx + look[0] * .8, iy = cy + 1 + look[1] * .6;
  return <g transform={`translate(0 ${cy}) scale(1 ${open}) translate(0 ${-cy})`}>
    <clipPath id={id}><ellipse cx={cx} cy={cy} rx={20} ry={19} /></clipPath>
    <ellipse cx={cx} cy={cy} rx={20} ry={19} fill="#fffaf4" />
    <g clipPath={`url(#${id})`}>
      <circle cx={ix} cy={iy} r={12.5} fill="url(#pp-iris)" />
      <circle cx={ix} cy={iy} r={6} fill="#120a06" />
      <circle cx={ix - 4.5} cy={iy - 4.5} r={3.6} fill="#fff" />
      <circle cx={ix + 4} cy={iy + 4} r={1.6} fill="#fff" opacity={.8} />
      <ellipse cx={cx} cy={cy - 20} rx={22} ry={8} fill={SKIN_D} opacity={.25} />
    </g>
    <path d={`M ${cx - 22} ${cy + 1} Q ${cx - 18} ${cy - 22} ${cx} ${cy - 21} Q ${cx + 18} ${cy - 22} ${cx + 22} ${cy + 1}`} stroke={OUT} strokeWidth={4.5} fill="none" strokeLinecap="round" />
  </g>;
}

/** The verified badge: a scalloped blue rosette with a white tick and a thin white ring so it reads on the blue tee. */
function Tick({ x, y, r }: { x: number; y: number; r: number }) {
  const pts = Array.from({ length: 24 }, (_, k) => { const a = k / 24 * Math.PI * 2, rr = k % 2 ? r * .86 : r; return `${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`; });
  return <g>
    <polygon points={pts.join(" ")} fill={TICK} stroke="#fff" strokeWidth={r * .22} strokeLinejoin="round" paintOrder="stroke" />
    <path d={`M ${x - r * .42} ${y + r * .02} L ${x - r * .12} ${y + r * .32} L ${x + r * .44} ${y - r * .3}`} stroke="#fff" strokeWidth={r * .2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </g>;
}

const FACE = "M 540 1168 C 614 1168 656 1226 656 1300 C 656 1376 616 1440 540 1448 C 464 1440 424 1376 424 1300 C 424 1226 466 1168 540 1168 Z";
const BODY = "M 410 1508 Q 418 1484 452 1482 L 628 1482 Q 662 1484 670 1508 L 688 1960 L 392 1960 Z";

export function Puppet({ cues, t, mouth, x = 0, y = 0, scale = 1 }: { cues: [number, PoseName][]; t: number; mouth: number; x?: number; y?: number; scale?: number }) {
  const { a, b, u } = poseAt(cues, t);
  const L = blendArm(a.L, b.L, u), R = blendArm(a.R, b.R, u);
  const wave = (a.wave ?? 0) * (1 - u) + (b.wave ?? 0) * u;
  const tilt = (a.tilt ?? 0) * (1 - u) + (b.tilt ?? 0) * u + Math.sin(t * .9) * 1.6;
  const brow = (a.brow ?? 0) * (1 - u) + (b.brow ?? 0) * u;
  const sway = Math.sin(t * 1.3) * 1.1, bob = -mouth * 3 + Math.sin(t * 2.1) * 1.6;
  const m = clamp(mouth);
  const lk = (p: Pose) => p.look ?? [0, 0];
  const look: [number, number] = [lk(a)[0] * (1 - u) + lk(b)[0] * u, lk(a)[1] * (1 - u) + lk(b)[1] * u];
  const open = eyeOpen(t);
  const by = brow * 10;
  const mb = 1420 + m * 16; // bottom of the open mouth
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <defs>
      <radialGradient id="pp-skin" cx=".42" cy=".38" r=".72"><stop offset="0" stopColor={SKIN_HI} /><stop offset=".55" stopColor={SKIN} /><stop offset="1" stopColor={SKIN_D} /></radialGradient>
      <radialGradient id="pp-iris" cx=".4" cy=".35"><stop offset="0" stopColor="#9a6234" /><stop offset=".65" stopColor="#5a3417" /><stop offset="1" stopColor="#2c170a" /></radialGradient>
      <linearGradient id="pp-tee" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={TEE_HI} /><stop offset=".42" stopColor={TEE} /><stop offset="1" stopColor={TEE_D} /></linearGradient>
      <linearGradient id="pp-pill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={TEE_HI} /><stop offset=".5" stopColor={TEE} /><stop offset="1" stopColor={TEE_D} /></linearGradient>
      <linearGradient id="pp-beard" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BEARD} stopOpacity=".55" /><stop offset=".3" stopColor={BEARD} /><stop offset="1" stopColor={BEARD} /></linearGradient>
      <linearGradient id="pp-lens" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity=".35" /><stop offset=".5" stopColor="#cfe6ff" stopOpacity=".08" /><stop offset="1" stopColor="#ffffff" stopOpacity=".18" /></linearGradient>
    </defs>
    <g transform={`rotate(${sway} 540 1950)`}>
      {/* neck */}
      <path d="M 514 1410 L 514 1494 Q 540 1508 566 1494 L 566 1410 Z" fill={SKIN} stroke={OUT} strokeWidth={4} />
      <path d="M 514 1410 L 566 1410 L 566 1462 Q 540 1480 514 1462 Z" fill={SKIN_D} opacity={.6} />
      {/* blue tee: body + round shoulders outlined as one shape, then the print */}
      <path d={BODY} fill="none" stroke={OUT} strokeWidth={8} strokeLinejoin="round" />
      <circle cx={SH_L[0]} cy={SH_L[1]} r={SR} fill="none" stroke={OUT} strokeWidth={8} />
      <circle cx={SH_R[0]} cy={SH_R[1]} r={SR} fill="none" stroke={OUT} strokeWidth={8} />
      <path d={BODY} fill="url(#pp-tee)" />
      <circle cx={SH_L[0]} cy={SH_L[1]} r={SR} fill={TEE} />
      <circle cx={SH_R[0]} cy={SH_R[1]} r={SR} fill={TEE_D} />
      <path d="M 640 1520 Q 664 1700 676 1960 L 688 1960 L 670 1508 Z" fill={TEE_D} opacity={.5} />
      <path d="M 500 1484 Q 540 1522 580 1484" stroke={COLLAR} strokeWidth={13} fill="none" strokeLinecap="round" />
      <path d="M 494 1480 Q 540 1532 586 1480" stroke={OUT} strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <path d="M 506 1482 Q 540 1512 574 1482" stroke={OUT} strokeWidth={3} fill="none" strokeLinecap="round" opacity={.6} />
      <text x={540} y={1636} textAnchor="middle" fontFamily="Menlo, 'SF Mono', monospace" fontWeight={700} fontSize={42} fill="#fff" opacity={.5}>&lt;/&gt;</text>
      <text x={526} y={1690} textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={700} fontSize={24} letterSpacing={-.2} fill="#fff">sudoengineer.ai</text>
      <Tick x={643} y={1682} r={12} />
      <path d="M 470 1840 Q 520 1856 566 1846 M 452 1760 Q 470 1800 466 1840" stroke={TEE_D} strokeWidth={4} fill="none" strokeLinecap="round" opacity={.6} />
      <Arm side="L" pose={L} t={t} wave={wave} />
      <Arm side="R" pose={R} t={t} wave={wave} />
      <Sleeve side="L" pose={L} />
      <Sleeve side="R" pose={R} />
      {/* head */}
      <g transform={`translate(0 ${bob}) rotate(${tilt} 540 1440)`}>
        {[[426, 1], [654, -1]].map(([ex, d]) => <g key={ex}>
          <ellipse cx={ex} cy={1310} rx={17} ry={26} fill={SKIN} stroke={OUT} strokeWidth={4} />
          <path d={`M ${ex + d * 4} 1298 Q ${ex - d * 6} 1310 ${ex + d * 3} 1324`} stroke={SKIN_D} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>)}
        <path d={FACE} fill="url(#pp-skin)" stroke={OUT} strokeWidth={4.5} />
        {/* soft shade under the hairline */}
        <path d="M 444 1244 Q 470 1214 540 1218 Q 610 1214 636 1244 Q 600 1232 540 1236 Q 480 1232 444 1244 Z" fill={SKIN_D} opacity={.35} />
        {/* full neat beard (moustache included), then a few strands for texture */}
        <path d="M 425 1300 L 438 1300 C 442 1350 458 1380 486 1384 Q 512 1384 540 1376 Q 568 1384 594 1384 C 622 1380 638 1350 642 1300 L 655 1300 C 658 1390 614 1462 540 1468 C 466 1462 422 1390 425 1300 Z" fill="url(#pp-beard)" stroke={OUT} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M 494 1384 Q 518 1368 540 1376 Q 562 1368 586 1384 Q 562 1380 540 1386 Q 518 1380 494 1384 Z" fill={BEARD} />
        <path d="M 470 1424 Q 478 1440 490 1448 M 540 1444 L 540 1460 M 610 1424 Q 602 1440 590 1448 M 448 1390 Q 452 1406 462 1416 M 632 1390 Q 628 1406 618 1416 M 512 1440 L 516 1454 M 568 1440 L 564 1454" stroke="#4a3a32" strokeWidth={3} strokeLinecap="round" fill="none" opacity={.8} />
        {/* smile: lower lip, mouth, upper teeth, tongue when open */}
        <path d={`M 512 1404 Q 540 ${mb + 12} 568 1404 Z`} fill="#b96a5e" />
        <path d={`M 502 1390 Q 540 ${1400 + m * 2} 578 1390 Q ${572 - m * 2} ${mb - 4} 540 ${mb} Q ${508 + m * 2} ${mb - 4} 502 1390 Z`} fill="#4a1410" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
        <path d={`M 508 1392 Q 540 ${1402 + m * 2} 572 1392 L 567 ${1403 + m * 1.5} Q 540 ${1412 + m * 2} 513 ${1403 + m * 1.5} Z`} fill="#fff" />
        <ellipse cx={540} cy={mb - 5} rx={14 + m * 5} ry={3 + m * 3} fill="#d9645e" />
        {/* hair: neat short cut with a little volume, strands catching the light */}
        <path d="M 423 1300 C 410 1224 444 1146 540 1140 C 636 1134 672 1214 657 1300 C 652 1252 642 1230 620 1220 C 590 1206 562 1214 540 1218 C 514 1206 484 1208 462 1222 C 438 1236 428 1262 423 1300 Z" fill={HAIR} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
        <path d="M 462 1166 C 500 1132 590 1126 636 1170 C 600 1150 540 1148 500 1170 Z" fill={HAIR} />
        <path d="M 456 1204 Q 486 1166 548 1156 M 496 1208 Q 530 1176 600 1170 M 550 1212 Q 590 1186 638 1196 M 436 1250 Q 444 1212 474 1190" stroke={HAIR_HI} strokeWidth={3.5} strokeLinecap="round" fill="none" opacity={.85} />
        {/* brows */}
        <path d={`M 470 ${1252 - by} Q 496 ${1232 - by * 1.3} 528 ${1244 - by}`} stroke={HAIR} strokeWidth={12} strokeLinecap="round" fill="none" />
        <path d={`M 610 ${1252 - by} Q 584 ${1232 - by * 1.3} 552 ${1244 - by}`} stroke={HAIR} strokeWidth={12} strokeLinecap="round" fill="none" />
        <Eye id="pp-eye-l" cx={500} cy={1296} dir={-1} open={open} look={look} />
        <Eye id="pp-eye-r" cx={580} cy={1296} dir={1} open={open} look={look} />
        {/* nose */}
        <path d="M 546 1306 Q 556 1336 554 1346 Q 546 1354 536 1350 Z" fill={SKIN_D} opacity={.4} />
        <path d="M 526 1346 Q 532 1358 540 1356 Q 548 1358 554 1346" stroke={OUT} strokeWidth={3.5} fill="none" strokeLinecap="round" />
        <ellipse cx={538} cy={1340} rx={6} ry={4.5} fill={SKIN_HI} opacity={.85} />
        {/* dev glasses: rounded-rectangle frames, clear lenses with a soft glare */}
        <path d="M 462 1290 L 430 1296 M 618 1290 L 650 1296" stroke={FRAME} strokeWidth={5} strokeLinecap="round" />
        {[462, 546].map((lx) => <g key={lx}>
          <rect x={lx} y={1262} width={72} height={64} rx={22} fill="url(#pp-lens)" />
          <path d={`M ${lx + 16} 1314 L ${lx + 36} 1276`} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={.35} />
          <rect x={lx} y={1262} width={72} height={64} rx={22} fill="none" stroke={FRAME} strokeWidth={6} />
        </g>)}
        <path d="M 534 1286 Q 540 1278 546 1286" stroke={FRAME} strokeWidth={5} fill="none" strokeLinecap="round" />
      </g>
    </g>
  </g>;
}

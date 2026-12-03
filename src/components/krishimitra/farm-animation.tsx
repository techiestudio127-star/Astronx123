"use client";

/**
 * KrishiMitra AI — landing hero animation.
 *
 * One seamless 16s master loop told with pure SVG + CSS keyframes
 * (transform/opacity only — GPU friendly, no JS timers, no animation libs):
 *
 *   Stage A  0–12%  farmer walks in from the left with a seed bag
 *                   (leg/arm swing, body bob, parallax hills drift)
 *   Stage B 12–26%  stops at the soil patch, bends forward, taps the bag,
 *                   3 seeds arc (parabola + spin) onto 3 mounds + dust puffs
 *   Stage C 26–42%  storm tint dims the sky, rain cloud drifts in from the
 *                   top-right, 14 staggered drops fall, farmer tilts head up
 *                   and opens an umbrella, puddle ripples appear
 *   Stage D 42–52%  cloud drifts out, sky brightens, sun rises behind the
 *                   hills with slowly rotating / pulsing rays, golden tint
 *   Stage E 52–88%  middle seed germinates: root wiggles, stem grows
 *                   (scaleY, origin bottom), 6 elastic leaves pop
 *                   alternately, bud blooms into flower + 2 fruits, plant
 *                   sways ±1.5deg, butterfly loops the plant
 *   Stage F 88–100% radial glow + sparkles around the plant, calm hold,
 *                   farmer walks off left, scene fades for a natural restart
 *
 * Every animated element uses animation-duration: 16s + infinite, with the
 * stage choreography encoded as percentages of its own @keyframes. All CSS
 * lives in the injected <style> below using the unique `kfa-` prefix.
 * Under prefers-reduced-motion the animated group is hidden and a static
 * final-pose duplicate group is shown instead (same SVG box → zero layout
 * shift).
 */

const fmt = (t: number): string => `${Math.round(t * 100) / 100}%`;

/* ------------------------------------------------------------------ */
/* Keyframe string builders (evaluated once at module load)            */
/* ------------------------------------------------------------------ */

/** Walking limbs: swing during 0–12% walk-in and 88–100% walk-out, idle in between. */
function limbKeyframes(name: string, phase: 1 | -1, amp: number): string {
  const frames: string[] = [];
  const swing = "animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1);";
  for (let k = 0; k < 8; k++) {
    const t = k * 1.5;
    const v = (k % 2 === 0 ? phase : -phase) * amp;
    frames.push(`${fmt(t)}% { transform: rotate(${v}deg); ${swing} }`);
  }
  frames.push(`12%, 88% { transform: rotate(0deg); ${swing} }`);
  for (let k = 1; k <= 7; k++) {
    const t = 88 + k * 1.5;
    const v = (k % 2 === 1 ? -phase : phase) * amp;
    frames.push(`${fmt(t)}% { transform: rotate(${v}deg); ${swing} }`);
  }
  frames.push(`100% { transform: rotate(${phase * amp}deg); }`);
  return `@keyframes ${name} { ${frames.join(" ")} }`;
}

/** Body bob: 4 bounces per walk phase + subtle breathing while idle. 0% === 100%. */
function bobKeyframes(): string {
  const frames: string[] = [];
  for (let k = 0; k < 8; k++) {
    const t = k * 1.5;
    frames.push(`${fmt(t)}% { transform: translateY(0px); }`);
    frames.push(`${fmt(t + 0.75)}% { transform: translateY(-3px); }`);
  }
  frames.push(`12% { transform: translateY(0px); }`);
  const breath: Array<[number, number]> = [
    [31, 0], [33, -1.5], [35, 0],
    [53, 0], [55, -1.5], [57, 0],
    [74, 0], [76, -1.5], [78, 0],
  ];
  for (const [t, y] of breath) frames.push(`${fmt(t)}% { transform: translateY(${y}px); }`);
  for (let k = 0; k < 8; k++) {
    const t = 88 + k * 1.5;
    frames.push(`${fmt(t)}% { transform: translateY(0px); }`);
    frames.push(`${fmt(t + 0.75)}% { transform: translateY(-3px); }`);
  }
  frames.push(`100% { transform: translateY(0px); }`);
  return `@keyframes kfa-farmer-bob { ${frames.join(" ")} }`;
}

/** Two raindrop falls inside the storm window (29.9%→39%), phase-staggered. */
function dropKeyframes(name: string, phase: number): string {
  const frames: string[] = ["0% { opacity: 0; transform: translateY(-18px); }"];
  for (let c = 0; c < 2; c++) {
    const s = 29.9 + phase + c * 3.6;
    frames.push(`${fmt(s - 0.3)}% { opacity: 0; transform: translateY(-18px); }`);
    frames.push(`${fmt(s)}% { opacity: 0.85; transform: translateY(-18px); animation-timing-function: cubic-bezier(0.4, 0, 1, 0.7); }`);
    frames.push(`${fmt(s + 2.7)}% { opacity: 0.7; transform: translateY(262px); }`);
    frames.push(`${fmt(s + 3.1)}% { opacity: 0; transform: translateY(288px); }`);
  }
  frames.push(`100% { opacity: 0; transform: translateY(-18px); }`);
  return `@keyframes ${name} { ${frames.join(" ")} }`;
}

/** Triangle-wave flap (bird wings / butterfly wings) between start and end. */
function flapKeyframes(name: string, start: number, end: number, period: number, min: number): string {
  const frames: string[] = ["0% { transform: scaleX(1); }"];
  let i = 0;
  for (let t = start; t < end; t += period) {
    frames.push(`${fmt(t)}% { transform: scaleX(${i % 2 === 0 ? min : 1}); }`);
    i += 1;
  }
  frames.push(`${fmt(end)}%, 100% { transform: scaleX(1); }`);
  return `@keyframes ${name} { ${frames.join(" ")} }`;
}

/** Leaf pop: 0 → elastic overshoot → 1, anchored at its stem joint. */
function leafKeyframes(name: string, t: number): string {
  return (
    `@keyframes ${name} { ` +
    `0%, ${fmt(t - 0.5)}% { transform: scale(0); animation-timing-function: cubic-bezier(0.2, 0.9, 0.3, 1); } ` +
    `${fmt(t)}% { transform: scale(1.16); animation-timing-function: cubic-bezier(0.4, 0, 0.6, 1); } ` +
    `${fmt(t + 1.3)}% { transform: scale(0.94); animation-timing-function: cubic-bezier(0.3, 0, 0.4, 1); } ` +
    `${fmt(t + 2.1)}%, 100% { transform: scale(1); } ` +
    `}`
  );
}

/** Sparkle twinkle inside the stage-F window. */
function sparkleKeyframes(name: string, t: number): string {
  return (
    `@keyframes ${name} { ` +
    `0%, ${fmt(t - 0.3)}% { opacity: 0; transform: scale(0.2) rotate(0deg); } ` +
    `${fmt(t)}% { opacity: 0.95; transform: scale(1) rotate(25deg); } ` +
    `${fmt(t + 1.2)}% { opacity: 0.85; transform: scale(1.15) rotate(45deg); } ` +
    `${fmt(t + 2.4)}%, 100% { opacity: 0; transform: scale(0.3) rotate(70deg); } ` +
    `}`
  );
}

/** Teardrop leaf drawn along +x from its attachment point (local origin). */
function leafPath(len: number): string {
  const w = len * 0.42;
  return `M0 0 C ${len * 0.28} ${-w} ${len * 0.72} ${-w * 1.05} ${len} ${-len * 0.14} C ${len * 0.78} ${len * 0.22} ${len * 0.3} ${len * 0.24} 0 0 Z`;
}

/* ------------------------------------------------------------------ */
/* Scene data                                                          */
/* ------------------------------------------------------------------ */

const RAYS: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
for (let i = 0; i < 12; i++) {
  const a = (i * Math.PI) / 6;
  const c = Math.cos(a);
  const s = Math.sin(a);
  RAYS.push({ x1: 42 * c, y1: 42 * s, x2: 60 * c, y2: 60 * s });
}

const MOUNDS: Array<{ x: number }> = [{ x: 470 }, { x: 540 }, { x: 610 }];

const GRASS: Array<{ x: number; y: number }> = [
  { x: 455, y: 443 },
  { x: 554, y: 445 },
  { x: 623, y: 443 },
  { x: 352, y: 452 },
  { x: 688, y: 452 },
  { x: 252, y: 453 },
];

const RAIN: Array<{ x: number; v: "a" | "b" | "c" }> = [508, 521, 534, 547, 560, 573, 586, 599, 612, 625, 638, 651, 664, 677].map(
  (x, i) => ({ x, v: (["a", "b", "c"] as const)[i % 3] })
);

const LEAVES: Array<{ t: number; tx: number; ty: number; rot: number; len: number; fill: string }> = [
  { t: 58.6, tx: -4, ty: -28, rot: 205, len: 30, fill: "#2f8a4c" },
  { t: 61.2, tx: 4, ty: -46, rot: -18, len: 27, fill: "#3f9d5c" },
  { t: 63.8, tx: -4, ty: -63, rot: 212, len: 24, fill: "#3f9d5c" },
  { t: 66.4, tx: 4, ty: -79, rot: -28, len: 21, fill: "#46ab63" },
  { t: 69, tx: -4, ty: -93, rot: 220, len: 18, fill: "#46ab63" },
  { t: 71.6, tx: 4, ty: -105, rot: -38, len: 16, fill: "#4fb46a" },
];

const SPARKLES: Array<{ x: number; y: number; t: number; kind: "star" | "dot"; c: string }> = [
  { x: 474, y: 300, t: 88.4, kind: "star", c: "#ffd34d" },
  { x: 608, y: 286, t: 89.3, kind: "dot", c: "#fff3cf" },
  { x: 540, y: 178, t: 90.2, kind: "star", c: "#ffd34d" },
  { x: 458, y: 224, t: 91.1, kind: "dot", c: "#fff3cf" },
  { x: 626, y: 344, t: 92, kind: "star", c: "#ffd34d" },
  { x: 500, y: 246, t: 89.8, kind: "dot", c: "#ffd34d" },
  { x: 578, y: 220, t: 91.6, kind: "star", c: "#fff3cf" },
];

/* ------------------------------------------------------------------ */
/* CSS — every animated style lives here (kfa- prefix)                 */
/* ------------------------------------------------------------------ */

const FRONT_ARM = `@keyframes kfa-arm-f {
  0% { transform: rotate(-18deg); animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1); }
  1.5% { transform: rotate(18deg); }
  3% { transform: rotate(-18deg); }
  4.5% { transform: rotate(18deg); }
  6% { transform: rotate(-18deg); }
  7.5% { transform: rotate(18deg); }
  9% { transform: rotate(-18deg); }
  10.5% { transform: rotate(18deg); }
  12%, 14.6% { transform: rotate(0deg); }
  16.2% { transform: rotate(-40deg); }
  16.9% { transform: rotate(-52deg); }
  17.6% { transform: rotate(-38deg); }
  18.3% { transform: rotate(-52deg); }
  19% { transform: rotate(-38deg); }
  19.7% { transform: rotate(-52deg); }
  20.4% { transform: rotate(-38deg); }
  21.1% { transform: rotate(-50deg); }
  21.9%, 23.8% { transform: rotate(-40deg); }
  25.8%, 27.2% { transform: rotate(0deg); }
  28.8% { transform: rotate(-170deg); }
  39.9% { transform: rotate(-170deg); }
  41.6%, 87.8% { transform: rotate(0deg); }
  89.3% { transform: rotate(-18deg); }
  90.8% { transform: rotate(18deg); }
  92.3% { transform: rotate(-18deg); }
  93.8% { transform: rotate(18deg); }
  95.3% { transform: rotate(-18deg); }
  96.8% { transform: rotate(18deg); }
  98.3%, 100% { transform: rotate(-18deg); }
}`;

const KEYFRAMES: string[] = [
  /* parallax hills + background clouds */
  `@keyframes kfa-hills-back { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(-16px); } }`,
  `@keyframes kfa-hills-front { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(-30px); } }`,
  `@keyframes kfa-cloud-a { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(38px); } }`,
  `@keyframes kfa-cloud-b { 0%, 100% { transform: translateX(0px); } 50% { transform: translateX(-26px); } }`,

  /* birds */
  `@keyframes kfa-bird1-move {
    0%, 2.4% { transform: translate(970px, 148px); opacity: 0; }
    3.2% { transform: translate(910px, 140px); opacity: 1; }
    8% { transform: translate(640px, 122px); }
    13.6% { transform: translate(210px, 138px); opacity: 1; }
    15%, 100% { transform: translate(150px, 144px); opacity: 0; }
  }`,
  `@keyframes kfa-bird2-move {
    0%, 57.6% { transform: translate(-90px, 210px); opacity: 0; }
    58.4% { transform: translate(-40px, 202px); opacity: 1; }
    64% { transform: translate(280px, 184px); }
    70.6% { transform: translate(850px, 202px); opacity: 1; }
    72%, 100% { transform: translate(910px, 208px); opacity: 0; }
  }`,
  flapKeyframes("kfa-bird-flap", 0.9, 99, 0.9, 0.55),

  /* farmer travel + bob + lean (0% === 100% for a gapless wrap) */
  `@keyframes kfa-farmer-move {
    0% { transform: translateX(-560px); animation-timing-function: cubic-bezier(0.35, 0, 0.45, 1); }
    12% { transform: translateX(0px); animation-timing-function: linear; }
    88% { transform: translateX(0px); animation-timing-function: cubic-bezier(0.5, 0, 0.6, 1); }
    100% { transform: translateX(-560px); }
  }`,
  bobKeyframes(),
  `@keyframes kfa-farmer-lean {
    0%, 12.8% { transform: rotate(0deg); }
    16% { transform: rotate(27deg); }
    23.5% { transform: rotate(27deg); }
    25.8%, 27.6% { transform: rotate(0deg); }
    29.2% { transform: rotate(-7deg); }
    39.8% { transform: rotate(-7deg); }
    41.6%, 100% { transform: rotate(0deg); }
  }`,
  limbKeyframes("kfa-leg-f", 1, 24),
  limbKeyframes("kfa-leg-b", -1, 24),
  FRONT_ARM,
  limbKeyframes("kfa-arm-b", 1, 18),

  /* seed bag sway + umbrella open/close */
  `@keyframes kfa-bag {
    0% { transform: rotate(0deg); }
    3% { transform: rotate(6deg); }
    6% { transform: rotate(-6deg); }
    9% { transform: rotate(5deg); }
    12%, 88% { transform: rotate(0deg); }
    91% { transform: rotate(-5deg); }
    94% { transform: rotate(5deg); }
    97% { transform: rotate(-4deg); }
    100% { transform: rotate(0deg); }
  }`,
  `@keyframes kfa-umbrella {
    0%, 27.3% { transform: scale(0); }
    28.4% { transform: scale(1.12); }
    29.4%, 40% { transform: scale(1); }
    41.4%, 100% { transform: scale(0); }
  }`,

  /* stage B: parabolic seed tosses (opacity held to landing, then fades) */
  `@keyframes kfa-seed-1 {
    0%, 16.2% { transform: translate(424px, 412px) rotate(0deg) scale(0.4); opacity: 0; }
    16.5% { transform: translate(424px, 412px) rotate(0deg) scale(1); opacity: 1; animation-timing-function: cubic-bezier(0.3, 0, 0.7, 0.45); }
    17.4% { transform: translate(451px, 356px) rotate(190deg); animation-timing-function: cubic-bezier(0.35, 0.1, 0.75, 1); }
    18.4% { transform: translate(470px, 444px) rotate(430deg); opacity: 1; }
    18.9%, 100% { transform: translate(470px, 444px) rotate(430deg); opacity: 0; }
  }`,
  `@keyframes kfa-seed-2 {
    0%, 17.4% { transform: translate(424px, 412px) rotate(0deg) scale(0.4); opacity: 0; }
    17.7% { transform: translate(424px, 412px) rotate(0deg) scale(1); opacity: 1; animation-timing-function: cubic-bezier(0.3, 0, 0.7, 0.45); }
    18.8% { transform: translate(492px, 336px) rotate(200deg); animation-timing-function: cubic-bezier(0.35, 0.1, 0.75, 1); }
    19.9% { transform: translate(540px, 443px) rotate(450deg); opacity: 1; }
    20.4%, 100% { transform: translate(540px, 443px) rotate(450deg); opacity: 0; }
  }`,
  `@keyframes kfa-seed-3 {
    0%, 18.6% { transform: translate(424px, 412px) rotate(0deg) scale(0.4); opacity: 0; }
    18.9% { transform: translate(424px, 412px) rotate(0deg) scale(1); opacity: 1; animation-timing-function: cubic-bezier(0.3, 0, 0.7, 0.45); }
    20.1% { transform: translate(536px, 320px) rotate(210deg); animation-timing-function: cubic-bezier(0.35, 0.1, 0.75, 1); }
    21.3% { transform: translate(610px, 444px) rotate(470deg); opacity: 1; }
    21.8%, 100% { transform: translate(610px, 444px) rotate(470deg); opacity: 0; }
  }`,
  `@keyframes kfa-puff-1 {
    0%, 18.3% { opacity: 0; transform: scale(0.2); }
    18.6% { opacity: 0.55; transform: scale(0.3); }
    19.8%, 100% { opacity: 0; transform: scale(1.5); }
  }`,
  `@keyframes kfa-puff-2 {
    0%, 19.8% { opacity: 0; transform: scale(0.2); }
    20.1% { opacity: 0.55; transform: scale(0.3); }
    21.3%, 100% { opacity: 0; transform: scale(1.5); }
  }`,
  `@keyframes kfa-puff-3 {
    0%, 21.2% { opacity: 0; transform: scale(0.2); }
    21.5% { opacity: 0.55; transform: scale(0.3); }
    22.7%, 100% { opacity: 0; transform: scale(1.5); }
  }`,
  `@keyframes kfa-dot-1 { 0%, 18.4% { opacity: 0; } 18.8%, 93.4% { opacity: 1; } 96.2%, 100% { opacity: 0; } }`,
  `@keyframes kfa-dot-2 { 0%, 19.9% { opacity: 0; } 20.3%, 93.4% { opacity: 1; } 96.2%, 100% { opacity: 0; } }`,
  `@keyframes kfa-dot-3 { 0%, 21.3% { opacity: 0; } 21.7%, 93.4% { opacity: 1; } 96.2%, 100% { opacity: 0; } }`,

  /* stage C: storm cloud, rain gate, drops, puddle ripples */
  `@keyframes kfa-cloud-rain {
    0%, 25.6% { transform: translate(430px, -10px); opacity: 0; }
    26.6% { opacity: 0.95; }
    31% { transform: translate(0px, 0px); opacity: 1; }
    41.4% { transform: translate(0px, 0px); opacity: 1; }
    46.8%, 100% { transform: translate(-620px, 26px); opacity: 0; }
  }`,
  `@keyframes kfa-rain-gate { 0%, 29.5% { opacity: 0; } 30.2%, 40.4% { opacity: 1; } 41.2%, 100% { opacity: 0; } }`,
  dropKeyframes("kfa-drop-a", 0),
  dropKeyframes("kfa-drop-b", 1.2),
  dropKeyframes("kfa-drop-c", 2.4),
  `@keyframes kfa-ripple-1 {
    0%, 30.8%, 34.9%, 100% { opacity: 0; transform: scale(0.15); }
    31.3% { opacity: 0.55; transform: scale(0.2); }
    34.4% { opacity: 0; transform: scale(1.1); }
    36.5% { opacity: 0.55; transform: scale(0.2); }
    39.6% { opacity: 0; transform: scale(1.1); }
  }`,
  `@keyframes kfa-ripple-2 {
    0%, 32.2%, 36.3%, 100% { opacity: 0; transform: scale(0.15); }
    32.7% { opacity: 0.5; transform: scale(0.2); }
    35.8% { opacity: 0; transform: scale(1.1); }
    37.9% { opacity: 0.5; transform: scale(0.2); }
    41% { opacity: 0; transform: scale(1.1); }
  }`,

  /* sky tints */
  `@keyframes kfa-storm-tint { 0%, 26.4% { opacity: 0; } 30.6%, 39.6% { opacity: 0.45; } 43.8%, 100% { opacity: 0; } }`,
  `@keyframes kfa-gold-tint { 0%, 44.4% { opacity: 0; } 52%, 86% { opacity: 0.32; } 95.4%, 100% { opacity: 0; } }`,
  `@keyframes kfa-glow-f { 0%, 87.6% { opacity: 0; } 92.4% { opacity: 0.5; } 96.8%, 100% { opacity: 0; } }`,

  /* stage D: sun */
  `@keyframes kfa-sun-rise {
    0%, 43.4% { transform: translateY(215px); opacity: 0; }
    45% { transform: translateY(170px); opacity: 1; animation-timing-function: cubic-bezier(0.25, 0.6, 0.35, 1); }
    52% { transform: translateY(0px); opacity: 1; }
    88% { transform: translateY(0px); opacity: 1; animation-timing-function: cubic-bezier(0.55, 0, 0.75, 0.4); }
    97.6%, 100% { transform: translateY(215px); opacity: 0; }
  }`,
  `@keyframes kfa-sun-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(120deg); } }`,
  `@keyframes kfa-sun-pulse { 0%, 50%, 100% { transform: scale(1); } 25%, 75% { transform: scale(1.05); } }`,

  /* stage E/F: growth */
  `@keyframes kfa-reset-g { 0%, 51.7% { opacity: 0; } 52.5%, 93.3% { opacity: 1; } 97.8%, 100% { opacity: 0; } }`,
  `@keyframes kfa-root-g {
    0%, 51.9% { transform: scaleY(0); }
    57.8% { transform: scaleY(1) rotate(0deg); }
    62% { transform: scaleY(1) rotate(2.4deg); }
    66% { transform: scaleY(1) rotate(-2.4deg); }
    70% { transform: scaleY(1) rotate(1.6deg); }
    74%, 100% { transform: scaleY(1) rotate(0deg); }
  }`,
  `@keyframes kfa-stem-g {
    0%, 55.8% { transform: scaleY(0); animation-timing-function: cubic-bezier(0.3, 1.25, 0.45, 1); }
    66%, 100% { transform: scaleY(1); }
  }`,
  `@keyframes kfa-sway {
    0%, 100% { transform: rotate(0deg); }
    26% { transform: rotate(1.4deg); }
    52% { transform: rotate(-1.5deg); }
    78% { transform: rotate(1.3deg); }
  }`,
  ...LEAVES.map((leaf, i) => leafKeyframes(`kfa-leaf-${i + 1}`, leaf.t)),
  `@keyframes kfa-bud {
    0%, 73.6% { opacity: 0; transform: scale(0); }
    75% { opacity: 1; transform: scale(1); }
    77.4% { opacity: 1; transform: scale(1); }
    78.8%, 100% { opacity: 0; transform: scale(1); }
  }`,
  `@keyframes kfa-flower {
    0%, 77% { opacity: 0; transform: scale(0) rotate(-45deg); }
    79.4% { opacity: 1; transform: scale(1.14) rotate(8deg); }
    80.8%, 100% { opacity: 1; transform: scale(1) rotate(0deg); }
  }`,
  `@keyframes kfa-fruit-1 {
    0%, 80.2% { transform: scale(0); }
    81.4% { transform: scale(1.18); }
    82.2%, 100% { transform: scale(1); }
  }`,
  `@keyframes kfa-fruit-2 {
    0%, 83% { transform: scale(0); }
    84.2% { transform: scale(1.18); }
    85%, 100% { transform: scale(1); }
  }`,
  `@keyframes kfa-aura { 0%, 87.4% { opacity: 0; } 92% { opacity: 0.6; } 96.4%, 100% { opacity: 0; } }`,
  ...SPARKLES.map((s, i) => sparkleKeyframes(`kfa-sparkle-${i}`, s.t)),

  /* butterfly flight loop + wing flutter */
  `@keyframes kfa-bfly {
    0%, 55.4% { transform: translate(540px, 292px); opacity: 0; }
    56.8% { opacity: 1; }
    60.5% { transform: translate(484px, 256px); }
    65.5% { transform: translate(542px, 210px); }
    70.5% { transform: translate(598px, 256px); }
    75% { transform: translate(540px, 302px); }
    79.5% { transform: translate(486px, 244px); }
    84% { transform: translate(586px, 220px); }
    86.2% { transform: translate(548px, 264px); opacity: 1; }
    87.6%, 100% { transform: translate(548px, 264px); opacity: 0; }
  }`,
  flapKeyframes("kfa-wing-flap", 56, 85.3, 0.7, 0.14),

  /* grass sway */
  `@keyframes kfa-grass { 0%, 100% { transform: rotate(0deg); } 30% { transform: rotate(4deg); } 64% { transform: rotate(-4deg); } }`,
];

const ANIMATION_RULES: string[] = [
  ".kfa-hills-back { animation: kfa-hills-back 16s ease-in-out infinite; will-change: transform; }",
  ".kfa-hills-front { animation: kfa-hills-front 16s ease-in-out infinite; will-change: transform; }",
  ".kfa-cloud-a { animation: kfa-cloud-a 16s ease-in-out infinite; }",
  ".kfa-cloud-b { animation: kfa-cloud-b 16s ease-in-out infinite; }",
  ".kfa-bird1-move { animation: kfa-bird1-move 16s linear infinite; }",
  ".kfa-bird2-move { animation: kfa-bird2-move 16s linear infinite; }",
  ".kfa-bird-flap { animation: kfa-bird-flap 16s linear infinite; }",
  ".kfa-farmer-move { animation: kfa-farmer-move 16s linear infinite; will-change: transform; }",
  ".kfa-farmer-bob { animation: kfa-farmer-bob 16s linear infinite; }",
  ".kfa-farmer-lean { animation: kfa-farmer-lean 16s ease-in-out infinite; }",
  ".kfa-leg-f { animation: kfa-leg-f 16s linear infinite; }",
  ".kfa-leg-b { animation: kfa-leg-b 16s linear infinite; }",
  ".kfa-arm-f { animation: kfa-arm-f 16s linear infinite; }",
  ".kfa-arm-b { animation: kfa-arm-b 16s linear infinite; }",
  ".kfa-bag { animation: kfa-bag 16s ease-in-out infinite; }",
  ".kfa-umbrella { animation: kfa-umbrella 16s ease-in-out infinite; }",
  ".kfa-seed-1 { animation: kfa-seed-1 16s linear infinite; }",
  ".kfa-seed-2 { animation: kfa-seed-2 16s linear infinite; }",
  ".kfa-seed-3 { animation: kfa-seed-3 16s linear infinite; }",
  ".kfa-puff-1 { animation: kfa-puff-1 16s ease-out infinite; }",
  ".kfa-puff-2 { animation: kfa-puff-2 16s ease-out infinite; }",
  ".kfa-puff-3 { animation: kfa-puff-3 16s ease-out infinite; }",
  ".kfa-dot-1 { animation: kfa-dot-1 16s linear infinite; }",
  ".kfa-dot-2 { animation: kfa-dot-2 16s linear infinite; }",
  ".kfa-dot-3 { animation: kfa-dot-3 16s linear infinite; }",
  ".kfa-cloud-rain { animation: kfa-cloud-rain 16s ease-in-out infinite; will-change: transform; }",
  ".kfa-rain-gate { animation: kfa-rain-gate 16s linear infinite; }",
  ".kfa-drop-a { animation: kfa-drop-a 16s linear infinite; }",
  ".kfa-drop-b { animation: kfa-drop-b 16s linear infinite; }",
  ".kfa-drop-c { animation: kfa-drop-c 16s linear infinite; }",
  ".kfa-ripple-1 { animation: kfa-ripple-1 16s ease-out infinite; }",
  ".kfa-ripple-2 { animation: kfa-ripple-2 16s ease-out infinite; }",
  ".kfa-storm-tint { animation: kfa-storm-tint 16s linear infinite; }",
  ".kfa-gold-tint { animation: kfa-gold-tint 16s linear infinite; }",
  ".kfa-glow-f { animation: kfa-glow-f 16s ease-in-out infinite; }",
  ".kfa-sun-rise { animation: kfa-sun-rise 16s ease-in-out infinite; will-change: transform; }",
  ".kfa-sun-spin { animation: kfa-sun-spin 16s linear infinite; }",
  ".kfa-sun-pulse { animation: kfa-sun-pulse 16s ease-in-out infinite; }",
  ".kfa-reset-g { animation: kfa-reset-g 16s linear infinite; }",
  ".kfa-root-g { animation: kfa-root-g 16s ease-in-out infinite; }",
  ".kfa-stem-g { animation: kfa-stem-g 16s linear infinite; }",
  ".kfa-sway { animation: kfa-sway 16s ease-in-out infinite; }",
  ".kfa-leaf-1 { animation: kfa-leaf-1 16s linear infinite; }",
  ".kfa-leaf-2 { animation: kfa-leaf-2 16s linear infinite; }",
  ".kfa-leaf-3 { animation: kfa-leaf-3 16s linear infinite; }",
  ".kfa-leaf-4 { animation: kfa-leaf-4 16s linear infinite; }",
  ".kfa-leaf-5 { animation: kfa-leaf-5 16s linear infinite; }",
  ".kfa-leaf-6 { animation: kfa-leaf-6 16s linear infinite; }",
  ".kfa-bud { animation: kfa-bud 16s ease-in-out infinite; }",
  ".kfa-flower { animation: kfa-flower 16s ease-in-out infinite; }",
  ".kfa-fruit-1 { animation: kfa-fruit-1 16s ease-in-out infinite; }",
  ".kfa-fruit-2 { animation: kfa-fruit-2 16s ease-in-out infinite; }",
  ".kfa-aura { animation: kfa-aura 16s ease-in-out infinite; }",
  ".kfa-sparkle-0 { animation: kfa-sparkle-0 16s ease-out infinite; }",
  ".kfa-sparkle-1 { animation: kfa-sparkle-1 16s ease-out infinite; }",
  ".kfa-sparkle-2 { animation: kfa-sparkle-2 16s ease-out infinite; }",
  ".kfa-sparkle-3 { animation: kfa-sparkle-3 16s ease-out infinite; }",
  ".kfa-sparkle-4 { animation: kfa-sparkle-4 16s ease-out infinite; }",
  ".kfa-sparkle-5 { animation: kfa-sparkle-5 16s ease-out infinite; }",
  ".kfa-sparkle-6 { animation: kfa-sparkle-6 16s ease-out infinite; }",
  ".kfa-bfly { animation: kfa-bfly 16s ease-in-out infinite; }",
  ".kfa-wing-l { animation: kfa-wing-flap 16s linear infinite; }",
  ".kfa-wing-r { animation: kfa-wing-flap 16s linear infinite; }",
  ".kfa-grass { animation: kfa-grass 16s ease-in-out infinite; }",
];

const KFA_CSS = `
.kfa-svg { width: 100%; height: auto; display: block; }
.kfa-static { display: none; }
.kfa-storm-tint, .kfa-gold-tint, .kfa-glow-f { pointer-events: none; }
@media (prefers-reduced-motion: no-preference) {
  /* SVG CSS transforms pivot on the element's local (0,0) — every animated
     shape is drawn so its pivot/attachment point sits at its local origin. */
  .kfa-animated g, .kfa-animated circle, .kfa-animated ellipse,
  .kfa-animated path, .kfa-animated line, .kfa-animated rect {
    transform-origin: 0px 0px;
  }
  ${ANIMATION_RULES.join("\n  ")}
  ${KEYFRAMES.join("\n  ")}
}
@media (prefers-reduced-motion: reduce) {
  .kfa-animated { display: none; }
  .kfa-static { display: block; }
}
`;

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function FarmAnimation({ className }: { className?: string }) {
  return (
    <div className={className}>
      <style dangerouslySetInnerHTML={{ __html: KFA_CSS }} />
      <svg
        className="kfa-svg"
        viewBox="0 0 900 560"
        width="100%"
        role="img"
        aria-label="KrishiMitra AI hero animation: a farmer walks in carrying a seed bag and tosses three seeds onto soil mounds, rain falls from a storm cloud while he shelters under an umbrella, the sun rises with glowing rays, the middle seed grows into a healthy flowering plant visited by a butterfly, the scene glows and softly resets on a seamless loop."
      >
        <defs>
          <linearGradient id="kfa-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#dff1f7" />
            <stop offset="0.55" stopColor="#e8f4ee" />
            <stop offset="1" stopColor="#f6fbf9" />
          </linearGradient>
          <linearGradient id="kfa-ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4aa567" />
            <stop offset="1" stopColor="#2e7d4c" />
          </linearGradient>
          <linearGradient id="kfa-storm" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3d4f63" stopOpacity="0.6" />
            <stop offset="0.55" stopColor="#3d4f63" stopOpacity="0.3" />
            <stop offset="1" stopColor="#3d4f63" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="kfa-goldt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f5b301" stopOpacity="0.5" />
            <stop offset="0.45" stopColor="#f7c64a" stopOpacity="0.22" />
            <stop offset="1" stopColor="#f7c64a" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="kfa-sun-halo">
            <stop offset="0" stopColor="#f5b301" stopOpacity="0.55" />
            <stop offset="1" stopColor="#f5b301" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="kfa-aura">
            <stop offset="0" stopColor="#ffd34d" stopOpacity="0.5" />
            <stop offset="0.45" stopColor="#3f9d5c" stopOpacity="0.22" />
            <stop offset="1" stopColor="#3f9d5c" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="kfa-glowf">
            <stop offset="0" stopColor="#ffe08a" stopOpacity="0.5" />
            <stop offset="0.55" stopColor="#f5b301" stopOpacity="0.16" />
            <stop offset="1" stopColor="#f5b301" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* ============================== ANIMATED SCENE ============================== */}
        <g className="kfa-animated">
          {/* sky */}
          <rect x="0" y="0" width="900" height="560" fill="url(#kfa-sky)" />

          {/* stage D: sun rises from behind the horizon on the right */}
          <g transform="translate(690 330)">
            <g className="kfa-sun-rise">
              <g className="kfa-sun-pulse">
                <circle r="46" fill="url(#kfa-sun-halo)" />
                <g className="kfa-sun-spin">
                  {RAYS.map((r, i) => (
                    <line key={`ray-${i}`} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} stroke="#f5b301" strokeWidth="4" strokeLinecap="round" />
                  ))}
                </g>
                <circle r="33" fill="#f5b301" />
                <circle r="24" fill="#ffd34d" opacity="0.9" />
              </g>
            </g>
          </g>

          {/* parallax hills (back = slower, front = faster) */}
          <g className="kfa-hills-back" opacity="0.8">
            <path d="M-140 470 L-140 448 Q -20 352 150 398 Q 300 436 440 384 Q 580 336 720 396 Q 840 442 1040 402 L 1040 470 Z" fill="#bfe3c6" />
          </g>
          <g className="kfa-hills-front" opacity="0.92">
            <path d="M-140 470 L-140 452 Q 40 368 230 404 Q 420 436 610 386 Q 780 348 1040 424 L 1040 470 Z" fill="#3f9d5c" />
          </g>

          {/* drifting background clouds */}
          <g transform="translate(205 108)" opacity="0.75">
            <g className="kfa-cloud-a">
              <ellipse rx="40" ry="15" fill="#ffffff" />
              <ellipse cx="30" cy="5" rx="30" ry="12" fill="#ffffff" />
              <ellipse cx="-32" cy="6" rx="26" ry="11" fill="#f2f8f6" />
            </g>
          </g>
          <g transform="translate(758 76) scale(0.8)" opacity="0.6">
            <g className="kfa-cloud-b">
              <ellipse rx="40" ry="15" fill="#ffffff" />
              <ellipse cx="30" cy="5" rx="30" ry="12" fill="#ffffff" />
              <ellipse cx="-32" cy="6" rx="26" ry="11" fill="#f2f8f6" />
            </g>
          </g>

          {/* ground + tilled soil bed */}
          <rect x="0" y="452" width="900" height="108" fill="url(#kfa-ground)" />
          <g transform="translate(515 452)">
            <ellipse rx="205" ry="22" fill="#7a5230" />
            <ellipse rx="183" ry="15" fill="#8a5f38" />
            <path d="M-150 6 Q -90 -2 -30 2 M20 4 Q 80 -2 140 4 M-60 12 Q 0 6 60 12" fill="none" stroke="#6b4628" strokeWidth="2.5" opacity="0.5" />
          </g>

          {/* three soil mounds */}
          {MOUNDS.map((m) => (
            <g key={`mound-${m.x}`} transform={`translate(${m.x} 447)`}>
              <ellipse cy="7" rx="28" ry="5" fill="#5d3c22" opacity="0.5" />
              <ellipse rx="24" ry="8" fill="#916240" />
              <ellipse cy="-2.5" rx="16" ry="4.5" fill="#a1704a" opacity="0.9" />
            </g>
          ))}

          {/* grass tufts */}
          {GRASS.map((g, i) => (
            <g key={`grass-${i}`} transform={`translate(${g.x} ${g.y})`}>
              <path
                className="kfa-grass"
                d="M0 0 C -2 -5 -6 -8 -7 -13 M0 0 C -1 -7 -1 -11 1.5 -15 M0 0 C 2 -5 5 -8 7 -12"
                fill="none"
                stroke="#3f9d5c"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>
          ))}

          {/* planted seed dots (appear when each tossed seed lands) */}
          <g transform="translate(470 444)"><ellipse className="kfa-dot-1" rx="3.6" ry="2.3" fill="#4a3018" /></g>
          <g transform="translate(540 443)"><ellipse className="kfa-dot-2" rx="3.6" ry="2.3" fill="#4a3018" /></g>
          <g transform="translate(610 444)"><ellipse className="kfa-dot-3" rx="3.6" ry="2.3" fill="#4a3018" /></g>

          {/* stage E/F: growth group (germination → glow), faded in/out for a clean loop reset */}
          <g className="kfa-reset-g">
            <g transform="translate(540 452)">
              <ellipse className="kfa-aura" cy="-80" rx="150" ry="175" fill="url(#kfa-aura)" />
              {/* translucent root wiggling below the soil line */}
              <g className="kfa-root-g" opacity="0.6">
                <path d="M0 0 C -2 8 3 14 0 24 M0 7 C -8 11 -11 17 -13 24 M0 7 C 8 11 11 17 13 24" fill="none" stroke="#5d3c22" strokeWidth="3" strokeLinecap="round" />
              </g>
              {/* gentle whole-plant sway */}
              <g className="kfa-sway">
                <g className="kfa-stem-g">
                  <path d="M0 0 C 1.5 -28 -2 -58 0.5 -88 C 1.5 -100 1 -110 0 -118" fill="none" stroke="#3f9d5c" strokeWidth="5.5" strokeLinecap="round" />
                </g>
                {LEAVES.map((leaf, i) => (
                  <g key={`leaf-${i}`} transform={`translate(${leaf.tx} ${leaf.ty}) rotate(${leaf.rot})`}>
                    <path className={`kfa-leaf-${i + 1}`} d={leafPath(leaf.len)} fill={leaf.fill} />
                  </g>
                ))}
                <g transform="translate(0 -110)">
                  <g className="kfa-bud"><circle cy="3" r="5" fill="#2f8a4c" /></g>
                </g>
                <g transform="translate(0 -118)">
                  <g className="kfa-flower">
                    {[0, 60, 120, 180, 240, 300].map((deg) => (
                      <ellipse key={`petal-${deg}`} cy="-9.5" rx="4.6" ry="9" fill="#f5b301" transform={`rotate(${deg})`} />
                    ))}
                    <circle r="5.5" fill="#1e6b3a" />
                    <circle cx="-1.6" cy="-1.6" r="1.8" fill="#ffd34d" />
                  </g>
                </g>
                <g transform="translate(-9 -60)">
                  <g className="kfa-fruit-1">
                    <path d="M0 0 L8 -1" fill="none" stroke="#2f8a4c" strokeWidth="2" strokeLinecap="round" />
                    <circle cy="9" r="5.5" fill="#f5b301" />
                    <circle cx="-1.6" cy="7.4" r="1.6" fill="#ffd34d" />
                  </g>
                </g>
                <g transform="translate(10 -78)">
                  <g className="kfa-fruit-2">
                    <path d="M0 0 L-8 -1" fill="none" stroke="#2f8a4c" strokeWidth="2" strokeLinecap="round" />
                    <circle cy="8" r="4.8" fill="#f5b301" />
                    <circle cx="1.4" cy="6.6" r="1.4" fill="#ffd34d" />
                  </g>
                </g>
              </g>
            </g>
            {/* stage F sparkles */}
            {SPARKLES.map((s, i) => (
              <g key={`sparkle-${i}`} transform={`translate(${s.x} ${s.y})`}>
                {s.kind === "star" ? (
                  <path
                    className={`kfa-sparkle-${i}`}
                    d="M0 -5 L1.3 -1.3 L5 0 L1.3 1.3 L0 5 L-1.3 1.3 L-5 0 L-1.3 -1.3 Z"
                    fill={s.c}
                  />
                ) : (
                  <circle className={`kfa-sparkle-${i}`} r="2.2" fill={s.c} />
                )}
              </g>
            ))}
          </g>

          {/* butterfly loops the grown plant */}
          <g className="kfa-bfly">
            <g className="kfa-wing-l">
              <path d="M-1 0 C -8 -11 -19 -12 -22 -4 C -20 5 -9 6 -1 2 Z" fill="#f5b301" opacity="0.95" />
              <circle cx="-11" cy="-3.5" r="1.9" fill="#e0a000" />
            </g>
            <g className="kfa-wing-r">
              <path d="M1 0 C 8 -11 19 -12 22 -4 C 20 5 9 6 1 2 Z" fill="#f5b301" opacity="0.95" />
              <circle cx="11" cy="-3.5" r="1.9" fill="#e0a000" />
            </g>
            <ellipse cy="1" rx="2.2" ry="6.2" fill="#4a3323" />
            <circle cy="-6.5" r="2.1" fill="#4a3323" />
          </g>

          {/* occasional birds crossing the sky */}
          <g className="kfa-bird1-move">
            <g className="kfa-bird-flap">
              <path d="M-8 2 L0 -4 L8 2" fill="none" stroke="#4a5568" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
          <g className="kfa-bird2-move">
            <g className="kfa-bird-flap">
              <path d="M-8 2 L0 -4 L8 2" fill="none" stroke="#4a5568" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>

          {/* stickman farmer: head + turban, green kurta, charcoal limbs */}
          <g transform="translate(400 418)">
            <g className="kfa-farmer-move">
              <g className="kfa-farmer-bob">
                <g transform="translate(-6 0)">
                  <g className="kfa-leg-f">
                    <path d="M0 0 L0 32 L7 32" fill="none" stroke="#2b2b2b" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                </g>
                <g transform="translate(6 0)">
                  <g className="kfa-leg-b" opacity="0.85">
                    <path d="M0 0 L0 32 L7 32" fill="none" stroke="#2b2b2b" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                </g>
                <g className="kfa-farmer-lean">
                  <path d="M0 0 L0 -36" fill="none" stroke="#1e6b3a" strokeWidth="9" strokeLinecap="round" />
                  <path d="M0 -36 L0 -43" fill="none" stroke="#2b2b2b" strokeWidth="4.5" strokeLinecap="round" />
                  <path d="M0 -29 L12 -3" fill="none" stroke="#5d3c22" strokeWidth="2.5" strokeLinecap="round" />
                  <g transform="translate(12 -3)">
                    <g className="kfa-bag">
                      <path d="M-7 0 Q -10 8 -6 14 Q 0 18 6 14 Q 10 8 7 0 Q 0 -3.5 -7 0 Z" fill="#7a5230" stroke="#5d3c22" strokeWidth="1.5" />
                      <ellipse rx="6" ry="2.2" fill="#5d3c22" />
                      <circle cx="-2" cy="0" r="1.5" fill="#f5b301" />
                      <circle cx="2.5" cy="-0.5" r="1.3" fill="#f5b301" />
                    </g>
                  </g>
                  <g transform="translate(0 -30)">
                    <g className="kfa-arm-b">
                      <path d="M0 0 L0 25" fill="none" stroke="#2b2b2b" strokeWidth="4.5" strokeLinecap="round" opacity="0.85" />
                    </g>
                  </g>
                  <circle cy="-52" r="11" fill="#2b2b2b" />
                  <path d="M-11 -54 A 11.2 11.2 0 0 1 11 -54 Q 0 -47.5 -11 -54 Z" fill="#f5b301" />
                  <circle cx="-8.5" cy="-59.5" r="2.6" fill="#f5b301" />
                  <path d="M-8.5 -59.5 Q -12 -55 -10.5 -50" fill="none" stroke="#f5b301" strokeWidth="2.4" strokeLinecap="round" />
                  <g transform="translate(0 -30)">
                    <g className="kfa-arm-f">
                      <path d="M0 0 L0 25" fill="none" stroke="#2b2b2b" strokeWidth="4.5" strokeLinecap="round" />
                      <circle cy="25" r="2.6" fill="#2b2b2b" />
                      <g transform="translate(0 25)">
                        <g className="kfa-umbrella">
                          <path d="M0 0 L0 -15" fill="none" stroke="#2b2b2b" strokeWidth="2.4" strokeLinecap="round" />
                          <path d="M-18 -15 A 18 18 0 0 1 18 -15 Z" fill="#1e6b3a" />
                          <path d="M-13 -19 Q -6 -31 0 -33 M13 -19 Q 6 -31 0 -33" fill="none" stroke="#3f9d5c" strokeWidth="1.6" />
                          <path d="M0 -33 L0 -37" fill="none" stroke="#f5b301" strokeWidth="2.6" strokeLinecap="round" />
                        </g>
                      </g>
                    </g>
                  </g>
                </g>
              </g>
            </g>
          </g>

          {/* stage B: seeds arc from the bag to the mounds */}
          <g className="kfa-seed-1"><ellipse rx="4.2" ry="3" fill="#8a5f38" stroke="#5d3c22" strokeWidth="1" /></g>
          <g className="kfa-seed-2"><ellipse rx="4.2" ry="3" fill="#8a5f38" stroke="#5d3c22" strokeWidth="1" /></g>
          <g className="kfa-seed-3"><ellipse rx="4.2" ry="3" fill="#8a5f38" stroke="#5d3c22" strokeWidth="1" /></g>

          {/* dust puffs on impact */}
          <g transform="translate(470 442)">
            <g className="kfa-puff-1" fill="#c9b189">
              <circle cx="-9" cy="-2" r="4" />
              <circle cy="-6" r="4.6" />
              <circle cx="9" cy="-2" r="3.6" />
            </g>
          </g>
          <g transform="translate(540 441)">
            <g className="kfa-puff-2" fill="#c9b189">
              <circle cx="-9" cy="-2" r="4" />
              <circle cy="-6" r="4.6" />
              <circle cx="9" cy="-2" r="3.6" />
            </g>
          </g>
          <g transform="translate(610 442)">
            <g className="kfa-puff-3" fill="#c9b189">
              <circle cx="-9" cy="-2" r="4" />
              <circle cy="-6" r="4.6" />
              <circle cx="9" cy="-2" r="3.6" />
            </g>
          </g>

          {/* stage C: storm cloud drifts in from the top-right, then out */}
          <g transform="translate(610 112)">
            <g className="kfa-cloud-rain">
              <ellipse cx="-46" cy="8" rx="36" ry="15" fill="#5c6b7d" />
              <ellipse cx="46" cy="9" rx="38" ry="15" fill="#5c6b7d" />
              <ellipse cy="10" rx="48" ry="17" fill="#66788c" />
              <ellipse cx="-18" cy="-7" rx="34" ry="17" fill="#71839a" />
              <ellipse cx="26" cy="-5" rx="30" ry="15" fill="#7a8ca3" />
            </g>
          </g>
          <g className="kfa-rain-gate">
            {RAIN.map((drop, i) => (
              <line
                key={`drop-${i}`}
                className={`kfa-drop-${drop.v}`}
                x1={drop.x}
                y1="150"
                x2={drop.x - 3}
                y2="164"
                stroke="#527aa3"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            ))}
            <g transform="translate(592 466)">
              <ellipse className="kfa-ripple-1" rx="30" ry="6" fill="none" stroke="#6f95b5" strokeWidth="2" />
              <ellipse className="kfa-ripple-2" rx="21" ry="4.4" fill="none" stroke="#7fa3c2" strokeWidth="1.8" />
            </g>
          </g>

          {/* full-scene tints: storm, golden sunrise, stage-F glow */}
          <rect className="kfa-storm-tint" x="0" y="0" width="900" height="560" fill="url(#kfa-storm)" />
          <rect className="kfa-gold-tint" x="0" y="0" width="900" height="560" fill="url(#kfa-goldt)" />
          <circle className="kfa-glow-f" cx="540" cy="300" r="250" fill="url(#kfa-glowf)" />
        </g>

        {/* ============================== STATIC FALLBACK ==============================
            Shown only under prefers-reduced-motion: grown plant, risen sun and
            the farmer standing in his final pose. Same SVG box → no layout shift. */}
        <g className="kfa-static" aria-hidden="true">
          <rect x="0" y="0" width="900" height="560" fill="url(#kfa-sky)" />
          <g transform="translate(690 330)">
            <circle r="46" fill="url(#kfa-sun-halo)" />
            {RAYS.map((r, i) => (
              <line key={`sray-${i}`} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} stroke="#f5b301" strokeWidth="4" strokeLinecap="round" />
            ))}
            <circle r="33" fill="#f5b301" />
            <circle r="24" fill="#ffd34d" opacity="0.9" />
          </g>
          <path d="M-140 470 L-140 448 Q -20 352 150 398 Q 300 436 440 384 Q 580 336 720 396 Q 840 442 1040 402 L 1040 470 Z" fill="#bfe3c6" opacity="0.8" />
          <path d="M-140 470 L-140 452 Q 40 368 230 404 Q 420 436 610 386 Q 780 348 1040 424 L 1040 470 Z" fill="#3f9d5c" opacity="0.92" />
          <g transform="translate(205 108)" opacity="0.75">
            <ellipse rx="40" ry="15" fill="#ffffff" />
            <ellipse cx="30" cy="5" rx="30" ry="12" fill="#ffffff" />
            <ellipse cx="-32" cy="6" rx="26" ry="11" fill="#f2f8f6" />
          </g>
          <g transform="translate(758 76) scale(0.8)" opacity="0.6">
            <ellipse rx="40" ry="15" fill="#ffffff" />
            <ellipse cx="30" cy="5" rx="30" ry="12" fill="#ffffff" />
            <ellipse cx="-32" cy="6" rx="26" ry="11" fill="#f2f8f6" />
          </g>
          <rect x="0" y="452" width="900" height="108" fill="url(#kfa-ground)" />
          <g transform="translate(515 452)">
            <ellipse rx="205" ry="22" fill="#7a5230" />
            <ellipse rx="183" ry="15" fill="#8a5f38" />
            <path d="M-150 6 Q -90 -2 -30 2 M20 4 Q 80 -2 140 4 M-60 12 Q 0 6 60 12" fill="none" stroke="#6b4628" strokeWidth="2.5" opacity="0.5" />
          </g>
          {MOUNDS.map((m) => (
            <g key={`smound-${m.x}`} transform={`translate(${m.x} 447)`}>
              <ellipse cy="7" rx="28" ry="5" fill="#5d3c22" opacity="0.5" />
              <ellipse rx="24" ry="8" fill="#916240" />
              <ellipse cy="-2.5" rx="16" ry="4.5" fill="#a1704a" opacity="0.9" />
            </g>
          ))}
          <ellipse cx="470" cy="444" rx="3.6" ry="2.3" fill="#4a3018" />
          <ellipse cx="540" cy="443" rx="3.6" ry="2.3" fill="#4a3018" />
          <ellipse cx="610" cy="444" rx="3.6" ry="2.3" fill="#4a3018" />
          {GRASS.map((g, i) => (
            <g key={`sgrass-${i}`} transform={`translate(${g.x} ${g.y})`}>
              <path
                d="M0 0 C -2 -5 -6 -8 -7 -13 M0 0 C -1 -7 -1 -11 1.5 -15 M0 0 C 2 -5 5 -8 7 -12"
                fill="none"
                stroke="#3f9d5c"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>
          ))}
          {/* grown plant in final pose */}
          <g transform="translate(540 452)">
            <ellipse cy="-80" rx="150" ry="175" fill="url(#kfa-aura)" opacity="0.4" />
            <g opacity="0.6">
              <path d="M0 0 C -2 8 3 14 0 24 M0 7 C -8 11 -11 17 -13 24 M0 7 C 8 11 11 17 13 24" fill="none" stroke="#5d3c22" strokeWidth="3" strokeLinecap="round" />
            </g>
            <path d="M0 0 C 1.5 -28 -2 -58 0.5 -88 C 1.5 -100 1 -110 0 -118" fill="none" stroke="#3f9d5c" strokeWidth="5.5" strokeLinecap="round" />
            {LEAVES.map((leaf, i) => (
              <g key={`sleaf-${i}`} transform={`translate(${leaf.tx} ${leaf.ty}) rotate(${leaf.rot})`}>
                <path d={leafPath(leaf.len)} fill={leaf.fill} />
              </g>
            ))}
            <g transform="translate(0 -118)">
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse key={`spetal-${deg}`} cy="-9.5" rx="4.6" ry="9" fill="#f5b301" transform={`rotate(${deg})`} />
              ))}
              <circle r="5.5" fill="#1e6b3a" />
              <circle cx="-1.6" cy="-1.6" r="1.8" fill="#ffd34d" />
            </g>
            <g transform="translate(-9 -60)">
              <path d="M0 0 L8 -1" fill="none" stroke="#2f8a4c" strokeWidth="2" strokeLinecap="round" />
              <circle cy="9" r="5.5" fill="#f5b301" />
              <circle cx="-1.6" cy="7.4" r="1.6" fill="#ffd34d" />
            </g>
            <g transform="translate(10 -78)">
              <path d="M0 0 L-8 -1" fill="none" stroke="#2f8a4c" strokeWidth="2" strokeLinecap="round" />
              <circle cy="8" r="4.8" fill="#f5b301" />
              <circle cx="1.4" cy="6.6" r="1.4" fill="#ffd34d" />
            </g>
          </g>
          {/* farmer standing, bag on shoulder */}
          <g transform="translate(400 418)">
            <path d="M-6 0 L-6 32 L1 32" fill="none" stroke="#2b2b2b" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M6 0 L6 32 L13 32" fill="none" stroke="#2b2b2b" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
            <path d="M0 0 L0 -36" fill="none" stroke="#1e6b3a" strokeWidth="9" strokeLinecap="round" />
            <path d="M0 -36 L0 -43" fill="none" stroke="#2b2b2b" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M0 -29 L12 -3" fill="none" stroke="#5d3c22" strokeWidth="2.5" strokeLinecap="round" />
            <g transform="translate(12 -3)">
              <path d="M-7 0 Q -10 8 -6 14 Q 0 18 6 14 Q 10 8 7 0 Q 0 -3.5 -7 0 Z" fill="#7a5230" stroke="#5d3c22" strokeWidth="1.5" />
              <ellipse rx="6" ry="2.2" fill="#5d3c22" />
              <circle cx="-2" cy="0" r="1.5" fill="#f5b301" />
              <circle cx="2.5" cy="-0.5" r="1.3" fill="#f5b301" />
            </g>
            <path d="M0 -30 L-8 -5" fill="none" stroke="#2b2b2b" strokeWidth="4.5" strokeLinecap="round" opacity="0.85" />
            <path d="M0 -30 L8 -5" fill="none" stroke="#2b2b2b" strokeWidth="4.5" strokeLinecap="round" />
            <circle cy="-52" r="11" fill="#2b2b2b" />
            <path d="M-11 -54 A 11.2 11.2 0 0 1 11 -54 Q 0 -47.5 -11 -54 Z" fill="#f5b301" />
            <circle cx="-8.5" cy="-59.5" r="2.6" fill="#f5b301" />
            <path d="M-8.5 -59.5 Q -12 -55 -10.5 -50" fill="none" stroke="#f5b301" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        </g>
      </svg>
    </div>
  );
}

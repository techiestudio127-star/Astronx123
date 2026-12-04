"use client";

import React, { useState, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { Droplets, Power } from "lucide-react";
import type { Lang } from "@/lib/stores";
import { cn } from "@/lib/utils";

/**
 * FarmIrrigationScene - KrishiMitra landing hero.
 *
 * The living cartoon farm is composed inside a WIDE RECTANGLE (rounded
 * rectangular frame with the same bold black outline), matched to the
 * reference artwork: blue sky, big rayed sun top-right, drifting clouds,
 * flying birds, blue mountains, bush horizon with a wooden fence, a big
 * fluffy tree, a stone well pouring a wide water cascade into the pump
 * that feeds a long field pipe with three red-capped sprinkler risers.
 *
 * Each sprinkler sprays like the reference: a tall central geyser burst
 * plus wide fanning water arcs, dense flying droplets, mist plumes and
 * splash ripples - every landing point sits ON the corn field.
 *
 * IRRIGATION SWITCH: a big ON/OFF toggle sits right below the rectangle.
 * ON  -> pump vibrates, cascade flows, sprinklers splash.
 * OFF -> all water fades away and the pump falls silent.
 *
 * Honours prefers-reduced-motion (renders the finished still scene).
 */

/* ---------------- palette (matched to the reference image) ---------------- */
const C = {
  skyTop: "#41b6ef",
  skyLow: "#c9ecfd",
  sun: "#ffd93b",
  sunEdge: "#f5a623",
  sunHi: "#fff3b0",
  cloud: "#ffffff",
  cloudShade: "#dcf0fb",
  bird: "#4a3f35",
  mtn: "#7fa8d9",
  mtnLight: "#a9c8ec",
  bushDark: "#3f9a3a",
  bushMid: "#4aa844",
  bushLight: "#63c455",
  fence: "#e8c995",
  fenceEdge: "#a97e4f",
  lawn: "#8ed455",
  lawnDark: "#5fb13c",
  lawnLight: "#b4e870",
  trunk: "#a5691f",
  trunkDark: "#7a4a12",
  leafDark: "#3e9e3a",
  leafMid: "#5cc24c",
  leafLight: "#8ade5e",
  leafShine: "#bdf388",
  stone: "#e6e4de",
  stoneEdge: "#8f8d86",
  mortar: "#b5b2a8",
  wellInner: "#0f5fa8",
  water: "#37b6f0",
  waterLight: "#8ee0fb",
  waterDeep: "#1592d8",
  foam: "#eaf9ff",
  metal: "#3a3f46",
  metalEdge: "#17191c",
  metalHi: "#5f676f",
  pumpBlue: "#2f6fd6",
  pumpBlueDark: "#17345f",
  nozzle: "#e23b3b",
  nozzleDark: "#8e1d1d",
  soil: "#b57745",
  soilDark: "#8a4f28",
  plant: "#4fae42",
  plantEdge: "#2e7d28",
  plantLight: "#82dc63",
  frame: "#0d0d0d",
} as const;

/* ---------------- scene data (960x540 rectangular stage) ---------------- */

const CLOUDS = [
  { x: 108, y: 56, s: 0.95, dur: 26, delay: -2 },
  { x: 352, y: 94, s: 1.0, dur: 32, delay: -9 },
  { x: 585, y: 138, s: 0.55, dur: 30, delay: -17 },
  { x: 905, y: 150, s: 0.72, dur: 28, delay: -5 },
];

const BIRDS = [
  { path: "M -30 118 C 150 88, 320 128, 500 98 S 780 78, 995 108", dur: 27, begin: -4, s: 1 },
  { path: "M 995 66 C 800 46, 620 86, 430 66 S 120 46, -30 72", dur: 34, begin: -14, s: 0.78 },
  { path: "M -30 156 C 180 136, 360 166, 540 146 S 800 134, 995 154", dur: 23, begin: -8, s: 0.6 },
];

/* butterflies fluttering over the crops (closed looping flight paths) */
const BUTTERFLIES = [
  { path: "M 250 470 C 330 415, 470 425, 540 470 C 470 515, 320 515, 250 470 Z", dur: 16, begin: -3, s: 1, wing: "#f6a13c", edge: "#b96a1d" },
  { path: "M 610 385 C 690 340, 810 350, 860 400 C 800 445, 670 435, 610 385 Z", dur: 19, begin: -9, s: 0.72, wing: "#fdf3d8", edge: "#caa66b" },
];

/* sun rays: 12 triangular spokes, alternating long / short */
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);

/* sprinkler risers standing on the main field pipe.
 * arcs: side (-1 left / 1 right), reach = landing x-offset, drop = landing
 * y-offset below the nozzle tip. Every landing point sits ON the corn field. */
const RISERS: { x: number; baseY: number; topY: number; s: number; arcs: { side: 1 | -1; reach: number; drop: number; wide?: boolean }[] }[] = [
  {
    x: 500, baseY: 380, topY: 262, s: 1,
    arcs: [
      { side: -1, reach: 118, drop: 118, wide: true },
      { side: -1, reach: 76, drop: 122 },
      { side: -1, reach: 42, drop: 116 },
      { side: 1, reach: 148, drop: 104, wide: true },
      { side: 1, reach: 100, drop: 112 },
      { side: 1, reach: 56, drop: 118 },
    ],
  },
  {
    x: 680, baseY: 306, topY: 243, s: 0.72,
    arcs: [
      { side: -1, reach: 86, drop: 82, wide: true },
      { side: -1, reach: 50, drop: 88 },
      { side: 1, reach: 108, drop: 76, wide: true },
      { side: 1, reach: 54, drop: 86 },
    ],
  },
  {
    x: 830, baseY: 338, topY: 262, s: 0.85,
    arcs: [
      { side: -1, reach: 94, drop: 94, wide: true },
      { side: -1, reach: 54, drop: 100 },
      { side: 1, reach: 120, drop: 86, wide: true },
      { side: 1, reach: 62, drop: 96 },
    ],
  },
];

/* scattered droplets flung into the air around each plume (scaled per riser) */
const SCATTER = [
  { dx: -84, up: 78, land: 52, r: 2.0, dur: 1.15, begin: -0.15 },
  { dx: -52, up: 88, land: 78, r: 2.4, dur: 1.25, begin: -0.55 },
  { dx: -18, up: 92, land: 92, r: 2.1, dur: 1.2, begin: -0.8 },
  { dx: 22, up: 90, land: 88, r: 2.5, dur: 1.28, begin: -0.35 },
  { dx: 56, up: 84, land: 70, r: 2.0, dur: 1.18, begin: -0.7 },
  { dx: 92, up: 70, land: 48, r: 2.3, dur: 1.1, begin: -0.45 },
  { dx: 122, up: 52, land: 30, r: 1.9, dur: 1.05, begin: -0.9 },
  { dx: -112, up: 56, land: 34, r: 1.8, dur: 1.08, begin: -0.25 },
];

/* pop directions for splash droplets at the wide-arc impact points */
const POPS = [
  { dx: "-8px", dy: "-12px" },
  { dx: "8px", dy: "-14px" },
  { dx: "-3px", dy: "-16px" },
  { dx: "11px", dy: "-8px" },
];

/* corn rows on the soil (y centre, plant scale, spacing, x start) */
const ROWS = [
  { y: 312, s: 0.5, step: 46, x0: 640, lim: 946, ph: 0.5 },
  { y: 344, s: 0.62, step: 52, x0: 470, lim: 946, ph: 2.1 },
  { y: 382, s: 0.76, step: 60, x0: 430, lim: 946, ph: 1.2 },
  { y: 424, s: 0.92, step: 70, x0: 400, lim: 946, ph: 3.0 },
  { y: 472, s: 1.1, step: 82, x0: 330, lim: 946, ph: 0.2 },
  { y: 522, s: 1.3, step: 96, x0: 250, lim: 946, ph: 2.6 },
];

/* a few young plants in the bottom-left corner of the field */
const CORNER_PLANTS = [
  { x: 58, y: 512, s: 0.7, delay: -0.4 },
  { x: 118, y: 528, s: 0.85, delay: -1.3 },
  { x: 185, y: 522, s: 0.75, delay: -2.1 },
  { x: 95, y: 498, s: 0.6, delay: -0.9 },
];

/* grass tufts hugging the lawn-to-soil boundary and the front edge */
const TUFTS = [
  { x: 40, y: 474, s: 1.0 },
  { x: 95, y: 452, s: 0.9 },
  { x: 160, y: 430, s: 1.05 },
  { x: 230, y: 406, s: 0.9 },
  { x: 300, y: 386, s: 1.0 },
  { x: 380, y: 360, s: 0.85 },
  { x: 460, y: 338, s: 0.9 },
  { x: 560, y: 316, s: 0.85 },
  { x: 660, y: 298, s: 0.8 },
  { x: 760, y: 288, s: 0.85 },
  { x: 860, y: 280, s: 0.8 },
  { x: 930, y: 276, s: 0.8 },
  { x: 250, y: 536, s: 1.0 },
  { x: 430, y: 537, s: 0.95 },
  { x: 620, y: 538, s: 0.9 },
];

const ARIA: Record<Lang, string> = {
  en: "Living farm scene framed in a rounded rectangle: a stone well pours water into a pump that sprays the corn rows through three working sprinklers, under a sunny sky with drifting clouds, flying birds and a wooden fence",
  kn: "ಆಯತಾಕಾರದ ಚೌಕಟ್ಟಿನಲ್ಲಿ ಸುಂದರವಾದ ಸಜೀವ ಹೊಲದ ದೃಶ್ಯ: ಬಾವಿಯಿಂದ ನೀರು ಪಂಪ್ ಗೆ ಹರಿದು ಮೂರು ಸಿಂಪರಣಾ ಯಂತ್ರಗಳ ಮೂಲಕ ಬೆಳೆಗಳಿಗೆ ನೀರು, ಬಿಸಿಲು, ಮೋಡ, ಮರದ ಬೇಲಿ ಮತ್ತು ಹಾರುವ ಹಕ್ಕಿಗಳು",
  hi: "आयताकार फ़्रेम में जीवंत खेत का दृश्य: कुएँ से पानी पंप में बहकर तीन स्प्रिंकलर से फसलों की सिंचाई, सूरज, बादल, लकड़ी की बाड़ और उड़ते पक्षियों के साथ",
};

/* irrigation switch copy */
const UI: Record<Lang, { ctrl: string; on: string; off: string; start: string; stop: string }> = {
  en: {
    ctrl: "Irrigation pump",
    on: "Water flowing - the crops are drinking",
    off: "Irrigation off - fields at rest",
    start: "Turn irrigation on",
    stop: "Turn irrigation off",
  },
  kn: {
    ctrl: "ನೀರಾವರಿ ಪಂಪ್",
    on: "ಬೆಳೆಗಳಿಗೆ ನೀರು ಹರಿಯುತ್ತಿದೆ",
    off: "ನೀರಾವರಿ ಸ್ಥಗಿತವಾಗಿದೆ",
    start: "ನೀರಾವರಿ ಆನ್ ಮಾಡಿ",
    stop: "ನೀರಾವರಿ ಆಫ್ ಮಾಡಿ",
  },
  hi: {
    ctrl: "सिंचाई पंप",
    on: "फसलों तक पानी बह रहा है",
    off: "सिंचाई बंद है - खेत आराम में",
    start: "सिंचाई चालू करें",
    stop: "सिंचाई बंद करें",
  },
};

/* ---------------- helpers ---------------- */

function Cloud({ x, y, s, dur, delay, anim }: { x: number; y: number; s: number; dur: number; delay: number; anim: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g
        className={anim ? "km-drift" : undefined}
        style={anim ? { animationDuration: `${dur}s`, animationDelay: `${delay}s` } : undefined}
      >
        <g
          className={anim ? "km-bob" : undefined}
          style={anim ? { animationDuration: `${(dur / 4).toFixed(1)}s`, animationDelay: `${delay / 2}s` } : undefined}
        >
          <ellipse cx={0} cy={10} rx={58} ry={18} fill={C.cloudShade} />
          <ellipse cx={-26} cy={2} rx={30} ry={20} fill={C.cloud} />
          <ellipse cx={8} cy={-8} rx={36} ry={24} fill={C.cloud} />
          <ellipse cx={40} cy={4} rx={26} ry={16} fill={C.cloud} />
          <ellipse cx={0} cy={8} rx={52} ry={14} fill={C.cloud} />
        </g>
      </g>
    </g>
  );
}

function Butterfly({ path, dur, begin, s, wing, edge, anim }: { path: string; dur: number; begin: number; s: number; wing: string; edge: string; anim: boolean }) {
  return (
    <g>
      <animateMotion path={path} dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />
      <g transform={`scale(${s})`} opacity={0.96}>
        <g className={anim ? "km-wing-l" : undefined}>
          <path d="M -1.5 -1 C -9 -11, -16 -6, -10 1 C -15 6, -8 9, -1.5 2.5 Z" fill={wing} stroke={edge} strokeWidth={1} />
        </g>
        <g className={anim ? "km-wing-r" : undefined}>
          <path d="M 1.5 -1 C 9 -11, 16 -6, 10 1 C 15 6, 8 9, 1.5 2.5 Z" fill={wing} stroke={edge} strokeWidth={1} />
        </g>
        <ellipse cx={0} cy={0.5} rx={1.6} ry={3.4} fill="#5b4232" />
        <path d="M -0.8 -3 Q -2.5 -6.5 -3.5 -7.5" fill="none" stroke="#5b4232" strokeWidth={0.8} strokeLinecap="round" />
        <path d="M 0.8 -3 Q 2.5 -6.5 3.5 -7.5" fill="none" stroke="#5b4232" strokeWidth={0.8} strokeLinecap="round" />
      </g>
    </g>
  );
}

function Bird({ path, dur, begin, s }: { path: string; dur: number; begin: number; s: number }) {
  return (
    <g>
      <animateMotion path={path} dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />
      <g transform={`scale(${s})`} opacity={0.95}>
        <path
          d="M -11 0 Q -5.5 -10 0 -1 Q 5.5 -10 11 0"
          fill="none"
          stroke={C.bird}
          strokeWidth={3}
          strokeLinecap="round"
        >
          <animate
            attributeName="d"
            dur="0.55s"
            repeatCount="indefinite"
            values="M -11 0 Q -5.5 -11 0 -1 Q 5.5 -11 11 0; M -11 -7 Q -5.5 6 0 -2 Q 5.5 6 11 -7; M -11 0 Q -5.5 -11 0 -1 Q 5.5 -11 11 0"
          />
        </path>
        <circle cx={0} cy={-1.5} r={1.7} fill={C.bird} />
      </g>
    </g>
  );
}

/** One functioning sprinkler: riser pipe + red nozzle + a tall central
 *  geyser burst and wide fanning water arcs that all land ON the corn
 *  field, droplets flying along every path, mist plumes at the apexes and
 *  splash (ripple + popping droplets) at every impact point.
 *  `on` gates the animated droplets; `wStyle` fades the whole water body. */
function Sprinkler({
  x, baseY, topY, s, arcs, anim, on, wStyle,
}: {
  x: number;
  baseY: number;
  topY: number;
  s: number;
  arcs: { side: 1 | -1; reach: number; drop: number; wide?: boolean }[];
  anim: boolean;
  on: boolean;
  wStyle: React.CSSProperties;
}) {
  const ty = topY - 12 * s; // nozzle tip
  const built = arcs.map((a) => {
    const ex = x + a.side * a.reach;
    const ey = ty + a.drop;
    const d = `M ${x} ${ty} C ${x + a.side * a.reach * 0.3} ${ty - 62 * s}, ${x + a.side * a.reach * 0.72} ${ty - 34 * s}, ${ex} ${ey}`;
    return { d, ex, ey, wide: !!a.wide, side: a.side, reach: a.reach };
  });
  /* central geyser bursts: up high, falling back around the riser */
  const geyser = [
    { d: `M ${x} ${ty} C ${x - 10 * s} ${ty - 70 * s}, ${x - 30 * s} ${ty - 30 * s}, ${x - 40 * s} ${baseY - 8}`, lx: x - 40 * s, ly: baseY - 8 },
    { d: `M ${x} ${ty} C ${x + 10 * s} ${ty - 72 * s}, ${x + 32 * s} ${ty - 32 * s}, ${x + 42 * s} ${baseY - 8}`, lx: x + 42 * s, ly: baseY - 8 },
    { d: `M ${x} ${ty} C ${x - 4 * s} ${ty - 84 * s}, ${x + 6 * s} ${ty - 80 * s}, ${x + 2 * s} ${baseY - 6}`, lx: x + 2 * s, ly: baseY - 6 },
  ];
  return (
    <g>
      {/* riser pipe */}
      <rect x={x - 4.5 * s} y={topY - 4} width={9 * s} height={baseY - topY + 8} fill={C.metal} stroke={C.metalEdge} strokeWidth={1.4} />
      <rect x={x - 2 * s} y={topY - 2} width={2.6 * s} height={baseY - topY + 4} fill={C.metalHi} opacity={0.7} />
      <ellipse cx={x} cy={baseY} rx={8 * s} ry={3.4 * s} fill={C.metalEdge} opacity={0.55} />
      {/* red nozzle */}
      <rect x={x - 8 * s} y={topY - 15 * s} width={16 * s} height={13 * s} rx={3 * s} fill={C.nozzle} stroke={C.nozzleDark} strokeWidth={1.6} />
      <rect x={x - 3 * s} y={topY - 19 * s} width={6 * s} height={5 * s} rx={1.6 * s} fill={C.nozzleDark} />

      {/* ================= WATER BODY (fades with the switch) ================= */}
      <g style={{ ...wStyle, filter: "drop-shadow(0 0 4px rgba(234,249,255,0.55))" }}>
        {/* nozzle mist */}
        <ellipse cx={x} cy={ty + 6 * s} rx={15 * s} ry={5.5 * s} fill={C.foam} opacity={anim ? 0.45 : 0.4} className={anim ? "km-mist" : undefined} />
        {/* central geyser: two side bursts + one tall center column */}
        {geyser.map((g, i) => (
          <g key={`gg${i}`}>
            <path d={g.d} fill="none" stroke={C.waterLight} strokeWidth={3.6 * s} strokeLinecap="round" opacity={0.9} />
            <path d={g.d} fill="none" stroke={C.foam} strokeWidth={1.7 * s} strokeLinecap="round" opacity={0.95} className={anim ? "km-flow" : undefined} />
            <ellipse cx={g.lx} cy={g.ly} rx={8 * s} ry={3.4 * s} fill={C.foam} opacity={0.8} className={anim ? "km-mist" : undefined} style={anim ? { animationDelay: `${-(i * 0.5 + (x % 6) * 0.3)}s` } : undefined} />
          </g>
        ))}
        {/* foam crown at the plume top */}
        <ellipse cx={x} cy={ty - 52 * s} rx={14 * s} ry={6.5 * s} fill={C.foam} opacity={0.7} className={anim ? "km-mist" : undefined} />
        <ellipse cx={x} cy={ty - 38 * s} rx={22 * s} ry={8.5 * s} fill={C.foam} opacity={0.5} className={anim ? "km-mist" : undefined} style={anim ? { animationDelay: "-0.7s" } : undefined} />
        {/* fanning water arcs (double-stroked + animated foam flow) */}
        {built.map((a, i) => (
          <g key={i}>
            <path d={a.d} fill="none" stroke={C.waterLight} strokeWidth={(a.wide ? 5.6 : 4.6) * s} strokeLinecap="round" opacity={0.9} />
            <path d={a.d} fill="none" stroke={C.water} strokeWidth={(a.wide ? 3.8 : 3.2) * s} strokeLinecap="round" opacity={0.75} />
            <path d={a.d} fill="none" stroke={C.foam} strokeWidth={1.9 * s} strokeLinecap="round" opacity={0.9} className={anim ? "km-flow" : undefined} />
          </g>
        ))}
        {/* mist plumes at the apex of each wide arc */}
        {built
          .filter((a) => a.wide)
          .map((a, i) => (
            <ellipse
              key={`m-${i}`}
              cx={x + a.side * a.reach * 0.46}
              cy={ty - 42 * s}
              rx={12 * s}
              ry={5.5 * s}
              fill={C.foam}
              opacity={0.42}
              className={anim ? "km-mist" : undefined}
              style={anim ? { animationDelay: `${-(i * 0.5 + (x % 6) * 0.35)}s` } : undefined}
            />
          ))}
        {/* splash ripples where the water lands on the crops */}
        {built.map((a, i) => (
          <ellipse
            key={`r-${i}`}
            cx={a.ex}
            cy={a.ey}
            rx={a.wide ? 12 * s : 8.5 * s}
            ry={a.wide ? 4.4 * s : 3.2 * s}
            fill="none"
            stroke={C.foam}
            strokeWidth={1.7}
            className={anim ? "km-ripple" : undefined}
            style={anim ? { animationDelay: `${-(i * 0.45 + (x % 5) * 0.3)}s` } : { opacity: 0 }}
          />
        ))}
        {/* base splash around the riser foot */}
        <ellipse cx={x} cy={baseY} rx={13 * s} ry={4.4 * s} fill={C.foam} opacity={0.75} className={anim ? "km-mist" : undefined} />
      </g>

      {/* ============ FLYING DROPLETS (only while the pump is ON) ============ */}
      {on && (
        <g>
          {/* droplets racing along every fan arc */}
          {built.map((a, ai) =>
            [0, 1, 2, 3, 4].map((k) => (
              <circle key={`${ai}-${k}`} r={(a.wide ? 2.4 : 2) * s} fill={ai % 2 ? C.foam : C.waterLight} opacity={0.95}>
                <animateMotion path={a.d} dur={`${1.02 + 0.09 * ai}s`} begin={`${-0.19 * k - 0.17 * ai}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.7;1" dur={`${1.02 + 0.09 * ai}s`} begin={`${-0.19 * k - 0.17 * ai}s`} repeatCount="indefinite" />
              </circle>
            ))
          )}
          {/* droplets bursting up the geyser columns */}
          {geyser.map((g, gi) =>
            [0, 1].map((k) => (
              <circle key={`gd-${gi}-${k}`} r={2.2 * s} fill={C.foam} opacity={0.95}>
                <animateMotion path={g.d} dur={`${0.85 + 0.07 * gi}s`} begin={`${-0.3 * k - 0.21 * gi}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.7;1" dur={`${0.85 + 0.07 * gi}s`} begin={`${-0.3 * k - 0.21 * gi}s`} repeatCount="indefinite" />
              </circle>
            ))
          )}
          {/* scattered droplets flung into the air */}
          {SCATTER.map((p, si) => {
            const d = `M ${x} ${ty} Q ${x + p.dx * 0.45 * s} ${ty - p.up * s} ${x + p.dx * s} ${ty + p.land * s}`;
            return (
              <circle key={`sc-${si}`} r={p.r * s} fill={C.foam} opacity={0.9}>
                <animateMotion path={d} dur={`${p.dur}s`} begin={`${p.begin}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.72;1" dur={`${p.dur}s`} begin={`${p.begin}s`} repeatCount="indefinite" />
              </circle>
            );
          })}
          {/* sparkles inside the spray */}
          {built
            .filter((a) => a.wide)
            .map((a, ai) => (
              <circle
                key={`s-${ai}`}
                cx={x + a.side * a.reach * 0.58}
                cy={ty - 26 * s}
                r={2.6 * s}
                fill={C.foam}
                className="km-twinkle"
                style={{ animationDelay: `${-(0.4 * ai + (x % 5) * 0.28)}s` }}
              />
            ))}
          {/* popping droplets at the wide-arc impact points */}
          {built
            .filter((a) => a.wide)
            .map((a, ai) =>
              POPS.map((p, i) => (
                <circle
                  key={`p-${ai}-${i}`}
                  cx={a.ex}
                  cy={a.ey}
                  r={1.9 * s}
                  fill={C.foam}
                  className="km-pop"
                  style={{ ["--dx" as string]: p.dx, ["--dy" as string]: p.dy, animationDelay: `${-0.22 * i - 0.3 * ai}s` } as React.CSSProperties}
                />
              ))
            )}
        </g>
      )}
    </g>
  );
}

function CornPlant({ x, y, s, delay, anim }: { x: number; y: number; s: number; delay: number; anim: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={1.5} rx={16 * s} ry={4 * s} fill={C.soilDark} opacity={0.4} />
      <g transform={`scale(${s})`}>
        <use href="#km-corn" className={anim ? "km-sway" : undefined} style={anim ? { animationDelay: `${delay}s` } : undefined} />
      </g>
    </g>
  );
}

function GrassTuft({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <use href="#km-tuft" />
    </g>
  );
}

/* ---------------- main component ---------------- */

export default function SeedToPlantAnimation({ lang = "en" }: { lang?: Lang }) {
  /* Hydration-safe, reactive prefers-reduced-motion (server: false). */
  const reduced = useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener?.("change", cb);
      return () => mq.removeEventListener?.("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );
  const A = !reduced; // ambient animations on?

  /* ---- IRRIGATION SWITCH ---- */
  const [waterOn, setWaterOn] = useState(true);
  const ui = UI[lang];
  /* water body fades out smoothly; animated droplets unmount instantly */
  const wStyle: React.CSSProperties = {
    opacity: waterOn ? 1 : 0,
    transition: "opacity 0.55s ease",
  };

  return (
    <div className="mx-auto flex w-full max-w-[620px] flex-col items-center">
      <div className="km-scene-wrap relative w-full" role="img" aria-label={ARIA[lang]}>
        {/* ambient halo behind the frame - lights up while irrigating */}
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute -inset-2 -z-10 rounded-[36px] blur-2xl transition-colors duration-700 sm:-inset-3",
            waterOn ? "bg-sky-400/25" : "bg-transparent"
          )}
        />
        <svg viewBox="0 0 960 540" className="block h-auto w-full" aria-hidden focusable="false">
          <defs>
            <linearGradient id="km-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2f9fe4" />
              <stop offset="55%" stopColor="#6cc7f2" />
              <stop offset="100%" stopColor="#d9f2fe" />
            </linearGradient>
            <linearGradient id="km-haze" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.4" />
            </linearGradient>
            <linearGradient id="km-sheen-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="km-glow">
              <stop offset="0%" stopColor="#fff3b0" stopOpacity="0.95" />
              <stop offset="60%" stopColor="#ffe98a" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#ffe98a" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="km-sun-core" cx="35%" cy="35%">
              <stop offset="0%" stopColor={C.sunHi} />
              <stop offset="70%" stopColor={C.sun} />
              <stop offset="100%" stopColor="#f7b62a" />
            </radialGradient>
            <linearGradient id="km-water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.waterLight} />
              <stop offset="45%" stopColor={C.water} />
              <stop offset="100%" stopColor={C.waterDeep} />
            </linearGradient>
            <linearGradient id="km-cascade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.waterLight} />
              <stop offset="100%" stopColor={C.water} />
            </linearGradient>
            <linearGradient id="km-lawn" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.lawnLight} />
              <stop offset="35%" stopColor={C.lawn} />
              <stop offset="100%" stopColor={C.lawnDark} />
            </linearGradient>
            <linearGradient id="km-soil" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.soil} />
              <stop offset="100%" stopColor="#96562e" />
            </linearGradient>
            <linearGradient id="km-mtn" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.mtnLight} />
              <stop offset="100%" stopColor={C.mtn} />
            </linearGradient>
            <clipPath id="km-rect">
              <rect x="6" y="6" width="948" height="528" rx="28" />
            </clipPath>

            {/* young corn seedling, tip at (0,-33), base at (0,0) */}
            <g id="km-corn">
              <rect x={-1.4} y={-10} width={2.8} height={10} rx={1.2} fill={C.plantEdge} />
              <path d="M0 -3 C -5 -11 -13 -16 -22 -17 C -13 -8 -7 -3 0 -3 Z" fill={C.plant} stroke={C.plantEdge} strokeWidth={1.2} />
              <path d="M0 -3 C 5 -11 13 -16 22 -17 C 13 -8 7 -3 0 -3 Z" fill={C.plant} stroke={C.plantEdge} strokeWidth={1.2} />
              <path d="M0 -6 C -4 -14 -6 -22 -4 -29 C 1 -22 1 -13 0 -6 Z" fill={C.plantLight} stroke={C.plantEdge} strokeWidth={1.2} />
              <path d="M0 -6 C 4 -14 6 -22 4 -29 C -1 -22 -1 -13 0 -6 Z" fill={C.plant} stroke={C.plantEdge} strokeWidth={1.2} />
              <path d="M0 -9 C -1 -17 -1 -25 0 -33 C 1 -25 1 -17 0 -9 Z" fill={C.plantLight} stroke={C.plantEdge} strokeWidth={1.2} />
            </g>

            {/* foreground grass tuft, base at (0,0) */}
            <g id="km-tuft" fill="none" stroke={C.lawnDark} strokeWidth={2.4} strokeLinecap="round">
              <path d="M0 0 Q -5 -9 -9 -12" />
              <path d="M0 0 Q -1 -11 1 -16" />
              <path d="M0 0 Q 5 -8 10 -10" />
              <path d="M0 0 Q -8 -5 -13 -5" />
            </g>
          </defs>

          {/* ======== EVERYTHING CLIPPED TO THE ROUNDED RECTANGLE ======== */}
          <g clipPath="url(#km-rect)">
            {/* ======== SKY ======== */}
            <rect x={0} y={0} width={960} height={300} fill="url(#km-sky)" />

            {/* ======== SUN (top-right, triangular rays) ======== */}
            <g>
              <circle cx={758} cy={82} r={92} fill="url(#km-glow)" opacity={0.5} className={A ? "km-pulse" : undefined} style={A ? { animationDuration: "6s" } : undefined} />
              <circle cx={758} cy={82} r={60} fill="url(#km-glow)" className={A ? "km-pulse" : undefined} />
              <g className={A ? "km-spin-slow" : undefined}>
                {RAYS.map((a, i) => {
                  const r = (a * Math.PI) / 180;
                  const long = i % 2 === 0;
                  const rTip = long ? 74 : 61;
                  const rBase = 43;
                  const half = long ? 6.5 : 5;
                  const px = Math.cos(r + Math.PI / 2);
                  const py = Math.sin(r + Math.PI / 2);
                  const bx1 = 758 + Math.cos(r) * rBase + px * half;
                  const by1 = 82 + Math.sin(r) * rBase + py * half;
                  const bx2 = 758 + Math.cos(r) * rBase - px * half;
                  const by2 = 82 + Math.sin(r) * rBase - py * half;
                  const tx = 758 + Math.cos(r) * rTip;
                  const tyy = 82 + Math.sin(r) * rTip;
                  return (
                    <path
                      key={a}
                      d={`M ${bx1} ${by1} L ${tx} ${tyy} L ${bx2} ${by2} Z`}
                      fill="#f7b62a"
                      opacity={0.85}
                      className={A && i % 2 === 1 ? "km-shimmer" : undefined}
                      style={A && i % 2 === 1 ? { animationDelay: `${-i * 0.4}s` } : undefined}
                    />
                  );
                })}
              </g>
              <circle cx={758} cy={82} r={36} fill="url(#km-sun-core)" stroke={C.sunEdge} strokeWidth={3.5} className={A ? "km-pulse" : undefined} style={A ? { animationDelay: "-1.2s" } : undefined} />
              <ellipse cx={746} cy={69} rx={11} ry={8.5} fill={C.sunHi} opacity={0.9} />
              {A && <circle cx={737} cy={62} r={3} fill="#ffffff" className="km-twinkle" style={{ animationDelay: "-0.6s" }} />}
            </g>

            {/* ======== CLOUDS ======== */}
            {CLOUDS.map((cl, i) => (
              <Cloud key={i} {...cl} anim={A} />
            ))}

            {/* ======== BIRDS ======== */}
            {A && BIRDS.map((b, i) => <Bird key={i} {...b} />)}

            {/* ======== MOUNTAINS ======== */}
            <path d="M 340 196 L 560 132 L 780 196 Z" fill="url(#km-mtn)" />
            <path d="M 560 132 L 604 154 L 570 158 L 540 168 L 524 176 L 544 186 L 340 196 Z" fill={C.mtn} opacity={0.5} />
            <path d="M 660 196 L 830 146 L 960 196 Z" fill="url(#km-mtn)" />
            <path d="M 830 146 L 866 164 L 836 168 L 806 178 L 790 186 L 810 192 L 660 196 Z" fill={C.mtn} opacity={0.5} />
            <rect x={0} y={192} width={960} height={5} fill={C.mtnLight} opacity={0.5} />
            {/* aerial haze at the mountain feet */}
            <rect x={0} y={152} width={960} height={46} fill="url(#km-haze)" opacity={0.5} />

            {/* ======== BUSH LINE (horizon) ======== */}
            <g>
              {Array.from({ length: 30 }, (_, i) => (
                <circle key={`bd${i}`} cx={-8 + i * 33} cy={194} r={i % 2 ? 15 : 11} fill={C.bushDark} />
              ))}
              {Array.from({ length: 30 }, (_, i) => (
                <circle key={`bl${i}`} cx={8 + i * 33} cy={198} r={i % 2 ? 12 : 9} fill={C.bushLight} />
              ))}
              <rect x={0} y={194} width={960} height={14} fill={C.bushMid} />
            </g>

            {/* ======== LAWN ======== */}
            <rect x={0} y={196} width={960} height={115} fill="url(#km-lawn)" />
            <path d="M 0 238 Q 240 230 480 238 T 960 236 L 960 248 L 0 248 Z" fill={C.lawnDark} opacity={0.3} />
            <rect x={0} y={196} width={960} height={7} fill={C.lawnLight} opacity={0.7} />

            {/* ======== WOODEN FENCE along the horizon ======== */}
            <g>
              <path d="M 0 203 Q 240 199 480 203 T 960 201" fill="none" stroke={C.fenceEdge} strokeWidth={7} strokeLinecap="round" />
              <path d="M 0 203 Q 240 199 480 203 T 960 201" fill="none" stroke={C.fence} strokeWidth={4.5} strokeLinecap="round" />
              <path d="M 0 216 Q 240 212 480 216 T 960 214" fill="none" stroke={C.fenceEdge} strokeWidth={7} strokeLinecap="round" />
              <path d="M 0 216 Q 240 212 480 216 T 960 214" fill="none" stroke={C.fence} strokeWidth={4.5} strokeLinecap="round" />
              {Array.from({ length: 18 }, (_, i) => {
                const px = 14 + i * 54;
                return (
                  <g key={`fp${i}`}>
                    <rect x={px - 4} y={192} width={8} height={32} rx={2.5} fill={C.fence} stroke={C.fenceEdge} strokeWidth={1.6} />
                    <rect x={px - 4} y={192} width={8} height={5} rx={2} fill={C.fenceEdge} opacity={0.65} />
                  </g>
                );
              })}
            </g>

            {/* ======== BIG FLUFFY TREE (left, in front of the fence) ======== */}
            <g>
              <path d="M 152 244 C 158 208 162 184 168 152 L 192 152 C 198 184 202 208 208 244 Z" fill={C.trunk} stroke={C.trunkDark} strokeWidth={2.8} />
              <path d="M 170 160 C 158 172 146 177 134 175" fill="none" stroke={C.trunk} strokeWidth={11} strokeLinecap="round" />
              <path d="M 190 160 C 202 172 214 177 226 175" fill="none" stroke={C.trunk} strokeWidth={11} strokeLinecap="round" />
              <g className={A ? "km-sway-slow" : undefined}>
                {/* dark under-layer */}
                <circle cx={88} cy={98} r={40} fill={C.leafDark} />
                <circle cx={262} cy={92} r={42} fill={C.leafDark} />
                <circle cx={175} cy={48} r={46} fill={C.leafDark} />
                <circle cx={84} cy={148} r={34} fill={C.leafDark} />
                <circle cx={266} cy={146} r={34} fill={C.leafDark} />
                <circle cx={175} cy={155} r={48} fill={C.leafDark} />
                {/* mid layer */}
                <circle cx={175} cy={100} r={60} fill={C.leafMid} />
                <circle cx={122} cy={72} r={42} fill={C.leafMid} />
                <circle cx={230} cy={70} r={42} fill={C.leafMid} />
                <circle cx={130} cy={132} r={40} fill={C.leafMid} />
                <circle cx={220} cy={132} r={40} fill={C.leafMid} />
                {/* light layer */}
                <circle cx={175} cy={94} r={46} fill={C.leafLight} />
                <circle cx={130} cy={68} r={30} fill={C.leafLight} />
                <circle cx={222} cy={66} r={30} fill={C.leafLight} />
                <circle cx={148} cy={124} r={32} fill={C.leafLight} opacity={0.9} />
                {/* shine highlights */}
                <circle cx={162} cy={78} r={20} fill={C.leafShine} opacity={0.85} />
                <circle cx={202} cy={90} r={16} fill={C.leafShine} opacity={0.8} />
              </g>
            </g>

            {/* ======== SOIL FIELD (diagonal wedge like the reference) ======== */}
            <path d="M 0 500 Q 140 462 260 420 Q 420 368 560 322 Q 740 278 960 266 L 960 540 L 0 540 Z" fill="url(#km-soil)" />
            <path d="M 0 500 Q 140 462 260 420 Q 420 368 560 322 Q 740 278 960 266" fill="none" stroke={C.soilDark} strokeWidth={3.5} opacity={0.4} />
            {ROWS.map((r, i) => (
              <path
                key={`fur${i}`}
                d={`M ${r.x0 - 40} ${r.y + 5} Q 500 ${r.y - 4} 950 ${r.y + 2}`}
                fill="none"
                stroke={C.soilDark}
                strokeWidth={8}
                opacity={0.3}
              />
            ))}
            {/* short till marks */}
            {[380, 460, 545, 630, 715, 800, 885].map((tx, i) => (
              <line key={`till${i}`} x1={tx} y1={392 + i * 14} x2={tx + 26} y2={396 + i * 14} stroke={C.soilDark} strokeWidth={3.5} opacity={0.22} strokeLinecap="round" />
            ))}

            {/* ======== MAIN PIPE (pump -> field, undulating) ======== */}
            <g>
              <path d="M 458 352 C 486 372, 494 378 500 380 C 560 352, 620 306 680 306 C 730 306, 780 336 830 338 C 880 346, 920 356 958 358" fill="none" stroke={C.metalEdge} strokeWidth={12} strokeLinecap="round" />
              <path d="M 458 352 C 486 372, 494 378 500 380 C 560 352, 620 306 680 306 C 730 306, 780 336 830 338 C 880 346, 920 356 958 358" fill="none" stroke={C.metal} strokeWidth={8} strokeLinecap="round" />
              <path d="M 458 352 C 486 372, 494 378 500 380 C 560 352, 620 306 680 306 C 730 306, 780 336 830 338 C 880 346, 920 356 958 358" fill="none" stroke={C.metalHi} strokeWidth={2.4} strokeLinecap="round" opacity={0.8} transform="translate(0 -2.2)" />
            </g>

            {/* ======== FOREGROUND DRIP LINE (weaves between the rows) ======== */}
            <g>
              <path d="M 40 512 C 240 496, 480 470, 700 452 C 800 444, 900 436, 958 432" fill="none" stroke={C.metalEdge} strokeWidth={13} strokeLinecap="round" />
              <path d="M 40 512 C 240 496, 480 470, 700 452 C 800 444, 900 436, 958 432" fill="none" stroke={C.metal} strokeWidth={9} strokeLinecap="round" />
              <path d="M 40 512 C 240 496, 480 470, 700 452 C 800 444, 900 436, 958 432" fill="none" stroke={C.metalHi} strokeWidth={2.6} strokeLinecap="round" opacity={0.8} transform="translate(0 -2.4)" />
              {[300, 600, 900].map((cx, i) => {
                const cy = [489, 461, 435][i];
                return <rect key={cx} x={cx - 5} y={cy - 7} width={10} height={14} rx={2.5} fill={C.metalEdge} />;
              })}
            </g>

            {/* ======== SPRINKLERS (all water lands on the crops) ======== */}
            {RISERS.map((rs, i) => (
              <Sprinkler key={i} {...rs} anim={A} on={waterOn} wStyle={wStyle} />
            ))}

            {/* ======== CORN ROWS ======== */}
            {ROWS.map((r, ri) =>
              Array.from({ length: Math.ceil((r.lim - r.x0) / r.step) + 1 }, (_, pi) => {
                const px = r.x0 + pi * r.step + ((pi + ri) % 2 ? 7 : -6);
                if (px > r.lim) return null;
                return <CornPlant key={`${ri}-${pi}`} x={px} y={r.y} s={r.s} delay={-(r.ph + pi * 0.35)} anim={A} />;
              })
            )}

            {/* ======== YOUNG PLANTS bottom-left corner ======== */}
            {CORNER_PLANTS.map((p, i) => (
              <CornPlant key={`cp${i}`} x={p.x} y={p.y} s={p.s} delay={p.delay} anim={A} />
            ))}

            {/* ======== WATER DROPLETS SHIMMERING ON THE LEAVES (while irrigating) ======== */}
            {waterOn &&
              A &&
              ROWS.flatMap((r, ri) =>
                [1, 4, 8].map((k) => {
                  const px = r.x0 + k * r.step + ((k + ri) % 2 ? 7 : -6);
                  if (px > r.lim) return null;
                  return (
                    <circle
                      key={`ls${ri}-${k}`}
                      cx={px}
                      cy={r.y - 16 * r.s}
                      r={1.7 * r.s}
                      fill={C.foam}
                      className="km-twinkle"
                      style={{ animationDelay: `${-(ri * 0.7 + k * 0.35)}s`, animationDuration: "2.2s" }}
                    />
                  );
                })
              )}

            {/* ======== BUTTERFLIES fluttering over the crops ======== */}
            {A && BUTTERFLIES.map((bf, i) => <Butterfly key={i} {...bf} anim={A} />)}

            {/* ======== WELL (big stone well, left) ======== */}
            <g>
              {/* body */}
              <path d="M 18 244 L 18 384 Q 18 398 34 398 L 164 398 Q 180 398 180 384 L 180 244 Z" fill={C.stone} stroke={C.stoneEdge} strokeWidth={2.5} />
              {/* stone courses */}
              {[272, 300, 328, 356, 378].map((sy) => (
                <path key={sy} d={`M 18 ${sy} Q 99 ${sy + 6} 180 ${sy}`} fill="none" stroke={C.mortar} strokeWidth={2} />
              ))}
              {[52, 99, 146].map((mx) => (
                <line key={`a${mx}`} x1={mx} y1={248} x2={mx} y2={270} stroke={C.mortar} strokeWidth={2} />
              ))}
              {[34, 76, 122, 164].map((mx) => (
                <line key={`b${mx}`} x1={mx} y1={276} x2={mx} y2={298} stroke={C.mortar} strokeWidth={2} />
              ))}
              {[52, 99, 146].map((mx) => (
                <line key={`c${mx}`} x1={mx} y1={304} x2={mx} y2={326} stroke={C.mortar} strokeWidth={2} />
              ))}
              {[34, 76, 122, 164].map((mx) => (
                <line key={`d${mx}`} x1={mx} y1={332} x2={mx} y2={354} stroke={C.mortar} strokeWidth={2} />
              ))}
              {[52, 99, 146].map((mx) => (
                <line key={`e${mx}`} x1={mx} y1={360} x2={mx} y2={380} stroke={C.mortar} strokeWidth={2} />
              ))}
              {/* water */}
              <ellipse cx={99} cy={243} rx={72} ry={13} fill={C.wellInner} />
              <ellipse cx={99} cy={243} rx={62} ry={11} fill="url(#km-water)" />
              <g style={wStyle}>
                <ellipse cx={82} cy={242} rx={22} ry={4} fill="none" stroke={C.foam} strokeWidth={1.8} opacity={0.8} className={A ? "km-ripple" : undefined} />
                <ellipse cx={114} cy={245} rx={28} ry={5} fill="none" stroke={C.foam} strokeWidth={1.8} opacity={0.6} className={A ? "km-ripple" : undefined} style={A ? { animationDelay: "-0.9s" } : undefined} />
                {A && waterOn && <circle cx={132} cy={240} r={1.8} fill={C.foam} className="km-twinkle" />}
              </g>
              {/* rim */}
              <ellipse cx={99} cy={243} rx={82} ry={17} fill="none" stroke={C.stoneEdge} strokeWidth={7} />
              <ellipse cx={99} cy={242} rx={82} ry={17} fill="none" stroke={C.stone} strokeWidth={3.5} />
            </g>

            {/* ======== PUMP (blue motor + black volute on concrete pad) ======== */}
            <g className={A && waterOn ? "km-vib" : undefined}>
              {/* pad */}
              <rect x={284} y={366} width={192} height={9} rx={2.5} fill="#e3e3e3" stroke="#a7a7a7" strokeWidth={1.2} />
              <rect x={284} y={375} width={192} height={9} rx={2.5} fill="#c2c2c2" stroke="#a7a7a7" strokeWidth={1.2} />
              {/* feet */}
              <rect x={302} y={356} width={16} height={11} rx={2} fill={C.metalEdge} />
              <rect x={352} y={356} width={16} height={11} rx={2} fill={C.metalEdge} />
              <rect x={438} y={356} width={16} height={11} rx={2} fill={C.metalEdge} />
              {/* inlet funnel where the cascade lands */}
              <path d="M 288 340 L 304 356" fill="none" stroke={C.metalEdge} strokeWidth={12} strokeLinecap="round" />
              <path d="M 288 340 L 304 356" fill="none" stroke={C.metal} strokeWidth={7.5} strokeLinecap="round" />
              {/* motor body (blue, ribbed) */}
              <rect x={296} y={308} width={106} height={50} rx={12} fill={C.pumpBlue} stroke={C.pumpBlueDark} strokeWidth={2} />
              {[312, 326, 340, 354, 368, 382].map((fx) => (
                <line key={fx} x1={fx} y1={315} x2={fx} y2={352} stroke={C.pumpBlueDark} strokeWidth={4} strokeLinecap="round" opacity={0.55} />
              ))}
              <rect x={296} y={308} width={106} height={14} rx={7} fill={C.pumpBlueDark} opacity={0.35} />
              {/* black volute */}
              <circle cx={426} cy={333} r={29} fill={C.metal} stroke={C.metalEdge} strokeWidth={2.5} />
              <circle cx={426} cy={333} r={13} fill={C.pumpBlueDark} />
              <circle cx={426} cy={333} r={5} fill={C.metalEdge} />
              {[408, 426, 444].map((bx, i) => (
                <circle key={`bolt${bx}`} cx={bx} cy={i === 1 ? 311 : 333 + (i === 0 ? -14 : 14)} r={2.4} fill={C.metalHi} />
              ))}
              {/* top elbow pipe */}
              <path d="M 350 308 L 350 292 Q 350 284 358 284 L 374 284" fill="none" stroke={C.metalEdge} strokeWidth={10} strokeLinecap="round" />
              <path d="M 350 308 L 350 292 Q 350 284 358 284 L 374 284" fill="none" stroke={C.metal} strokeWidth={6} strokeLinecap="round" />
              <circle cx={376} cy={284} r={5.5} fill={C.metalEdge} />
            </g>

            {/* ======== WATER CASCADE: well spout -> pump inlet ======== */}
            <g>
              {/* spout pipe (hardware, always visible) */}
              <path d="M 168 232 L 194 232 Q 206 232 206 244 L 206 252" fill="none" stroke={C.metalEdge} strokeWidth={12} strokeLinecap="round" />
              <path d="M 168 232 L 192 232 Q 204 232 204 242 L 204 250" fill="none" stroke={C.metal} strokeWidth={8} strokeLinecap="round" />
              {/* falling water band (fades with the switch) */}
              <g style={{ ...wStyle, filter: "drop-shadow(0 0 5px rgba(234,249,255,0.6))" }}>
                {/* burst of foam at the spout lip */}
                <ellipse cx={206} cy={252} rx={10} ry={4.6} fill={C.foam} opacity={0.9} className={A ? "km-mist" : undefined} />
                {/* wide cascade band */}
                <path d="M 206 256 C 230 292, 262 330, 294 350" fill="none" stroke="url(#km-cascade)" strokeWidth={15} strokeLinecap="round" opacity={0.95} />
                <path d="M 206 256 C 230 292, 262 330, 294 350" fill="none" stroke={C.foam} strokeWidth={6} strokeLinecap="round" opacity={0.95} className={A ? "km-flow-lg" : undefined} />
                <path d="M 212 262 C 236 296, 264 332, 294 350" fill="none" stroke={C.waterLight} strokeWidth={3.2} strokeLinecap="round" opacity={0.8} className={A ? "km-flow" : undefined} />
                {/* splash foam at the pump inlet */}
                <ellipse cx={296} cy={352} rx={16} ry={6} fill={C.foam} opacity={0.85} className={A ? "km-mist" : undefined} />
                <ellipse cx={292} cy={356} rx={22} ry={4.5} fill={C.foam} opacity={0.5} className={A ? "km-mist" : undefined} style={A ? { animationDelay: "-0.8s" } : undefined} />
              </g>
              {/* droplets falling off the stream (only while ON) */}
              {waterOn &&
                A &&
                [0, 1, 2, 3, 4].map((k) => (
                  <circle key={k} r={k % 2 ? 2.5 : 2.1} fill={C.foam} opacity={0.95}>
                    <animateMotion path="M 208 258 C 232 294, 264 332, 296 352" dur="0.8s" begin={`${-0.16 * k}s`} repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.7;1" dur="0.8s" begin={`${-0.16 * k}s`} repeatCount="indefinite" />
                  </circle>
                ))}
              {/* popping droplets at the inlet splash */}
              {waterOn &&
                A &&
                POPS.map((p, i) => (
                  <circle
                    key={`cp${i}`}
                    cx={296}
                    cy={352}
                    r={1.9}
                    fill={C.foam}
                    className="km-pop"
                    style={{ ["--dx" as string]: p.dx, ["--dy" as string]: p.dy, animationDelay: `${-0.22 * i}s` } as React.CSSProperties}
                  />
                ))}
            </g>

            {/* ======== FOREGROUND GRASS ======== */}
            {TUFTS.map((t, i) => (
              <GrassTuft key={i} {...t} />
            ))}

            {/* ======== SUNLIGHT SHEEN sweeping across the scene ======== */}
            {A && <rect x={-320} y={-40} width={300} height={640} fill="url(#km-sheen-grad)" className="km-sheen" aria-hidden />}
          </g>

          {/* ======== RECTANGLE FRAME (same bold black outline) ======== */}
          <rect x="5.5" y="5.5" width="949" height="529" rx="30" fill="none" stroke={C.frame} strokeWidth="11" />
        </svg>
      </div>

      {/* ======== IRRIGATION SWITCH (below the rectangle) ======== */}
      <div className="mt-4 flex flex-col items-center gap-2 sm:mt-5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
          <Power className="h-3.5 w-3.5" aria-hidden />
          {ui.ctrl}
        </span>
        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setWaterOn((v) => !v)}
          aria-pressed={waterOn}
          aria-label={waterOn ? ui.stop : ui.start}
          className={cn(
            "relative inline-flex h-[52px] w-32 items-center rounded-full border-2 px-1 outline-none transition-colors duration-500 focus-visible:ring-4 focus-visible:ring-ring/40",
            waterOn
              ? "border-sky-500/70 bg-gradient-to-r from-sky-400 via-cyan-400 to-sky-500 shadow-[0_0_26px_rgba(14,165,233,0.45),inset_0_2px_6px_rgba(255,255,255,0.35)]"
              : "border-border bg-muted/80 shadow-inner"
          )}
        >
          <span
            aria-hidden
            className={cn(
              "absolute left-4 text-xs font-black tracking-widest text-white transition-opacity duration-300",
              waterOn ? "opacity-100" : "opacity-0"
            )}
          >
            ON
          </span>
          <span
            aria-hidden
            className={cn(
              "absolute right-3.5 text-xs font-black tracking-widest text-muted-foreground/80 transition-opacity duration-300",
              !waterOn ? "opacity-100" : "opacity-0"
            )}
          >
            OFF
          </span>
          <motion.span
            aria-hidden
            className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-md ring-1 ring-black/10"
            animate={{ x: waterOn ? 78 : 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 28 }}
          >
            {waterOn && <span className="absolute inset-0 -z-10 rounded-full bg-sky-400/50 blur-md animate-pulse" />}
            <Droplets className={cn("h-5 w-5 transition-colors duration-300", waterOn ? "text-sky-500" : "text-muted-foreground/50")} />
          </motion.span>
        </motion.button>
        <p
          aria-live="polite"
          className={cn(
            "text-center text-xs font-semibold transition-colors duration-300",
            waterOn ? "text-sky-600 dark:text-sky-400" : "text-muted-foreground"
          )}
        >
          {waterOn ? ui.on : ui.off}
        </p>
      </div>
    </div>
  );
}

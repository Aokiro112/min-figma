import React from 'react';

const COS30 = 0.8660254;
const SIN30 = 0.5;
const OX = 382;
const OY = 304;

type Pt = [number, number];

/** Project 3D world coordinates (x: down-right, y: down-left, z: up) into 2D SVG coordinates. */
function iso(x: number, y: number, z = 0): Pt {
  return [
    +(OX + (x - y) * COS30).toFixed(2),
    +(OY + (x + y) * SIN30 - z).toFixed(2),
  ];
}

function pts(points: Pt[]): string {
  return points.map(([x, y]) => `${x},${y}`).join(' ');
}

/**
 * Build SVG path data for a rounded-corner isometric prism (top face, left-front +y face,
 * right-front +x face, and full outer silhouette stroke).
 */
function buildRoundedIsoPrism(
  cx: number,
  cy: number,
  w: number,
  d: number,
  z0: number,
  z1: number,
  r: number,
) {
  const hx = w / 2;
  const hy = d / 2;
  const cr = Math.min(r, hx * 0.45, hy * 0.45);
  const k = cr * 0.5523;

  const p = (dx: number, dy: number, z: number) => iso(cx + dx, cy + dy, z);

  // Top face closed loop (clockwise in world space)
  const top = (z: number) => {
    const a = p(-hx + cr, -hy, z);
    const b = p(hx - cr, -hy, z);
    const c1 = p(hx - cr + k, -hy, z);
    const c2 = p(hx, -hy + cr - k, z);
    const c = p(hx, -hy + cr, z);

    const d1 = p(hx, hy - cr, z);
    const e1 = p(hx, hy - cr + k, z);
    const e2 = p(hx - cr + k, hy, z);
    const e = p(hx - cr, hy, z);

    const f = p(-hx + cr, hy, z);
    const g1 = p(-hx + cr - k, hy, z);
    const g2 = p(-hx, hy - cr + k, z);
    const g = p(-hx, hy - cr, z);

    const h = p(-hx, -hy + cr, z);
    const i1 = p(-hx, -hy + cr - k, z);
    const i2 = p(-hx + cr - k, -hy, z);

    return [
      `M${a[0]},${a[1]}`,
      `L${b[0]},${b[1]}`,
      `C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${c[0]},${c[1]}`,
      `L${d1[0]},${d1[1]}`,
      `C${e1[0]},${e1[1]} ${e2[0]},${e2[1]} ${e[0]},${e[1]}`,
      `L${f[0]},${f[1]}`,
      `C${g1[0]},${g1[1]} ${g2[0]},${g2[1]} ${g[0]},${g[1]}`,
      `L${h[0]},${h[1]}`,
      `C${i1[0]},${i1[1]} ${i2[0]},${i2[1]} ${a[0]},${a[1]}`,
      'Z',
    ].join(' ');
  };

  // Left-front (+y) visible side: from (-hx, hy - cr) -> (-hx + cr, hy) -> (hx - cr, hy) -> (hx, hy) split at front corner (hx - cr*0.29, hy - cr*0.29)
  const frontMidX = hx - cr * 0.2929;
  const frontMidY = hy - cr * 0.2929;
  const leftCornerX = -hx + cr * 0.2929;
  const leftCornerY = hy - cr * 0.2929;
  const rightCornerX = hx - cr * 0.2929;
  const rightCornerY = -hy + cr * 0.2929;

  // Simplified crisp side faces using the tangent silhouette extremes:
  // Left extreme in 2D is (-hx + cr*0.29, hy - cr*0.29); frontmost is (hx - cr*0.29, hy - cr*0.29)?
  // Actually in iso (x - y), min (x-y) occurs where dx - dy is min -> (-hx, +hy) corner!
  // On a rounded corner (-hx, +hy), the tangent parallel to z-axis is at 45°: (-hx + cr*(1-0.707), hy - cr*(1-0.707))
  // Front-bottom (+x, +y) split is at (hx - cr*(1-0.707), hy - cr*(1-0.707))? Wait:
  // Let's trace exact rounded-corner 45-degree points:
  const s = cr * (1 - Math.SQRT1_2);
  const lm = [-hx + s, hy - s] as const; // leftmost silhouette edge
  const fm = [hx - s, hy - s] as const; // frontmost corner split
  const rm = [hx - s, -hy + s] as const; // rightmost silhouette edge

  // Left-front (+y) side face: from lm -> (-hx+cr, hy) -> (hx-cr, hy) -> fm
  const lt0 = p(lm[0], lm[1], z1);
  const lb0 = p(lm[0], lm[1], z0);
  const f1t = p(-hx + cr, hy, z1);
  const f1b = p(-hx + cr, hy, z0);
  const f2t = p(hx - cr, hy, z1);
  const f2b = p(hx - cr, hy, z0);
  const fmt = p(fm[0], fm[1], z1);
  const fmb = p(fm[0], fm[1], z0);

  // Control points for half-corners around lm -> f1 and f2 -> fm
  const kh = cr * 0.265;
  const lc1t = p(lm[0] + kh * 0.7, lm[1] + kh * 0.7, z1);
  const lc2t = p(-hx + cr - kh, hy, z1);
  const lc1b = p(-hx + cr - kh, hy, z0);
  const lc2b = p(lm[0] + kh * 0.7, lm[1] + kh * 0.7, z0);

  const fc1t = p(hx - cr + kh, hy, z1);
  const fc2t = p(fm[0] + kh * 0.7, fm[1] + kh * 0.7, z1);
  const fc1b = p(fm[0] + kh * 0.7, fm[1] + kh * 0.7, z0);
  const fc2b = p(hx - cr + kh, hy, z0);

  const leftSide = [
    `M${lt0[0]},${lt0[1]}`,
    `C${lc1t[0]},${lc1t[1]} ${lc2t[0]},${lc2t[1]} ${f1t[0]},${f1t[1]}`,
    `L${f2t[0]},${f2t[1]}`,
    `C${fc1t[0]},${fc1t[1]} ${fc2t[0]},${fc2t[1]} ${fmt[0]},${fmt[1]}`,
    `L${fmb[0]},${fmb[1]}`,
    `C${fc1b[0]},${fc1b[1]} ${fc2b[0]},${fc2b[1]} ${f2b[0]},${f2b[1]}`,
    `L${f1b[0]},${f1b[1]}`,
    `C${lc1b[0]},${lc1b[1]} ${lc2b[0]},${lc2b[1]} ${lb0[0]},${lb0[1]}`,
    'Z',
  ].join(' ');

  // Right-front (+x) side face: from fm -> (hx, hy-cr) -> (hx, -hy+cr) -> rm
  const r1t = p(hx, hy - cr, z1);
  const r1b = p(hx, hy - cr, z0);
  const r2t = p(hx, -hy + cr, z1);
  const r2b = p(hx, -hy + cr, z0);
  const rmt = p(rm[0], rm[1], z1);
  const rmb = p(rm[0], rm[1], z0);

  const rc1t = p(fm[0] + kh * 0.7, fm[1] - kh * 0.7, z1);
  const rc2t = p(hx, hy - cr + kh, z1);
  const rc1b = p(hx, hy - cr + kh, z0);
  const rc2b = p(fm[0] + kh * 0.7, fm[1] - kh * 0.7, z0);

  const rmc1t = p(hx, -hy + cr - kh, z1);
  const rmc2t = p(rm[0] + kh * 0.7, rm[1] + kh * 0.7, z1);
  const rmc1b = p(rm[0] + kh * 0.7, rm[1] + kh * 0.7, z0);
  const rmc2b = p(hx, -hy + cr - kh, z0);

  const rightSide = [
    `M${fmt[0]},${fmt[1]}`,
    `C${rc1t[0]},${rc1t[1]} ${rc2t[0]},${rc2t[1]} ${r1t[0]},${r1t[1]}`,
    `L${r2t[0]},${r2t[1]}`,
    `C${rmc1t[0]},${rmc1t[1]} ${rmc2t[0]},${rmc2t[1]} ${rmt[0]},${rmt[1]}`,
    `L${rmb[0]},${rmb[1]}`,
    `C${rmc1b[0]},${rmc1b[1]} ${rmc2b[0]},${rmc2b[1]} ${r2b[0]},${r2b[1]}`,
    `L${r1b[0]},${r1b[1]}`,
    `C${rc1b[0]},${rc1b[1]} ${rc2b[0]},${rc2b[1]} ${fmb[0]},${fmb[1]}`,
    'Z',
  ].join(' ');

  void frontMidX;
  void frontMidY;
  void leftCornerX;
  void leftCornerY;
  void rightCornerX;
  void rightCornerY;

  return {
    top: top(z1),
    bottom: top(z0),
    leftSide,
    rightSide,
  };
}

interface PrismColors {
  top: string;
  left: string;
  right: string;
  stroke?: string;
}

const RoundedIsoBox: React.FC<{
  cx: number;
  cy: number;
  w: number;
  d: number;
  z0: number;
  z1: number;
  r?: number;
  colors: PrismColors;
  strokeWidth?: number;
  shadow?: boolean;
  shadowOffset?: number;
}> = ({
  cx,
  cy,
  w,
  d,
  z0,
  z1,
  r = 8,
  colors,
  strokeWidth = 0.5,
  shadow = false,
  shadowOffset = 6,
}) => {
  const geom = buildRoundedIsoPrism(cx, cy, w, d, z0, z1, r);
  const stroke = colors.stroke ?? 'none';
  return (
    <g>
      {shadow && (
        <path
          d={geom.bottom}
          transform={`translate(0 ${shadowOffset})`}
          fill="rgb(0 0 0 / 0.38)"
        />
      )}
      <path d={geom.leftSide} fill={colors.left} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      <path d={geom.rightSide} fill={colors.right} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      <path d={geom.top} fill={colors.top} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </g>
  );
};

/** Sharp-corner isometric box (used for bars, crates, cubes). */
const SharpIsoBox: React.FC<{
  cx: number;
  cy: number;
  w: number;
  d: number;
  z0: number;
  z1: number;
  colors: PrismColors;
  strokeWidth?: number;
  opacity?: number;
}> = ({ cx, cy, w, d, z0, z1, colors, strokeWidth = 0.45, opacity = 1 }) => {
  const hx = w / 2;
  const hy = d / 2;
  const topPts: Pt[] = [
    iso(cx - hx, cy - hy, z1),
    iso(cx + hx, cy - hy, z1),
    iso(cx + hx, cy + hy, z1),
    iso(cx - hx, cy + hy, z1),
  ];
  const leftPts: Pt[] = [
    iso(cx - hx, cy + hy, z1),
    iso(cx + hx, cy + hy, z1),
    iso(cx + hx, cy + hy, z0),
    iso(cx - hx, cy + hy, z0),
  ];
  const rightPts: Pt[] = [
    iso(cx + hx, cy + hy, z1),
    iso(cx + hx, cy - hy, z1),
    iso(cx + hx, cy - hy, z0),
    iso(cx + hx, cy + hy, z0),
  ];
  const stroke = colors.stroke ?? 'none';
  return (
    <g opacity={opacity}>
      <polygon points={pts(leftPts)} fill={colors.left} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      <polygon points={pts(rightPts)} fill={colors.right} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      <polygon points={pts(topPts)} fill={colors.top} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </g>
  );
};

/** Isometric hexagon prism for the top-left node cluster. */
const IsoHexPrism: React.FC<{
  cx: number;
  cy: number;
  rad: number;
  z0: number;
  z1: number;
  colors: PrismColors;
}> = ({ cx, cy, rad, z0, z1, colors }) => {
  const angles = [0, 60, 120, 180, 240, 300].map((a) => (a * Math.PI) / 180);
  const topPts = angles.map((a) => iso(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, z1));
  const botPts = angles.map((a) => iso(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, z0));
  const stroke = colors.stroke ?? 'none';

  // Front-facing edges in iso (x + y largest): indices 0->1, 1->2, 2->3
  const faces = [
    { pts: [topPts[0], topPts[1], botPts[1], botPts[0]], fill: colors.right },
    { pts: [topPts[1], topPts[2], botPts[2], botPts[1]], fill: colors.left },
    { pts: [topPts[2], topPts[3], botPts[3], botPts[2]], fill: colors.left },
  ];

  return (
    <g>
      {faces.map((f, idx) => (
        <polygon
          key={idx}
          points={pts(f.pts)}
          fill={f.fill}
          stroke={stroke}
          strokeWidth={0.45}
          strokeLinejoin="round"
        />
      ))}
      <polygon points={pts(topPts)} fill={colors.top} stroke={stroke} strokeWidth={0.45} strokeLinejoin="round" />
    </g>
  );
};

/** Isometric gold location pin on a dark charcoal square plinth. */
const LocationPin: React.FC<{
  cx: number;
  cy: number;
  bobClass: string;
}> = ({ cx, cy, bobClass }) => {
  const [px, py] = iso(cx, cy, 10);
  return (
    <g>
      <RoundedIsoBox
        cx={cx}
        cy={cy}
        w={30}
        d={30}
        z0={0}
        z1={10}
        r={5}
        shadow
        shadowOffset={5}
        colors={{ top: '#4a4f5a', left: '#343840', right: '#25282f', stroke: 'rgb(243 240 231 / 0.14)' }}
      />
      {/* Shadow on plinth */}
      <ellipse cx={px} cy={py - 1} rx={6.5} ry={3.2} fill="rgb(0 0 0 / 0.42)" className={`${bobClass}-shadow`} />
      {/* Gold teardrop pin */}
      <g className={bobClass}>
        <path
          d={`M ${px} ${py - 3} C ${px - 9} ${py - 16}, ${px - 15} ${py - 25}, ${px - 15} ${py - 33} A 15 15 0 1 1 ${px + 15} ${py - 33} C ${px + 15} ${py - 25}, ${px + 9} ${py - 16}, ${px} ${py - 3} Z`}
          fill="url(#mf-pin-gold)"
          stroke="rgb(255 245 220 / 0.28)"
          strokeWidth={0.6}
          strokeLinejoin="round"
        />
        <circle cx={px} cy={py - 33} r={6.8} fill="#faf7f0" />
      </g>
    </g>
  );
};

/** Mini chevron icon projected onto an isometric plane. */
const IsoChevronGlyph: React.FC<{
  cx: number;
  cy: number;
  z: number;
  stroke: string;
  size?: number;
}> = ({ cx, cy, z, stroke, size = 3.2 }) => {
  const a = iso(cx - size * 0.6, cy + size * 0.7, z);
  const b = iso(cx + size * 0.5, cy, z);
  const c = iso(cx - size * 0.6, cy - size * 0.7, z);
  return (
    <path
      d={`M${a[0]},${a[1]} L${b[0]},${b[1]} L${c[0]},${c[1]}`}
      fill="none"
      stroke={stroke}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
};

/** Isometric line segment on a card surface (along y axis). */
const IsoLineBar: React.FC<{
  cx: number;
  y0: number;
  y1: number;
  z: number;
  stroke: string;
  width?: number;
}> = ({ cx, y0, y1, z, stroke, width = 2.6 }) => {
  const p0 = iso(cx, y0, z);
  const p1 = iso(cx, y1, z);
  return (
    <line
      x1={p0[0]}
      y1={p0[1]}
      x2={p1[0]}
      y2={p1[1]}
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
    />
  );
};

const PALETTE_GOLD: PrismColors = {
  top: '#e7ba72',
  left: '#c89549',
  right: '#9c6d2c',
  stroke: 'rgb(255 244 214 / 0.22)',
};
const PALETTE_DARK: PrismColors = {
  top: '#4a4f5a',
  left: '#353942',
  right: '#262930',
  stroke: 'rgb(243 240 231 / 0.16)',
};
const PALETTE_DARK_TRIM: PrismColors = {
  top: '#3c4049',
  left: '#2b2e35',
  right: '#1e2026',
  stroke: 'rgb(243 240 231 / 0.1)',
};
const PALETTE_CREAM: PrismColors = {
  top: '#fcfaf4',
  left: '#e7dfd0',
  right: '#cfc4b1',
  stroke: 'rgb(42 37 41 / 0.14)',
};
const PALETTE_MAGENTA: PrismColors = {
  top: '#d6377f',
  left: '#ac2160',
  right: '#831548',
  stroke: 'rgb(255 225 240 / 0.22)',
};

export const IsometricHeroScene: React.FC = () => {
  const [paused, setPaused] = React.useState(false);
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const svgRef = React.useRef<SVGSVGElement | null>(null);

  React.useEffect(() => {
    const svg = svgRef.current as (SVGSVGElement & { pauseAnimations?: () => void; unpauseAnimations?: () => void }) | null;
    if (!svg) return;
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (paused || reduced) {
      svg.pauseAnimations?.();
    } else {
      svg.unpauseAnimations?.();
    }
  }, [paused]);

  React.useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        !window.matchMedia('(pointer: fine)').matches)
    ) {
      return;
    }

    let raf = 0;
    let tx = 0;
    let ty = 0;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          el.style.setProperty('--iso-px', tx.toFixed(3));
          el.style.setProperty('--iso-py', ty.toFixed(3));
        });
      }
    };

    const onLeave = () => {
      tx = 0;
      ty = 0;
      el.style.setProperty('--iso-px', '0');
      el.style.setProperty('--iso-py', '0');
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // 6 glowing equalizer bars along the console's -y diagonal
  const bars = [
    { y: 44, h: 17, dark: false, cls: 'iso-bar-1' },
    { y: 26, h: 25, dark: false, cls: 'iso-bar-2' },
    { y: 8, h: 33, dark: false, cls: 'iso-bar-3' },
    { y: -10, h: 43, dark: false, cls: 'iso-bar-4' },
    { y: -28, h: 52, dark: true, cls: 'iso-bar-5' },
    { y: -46, h: 47, dark: false, cls: 'iso-bar-6' },
  ];

  // Front LED dots on the central console
  const consoleLeds = [
    { y: 46, color: '#d2347c', delay: '0s' },
    { y: 31, color: '#fcfaf4', delay: '0.45s' },
    { y: 20, color: '#fcfaf4', delay: '0.9s' },
    { y: -2, color: '#e4b76e', delay: '1.35s' },
    { y: -14, color: '#d2347c', delay: '1.8s' },
    { y: -32, color: '#fcfaf4', delay: '2.25s' },
    { y: -44, color: '#d2347c', delay: '2.7s' },
  ];

  // 3 diagonal mini-cards (top-left of central platform)
  const miniCards = [
    { cx: -146, cy: 38, cls: 'iso-wave-1' },
    { cx: -146, cy: -16, cls: 'iso-wave-2' },
    { cx: -146, cy: -70, cls: 'iso-wave-3' },
  ];

  // 4 calendar/profile cards (bottom-right)
  const calendarCards = [
    { cx: 164, cy: 84, cls: 'iso-cal-1' },
    { cx: 164, cy: 30, cls: 'iso-cal-2' },
    { cx: 164, cy: -24, cls: 'iso-cal-3' },
    { cx: 164, cy: -78, cls: 'iso-cal-4' },
  ];

  // Network node wires & floating pill badges (top-left)
  const hubPt = iso(-190, -124, 22);
  const pillNodes = [
    { cx: -264, cy: -48, z: 22, accent: '#3a3e46', cls: 'iso-pill-1', pulseDelay: '0s' },
    { cx: -230, cy: 2, z: 22, accent: '#d9a350', cls: 'iso-pill-2', pulseDelay: '-0.85s' },
    { cx: -210, cy: -202, z: 22, accent: '#3a3e46', cls: 'iso-pill-3', pulseDelay: '-1.7s' },
    { cx: -164, cy: -190, z: 22, accent: '#d9a350', cls: 'iso-pill-4', pulseDelay: '-2.55s' },
  ];

  return (
    <div
      ref={stageRef}
      className={`hero__art hero__art--iso span-6 start-7${paused ? ' is-paused' : ''}`}
      role="img"
      aria-label="Animated isometric MIN-FIGMA workspace architecture showing live layout nodes, glowing design tokens, component crates, and interactive modules"
    >
      <svg
        ref={svgRef}
        className="iso-svg"
        viewBox="96 102 572 398"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="mf-scene-ambient" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e4b76e" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#e4b76e" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#e4b76e" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="mf-bar-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff4d2" stopOpacity="0.88" />
            <stop offset="45%" stopColor="#f0bd6a" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#f0bd6a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="mf-pin-gold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f2cb86" />
            <stop offset="55%" stopColor="#d9a14e" />
            <stop offset="100%" stopColor="#b07b2e" />
          </linearGradient>
          <linearGradient id="mf-glow-bar-top" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fffdf6" />
            <stop offset="100%" stopColor="#f9e2b3" />
          </linearGradient>
          <linearGradient id="mf-glow-bar-left" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff8e3" />
            <stop offset="100%" stopColor="#e8b86b" />
          </linearGradient>
          <linearGradient id="mf-glow-bar-right" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f4d08c" />
            <stop offset="100%" stopColor="#c79144" />
          </linearGradient>
          <filter id="mf-soft-bloom" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>

        {/* Background layer (subtle parallax) */}
        <g className="iso-parallax-bg">
          {/* Warm ambient radial glow behind diorama on dark hero background */}
          <ellipse cx={386} cy={302} rx={270} ry={175} fill="url(#mf-scene-ambient)" />

          {/* Soft ambient ground shadow under central platform */}
          <path
            d={buildRoundedIsoPrism(0, 0, 210, 198, 0, 2, 22).bottom}
            transform="translate(0 14)"
            fill="rgb(0 0 0 / 0.36)"
          />

          {/* Top-Left Network Connector Wires & Animated Data Pulses */}
          {pillNodes.map((n, i) => {
            const np = iso(n.cx, n.cy, n.z);
            const mid = i < 2 ? iso(-190, n.cy, 22) : iso(n.cx, -124, 22);
            const dStr = `M${hubPt[0]},${hubPt[1]} L${mid[0]},${mid[1]} L${np[0]},${np[1]}`;
            return (
              <g key={`wire-${i}`}>
                <path d={dStr} fill="none" stroke="rgb(243 240 231 / 0.28)" strokeWidth={1.15} />
                <circle r={3.1} opacity={0} fill={i % 2 === 0 ? '#d6377f' : '#e7ba72'}>
                  <animateMotion
                    dur="3.4s"
                    repeatCount="indefinite"
                    begin={n.pulseDelay}
                    path={dStr}
                    className="iso-anim-motion"
                  />
                  <animate
                    attributeName="opacity"
                    values="0;1;1;0"
                    keyTimes="0;0.08;0.92;1"
                    dur="3.4s"
                    begin={n.pulseDelay}
                    repeatCount="indefinite"
                  />
                </circle>
              </g>
            );
          })}
          {/* Wire linking top-left hub down toward central console */}
          {(() => {
            const pHub = iso(-172, -96, 12);
            const pMid = iso(-130, -52, 12);
            const pCore = iso(-90, -52, 12);
            const pathToCore = `M${pHub[0]},${pHub[1]} L${pMid[0]},${pMid[1]} L${pCore[0]},${pCore[1]}`;
            return (
              <g>
                <path d={pathToCore} fill="none" stroke="rgb(243 240 231 / 0.26)" strokeWidth={1.1} strokeDasharray="3 3" />
                <circle r={3} opacity={0} fill="#e7ba72">
                  <animateMotion dur="2.8s" repeatCount="indefinite" begin="-0.4s" path={pathToCore} />
                  <animate
                    attributeName="opacity"
                    values="0;1;1;0"
                    keyTimes="0;0.08;0.92;1"
                    dur="2.8s"
                    begin="-0.4s"
                    repeatCount="indefinite"
                  />
                </circle>
              </g>
            );
          })()}

          {/* Top-Left 4 Floating Pill Badges */}
          {pillNodes.map((n, i) => {
            const [bx, by] = iso(n.cx, n.cy, n.z);
            return (
              <g key={`pill-${i}`} className={n.cls}>
                <RoundedIsoBox
                  cx={n.cx}
                  cy={n.cy}
                  w={34}
                  d={52}
                  z0={n.z - 5}
                  z1={n.z}
                  r={11}
                  shadow
                  shadowOffset={6}
                  colors={PALETTE_CREAM}
                  strokeWidth={1.1}
                />
                {/* Tiny hex badge */}
                <IsoHexPrism
                  cx={n.cx}
                  cy={n.cy + 12}
                  rad={6.5}
                  z0={n.z}
                  z1={n.z + 3}
                  colors={n.accent === '#d9a350' ? PALETTE_GOLD : PALETTE_DARK}
                />
                <IsoLineBar cx={n.cx - 4} y0={n.cy - 2} y1={n.cy - 17} z={n.z + 0.5} stroke="#4a4f59" width={2} />
                <IsoLineBar cx={n.cx + 4} y0={n.cy - 2} y1={n.cy - 13} z={n.z + 0.5} stroke="#9d968a" width={1.8} />
                <circle cx={bx} cy={by} r={0} fill="none" />
              </g>
            );
          })}

          {/* Top-Left Node Hub Cluster */}
          <g className="iso-hub-float">
            <IsoHexPrism cx={-212} cy={-102} rad={13} z0={0} z1={8} colors={PALETTE_GOLD} />
            <IsoHexPrism cx={-162} cy={-138} rad={11} z0={2} z1={10} colors={PALETTE_DARK} />
            <SharpIsoBox cx={-192} cy={-130} w={20} d={20} z0={0} z1={15} colors={PALETTE_DARK} />
            <SharpIsoBox cx={-192} cy={-130} w={20} d={20} z0={17} z1={33} colors={PALETTE_DARK} />
            <SharpIsoBox cx={-184} cy={-102} w={17} d={17} z0={4} z1={12} colors={PALETTE_DARK} />
            <SharpIsoBox cx={-184} cy={-102} w={21} d={21} z0={13} z1={40} colors={PALETTE_GOLD} />
          </g>

          {/* 3 Diagonal Mini-Cards */}
          {miniCards.map((c, idx) => (
            <g key={`mini-${idx}`} className={c.cls}>
              <RoundedIsoBox
                cx={c.cx}
                cy={c.cy}
                w={48}
                d={40}
                z0={4}
                z1={11}
                r={7}
                shadow
                shadowOffset={6}
                colors={PALETTE_CREAM}
                strokeWidth={1.15}
              />
              {/* Small dark square icon */}
              <RoundedIsoBox
                cx={c.cx - 11}
                cy={c.cy + 8}
                w={12}
                d={12}
                z0={11}
                z1={14}
                r={3}
                colors={PALETTE_CREAM}
                strokeWidth={1}
              />
              <IsoChevronGlyph cx={c.cx - 11} cy={c.cy + 8} z={14.4} stroke="#2a2529" size={2.6} />
              <IsoLineBar cx={c.cx + 4} y0={c.cy + 12} y1={c.cy - 10} z={11.5} stroke="#3c4048" width={3.2} />
              <IsoLineBar cx={c.cx + 12} y0={c.cy + 12} y1={c.cy - 4} z={11.5} stroke="#c89e5a" width={2.8} />
            </g>
          ))}

          {/* Top-Right Crate Pedestal (back-right) */}
          <g>
            <RoundedIsoBox cx={-16} cy={-188} w={96} d={96} z0={0} z1={7} r={11} shadow shadowOffset={6} colors={PALETTE_DARK_TRIM} />
            <RoundedIsoBox cx={-16} cy={-188} w={96} d={96} z0={7} z1={14} r={11} colors={PALETTE_DARK} />
            <RoundedIsoBox cx={-16} cy={-188} w={96} d={96} z0={14} z1={21} r={11} colors={PALETTE_GOLD} />
            <RoundedIsoBox cx={-16} cy={-188} w={74} d={74} z0={21} z1={27} r={8} colors={PALETTE_DARK} />
            <g className="iso-crates-bob">
              {/* Tall gold crate + tape seam */}
              <SharpIsoBox cx={-28} cy={-198} w={30} d={30} z0={27} z1={62} colors={PALETTE_GOLD} />
              <IsoLineBar cx={-28} y0={-213} y1={-183} z={62.3} stroke="rgb(42 37 41 / 0.55)" width={2.4} />
              {/* Dark medium crate + tape seam */}
              <SharpIsoBox cx={6} cy={-194} w={26} d={26} z0={27} z1={52} colors={PALETTE_DARK} />
              <IsoLineBar cx={6} y0={-207} y1={-181} z={52.3} stroke="rgb(243 240 231 / 0.35)" width={2} />
              {/* Front gold crate + tape seam */}
              <SharpIsoBox cx={4} cy={-164} w={22} d={22} z0={27} z1={45} colors={PALETTE_GOLD} />
              <IsoLineBar cx={4} y0={-175} y1={-153} z={45.3} stroke="rgb(42 37 41 / 0.5)" width={1.8} />
              {/* Front-left small dark crate */}
              <SharpIsoBox cx={-26} cy={-166} w={19} d={19} z0={27} z1={41} colors={PALETTE_DARK} />
              <IsoLineBar cx={-26} y0={-175.5} y1={-156.5} z={41.3} stroke="rgb(243 240 231 / 0.3)" width={1.6} />
            </g>
          </g>

          {/* Mid-Right Keycap Pad Pedestal */}
          <g>
            <RoundedIsoBox cx={94} cy={-164} w={94} d={94} z0={0} z1={7} r={11} shadow shadowOffset={6} colors={PALETTE_DARK_TRIM} />
            <RoundedIsoBox cx={94} cy={-164} w={94} d={94} z0={7} z1={14} r={11} colors={PALETTE_DARK} />
            <RoundedIsoBox cx={94} cy={-164} w={94} d={94} z0={14} z1={21} r={11} colors={PALETTE_GOLD} />
            <g className="iso-keycap-press">
              <RoundedIsoBox cx={94} cy={-164} w={58} d={58} z0={21} z1={33} r={10} shadow shadowOffset={4} colors={PALETTE_CREAM} />
            </g>
          </g>
        </g>

        {/* Midground Hero Layer: Central Tiered Gold Platform + Levitating Dark Console */}
        <g className="iso-parallax-mid">
          {/* Base Tiered Plinth */}
          <RoundedIsoBox cx={0} cy={0} w={190} d={178} z0={0} z1={9} r={18} colors={PALETTE_DARK_TRIM} />
          <RoundedIsoBox cx={0} cy={0} w={190} d={178} z0={9} z1={22} r={18} colors={PALETTE_GOLD} />

          {/* Breathing shadow cast on gold plinth by the floating dark console */}
          <path
            d={buildRoundedIsoPrism(0, 0, 146, 142, 22, 23, 15).bottom}
            fill="rgb(42 37 41 / 0.28)"
            className="iso-console-shadow"
          />

          {/* Floating Dark Charcoal Console */}
          <g className="iso-console-float">
            <RoundedIsoBox cx={0} cy={0} w={146} d={142} z0={32} z1={48} r={15} colors={PALETTE_DARK_TRIM} />
            <RoundedIsoBox cx={0} cy={0} w={146} d={142} z0={48} z1={56} r={15} colors={PALETTE_DARK} />

            {/* Top-left Magenta Button */}
            <g className="iso-btn-pulse-1">
              <RoundedIsoBox cx={-38} cy={38} w={26} d={26} z0={56} z1={64} r={5} shadow shadowOffset={3} colors={PALETTE_MAGENTA} />
              <IsoChevronGlyph cx={-38} cy={38} z={64.4} stroke="#fcfaf4" size={3.5} />
            </g>

            {/* Top-middle Cream Button */}
            <g className="iso-btn-pulse-2">
              <RoundedIsoBox cx={-38} cy={-2} w={26} d={26} z0={56} z1={64} r={5} shadow shadowOffset={3} colors={PALETTE_CREAM} />
              <IsoChevronGlyph cx={-38} cy={-2} z={64.4} stroke="#2a2529" size={3.5} />
            </g>

            {/* Status bars beside cream button */}
            <IsoLineBar cx={-16} y0={6} y1={-12} z={56.6} stroke="#e4b76e" width={2.8} />
            <IsoLineBar cx={-9} y0={4} y1={-8} z={56.6} stroke="#8f95a0" width={2.4} />

            {/* Top-right Gold Button */}
            <g className="iso-btn-pulse-3">
              <RoundedIsoBox cx={-38} cy={-42} w={26} d={26} z0={56} z1={64} r={5} shadow shadowOffset={3} colors={PALETTE_GOLD} />
              <IsoChevronGlyph cx={-38} cy={-42} z={64.4} stroke="#2a2529" size={3.5} />
            </g>

            {/* 6 Glowing Isometric Equalizer Bars */}
            {bars.map((b, i) => {
              const [gx, gy] = iso(10, b.y, 56 + b.h * 0.45);
              return (
                <g key={`bar-${i}`} className={b.cls}>
                  {!b.dark && (
                    <ellipse
                      cx={gx}
                      cy={gy}
                      rx={17}
                      ry={13}
                      fill="url(#mf-bar-glow)"
                      filter="url(#mf-soft-bloom)"
                      className="iso-glow-halo"
                    />
                  )}
                  <SharpIsoBox
                    cx={10}
                    cy={b.y}
                    w={11}
                    d={11}
                    z0={56}
                    z1={56 + b.h}
                    strokeWidth={0.45}
                    colors={
                      b.dark
                        ? PALETTE_DARK
                        : {
                            top: 'url(#mf-glow-bar-top)',
                            left: 'url(#mf-glow-bar-left)',
                            right: 'url(#mf-glow-bar-right)',
                            stroke: 'rgb(255 246 218 / 0.35)',
                          }
                    }
                  />
                </g>
              );
            })}

            {/* Subtle underline tracks under glowing bars */}
            <IsoLineBar cx={25} y0={46} y1={14} z={56.6} stroke="#d2347c" width={2.2} />
            <IsoLineBar cx={25} y0={4} y1={-40} z={56.6} stroke="#e4b76e" width={2.2} />

            {/* Front Telemetry LEDs */}
            {consoleLeds.map((led, idx) => {
              const [lx, ly] = iso(42, led.y, 56.5);
              return (
                <g key={`led-${idx}`}>
                  <ellipse
                    cx={lx}
                    cy={ly}
                    rx={4.6}
                    ry={3}
                    fill={led.color}
                    style={{ animationDelay: led.delay }}
                    className="iso-led-dot"
                  />
                </g>
              );
            })}
          </g>
        </g>

        {/* Foreground Layer: Dual-Card Dock, 4 Calendar Cards & 3 Location Pins */}
        <g className="iso-parallax-fg">
          {/* Bottom-Left Dual-Card Dock */}
          <g>
            <RoundedIsoBox cx={22} cy={176} w={138} d={76} z0={0} z1={8} r={14} shadow shadowOffset={7} colors={PALETTE_DARK_TRIM} />
            <RoundedIsoBox cx={22} cy={176} w={138} d={76} z0={8} z1={18} r={14} colors={PALETTE_DARK} />
            <g className="iso-dock-cards">
              {/* Left card on dock */}
              <RoundedIsoBox cx={-12} cy={176} w={56} d={56} z0={19} z1={25} r={8} shadow shadowOffset={3} colors={PALETTE_CREAM} strokeWidth={1.15} />
              <IsoLineBar cx={-23} y0={192} y1={164} z={25.5} stroke="#3c4048" width={3} />
              <IsoLineBar cx={-15} y0={192} y1={174} z={25.5} stroke="#c89e5a" width={2.6} />
              <RoundedIsoBox cx={-22} cy={156} w={12} d={12} z0={25} z1={28} r={3} colors={PALETTE_DARK} strokeWidth={0.9} />
              <IsoChevronGlyph cx={-22} cy={156} z={28.4} stroke="#fcfaf4" size={2.2} />
              <RoundedIsoBox cx={4} cy={164} w={10} d={10} z0={25} z1={27.5} r={2.5} colors={PALETTE_CREAM} strokeWidth={0.9} />
              <IsoChevronGlyph cx={4} cy={164} z={27.9} stroke="#2a2529" size={2} />

              {/* Right card on dock */}
              <RoundedIsoBox cx={54} cy={176} w={56} d={56} z0={19} z1={25} r={8} shadow shadowOffset={3} colors={PALETTE_CREAM} strokeWidth={1.15} />
              <IsoLineBar cx={43} y0={192} y1={164} z={25.5} stroke="#3c4048" width={3} />
              <IsoLineBar cx={51} y0={192} y1={172} z={25.5} stroke="#c89e5a" width={2.6} />
              <RoundedIsoBox cx={44} cy={156} w={12} d={12} z0={25} z1={28} r={3} colors={PALETTE_DARK} strokeWidth={0.9} />
              <IsoChevronGlyph cx={44} cy={156} z={28.4} stroke="#fcfaf4" size={2.2} />
              <RoundedIsoBox cx={70} cy={164} w={10} d={10} z0={25} z1={27.5} r={2.5} colors={PALETTE_CREAM} strokeWidth={0.9} />
              <IsoChevronGlyph cx={70} cy={164} z={27.9} stroke="#2a2529" size={2} />
            </g>
          </g>

          {/* 4 Bottom-Right Calendar / User Cards */}
          {calendarCards.map((c, idx) => {
            const [ux, uy] = iso(c.cx + 2, c.cy, 9.5);
            return (
              <g key={`cal-${idx}`} className={c.cls}>
                <RoundedIsoBox
                  cx={c.cx}
                  cy={c.cy}
                  w={46}
                  d={40}
                  z0={0}
                  z1={9}
                  r={7}
                  shadow
                  shadowOffset={6}
                  colors={PALETTE_CREAM}
                  strokeWidth={1.15}
                />
                {/* Dark binding loops along the -x top edge */}
                <RoundedIsoBox cx={c.cx - 21} cy={c.cy + 10} w={7} d={5} z0={7} z1={11} r={2} colors={PALETTE_DARK} strokeWidth={0.9} />
                <RoundedIsoBox cx={c.cx - 21} cy={c.cy - 10} w={7} d={5} z0={7} z1={11} r={2} colors={PALETTE_DARK} strokeWidth={0.9} />
                {/* User silhouette */}
                <g transform={`translate(${ux} ${uy})`}>
                  <circle cx={0} cy={-3.5} r={3.6} fill="#3c4048" />
                  <path d="M -6.5 4.2 C -5.5 0.5, 5.5 0.5, 6.5 4.2 Z" fill="#3c4048" />
                </g>
              </g>
            );
          })}

          {/* 3 Isometric Location Pins */}
          <LocationPin cx={-92} cy={112} bobClass="iso-pin-1" />
          <LocationPin cx={126} cy={126} bobClass="iso-pin-2" />
          <LocationPin cx={216} cy={2} bobClass="iso-pin-3" />
        </g>
      </svg>

      <button
        type="button"
        className="loop-pause"
        aria-label={paused ? 'Play animation' : 'Pause animation'}
        title={paused ? 'Play animation' : 'Pause animation'}
        onClick={() => setPaused((p) => !p)}
      >
        {paused ? (
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M5.25 3.7v8.6c0 .62.68 1 1.2.66l6.5-4.3c.47-.31.47-1 0-1.32l-6.5-4.3c-.52-.34-1.2.04-1.2.66Z" />
          </svg>
        ) : (
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <rect x="4.25" y="3.25" width="2.75" height="9.5" rx="0.9" />
            <rect x="9" y="3.25" width="2.75" height="9.5" rx="0.9" />
          </svg>
        )}
      </button>
    </div>
  );
};

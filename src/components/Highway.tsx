// Everything in the scene shrinks toward this point on the horizon.
const VANISH = { x: 860, y: 300 };
const DASHES = 7;

/** Trailer side: the near edge of the box, joined to the same edge further down the road. */
function trailerSide(x: number, y: number, scale: number, edge: number): string {
  const near = [[edge, -290], [edge, -40]].map(([dx, dy]) => [x + dx * scale, y + dy * scale]);
  const far = near.map(([px, py]) => [VANISH.x + (px - VANISH.x) * 0.5, VANISH.y + (py - VANISH.y) * 0.5]);
  return `M${near[0]} L${far[0]} L${far[1]} L${near[1]} Z`;
}

function Lorry({ x, y, scale, paint, shade, side, delay }: { x: number; y: number; scale: number; paint: string; shade: string; side: 1 | -1; delay: string }) {
  return (
    <g className="lorry" style={{ animationDelay: delay }}>
      <path d={trailerSide(x, y, scale, 92 * side)} fill="#aeb6bc" />
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <ellipse cy="2" rx="128" ry="13" fill="#000" opacity="0.55" />
        <rect x="-92" y="-290" width="184" height="250" rx="4" fill="#dfe4e7" />
        <rect x="-86" y="-34" width="34" height="36" rx="5" fill="#0b0d0f" />
        <rect x="52" y="-34" width="34" height="36" rx="5" fill="#0b0d0f" />
        <g className="cab">
          <path d="M-70 -238 L-56 -272 H56 L70 -238 Z" fill={shade} />
          <path d="M-88 -30 V-218 Q-86 -240 -66 -240 H66 Q86 -240 88 -218 V-30 Q88 -20 76 -20 H-76 Q-88 -20 -88 -30 Z" fill={paint} />
          <path d="M-80 -222 H80 V-208 H-80 Z" fill="#14181d" />
          {[-58, -20, 20, 58].map((lx) => <rect key={lx} x={lx - 6} y="-234" width="12" height="5" rx="2" fill="#ffc14d" />)}
          <path d="M-79 -204 H79 L74 -142 H-74 Z" fill="#101a24" />
          <path d="M-70 -200 H-22 L-52 -146 H-67 Z" fill="#fff" opacity="0.13" />
          <path d="M-58 -142 L-8 -150 M8 -142 L58 -150" stroke="#000" strokeWidth="3" />
          <path d="M-66 -128 H66 L60 -66 H-60 Z" fill="#14181d" />
          {[-116, -103, -90, -77].map((gy) => <path key={gy} d={`M-58 ${gy} H58`} stroke="#4a545d" strokeWidth="4" />)}
          <g transform="translate(-11 -114)">
            <rect width="22" height="22" rx="5" fill="#ffd21f" />
            <path d="M8.7 3.2 H13.3 L19.7 18.8 H2.3 Z" fill="#14181d" />
          </g>
          <path d="M-88 -58 H88 V-30 Q88 -20 76 -20 H-76 Q-88 -20 -88 -30 Z" fill={shade} />
          <rect x="-26" y="-46" width="52" height="15" rx="2" fill="#f3f5f6" />
          {[-1, 1].map((s) => (
            <g key={s}>
              <path d={`M${s * 86} -226 H${s * 104} V-168 H${s * 92} Z`} fill="#14181d" />
              <path d={`M${s * 84} -66 H${s * 46} L${s * 50} -48 H${s * 84} Z`} fill="#fffbe6" />
              <circle cx={s * 66} cy="-57" r="42" fill="url(#lamp)" />
            </g>
          ))}
        </g>
      </g>
    </g>
  );
}

// Fir trees in two banks. Heights vary by a fixed pattern so the picture is the same on every visit.
function firs(from: number, to: number, base: (x: number) => number, size: number): string {
  // A strip of undergrowth hides the flat bottoms of trees that stand on a slope.
  const drop = size * 0.3;
  let d = `M${from} ${base(from) - drop} L${to} ${base(to) - drop} L${to} ${base(to) + drop} L${from} ${base(from) + drop} Z `;
  for (let x = from, i = 0; x < to; x += size * 0.42, i++) {
    const h = size * (1.5 + ((i * 7) % 5) * 0.28);
    const y = base(x);
    d += `M${x - size * 0.42} ${y} L${x} ${y - h} L${x + size * 0.42} ${y} Z `;
  }
  return d;
}

/** Two lorries on a forest highway at dusk. Decorative, so hidden from screen readers. */
export default function Highway() {
  const { x: vx, y: vy } = VANISH;
  return (
    <svg className="highway" viewBox="0 0 1440 860" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop offset="0" stopColor="#29343f" /><stop offset="0.6" stopColor="#8d6f5c" /><stop offset="1" stopColor="#f0a75a" />
        </linearGradient>
        <radialGradient id="sun"><stop offset="0" stopColor="#ffe2a8" /><stop offset="1" stopColor="#ffb45c" stopOpacity="0" /></radialGradient>
        <linearGradient id="asphalt" x2="0" y2="1"><stop offset="0" stopColor="#6c6460" /><stop offset="0.35" stopColor="#3c4045" /><stop offset="1" stopColor="#1d2125" /></linearGradient>
        <linearGradient id="verge" x2="0" y2="1"><stop offset="0" stopColor="#8a6a34" /><stop offset="1" stopColor="#2b2a1b" /></linearGradient>
        <radialGradient id="lamp"><stop offset="0" stopColor="#fff" stopOpacity="0.95" /><stop offset="0.25" stopColor="#ffeeb0" stopOpacity="0.5" /><stop offset="1" stopColor="#ffe08a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="1440" height="310" fill="url(#sky)" />
      <circle cx={vx + 60} cy={vy - 10} r="330" fill="url(#sun)" />
      <path d="M0 250 Q220 170 470 262 T900 270 T1440 200 V320 H0 Z" fill="#5a4a48" />
      <rect y="295" width="1440" height="565" fill="url(#verge)" />
      <path d={firs(-20, 800, (x) => 312 + (800 - x) * 0.05, 40)} fill="#38382f" />
      <path d={firs(930, 1480, (x) => 312 + (x - 930) * 0.06, 42)} fill="#38382f" />
      <path d={firs(-60, 560, (x) => 340 + (560 - x) * 0.24, 96)} fill="#1f261f" />
      <path d={firs(1130, 1500, (x) => 340 + (x - 1130) * 0.3, 104)} fill="#1f261f" />
      <path d={`M${vx - 14} ${vy} H${vx + 14} L1690 860 H-190 Z`} fill="url(#asphalt)" />
      <path d={`M${vx - 12} ${vy} L-120 860 H-86 L${vx - 11} ${vy} Z M${vx + 12} ${vy} L1620 860 H1586 L${vx + 11} ${vy} Z`} fill="#e9e4da" />
      {Array.from({ length: DASHES }, (_, i) => (
        <path key={i} className="dash" d={`M${vx - 34} 700 H${vx - 16} L${vx - 20} 860 H${vx - 46} Z`} fill="#f3eee4" style={{ animationDelay: `${(-i * 2.8) / DASHES}s` }} />
      ))}
      <Lorry x={1120} y={560} scale={0.92} paint="#eceff1" shade="#c3cacf" side={-1} delay="0.25s" />
      <Lorry x={620} y={610} scale={1.32} paint="#cf1b23" shade="#9b1118" side={1} delay="0s" />
    </svg>
  );
}

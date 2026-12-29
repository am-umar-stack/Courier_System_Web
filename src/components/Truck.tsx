function Wheel({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 138)`}>
      <circle r="18" fill="#14181d" />
      <g className="wheel">
        <circle r="10" fill="#c3ccd4" />
        {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cy="-6.5" r="1.6" fill="#14181d" transform={`rotate(${a})`} />)}
      </g>
    </g>
  );
}

/** A lorry seen from the side, facing right. */
export default function Truck() {
  return (
    <svg className="truck" viewBox="0 0 400 156" aria-hidden="true">
      <rect x="4" y="8" width="284" height="112" rx="5" fill="#eef2f5" stroke="#b4bfc9" strokeWidth="2" />
      <path d="M5 92 H287 V104 H5 Z" fill="#ffd21f" />
      <g transform="translate(118 26)">
        <path d="M20 0 H32 L48 46 H4 Z" fill="#14181d" />
        <path d="M24.4 9 H27.6 L30 24 H22 Z M20.8 32 H31.2 L33.6 46 H18.4 Z" fill="#eef2f5" />
      </g>
      <path d="M4 120 H382 V130 H4 Z" fill="#2b333b" />
      <path d="M298 126 V26 Q298 18 306 18 H350 Q364 18 370 34 L386 84 Q390 90 390 98 V126 Z" fill="#cf1b23" />
      <path d="M340 32 H354 Q359 32 361 38 L374 78 H340 Z" fill="#1d2a36" />
      <path d="M340 86 V120" stroke="#8f0f15" strokeWidth="2" />
      <path d="M346 92 H356" stroke="#14181d" strokeWidth="3" strokeLinecap="round" />
      <rect x="378" y="100" width="12" height="9" rx="2" fill="#fff3bf" />
      <Wheel x={48} />
      <Wheel x={90} />
      <Wheel x={318} />
      <Wheel x={362} />
    </svg>
  );
}

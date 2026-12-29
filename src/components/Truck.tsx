/** The painted flower used on the truck, the logo and the rating input. */
export function Flower({ petal = "#F7B21B", heart = "#D92B2B" }: { petal?: string; heart?: string }) {
  return (
    <g>
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse key={i} cy="-14" rx="6" ry="10" fill={petal} transform={`rotate(${i * 45})`} />
      ))}
      <circle r="8" fill={heart} />
      <circle r="3" fill="#fff" />
    </g>
  );
}

function Wheel({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 262)`}>
      <circle r="34" fill="#15183F" />
      <g className="wheel">
        <circle r="22" fill="#D92B2B" />
        {Array.from({ length: 6 }, (_, i) => (
          <path key={i} d="M0 -5 L5 -13 L0 -21 L-5 -13 Z" fill="#fff" transform={`rotate(${i * 60})`} />
        ))}
        <circle r="6" fill="#F7B21B" />
      </g>
    </g>
  );
}

function Panel({ x, fill, children }: { x: number; fill: string; children: React.ReactNode }) {
  return (
    <g transform={`translate(${x} 104)`}>
      <path d="M0 24 Q0 0 24 0 H76 Q100 0 100 24 V92 H0 Z" fill="#fff" />
      <path d="M6 26 Q6 6 26 6 H74 Q94 6 94 26 V86 H6 Z" fill={fill} />
      {children}
    </g>
  );
}

/** A decorated Pakistani cargo truck, facing right. */
export default function Truck({ className = "" }: { className?: string }) {
  return (
    <svg className={`truck ${className}`} viewBox="0 0 580 300" aria-hidden="true">
      <g className="truck-body">
        {/* Cargo box */}
        <path d="M20 78 H372 V244 H20 Z" fill="#2337A8" />
        <path d="M20 78 H372 V92 H20 Z" fill="#D92B2B" />
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d={`M${20 + i * 22} 78 q11 -22 22 0 Z`} fill={i % 2 ? "#0B8A55" : "#D92B2B"} stroke="#fff" strokeWidth="2" />
        ))}

        <Panel x={34} fill="#0B8A55">
          <g transform="translate(50 46) scale(1.35)"><Flower /></g>
          <path d="M14 78 Q50 62 86 78" stroke="#F7B21B" strokeWidth="4" fill="none" strokeLinecap="round" />
        </Panel>
        <Panel x={146} fill="#F7B21B">
          {/* Chakor, the partridge painted on many trucks */}
          <path d="M20 66 Q16 34 44 34 Q52 14 68 22 Q76 28 70 38 Q74 66 46 70 Z" fill="#2337A8" />
          <path d="M20 66 L6 74 L30 72 Z" fill="#D92B2B" />
          <path d="M28 56 Q38 40 56 50 Q46 66 28 56 Z" fill="#0B8A55" stroke="#fff" strokeWidth="2" />
          <path d="M73 27 L86 31 L72 34 Z" fill="#D92B2B" />
          <circle cx="65" cy="28" r="3" fill="#fff" />
          <path d="M42 70 V80 M52 69 V80" stroke="#D92B2B" strokeWidth="3" />
        </Panel>
        <Panel x={258} fill="#D92B2B">
          <g transform="translate(50 46) scale(1.35)"><Flower petal="#fff" heart="#0B8A55" /></g>
          <path d="M14 78 Q50 62 86 78" stroke="#F7B21B" strokeWidth="4" fill="none" strokeLinecap="round" />
        </Panel>

        {/* Reflective tape along the chassis */}
        <path d="M20 204 H372 V226 H20 Z" fill="#fff" />
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d={`M${20 + i * 22} 215 l11 -9 l11 9 l-11 9 Z`} fill={["#D92B2B", "#0B8A55", "#F7B21B"][i % 3]} />
        ))}

        {/* Cab */}
        <path d="M372 112 H474 Q488 112 494 130 L506 172 H530 Q548 174 550 194 V244 H372 Z" fill="#D92B2B" />
        <path d="M392 126 H466 Q474 126 478 136 L488 170 H392 Z" fill="#BFE3F5" />
        <path d="M430 126 V170" stroke="#D92B2B" strokeWidth="6" />
        <path d="M392 184 H470 V232 H392 Z" fill="#F7B21B" />
        <g transform="translate(431 208) scale(.85)"><Flower petal="#2337A8" heart="#D92B2B" /></g>
        <circle cx="538" cy="200" r="10" fill="#fff" stroke="#F7B21B" strokeWidth="4" />

        {/* The crown over the cab */}
        <path d="M372 112 V78 Q372 30 410 34 Q440 4 470 32 Q520 24 526 78 Q520 108 484 112 Z" fill="#F7B21B" />
        <path d="M382 104 V80 Q384 46 412 46 Q440 22 466 44 Q508 40 514 78 Q508 98 482 104 Z" fill="#2337A8" />
        <text x="446" y="88" textAnchor="middle" className="truck-sign">A.M.U</text>
        <path d="M440 12 V-6 M440 -6 L460 0 L440 7" stroke="#D92B2B" strokeWidth="3" fill="#0B8A55" />

        {/* Bumper with hanging chains */}
        <path d="M372 240 H562 V252 H372 Z" fill="#fff" />
        <g className="chains" stroke="#15183F" strokeWidth="2">
          {[486, 500, 514, 528, 542, 556].map((x) => (
            <g key={x}>
              <path d={`M${x} 252 V270`} />
              <circle cx={x} cy="273" r="3.5" fill="#F7B21B" stroke="none" />
            </g>
          ))}
        </g>
        <path d="M20 240 H372 V250 H20 Z" fill="#15183F" />
      </g>
      <Wheel x={96} />
      <Wheel x={176} />
      <Wheel x={432} />
    </svg>
  );
}

interface BookAbacusFigureProps {
  tens: number;
  ones: number;
  label?: string;
}

function RodColumn({
  digit,
  xCenter,
  hasUnitDot,
}: {
  digit: number;
  xCenter: number;
  hasUnitDot: boolean;
}) {
  const topActive = digit >= 5;
  const botActiveCount = digit % 5;

  // Frame top inner = 12, beam y = 46..56, bottom inner = 152
  const topBeadY = topActive ? 34 : 21;

  // Bottom 4 beads: active beads sit directly under the beam (65, 83, 101, 119),
  // inactive beads sit stacked at the bottom (143, 125, 107, 89)
  const beadCentersY = [0, 1, 2, 3].map((idx) => {
    const isUp = idx < botActiveCount;
    if (isUp) {
      return 66 + idx * 18;
    }
    return 86 + idx * 18;
  });

  const renderBead = (cy: number, isActive: boolean, key: string) => {
    const fill = isActive ? '#FACC15' : '#FEF3C7';
    const stroke = '#1E293B';
    const x0 = xCenter - 19;
    const x1 = xCenter + 19;
    const pts = `${x0 + 6},${cy - 8} ${x1 - 6},${cy - 8} ${x1},${cy} ${x1 - 6},${cy + 8} ${x0 + 6},${cy + 8} ${x0},${cy}`;
    return (
      <g key={key}>
        <polygon
          points={pts}
          fill={fill}
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <line
          x1={x0 + 1}
          y1={cy}
          x2={x1 - 1}
          y2={cy}
          stroke="#B45309"
          strokeWidth="0.9"
          strokeOpacity="0.6"
        />
      </g>
    );
  };

  return (
    <g>
      {/* Orange rod stem */}
      <rect
        x={xCenter - 2.5}
        y={10}
        width={5}
        height={142}
        fill="#EA580C"
      />
      {/* Upper 5-value bead */}
      {renderBead(topBeadY, topActive, 'top')}
      {/* Lower 4 x 1-value beads */}
      {beadCentersY.map((cy, idx) =>
        renderBead(cy, idx < botActiveCount, `b-${idx}`)
      )}
      {/* Unit marker dot drawn on top of the beam */}
      {hasUnitDot && (
        <circle
          cx={xCenter}
          cy={51}
          r={3.5}
          fill="#FFFFFF"
          stroke="#1E293B"
          strokeWidth="0.8"
        />
      )}
    </g>
  );
}

export function BookAbacusFigure({
  tens,
  ones,
  label,
}: BookAbacusFigureProps) {
  return (
    <svg
      viewBox="0 0 132 162"
      className="h-[136px] w-[112px] shrink-0 select-none"
      role="img"
      aria-label={label ?? 'Диаграмма абакуса'}
    >
      {/* White inner background */}
      <rect x="6" y="8" width="120" height="146" fill="#FFFFFF" />

      {/* Two rods: Tens (x=38) and Ones (x=94 with unit dot) */}
      <RodColumn digit={tens} xCenter={38} hasUnitDot={false} />
      <RodColumn digit={ones} xCenter={94} hasUnitDot={true} />

      {/* Horizontal reckoning beam (orange) */}
      <rect x="8" y="46" width="116" height="10" fill="#F97316" />

      {/* White unit dot placed cleanly over beam */}
      <circle cx="94" cy="51" r="3.8" fill="#FFFFFF" />

      {/* Top and bottom dark charcoal frame bars */}
      <rect x="6" y="4" width="120" height="8" rx="1" fill="#1E293B" />
      <rect x="6" y="150" width="120" height="8" rx="1" fill="#1E293B" />
    </svg>
  );
}

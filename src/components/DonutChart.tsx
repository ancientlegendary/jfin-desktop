// ============================================================
// JFin Desktop — Donut Chart Component
// Reusable SVG donut chart used across views
// ============================================================

interface Segment {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  segments: Segment[];
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerValue?: string;
  onSegmentClick?: (index: number) => void;
  selectedIndex?: number | null;
}

export function DonutChart({
  segments,
  size = 180,
  strokeWidth = 28,
  centerLabel,
  centerValue,
  onSegmentClick,
  selectedIndex,
}: DonutChartProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((s, seg) => s + seg.value, 0);

  let cumulativePercent = 0;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        {total === 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#2a2a2a"
            strokeWidth={strokeWidth}
          />
        ) : (
          segments.map((seg, i) => {
            const percent = seg.value / total;
            const dashLength = percent * circumference;
            const dashOffset = -cumulativePercent * circumference;
            const isSelected = selectedIndex === i;
            cumulativePercent += percent;

            return (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isSelected ? strokeWidth + 6 : strokeWidth}
                strokeDasharray={`${dashLength} ${circumference - dashLength}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
                className="cursor-pointer transition-all duration-200"
                opacity={selectedIndex != null && !isSelected ? 0.3 : 1}
                onClick={() => onSegmentClick?.(i)}
              />
            );
          })
        )}
      </svg>
      {(centerLabel || centerValue) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center rotate-0">
          {centerValue && (
            <span className="text-lg font-bold">{centerValue}</span>
          )}
          {centerLabel && (
            <span className="text-xs text-jfin-textSecondary">{centerLabel}</span>
          )}
        </div>
      )}
    </div>
  );
}

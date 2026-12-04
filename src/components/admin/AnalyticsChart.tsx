import { useId } from 'react';
import type { AnalyticsPoint } from '@/types/admin';
import { formatDate } from '@/utils/format';

type MetricKey = 'users' | 'posts' | 'engagements';

interface AnalyticsChartProps {
  series: AnalyticsPoint[];
  metric: MetricKey;
  label: string;
}

export function AnalyticsChart({ series, metric, label }: AnalyticsChartProps) {
  const gradientId = useId().replace(/:/g, '');
  const width = 680;
  const height = 260;
  const paddingX = 18;
  const paddingY = 20;

  if (series.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-line text-xs text-muted">
        No analytics points returned for this range.
      </div>
    );
  }

  const values = series.map((point) => point[metric]);
  const maxValue = Math.max(...values, 1);
  const innerWidth = width - paddingX * 2;
  const innerHeight = height - paddingY * 2;
  const step = series.length > 1 ? innerWidth / (series.length - 1) : 0;

  const points = series.map((point, index) => {
    const x = series.length > 1 ? paddingX + index * step : width / 2;
    const y = height - paddingY - (point[metric] / maxValue) * innerHeight;
    return { x, y };
  });

  const linePoints = points.map((point) => `${point.x},${point.y}`).join(' ');
  const areaPath = [
    `M ${points[0].x} ${height - paddingY}`,
    `L ${points.map((point) => `${point.x} ${point.y}`).join(' L ')}`,
    `L ${points[points.length - 1].x} ${height - paddingY}`,
    'Z',
  ].join(' ');
  const gridLines = [0, 0.25, 0.5, 0.75, 1];
  const labelPoints = [series[0], series[Math.floor(series.length / 2)], series[series.length - 1]];

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-64 w-full overflow-visible"
        role="img"
        aria-label={`${label} over time`}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--brand))" stopOpacity="0.28" />
            <stop offset="100%" stopColor="rgb(var(--brand))" stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridLines.map((ratio) => {
          const y = paddingY + ratio * innerHeight;
          return (
            <line
              key={ratio}
              x1={paddingX}
              x2={width - paddingX}
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeOpacity="0.18"
              strokeDasharray="4 6"
              className="text-muted"
            />
          );
        })}

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <polyline
          points={linePoints}
          fill="none"
          stroke="rgb(var(--brand))"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((point, index) => (
          <circle
            key={`${point.x}-${point.y}-${index}`}
            cx={point.x}
            cy={point.y}
            r="3.5"
            fill="rgb(var(--surface))"
            stroke="rgb(var(--brand))"
            strokeWidth="2"
          />
        ))}
      </svg>

      <div className="mt-2 flex justify-between text-[10px] font-medium text-muted">
        {labelPoints.map((point, index) => (
          <span key={`${point.date}-${index}`}>
            {formatDate(point.date, { month: 'short', day: 'numeric' })}
          </span>
        ))}
      </div>
    </div>
  );
}

import React, { useState } from 'react';

export interface SubjectBarDatum {
  id: string;
  code: string;
  name: string;
  percentage: number | null;
}

export function SubjectPerformanceBarChart({
  data,
  onSelectSubject,
}: {
  data: SubjectBarDatum[];
  onSelectSubject?: (id: string) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const validItems = data.filter((d) => d.percentage !== null);

  if (data.length === 0 || validItems.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-[#71717A]">
        Add completed assessments or percentages to see your subject chart.
      </div>
    );
  }

  const chartHeight = 190;
  const barAreaTop = 18;
  const barAreaBottom = 152;
  const barMaxH = barAreaBottom - barAreaTop;
  const count = data.length;
  const svgWidth = Math.max(320, count * 82);
  const slotWidth = svgWidth / count;
  const barWidth = Math.min(40, slotWidth * 0.52);

  const hovered = data.find((d) => d.id === hoveredId) ?? null;

  return (
    <figure className="space-y-2">
      {hovered && (
        <div className="flex justify-end text-xs font-medium text-[#5CD8B4] tabular-nums">
          {hovered.code} · {hovered.percentage !== null ? `${hovered.percentage.toFixed(1)}%` : 'No scores'}
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${chartHeight}`}
          className="w-full h-44 min-w-[260px]"
          role="img"
          aria-label="Bar chart showing current percentage average by subject"
        >
          <defs>
            <linearGradient id="gradiBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#78E6C6" />
              <stop offset="100%" stopColor="#3BB896" />
            </linearGradient>
            <linearGradient id="gradiBarHover" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#93F2D6" />
              <stop offset="100%" stopColor="#5CD8B4" />
            </linearGradient>
          </defs>
          {[0, 50, 100].map((tick) => {
            const y = barAreaBottom - (tick / 100) * barMaxH;
            return (
              <g key={tick}>
                <line
                  x1={0}
                  y1={y}
                  x2={svgWidth}
                  y2={y}
                  stroke="#1E1E24"
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                />
                <text
                  x={4}
                  y={y - 4}
                  fill="#71717A"
                  fontSize="10"
                  className="tabular-nums"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {data.map((d, idx) => {
            const cx = slotWidth * idx + slotWidth / 2;
            const x = cx - barWidth / 2;
            const pct = d.percentage ?? 0;
            const h = d.percentage !== null ? Math.max(4, (pct / 100) * barMaxH) : 4;
            const y = barAreaBottom - h;
            const isHovered = hoveredId === d.id;
            return (
              <g
                key={d.id}
                className={onSelectSubject ? 'cursor-pointer' : ''}
                onMouseEnter={() => setHoveredId(d.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onSelectSubject?.(d.id)}
              >
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={h}
                  rx={8}
                  fill={
                    d.percentage === null
                      ? '#26262C'
                      : isHovered
                        ? 'url(#gradiBarHover)'
                        : 'url(#gradiBarGrad)'
                  }
                  opacity={d.percentage === null ? 0.5 : isHovered ? 1 : 0.94}
                />
                {d.percentage !== null && (
                  <text
                    x={cx}
                    y={y - 6}
                    textAnchor="middle"
                    fill={isHovered ? '#FFFFFF' : '#A1A1AA'}
                    fontSize="10"
                    fontWeight="600"
                    className="tabular-nums"
                  >
                    {pct.toFixed(0)}%
                  </text>
                )}
                <text
                  x={cx}
                  y={chartHeight - 12}
                  textAnchor="middle"
                  fill={isHovered ? '#FFFFFF' : '#A1A1AA'}
                  fontSize="11"
                  fontWeight="500"
                >
                  {d.code.length > 9 ? d.code.slice(0, 9) : d.code}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <figcaption className="sr-only">
        {validItems
          .map((item) => `${item.code}: ${item.percentage!.toFixed(1)}%`)
          .join(', ')}
      </figcaption>
    </figure>
  );
}

export interface GwaTrendPoint {
  id: string;
  label: string;
  gwa: number;
}

export function GwaTrendLineChart({
  points,
  decimals = 2,
}: {
  points: GwaTrendPoint[];
  decimals?: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-[#71717A]">
        Save final grades in at least one semester to see your GWA trend.
      </div>
    );
  }

  const width = 520;
  const height = 210;
  const padLeft = 42;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 38;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  // Philippine GWA scale: 1.00 (best) at top, 5.00 at bottom
  const yForGwa = (gwa: number) => {
    const clamped = Math.min(5, Math.max(1, gwa));
    return padTop + ((clamped - 1) / 4) * innerH;
  };

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (points.length - 1)) * innerW;
    const y = yForGwa(p.gwa);
    return { ...p, x, y };
  });

  const pathD = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' ');

  const areaD =
    coords.length > 1
      ? `${pathD} L ${coords[coords.length - 1].x} ${padTop + innerH} L ${coords[0].x} ${padTop + innerH} Z`
      : '';

  const hovered = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <figure className="space-y-2">
      {hovered && (
        <div className="flex justify-end text-xs font-medium text-[#5CD8B4] tabular-nums">
          {hovered.label}: {hovered.gwa.toFixed(decimals)}
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-48 min-w-[260px]"
          role="img"
          aria-label="Line chart of semester GWA trend from 1.00 to 5.00"
        >
          <defs>
            <linearGradient id="gradiTrendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5CD8B4" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#5CD8B4" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[1, 2, 3, 4, 5].map((tick) => {
            const y = yForGwa(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#26262C"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#71717A"
                  fontSize="10"
                  className="tabular-nums"
                >
                  {tick.toFixed(2)}
                </text>
              </g>
            );
          })}

          {areaD && <path d={areaD} fill="url(#gradiTrendFill)" />}
          {coords.length > 1 && (
            <path
              d={pathD}
              fill="none"
              stroke="#5CD8B4"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {coords.map((c, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={c.id}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isHovered ? 6 : 4.5}
                  fill="#5CD8B4"
                  stroke="#07080A"
                  strokeWidth="2"
                />
                <text
                  x={c.x}
                  y={c.y - 10}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="10.5"
                  fontWeight="600"
                  className="tabular-nums"
                >
                  {c.gwa.toFixed(decimals)}
                </text>
                <text
                  x={c.x}
                  y={height - 10}
                  textAnchor="middle"
                  fill="#A1A1AA"
                  fontSize="10.5"
                >
                  {c.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <figcaption className="sr-only">
        {points
          .map((p) => `${p.label} (${p.gwa.toFixed(decimals)})`)
          .join(', ')}
      </figcaption>
    </figure>
  );
}

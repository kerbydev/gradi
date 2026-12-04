import React, { useId } from 'react';
import { VALID_NUMERIC_GRADES } from '@/services/constants';

export function RadialGauge({
  percent,
  size = 64,
  strokeWidth = 6,
  label,
  subLabel,
  tone = 'emerald',
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: React.ReactNode;
  subLabel?: string;
  tone?: 'emerald' | 'amber' | 'red' | 'muted';
}) {
  const gradId = useId();
  const clamped = Math.min(100, Math.max(0, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    tone === 'emerald'
      ? `url(#${gradId})`
      : tone === 'amber'
        ? '#FBBF24'
        : tone === 'red'
          ? '#F87171'
          : '#3F3F46';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#78E6C6" />
            <stop offset="100%" stopColor="#3BB896" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-300"
        />
      </svg>
      {(label !== undefined || subLabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
          {label !== undefined && (
            <span className="font-bold text-white tabular-nums">{label}</span>
          )}
          {subLabel && (
            <span className="text-[10px] text-[#71717A] mt-0.5">
              {subLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function GradePillSelector({
  value,
  onChange,
}: {
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
      {VALID_NUMERIC_GRADES.map((g) => {
        const formatted = g.toFixed(2);
        const active = value === formatted;
        const isFail = g >= 4.0;
        return (
          <button
            key={formatted}
            type="button"
            onClick={() => onChange(formatted)}
            className={`min-h-[44px] rounded-xl border text-sm font-semibold tabular-nums transition-colors duration-150 ${
              active
                ? isFail
                  ? 'bg-[#F87171] border-[#F87171] text-[#07080A]'
                  : 'bg-[#5CD8B4] border-[#5CD8B4] text-[#07080A]'
                : 'bg-[#1E1E24] border-[#26262C] text-white hover:bg-[#27272F]'
            }`}
          >
            {formatted}
          </button>
        );
      })}
    </div>
  );
}

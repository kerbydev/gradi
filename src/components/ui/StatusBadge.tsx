import React from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Clock,
  Info,
} from 'lucide-react';

type BadgeVariant = 'emerald' | 'amber' | 'red' | 'blue' | 'muted';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  emerald: 'bg-[#5CD8B4]/12 text-[#5CD8B4] border-[#5CD8B4]/30',
  amber: 'bg-[#FBBF24]/12 text-[#FBBF24] border-[#FBBF24]/30',
  red: 'bg-[#F87171]/12 text-[#F87171] border-[#F87171]/30',
  blue: 'bg-[#60A5FA]/12 text-[#60A5FA] border-[#60A5FA]/30',
  muted: 'bg-white/[0.04] text-[#A1A1AA] border-white/[0.08]',
};

export function StatusBadge({
  variant,
  label,
  icon,
  className = '',
}: {
  variant: BadgeVariant;
  label: string;
  icon?: 'check' | 'clock' | 'alert' | 'info' | 'archive' | 'none';
  className?: string;
}) {
  const renderIcon = () => {
    if (icon === 'none') return null;
    if (icon === 'check') return <CheckCircle2 className="h-3.5 w-3.5" />;
    if (icon === 'clock') return <Clock className="h-3.5 w-3.5" />;
    if (icon === 'alert') return <AlertCircle className="h-3.5 w-3.5" />;
    if (icon === 'info') return <Info className="h-3.5 w-3.5" />;
    if (icon === 'archive') return <Archive className="h-3.5 w-3.5" />;
    return null;
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium whitespace-nowrap ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {renderIcon()}
      <span>{label}</span>
    </span>
  );
}

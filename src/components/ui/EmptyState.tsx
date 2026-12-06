import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryContent?: React.ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryContent,
}: EmptyStateProps) {
  return (
    <div className="gradi-card px-6 py-10 sm:py-12 text-center flex flex-col items-center justify-center max-w-2xl mx-auto">
      <div className="h-12 w-12 rounded-2xl bg-[#5CD8B4]/12 border border-[#5CD8B4]/25 text-[#5CD8B4] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="text-sm text-[#A1A1AA] max-w-md mt-1.5 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#5CD8B4] hover:bg-[#78E6C6] text-[#07080A] text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD8B4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07080A]"
        >
          {actionLabel}
        </button>
      )}
      {secondaryContent && <div className="mt-6 w-full">{secondaryContent}</div>}
    </div>
  );
}

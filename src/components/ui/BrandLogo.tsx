import React from 'react';
import { GraduationCap, Sparkles } from 'lucide-react';

export function BrandLogo({
  size = 'md',
}: {
  size?: 'sm' | 'md' | 'lg';
}) {
  const iconSize = size === 'sm' ? 'h-5 w-5' : size === 'lg' ? 'h-8 w-8' : 'h-6 w-6';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div role="img" aria-label="Gradi" className="inline-flex items-center gap-2 select-none">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#DDF7EB] text-[#168264]">
        <GraduationCap className={iconSize} strokeWidth={2.1} />
        <Sparkles className="absolute -right-1 -top-1 h-3 w-3 fill-[#FFBE70] text-[#B97514]" />
      </span>
      <span className={`${textSize} font-bold tracking-tight text-[#20332A]`}>
        gradi<span className="text-[#168264]">.</span>
      </span>
    </div>
  );
}

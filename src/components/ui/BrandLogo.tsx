import React from 'react';

export function BrandLogo({
  size = 'md',
}: {
  size?: 'sm' | 'md' | 'lg';
}) {
  const logoHeight =
    size === 'sm' ? 'h-7' : size === 'lg' ? 'h-14' : 'h-8';
  const src = `${import.meta.env.BASE_URL}gradi-logo.png`;

  return (
    <div className="inline-flex items-center select-none">
      <img
        src={src}
        alt="Gradi"
        className={`${logoHeight} w-auto object-contain drop-shadow-[0_2px_14px_rgba(92,216,180,0.18)]`}
        draggable={false}
      />
    </div>
  );
}

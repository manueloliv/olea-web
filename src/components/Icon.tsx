import type { SVGProps } from 'react';
import { glyphs, type IconName } from './icons/glyphs';

export type { IconName };

export function Icon({
  name,
  filled = false,
  size = 20,
  className = '',
  ...props
}: { name: IconName; filled?: boolean; size?: number } & SVGProps<SVGSVGElement>) {
  const glyph = filled && name === 'favorite' ? 'favorite_filled' : name;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox={glyph === 'favorite_filled' || glyph === 'mic' || glyph === 'mic_off' ? '0 0 24 24' : '0 -960 960 960'}
      fill="currentColor"
      className={`shrink-0 ${className}`}
      {...props}
    >
      <path d={glyphs[glyph]} />
    </svg>
  );
}

import { useState } from 'react';
import { cn } from '@/utils/cn';
import { getInitials } from '@/utils/format';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'fill';

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: AvatarSize;
  className?: string;
  ring?: boolean;
}

const sizeMap: Record<AvatarSize, string> = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-9 w-9 text-[11px]',
  md: 'h-11 w-11 text-[13px]',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-24 w-24 text-2xl',
  '2xl': 'h-28 w-28 text-3xl sm:h-[138px] sm:w-[138px]',
  fill: 'h-full w-full text-lg',
};

export function Avatar({ src, name, size = 'md', className, ring = false }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  const avatar = (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[linear-gradient(145deg,#efdcb6,#d6b77a_55%,#b9915a)] font-bold text-[#2a2010] ring-1 ring-inset ring-[#7c5b2b]/20',
        sizeMap[size],
        className,
      )}
      aria-hidden={showImage ? undefined : true}
    >
      {showImage ? (
        <img
          src={src ?? undefined}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 block h-full w-full object-cover object-center [object-fit:cover] [object-position:center]"
        />
      ) : (
        <span className="absolute inset-0 flex h-full w-full items-center justify-center uppercase tracking-[0.04em]">
          {getInitials(name) || '?'}
        </span>
      )}
    </span>
  );

  if (!ring) return avatar;

  // The story ring: a fine duotone halo with no colour gap around the photo.
  return (
    <span className="ring-gradient inline-flex shrink-0 rounded-full p-[2px] shadow-[0_0_18px_-8px_rgb(var(--brand)/0.55)]">
      <span className="rounded-full bg-elevated p-[1.5px]">{avatar}</span>
    </span>
  );
}

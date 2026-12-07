import { useState } from 'react';

interface CreatorAvatarProps {
  name: string;
  photoURL?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CreatorAvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-24 h-24 text-2xl',
};

export function CreatorAvatar({
  name,
  photoURL,
  size = 'sm',
  className = '',
}: CreatorAvatarProps) {
  const [failed, setFailed] = useState(false);
  const initials = (name || 'CR')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (photoURL && !failed) {
    return (
      <img
        src={photoURL}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover bg-zinc-800 border border-zinc-700/80 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${SIZE_CLASSES[size]} rounded-full bg-gradient-to-br from-amber-600 to-zinc-800 border border-zinc-700/80 flex items-center justify-center font-display font-semibold text-zinc-100 shrink-0 ${className}`}
    >
      {initials}
    </div>
  );
}

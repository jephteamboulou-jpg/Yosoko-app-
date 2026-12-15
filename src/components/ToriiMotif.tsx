import React from 'react';
import { BookOpen } from 'lucide-react';

export function ToriiIcon({
  className = 'w-5 h-5',
  glow = false,
}: {
  className?: string;
  glow?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`${className} ${glow ? 'drop-shadow-[0_0_8px_rgba(168,85,247,0.65)]' : ''}`}
    >
      {/* Kasagi (top curved lintel) */}
      <path
        d="M2.5 5.5C6.5 6.8 17.5 6.8 21.5 5.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Nuki (secondary tie beam) */}
      <path
        d="M4.5 9.5H19.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Hashira (left & right pillars) */}
      <path
        d="M7 6.5V20.5M17 6.5V20.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Gakuzuka (center tablet strut) */}
      <path
        d="M12 6.5V9.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ToriiDivider({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 my-4" aria-hidden="true">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-violet-500/25 to-violet-400/35" />
      <div className="flex items-center gap-2 text-violet-300/60">
        <ToriiIcon className="w-4 h-4" />
        {label ? <span className="text-[11px] font-jp tracking-widest">{label}</span> : null}
      </div>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-violet-500/25 to-violet-400/35" />
    </div>
  );
}

const CREST_GRADIENTS = {
  violet: 'from-violet-600/35 via-indigo-900/60 to-[#110D1B] text-violet-200 border-violet-500/30',
  blue: 'from-sky-500/30 via-indigo-900/60 to-[#110D1B] text-sky-200 border-sky-400/30',
  rose: 'from-pink-500/30 via-fuchsia-950/60 to-[#110D1B] text-pink-200 border-pink-400/30',
};

export function AvatarBadge({
  src,
  name,
  crestColor = 'violet',
  size = 'md',
}: {
  src?: string;
  name: string;
  crestColor?: 'violet' | 'blue' | 'rose';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const [failed, setFailed] = React.useState(false);

  const sizeClass = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-20 h-20 text-xl',
  }[size];

  const initials = name
    .split(/[\s_]+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (src && !failed) {
    return (
      <div
        className={`${sizeClass} rounded-full overflow-hidden shrink-0 border border-white/15 bg-[#181326]`}
      >
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeClass} rounded-full shrink-0 border bg-gradient-to-br ${CREST_GRADIENTS[crestColor]} flex items-center justify-center font-display font-semibold tracking-wide`}
    >
      {initials}
    </div>
  );
}

export function SafeArtwork({
  src,
  alt,
  title,
  subtitle,
  palette = 'violet',
  aspectClass = 'aspect-[4/3]',
  className = '',
}: {
  src?: string;
  alt: string;
  title: string;
  subtitle?: string;
  palette?: 'violet' | 'blue' | 'rose';
  aspectClass?: string;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);

  const fallbackPalette = {
    violet: 'from-[#2A194D] via-[#17112B] to-[#0B0814]',
    blue: 'from-[#162C54] via-[#131836] to-[#090B17]',
    rose: 'from-[#42183B] via-[#1D122C] to-[#0B0814]',
  }[palette];

  if (src && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[#110D1B] ${aspectClass} ${className}`}>
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${fallbackPalette} bg-asanoha flex flex-col justify-between p-4 ${aspectClass} ${className}`}
    >
      <div className="flex items-center justify-between text-white/50">
        <ToriiIcon className="w-5 h-5" />
        <BookOpen className="w-4 h-4" />
      </div>
      <div>
        {subtitle ? (
          <p className="text-[11px] font-jp text-violet-200/70 mb-1 truncate">{subtitle}</p>
        ) : null}
        <p className="font-display font-semibold text-sm text-white leading-snug line-clamp-2">
          {title}
        </p>
      </div>
    </div>
  );
}

import { useState } from 'react';

interface MascotProps {
  interactive?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-16 h-16',
  md: 'w-20 h-20',
  lg: 'w-24 h-24',
};

function FlameArtwork() {
  return (
    <svg
      viewBox="0 0 96 96"
      className="w-full h-full overflow-visible"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="20" cy="30" r="3" fill="#f3b28a" opacity="0.55" />
      <circle cx="78" cy="24" r="2.5" fill="#efb996" opacity="0.5" />
      <circle cx="76" cy="64" r="3.5" fill="#f7cfb2" opacity="0.55" />
      <path
        d="M49 12c4 10 21 20 23 39 2 17-10 31-25 31S22 69 24 52c2-15 13-22 16-30 2 5 6 7 9-10z"
        fill="url(#jyy-flame-grad)"
      />
      <ellipse cx="39" cy="52" rx="2.7" ry="3.3" fill="#592e18" className="animate-eye-blink" />
      <ellipse cx="55" cy="52" rx="2.7" ry="3.3" fill="#592e18" className="animate-eye-blink" />
      <path
        d="M42.5 60c2.2 3.2 7.8 3.2 10 0"
        stroke="#592e18"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <ellipse cx="32" cy="58" rx="3.4" ry="2" fill="#e67f54" opacity="0.35" />
      <ellipse cx="62" cy="58" rx="3.4" ry="2" fill="#e67f54" opacity="0.35" />
      <defs>
        <linearGradient id="jyy-flame-grad" x1="30" y1="16" x2="66" y2="82" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f9c28b" />
          <stop offset="0.55" stopColor="#f0955e" />
          <stop offset="1" stopColor="#df7445" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function CloudArtwork() {
  return (
    <svg
      viewBox="0 0 112 92"
      className="w-full h-full overflow-visible"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="94" cy="18" r="3" fill="#9cc7ee" opacity="0.6" />
      <path
        d="M32 54h49c10 0 17-7 17-16s-7-16-16-16c-3-11-14-18-26-16-11 1-20 9-22 20-9 1-16 7-16 15s6 13 14 13z"
        fill="url(#jyy-cloud-grad)"
      />
      <ellipse cx="48" cy="36" rx="2.7" ry="3.3" fill="#214669" className="animate-eye-blink" />
      <ellipse cx="64" cy="36" rx="2.7" ry="3.3" fill="#214669" className="animate-eye-blink" />
      <path
        d="M51 44c2.4 3 7.6 3 10 0"
        stroke="#214669"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M18 65h58c8 0 9-7 4-9M26 74h52c9 0 9 9 2 10"
        stroke="#7eb4e6"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.78"
      />
      <defs>
        <linearGradient id="jyy-cloud-grad" x1="28" y1="10" x2="88" y2="56" gradientUnits="userSpaceOnUse">
          <stop stopColor="#d9edff" />
          <stop offset="1" stopColor="#a9d2f7" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function FlameMascot({ interactive = false, size = 'md', className = '' }: MascotProps) {
  const [nudged, setNudged] = useState(false);
  const trigger = () => {
    setNudged(true);
    window.setTimeout(() => setNudged(false), 460);
  };

  if (!interactive) {
    return (
      <div className={`${SIZE_MAP[size]} animate-mascot-float ${className}`} aria-hidden="true">
        <FlameArtwork />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={trigger}
      aria-label="ทักทายน้องไฟ"
      className={`${SIZE_MAP[size]} rounded-full p-1 cursor-pointer transition-transform hover:scale-105 active:scale-95 ${
        nudged ? 'animate-mascot-nudge-hot' : 'animate-mascot-float'
      } ${className}`}
    >
      <FlameArtwork />
    </button>
  );
}

export function CloudMascot({ interactive = false, size = 'md', className = '' }: MascotProps) {
  const [nudged, setNudged] = useState(false);
  const trigger = () => {
    setNudged(true);
    window.setTimeout(() => setNudged(false), 500);
  };

  if (!interactive) {
    return (
      <div className={`${SIZE_MAP[size]} animate-mascot-float ${className}`} aria-hidden="true">
        <CloudArtwork />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={trigger}
      aria-label="ทักทายน้องเมฆ"
      className={`${SIZE_MAP[size]} rounded-full p-1 cursor-pointer transition-transform hover:scale-105 active:scale-95 ${
        nudged ? 'animate-mascot-nudge-slow' : 'animate-mascot-float'
      } ${className}`}
    >
      <CloudArtwork />
    </button>
  );
}

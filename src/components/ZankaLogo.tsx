'use client';

import { useId } from 'react';

interface ZankaLogoProps {
  /** Ukuran ikon gelembung dalam piksel (default: 36) */
  size?: number;
  /** Tampilkan teks "Zanka Mail" di samping ikon */
  showText?: boolean;
  /** Aktifkan animasi mengambang & kilau kaca (default: true) */
  animated?: boolean;
  /** Kontras warna teks logo (default: 'dark' untuk tema Es Malam) */
  variant?: 'dark' | 'light';
  /** Class tambahan untuk wrapper */
  className?: string;
}

export function ZankaLogo({
  size = 36,
  showText = true,
  animated = true,
  variant = 'dark',
  className = '',
}: ZankaLogoProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const idBubble = `${uid}-bubble`;
  const idBubbleRim = `${uid}-bubble-rim`;
  const idSmallBubble = `${uid}-small-bubble`;
  const idEnvBody = `${uid}-env-body`;
  const idEnvBottom = `${uid}-env-bottom`;
  const idEnvFlap = `${uid}-env-flap`;
  const idEnvClip = `${uid}-env-clip`;
  const idEnvShadow = `${uid}-env-shadow`;

  const topBubbleAnim = animated
    ? 'animate-[zanka-bubble-top_4.2s_ease-in-out_infinite] motion-reduce:animate-none'
    : '';
  const bottomBubbleAnim = animated
    ? 'animate-[zanka-bubble-bottom_5.2s_ease-in-out_-1.6s_infinite] motion-reduce:animate-none'
    : '';
  const topSheenAnim = animated
    ? 'animate-[zanka-sheen-top_6s_ease-in-out_infinite] motion-reduce:animate-none'
    : '';
  const bottomSheenAnim = animated
    ? 'animate-[zanka-sheen-bottom_6s_ease-in-out_-1s_infinite] motion-reduce:animate-none'
    : '';

  const textMain = variant === 'dark' ? 'text-slate-50' : 'text-slate-900';
  const textAccent = variant === 'dark' ? 'text-sky-400' : 'text-sky-600';
  const glowClass =
    variant === 'dark'
      ? 'drop-shadow-[0_0_16px_rgba(56,189,248,0.34)]'
      : '';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Logo Zanka Mail"
        className={`shrink-0 overflow-visible ${glowClass}`}
      >
        <defs>
          <radialGradient
            id={idBubble}
            cx="40%"
            cy="34%"
            r="68%"
            fx="32%"
            fy="26%"
          >
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.95" />
            <stop offset="28%" stopColor="#bae6fd" stopOpacity="0.86" />
            <stop offset="62%" stopColor="#38bdf8" stopOpacity="0.8" />
            <stop offset="88%" stopColor="#0284c7" stopOpacity="0.86" />
            <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.78" />
          </radialGradient>

          <linearGradient
            id={idBubbleRim}
            x1="18"
            y1="18"
            x2="102"
            y2="102"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
            <stop offset="50%" stopColor="#7dd3fc" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.55" />
          </linearGradient>

          <radialGradient id={idSmallBubble} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
            <stop offset="52%" stopColor="#bae6fd" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.68" />
          </radialGradient>

          <linearGradient
            id={idEnvBody}
            x1="60"
            y1="42"
            x2="60"
            y2="78"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e0f2fe" />
          </linearGradient>

          <linearGradient
            id={idEnvBottom}
            x1="60"
            y1="56"
            x2="60"
            y2="78"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#f0f9ff" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.6" />
          </linearGradient>

          <linearGradient
            id={idEnvFlap}
            x1="60"
            y1="42"
            x2="60"
            y2="63"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e0f2fe" />
          </linearGradient>

          <clipPath id={idEnvClip}>
            <rect x="34" y="42" width="52" height="36" rx="6" />
          </clipPath>

          <filter id={idEnvShadow} x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow
              dx="0"
              dy="3"
              stdDeviation="2.5"
              floodColor="#0c4a6e"
              floodOpacity="0.32"
            />
          </filter>
        </defs>

        {/* Gelembung kecil kanan atas */}
        <g className={`origin-center [transform-box:fill-box] ${topBubbleAnim}`}>
          <circle
            cx="103"
            cy="21"
            r="8"
            fill={`url(#${idSmallBubble})`}
            stroke="#7dd3fc"
            strokeWidth="1.2"
          />
          <circle cx="100.3" cy="18.3" r="1.9" fill="#ffffff" opacity="0.92" />
        </g>

        {/* Gelembung kecil kiri bawah */}
        <g className={`origin-center [transform-box:fill-box] ${bottomBubbleAnim}`}>
          <circle
            cx="16"
            cy="96"
            r="5"
            fill={`url(#${idSmallBubble})`}
            stroke="#7dd3fc"
            strokeWidth="1"
          />
          <circle cx="14.3" cy="94.3" r="1.3" fill="#ffffff" opacity="0.92" />
        </g>

        {/* Bola gelembung kaca utama */}
        <circle
          cx="60"
          cy="60"
          r="44"
          fill={`url(#${idBubble})`}
          stroke={`url(#${idBubbleRim})`}
          strokeWidth="2"
        />

        {/* Amplop putih di dalam gelembung */}
        <g filter={`url(#${idEnvShadow})`}>
          <g clipPath={`url(#${idEnvClip})`}>
            <rect x="34" y="42" width="52" height="36" rx="6" fill={`url(#${idEnvBody})`} />
            <path d="M 34 78 L 60 56 L 86 78 Z" fill={`url(#${idEnvBottom})`} />
            <path
              d="M 35 77 L 55 60 M 85 77 L 65 60"
              stroke="#7dd3fc"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.72"
            />
            <path d="M 34 42 L 60 65 L 86 42 Z" fill="#0284c7" opacity="0.12" />
            <path
              d="M 34 42 L 56.5 60.2 Q 60 63 63.5 60.2 L 86 42 Z"
              fill={`url(#${idEnvFlap})`}
            />
            <path
              d="M 34 43.2 L 56.5 60.2 Q 60 63 63.5 60.2 L 86 43.2"
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeLinecap="round"
              fill="none"
            />
          </g>
          <rect
            x="34"
            y="42"
            width="52"
            height="36"
            rx="6"
            stroke="#ffffff"
            strokeWidth="1.3"
            opacity="0.95"
          />
        </g>

        {/* Kilau kaca kiri atas */}
        <g className={`origin-center [transform-box:view-box] ${topSheenAnim}`}>
          <path
            d="M 27.4 44.8 A 36 36 0 0 1 50.7 25.2"
            stroke="#ffffff"
            strokeWidth="4.2"
            strokeLinecap="round"
            opacity="0.86"
          />
          <circle cx="24.8" cy="53.5" r="2.4" fill="#ffffff" opacity="0.82" />
        </g>

        {/* Pantulan cahaya tipis kanan bawah */}
        <g className={`origin-center [transform-box:view-box] ${bottomSheenAnim}`}>
          <path
            d="M 95.7 73 A 38 38 0 0 1 69.8 96.7"
            stroke="#e0f2fe"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.72"
          />
        </g>
      </svg>

      {showText && (
        <span className={`font-sans text-lg font-bold tracking-tight ${textMain}`}>
          Zanka <span className={textAccent}>Mail</span>
        </span>
      )}
    </div>
  );
}

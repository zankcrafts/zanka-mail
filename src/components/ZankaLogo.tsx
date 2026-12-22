import { useId } from "react";

interface ZankaLogoProps {
  className?: string;
  glow?: boolean;
}

export function ZankaLogo({ className = "h-6 w-6", glow = true }: ZankaLogoProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `zanka-grad-${uid}`;
  const boltGradId = `zanka-bolt-${uid}`;
  const glowId = `zanka-glow-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="8"
          y1="8"
          x2="56"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="55%" stopColor="#7c7cf8" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
        <linearGradient
          id={boltGradId}
          x1="18"
          y1="14"
          x2="46"
          y2="50"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
        <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Crisp geometric envelope outer frame */}
      <rect
        x="6"
        y="12"
        width="52"
        height="40"
        rx="11"
        fill="#0f1320"
        stroke={`url(#${gradId})`}
        strokeWidth="2.8"
        filter={glow ? `url(#${glowId})` : undefined}
      />

      {/* Subtle top envelope flap fold */}
      <path
        d="M11 19L32 33L53 19"
        stroke={`url(#${gradId})`}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.38"
      />

      {/* Sharp geometric Z fused with lightning bolt diagonal */}
      <path
        d="M21 23H43L30.5 34.5L36.5 35.5L21 44H43"
        stroke={`url(#${boltGradId})`}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={glow ? `url(#${glowId})` : undefined}
      />

      {/* Emerald live spark accent */}
      <circle cx="48" cy="18" r="2.6" fill="#4ade80" />
    </svg>
  );
}

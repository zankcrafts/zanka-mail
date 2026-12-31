import { useId } from "react";

interface ZankaLogoProps {
  className?: string;
}

/**
 * Glacier glass envelope bubble logo mark.
 */
export function ZankaLogo({ className = "h-9 w-9" }: ZankaLogoProps) {
  const uid = useId().replace(/:/g, "");
  const bubbleGrad = `glacier-bubble-${uid}`;
  const envGrad = `glacier-env-${uid}`;
  const sheenGrad = `glacier-sheen-${uid}`;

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
          id={bubbleGrad}
          x1="8"
          y1="6"
          x2="56"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="50%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient
          id={envGrad}
          x1="16"
          y1="20"
          x2="48"
          y2="46"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e0f2fe" />
        </linearGradient>
        <linearGradient
          id={sheenGrad}
          x1="18"
          y1="8"
          x2="38"
          y2="28"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Main frosted ice bubble */}
      <circle cx="32" cy="32" r="27" fill={`url(#${bubbleGrad})`} />
      <circle
        cx="32"
        cy="32"
        r="26"
        stroke="white"
        strokeOpacity="0.8"
        strokeWidth="1.8"
      />

      {/* Glossy top-left glass reflection */}
      <ellipse
        cx="23"
        cy="17"
        rx="11"
        ry="5.5"
        transform="rotate(-22 23 17)"
        fill={`url(#${sheenGrad})`}
      />

      {/* Crisp floating envelope inside bubble */}
      <rect
        x="16"
        y="22"
        width="32"
        height="22"
        rx="6"
        fill={`url(#${envGrad})`}
        stroke="#0284c7"
        strokeOpacity="0.18"
        strokeWidth="1.2"
      />
      <path
        d="M19 25.5L32 35L45 25.5"
        stroke="#0284c7"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Tiny accent ice bubble */}
      <circle cx="51" cy="14" r="4.5" fill="#bae6fd" fillOpacity="0.95" />
      <circle cx="51" cy="14" r="4" stroke="white" strokeOpacity="0.9" strokeWidth="1" />
    </svg>
  );
}

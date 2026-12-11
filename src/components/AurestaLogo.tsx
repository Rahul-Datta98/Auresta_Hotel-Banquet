import React, { useState } from 'react';

interface CrestProps {
  className?: string;
  monochrome?: boolean;
}

/**
 * Crisp scalable inline SVG recreation of the attached Hotel Auresta geometric crest:
 * Double architectural chevron peak, central descending pointed pillar, and symmetrical side wing facets.
 */
export function AurestaCrest({ className = 'w-9 h-12', monochrome = false }: CrestProps) {
  const fillColor = monochrome ? '#09090B' : 'url(#aurestaGold)';
  const cutoutFill = monochrome ? '#FFFFFF' : '#0A0A0B';

  return (
    <svg
      viewBox="0 0 120 164"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {!monochrome && (
        <defs>
          <linearGradient id="aurestaGold" x1="15" y1="6" x2="105" y2="156" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E6C975" />
            <stop offset="45%" stopColor="#C8A24A" />
            <stop offset="100%" stopColor="#9A7527" />
          </linearGradient>
        </defs>
      )}
      {/* Top outer diamond crown */}
      <path
        d="M60 6L96 42L87.5 50.5L60 23L32.5 50.5L24 42L60 6Z"
        fill={fillColor}
      />
      {/* Inner crown & central descending spire pillar */}
      <path
        d="M60 28L85 53L76.5 61.5L69 54V141L60 154L51 141V54L43.5 61.5L35 53L60 28Z"
        fill={fillColor}
      />
      {/* Hollow architectural cutout inside central pillar for crisp relief */}
      <path
        d="M60 41L63.5 44.5V137.5L60 142.5L56.5 137.5V44.5L60 41Z"
        fill={cutoutFill}
        fillOpacity={monochrome ? '1' : '0.88'}
      />
      {/* Left angular wing facet */}
      <path
        d="M44 48L10 82L44 116V102.5L23.5 82L44 61.5V48Z"
        fill={fillColor}
      />
      {/* Right angular wing facet */}
      <path
        d="M76 48L110 82L76 116V102.5L96.5 82L76 61.5V48Z"
        fill={fillColor}
      />
    </svg>
  );
}

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ImageWithFallback({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
}: ImageWithFallbackProps) {
  const [errored, setErrored] = useState(false);

  if (errored) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#141416] via-[#1C1A16] to-[#0A0A0B] text-[#C8A24A] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <AurestaCrest className="w-8 h-11 opacity-80 mb-3" />
        <span className="font-serif text-lg tracking-wide text-[#F8F5F0]">
          {fallbackTitle ?? alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}

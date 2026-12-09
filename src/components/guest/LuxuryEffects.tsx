import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'motion/react';
import { AurestaCrest } from '../AurestaLogo';

const EASE_THEATRICAL = [0.22, 1, 0.36, 1] as const;

/**
 * Theatrical Architectural Crest Curtain Reveal.
 * Plays once per browser session (~1.15s) to unveil the twilight palace hero with
 * twin obsidian doors parting from a luminous gold crest seal. Instantly bypassable.
 */
export function AurestaCurtainReveal() {
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      return window.sessionStorage.getItem('auresta_curtain_seen') !== '1';
    } catch {
      return false;
    }
  });
  const [parting, setParting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const partTimer = window.setTimeout(() => setParting(true), 420);
    const doneTimer = window.setTimeout(() => {
      setVisible(false);
      try {
        window.sessionStorage.setItem('auresta_curtain_seen', '1');
      } catch {
        // ignore storage restrictions
      }
    }, 1250);
    return () => {
      window.clearTimeout(partTimer);
      window.clearTimeout(doneTimer);
    };
  }, [visible]);

  const dismissNow = () => {
    setVisible(false);
    try {
      window.sessionStorage.setItem('auresta_curtain_seen', '1');
    } catch {
      // ignore
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={dismissNow}
          aria-hidden="true"
          className="fixed inset-0 z-[70] pointer-events-auto overflow-hidden cursor-pointer"
        >
          {/* Left Obsidian Velvet Architectural Panel */}
          <motion.div
            initial={{ x: '0%' }}
            animate={{ x: parting ? '-102%' : '0%' }}
            transition={{ duration: 0.82, ease: EASE_THEATRICAL }}
            className="absolute inset-y-0 left-0 w-1/2 bg-[#070709] border-r border-[#C8A24A]/45 shadow-[20px_0_60px_rgba(0,0,0,0.85)]"
          >
            <div
              className="absolute inset-0 opacity-45"
              style={{
                background:
                  'radial-gradient(circle at 100% 50%, rgba(200,162,74,0.18) 0%, transparent 55%)',
              }}
            />
          </motion.div>

          {/* Right Obsidian Velvet Architectural Panel */}
          <motion.div
            initial={{ x: '0%' }}
            animate={{ x: parting ? '102%' : '0%' }}
            transition={{ duration: 0.82, ease: EASE_THEATRICAL }}
            className="absolute inset-y-0 right-0 w-1/2 bg-[#070709] border-l border-[#C8A24A]/45 shadow-[-20px_0_60px_rgba(0,0,0,0.85)]"
          >
            <div
              className="absolute inset-0 opacity-45"
              style={{
                background:
                  'radial-gradient(circle at 0% 50%, rgba(200,162,74,0.18) 0%, transparent 55%)',
              }}
            />
          </motion.div>

          {/* Luminous Central Gold Crest Medallion */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{
              opacity: parting ? 0 : 1,
              scale: parting ? 1.08 : 1,
            }}
            transition={{ duration: 0.4, ease: EASE_THEATRICAL }}
            className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
          >
            <div className="relative p-6 flex flex-col items-center">
              <div
                className="absolute inset-0 rounded-full blur-2xl opacity-50"
                style={{
                  background:
                    'radial-gradient(circle, rgba(230,202,126,0.35) 0%, transparent 70%)',
                }}
              />
              <AurestaCrest className="relative w-12 h-16 drop-shadow-[0_0_24px_rgba(200,162,74,0.55)]" />
              <p className="relative font-ceremonial text-sm tracking-[0.34em] uppercase text-[#E6CA7E] mt-4">
                Hotel Auresta
              </p>
              <p className="relative font-serif italic text-xs text-[#F6F2EA]/65 mt-1 tracking-wide">
                Agartala · Tripura
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Whisper-quiet ambient golden candlelight motes drifting gently across the hero twilight court.
 * GPU-friendly 2D canvas, pauses automatically when reduced-motion is preferred or tab is hidden.
 */
export function CandlelightMotes({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Pre-render a single reusable warm champagne-gold bokeh sprite (avoids 26 radial gradients/frame)
    const spriteSize = 32;
    const sprite = document.createElement('canvas');
    sprite.width = spriteSize;
    sprite.height = spriteSize;
    const sCtx = sprite.getContext('2d');
    if (sCtx) {
      const half = spriteSize / 2;
      const grad = sCtx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, 'rgba(255, 244, 206, 1)');
      grad.addColorStop(0.4, 'rgba(220, 182, 92, 0.5)');
      grad.addColorStop(1, 'rgba(200, 162, 74, 0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, spriteSize, spriteSize);
    }

    let rafId = 0;
    let width = 0;
    let height = 0;
    let isInViewport = true;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      // Soft ambient candlelight bokeh needs only 1x canvas resolution for crisp, zero-jank performance
      canvas.width = width;
      canvas.height = height;
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        isInViewport = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);

    const count = 24;
    const motes = Array.from({ length: count }, (_, i) => ({
      x: ((i * 73.1) % 100) / 100,
      y: ((i * 37.7) % 100) / 100,
      size: 9 + (i % 4) * 5,
      vy: 0.00028 + (i % 5) * 0.00009,
      vx: (i % 2 === 0 ? 1 : -1) * (0.00006 + (i % 3) * 0.00003),
      phase: i * 0.9,
      alpha: 0.22 + (i % 4) * 0.1,
    }));

    let t = 0;
    let lastFrame = 0;

    const render = (now: number) => {
      if (isInViewport && !document.hidden && width > 0 && height > 0 && now - lastFrame >= 33) {
        lastFrame = now;
        ctx.clearRect(0, 0, width, height);
        t += 0.032;
        for (const m of motes) {
          m.y -= m.vy;
          m.x += m.vx + Math.sin(t * 0.7 + m.phase) * 0.00008;
          if (m.y < -0.04) {
            m.y = 1.04;
            m.x = (m.x + 0.37) % 1;
          }
          if (m.x < -0.02) m.x = 1.02;
          if (m.x > 1.02) m.x = -0.02;

          const twinkle = 0.52 + 0.48 * Math.sin(t * 1.5 + m.phase);
          ctx.globalAlpha = m.alpha * twinkle;
          ctx.drawImage(sprite, m.x * width - m.size / 2, m.y * height - m.size / 2, m.size, m.size);
        }
        ctx.globalAlpha = 1;
      }
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
}

interface GoldTiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}

/**
 * Tactile 3D perspective specular tilt frame.
 * Gently tilts toward cursor (±4deg) and casts a diagonal champagne light sweep across photography.
 */
export function GoldTiltCard({
  children,
  className = '',
  maxTilt = 4,
}: GoldTiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 2 * maxTilt;
    const rx = -(py - 0.5) * 2 * maxTilt;
    setTilt({ rx, ry, gx: px * 100, gy: py * 100, active: true });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: '1100px',
      }}
      className={className}
    >
      <div
        style={{
          transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
          transition: tilt.active
            ? 'transform 120ms ease-out'
            : 'transform 450ms cubic-bezier(0.16, 1, 0.3, 1)',
          transformStyle: 'preserve-3d',
        }}
        className="relative w-full h-full will-change-transform"
      >
        {children}
        {/* Pointer-Reactive Champagne Specular Sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(circle 280px at ${tilt.gx}% ${tilt.gy}%, rgba(245, 220, 155, 0.22) 0%, transparent 72%)`,
          }}
        />
      </div>
    </div>
  );
}

interface SpotlightSurfaceProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Candlelit pointer-reactive brass lantern surface for dark editorial containers & panels.
 */
export function SpotlightSurface({ children, className = '' }: SpotlightSurfaceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      visible: true,
    });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPos((p) => ({ ...p, visible: false }))}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300 z-10"
        style={{
          opacity: pos.visible ? 1 : 0,
          background: `radial-gradient(360px circle at ${pos.x}px ${pos.y}px, rgba(230, 202, 126, 0.14), transparent 70%)`,
        }}
      />
      {children}
    </div>
  );
}

interface MagneticWrapProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Subtle magnetic cursor attraction for flagship luxury CTAs.
 */
export function MagneticWrap({
  children,
  className = '',
  strength = 6,
}: MagneticWrapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 2 * strength;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 2 * strength;
    setOffset({ x: dx, y: dy });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      style={{
        transform: `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)`,
        transition:
          offset.x === 0 && offset.y === 0
            ? 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)'
            : 'transform 100ms ease-out',
      }}
      className={`inline-block will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

interface AnimatedMetricProps {
  value: number;
  suffix?: string;
  prefix?: string;
  formatIndian?: boolean;
  className?: string;
}

/**
 * Engraved count-up metric triggered smoothly when scrolled into viewport.
 */
export function AnimatedMetric({
  value,
  suffix = '',
  prefix = '',
  formatIndian = true,
  className = '',
}: AnimatedMetricProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.5 });
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    if (!isInView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayValue(value);
      return;
    }

    let rafId = 0;
    const duration = 900;
    const start = performance.now();
    const from = Math.max(0, Math.round(value * 0.25));

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(from + (value - from) * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(value);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isInView, value]);

  const formatted = formatIndian
    ? displayValue.toLocaleString('en-IN')
    : String(displayValue);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Architectural geometric brass corner brackets inspired by the Hotel Auresta diamond crest.
 */
export function CornerFiligree({
  className = '',
  colorClass = 'border-[#E6CA7E]/60',
}: {
  className?: string;
  colorClass?: string;
}) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 z-20 ${className}`}>
      <span className={`absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t border-l ${colorClass}`} />
      <span className={`absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t border-r ${colorClass}`} />
      <span className={`absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b border-l ${colorClass}`} />
      <span className={`absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b border-r ${colorClass}`} />
    </div>
  );
}

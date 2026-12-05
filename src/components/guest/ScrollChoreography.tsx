import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

const EASE_LUXURY = [0.16, 1, 0.3, 1] as const;

interface ParallaxFrameProps {
  children: React.ReactNode;
  className?: string;
  /** Vertical parallax amplitude percentage (default 8%) */
  intensity?: number;
}

/**
 * Scroll-linked architectural parallax image frame.
 * Translates & gently settles scale in continuous sync with viewport scroll.
 */
export function ParallaxFrame({
  children,
  className = '',
  intensity = 8,
}: ParallaxFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [`-${intensity}%`, `${intensity}%`]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.12, 1.05, 1.1]);

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      <motion.div
        style={{ y, scale }}
        className="w-full h-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

interface EditorialRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

/**
 * Architectural weighted scroll-reveal for section headers, editorial blocks, and ledgers.
 */
export function EditorialReveal({
  children,
  className = '',
  delay = 0,
  yOffset = 28,
}: EditorialRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.72, delay, ease: EASE_LUXURY }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Self-drawing 1px brushed-gold architectural hairline rule triggered on scroll entry.
 */
export function ArchitecturalRule({
  className = '',
  tone = 'dark',
}: {
  className?: string;
  tone?: 'dark' | 'light';
}) {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ scaleX: 0, opacity: 0 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.9, ease: EASE_LUXURY }}
      className={`origin-left h-px w-full ${
        tone === 'light'
          ? 'bg-gradient-to-r from-[#C8A24A]/65 via-[#171513]/15 to-transparent'
          : 'bg-gradient-to-r from-[#E6CA7E]/70 via-[#C8A24A]/25 to-transparent'
      } ${className}`}
    />
  );
}

const RIBBON_ITEMS = [
  'Agartala Flagship Sanctuary',
  '8,400 Sq. Ft. Column-Free Ballroom',
  'Royal Tripuri Gastronomy',
  '24/7 Private Butler Service',
  'Bardowali · Tripura',
  'Timeless Comfort, Endless Hospitality',
];

/**
 * Scroll-coupled kinetic typography ribbon: smoothly glides horizontally in direct response
 * to vertical scroll progression—never distracting, always tactile.
 */
export function KineticHeritageRibbon({
  variant = 'obsidian',
}: {
  variant?: 'obsidian' | 'ivory';
}) {
  const ribbonRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ribbonRef,
    offset: ['start end', 'end start'],
  });
  const x = useTransform(scrollYProgress, [0, 1], ['4%', '-22%']);

  const isObsidian = variant === 'obsidian';

  return (
    <div
      ref={ribbonRef}
      aria-hidden="true"
      className={`overflow-hidden border-y py-5 select-none ${
        isObsidian
          ? 'bg-[#0C0B0A] border-[#C8A24A]/25 text-[#E6CA7E]/85'
          : 'bg-[#EDE6D8] border-[#171513]/12 text-[#8C6A23]'
      }`}
    >
      <motion.div
        style={{ x }}
        className="flex items-center gap-10 whitespace-nowrap will-change-transform"
      >
        {[...RIBBON_ITEMS, ...RIBBON_ITEMS].map((phrase, idx) => (
          <span key={`${phrase}-${idx}`} className="inline-flex items-center gap-10">
            <span className="font-ceremonial text-xs sm:text-[13px] tracking-[0.28em] uppercase">
              {phrase}
            </span>
            <span
              className={`w-1.5 h-1.5 rotate-45 inline-block ${
                isObsidian ? 'bg-[#C8A24A]/70' : 'bg-[#9B782E]/55'
              }`}
            />
          </span>
        ))}
      </motion.div>
    </div>
  );
}

const CHAPTERS = [
  { id: 'suites', num: '01', label: 'Suites' },
  { id: 'banquet', num: '02', label: 'Banquet' },
  { id: 'dining', num: '03', label: 'Dining' },
  { id: 'gallery', num: '04', label: 'Gallery' },
  { id: 'location', num: '05', label: 'Location' },
] as const;

/**
 * Refined desktop right-edge vertical scroll-chapter compass.
 * Highlights the guest's active section in brushed gold and smoothly glides on click.
 */
export function ScrollChapterCompass({ activeSection }: { activeSection: string }) {
  return (
    <nav
      aria-label="Property Chapter Compass"
      className="hidden xl:flex fixed right-3.5 top-1/2 -translate-y-1/2 z-30 flex-col items-end"
    >
      <div className="bg-[#08080A]/82 backdrop-blur-md border border-[#C8A24A]/30 px-2 py-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.45)] flex flex-col items-center gap-3.5">
        {CHAPTERS.map((ch) => {
          const active = activeSection === ch.id;
          return (
            <a
              key={ch.id}
              href={`#${ch.id}`}
              aria-label={`Jump to ${ch.label}`}
              aria-current={active ? 'location' : undefined}
              className="group relative flex flex-col items-center gap-1 focus-visible:outline-1 focus-visible:outline-[#E6CA7E]"
            >
              <span
                className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-[#08080A]/95 border border-[#C8A24A]/45 font-ceremonial text-[9px] uppercase tracking-[0.2em] text-[#E6CA7E] whitespace-nowrap opacity-0 translate-x-1.5 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 shadow-lg"
              >
                {ch.num} · {ch.label}
              </span>
              <span
                className={`block transition-all duration-300 ${
                  active
                    ? 'w-2 h-2 rotate-45 bg-[#E6CA7E] shadow-[0_0_10px_rgba(230,202,126,0.85)]'
                    : 'w-1.5 h-1.5 rotate-45 bg-white/25 group-hover:bg-[#C8A24A]'
                }`}
              />
              <span
                className={`font-mono text-[8px] tabular-nums transition-colors ${
                  active
                    ? 'text-[#E6CA7E] font-semibold'
                    : 'text-[#F6F2EA]/35 group-hover:text-[#F6F2EA]/80'
                }`}
              >
                {ch.num}
              </span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}

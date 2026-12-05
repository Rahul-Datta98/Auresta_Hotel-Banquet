import React, { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { AppMode, OSModule } from './types/hotel';
import { AurestaProvider } from './store/useAurestaStore';
import { AurestaCrest } from './components/AurestaLogo';
import { GuestPortal } from './components/GuestPortal';
import { AurestaOS } from './components/AurestaOS';
import { WhatsAppModal } from './components/WhatsAppModal';
import { ScrollChapterCompass } from './components/guest/ScrollChoreography';

function AurestaShell() {
  const [mode, setMode] = useState<AppMode>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'os' ? 'os' : 'guest';
  });
  const [osModule, setOsModule] = useState<OSModule>('dashboard');
  const [scrolled, setScrolled] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
      if (window.scrollY < 260) {
        setActiveSection('');
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (mode !== 'guest') return;
    const sectionIds = ['suites', 'banquet', 'dining', 'gallery', 'location'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-28% 0px -52% 0px', threshold: [0.1, 0.25, 0.5] }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [mode]);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const handleToggleMode = () => {
    setMode((prev) => {
      const next = prev === 'guest' ? 'os' : 'guest';
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return next;
    });
  };

  const solidHeader = scrolled || mode === 'os';

  return (
    <div className="min-h-screen bg-[#08080A]">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* Strict 3-Zone Top Bar Contract: [Brand Wordmark] — [5 Single-Line Links] — [1 Primary Switch CTA] */}
      <header
        className={`fixed top-0 inset-x-0 z-40 h-16 transition-all duration-300 ${
          solidHeader
            ? 'bg-[#08080A]/92 backdrop-blur-xl border-b border-[#C8A24A]/20 shadow-[0_10px_30px_rgba(0,0,0,0.45)]'
            : 'bg-gradient-to-b from-[#08080A]/85 via-[#08080A]/45 to-transparent border-b border-white/[0.06]'
        }`}
      >
        {mode === 'guest' && (
          <motion.div
            aria-hidden="true"
            style={{ scaleX: smoothProgress }}
            className="origin-left absolute bottom-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-[#A27E2F] via-[#F0D999] to-[#C8A24A] pointer-events-none"
          />
        )}
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setMode('guest');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-3 text-[#F6F2EA] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C8A24A] group"
          >
            <AurestaCrest className="w-5 h-7 shrink-0 transition-transform duration-300 group-hover:scale-105" />
            <span className="font-ceremonial text-[18px] tracking-[0.14em] uppercase">
              <span className="font-normal text-[#F6F2EA]/92">Hotel </span>
              <span className="font-semibold text-gold-gradient">Auresta</span>
            </span>
          </button>

          {/* Zone 2: 5 Concise Single-Line Navigation Links */}
          {mode === 'guest' ? (
            <nav
              aria-label="Primary Guest Navigation"
              className="hidden md:flex items-center gap-8 text-[11px] font-medium tracking-[0.18em] uppercase text-[#F6F2EA]/80"
            >
              {(
                [
                  ['suites', 'Suites'],
                  ['banquet', 'Banquet'],
                  ['dining', 'Dining'],
                  ['gallery', 'Gallery'],
                  ['location', 'Location'],
                ] as const
              ).map(([id, label]) => (
                <a
                  key={id}
                  href={`#${id}`}
                  data-active={activeSection === id ? 'true' : 'false'}
                  className={`nav-link-luxury transition-colors whitespace-nowrap shrink-0 ${
                    activeSection === id
                      ? 'text-[#E6CA7E] font-semibold'
                      : 'hover:text-[#E6CA7E]'
                  }`}
                >
                  {label}
                </a>
              ))}
            </nav>
          ) : (
            <nav
              aria-label="AurestaOS Top Navigation"
              className="hidden md:flex items-center gap-7 text-[11px] font-medium tracking-[0.16em] uppercase text-[#F6F2EA]/70"
            >
              {(
                [
                  ['dashboard', 'Command'],
                  ['rooms', 'Room Rack'],
                  ['pos', 'POS & KDS'],
                  ['banquet', 'Banquet'],
                  ['whatsapp', 'WhatsApp Hub'],
                ] as [OSModule, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setOsModule(id)}
                  data-active={osModule === id ? 'true' : 'false'}
                  className={`nav-link-luxury uppercase tracking-[0.16em] py-1 transition-colors whitespace-nowrap shrink-0 ${
                    osModule === id
                      ? 'text-[#E6CA7E] font-semibold'
                      : 'hover:text-[#F6F2EA]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
          )}

          {/* Zone 3: Primary Mode Switcher CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleToggleMode}
              className={`px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition-all whitespace-nowrap shrink-0 ${
                mode === 'guest'
                  ? 'btn-luxury-gold shadow-[0_6px_22px_rgba(200,162,74,0.28)]'
                  : 'border border-[#C8A24A]/65 text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#08080A]'
              }`}
            >
              {mode === 'guest' ? 'AurestaOS Live Demo' : 'Guest Experience Portal'}
            </button>
          </div>
        </div>
      </header>

      {/* Active Mode View */}
      {mode === 'guest' ? (
        <>
          <ScrollChapterCompass activeSection={activeSection} />
          <GuestPortal
            onSwitchToOS={() => {
              setOsModule('rooms');
              setMode('os');
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
          />
        </>
      ) : (
        <AurestaOS activeModule={osModule} onSelectModule={setOsModule} />
      )}

      {/* Global Interactive WhatsApp Dispatch Preview Modal */}
      <WhatsAppModal />
    </div>
  );
}

export default function App() {
  return (
    <AurestaProvider>
      <AurestaShell />
    </AurestaProvider>
  );
}

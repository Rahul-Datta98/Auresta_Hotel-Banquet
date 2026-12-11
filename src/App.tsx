import React, { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { AppMode, OSModule } from './types/hotel';
import { AurestaProvider, useAurestaStore } from './store/useAurestaStore';
import { SecurityProvider } from './store/useSecurityStore';
import { AurestaCrest } from './components/AurestaLogo';
import { GuestPortal } from './components/GuestPortal';
import { QrRoomServicePortal } from './components/guest/QrRoomServicePortal';
import { AurestaOS } from './components/AurestaOS';
import { WhatsAppModal } from './components/WhatsAppModal';
import { AuthorConsoleModal } from './components/os/AuthorConsoleModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ScrollChapterCompass } from './components/guest/ScrollChoreography';
import { parseRoomQrParam } from './utils/qrConciergeEngine';

function AurestaShell() {
  const { state } = useAurestaStore();
  const [mode, setMode] = useState<AppMode>(() => {
    const params = new URLSearchParams(window.location.search);
    const path = window.location.pathname.toLowerCase();
    if (params.get('mode') === 'room-qr') return 'room-qr';
    return params.get('mode') === 'os' || path === '/admin' || path.startsWith('/admin/')
      ? 'os'
      : 'guest';
  });
  const [qrRoomNumber, setQrRoomNumber] = useState<string>(() => {
    const parsed = parseRoomQrParam(
      window.location.search,
      state.rooms.map((r) => r.number)
    );
    return parsed.roomNumber ?? state.rooms.find((r) => r.status === 'occupied')?.number ?? '201';
  });
  const [osModule, setOsModule] = useState<OSModule>(() => {
    const params = new URLSearchParams(window.location.search);
    const mod = params.get('module') as OSModule | null;
    const valid: OSModule[] = [
      'dashboard',
      'rooms',
      'housekeeping',
      'pos',
      'concierge',
      'channels',
      'inventory',
      'banquet',
      'crm',
      'finance',
      'whatsapp',
      'settings',
    ];
    return mod && valid.includes(mod) ? mod : 'dashboard';
  });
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

  // Keep browser URL synchronized so refreshing (F5) inside ERP or QR Room Portal stays in place
  useEffect(() => {
    try {
      const nextUrl = new URL(window.location.href);
      if (mode === 'os') {
        nextUrl.pathname = '/';
        nextUrl.searchParams.set('mode', 'os');
        nextUrl.searchParams.set('module', osModule);
        nextUrl.searchParams.delete('room');
      } else if (mode === 'room-qr') {
        nextUrl.pathname = '/';
        nextUrl.searchParams.set('mode', 'room-qr');
        nextUrl.searchParams.set('room', qrRoomNumber);
        nextUrl.searchParams.delete('module');
      } else {
        if (nextUrl.pathname.toLowerCase().startsWith('/admin')) {
          nextUrl.pathname = '/';
        }
        nextUrl.searchParams.delete('mode');
        nextUrl.searchParams.delete('module');
        nextUrl.searchParams.delete('room');
      }
      const target = `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`;
      const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (target !== current) {
        window.history.replaceState(null, '', target);
      }
    } catch {
      // Ignore history API restrictions in sandboxed frames
    }
  }, [mode, osModule, qrRoomNumber]);

  const switchToMode = (next: AppMode, nextModule?: OSModule) => {
    if (nextModule) setOsModule(nextModule);
    setMode(next);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  return (
    <div className={`min-h-screen ${mode === 'os' ? 'bg-[#F7F7F8] text-[#09090B]' : 'bg-[#08080A]'}`}>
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

      {/* Active Mode View */}
      {mode === 'guest' ? (
        <>
          {/* Strict 3-Zone Top Bar Contract: [Brand Wordmark] — [5 Single-Line Links] — [1 Primary Switch CTA] */}
          <header
            className={`fixed top-0 inset-x-0 z-40 h-16 transition-all duration-300 ${
              scrolled
                ? 'bg-[#08080A]/92 backdrop-blur-xl border-b border-[#C8A24A]/20 shadow-[0_10px_30px_rgba(0,0,0,0.45)]'
                : 'bg-gradient-to-b from-[#08080A]/85 via-[#08080A]/45 to-transparent border-b border-white/[0.06]'
            }`}
          >
            <motion.div
              aria-hidden="true"
              style={{ scaleX: smoothProgress }}
              className="origin-left absolute bottom-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-[#A27E2F] via-[#F0D999] to-[#C8A24A] pointer-events-none"
            />
            <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-3 sm:gap-8">
              {/* Zone 1: Single-line Brand Wordmark */}
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-2 sm:gap-3 text-[#F6F2EA] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C8A24A] group"
              >
                <AurestaCrest className="w-5 h-7 shrink-0 transition-transform duration-300 group-hover:scale-105" />
                <span
                  data-testid="brand-header-wordmark"
                  className="font-ceremonial text-[15px] sm:text-[18px] tracking-[0.12em] sm:tracking-[0.14em] uppercase max-w-[185px] sm:max-w-[380px] truncate"
                >
                  {(() => {
                    const rawName = state.propertyConfig.hotelName.trim() || 'Hotel Auresta';
                    const firstSpace = rawName.indexOf(' ');
                    if (firstSpace === -1) {
                      return <span className="font-semibold text-gold-gradient">{rawName}</span>;
                    }
                    return (
                      <>
                        <span className="font-normal text-[#F6F2EA]/92">
                          {rawName.slice(0, firstSpace + 1)}
                        </span>
                        <span className="font-semibold text-gold-gradient">
                          {rawName.slice(firstSpace + 1)}
                        </span>
                      </>
                    );
                  })()}
                </span>
              </button>

              {/* Zone 2: 5 Concise Single-Line Navigation Links */}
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

              {/* Zone 3: Primary Mode Switcher CTA */}
              <div className="shrink-0">
                <button
                  type="button"
                  data-testid="open-erp-admin-btn"
                  onClick={() => switchToMode('os', 'dashboard')}
                  className="btn-luxury-gold shadow-[0_6px_22px_rgba(200,162,74,0.28)] px-3 sm:px-5 py-2 sm:py-2.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] sm:tracking-[0.16em] transition-all whitespace-nowrap shrink-0"
                >
                  <span className="sm:hidden">Admin ERP</span>
                  <span className="hidden sm:inline">Admin ERP Console</span>
                </button>
              </div>
            </div>
          </header>

          <ScrollChapterCompass activeSection={activeSection} />
          <GuestPortal onSwitchToOS={() => switchToMode('os', 'rooms')} />
        </>
      ) : mode === 'room-qr' ? (
        <QrRoomServicePortal
          initialRoomNumber={qrRoomNumber}
          onExitToWebsite={() => switchToMode('guest')}
          onOpenErpDesk={() => switchToMode('os', 'concierge')}
        />
      ) : (
        <AurestaOS
          activeModule={osModule}
          onSelectModule={setOsModule}
          onSwitchToGuest={() => switchToMode('guest')}
          onOpenRoomQr={(roomNum) => {
            setQrRoomNumber(roomNum);
            switchToMode('room-qr');
          }}
        />
      )}

      {/* Global Interactive WhatsApp Dispatch Preview Modal */}
      <WhatsAppModal />

      {/* Hidden Author Security & Software Analysis Console (triple-click Author or Ctrl+Shift+Alt+D) */}
      <AuthorConsoleModal />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AurestaProvider>
        <SecurityProvider>
          <AurestaShell />
        </SecurityProvider>
      </AurestaProvider>
    </ErrorBoundary>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import {
  ArrowDownRight,
  ArrowRight,
  Check,
  Eye,
  MessageCircle,
  Pause,
  Play,
  Scale,
  UserCheck,
  X,
} from 'lucide-react';
import { RoomCategory, RoomCategoryId } from '../types/hotel';
import { HOTEL_IMAGES } from '../data/seedData';
import { useAurestaStore } from '../store/useAurestaStore';
import { useSecurityStore } from '../store/useSecurityStore';
import {
  calculateNights,
  formatINR,
  getAvailableCountByCategory,
  getRoomGstRate,
} from '../utils/hotelLogic';
import { AurestaCrest, ImageWithFallback } from './AurestaLogo';
import { BookingDrawer } from './guest/BookingDrawer';
import { BanquetConfigurator } from './guest/BanquetConfigurator';
import { FineDiningAndGallery } from './guest/FineDiningAndGallery';
import { GuestAuthModal } from './guest/GuestAuthModal';
import { SuiteInspectModal } from './guest/SuiteInspectModal';
import { SuiteCompareModal } from './guest/SuiteCompareModal';
import {
  ArchitecturalRule,
  EditorialReveal,
  KineticHeritageRibbon,
  ParallaxFrame,
} from './guest/ScrollChoreography';
import {
  AnimatedMetric,
  AurestaCurtainReveal,
  CandlelightMotes,
  CornerFiligree,
  GoldTiltCard,
  MagneticWrap,
  SpotlightSurface,
} from './guest/LuxuryEffects';

interface GuestPortalProps {
  onSwitchToOS: () => void;
}

const HERO_SCENES = [
  {
    id: 'facade',
    index: '01',
    label: 'Court',
    image: HOTEL_IMAGES.hero,
    alt: 'Hotel Auresta & Banquet Hall illuminated twilight facade and reflecting court in Agartala',
    caption:
      'Sanctuary teak-and-travertine suites, Agartala’s grand chandelier ballroom, and royal Tripuri cuisine—crafted with quiet five-star poise.',
    ctaLabel: 'Explore Residences',
    href: '#suites',
  },
  {
    id: 'ballroom',
    index: '02',
    label: 'Ballroom',
    image: HOTEL_IMAGES.banquetHall,
    alt: 'The Grand Banquet Hall at Hotel Auresta illuminated with crystal chandeliers',
    caption:
      '8,400 sq. ft. column-free royal ballroom crowned with hand-cut crystal chandeliers—designed for up to 700 guests in Agartala.',
    ctaLabel: 'Configure Banquet',
    href: '#banquet',
  },
  {
    id: 'maharaja',
    index: '03',
    label: 'Maharaja',
    image: HOTEL_IMAGES.royalMaharaja,
    alt: 'Royal Maharaja Presidential Suite with carved teak four-poster bed at dusk',
    caption:
      'Our 980 sq. ft. flagship presidential residence with private six-seater dining salon, dusk terrace, and round-the-clock butler service.',
    ctaLabel: 'Inspect Suite',
    href: '#suites',
  },
  {
    id: 'lounge',
    index: '04',
    label: 'Lounge',
    image: HOTEL_IMAGES.brassLounge,
    alt: 'The Onyx and Brass Lounge evening tea salon and bar at Hotel Auresta',
    caption:
      'Backlit honey onyx, candlelit velvet seating, and artisanal Tripura botanical infusions served late into the evening.',
    ctaLabel: 'Explore Dining',
    href: '#dining',
  },
] as const;

const HERITAGE_PILLARS = [
  { metric: '16', label: 'Curated Suites & Residences' },
  { metric: '8,400 sq. ft.', label: 'Column-Free Grand Ballroom' },
  { metric: '24 / 7', label: 'Royal Tripuri & Global Dining' },
  { metric: '0%', label: 'Direct Booking Commission' },
];

type SuiteExperienceTab = 'all' | 'under-5000' | 'club-butler';

const SUITE_TABS: { id: SuiteExperienceTab; label: string }[] = [
  { id: 'all', label: 'All Residences' },
  { id: 'under-5000', label: 'Under ₹5,000' },
  { id: 'club-butler', label: 'Club & Butler' },
];

export function GuestPortal({ onSwitchToOS }: GuestPortalProps) {
  const { state, openWhatsAppModal } = useAurestaStore();
  const { guestSession } = useSecurityStore();
  const [guestAuthOpen, setGuestAuthOpen] = useState(false);

  // Interactive Hero Cinema Scene state + Auto-Advance Reel + Scroll Parallax
  const [heroSceneIdx, setHeroSceneIdx] = useState(0);
  const [reelPlaying, setReelPlaying] = useState(true);
  const heroSectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });
  const heroParallaxY = useTransform(heroScrollProgress, [0, 1], ['0%', '18%']);
  const heroContentY = useTransform(heroScrollProgress, [0, 1], ['0%', '12%']);
  const heroContentOpacity = useTransform(heroScrollProgress, [0, 0.72], [1, 0.15]);

  useEffect(() => {
    if (!reelPlaying) return;
    const timer = window.setInterval(() => {
      setHeroSceneIdx((prev) => (prev + 1) % HERO_SCENES.length);
    }, 7500);
    return () => window.clearInterval(timer);
  }, [reelPlaying]);

  // Floating Booking Bar state
  const [checkIn, setCheckIn] = useState('2026-12-06');
  const [checkOut, setCheckOut] = useState('2026-12-08');
  const [adults, setAdults] = useState(2);
  const [childrenCount, setChildrenCount] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState<'all' | RoomCategoryId>('all');
  const [suiteTab, setSuiteTab] = useState<SuiteExperienceTab>('all');
  const [availabilityChecked, setAvailabilityChecked] = useState(false);

  // Selected suite for Booking Drawer, Quick-Inspect Modal, Side-by-Side Comparator & per-card photo switcher
  const [activeBookingCategory, setActiveBookingCategory] = useState<RoomCategory | null>(null);
  const [inspectCategory, setInspectCategory] = useState<RoomCategory | null>(null);
  const [compareIds, setCompareIds] = useState<RoomCategoryId[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [cardPhotoIndex, setCardPhotoIndex] = useState<Record<string, number>>({});

  const toggleCompare = (id: RoomCategoryId) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const comparedCategories = useMemo(
    () =>
      compareIds
        .map((id) => state.roomCategories.find((c) => c.id === id))
        .filter((c): c is RoomCategory => Boolean(c)),
    [compareIds, state.roomCategories]
  );

  const activeScene = HERO_SCENES[heroSceneIdx];
  const nights = useMemo(() => calculateNights(checkIn, checkOut), [checkIn, checkOut]);

  const visibleCategories = useMemo(() => {
    let list =
      categoryFilter === 'all'
        ? state.roomCategories
        : state.roomCategories.filter((c) => c.id === categoryFilter);

    if (suiteTab === 'under-5000') {
      list = list.filter((c) => c.tariff < 5000);
    } else if (suiteTab === 'club-butler') {
      list = list.filter((c) => c.id === 'auresta-club' || c.id === 'royal-maharaja');
    }
    return list;
  }, [categoryFilter, suiteTab, state.roomCategories]);

  const showFullSpreadLayout = categoryFilter === 'all' && suiteTab === 'all';

  const trioCategories = useMemo(
    () =>
      showFullSpreadLayout
        ? visibleCategories.filter((c) => c.id !== 'royal-maharaja')
        : visibleCategories.length > 1
          ? visibleCategories
          : [],
    [showFullSpreadLayout, visibleCategories]
  );

  const flagshipCategory = useMemo(
    () =>
      showFullSpreadLayout
        ? visibleCategories.find((c) => c.id === 'royal-maharaja') ?? null
        : visibleCategories.length === 1
          ? visibleCategories[0]
          : null,
    [showFullSpreadLayout, visibleCategories]
  );

  const totalAvailableRooms = useMemo(
    () => state.rooms.filter((r) => r.status === 'vacant_clean').length,
    [state.rooms]
  );

  const readyRoomsForInspect = useMemo(
    () =>
      inspectCategory
        ? state.rooms.filter(
            (r) => r.categoryId === inspectCategory.id && r.status === 'vacant_clean'
          )
        : [],
    [inspectCategory, state.rooms]
  );

  const handleCheckAvailability = (e: React.FormEvent) => {
    e.preventDefault();
    setSuiteTab('all');
    setAvailabilityChecked(true);
    const el = document.getElementById('suites');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main className="min-h-screen bg-[#F6F2EA] text-[#171513]">
      {/* Theatrical Once-Per-Session Architectural Crest Curtain Reveal */}
      <AurestaCurtainReveal />

      {/* A. INTERACTIVE CINEMATIC HERO WITH 4-SCENE REEL & SCROLL PARALLAX */}
      <section
        ref={heroSectionRef}
        className="relative min-h-[94vh] flex flex-col justify-end bg-[#08080A] text-[#F6F2EA] overflow-hidden pt-28 pb-10"
      >
        {/* Crossfading Architectural Scene Backdrop with Weighted Scroll Parallax */}
        <motion.div
          style={{ y: heroParallaxY }}
          className="absolute inset-0 overflow-hidden will-change-transform"
        >
          <AnimatePresence mode="sync">
            <motion.div
              key={activeScene.id}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <ImageWithFallback
                src={activeScene.image}
                alt={activeScene.alt}
                className="w-full h-full object-cover object-center hero-cinematic"
              />
            </motion.div>
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-[#08080A] via-[#08080A]/32 to-[#08080A]/58" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#08080A]/75 via-transparent to-[#08080A]/40" />
        </motion.div>

        {/* Whisper-Quiet Ambient Golden Candlelight Motes */}
        <CandlelightMotes className="z-[2] opacity-85" />

        {/* Subtle Architectural Monograph Hairline Frame with Brass Corner Filigree */}
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute inset-x-8 top-20 bottom-6 border border-[#C8A24A]/20 z-[3]"
        >
          <CornerFiligree colorClass="border-[#E6CA7E]/55" />
        </div>

        {/* Editorial Bottom Split Title + Interactive Scene Selector */}
        <motion.div
          style={{ y: heroContentY, opacity: heroContentOpacity }}
          className="relative z-10 max-w-7xl mx-auto w-full px-6 lg:px-14 mb-9 will-change-transform"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7"
            >
              <div className="flex items-center gap-4 mb-6">
                <AurestaCrest className="w-9 h-12 shrink-0" />
                <div
                  className="h-8 w-px bg-gradient-to-b from-transparent via-[#C8A24A]/70 to-transparent"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-ceremonial text-[11px] uppercase tracking-[0.28em] text-[#E6CA7E]">
                    Agartala Flagship · Tripura
                  </p>
                  <p className="text-xs text-[#F6F2EA]/75 mt-0.5 tabular-nums">
                    Live Availability · {totalAvailableRooms} Suites Tonight · Instant Confirmation
                  </p>
                </div>
              </div>

              <h1
                className="font-serif text-[#F6F2EA] font-medium leading-[0.96] text-balance tracking-[-0.01em]"
                style={{ fontSize: 'clamp(3.35rem, 6.2vw, 5.6rem)' }}
              >
                Timeless Comfort,
                <span className="italic font-normal text-gold-gradient block mt-1 tracking-[0.005em]">
                  Endless Hospitality
                </span>
              </h1>
            </motion.div>

            {/* Interactive Scene Story & Reel Selector */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 lg:border-t lg:border-[#C8A24A]/35 lg:pt-5 space-y-5"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeScene.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-3"
                >
                  <p className="text-sm text-[#F6F2EA]/85 leading-relaxed min-h-[44px]">
                    {activeScene.caption}
                  </p>
                  <a
                    href={activeScene.href}
                    className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E] hover:text-[#F6F2EA] transition-colors"
                  >
                    {activeScene.ctaLabel}
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  </a>
                </motion.div>
              </AnimatePresence>

              {/* Interactive 4-Scene Cinema Switcher with Auto-Reel Progress Filament */}
              <div className="pt-3 border-t border-white/12 space-y-2">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#F6F2EA]/50">
                  <span>Property Chapters</span>
                  <button
                    type="button"
                    onClick={() => setReelPlaying((p) => !p)}
                    aria-label={reelPlaying ? 'Pause atmosphere reel' : 'Play atmosphere reel'}
                    className="inline-flex items-center gap-1.5 text-[#E6CA7E] hover:text-[#F6F2EA] transition-colors cursor-pointer"
                  >
                    {reelPlaying ? (
                      <>
                        <Pause className="w-2.5 h-2.5" />
                        Auto Reel
                      </>
                    ) : (
                      <>
                        <Play className="w-2.5 h-2.5" />
                        Paused
                      </>
                    )}
                  </button>
                </div>

                <div
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                  role="tablist"
                  aria-label="Property Atmosphere Scenes"
                >
                  {HERO_SCENES.map((scene, idx) => {
                    const active = idx === heroSceneIdx;
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setHeroSceneIdx(idx);
                          setReelPlaying(false);
                        }}
                        className={`relative overflow-hidden text-left px-2.5 py-2 border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#08080A]/82 border-[#C8A24A] text-[#F6F2EA]'
                            : 'bg-[#08080A]/35 border-white/10 text-[#F6F2EA]/60 hover:border-white/30 hover:text-[#F6F2EA]'
                        }`}
                      >
                        <span className="font-serif italic text-xs text-[#E6CA7E] block">
                          {scene.index}
                        </span>
                        <span className="text-[10px] uppercase tracking-[0.12em] block truncate mt-0.5">
                          {scene.label}
                        </span>
                        {active && reelPlaying && (
                          <motion.span
                            key={`progress-${heroSceneIdx}`}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 7.5, ease: 'linear' }}
                            className="origin-left absolute bottom-0 inset-x-0 h-[2px] bg-[#E6CA7E]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Sculptural Glassmorphic Booking Console */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 max-w-7xl mx-auto w-full px-6 lg:px-14"
        >
          <form
            onSubmit={handleCheckAvailability}
            className="bg-[#0B0B0D]/86 backdrop-blur-xl border border-[#C8A24A]/30 border-t-[#C8A24A]/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 divide-y sm:divide-y-0 lg:divide-x divide-white/10 shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
          >
            <div className="lg:col-span-2 px-5 py-4 hover:bg-white/[0.02] transition-colors">
              <label
                htmlFor="hero-checkin"
                className="block text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E] mb-1.5"
              >
                Check-in
              </label>
              <input
                id="hero-checkin"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full bg-transparent text-sm text-[#F6F2EA] tabular-nums [color-scheme:dark] focus:outline-none"
              />
            </div>

            <div className="lg:col-span-2 px-5 py-4 hover:bg-white/[0.02] transition-colors">
              <label
                htmlFor="hero-checkout"
                className="block text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E] mb-1.5"
              >
                Check-out
              </label>
              <input
                id="hero-checkout"
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full bg-transparent text-sm text-[#F6F2EA] tabular-nums [color-scheme:dark] focus:outline-none"
              />
            </div>

            <div className="lg:col-span-2 px-5 py-4 hover:bg-white/[0.02] transition-colors">
              <label
                htmlFor="hero-guests"
                className="block text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E] mb-1.5"
              >
                Guests
              </label>
              <select
                id="hero-guests"
                value={`${adults}-${childrenCount}`}
                onChange={(e) => {
                  const [a, c] = e.target.value.split('-').map(Number);
                  setAdults(a);
                  setChildrenCount(c);
                }}
                className="w-full bg-[#0B0B0D] text-sm text-[#F6F2EA] focus:outline-none cursor-pointer"
              >
                <option value="1-0">1 Adult</option>
                <option value="2-0">2 Adults</option>
                <option value="2-1">2 Adults, 1 Child</option>
                <option value="3-0">3 Adults</option>
                <option value="4-2">4 Adults, 2 Children</option>
              </select>
            </div>

            <div className="lg:col-span-3 px-5 py-4 hover:bg-white/[0.02] transition-colors">
              <label
                htmlFor="hero-category"
                className="block text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E] mb-1.5"
              >
                Suite Selection · {nights} Night{nights > 1 ? 's' : ''}
              </label>
              <select
                id="hero-category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | RoomCategoryId)}
                className="w-full bg-[#0B0B0D] text-sm text-[#F6F2EA] focus:outline-none cursor-pointer"
              >
                <option value="all">All Suites ({totalAvailableRooms} Available)</option>
                {state.roomCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({getAvailableCountByCategory(state.rooms, cat.id)} Left)
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3 flex">
              <button
                type="submit"
                className="btn-luxury-gold w-full h-full min-h-[60px] px-6 text-xs font-semibold uppercase tracking-[0.2em] whitespace-nowrap"
              >
                Check Live Availability
              </button>
            </div>
          </form>
        </motion.div>
      </section>

      {/* ARCHITECTURAL HERITAGE METRICS STRIP */}
      <section className="bg-[#11100E] text-[#F6F2EA] border-y border-[#C8A24A]/20">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-white/10">
          {HERITAGE_PILLARS.map((pillar, idx) => (
            <EditorialReveal
              key={pillar.label}
              delay={idx * 0.08}
              yOffset={18}
              className="py-7 lg:px-8 first:lg:pl-0 last:lg:pr-0"
            >
              <p className="font-serif text-3xl sm:text-4xl text-gold-gradient tabular-nums font-medium">
                {idx === 0 ? (
                  <AnimatedMetric value={state.rooms.length} />
                ) : idx === 1 ? (
                  <AnimatedMetric value={8400} suffix=" sq. ft." />
                ) : idx === 3 ? (
                  <AnimatedMetric value={0} suffix="%" />
                ) : (
                  pillar.metric
                )}
              </p>
              <p className="font-ceremonial text-[10px] uppercase tracking-[0.2em] text-[#F6F2EA]/65 mt-1.5">
                {pillar.label}
              </p>
            </EditorialReveal>
          ))}
        </div>
      </section>

      {/* B. ROOMS & SUITES — INTERACTIVE EXPLORER + ROYAL MAHARAJA FLAGSHIP SPREAD */}
      <section id="suites" className="py-24 lg:py-28 bg-ivory-architectural">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <EditorialReveal className="mb-14">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-7">
              <div>
                <p className="font-ceremonial text-[11px] uppercase tracking-[0.28em] text-[#9B782E] mb-2.5">
                  01 · Accommodations
                </p>
                <h2 className="font-serif text-4xl sm:text-5xl lg:text-[54px] text-[#171513] font-medium leading-[1.02]">
                  Private Rooms &amp; <span className="italic font-normal text-[#8C6A23]">Heritage Suites</span>
                </h2>
              </div>

            {/* Interactive Animated Suite Filter Tabs */}
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-2" role="tablist" aria-label="Filter Suites">
                {SUITE_TABS.map((tab) => {
                  const active = suiteTab === tab.id && categoryFilter === 'all';
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setCategoryFilter('all');
                        setSuiteTab(tab.id);
                      }}
                      className={`relative pb-2 text-xs uppercase tracking-[0.15em] transition-colors whitespace-nowrap ${
                        active ? 'text-[#171513] font-semibold' : 'text-[#656057] hover:text-[#171513]'
                      }`}
                    >
                      {tab.label}
                      {active && (
                        <motion.span
                          layoutId="suite-filter-line"
                          className="absolute bottom-0 inset-x-0 h-[2px] bg-[#9B782E]"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <span className="font-mono text-xs text-[#656057] tabular-nums hidden sm:inline">
                {checkIn} → {checkOut} ({nights}N)
              </span>

              {(availabilityChecked || categoryFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('all');
                    setSuiteTab('all');
                    setAvailabilityChecked(false);
                  }}
                  className="text-xs text-[#9B782E] font-medium underline underline-offset-4 hover:text-[#171513]"
                >
                  Reset
                </button>
              )}
            </div>
            </div>
            <ArchitecturalRule tone="light" />
          </EditorialReveal>

          {/* Curated Gallery Trio (or filtered multi-card row) */}
          {trioCategories.length > 0 && (
            <div
              className={`grid grid-cols-1 ${
                trioCategories.length === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'
              } gap-x-8 gap-y-14 mb-20`}
            >
              {trioCategories.map((cat, index) => {
                const availableCount = getAvailableCountByCategory(state.rooms, cat.id);
                const gstRate = getRoomGstRate(cat.tariff);
                const photoIdx = cardPhotoIndex[cat.id] ?? 0;

                return (
                  <motion.article
                    key={cat.id}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.45, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
                    className="group flex flex-col"
                  >
                    <div className="flex items-baseline justify-between mb-3 text-xs">
                      <span className="font-serif italic text-lg text-[#9B782E]">
                        0{index + 1}
                      </span>
                      <span
                        data-testid={`availability-${cat.id}`}
                        className={`tabular-nums font-medium ${
                          availableCount > 0 ? 'text-emerald-800' : 'text-red-800'
                        }`}
                      >
                        {availableCount > 0 ? `${availableCount} Left Tonight` : 'Sold Out'}
                      </span>
                    </div>

                    {/* Interactive Architectural Suite Frame with 3D Specular Tilt */}
                    <GoldTiltCard maxTilt={3.5} className="mb-5">
                      <div className="relative aspect-[4/3] bg-[#121215] overflow-hidden shadow-[0_14px_34px_rgba(23,21,19,0.12)]">
                        <ImageWithFallback
                          src={cat.images[photoIdx]}
                          alt={`${cat.name} interior at Hotel Auresta Agartala`}
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-2.5 border border-[#E6CA7E]/0 group-hover:border-[#E6CA7E]/55 transition-colors duration-500"
                        />

                        {/* Quick-Inspect Dossier & Side-by-Side Compare Triggers */}
                        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 z-10">
                          <button
                            type="button"
                            onClick={() => setInspectCategory(cat)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#08080A]/85 backdrop-blur-sm border border-[#C8A24A]/45 text-[10px] uppercase tracking-[0.16em] text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#08080A] transition-colors cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            Tour Suite
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompare(cat.id)}
                            aria-pressed={compareIds.includes(cat.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 backdrop-blur-sm border text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                              compareIds.includes(cat.id)
                                ? 'bg-[#E6CA7E] border-[#E6CA7E] text-[#08080A] font-semibold'
                                : 'bg-[#08080A]/78 border-white/20 text-[#F6F2EA]/85 hover:border-[#C8A24A] hover:text-[#E6CA7E]'
                            }`}
                          >
                            <Scale className="w-3 h-3" />
                            {compareIds.includes(cat.id) ? 'Added' : 'Compare'}
                          </button>
                        </div>

                        <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-[#08080A]/80 backdrop-blur-sm px-2 py-1 border border-white/10 z-10">
                          {cat.images.map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setCardPhotoIndex((prev) => ({ ...prev, [cat.id]: i }))}
                              aria-label={`View photo ${i + 1} of ${cat.name}`}
                              className={`px-1.5 py-0.5 text-[10px] font-mono transition-colors ${
                                photoIdx === i
                                  ? 'text-[#E6CA7E] font-semibold'
                                  : 'text-[#F6F2EA]/55 hover:text-[#F6F2EA]'
                              }`}
                            >
                              0{i + 1}
                            </button>
                          ))}
                        </div>
                      </div>
                    </GoldTiltCard>

                    <p className="text-xs text-[#656057] tabular-nums">
                      {cat.sizeSqFt} sq. ft. · {cat.view}
                    </p>
                    <h3 className="font-serif text-[28px] leading-tight text-[#171513] font-normal mt-1.5">
                      {cat.name}
                    </h3>
                    <p className="text-sm text-[#656057] mt-2 leading-relaxed flex-1">
                      {cat.tagline}. {cat.amenities.slice(0, 2).join(' · ')}.
                    </p>

                    <div className="mt-6 pt-5 border-t border-[#171513]/12 flex items-end justify-between gap-4">
                      <div>
                        <p className="font-serif text-[28px] text-[#171513] tabular-nums leading-none">
                          {formatINR(cat.tariff)}
                        </p>
                        <p className="text-[11px] text-[#656057] mt-1 tabular-nums">
                          per night · +{gstRate}% GST
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={availableCount === 0}
                        onClick={() => setActiveBookingCategory(cat)}
                        className="btn-luxury-obsidian inline-flex items-center gap-2 px-5 py-3 disabled:opacity-40 text-[11px] font-semibold uppercase tracking-[0.18em] whitespace-nowrap"
                      >
                        {availableCount > 0 ? 'Reserve Suite' : 'Waitlist'}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}

          {/* Full-Width Obsidian & Gold Signature Feature Spread (Royal Maharaja Suite or Single Filter) */}
          {flagshipCategory && (() => {
            const cat = flagshipCategory;
            const availableCount = getAvailableCountByCategory(state.rooms, cat.id);
            const gstRate = getRoomGstRate(cat.tariff);
            const photoIdx = cardPhotoIndex[cat.id] ?? 0;

            return (
              <motion.article
                key={cat.id}
                layout
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                <SpotlightSurface className="bg-obsidian-ambient text-[#F6F2EA] border border-[#C8A24A]/40 brass-frame-glow grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-[0_30px_80px_rgba(10,10,12,0.22)]">
                {/* 7-col Dramatic Photography with Continuous Scroll Parallax */}
                <div className="lg:col-span-7 relative min-h-[340px] lg:min-h-[500px] overflow-hidden group">
                  <ParallaxFrame intensity={7} className="w-full h-full min-h-[340px] lg:min-h-[500px]">
                    <ImageWithFallback
                      src={cat.images[photoIdx]}
                      alt={`${cat.name} interior at Hotel Auresta Agartala`}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  </ParallaxFrame>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#08080A]/65 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-[#08080A]/55 pointer-events-none" />
                  <CornerFiligree colorClass="border-[#E6CA7E]/55" />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-4 border border-[#E6CA7E]/22"
                  />

                  <div className="absolute bottom-6 left-6 flex flex-wrap items-center gap-2.5 z-20">
                    <button
                      type="button"
                      onClick={() => setInspectCategory(cat)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#08080A]/85 backdrop-blur-sm border border-[#C8A24A]/45 text-[11px] uppercase tracking-[0.16em] text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#08080A] transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Interactive Suite Tour
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleCompare(cat.id)}
                      aria-pressed={compareIds.includes(cat.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 backdrop-blur-sm border text-[11px] uppercase tracking-[0.15em] transition-colors cursor-pointer ${
                        compareIds.includes(cat.id)
                          ? 'bg-[#E6CA7E] border-[#E6CA7E] text-[#08080A] font-semibold'
                          : 'bg-[#08080A]/80 border-white/20 text-[#F6F2EA]/90 hover:border-[#C8A24A] hover:text-[#E6CA7E]'
                      }`}
                    >
                      <Scale className="w-3.5 h-3.5" />
                      {compareIds.includes(cat.id) ? 'Comparing' : 'Compare'}
                    </button>

                    <div className="flex items-center gap-1 bg-[#08080A]/80 backdrop-blur-sm px-2.5 py-1.5 border border-white/15">
                      {cat.images.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setCardPhotoIndex((prev) => ({ ...prev, [cat.id]: i }))}
                          aria-label={`View photo ${i + 1} of ${cat.name}`}
                          className={`px-1.5 py-0.5 text-[11px] font-mono transition-colors ${
                            photoIdx === i
                              ? 'text-[#E6CA7E] font-semibold'
                              : 'text-[#F6F2EA]/50 hover:text-[#F6F2EA]'
                          }`}
                        >
                          0{i + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 5-col Tailored Presidential Specification */}
                <div className="lg:col-span-5 p-8 sm:p-10 lg:p-12 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <p className="text-[11px] uppercase tracking-[0.24em] text-[#E6CA7E]">
                        {cat.id === 'royal-maharaja'
                          ? '04 · Presidential Residence'
                          : 'Selected Residence'}
                      </p>
                      <span
                        data-testid={`availability-${cat.id}`}
                        className={`text-xs font-medium tabular-nums ${
                          availableCount > 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {availableCount > 0 ? `${availableCount} Left Tonight` : 'Sold Out'}
                      </span>
                    </div>

                    <h3 className="font-serif text-3xl sm:text-4xl text-[#F6F2EA] font-normal leading-tight">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-[#C8A24A] mt-2 tabular-nums">
                      {cat.sizeSqFt} sq. ft. · {cat.view} · Up to {cat.maxAdults} Guests
                    </p>

                    <p className="text-sm text-[#F6F2EA]/72 mt-5 leading-relaxed">
                      {cat.description}
                    </p>

                    <div className="mt-7 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {cat.amenities.map((amenity) => (
                        <div
                          key={amenity}
                          className="flex items-start gap-2 text-xs text-[#F6F2EA]/80"
                        >
                          <Check className="w-3.5 h-3.5 text-[#C8A24A] shrink-0 mt-0.5" />
                          <span>{amenity}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-[#C8A24A]/25 flex flex-wrap items-end justify-between gap-5">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#F6F2EA]/50 mb-1">
                        Direct Nightly Tariff
                      </p>
                      <p className="font-serif text-4xl text-gold-gradient tabular-nums leading-none">
                        {formatINR(cat.tariff)}
                      </p>
                      <p className="text-[11px] text-[#F6F2EA]/50 mt-1 tabular-nums">
                        +{gstRate}% Indian GST · Instant Suite Lock
                      </p>
                    </div>

                    <MagneticWrap strength={5}>
                      <button
                        type="button"
                        disabled={availableCount === 0}
                        onClick={() => setActiveBookingCategory(cat)}
                        className="btn-luxury-gold inline-flex items-center gap-2.5 px-6 py-3.5 disabled:opacity-40 text-xs font-semibold uppercase tracking-[0.18em] whitespace-nowrap shadow-[0_10px_30px_rgba(200,162,74,0.25)]"
                      >
                        {availableCount > 0 ? 'Reserve Suite' : 'Waitlist'}
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </MagneticWrap>
                  </div>
                </div>
                </SpotlightSurface>
              </motion.article>
            );
          })()}
        </div>
      </section>

      {/* SCROLL-COUPLED KINETIC HERITAGE RIBBON */}
      <KineticHeritageRibbon variant="obsidian" />

      {/* C. THE GRAND BANQUET HALL & INTERACTIVE FLOORPLAN CONFIGURATOR */}
      <BanquetConfigurator />

      {/* D. FINE DINING, BRASS LOUNGE, GALLERY & LOCATION FOOTER */}
      <FineDiningAndGallery
        onSwitchToOS={onSwitchToOS}
        onOpenGuestAuth={() => setGuestAuthOpen(true)}
      />

      {/* INTERACTIVE SUITE DOSSIER MODAL */}
      <SuiteInspectModal
        category={inspectCategory}
        readyRooms={readyRoomsForInspect}
        onClose={() => setInspectCategory(null)}
        onReserve={(cat) => setActiveBookingCategory(cat)}
      />

      {/* INTERACTIVE SIDE-BY-SIDE SUITE COMPARISON LEDGER */}
      {compareOpen && (
        <SuiteCompareModal
          categories={comparedCategories}
          rooms={state.rooms}
          nights={nights}
          checkIn={checkIn}
          checkOut={checkOut}
          onRemove={(id) => {
            setCompareIds((prev) => {
              const next = prev.filter((item) => item !== id);
              if (next.length === 0) setCompareOpen(false);
              return next;
            });
          }}
          onClose={() => setCompareOpen(false)}
          onInspect={(cat) => setInspectCategory(cat)}
          onReserve={(cat) => setActiveBookingCategory(cat)}
        />
      )}

      {/* FLOATING SUITE COMPARISON BAR */}
      <AnimatePresence>
        {compareIds.length > 0 && !compareOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-20 left-5 z-40 max-w-[calc(100vw-40px)] bg-[#08080A]/95 backdrop-blur-xl border border-[#C8A24A]/55 px-4 py-3 shadow-[0_18px_45px_rgba(0,0,0,0.65)] flex flex-wrap items-center gap-3 text-[#F6F2EA]"
          >
            <div className="flex items-center gap-2 text-xs">
              <Scale className="w-4 h-4 text-[#E6CA7E] shrink-0" />
              <span className="font-mono text-[#E6CA7E] tabular-nums">{compareIds.length}/3</span>
              <span className="hidden sm:inline text-[#F6F2EA]/80 truncate max-w-[260px]">
                {comparedCategories.map((c) => c.name).join(' · ')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="btn-luxury-gold px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap cursor-pointer"
            >
              Compare Side-by-Side
            </button>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              aria-label="Clear suite comparison"
              className="p-1 text-[#F6F2EA]/55 hover:text-[#E6CA7E] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* BOOKING SLIDE-OVER DRAWER */}
      <BookingDrawer
        category={activeBookingCategory}
        checkIn={checkIn}
        checkOut={checkOut}
        adults={adults}
        childrenCount={childrenCount}
        onClose={() => setActiveBookingCategory(null)}
        onSwitchToOS={onSwitchToOS}
      />

      {/* GUEST PORTAL AUTHENTICATION & MY STAY DOSSIER MODAL */}
      <GuestAuthModal open={guestAuthOpen} onClose={() => setGuestAuthOpen(false)} />

      {/* COMPACT FLOATING CONCIERGE & GUEST SIGN-IN DOCK */}
      <div className="fixed bottom-5 left-5 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={() =>
            openWhatsAppModal({
              title: '24/7 WhatsApp Concierge',
              recipientName: 'Hotel Auresta Front Desk',
              recipientPhone: state.whatsappConfig.receptionPhone,
              triggerType: 'Direct Concierge Chat',
              message:
                'Namaste Hotel Auresta Agartala, I am visiting your website and would like instant assistance with a booking.',
            })
          }
          aria-label="Open WhatsApp Concierge"
          className="glass-hover-btn group inline-flex items-center gap-2 px-3.5 py-3 bg-[#08080A]/92 backdrop-blur-md text-[#F6F2EA] border border-[#C8A24A]/55 shadow-[0_14px_35px_rgba(0,0,0,0.5)] hover:bg-[#C8A24A] hover:text-[#08080A] transition-colors text-[11px] font-semibold uppercase tracking-[0.16em]"
        >
          <MessageCircle className="w-4 h-4 text-[#E6CA7E] group-hover:text-[#08080A] transition-colors" />
          <span className="hidden sm:inline">Concierge</span>
        </button>

        <button
          type="button"
          data-testid="guest-portal-signin-btn"
          onClick={() => setGuestAuthOpen(true)}
          aria-label="Open Guest Sign-In and My Stay"
          className="glass-hover-btn inline-flex items-center gap-2 px-3.5 py-3 bg-[#08080A]/92 backdrop-blur-md text-[#E6CA7E] border border-white/20 hover:border-[#C8A24A] shadow-[0_14px_35px_rgba(0,0,0,0.5)] transition-colors text-[11px] font-semibold uppercase tracking-[0.16em]"
        >
          <UserCheck className="w-4 h-4 text-[#E6CA7E]" />
          <span>{guestSession ? `Room ${guestSession.roomNumber || 'VIP'}` : 'My Stay'}</span>
        </button>
      </div>
    </main>
  );
}

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  MessageCircle,
  Minus,
  Plus,
  Users,
} from 'lucide-react';
import {
  BanquetEventType,
  BanquetLayoutId,
  BanquetSlot,
  CateringTierId,
  DecorTierId,
} from '../../types/hotel';
import { HOTEL_IMAGES } from '../../data/seedData';
import { useAurestaStore } from '../../store/useAurestaStore';
import {
  BANQUET_LAYOUTS,
  CATERING_TIERS,
  DECOR_TIERS,
  calculateBanquetEstimate,
  checkBanquetConflict,
  formatBanquetWhatsAppMessage,
  formatINR,
} from '../../utils/hotelLogic';
import { ImageWithFallback } from '../AurestaLogo';
import { BanquetBlueprint } from './BanquetBlueprint';
import {
  ArchitecturalRule,
  EditorialReveal,
  ParallaxFrame,
} from './ScrollChoreography';
import { AnimatedMetric, MagneticWrap } from './LuxuryEffects';

const EVENT_TYPES: { id: BanquetEventType; subtitle: string }[] = [
  { id: 'Royal Wedding', subtitle: 'Mandap, pheras & grand banquet dinner' },
  { id: 'Reception', subtitle: 'Evening gala & chandelier cocktail salon' },
  { id: 'Corporate Conference', subtitle: 'Keynote stage, AV & executive luncheon' },
  { id: 'Private Gala', subtitle: 'Milestone anniversaries & private feasts' },
];

const SLOT_OPTIONS: { id: BanquetSlot; hours: string; baseTariff: number }[] = [
  { id: 'Morning', hours: '8:00 AM – 3:00 PM', baseTariff: 85000 },
  { id: 'Evening', hours: '5:00 PM – 11:30 PM', baseTariff: 105000 },
  { id: 'Full Day', hours: '8:00 AM – 11:30 PM', baseTariff: 165000 },
];

const BALLROOM_SPECS = [
  { num: 8400, suffix: ' sq. ft.', label: 'Column-Free Floor' },
  { num: 26, suffix: ' ft.', label: 'Coffered Crystal Ceiling' },
  { num: 700, suffix: ' Guests', label: 'Grand Reception Capacity' },
  { num: 2, suffix: ' Private Suites', label: 'Bridal & VIP Green Rooms' },
];

const CATERING_NOTES: Record<CateringTierId, string> = {
  royal_veg: '3 welcome infusions · 4 starters · 6 royal mains · live chaat & mithai bar',
  heritage_nonveg: 'Smoked Bhetki, Kosha Mangsho & live Mughlai counters · full veg wing included',
  maharaja_grand: '9 live culinary ateliers, artisanal patisserie & bespoke butler-passed hors d’oeuvres',
};

const DECOR_NOTES: Record<DecorTierId, string> = {
  classic_floral: 'Ivory linen drapery, fresh marigold & rajnigandha arrangements, brass diyas',
  imperial_chandelier: 'Warm crystal chandelier dimming, tapered beeswax candles & custom stage backdrop',
  royal_mandap: 'Bespoke architectural floral mandap, acoustic lighting rig & grand foyer corridor',
};

function buildUpcomingCalendarStrip(baseDateStr: string, daysCount = 8) {
  const base = new Date(`${baseDateStr}T00:00:00`);
  const validBase = Number.isNaN(base.getTime()) ? new Date('2026-12-06T00:00:00') : base;
  const list: { iso: string; dayShort: string; dayNum: string; monthShort: string }[] = [];
  for (let i = 0; i < daysCount; i++) {
    const d = new Date(validBase);
    d.setDate(validBase.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    list.push({
      iso,
      dayShort: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      dayNum: String(d.getDate()).padStart(2, '0'),
      monthShort: d.toLocaleDateString('en-IN', { month: 'short' }),
    });
  }
  return list;
}

export function BanquetConfigurator() {
  const { state, createBanquetEvent, openWhatsAppModal } = useAurestaStore();

  const [eventType, setEventType] = useState<BanquetEventType>('Royal Wedding');
  const [layoutId, setLayoutId] = useState<BanquetLayoutId>('cluster');
  const [guestCount, setGuestCount] = useState<number>(300);
  const [date, setDate] = useState<string>('2026-12-14');
  const [slot, setSlot] = useState<BanquetSlot>('Evening');
  const [cateringTier, setCateringTier] = useState<CateringTierId>('heritage_nonveg');
  const [decorTier, setDecorTier] = useState<DecorTierId>('imperial_chandelier');
  const [showFloorplan, setShowFloorplan] = useState<boolean>(false);

  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const selectedLayout = BANQUET_LAYOUTS[layoutId];

  const calendarStrip = useMemo(
    () => buildUpcomingCalendarStrip('2026-12-08', 8),
    []
  );

  const conflict = useMemo(
    () => checkBanquetConflict(state.banquetEvents, date, slot),
    [state.banquetEvents, date, slot]
  );

  const clampedGuestCount = Math.min(guestCount, selectedLayout.capacity);

  const estimate = useMemo(
    () =>
      calculateBanquetEstimate({
        eventType,
        slot,
        guestCount: clampedGuestCount,
        cateringTier,
        decorTier,
      }),
    [eventType, slot, clampedGuestCount, cateringTier, decorTier]
  );

  const suggestedHoldDeposit = Math.round(estimate.grandTotal * 0.25);

  const handleLayoutChange = (nextId: BanquetLayoutId) => {
    setLayoutId(nextId);
    const maxCap = BANQUET_LAYOUTS[nextId].capacity;
    if (guestCount > maxCap) {
      setGuestCount(maxCap);
    }
  };

  const adjustGuests = (delta: number) => {
    setGuestCount((prev) => Math.max(40, Math.min(selectedLayout.capacity, prev + delta)));
  };

  const handleDispatchInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (conflict) {
      setError(
        `${conflict.date} (${conflict.slot}) is already held by ${conflict.clientName}. Select an open date or alternate session.`
      );
      return;
    }
    if (clientName.trim().length < 2) {
      setError('Please enter your host family or organization name.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit WhatsApp contact number.');
      return;
    }

    const created = createBanquetEvent({
      clientName,
      phone,
      eventType,
      layoutId,
      date,
      slot,
      guestCount: clampedGuestCount,
      cateringTier,
      decorTier,
      status: 'Inquiry',
      notes: notes.trim() || undefined,
    });

    setSubmittedRef(created.referenceCode);

    const waMessage = formatBanquetWhatsAppMessage({
      clientName: created.clientName,
      eventType: created.eventType,
      date: created.date,
      slot: created.slot,
      layoutName: selectedLayout.name,
      guestCount: created.guestCount,
      cateringName: CATERING_TIERS[cateringTier].name,
      decorName: DECOR_TIERS[decorTier].name,
      grandTotal: created.totalContractValue,
      referenceCode: created.referenceCode,
    });

    openWhatsAppModal({
      title: 'Private Banquet Proposal & Date Hold',
      recipientName: 'Hotel Auresta Banquet Director',
      recipientPhone: state.whatsappConfig.ownerPhone,
      triggerType: 'High-Value Banquet Lead Alert',
      message: waMessage,
    });
  };

  const guestPresets = [100, 200, 300, 450, 650].filter((n) => n <= selectedLayout.capacity);

  return (
    <section
      id="banquet"
      data-testid="banquet-studio-section"
      className="bg-obsidian-ambient text-[#F6F2EA] py-24 lg:py-32 border-t border-[#C8A24A]/20"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {/* Refined Architectural Header */}
        <EditorialReveal className="mb-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6">
            <div>
              <p className="font-ceremonial text-[11px] uppercase tracking-[0.28em] text-[#E6CA7E] mb-2.5">
                02 · Private Events &amp; The Grand Ballroom
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl lg:text-[56px] text-[#F6F2EA] font-medium leading-[1.03] text-balance">
                Plan Your Celebration,{' '}
                <span className="italic font-normal text-gold-gradient">With Architectural Precision</span>
              </h2>
            </div>
            <p className="text-sm text-[#F6F2EA]/68 max-w-md leading-relaxed">
              Check real-time ballroom availability, choose your seating architecture and royal
              menu, and receive a transparent GST-compliant proposal locked directly to our banquet
              calendar.
            </p>
          </div>
          <ArchitecturalRule tone="dark" />
        </EditorialReveal>

        {/* Editorial Dual-Frame Architectural Showcase + Clean Spec Strip */}
        <EditorialReveal delay={0.06} className="mb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-8 relative overflow-hidden border border-white/12 bg-[#111114] min-h-[280px]">
              <ParallaxFrame intensity={6} className="w-full h-full aspect-[16/9]">
                <ImageWithFallback
                  src={HOTEL_IMAGES.banquetHall}
                  alt="The Grand Banquet Hall at Hotel Auresta with crystal chandeliers prepared for a wedding gala"
                  className="w-full h-full object-cover"
                />
              </ParallaxFrame>
              <div className="absolute inset-0 bg-gradient-to-t from-[#08080A]/80 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between gap-4 z-10">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6CA7E]">
                    Main Sanctuary Hall
                  </p>
                  <p className="font-serif text-2xl sm:text-3xl text-[#F6F2EA] mt-0.5">
                    The Auresta Grand Ballroom
                  </p>
                </div>
                <span className="hidden sm:inline text-xs font-mono text-[#F6F2EA]/75 tabular-nums">
                  120 ft × 70 ft · Pillar-Free
                </span>
              </div>
            </div>

            <div className="lg:col-span-4 relative overflow-hidden border border-white/12 bg-[#111114] min-h-[220px]">
              <ParallaxFrame intensity={5} className="w-full h-full">
                <ImageWithFallback
                  src={HOTEL_IMAGES.banquetAtelier}
                  alt="Bespoke ivory linen, hand-cut crystal glassware, and brushed brass banquet table setting"
                  className="w-full h-full object-cover"
                />
              </ParallaxFrame>
              <div className="absolute inset-0 bg-gradient-to-t from-[#08080A]/85 via-[#08080A]/15 to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-6 right-6 z-10">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                  Table Atelier
                </p>
                <p className="font-serif text-xl text-[#F6F2EA] mt-0.5 leading-snug">
                  Pressed ivory linen, cut crystal &amp; hammered brass service
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 border border-white/10 bg-[#0F0F12]/90 divide-y sm:divide-y-0 lg:divide-x divide-white/10">
            {BALLROOM_SPECS.map((spec) => (
              <div key={spec.label} className="glass-hover-panel px-6 py-4">
                <p className="font-serif text-2xl text-gold-gradient tabular-nums font-medium">
                  <AnimatedMetric value={spec.num} suffix={spec.suffix} />
                </p>
                <p className="text-[11px] text-[#F6F2EA]/60 mt-0.5">{spec.label}</p>
              </div>
            ))}
          </div>
        </EditorialReveal>

        {/* Clean 3-Step Booking Canvas (Left 7) + Sticky Private Event Proposal (Right 5) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-7 space-y-12">
            {/* STEP 01: DATE & LIVE SESSION AVAILABILITY */}
            <div className="space-y-5">
              <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                    Step 01 · Date &amp; Ballroom Session
                  </p>
                  <h3 className="font-serif text-2xl sm:text-3xl text-[#F6F2EA] mt-1 font-normal">
                    Check Live Availability
                  </h3>
                </div>
                <span className="text-xs text-[#F6F2EA]/50 hidden sm:inline">
                  Synced with Master Calendar
                </span>
              </div>

              {/* 8-Day Live Interactive Date Ribbon */}
              <div>
                <p className="text-xs text-[#F6F2EA]/55 mb-2.5">
                  Quick-select an upcoming date or pick any custom date below:
                </p>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {calendarStrip.map((day) => {
                    const booked = Boolean(checkBanquetConflict(state.banquetEvents, day.iso, slot));
                    const active = date === day.iso;
                    return (
                      <button
                        key={day.iso}
                        type="button"
                        onClick={() => setDate(day.iso)}
                        className={`glass-hover-btn py-2.5 px-1.5 border text-center transition-all ${
                          active
                            ? 'bg-gold-satin text-[#08080A] border-[#E6CA7E]'
                            : booked
                            ? 'bg-rose-950/25 border-rose-500/30 text-rose-200/75'
                            : 'bg-[#121215]/85 border-white/10 text-[#F6F2EA]/80 hover:border-[#C8A24A]/60'
                        }`}
                      >
                        <p className="text-[10px] uppercase opacity-75">{day.dayShort}</p>
                        <p className="font-mono text-sm font-semibold tabular-nums mt-0.5">
                          {day.dayNum}
                        </p>
                        <p className="text-[9px] uppercase tracking-wider opacity-70 mt-0.5">
                          {booked ? 'Held' : day.monthShort}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                <div className="sm:col-span-5">
                  <label
                    htmlFor="banquet-date"
                    className="block text-xs text-[#F6F2EA]/65 mb-2 flex items-center gap-1.5"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#E6CA7E]" />
                    Exact Event Date
                  </label>
                  <input
                    id="banquet-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-4 py-3 bg-[#121215] border border-white/15 text-sm text-[#F6F2EA] tabular-nums [color-scheme:dark] focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>

                <div className="sm:col-span-7">
                  <span className="block text-xs text-[#F6F2EA]/65 mb-2">
                    Select Ballroom Session
                  </span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {SLOT_OPTIONS.map((opt) => {
                      const active = slot === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSlot(opt.id)}
                          className={`glass-hover-btn px-3 py-2.5 border text-left transition-all ${
                            active
                              ? 'bg-[#1D1912] border-[#C8A24A] text-[#F6F2EA]'
                              : 'bg-[#121215]/80 border-white/12 text-[#F6F2EA]/75'
                          }`}
                        >
                          <p className="text-xs font-semibold whitespace-nowrap">{opt.id}</p>
                          <p className="font-mono text-[10px] text-[#E6CA7E] tabular-nums mt-0.5">
                            {formatINR(opt.baseTariff)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Clean Live Availability Confirmation Strip */}
              <div
                className={`flex items-center justify-between gap-3 text-xs px-4 py-3 border ${
                  conflict
                    ? 'bg-rose-950/30 border-rose-500/35 text-rose-200'
                    : 'bg-emerald-950/25 border-emerald-500/30 text-emerald-200'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {conflict ? (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  <span>
                    {conflict
                      ? `${date} (${slot}) is currently reserved by ${conflict.clientName}. Try an open date or alternate session.`
                      : `Open for reservation on ${date} · ${slot} (${
                          SLOT_OPTIONS.find((s) => s.id === slot)?.hours
                        }).`}
                  </span>
                </div>
              </div>
            </div>

            {/* STEP 02: OCCASION, SEATING ARCHITECTURE & ATTENDANCE */}
            <div className="space-y-6">
              <div className="border-b border-white/10 pb-3">
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                  Step 02 · Occasion &amp; Seating Architecture
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#F6F2EA] mt-1 font-normal">
                  Tailor Your Room &amp; Guest List
                </h3>
              </div>

              {/* Occasion Selector */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {EVENT_TYPES.map((item) => {
                  const active = eventType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setEventType(item.id)}
                      className={`glass-hover-panel text-left p-3.5 border transition-all ${
                        active
                          ? 'bg-[#1D1912] border-[#C8A24A] text-[#F6F2EA]'
                          : 'bg-[#121215]/75 border-white/10 text-[#F6F2EA]/75'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#F6F2EA]">{item.id}</p>
                      <p className="text-[11px] text-[#F6F2EA]/50 mt-1 leading-snug">
                        {item.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Seating Architecture Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(Object.keys(BANQUET_LAYOUTS) as BanquetLayoutId[]).map((id) => {
                  const layout = BANQUET_LAYOUTS[id];
                  const active = layoutId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleLayoutChange(id)}
                      className={`glass-hover-panel text-left p-4 border transition-all ${
                        active
                          ? 'bg-[#1D1912] border-[#C8A24A]'
                          : 'bg-[#121215]/75 border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#F6F2EA]">{layout.name}</p>
                        {active && <Check className="w-3.5 h-3.5 text-[#E6CA7E] shrink-0" />}
                      </div>
                      <p className="font-mono text-[11px] text-[#E6CA7E] mt-2 tabular-nums">
                        Up to {layout.capacity}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Precise Guest Attendance Control (Stepper + Presets + Brass Slider) */}
              <div className="glass-hover-panel p-5 bg-[#121215]/85 border border-white/12 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <label
                      htmlFor="banquet-guests"
                      className="text-xs text-[#F6F2EA]/65 flex items-center gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5 text-[#E6CA7E]" />
                      Expected Guest Attendance
                    </label>
                    <p className="text-[11px] text-[#F6F2EA]/45 mt-0.5 tabular-nums">
                      Selected layout supports 40 to {selectedLayout.capacity} guests comfortably
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => adjustGuests(-10)}
                      aria-label="Decrease guest count by 10"
                      className="glass-hover-btn p-2 bg-[#0A0A0C] border border-white/15 text-[#F6F2EA]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-serif text-3xl text-[#E6CA7E] tabular-nums min-w-[96px] text-center">
                      {clampedGuestCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustGuests(10)}
                      aria-label="Increase guest count by 10"
                      className="glass-hover-btn p-2 bg-[#0A0A0C] border border-white/15 text-[#F6F2EA]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  id="banquet-guests"
                  type="range"
                  min={40}
                  max={selectedLayout.capacity}
                  step={10}
                  value={clampedGuestCount}
                  onChange={(e) => setGuestCount(Number(e.target.value))}
                  className="w-full auresta-slider cursor-pointer"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {guestPresets.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setGuestCount(preset)}
                        className={`glass-hover-btn px-2.5 py-1 text-[11px] font-mono tabular-nums border ${
                          clampedGuestCount === preset
                            ? 'bg-[#C8A24A]/20 border-[#C8A24A] text-[#E6CA7E]'
                            : 'bg-[#0A0A0C] border-white/10 text-[#F6F2EA]/60'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    data-testid="toggle-floorplan-btn"
                    onClick={() => setShowFloorplan((prev) => !prev)}
                    className="glass-hover-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] border border-[#C8A24A]/40 text-[#E6CA7E] bg-[#0A0A0C]"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    {showFloorplan ? 'Hide Floorplan' : 'Inspect 1:250 Floorplan'}
                    {showFloorplan ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Collapsible Architectural Floorplan Blueprint (keeps studio clean & scannable) */}
              <AnimatePresence>
                {showFloorplan && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                  >
                    <BanquetBlueprint
                      layoutId={layoutId}
                      guestCount={clampedGuestCount}
                      decorTier={decorTier}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* STEP 03: CULINARY MENU & BALLROOM STYLING */}
            <div className="space-y-6">
              <div className="border-b border-white/10 pb-3">
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                  Step 03 · Royal Catering &amp; Ballroom Styling
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#F6F2EA] mt-1 font-normal">
                  Curate Cuisine &amp; Atmosphere
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#F6F2EA]/75">
                    Catering Menu <span className="text-[#F6F2EA]/40">· Per Guest Plate</span>
                  </p>
                  {(Object.keys(CATERING_TIERS) as CateringTierId[]).map((id) => {
                    const tier = CATERING_TIERS[id];
                    const active = cateringTier === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setCateringTier(id)}
                        className={`glass-hover-panel w-full text-left p-4 border transition-all ${
                          active
                            ? 'bg-[#1D1912] border-[#C8A24A]'
                            : 'bg-[#121215]/75 border-white/10'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-medium text-[#F6F2EA]">{tier.name}</span>
                          <span className="font-mono text-xs text-[#E6CA7E] tabular-nums shrink-0">
                            {formatINR(tier.perPlate)} / plate
                          </span>
                        </div>
                        <p className="text-[11px] text-[#F6F2EA]/55 mt-1.5 leading-relaxed">
                          {CATERING_NOTES[id]}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#F6F2EA]/75">
                    Decor &amp; Lighting Production <span className="text-[#F6F2EA]/40">· Flat Suite</span>
                  </p>
                  {(Object.keys(DECOR_TIERS) as DecorTierId[]).map((id) => {
                    const decor = DECOR_TIERS[id];
                    const active = decorTier === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setDecorTier(id)}
                        className={`glass-hover-panel w-full text-left p-4 border transition-all ${
                          active
                            ? 'bg-[#1D1912] border-[#C8A24A]'
                            : 'bg-[#121215]/75 border-white/10'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-medium text-[#F6F2EA]">{decor.name}</span>
                          <span className="font-mono text-xs text-[#E6CA7E] tabular-nums shrink-0">
                            {formatINR(decor.price)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#F6F2EA]/55 mt-1.5 leading-relaxed">
                          {DECOR_NOTES[id]}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT 5 COLS: STICKY GLASS PRIVATE EVENT PROPOSAL DOSSIER */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <form
              onSubmit={handleDispatchInquiry}
              noValidate
              className="glass-hover-panel bg-[#121215]/92 backdrop-blur-md border border-[#C8A24A]/35 border-t-2 border-t-[#C8A24A] p-7 sm:p-8 space-y-6 shadow-[0_24px_64px_rgba(0,0,0,0.58)]"
            >
              <div className="border-b border-white/10 pb-5">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6CA7E]">
                  Private Event Proposal · GST Ready
                </p>
                <div className="flex items-baseline justify-between gap-3 mt-1.5">
                  <h3 className="font-serif text-3xl text-[#F6F2EA] font-normal">{eventType}</h3>
                  <span className="font-mono text-xs text-[#E6CA7E] tabular-nums">{date}</span>
                </div>
                <p className="text-xs text-[#F6F2EA]/55 mt-1">
                  {slot} Session · {selectedLayout.name} · {clampedGuestCount} Guests
                </p>
              </div>

              {/* Clean Itemized Tariff Breakdown */}
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-[#F6F2EA]/80 pb-2.5 border-b border-dotted border-white/12">
                  <span>Grand Ballroom Hire ({slot})</span>
                  <span className="font-mono tabular-nums text-[#F6F2EA]">
                    {formatINR(estimate.hallRental)}
                  </span>
                </div>
                <div className="flex justify-between text-[#F6F2EA]/80 pb-2.5 border-b border-dotted border-white/12">
                  <span>
                    Royal Catering ({clampedGuestCount} × {formatINR(estimate.perPlateRate)})
                  </span>
                  <span className="font-mono tabular-nums text-[#F6F2EA]">
                    {formatINR(estimate.cateringCost)}
                  </span>
                </div>
                <div className="flex justify-between text-[#F6F2EA]/80 pb-2.5 border-b border-dotted border-white/12">
                  <span>Decor &amp; Lighting Suite</span>
                  <span className="font-mono tabular-nums text-[#F6F2EA]">
                    {formatINR(estimate.decorCost)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-[#F6F2EA]/55 pt-1">
                  <span>Applicable Indian GST (SAC 996334)</span>
                  <span className="font-mono tabular-nums">{formatINR(estimate.gstAmount)}</span>
                </div>

                <div className="pt-4 border-t border-[#C8A24A]/30 space-y-1.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] uppercase tracking-[0.2em] text-[#E6CA7E]">
                      Estimated Contract Total
                    </span>
                    <span
                      data-testid="banquet-grand-total"
                      className="font-serif text-4xl text-gold-gradient tabular-nums"
                    >
                      {formatINR(estimate.grandTotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#F6F2EA]/50">
                    <span>Suggested 25% Date-Lock Advance</span>
                    <span className="font-mono tabular-nums text-[#F6F2EA]/75">
                      {formatINR(suggestedHoldDeposit)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Host Contact Details */}
              <div className="space-y-3.5 pt-4 border-t border-white/10">
                <div>
                  <label htmlFor="banquet-client" className="block text-xs text-[#F6F2EA]/70 mb-1.5">
                    Host Family or Organization *
                  </label>
                  <input
                    id="banquet-client"
                    type="text"
                    required
                    placeholder="e.g. Chatterjee Family / Tripura Chamber"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#08080A] border border-white/15 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
                <div>
                  <label htmlFor="banquet-phone" className="block text-xs text-[#F6F2EA]/70 mb-1.5">
                    WhatsApp Contact Number *
                  </label>
                  <input
                    id="banquet-phone"
                    type="tel"
                    required
                    placeholder="+91 98620 XXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#08080A] border border-white/15 text-sm text-[#F6F2EA] tabular-nums focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
                <div>
                  <label htmlFor="banquet-notes" className="block text-xs text-[#F6F2EA]/70 mb-1.5">
                    Special Requirements <span className="text-[#F6F2EA]/40">(Optional)</span>
                  </label>
                  <input
                    id="banquet-notes"
                    type="text"
                    placeholder="e.g. Pure Jain counter, bridal suite early access"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#08080A] border border-white/15 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs text-rose-200 bg-rose-950/40 border border-rose-500/35 p-3"
                >
                  {error}
                </p>
              )}

              {submittedRef && (
                <p className="text-xs text-emerald-200 bg-emerald-950/35 border border-emerald-500/30 p-3">
                  Tentative Hold <strong className="font-mono">{submittedRef}</strong> logged to the
                  Banquet Master Calendar.
                </p>
              )}

              <MagneticWrap className="w-full" strength={4}>
                <button
                  type="submit"
                  data-testid="banquet-submit-btn"
                  className="btn-luxury-gold w-full inline-flex items-center justify-center gap-2.5 py-4 text-xs font-semibold uppercase tracking-[0.2em]"
                >
                  <MessageCircle className="w-4 h-4" />
                  Lock Tentative Hold &amp; Send Proposal
                </button>
              </MagneticWrap>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

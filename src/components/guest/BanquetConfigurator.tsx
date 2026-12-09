import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, Check, CheckCircle2, MessageCircle } from 'lucide-react';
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
import {
  AnimatedMetric,
  CornerFiligree,
  MagneticWrap,
  SpotlightSurface,
} from './LuxuryEffects';

const EVENT_TYPES: BanquetEventType[] = [
  'Royal Wedding',
  'Corporate Conference',
  'Reception',
  'Private Gala',
];

const SLOTS: BanquetSlot[] = ['Morning', 'Evening', 'Full Day'];

const BALLROOM_SPECS = [
  { num: 8400, suffix: ' Sq. Ft.', label: 'Column-Free Floor' },
  { num: 26, suffix: ' Ft.', label: 'Coffered Crystal Ceiling' },
  { num: 700, suffix: ' Guests', label: 'Grand Reception Capacity' },
  { num: 2, suffix: ' Private Suites', label: 'Bridal & VIP Green Rooms' },
];

export function BanquetConfigurator() {
  const { state, createBanquetEvent, openWhatsAppModal } = useAurestaStore();

  const [eventType, setEventType] = useState<BanquetEventType>('Royal Wedding');
  const [layoutId, setLayoutId] = useState<BanquetLayoutId>('cluster');
  const [guestCount, setGuestCount] = useState<number>(300);
  const [date, setDate] = useState<string>('2026-12-14');
  const [slot, setSlot] = useState<BanquetSlot>('Evening');
  const [cateringTier, setCateringTier] = useState<CateringTierId>('heritage_nonveg');
  const [decorTier, setDecorTier] = useState<DecorTierId>('imperial_chandelier');

  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const selectedLayout = BANQUET_LAYOUTS[layoutId];

  const conflict = useMemo(
    () => checkBanquetConflict(state.banquetEvents, date, slot),
    [state.banquetEvents, date, slot]
  );

  const estimate = useMemo(
    () =>
      calculateBanquetEstimate({
        eventType,
        slot,
        guestCount: Math.min(guestCount, selectedLayout.capacity),
        cateringTier,
        decorTier,
      }),
    [eventType, slot, guestCount, selectedLayout.capacity, cateringTier, decorTier]
  );

  const handleLayoutChange = (nextId: BanquetLayoutId) => {
    setLayoutId(nextId);
    const maxCap = BANQUET_LAYOUTS[nextId].capacity;
    if (guestCount > maxCap) {
      setGuestCount(maxCap);
    }
  };

  const handleDispatchInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (conflict) {
      setError(
        `Already reserved for ${conflict.date} (${conflict.slot}). Choose another date or slot.`
      );
      return;
    }
    if (clientName.trim().length < 2) {
      setError('Please enter your host family or organization name.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit WhatsApp number.');
      return;
    }

    const created = createBanquetEvent({
      clientName,
      phone,
      eventType,
      layoutId,
      date,
      slot,
      guestCount,
      cateringTier,
      decorTier,
      status: 'Inquiry',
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
      title: 'Banquet Inquiry & Estimate Dispatch',
      recipientName: 'Hotel Auresta Banquet Director',
      recipientPhone: state.whatsappConfig.ownerPhone,
      triggerType: 'High-Value Banquet Lead Alert',
      message: waMessage,
    });
  };

  return (
    <section
      id="banquet"
      className="bg-obsidian-ambient text-[#F6F2EA] py-24 lg:py-28 border-t border-[#C8A24A]/20"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {/* Dramatic Editorial Header */}
        <EditorialReveal className="mb-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6">
            <div>
              <p className="font-ceremonial text-[11px] uppercase tracking-[0.28em] text-[#E6CA7E] mb-2.5">
                02 · The Grand Banquet Hall
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl lg:text-[54px] text-[#F6F2EA] font-medium leading-[1.04] text-balance">
                Weddings, Receptions &amp;{' '}
                <span className="italic font-normal text-gold-gradient whitespace-nowrap">
                  Royal Galas
                </span>
              </h2>
            </div>
            <p className="text-sm text-[#F6F2EA]/68 max-w-md leading-relaxed">
              Tailor your seating architecture, royal menu, and chandelier lighting to receive an
              instant GST-compliant ballroom estimate locked to our master calendar.
            </p>
          </div>
          <ArchitecturalRule tone="dark" />
        </EditorialReveal>

        {/* Full-Bleed Architectural Ballroom Visual with Scroll Parallax & Integrated Spec Ribbon */}
        <EditorialReveal delay={0.08} className="relative w-full overflow-hidden border border-[#C8A24A]/35 brass-frame-glow mb-14">
          <CornerFiligree colorClass="border-[#E6CA7E]/55" />
          <ParallaxFrame intensity={8} className="aspect-[21/9] min-h-[280px] w-full">
            <ImageWithFallback
              src={HOTEL_IMAGES.banquetHall}
              alt="The Grand Banquet Hall at Hotel Auresta prepared for a royal wedding celebration"
              className="w-full h-full object-cover"
            />
          </ParallaxFrame>
          <div className="absolute inset-0 bg-gradient-to-t from-[#08080A] via-[#08080A]/15 to-transparent pointer-events-none" />

          {/* Architectural Spec Ribbon */}
          <div className="relative lg:absolute lg:bottom-0 lg:inset-x-0 bg-[#08080A]/88 backdrop-blur-md border-t border-[#C8A24A]/25 grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-white/10 z-20">
            {BALLROOM_SPECS.map((spec) => (
              <div key={spec.label} className="px-6 py-4">
                <p className="font-serif text-xl sm:text-2xl text-gold-gradient tabular-nums font-medium">
                  <AnimatedMetric value={spec.num} suffix={spec.suffix} />
                </p>
                <p className="font-ceremonial text-[10px] uppercase tracking-[0.18em] text-[#F6F2EA]/65 mt-0.5">
                  {spec.label}
                </p>
              </div>
            ))}
          </div>
        </EditorialReveal>

        {/* Streamlined Atelier Estimator */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left 7 cols: Tactile Configuration Controls */}
          <div className="lg:col-span-7 space-y-9">
            {/* Occasion & Seating */}
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E] mb-3.5">
                I. Occasion &amp; Seating Architecture
              </p>
              <div className="flex flex-wrap gap-2.5 mb-4">
                {EVENT_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setEventType(type)}
                    className={`px-4 py-2.5 text-xs font-medium border transition-all whitespace-nowrap ${
                      eventType === type
                        ? 'bg-gold-satin text-[#08080A] border-[#E6CA7E] font-semibold'
                        : 'bg-[#121215]/70 border-white/12 text-[#F6F2EA]/80 hover:border-[#C8A24A]/55'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(Object.keys(BANQUET_LAYOUTS) as BanquetLayoutId[]).map((id) => {
                  const layout = BANQUET_LAYOUTS[id];
                  const active = layoutId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleLayoutChange(id)}
                      className={`text-left p-4 border transition-all ${
                        active
                          ? 'bg-[#1A1610] border-[#C8A24A] shadow-[inset_0_1px_0_rgba(230,202,126,0.3)]'
                          : 'bg-[#111114]/70 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#F6F2EA]">{layout.name}</p>
                        {active && <Check className="w-3.5 h-3.5 text-[#E6CA7E] shrink-0" />}
                      </div>
                      <p className="font-mono text-[11px] text-[#E6CA7E] mt-1.5 tabular-nums">
                        {layout.capacity} Max
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Live Morphing Architectural Ballroom Floorplan */}
              <div className="mt-5">
                <BanquetBlueprint
                  layoutId={layoutId}
                  guestCount={guestCount}
                  decorTier={decorTier}
                />
              </div>
            </div>

            {/* Date, Slot & Attendance */}
            <div className="pt-7 border-t border-white/10 space-y-5">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                II. Date Availability &amp; Guest Attendance
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="banquet-date"
                    className="block text-[11px] uppercase tracking-[0.16em] text-[#F6F2EA]/55 mb-2"
                  >
                    Preferred Date
                  </label>
                  <input
                    id="banquet-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-4 py-3 bg-[#121215] border border-white/15 text-sm text-[#F6F2EA] tabular-nums [color-scheme:dark] focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
                <div>
                  <span className="block text-[11px] uppercase tracking-[0.16em] text-[#F6F2EA]/55 mb-2">
                    Ballroom Slot
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {SLOTS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSlot(s)}
                        className={`py-3 text-xs border transition-all whitespace-nowrap ${
                          slot === s
                            ? 'bg-gold-satin text-[#08080A] border-[#E6CA7E] font-semibold'
                            : 'bg-[#121215] border-white/15 text-[#F6F2EA]/75 hover:border-white/35'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 text-xs py-2.5 px-3.5 bg-white/[0.03] border border-white/10">
                {conflict ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                    <span className="text-red-300">
                      {date} ({slot}) is reserved by {conflict.clientName}. Try another slot.
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-emerald-300">
                      Available on {date} ({slot}) — synced live with Banquet Master Calendar.
                    </span>
                  </>
                )}
              </div>

              <div className="pt-1">
                <div className="flex items-baseline justify-between mb-3">
                  <label
                    htmlFor="banquet-guests"
                    className="text-[11px] uppercase tracking-[0.18em] text-[#F6F2EA]/60"
                  >
                    Guest Attendance
                  </label>
                  <span className="font-serif text-2xl text-[#E6CA7E] tabular-nums">
                    {guestCount} <span className="font-sans text-xs text-[#F6F2EA]/55">Guests</span>
                  </span>
                </div>
                <input
                  id="banquet-guests"
                  type="range"
                  min={40}
                  max={selectedLayout.capacity}
                  step={10}
                  value={guestCount}
                  onChange={(e) => setGuestCount(Number(e.target.value))}
                  className="w-full auresta-slider cursor-pointer"
                />
              </div>
            </div>

            {/* Catering & Decor */}
            <div className="pt-7 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#E6CA7E] mb-2">
                  III. Catering Menu
                </p>
                {(Object.keys(CATERING_TIERS) as CateringTierId[]).map((id) => {
                  const tier = CATERING_TIERS[id];
                  const active = cateringTier === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCateringTier(id)}
                      className={`w-full text-left px-4 py-3 border transition-all flex items-center justify-between gap-2 text-xs ${
                        active
                          ? 'bg-[#1A1610] border-[#C8A24A] text-[#F6F2EA]'
                          : 'bg-[#111114]/65 border-white/10 text-[#F6F2EA]/75 hover:border-white/30'
                      }`}
                    >
                      <span className="truncate font-medium">{tier.name}</span>
                      <span className="font-mono text-[#E6CA7E] tabular-nums shrink-0">
                        {formatINR(tier.perPlate)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#E6CA7E] mb-2">
                  IV. Decor &amp; Lighting
                </p>
                {(Object.keys(DECOR_TIERS) as DecorTierId[]).map((id) => {
                  const decor = DECOR_TIERS[id];
                  const active = decorTier === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setDecorTier(id)}
                      className={`w-full text-left px-4 py-3 border transition-all flex items-center justify-between gap-2 text-xs ${
                        active
                          ? 'bg-[#1A1610] border-[#C8A24A] text-[#F6F2EA]'
                          : 'bg-[#111114]/65 border-white/10 text-[#F6F2EA]/75 hover:border-white/30'
                      }`}
                    >
                      <span className="truncate font-medium">{decor.name}</span>
                      <span className="font-mono text-[#E6CA7E] tabular-nums shrink-0">
                        {formatINR(decor.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 5 cols: Sculptural Gold-Crowned Estimate Ledger with Candlelit Spotlight */}
          <SpotlightSurface className="lg:col-span-5 bg-[#121215]/95 border border-[#C8A24A]/30 border-t-2 border-t-[#C8A24A] brass-frame-glow shadow-[0_28px_70px_rgba(0,0,0,0.65)]">
            <CornerFiligree colorClass="border-[#E6CA7E]/40" />
            <form
              onSubmit={handleDispatchInquiry}
              className="relative z-10 p-7 sm:p-8 space-y-6"
              noValidate
            >
            <div className="border-b border-white/10 pb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6CA7E]">
                  Instant Event Ledger
                </p>
                <h3 className="font-serif text-3xl text-[#F6F2EA] mt-1 font-normal">{eventType}</h3>
              </div>
              <span className="font-mono text-[11px] text-[#F6F2EA]/50 tabular-nums">
                {selectedLayout.name}
              </span>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-[#F6F2EA]/75 pb-2 border-b border-dotted border-white/12">
                <span>Ballroom Rental ({slot})</span>
                <span className="font-mono tabular-nums text-[#F6F2EA]">
                  {formatINR(estimate.hallRental)}
                </span>
              </div>
              <div className="flex justify-between text-[#F6F2EA]/75 pb-2 border-b border-dotted border-white/12">
                <span>
                  Catering ({guestCount} × {formatINR(estimate.perPlateRate)})
                </span>
                <span className="font-mono tabular-nums text-[#F6F2EA]">
                  {formatINR(estimate.cateringCost)}
                </span>
              </div>
              <div className="flex justify-between text-[#F6F2EA]/75 pb-2 border-b border-dotted border-white/12">
                <span>Decor &amp; Production</span>
                <span className="font-mono tabular-nums text-[#F6F2EA]">
                  {formatINR(estimate.decorCost)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#F6F2EA]/55 pt-1">
                <span>Applicable Indian GST</span>
                <span className="font-mono tabular-nums">{formatINR(estimate.gstAmount)}</span>
              </div>
              <div className="flex items-baseline justify-between pt-5 border-t border-[#C8A24A]/30">
                <span className="text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                  Estimated Total
                </span>
                <span className="font-serif text-4xl text-gold-gradient tabular-nums">
                  {formatINR(estimate.grandTotal)}
                </span>
              </div>
            </div>

            <div className="space-y-3.5 pt-3 border-t border-white/10">
              <div>
                <label htmlFor="banquet-client" className="block text-xs text-[#F6F2EA]/65 mb-1.5">
                  Host Name / Organization *
                </label>
                <input
                  id="banquet-client"
                  type="text"
                  required
                  placeholder="e.g. Banerjee Family"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full px-4 py-3 bg-[#08080A] border border-white/15 text-sm text-[#F6F2EA] focus:outline-none focus:border-[#C8A24A]"
                />
              </div>
              <div>
                <label htmlFor="banquet-phone" className="block text-xs text-[#F6F2EA]/65 mb-1.5">
                  WhatsApp Contact Number *
                </label>
                <input
                  id="banquet-phone"
                  type="tel"
                  required
                  placeholder="+91 98620 XXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-3 bg-[#08080A] border border-white/15 text-sm text-[#F6F2EA] tabular-nums focus:outline-none focus:border-[#C8A24A]"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs text-red-300 bg-red-950/40 border border-red-500/35 p-3">
                {error}
              </p>
            )}

            {submittedRef && (
              <p className="text-xs text-emerald-300 bg-emerald-950/35 border border-emerald-500/30 p-3">
                Inquiry {submittedRef} logged in AurestaOS Banquet Calendar.
              </p>
            )}

            <MagneticWrap className="w-full" strength={4}>
              <button
                type="submit"
                className="btn-luxury-gold w-full inline-flex items-center justify-center gap-2.5 py-4 text-xs font-semibold uppercase tracking-[0.2em] shadow-[0_12px_32px_rgba(200,162,74,0.25)]"
              >
                <MessageCircle className="w-4 h-4" />
                Request Hold via WhatsApp
              </button>
            </MagneticWrap>
          </form>
          </SpotlightSurface>
        </div>
      </div>
    </section>
  );
}

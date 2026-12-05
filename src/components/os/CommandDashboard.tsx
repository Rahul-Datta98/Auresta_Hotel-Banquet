import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Check, Layers, X } from 'lucide-react';
import { LiveEvent, OSModule } from '../../types/hotel';
import { useAurestaStore } from '../../store/useAurestaStore';
import { calculateDashboardKpis, formatINR } from '../../utils/hotelLogic';

interface CommandDashboardProps {
  onNavigateModule: (mod: OSModule) => void;
}

const PETPOOJA_COMPARISON = [
  {
    capability: 'Room-Folio Auto-Posting',
    auresta: 'Zero-tap sync from Restaurant & IRD POS straight into Guest GST Folio',
    petpooja: 'Requires third-party PMS connector or manual front-desk re-entry',
  },
  {
    capability: 'Banquet Hall Engine',
    auresta: 'Native slot-locked Master Calendar, per-plate estimator & advance ledger',
    petpooja: 'Not included — relies on spreadsheets or separate CRM subscriptions',
  },
  {
    capability: 'Direct WhatsApp Dispatch',
    auresta: 'Built-in Guest GST receipts, Booking vouchers & Daily P&L digests',
    petpooja: 'Paid marketplace add-ons per template and per outlet',
  },
  {
    capability: 'Direct Booking Commission',
    auresta: '0% commission — Guest Portal inventory locks Front Desk Rack live',
    petpooja: 'Restaurant-only focus; no native zero-commission hotel booking engine',
  },
];

const STREAM_FILTERS: ('All' | LiveEvent['module'])[] = [
  'All',
  'Front Desk',
  'POS / KDS',
  'Banquet',
  'WhatsApp',
];

export function CommandDashboard({ onNavigateModule }: CommandDashboardProps) {
  const { state } = useAurestaStore();
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [activeSegmentKey, setActiveSegmentKey] = useState<string | null>(null);
  const [streamFilter, setStreamFilter] = useState<'All' | LiveEvent['module']>('All');

  const kpis = useMemo(() => calculateDashboardKpis(state, '2026-12-05'), [state]);

  const segments = useMemo(() => {
    const total = Math.max(1, kpis.totalRevenue);
    const roomPct = Math.round((kpis.roomRevenue / total) * 100);
    const fnbPct = Math.round((kpis.fnbRevenue / total) * 100);
    return [
      {
        key: 'rooms',
        shortLabel: 'ROOM TARIFF',
        label: 'Room Tariff & Add-ons',
        amount: kpis.roomRevenue,
        pct: roomPct,
        color: '#C8A24A',
        targetModule: 'rooms' as OSModule,
      },
      {
        key: 'fnb',
        shortLabel: 'DINING & IRD',
        label: 'Restaurant & In-Room Dining',
        amount: kpis.fnbRevenue,
        pct: fnbPct,
        color: '#5DA271',
        targetModule: 'pos' as OSModule,
      },
      {
        key: 'banquet',
        shortLabel: 'BANQUET HALL',
        label: 'Banquet Hall Collections',
        amount: kpis.banquetRevenue,
        pct: Math.max(0, 100 - roomPct - fnbPct),
        color: '#7B93B4',
        targetModule: 'banquet' as OSModule,
      },
    ];
  }, [kpis]);

  const focusedSegment = segments.find((s) => s.key === activeSegmentKey) ?? null;

  const filteredStream = useMemo(
    () =>
      streamFilter === 'All'
        ? state.liveEvents
        : state.liveEvents.filter((ev) => ev.module === streamFilter),
    [state.liveEvents, streamFilter]
  );

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  return (
    <div className="space-y-8">
      {/* Clean Executive Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#E6CA7E]">
            Executive Command · Agartala Flagship
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#F6F2EA] font-normal mt-1">
            Property Performance <span className="italic text-gold-gradient">Overview</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setComparisonOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#121215] border border-[#C8A24A]/45 text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#08080A] transition-colors text-[11px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap"
        >
          <Layers className="w-3.5 h-3.5" />
          Why AurestaOS &gt; Petpooja
        </button>
      </div>

      {/* Unified Architectural KPI Ribbon with Gold Crown & Micro-Meters */}
      <div className="bg-[#121215]/92 border border-white/10 border-t-2 border-t-[#C8A24A] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 lg:divide-x divide-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
        <div className="p-6 bg-gradient-to-b from-[#C8A24A]/[0.07] to-transparent">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E]">
            Today&rsquo;s Revenue
          </p>
          <p
            data-testid="kpi-total-revenue"
            className="font-serif text-3xl text-gold-gradient mt-2.5 tabular-nums"
          >
            {formatINR(kpis.totalRevenue)}
          </p>
          <p className="text-xs text-[#F6F2EA]/50 mt-2">Rooms · F&amp;B · Banquet</p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateModule('rooms')}
          className="text-left p-6 hover:bg-white/[0.03] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#F6F2EA]/55">
              Live Occupancy
            </p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#C8A24A]/60 group-hover:text-[#E6CA7E] transition-colors" />
          </div>
          <p
            data-testid="kpi-occupancy"
            className="font-serif text-3xl text-[#F6F2EA] mt-2.5 tabular-nums"
          >
            {kpis.occupancyPct}%
          </p>
          <div className="mt-2.5 h-1 w-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gold-satin transition-all duration-300"
              style={{ width: `${kpis.occupancyPct}%` }}
            />
          </div>
          <p className="text-[11px] text-[#F6F2EA]/50 mt-1.5 tabular-nums">
            {kpis.occupiedCount} of {kpis.totalRooms} Suites Active
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('pos')}
          className="text-left p-6 hover:bg-white/[0.03] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#F6F2EA]/55">
              Active Tables
            </p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#C8A24A]/60 group-hover:text-[#E6CA7E] transition-colors" />
          </div>
          <p className="font-serif text-3xl text-[#F6F2EA] mt-2.5 tabular-nums">
            {kpis.activeTablesCount}
            <span className="text-lg text-[#F6F2EA]/35">/{kpis.totalTablesCount}</span>
          </p>
          <div className="mt-2.5 h-1 w-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-emerald-400/80 transition-all duration-300"
              style={{
                width: `${Math.round((kpis.activeTablesCount / Math.max(1, kpis.totalTablesCount)) * 100)}%`,
              }}
            />
          </div>
          <p className="text-[11px] text-[#F6F2EA]/50 mt-1.5">The Auresta Kitchen</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('pos')}
          className="text-left p-6 hover:bg-white/[0.03] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#F6F2EA]/55">
              Pending KOTs
            </p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#C8A24A]/60 group-hover:text-[#E6CA7E] transition-colors" />
          </div>
          <p
            data-testid="kpi-pending-kots"
            className="font-serif text-3xl text-[#F6F2EA] mt-2.5 tabular-nums"
          >
            {kpis.pendingKotCount}
          </p>
          <p className="text-xs text-amber-400 mt-2">Live Kitchen Display</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('banquet')}
          className="text-left p-6 hover:bg-white/[0.03] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#F6F2EA]/55">
              Banquets Today
            </p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#C8A24A]/60 group-hover:text-[#E6CA7E] transition-colors" />
          </div>
          <p className="font-serif text-3xl text-[#F6F2EA] mt-2.5 tabular-nums">
            {kpis.banquetTodayCount}
          </p>
          <p className="text-xs text-[#F6F2EA]/50 mt-2 tabular-nums">
            {state.banquetEvents.length} Upcoming Scheduled
          </p>
        </button>
      </div>

      {/* Interactive Revenue Ledger + Filterable Live Property Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#121215]/92 border border-white/10 p-7 space-y-6 shadow-[0_16px_45px_rgba(0,0,0,0.35)]">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6CA7E]">
                Interactive Revenue Mix
              </p>
              <h3 className="font-serif text-2xl text-[#F6F2EA] font-normal mt-0.5">
                Rooms, Dining &amp; Banquet Collections
              </h3>
            </div>
            <span className="font-mono text-xs text-[#E6CA7E]/75 tabular-nums">
              {focusedSegment ? `${focusedSegment.pct}% Share` : 'Select Department'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-8 items-center">
            <div className="sm:col-span-5 flex items-center justify-center">
              <svg
                viewBox="0 0 160 160"
                className="w-48 h-48"
                role="img"
                aria-label="Interactive revenue breakdown donut chart"
              >
                <circle
                  cx="80"
                  cy="80"
                  r={radius + 11}
                  fill="none"
                  stroke="rgba(200,162,74,0.14)"
                  strokeWidth="1"
                />
                <circle cx="80" cy="80" r={radius} fill="none" stroke="#1E1E22" strokeWidth="13" />
                {segments.map((seg) => {
                  const dashLength = (seg.pct / 100) * circumference;
                  const dashOffset = -cumulativeOffset;
                  cumulativeOffset += dashLength;
                  const isFocused = activeSegmentKey === seg.key;
                  const dimmed = activeSegmentKey !== null && !isFocused;
                  return (
                    <circle
                      key={seg.key}
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isFocused ? 16 : 13}
                      opacity={dimmed ? 0.3 : 1}
                      strokeDasharray={`${dashLength} ${circumference - dashLength}`}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 80 80)"
                      className="cursor-pointer transition-all duration-300"
                      onClick={() =>
                        setActiveSegmentKey((prev) => (prev === seg.key ? null : seg.key))
                      }
                    />
                  );
                })}
                <text
                  x="80"
                  y="71"
                  textAnchor="middle"
                  fill={focusedSegment ? focusedSegment.color : '#A69F93'}
                  fontSize="7.5"
                  letterSpacing="1.8"
                >
                  {focusedSegment ? focusedSegment.shortLabel : 'GROSS TOTAL'}
                </text>
                <text
                  x="80"
                  y="92"
                  textAnchor="middle"
                  fill="#F6F2EA"
                  fontSize="13.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                >
                  {formatINR(focusedSegment ? focusedSegment.amount : kpis.totalRevenue)}
                </text>
                {focusedSegment && (
                  <text
                    x="80"
                    y="107"
                    textAnchor="middle"
                    fill="#E6CA7E"
                    fontSize="8.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {focusedSegment.pct}% OF TOTAL
                  </text>
                )}
              </svg>
            </div>

            <div className="sm:col-span-7 space-y-3.5">
              {segments.map((seg) => {
                const isFocused = activeSegmentKey === seg.key;
                return (
                  <button
                    key={seg.key}
                    type="button"
                    onClick={() =>
                      setActiveSegmentKey((prev) => (prev === seg.key ? null : seg.key))
                    }
                    className={`w-full text-left p-3 border transition-all space-y-2 ${
                      isFocused
                        ? 'bg-white/[0.04] border-[#C8A24A]/60'
                        : 'border-transparent hover:bg-white/[0.02] hover:border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#F6F2EA]/90 font-medium">{seg.label}</span>
                      <span className="font-mono text-[#F6F2EA] tabular-nums">
                        {formatINR(seg.amount)}{' '}
                        <span className="text-[#F6F2EA]/45">({seg.pct}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#08080A] overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${Math.max(3, seg.pct)}%`, backgroundColor: seg.color }}
                      />
                    </div>
                  </button>
                );
              })}

              <div className="pt-4 border-t border-white/10 flex flex-wrap gap-6 px-3">
                <button
                  type="button"
                  onClick={() => onNavigateModule('rooms')}
                  className="inline-flex items-center gap-1 text-xs text-[#E6CA7E] hover:underline underline-offset-4"
                >
                  Room Folios <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateModule('pos')}
                  className="inline-flex items-center gap-1 text-xs text-[#E6CA7E] hover:underline underline-offset-4"
                >
                  POS Terminal <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateModule('whatsapp')}
                  className="inline-flex items-center gap-1 text-xs text-[#E6CA7E] hover:underline underline-offset-4"
                >
                  Daily P&amp;L <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Filterable Live Property Stream */}
        <div className="lg:col-span-5 bg-[#121215]/92 border border-white/10 p-7 flex flex-col shadow-[0_16px_45px_rgba(0,0,0,0.35)]">
          <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6CA7E]">Live Stream</p>
              <h3 className="font-serif text-2xl text-[#F6F2EA] font-normal mt-0.5">
                Real-Time Operations
              </h3>
            </div>
            <span className="font-mono text-xs text-[#F6F2EA]/50 tabular-nums">
              {filteredStream.length} Events
            </span>
          </div>

          {/* Animated Module Filter Tabs */}
          <div className="flex items-center gap-4 overflow-x-auto pb-3 mb-4 border-b border-white/10">
            {STREAM_FILTERS.map((mod) => {
              const active = streamFilter === mod;
              return (
                <button
                  key={mod}
                  type="button"
                  onClick={() => setStreamFilter(mod)}
                  className={`relative pb-1.5 text-[11px] uppercase tracking-[0.14em] transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-[#E6CA7E] font-semibold' : 'text-[#F6F2EA]/50 hover:text-[#F6F2EA]'
                  }`}
                >
                  {mod}
                  {active && (
                    <motion.span
                      layoutId="stream-filter-line"
                      className="absolute bottom-0 inset-x-0 h-[1.5px] bg-[#C8A24A]"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-3.5 max-h-[275px] overflow-y-auto pr-1">
            {filteredStream.length === 0 ? (
              <p className="text-xs text-[#F6F2EA]/45 py-8 text-center">
                No recent {streamFilter} events logged yet.
              </p>
            ) : (
              filteredStream.slice(0, 8).map((ev) => (
                <div
                  key={ev.id}
                  className="pb-3.5 border-b border-white/10 last:border-b-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] text-[#F6F2EA]/45">
                      <span className="text-[#E6CA7E]">{ev.module}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{ev.timestamp}</span>
                    </div>
                    <p className="text-sm text-[#F6F2EA] font-medium mt-0.5">{ev.title}</p>
                    <p className="text-xs text-[#F6F2EA]/55 mt-0.5 truncate">{ev.detail}</p>
                  </div>
                  {typeof ev.amount === 'number' && (
                    <span className="font-mono text-xs text-[#E6CA7E] tabular-nums shrink-0 mt-1">
                      {formatINR(ev.amount)}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* WHY AURESTA OS > PETPOOJA DRAWER */}
      {comparisonOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="petpooja-compare-title"
        >
          <div className="w-full max-w-2xl bg-[#121215] text-[#F6F2EA] h-full overflow-y-auto border-l border-white/15 p-7 space-y-6">
            <div className="flex items-start justify-between border-b border-white/10 pb-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                  Operations Comparison
                </p>
                <h3 id="petpooja-compare-title" className="font-serif text-3xl font-normal mt-1">
                  Why AurestaOS Replaces Petpooja
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setComparisonOpen(false)}
                aria-label="Close comparison drawer"
                className="p-2 text-[#F6F2EA]/65 hover:text-[#F6F2EA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="divide-y divide-white/10 border border-white/10">
              {PETPOOJA_COMPARISON.map((row) => (
                <div key={row.capability} className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-3 text-xs font-semibold uppercase tracking-wider text-[#E6CA7E]">
                    {row.capability}
                  </div>
                  <div className="sm:col-span-5 text-xs text-[#F6F2EA] flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{row.auresta}</span>
                  </div>
                  <div className="sm:col-span-4 text-xs text-[#F6F2EA]/50">
                    Legacy POS: {row.petpooja}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

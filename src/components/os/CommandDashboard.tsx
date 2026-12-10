import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  BedDouble,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Globe,
  Layers,
  Moon,
  Package,
  Search,
  Sparkles,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { LiveEvent, OSModule, RoomStatus } from '../../types/hotel';
import { useAurestaStore } from '../../store/useAurestaStore';
import {
  calculateDashboardKpis,
  calculateRoomFolioSummary,
  formatINR,
} from '../../utils/hotelLogic';
import { buildDailyNightAuditSummary } from '../../utils/nightAuditEngine';

interface CommandDashboardProps {
  onNavigateModule: (mod: OSModule) => void;
}

const ERP_COMPARISON = [
  {
    capability: 'Unified PMS + Night Audit',
    auresta:
      'Full Indian KYC/GSTIN Front Office, Meal Plans (EP/CP/MAP/AP), Room Transfer & 1-click Night Audit rollover',
    legacy: 'Requires separate PMS license and manual nightly spreadsheet reconciliation',
  },
  {
    capability: 'Room-Folio Auto-Posting',
    auresta: 'Zero-tap sync from Restaurant, Lounge & IRD POS straight into Guest GST Folio',
    legacy: 'Requires third-party connector or manual front-desk re-entry',
  },
  {
    capability: 'Channel Manager & Rate Plans',
    auresta: 'Live 2-way OTA Stop-Sell, Dynamic BAR / Weekend Surge & automated XML booking pull',
    legacy: 'Separate paid CRS/Channel Manager subscription with delayed inventory sync',
  },
  {
    capability: 'Material Management & GRN',
    auresta:
      'End-to-end Store Ledger, Vendor GSTIN Directory, PO Approval & GRN auto-posting to Accounts Payable',
    legacy: 'Basic raw-material counter with no vendor AP ledger or GST Input Tax Credit tracking',
  },
  {
    capability: 'Banquet Hall & BEO Engine',
    auresta:
      'Slot-locked Master Calendar, per-plate estimator, advance ledger & printable Function Prospectus (BEO)',
    legacy: 'Not included — relies on spreadsheets or separate MICE tools',
  },
  {
    capability: 'Direct WhatsApp & GST Finance',
    auresta:
      'Built-in SAC 996311/996332 Tax Invoices, GST Slab Liability summary, Tally CSV export & WhatsApp triggers',
    legacy: 'Paid marketplace add-ons per template and manual CA data export',
  },
];

const STREAM_FILTERS: ('All' | LiveEvent['module'])[] = [
  'All',
  'Front Desk',
  'Housekeeping',
  'POS / KDS',
  'QR Concierge',
  'Channels',
  'Procurement',
  'Banquet',
  'Night Audit',
];

const ROOM_STATUS_STYLE: Record<
  RoomStatus,
  { label: string; border: string; bg: string; text: string }
> = {
  occupied: {
    label: 'Occupied',
    border: 'border-[#C8A24A]/65',
    bg: 'bg-[#C8A24A]/14',
    text: 'text-[#E6CA7E]',
  },
  vacant_clean: {
    label: 'Vacant Clean',
    border: 'border-emerald-500/45',
    bg: 'bg-emerald-950/30',
    text: 'text-emerald-300',
  },
  reserved: {
    label: 'Reserved',
    border: 'border-sky-500/45',
    bg: 'bg-sky-950/30',
    text: 'text-sky-300',
  },
  housekeeping: {
    label: 'Dirty / HK',
    border: 'border-amber-500/50',
    bg: 'bg-amber-950/35',
    text: 'text-amber-300',
  },
  maintenance: {
    label: 'Out of Order',
    border: 'border-rose-500/50',
    bg: 'bg-rose-950/35',
    text: 'text-rose-300',
  },
};

export function CommandDashboard({ onNavigateModule }: CommandDashboardProps) {
  const { state, updateRoomStatus, checkInRoom } = useAurestaStore();
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [activeSegmentKey, setActiveSegmentKey] = useState<string | null>(null);
  const [streamFilter, setStreamFilter] = useState<'All' | LiveEvent['module']>('All');
  const [streamQuery, setStreamQuery] = useState('');
  const [roomFilter, setRoomFilter] = useState<'all' | RoomStatus>('all');
  const [selectedRoomNumber, setSelectedRoomNumber] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [guideExpanded, setGuideExpanded] = useState(true);

  const kpis = useMemo(() => calculateDashboardKpis(state, state.businessDate), [state]);

  const nightAuditPreview = useMemo(() => buildDailyNightAuditSummary(state, true), [state]);

  const vacantCleanCount = useMemo(
    () => state.rooms.filter((r) => r.status === 'vacant_clean').length,
    [state.rooms]
  );

  const activeChannelsCount = useMemo(
    () => state.channels.filter((c) => c.active && !c.stopSell).length,
    [state.channels]
  );

  const selectedRoom = useMemo(
    () => state.rooms.find((r) => r.number === selectedRoomNumber) ?? null,
    [state.rooms, selectedRoomNumber]
  );

  const selectedRoomFolio = useMemo(
    () => (selectedRoom ? calculateRoomFolioSummary(selectedRoom) : null),
    [selectedRoom]
  );

  const filteredRooms = useMemo(
    () =>
      roomFilter === 'all' ? state.rooms : state.rooms.filter((r) => r.status === roomFilter),
    [state.rooms, roomFilter]
  );

  const shiftAlerts = useMemo(() => {
    const items: {
      id: string;
      label: string;
      count: number;
      tone: 'amber' | 'rose' | 'gold' | 'emerald';
      target: OSModule;
    }[] = [];
    if (kpis.pendingKotCount > 0) {
      items.push({
        id: 'kots',
        label: 'Active KOTs',
        count: kpis.pendingKotCount,
        tone: 'amber',
        target: 'pos',
      });
    }
    if (kpis.dirtyRoomsCount > 0) {
      items.push({
        id: 'dirty',
        label: 'Dirty Rooms',
        count: kpis.dirtyRoomsCount,
        tone: 'amber',
        target: 'housekeeping',
      });
    }
    if (kpis.openMaintenanceCount > 0) {
      items.push({
        id: 'mep',
        label: 'Open MEP Orders',
        count: kpis.openMaintenanceCount,
        tone: 'rose',
        target: 'housekeeping',
      });
    }
    if (kpis.lowStockCount > 0) {
      items.push({
        id: 'stock',
        label: 'Low Stock SKUs',
        count: kpis.lowStockCount,
        tone: 'rose',
        target: 'inventory',
      });
    }
    if (kpis.banquetTodayCount > 0) {
      items.push({
        id: 'banquet',
        label: 'Banquets Today',
        count: kpis.banquetTodayCount,
        tone: 'gold',
        target: 'banquet',
      });
    }
    return items;
  }, [kpis]);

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

  const filteredStream = useMemo(() => {
    const q = streamQuery.trim().toLowerCase();
    return state.liveEvents.filter((ev) => {
      if (streamFilter !== 'All' && ev.module !== streamFilter) return false;
      if (
        q &&
        !ev.title.toLowerCase().includes(q) &&
        !ev.detail.toLowerCase().includes(q) &&
        !ev.module.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.liveEvents, streamFilter, streamQuery]);

  const flashAction = (msg: string) => {
    setActionToast(msg);
    window.setTimeout(() => setActionToast(null), 3200);
  };

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#E6CA7E]">
            {state.propertyConfig.hotelName} · Business Date {state.businessDate}
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#F6F2EA] font-normal mt-1">
            Manager&rsquo;s Flash &amp; <span className="italic text-gold-gradient">Property Command</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateModule('finance')}
            className="btn-luxury-gold inline-flex items-center gap-2 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap"
          >
            <Moon className="w-3.5 h-3.5" />
            Night Audit Desk
          </button>
          <button
            type="button"
            onClick={() => setComparisonOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#121215] border border-[#C8A24A]/40 text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#08080A] transition-colors text-[11px] font-semibold uppercase tracking-[0.16em] whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            ERP Matrix
          </button>
        </div>
      </div>

      {/* Actionable 24x7 Shift Attention Strip (100% Real Computed State) */}
      {shiftAlerts.length > 0 && (
        <div
          data-testid="shift-attention-bar"
          className="flex flex-wrap items-center gap-2 bg-[#111114] border border-white/10 px-4 py-2.5"
        >
          <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E] mr-1">
            <Flame className="w-3.5 h-3.5 text-[#C8A24A]" />
            Active Shift Queue
          </span>
          {shiftAlerts.map((alert) => (
            <button
              key={alert.id}
              type="button"
              onClick={() => onNavigateModule(alert.target)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] border transition-colors whitespace-nowrap ${
                alert.tone === 'rose'
                  ? 'border-rose-500/35 bg-rose-950/25 text-rose-200 hover:border-rose-400'
                  : alert.tone === 'amber'
                  ? 'border-amber-500/35 bg-amber-950/25 text-amber-200 hover:border-amber-400'
                  : 'border-[#C8A24A]/40 bg-[#C8A24A]/10 text-[#E6CA7E] hover:border-[#E6CA7E]'
              }`}
            >
              <span className="font-mono font-semibold tabular-nums">{alert.count}</span>
              <span>{alert.label}</span>
              <ArrowUpRight className="w-3 h-3 opacity-70" />
            </button>
          ))}
        </div>
      )}

      {/* Plain-English 4-Step Daily Hotel Guide (Manage Everything in Minutes) */}
      <div
        data-testid="erp-daily-routine-guide"
        className="erp-panel border border-white/10 bg-[#0E0E12]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Compass className="w-4 h-4 text-[#C8A24A] shrink-0" />
            <div>
              <p className="text-xs font-medium text-[#F6F2EA]">
                Daily Hotel Routine &mdash; 4 Simple Steps to Run Today
              </p>
              <p className="text-[11px] text-[#F6F2EA]/52">
                Pick any step below to jump straight to that desk. Anyone on your team can follow this in minutes.
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="erp-daily-guide-toggle"
            onClick={() => setGuideExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#141418] border border-white/12 text-[11px] text-[#F6F2EA]/75 hover:text-[#E6CA7E] hover:border-[#C8A24A]/45 transition-colors whitespace-nowrap"
          >
            {guideExpanded ? (
              <>
                Hide guide <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                Show daily guide <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>

        {guideExpanded && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
            {[
              {
                step: '1',
                title: 'Check Guests In or Out',
                desc: 'Pick a room, add guest details & print their bill.',
                stat: `${kpis.occupiedCount} occupied · ${vacantCleanCount} ready`,
                action: 'Open Rooms',
                icon: BedDouble,
                target: 'rooms' as OSModule,
              },
              {
                step: '2',
                title: 'Clean & Ready Rooms',
                desc: 'Mark dirty rooms clean or log quick repairs.',
                stat:
                  kpis.dirtyRoomsCount > 0
                    ? `${kpis.dirtyRoomsCount} waiting to clean`
                    : 'All rooms spotless',
                action: 'Open Cleaning',
                icon: Sparkles,
                target: 'housekeeping' as OSModule,
              },
              {
                step: '3',
                title: 'Take Food & Room Orders',
                desc: 'Send orders to kitchen & add straight to room bill.',
                stat:
                  kpis.pendingKotCount > 0
                    ? `${kpis.pendingKotCount} open orders`
                    : 'No open orders',
                action: 'Open POS',
                icon: UtensilsCrossed,
                target: 'pos' as OSModule,
              },
              {
                step: '4',
                title: 'Close Today (Night Audit)',
                desc: 'Auto-total room rent, food sales & GST in 1 click.',
                stat: `${formatINR(nightAuditPreview.grandTotalCloseout)} ready to close`,
                action: 'Open Night Audit',
                icon: Moon,
                target: 'finance' as OSModule,
              },
            ].map((item) => {
              const StepIcon = item.icon;
              return (
                <button
                  key={item.step}
                  type="button"
                  data-testid={`erp-routine-step-${item.step}`}
                  onClick={() => onNavigateModule(item.target)}
                  className="text-left p-4 hover:bg-white/[0.035] transition-colors group flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2">
                        <span className="w-5 h-5 inline-flex items-center justify-center bg-[#C8A24A]/18 border border-[#C8A24A]/45 text-[#E6CA7E] font-mono text-[11px] font-semibold">
                          {item.step}
                        </span>
                        <StepIcon className="w-3.5 h-3.5 text-[#C8A24A]/85" />
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#F6F2EA]/35 group-hover:text-[#E6CA7E] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>
                    <p className="text-sm font-medium text-[#F6F2EA] mt-2.5 group-hover:text-[#E6CA7E] transition-colors">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#F6F2EA]/58 mt-1 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-white/[0.07] flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#E6CA7E] tabular-nums truncate">
                      {item.stat}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.14em] text-[#F6F2EA]/55 group-hover:text-[#F6F2EA] shrink-0 whitespace-nowrap">
                      {item.action}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Unified Architectural Manager's Flash KPI Ribbon (6 Key Hospitality Metrics) */}
      <div className="erp-panel border-t-2 border-t-[#C8A24A] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 divide-y sm:divide-y-0 lg:divide-x divide-white/10">
        <div className="p-5 bg-gradient-to-b from-[#C8A24A]/[0.08] to-transparent">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E]">Gross Revenue</p>
          <p
            data-testid="kpi-total-revenue"
            className="font-serif text-2xl xl:text-3xl text-gold-gradient mt-2 tabular-nums"
          >
            {formatINR(kpis.totalRevenue)}
          </p>
          <p className="text-[11px] text-[#F6F2EA]/50 mt-2">Rooms · F&amp;B · Banquet</p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateModule('rooms')}
          className="text-left p-5 hover:bg-white/[0.035] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#F6F2EA]/55">Occupancy</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#C8A24A]/60 group-hover:text-[#E6CA7E] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
          <p
            data-testid="kpi-occupancy"
            className="font-serif text-2xl xl:text-3xl text-[#F6F2EA] mt-2 tabular-nums"
          >
            {kpis.occupancyPct}%
          </p>
          <div className="mt-2 h-1 w-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gold-satin transition-all duration-300"
              style={{ width: `${kpis.occupancyPct}%` }}
            />
          </div>
          <p className="text-[11px] text-[#F6F2EA]/50 mt-1.5 tabular-nums">
            {kpis.occupiedCount}/{kpis.totalRooms} Suites Active
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('channels')}
          className="text-left p-5 hover:bg-white/[0.035] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#F6F2EA]/55">ADR</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#C8A24A]/60 group-hover:text-[#E6CA7E] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
          <p
            data-testid="kpi-adr"
            className="font-serif text-2xl xl:text-3xl text-[#F6F2EA] mt-2 tabular-nums"
          >
            {formatINR(kpis.adr)}
          </p>
          <p className="text-[11px] text-[#F6F2EA]/50 mt-2">Avg. Daily Rate</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('finance')}
          className="text-left p-5 hover:bg-white/[0.035] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#F6F2EA]/55">RevPAR</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#C8A24A]/60 group-hover:text-[#E6CA7E] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
          <p
            data-testid="kpi-revpar"
            className="font-serif text-2xl xl:text-3xl text-[#E6CA7E] mt-2 tabular-nums"
          >
            {formatINR(kpis.revpar)}
          </p>
          <p className="text-[11px] text-[#F6F2EA]/50 mt-2">Rev / Avail. Room</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('pos')}
          className="text-left p-5 hover:bg-white/[0.035] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#F6F2EA]/55">POS &amp; KDS</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#C8A24A]/60 group-hover:text-[#E6CA7E] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
          <p
            data-testid="kpi-pending-kots"
            className="font-serif text-2xl xl:text-3xl text-[#F6F2EA] mt-2 tabular-nums"
          >
            {kpis.pendingKotCount}
            <span className="text-sm text-[#F6F2EA]/45 font-sans ml-1.5">KOTs</span>
          </p>
          <p className="text-[11px] text-amber-400 mt-2 tabular-nums">
            {kpis.activeTablesCount}/{kpis.totalTablesCount} Tables Active
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('banquet')}
          className="text-left p-5 hover:bg-white/[0.035] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#F6F2EA]/55">Banquet MICE</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#C8A24A]/60 group-hover:text-[#E6CA7E] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
          <p className="font-serif text-2xl xl:text-3xl text-[#F6F2EA] mt-2 tabular-nums">
            {state.banquetEvents.length}
          </p>
          <p className="text-[11px] text-[#F6F2EA]/50 mt-2 tabular-nums">
            {kpis.banquetTodayCount} Event Today
          </p>
        </button>
      </div>

      {/* Interactive Live Room Rack Matrix (Click Any Room to Inspect & Act Directly) */}
      <div data-testid="command-floor-matrix" className="erp-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6CA7E]">
              Live Room Rack Pulse · {state.rooms.length} Suites
            </p>
            <h3 className="font-serif text-xl sm:text-2xl text-[#F6F2EA] font-normal mt-0.5">
              Interactive Floor Matrix &amp; Instant Desk Control
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `All (${state.rooms.length})`],
                ['occupied', `Occupied (${state.rooms.filter((r) => r.status === 'occupied').length})`],
                [
                  'vacant_clean',
                  `Vacant (${state.rooms.filter((r) => r.status === 'vacant_clean').length})`,
                ],
                ['reserved', `Reserved (${state.rooms.filter((r) => r.status === 'reserved').length})`],
                [
                  'housekeeping',
                  `Dirty (${state.rooms.filter((r) => r.status === 'housekeeping').length})`,
                ],
              ] as const
            ).map(([statusKey, label]) => (
              <button
                key={statusKey}
                type="button"
                onClick={() => setRoomFilter(statusKey)}
                className={`px-2.5 py-1 text-[11px] border transition-colors whitespace-nowrap tabular-nums ${
                  roomFilter === statusKey
                    ? 'bg-[#C8A24A] text-[#08080A] border-[#C8A24A] font-semibold'
                    : 'bg-[#0A0A0B] text-[#F6F2EA]/65 border-white/10 hover:border-[#C8A24A]/50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
          {filteredRooms.map((room) => {
            const st = ROOM_STATUS_STYLE[room.status];
            const isSelected = selectedRoomNumber === room.number;
            return (
              <button
                key={room.number}
                type="button"
                data-testid={`matrix-room-${room.number}`}
                onClick={() =>
                  setSelectedRoomNumber((prev) => (prev === room.number ? null : room.number))
                }
                className={`erp-interactive-tile p-2.5 border text-left transition-all ${st.bg} ${
                  isSelected ? 'border-[#E6CA7E] ring-1 ring-[#E6CA7E]' : st.border
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-semibold text-[#F6F2EA] tabular-nums">
                    {room.number}
                  </span>
                  <span className={`text-[9px] uppercase tracking-wider font-mono ${st.text}`}>
                    {room.status === 'vacant_clean'
                      ? 'CLEAN'
                      : room.status === 'housekeeping'
                      ? 'DIRTY'
                      : room.status === 'maintenance'
                      ? 'OOO'
                      : room.status.slice(0, 3).toUpperCase()}
                  </span>
                </div>
                <p className="text-[10px] text-[#F6F2EA]/70 truncate mt-1">
                  {room.currentGuest?.guestName ?? st.label}
                </p>
              </button>
            );
          })}
        </div>

        {/* Inline Interactive Quick Room Inspector Drawer */}
        <AnimatePresence>
          {selectedRoom && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              data-testid="matrix-room-inspector"
              className="p-4 bg-[#0A0A0B] border border-[#C8A24A]/40 flex flex-wrap items-center justify-between gap-4 text-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-[#E6CA7E]">
                    Room {selectedRoom.number}
                  </span>
                  <span className="text-[#F6F2EA]/40">·</span>
                  <span className="text-[#F6F2EA]">
                    {state.roomCategories.find((c) => c.id === selectedRoom.categoryId)?.name ??
                      selectedRoom.categoryId}
                  </span>
                  <span className="text-[#F6F2EA]/40">·</span>
                  <span className={ROOM_STATUS_STYLE[selectedRoom.status].text}>
                    {ROOM_STATUS_STYLE[selectedRoom.status].label}
                  </span>
                </div>
                {selectedRoom.currentGuest && selectedRoomFolio ? (
                  <p className="text-[#F6F2EA]/65 tabular-nums">
                    Guest:{' '}
                    <strong className="text-[#F6F2EA]">{selectedRoom.currentGuest.guestName}</strong>{' '}
                    · Out {selectedRoom.currentGuest.checkOut} · Balance Due:{' '}
                    <span className="font-mono text-[#E6CA7E]">
                      {formatINR(selectedRoomFolio.pendingBalance)}
                    </span>
                  </p>
                ) : (
                  <p className="text-[#F6F2EA]/55">
                    Floor {selectedRoom.floor} · Ready for instant desk allocation or status update.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedRoom.status === 'housekeeping' && (
                  <button
                    type="button"
                    data-testid="matrix-mark-clean-btn"
                    onClick={() => {
                      updateRoomStatus(selectedRoom.number, 'vacant_clean');
                      flashAction(`Room ${selectedRoom.number} marked Vacant Clean & Ready!`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-semibold uppercase tracking-wider"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Clean Ready
                  </button>
                )}
                {selectedRoom.status === 'reserved' && (
                  <button
                    type="button"
                    onClick={() => {
                      checkInRoom(selectedRoom.number);
                      flashAction(`Checked in Room ${selectedRoom.number} live!`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#C8A24A] text-[#08080A] hover:bg-[#E6CA7E] text-[11px] font-semibold uppercase tracking-wider"
                  >
                    Check-In Now
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigateModule('rooms')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#C8A24A]/50 text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#08080A] text-[11px] font-semibold uppercase tracking-wider transition-colors"
                >
                  Open in PMS
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRoomNumber(null)}
                  aria-label="Close room inspector"
                  className="p-1.5 text-[#F6F2EA]/50 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {actionToast && (
          <div className="p-2.5 bg-emerald-950/45 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{actionToast}</span>
          </div>
        )}
      </div>

      {/* Quick-Launch Enterprise ERP Operations Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateModule('rooms')}
          className="erp-interactive-tile text-left p-4 bg-[#121215]/92 border border-white/10 group"
        >
          <div className="flex items-center justify-between">
            <BedDouble className="w-4 h-4 text-[#C8A24A]" />
            <span className="font-mono text-[10px] text-emerald-400 tabular-nums">
              {state.rooms.filter((r) => r.status === 'vacant_clean').length} Vacant Clean
            </span>
          </div>
          <p className="text-sm font-medium text-[#F6F2EA] mt-2.5 group-hover:text-[#E6CA7E]">
            Front Desk &amp; Walk-In
          </p>
          <p className="text-[11px] text-[#F6F2EA]/50 mt-0.5">KYC, Meal Plans &amp; Folios</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('housekeeping')}
          className="erp-interactive-tile text-left p-4 bg-[#121215]/92 border border-white/10 group"
        >
          <div className="flex items-center justify-between">
            <Sparkles className="w-4 h-4 text-[#C8A24A]" />
            <span className="font-mono text-[10px] text-amber-400 tabular-nums">
              {kpis.dirtyRoomsCount} Dirty · {kpis.openMaintenanceCount} Eng.
            </span>
          </div>
          <p className="text-sm font-medium text-[#F6F2EA] mt-2.5 group-hover:text-[#E6CA7E]">
            Housekeeping &amp; MEP
          </p>
          <p className="text-[11px] text-[#F6F2EA]/50 mt-0.5">Turnover, Repairs &amp; L&amp;F</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('channels')}
          className="erp-interactive-tile text-left p-4 bg-[#121215]/92 border border-white/10 group"
        >
          <div className="flex items-center justify-between">
            <Globe className="w-4 h-4 text-[#C8A24A]" />
            <span className="font-mono text-[10px] text-sky-300 tabular-nums">
              {activeChannelsCount}/{state.channels.length} Connected
            </span>
          </div>
          <p className="text-sm font-medium text-[#F6F2EA] mt-2.5 group-hover:text-[#E6CA7E]">
            Channel Manager &amp; CRS
          </p>
          <p className="text-[11px] text-[#F6F2EA]/50 mt-0.5">OTAs, Stop-Sell &amp; BAR</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('inventory')}
          className="erp-interactive-tile text-left p-4 bg-[#121215]/92 border border-white/10 group"
        >
          <div className="flex items-center justify-between">
            <Package className="w-4 h-4 text-[#C8A24A]" />
            <span className="font-mono text-[10px] text-amber-400 tabular-nums">
              {kpis.lowStockCount} Reorder Alerts
            </span>
          </div>
          <p className="text-sm font-medium text-[#F6F2EA] mt-2.5 group-hover:text-[#E6CA7E]">
            Procurement &amp; GRN
          </p>
          <p className="text-[11px] text-[#F6F2EA]/50 mt-0.5">Stores, POs &amp; Vendors</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('crm')}
          className="erp-interactive-tile text-left p-4 bg-[#121215]/92 border border-white/10 group"
        >
          <div className="flex items-center justify-between">
            <Users className="w-4 h-4 text-[#C8A24A]" />
            <span className="font-mono text-[10px] text-[#E6CA7E] tabular-nums">
              {state.guestProfiles.length} Guests · {state.corporateAccounts.length} Corp
            </span>
          </div>
          <p className="text-sm font-medium text-[#F6F2EA] mt-2.5 group-hover:text-[#E6CA7E]">
            Guest CRM &amp; B2B
          </p>
          <p className="text-[11px] text-[#F6F2EA]/50 mt-0.5">VIP Profiles &amp; Credit AR</p>
        </button>
      </div>

      {/* Interactive Revenue Ledger + Searchable Live Property Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 erp-panel p-6 sm:p-7 space-y-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6CA7E]">
                Interactive Revenue Mix
              </p>
              <h3 className="font-serif text-2xl text-[#F6F2EA] font-normal mt-0.5">
                Rooms, Dining &amp; Banquet Collections
              </h3>
            </div>
            {focusedSegment ? (
              <button
                type="button"
                onClick={() => onNavigateModule(focusedSegment.targetModule)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#C8A24A]/50 text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#08080A] text-[11px] font-semibold uppercase tracking-wider transition-colors"
              >
                Open {focusedSegment.shortLabel}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="font-mono text-xs text-[#E6CA7E]/75">Select Department</span>
            )}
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
                        ? 'bg-white/[0.045] border-[#C8A24A]/65'
                        : 'border-transparent hover:bg-white/[0.025] hover:border-white/10'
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

              <div className="pt-4 border-t border-white/10 flex flex-wrap gap-5 px-3">
                <button
                  type="button"
                  onClick={() => onNavigateModule('rooms')}
                  className="inline-flex items-center gap-1 text-xs text-[#E6CA7E] hover:underline underline-offset-4"
                >
                  Room Folios <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateModule('finance')}
                  className="inline-flex items-center gap-1 text-xs text-[#E6CA7E] hover:underline underline-offset-4"
                >
                  GST Ledger &amp; Night Audit <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateModule('whatsapp')}
                  className="inline-flex items-center gap-1 text-xs text-[#E6CA7E] hover:underline underline-offset-4"
                >
                  WhatsApp Daily P&amp;L <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Searchable & Filterable Live Property Stream */}
        <div className="lg:col-span-5 erp-panel p-6 sm:p-7 flex flex-col">
          <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-3.5 gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6CA7E]">
                Live Audit Stream
              </p>
              <h3 className="font-serif text-2xl text-[#F6F2EA] font-normal mt-0.5">
                Real-Time ERP Operations
              </h3>
            </div>
            <span className="font-mono text-xs text-[#F6F2EA]/50 tabular-nums shrink-0">
              {filteredStream.length} Events
            </span>
          </div>

          <div className="relative mb-3">
            <Search className="w-3.5 h-3.5 text-[#F6F2EA]/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={streamQuery}
              onChange={(e) => setStreamQuery(e.target.value)}
              placeholder="Filter live operations by guest, room, or KOT…"
              aria-label="Filter live audit stream"
              className="w-full pl-8 pr-3 py-1.5 bg-[#0A0A0B] border border-white/12 text-xs text-[#F6F2EA] placeholder:text-[#F6F2EA]/38 focus:outline-none focus:border-[#C8A24A]/60"
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 pb-3 mb-3.5 border-b border-white/10">
            {STREAM_FILTERS.map((mod) => {
              const active = streamFilter === mod;
              return (
                <button
                  key={mod}
                  type="button"
                  onClick={() => setStreamFilter(mod)}
                  className={`relative pb-1 text-[10px] uppercase tracking-[0.13em] transition-colors whitespace-nowrap shrink-0 ${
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

          <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
            {filteredStream.length === 0 ? (
              <div className="py-8 text-center space-y-1.5">
                <AlertTriangle className="w-4 h-4 text-[#C8A24A]/60 mx-auto" />
                <p className="text-xs text-[#F6F2EA]/45">
                  No recent operations match this filter.
                </p>
              </div>
            ) : (
              filteredStream.slice(0, 12).map((ev) => (
                <div
                  key={ev.id}
                  className="pb-3 border-b border-white/10 last:border-b-0 flex items-start justify-between gap-3"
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

      {/* ENTERPRISE ERP COMPARISON DRAWER */}
      <AnimatePresence>
        {comparisonOpen && (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="erp-compare-title"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-2xl bg-[#121215] text-[#F6F2EA] h-full overflow-y-auto border-l border-white/15 p-7 space-y-6"
            >
              <div className="flex items-start justify-between border-b border-white/10 pb-5">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                    Full-Stack Hospitality ERP Benchmark
                  </p>
                  <h3 id="erp-compare-title" className="font-serif text-3xl font-normal mt-1">
                    AurestaOS Enterprise vs Legacy Point Tools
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
                {ERP_COMPARISON.map((row) => (
                  <div key={row.capability} className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-3 text-xs font-semibold uppercase tracking-wider text-[#E6CA7E]">
                      {row.capability}
                    </div>
                    <div className="sm:col-span-5 text-xs text-[#F6F2EA] flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{row.auresta}</span>
                    </div>
                    <div className="sm:col-span-4 text-xs text-[#F6F2EA]/50">
                      Legacy POS: {row.legacy}
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 bg-[#0A0A0B] border border-[#C8A24A]/25 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-2 text-[#E6CA7E]">
                  <CalendarDays className="w-4 h-4" />
                  <span>All 11 ERP Modules Share One Real-Time Differential Cloud Database</span>
                </div>
                <button
                  type="button"
                  onClick={() => setComparisonOpen(false)}
                  className="px-4 py-2 bg-[#C8A24A] text-[#08080A] font-semibold uppercase tracking-wider"
                >
                  Return to Command
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

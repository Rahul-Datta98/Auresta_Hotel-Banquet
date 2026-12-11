import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarRange,
  CheckCircle2,
  Cpu,
  FileSpreadsheet,
  Moon,
  Search,
  ShieldCheck,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { LiveEvent, OSModule, RoomStatus } from '../../types/hotel';
import { useAurestaStore } from '../../store/useAurestaStore';
import {
  calculateDashboardKpis,
  calculateRoomFolioSummary,
  formatINR,
} from '../../utils/hotelLogic';
import {
  analyzeOperationalPrecision,
  AutomationExecutionSummary,
} from '../../utils/erpAutomationEngine';
import { buildTapeChartGrid } from '../../utils/erpIntelligenceEngine';
import { PreCheckInKycModal } from './GuestKycVerificationPanel';
import { ExecutiveFlashReportModal } from './ExecutiveFlashReportModal';

interface CommandDashboardProps {
  onNavigateModule: (mod: OSModule) => void;
  onOpenTapeChart?: () => void;
}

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
    border: 'border-[#09090B]/35',
    bg: 'bg-[#F4F4F5]',
    text: 'text-[#09090B]',
  },
  vacant_clean: {
    label: 'Vacant Clean',
    border: 'border-emerald-200',
    bg: 'bg-emerald-50/70',
    text: 'text-emerald-800',
  },
  reserved: {
    label: 'Reserved',
    border: 'border-sky-200',
    bg: 'bg-sky-50/70',
    text: 'text-sky-800',
  },
  housekeeping: {
    label: 'Dirty / HK',
    border: 'border-amber-200',
    bg: 'bg-amber-50/80',
    text: 'text-amber-900',
  },
  maintenance: {
    label: 'Out of Order',
    border: 'border-rose-200',
    bg: 'bg-rose-50/80',
    text: 'text-rose-800',
  },
};

export function CommandDashboard({
  onNavigateModule,
  onOpenTapeChart,
}: CommandDashboardProps) {
  const {
    state,
    updateRoomStatus,
    checkInRoom,
    runSmartAutoPilot,
    applyDynamicYieldRates,
  } = useAurestaStore();
  const [activeSegmentKey, setActiveSegmentKey] = useState<string | null>(null);
  const [streamFilter, setStreamFilter] = useState<'All' | LiveEvent['module']>('All');
  const [streamQuery, setStreamQuery] = useState('');
  const [roomFilter, setRoomFilter] = useState<'all' | RoomStatus>('all');
  const [selectedRoomNumber, setSelectedRoomNumber] = useState<string | null>(null);
  const [kycGateRoomNumber, setKycGateRoomNumber] = useState<string | null>(null);
  const [showFlashModal, setShowFlashModal] = useState(false);
  const [selectedForecastDate, setSelectedForecastDate] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [autoPilotResult, setAutoPilotResult] = useState<AutomationExecutionSummary | null>(null);
  const [yieldNotice, setYieldNotice] = useState<string | null>(null);

  const kycGateRoom = useMemo(
    () => state.rooms.find((r) => r.number === kycGateRoomNumber) ?? null,
    [state.rooms, kycGateRoomNumber]
  );

  const kpis = useMemo(() => calculateDashboardKpis(state, state.businessDate), [state]);
  const precision = useMemo(() => analyzeOperationalPrecision(state), [state]);
  const forecastTape = useMemo(
    () => buildTapeChartGrid(state.rooms, state.roomCategories, state.businessDate, 7),
    [state.rooms, state.roomCategories, state.businessDate]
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

  const segments = useMemo(() => {
    const total = Math.max(1, kpis.totalRevenue);
    const roomPct = Math.round((kpis.roomRevenue / total) * 100);
    const fnbPct = Math.round((kpis.fnbRevenue / total) * 100);
    return [
      {
        key: 'rooms',
        shortLabel: 'ROOMS',
        label: 'Room Tariff & Add-ons',
        amount: kpis.roomRevenue,
        pct: roomPct,
        color: '#09090B',
        targetModule: 'rooms' as OSModule,
      },
      {
        key: 'fnb',
        shortLabel: 'DINING',
        label: 'Restaurant & In-Room Dining',
        amount: kpis.fnbRevenue,
        pct: fnbPct,
        color: '#047857',
        targetModule: 'pos' as OSModule,
      },
      {
        key: 'banquet',
        shortLabel: 'BANQUET',
        label: 'Banquet Collections',
        amount: kpis.banquetRevenue,
        pct: Math.max(0, 100 - roomPct - fnbPct),
        color: '#71717A',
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

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  return (
    <div className="space-y-4">
      {/* Compact Desktop Software View Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-xl font-semibold text-[#09090B] tracking-tight">Dashboard</h1>
          <span className="font-mono text-xs text-[#71717A] tabular-nums">
            {state.businessDate}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="open-flash-report-btn"
            onClick={() => setShowFlashModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-[#D4D4D8] text-[#09090B] hover:border-[#09090B] text-xs font-medium transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Daily Flash Report
          </button>
          <button
            type="button"
            onClick={() => onNavigateModule('finance')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#09090B] text-white hover:bg-[#27272A] text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Moon className="w-3.5 h-3.5" />
            Night Audit
          </button>
        </div>
      </div>

      {/* 6-Column Primary KPI Strip */}
      <div className="erp-panel grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-[#E4E4E7] overflow-hidden">
        <div className="p-4 bg-[#FAFAFA]">
          <p className="text-[11px] font-medium text-[#52525B]">Gross Revenue</p>
          <p
            data-testid="kpi-total-revenue"
            className="font-mono text-xl font-semibold text-[#09090B] mt-1 tabular-nums"
          >
            {formatINR(kpis.totalRevenue)}
          </p>
          <p className="text-[11px] text-[#71717A] mt-1">Rooms · F&amp;B · Banquet</p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateModule('rooms')}
          className="text-left p-4 hover:bg-[#FAFAFA] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-[#52525B]">Occupancy</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#A1A1AA] group-hover:text-[#09090B]" />
          </div>
          <p
            data-testid="kpi-occupancy"
            className="font-mono text-xl font-semibold text-[#09090B] mt-1 tabular-nums"
          >
            {kpis.occupancyPct}%
          </p>
          <div className="mt-1.5 h-1 w-full rounded-full bg-[#E4E4E7] overflow-hidden">
            <div
              className="h-full bg-[#09090B] transition-all duration-300"
              style={{ width: `${kpis.occupancyPct}%` }}
            />
          </div>
          <p className="text-[11px] text-[#71717A] mt-1 tabular-nums">
            {kpis.occupiedCount}/{kpis.totalRooms} rooms
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('channels')}
          className="text-left p-4 hover:bg-[#FAFAFA] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-[#52525B]">ADR</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#A1A1AA] group-hover:text-[#09090B]" />
          </div>
          <p
            data-testid="kpi-adr"
            className="font-mono text-xl font-semibold text-[#09090B] mt-1 tabular-nums"
          >
            {formatINR(kpis.adr)}
          </p>
          <p className="text-[11px] text-[#71717A] mt-1">Avg. Daily Rate</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('finance')}
          className="text-left p-4 hover:bg-[#FAFAFA] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-[#52525B]">RevPAR</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#A1A1AA] group-hover:text-[#09090B]" />
          </div>
          <p
            data-testid="kpi-revpar"
            className="font-mono text-xl font-semibold text-[#09090B] mt-1 tabular-nums"
          >
            {formatINR(kpis.revpar)}
          </p>
          <p className="text-[11px] text-[#71717A] mt-1">Rev / Avail. Room</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('pos')}
          className="text-left p-4 hover:bg-[#FAFAFA] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-[#52525B]">Active KOTs</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#A1A1AA] group-hover:text-[#09090B]" />
          </div>
          <p
            data-testid="kpi-pending-kots"
            className="font-mono text-xl font-semibold text-[#09090B] mt-1 tabular-nums"
          >
            {kpis.pendingKotCount}
          </p>
          <p className="text-[11px] text-amber-800 mt-1 tabular-nums">
            {kpis.activeTablesCount}/{kpis.totalTablesCount} tables busy
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('banquet')}
          className="text-left p-4 hover:bg-[#FAFAFA] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-[#52525B]">Banquets</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#A1A1AA] group-hover:text-[#09090B]" />
          </div>
          <p className="font-mono text-xl font-semibold text-[#09090B] mt-1 tabular-nums">
            {state.banquetEvents.length}
          </p>
          <p className="text-[11px] text-[#71717A] mt-1 tabular-nums">
            {kpis.banquetTodayCount} scheduled today
          </p>
        </button>
      </div>

      {/* Automation & Yield Control Strip */}
      <section
        data-testid="erp-precision-autopilot-panel"
        aria-label="Operations Automation"
        className="erp-panel overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-[#E4E4E7] bg-[#FAFAFA] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#09090B]">
              <Cpu className="w-3.5 h-3.5" />
              Operations Auto-Pilot
            </span>
            <span
              data-testid="erp-precision-score"
              className={`px-2 py-0.5 rounded text-[11px] font-mono font-medium border tabular-nums ${
                precision.precisionScorePct >= 90
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : precision.precisionScorePct >= 70
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {precision.precisionScorePct}% Precision
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-[#52525B] tabular-nums">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              {precision.totalFolioLinesChecked} GST lines · {precision.folioDiscrepancies} errors
            </span>
          </div>

          <button
            type="button"
            data-testid="run-smart-autopilot-btn"
            onClick={() => {
              const summary = runSmartAutoPilot();
              setYieldNotice(null);
              setAutoPilotResult(summary);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#09090B] text-white hover:bg-[#27272A] text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Zap className="w-3.5 h-3.5" />
            {precision.totalAutomatedActionsPending > 0
              ? `Run Auto-Pilot (${precision.totalAutomatedActionsPending})`
              : 'Run Auto-Pilot'}
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#E4E4E7] bg-white">
          <button
            type="button"
            onClick={() => onNavigateModule('housekeeping')}
            className="text-left px-4 py-3 hover:bg-[#FAFAFA] transition-colors group"
          >
            <div className="flex items-center justify-between text-[11px] text-[#52525B]">
              <span>Dirty Rooms</span>
              <ArrowUpRight className="w-3 h-3 text-[#A1A1AA] group-hover:text-[#09090B]" />
            </div>
            <p
              data-testid="autopilot-dirty-pending"
              className="font-mono text-lg font-semibold text-[#09090B] mt-0.5 tabular-nums"
            >
              {precision.pendingDirtyRoomNumbers.length}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateModule('inventory')}
            className="text-left px-4 py-3 hover:bg-[#FAFAFA] transition-colors group"
          >
            <div className="flex items-center justify-between text-[11px] text-[#52525B]">
              <span>Low-Stock POs</span>
              <ArrowUpRight className="w-3 h-3 text-[#A1A1AA] group-hover:text-[#09090B]" />
            </div>
            <p
              data-testid="autopilot-po-pending"
              className="font-mono text-lg font-semibold text-[#09090B] mt-0.5 tabular-nums"
            >
              {precision.lowStockNeedingPo.length}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateModule('pos')}
            className="text-left px-4 py-3 hover:bg-[#FAFAFA] transition-colors group"
          >
            <div className="flex items-center justify-between text-[11px] text-[#52525B]">
              <span>Unbilled Room KOTs</span>
              <ArrowUpRight className="w-3 h-3 text-[#A1A1AA] group-hover:text-[#09090B]" />
            </div>
            <p
              data-testid="autopilot-kot-pending"
              className="font-mono text-lg font-semibold text-[#09090B] mt-0.5 tabular-nums"
            >
              {precision.readyRoomKotsToPost.length}
              {precision.unbilledRoomKotValue > 0 && (
                <span className="text-xs font-normal text-[#71717A] ml-1.5">
                  ({formatINR(precision.unbilledRoomKotValue)})
                </span>
              )}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateModule('concierge')}
            className="text-left px-4 py-3 hover:bg-[#FAFAFA] transition-colors group"
          >
            <div className="flex items-center justify-between text-[11px] text-[#52525B]">
              <span>QR Tickets</span>
              <ArrowUpRight className="w-3 h-3 text-[#A1A1AA] group-hover:text-[#09090B]" />
            </div>
            <p
              data-testid="autopilot-qr-pending"
              className="font-mono text-lg font-semibold text-[#09090B] mt-0.5 tabular-nums"
            >
              {precision.newConciergeRequests.length}
            </p>
          </button>
        </div>

        {/* Dynamic BAR Yield Strip */}
        <div className="px-4 py-2.5 border-t border-[#E4E4E7] bg-[#FAFAFA] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <TrendingUp className="w-3.5 h-3.5 text-[#52525B] shrink-0" />
            <span className="font-medium text-[#09090B] truncate">
              BAR Yield: {precision.dynamicYield.label}
            </span>
            <span className="hidden md:inline text-[#71717A] truncate">
              · {precision.dynamicYield.rationale}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {precision.dynamicYield.suggestedDeltaPct !== 0 ? (
              <button
                type="button"
                data-testid="apply-dynamic-yield-btn"
                onClick={() => {
                  const res = applyDynamicYieldRates(precision.dynamicYield.suggestedDeltaPct);
                  setAutoPilotResult(null);
                  setYieldNotice(res.message);
                }}
                className="px-2.5 py-1 rounded bg-[#09090B] text-white hover:bg-[#27272A] text-[11px] font-medium transition-colors whitespace-nowrap"
              >
                Apply {precision.dynamicYield.suggestedDeltaPct > 0 ? '+' : ''}
                {precision.dynamicYield.suggestedDeltaPct}% BAR
              </button>
            ) : (
              <>
                <button
                  type="button"
                  data-testid="apply-dynamic-yield-btn"
                  onClick={() => {
                    const res = applyDynamicYieldRates(10);
                    setAutoPilotResult(null);
                    setYieldNotice(res.message);
                  }}
                  className="px-2.5 py-1 rounded bg-white border border-[#D4D4D8] text-[#09090B] hover:border-[#09090B] text-[11px] font-medium transition-colors whitespace-nowrap"
                >
                  +10% Surge BAR
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = applyDynamicYieldRates(-8);
                    setAutoPilotResult(null);
                    setYieldNotice(res.message);
                  }}
                  className="px-2.5 py-1 rounded bg-white border border-[#E4E4E7] text-[#52525B] hover:border-[#09090B] hover:text-[#09090B] text-[11px] font-medium transition-colors whitespace-nowrap"
                >
                  -8% Boost
                </button>
              </>
            )}
          </div>
        </div>

        {(autoPilotResult || yieldNotice) && (
          <div
            role="status"
            data-testid="autopilot-execution-summary"
            className="px-4 py-2.5 border-t border-emerald-200 bg-emerald-50 text-xs text-emerald-900 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span className="font-medium truncate">
                {autoPilotResult ? autoPilotResult.summaryLine : yieldNotice}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setAutoPilotResult(null);
                setYieldNotice(null);
              }}
              aria-label="Dismiss notice"
              className="p-0.5 text-emerald-800 hover:text-emerald-950"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Live Room Rack Matrix */}
      <div data-testid="command-floor-matrix" className="erp-panel p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] pb-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-sm font-semibold text-[#09090B]">Live Room Rack</h2>
            <span className="font-mono text-xs text-[#71717A] tabular-nums">
              {state.rooms.length} rooms
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1">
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
                className={`px-2.5 py-1 rounded text-[11px] border transition-colors whitespace-nowrap tabular-nums ${
                  roomFilter === statusKey
                    ? 'bg-[#09090B] text-white border-[#09090B] font-medium'
                    : 'bg-[#FAFAFA] text-[#52525B] border-[#E4E4E7] hover:border-[#09090B]'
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
                className={`erp-interactive-tile p-2.5 border text-left ${st.bg} ${
                  isSelected ? 'border-[#09090B] ring-1 ring-[#09090B]' : st.border
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-semibold text-[#09090B] tabular-nums">
                    {room.number}
                  </span>
                  <span className={`text-[9px] uppercase font-mono font-medium ${st.text}`}>
                    {room.status === 'vacant_clean'
                      ? 'CLEAN'
                      : room.status === 'housekeeping'
                      ? 'DIRTY'
                      : room.status === 'maintenance'
                      ? 'OOO'
                      : room.status.slice(0, 3).toUpperCase()}
                  </span>
                </div>
                <p className="text-[11px] text-[#52525B] truncate mt-1">
                  {room.currentGuest?.guestName ?? st.label}
                </p>
              </button>
            );
          })}
        </div>

        {/* Inline Room Inspector */}
        <AnimatePresence>
          {selectedRoom && (
            <motion.div
              initial={{ opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.12 }}
              data-testid="matrix-room-inspector"
              className="p-3.5 rounded-md bg-[#FAFAFA] border border-[#D4D4D8] flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-[#09090B]">
                    Room {selectedRoom.number}
                  </span>
                  <span className="text-[#A1A1AA]">·</span>
                  <span className="text-[#27272A]">
                    {state.roomCategories.find((c) => c.id === selectedRoom.categoryId)?.name ??
                      selectedRoom.categoryId}
                  </span>
                  <span className="text-[#A1A1AA]">·</span>
                  <span className={`font-medium ${ROOM_STATUS_STYLE[selectedRoom.status].text}`}>
                    {ROOM_STATUS_STYLE[selectedRoom.status].label}
                  </span>
                </div>
                {selectedRoom.currentGuest && selectedRoomFolio ? (
                  <p className="text-[#52525B] tabular-nums">
                    <strong className="text-[#09090B]">{selectedRoom.currentGuest.guestName}</strong>{' '}
                    · Out {selectedRoom.currentGuest.checkOut} · Due:{' '}
                    <span className="font-mono font-medium text-[#09090B]">
                      {formatINR(selectedRoomFolio.pendingBalance)}
                    </span>
                  </p>
                ) : (
                  <p className="text-[#52525B]">Floor {selectedRoom.floor}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedRoom.status === 'housekeeping' && (
                  <button
                    type="button"
                    data-testid="matrix-mark-clean-btn"
                    onClick={() => {
                      updateRoomStatus(selectedRoom.number, 'vacant_clean');
                      flashAction(`Room ${selectedRoom.number} marked Vacant Clean.`);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-medium"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Clean
                  </button>
                )}
                {selectedRoom.status === 'reserved' && (
                  <button
                    type="button"
                    data-testid="matrix-checkin-btn"
                    onClick={() => {
                      if (
                        selectedRoom.currentGuest?.kycStatus === 'verified' &&
                        selectedRoom.currentGuest?.kycVaultRecordId
                      ) {
                        checkInRoom(selectedRoom.number);
                        flashAction(`Checked in Room ${selectedRoom.number}.`);
                      } else {
                        setKycGateRoomNumber(selectedRoom.number);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#09090B] text-white hover:bg-[#27272A] text-xs font-medium"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {selectedRoom.currentGuest?.kycStatus === 'verified'
                      ? 'Check-In'
                      : 'Verify ID & Check-In'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigateModule('rooms')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-white border border-[#D4D4D8] text-[#09090B] hover:border-[#09090B] text-xs font-medium transition-colors"
                >
                  Open PMS
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRoomNumber(null)}
                  aria-label="Close room inspector"
                  className="p-1 text-[#71717A] hover:text-[#09090B]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {actionToast && (
          <div className="p-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{actionToast}</span>
          </div>
        )}
      </div>

      {/* Revenue Breakdown + Live Activity Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 erp-panel p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
            <h2 className="text-sm font-semibold text-[#09090B]">Revenue Mix</h2>
            {focusedSegment ? (
              <button
                type="button"
                onClick={() => onNavigateModule(focusedSegment.targetModule)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#09090B] text-white text-[11px] font-medium"
              >
                Open {focusedSegment.shortLabel}
                <ArrowUpRight className="w-3 h-3" />
              </button>
            ) : (
              <span className="font-mono text-[11px] text-[#71717A]">Click segment to filter</span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            <div className="sm:col-span-5 flex items-center justify-center">
              <svg
                viewBox="0 0 160 160"
                className="w-44 h-44"
                role="img"
                aria-label="Revenue breakdown chart"
              >
                <circle cx="80" cy="80" r={radius} fill="none" stroke="#F4F4F5" strokeWidth="14" />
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
                      strokeWidth={isFocused ? 17 : 14}
                      opacity={dimmed ? 0.28 : 1}
                      strokeDasharray={`${dashLength} ${circumference - dashLength}`}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 80 80)"
                      className="cursor-pointer transition-all duration-200"
                      onClick={() =>
                        setActiveSegmentKey((prev) => (prev === seg.key ? null : seg.key))
                      }
                    />
                  );
                })}
                <text
                  x="80"
                  y="73"
                  textAnchor="middle"
                  fill="#71717A"
                  fontSize="8"
                  fontWeight="600"
                  letterSpacing="1"
                >
                  {focusedSegment ? focusedSegment.shortLabel : 'TOTAL'}
                </text>
                <text
                  x="80"
                  y="92"
                  textAnchor="middle"
                  fill="#09090B"
                  fontSize="13.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                >
                  {formatINR(focusedSegment ? focusedSegment.amount : kpis.totalRevenue)}
                </text>
              </svg>
            </div>

            <div className="sm:col-span-7 space-y-2.5">
              {segments.map((seg) => {
                const isFocused = activeSegmentKey === seg.key;
                return (
                  <button
                    key={seg.key}
                    type="button"
                    onClick={() =>
                      setActiveSegmentKey((prev) => (prev === seg.key ? null : seg.key))
                    }
                    className={`w-full text-left p-2.5 rounded-md border transition-colors space-y-1.5 ${
                      isFocused
                        ? 'bg-[#FAFAFA] border-[#09090B]'
                        : 'border-transparent hover:bg-[#FAFAFA] hover:border-[#E4E4E7]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#27272A] font-medium">{seg.label}</span>
                      <span className="font-mono text-[#09090B] font-medium tabular-nums">
                        {formatINR(seg.amount)}{' '}
                        <span className="text-[#71717A] font-normal">({seg.pct}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#F4F4F5] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(3, seg.pct)}%`, backgroundColor: seg.color }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Audit Stream */}
        <div className="lg:col-span-5 erp-panel p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3 mb-3 gap-2">
            <h2 className="text-sm font-semibold text-[#09090B]">Recent Activity</h2>
            <span className="font-mono text-[11px] text-[#71717A] tabular-nums shrink-0">
              {filteredStream.length} events
            </span>
          </div>

          <div className="relative mb-2.5">
            <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={streamQuery}
              onChange={(e) => setStreamQuery(e.target.value)}
              placeholder="Filter activity…"
              aria-label="Filter live activity"
              className="w-full pl-8 pr-3 py-1.5 bg-[#FAFAFA] border border-[#E4E4E7] text-xs text-[#09090B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#09090B]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 pb-2.5 mb-2.5 border-b border-[#E4E4E7]">
            {STREAM_FILTERS.map((mod) => {
              const active = streamFilter === mod;
              return (
                <button
                  key={mod}
                  type="button"
                  onClick={() => setStreamFilter(mod)}
                  className={`px-2 py-0.5 rounded text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#09090B] text-white font-medium'
                      : 'text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#09090B]'
                  }`}
                >
                  {mod}
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
            {filteredStream.length === 0 ? (
              <div className="py-6 text-center space-y-1">
                <AlertTriangle className="w-4 h-4 text-[#71717A] mx-auto" />
                <p className="text-xs text-[#71717A]">No matching events.</p>
              </div>
            ) : (
              filteredStream.slice(0, 12).map((ev) => (
                <div
                  key={ev.id}
                  className="pb-2.5 border-b border-[#F4F4F5] last:border-b-0 flex items-start justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] text-[#71717A]">
                      <span className="font-medium text-[#27272A]">{ev.module}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{ev.timestamp}</span>
                    </div>
                    <p className="text-xs text-[#09090B] font-medium mt-0.5">{ev.title}</p>
                    <p className="text-[11px] text-[#71717A] truncate">{ev.detail}</p>
                  </div>
                  {typeof ev.amount === 'number' && (
                    <span className="font-mono text-xs font-medium text-[#09090B] tabular-nums shrink-0 mt-0.5">
                      {formatINR(ev.amount)}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 7-Day Occupancy & Room Revenue Pickup Forecast */}
      <div data-testid="dashboard-7day-forecast" className="erp-panel p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] pb-3">
          <div className="flex items-center gap-2">
            <CalendarRange className="w-4 h-4 text-[#09090B]" />
            <h2 className="text-sm font-semibold text-[#09090B]">
              7-Day Occupancy &amp; Pickup Forecast
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-mono text-[#52525B] tabular-nums">
              Avg <strong className="text-[#09090B]">{forecastTape.avgSevenDayOccupancyPct}%</strong>
            </span>
            <span className="font-mono text-[#52525B] tabular-nums">
              7D Pickup{' '}
              <strong className="text-[#09090B]">
                {formatINR(forecastTape.sevenDayProjectedRoomRevenue)}
              </strong>
            </span>
            <button
              type="button"
              data-testid="dashboard-open-tape-chart-btn"
              onClick={() => (onOpenTapeChart ? onOpenTapeChart() : onNavigateModule('rooms'))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D4D4D8] bg-white text-[11px] font-medium text-[#09090B] hover:border-[#09090B] transition-colors"
            >
              Open Tape Chart
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {forecastTape.dayMetrics.map((day) => {
            const isSelected = selectedForecastDate === day.date || (!selectedForecastDate && day.isToday);
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => setSelectedForecastDate(day.date)}
                className={`text-left p-3 rounded-md border transition-colors ${
                  isSelected
                    ? 'bg-[#09090B] text-white border-[#09090B]'
                    : 'bg-[#FAFAFA] text-[#09090B] border-[#E4E4E7] hover:border-[#09090B]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold">
                    {day.dayShort} {day.dayNum}
                  </span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      isSelected ? 'text-zinc-300' : 'text-[#71717A]'
                    }`}
                  >
                    {day.monthShort}
                  </span>
                </div>

                {/* Vertical occupancy gauge bar */}
                <div className="mt-2.5 h-10 flex items-end">
                  <div
                    className={`w-full rounded-xs overflow-hidden h-full flex items-end ${
                      isSelected ? 'bg-white/15' : 'bg-[#E4E4E7]'
                    }`}
                  >
                    <div
                      className={`w-full transition-all duration-300 ${
                        isSelected ? 'bg-white' : 'bg-[#09090B]'
                      }`}
                      style={{ height: `${Math.max(8, day.occupancyPct)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-2 flex items-baseline justify-between font-mono tabular-nums">
                  <span className="text-sm font-semibold">{day.occupancyPct}%</span>
                  <span
                    className={`text-[10px] ${
                      isSelected ? 'text-emerald-300' : 'text-emerald-700'
                    }`}
                  >
                    {day.availableCount} free
                  </span>
                </div>
                <div
                  className={`mt-0.5 font-mono text-[10px] tabular-nums ${
                    isSelected ? 'text-zinc-300' : 'text-[#52525B]'
                  }`}
                >
                  {formatINR(day.projectedRoomRevenue)}
                </div>
                <div
                  className={`mt-0.5 font-mono text-[9px] tabular-nums ${
                    isSelected ? 'text-zinc-400' : 'text-[#71717A]'
                  }`}
                >
                  +{day.arrivalsCount} arr · -{day.departuresCount} dep
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <PreCheckInKycModal
        room={kycGateRoom}
        onClose={() => setKycGateRoomNumber(null)}
        onCompleted={(record, roomNumber) => {
          setKycGateRoomNumber(null);
          flashAction(
            `ID Verified (${record.documentType} ${record.maskedNumber}) & Room ${roomNumber} Checked In.`
          );
        }}
      />

      <ExecutiveFlashReportModal
        open={showFlashModal}
        onClose={() => setShowFlashModal(false)}
      />
    </div>
  );
}

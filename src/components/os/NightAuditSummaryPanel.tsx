import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BedDouble,
  CheckCircle2,
  Download,
  Moon,
  ReceiptIndianRupee,
  UtensilsCrossed,
} from 'lucide-react';
import { useAurestaStore } from '../../store/useAurestaStore';
import { advanceBusinessDate, formatINR } from '../../utils/hotelLogic';
import { buildDailyNightAuditSummary } from '../../utils/nightAuditEngine';
import {
  BILLING_TAP_SPRING,
  SettlementReceiptBanner,
  SpringCurrencyCounter,
} from '../ui/SpringCurrencyCounter';

interface NightAuditSummaryPanelProps {
  /** Indicates whether this shared tab is opened inside PMS or Finance for contextual copy */
  contextModule: 'pms' | 'finance';
  /** Optional callback to notify parent modules after a closeout completes */
  onAuditCompleted?: (message: string) => void;
}

/**
 * Shared, plain-English Night Audit Summary Tab mounted in BOTH Front Office PMS
 * and Finance modules. Automatically aggregates daily room revenues, POS sales,
 * banquet totals, and Indian GST splits (5%/12%/18% & CGST/SGST) for 1-click day closeout.
 */
export function NightAuditSummaryPanel({
  contextModule,
  onAuditCompleted,
}: NightAuditSummaryPanelProps) {
  const { state, activeOperator, runNightAudit } = useAurestaStore();
  const prop = state.propertyConfig;

  const [autoSettleOpenKots, setAutoSettleOpenKots] = useState(true);
  const [detailTab, setDetailTab] = useState<'rooms' | 'pos' | 'taxes'>('rooms');
  const [auditorName, setAuditorName] = useState(
    `${activeOperator.fullName} · ${activeOperator.role}`
  );
  const [auditNotes, setAuditNotes] = useState('');
  const [lastClosedSummary, setLastClosedSummary] = useState<{
    closedDate: string;
    nextDate: string;
    totalRevenue: number;
    details: string;
  } | null>(null);

  const summary = useMemo(
    () => buildDailyNightAuditSummary(state, autoSettleOpenKots),
    [state, autoSettleOpenKots]
  );

  const nextBusinessDate = useMemo(
    () => advanceBusinessDate(state.businessDate, 1),
    [state.businessDate]
  );

  const handleCloseDay = () => {
    const prevDate = state.businessDate;
    const snap = runNightAudit(auditorName, auditNotes, { autoSettleOpenKots });
    const nextDate = advanceBusinessDate(prevDate, 1);
    const detailLine = `${snap.occupiedRooms} rooms billed · ${
      snap.posTicketsClosed ?? 0
    } open POS bills closed · GST ${formatINR(snap.totalGstCollected)} · Date rolled to ${nextDate}`;

    setLastClosedSummary({
      closedDate: snap.businessDate,
      nextDate,
      totalRevenue: snap.totalRevenue,
      details: detailLine,
    });
    setAuditNotes('');
    onAuditCompleted?.(
      `Night Audit completed for ${snap.businessDate}: Closed ${formatINR(
        snap.totalRevenue
      )} total revenue & rolled Business Date to ${nextDate}.`
    );
  };

  const handleExportAuditCsv = () => {
    const headers = [
      'Business Date',
      'Executed At',
      'Auditor',
      'Occupied Rooms',
      'Occupancy %',
      'ADR (INR)',
      'RevPAR (INR)',
      'Room Base (INR)',
      'POS Sales (INR)',
      'Banquet (INR)',
      'Total GST (INR)',
      'CGST (INR)',
      'SGST (INR)',
      'Grand Revenue (INR)',
      'Notes',
    ];
    const rows = state.nightAudits.map((snap) => [
      snap.businessDate,
      snap.executedAt,
      snap.executedBy,
      snap.occupiedRooms,
      snap.occupancyPct,
      snap.adr,
      snap.revpar,
      snap.roomTariffPosted,
      snap.fnbRevenue,
      snap.banquetRevenue,
      snap.totalGstCollected,
      snap.cgstTotal ?? Math.floor(snap.totalGstCollected / 2),
      snap.sgstTotal ?? snap.totalGstCollected - Math.floor(snap.totalGstCollected / 2),
      snap.totalRevenue,
      `"${(snap.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeHotel = prop.hotelName.replace(/[^A-Za-z0-9]+/g, '_');
    link.download = `${safeHotel}_NightAudit_Summary_${state.businessDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div data-testid={`night-audit-summary-${contextModule}`} className="space-y-6">
      {/* Spring Receipt Banner after closing the day */}
      <SettlementReceiptBanner
        visible={lastClosedSummary !== null}
        testId="night-audit-receipt-banner"
        title={
          lastClosedSummary
            ? `Day Closed Successfully · ${lastClosedSummary.closedDate}`
            : ''
        }
        reference={lastClosedSummary ? `Next Day: ${lastClosedSummary.nextDate}` : undefined}
        subtitle={lastClosedSummary?.details ?? ''}
        amount={lastClosedSummary?.totalRevenue ?? 0}
        onDismiss={() => setLastClosedSummary(null)}
      />

      {/* Plain-English Orientation Header */}
      <div className="bg-[#121215] border border-[#C8A24A]/30 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#E6CA7E] flex items-center gap-2">
            <Moon className="w-3.5 h-3.5" />
            End-of-Day Automatic Closeout ·{' '}
            <span data-testid="night-audit-active-date" className="font-mono text-[#F6F2EA]">
              {state.businessDate}
            </span>
          </p>
          <h3 className="font-serif text-2xl text-[#F6F2EA]">
            Daily Night Audit Summary (Rooms, POS Sales &amp; Taxes)
          </h3>
          <p className="text-xs text-[#F6F2EA]/70 leading-relaxed">
            Review today&rsquo;s room rent, restaurant food bills, and GST taxes calculated
            automatically below. Click one button at the end of the night to post all room
            charges, close open POS bills, and start{' '}
            <strong className="text-[#E6CA7E] font-mono">{nextBusinessDate}</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportAuditCsv}
          className="glass-hover-btn inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A0A0C] border border-[#C8A24A]/40 text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#08080A] text-xs font-semibold uppercase tracking-[0.14em] transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Export Audit CSV
        </button>
      </div>

      {/* 4 Clear Hero KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#141416] border border-white/10 p-4 space-y-1">
          <p className="text-[11px] text-[#F6F2EA]/60 flex items-center justify-between">
            <span>Today&rsquo;s Room Revenue</span>
            <BedDouble className="w-3.5 h-3.5 text-[#C8A24A]" />
          </p>
          <p className="font-serif text-2xl sm:text-3xl text-[#F6F2EA] tabular-nums">
            <SpringCurrencyCounter
              value={summary.roomGrossTotal}
              testId="na-room-revenue-total"
            />
          </p>
          <p className="text-[11px] text-[#F6F2EA]/50 tabular-nums">
            {summary.occupiedCount} of {summary.totalRooms} rooms ({summary.occupancyPct}%) · Base{' '}
            {formatINR(summary.roomBaseTotal)}
          </p>
        </div>

        <div className="bg-[#141416] border border-white/10 p-4 space-y-1">
          <p className="text-[11px] text-[#F6F2EA]/60 flex items-center justify-between">
            <span>POS &amp; Restaurant Sales</span>
            <UtensilsCrossed className="w-3.5 h-3.5 text-[#C8A24A]" />
          </p>
          <p className="font-serif text-2xl sm:text-3xl text-[#F6F2EA] tabular-nums">
            <SpringCurrencyCounter
              value={summary.posGrossTotal}
              testId="na-pos-sales-total"
            />
          </p>
          <p className="text-[11px] text-[#F6F2EA]/50 tabular-nums">
            {summary.settledPosCount} paid · {summary.openPosCount} open bill
            {summary.openPosCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-[#141416] border border-white/10 p-4 space-y-1">
          <p className="text-[11px] text-[#F6F2EA]/60 flex items-center justify-between">
            <span>Auto-Calculated GST Tax</span>
            <ReceiptIndianRupee className="w-3.5 h-3.5 text-emerald-400" />
          </p>
          <p className="font-serif text-2xl sm:text-3xl text-emerald-300 tabular-nums">
            <SpringCurrencyCounter
              value={summary.grandTotalGst}
              testId="na-tax-total"
            />
          </p>
          <p className="text-[11px] text-[#F6F2EA]/50 tabular-nums">
            CGST {formatINR(summary.taxes.cgstHalf)} + SGST {formatINR(summary.taxes.sgstHalf)}
          </p>
        </div>

        <div className="bg-[#141416] border border-[#C8A24A]/45 p-4 space-y-1">
          <p className="text-[11px] text-[#E6CA7E] font-medium">
            Total Day Closeout (All Depts)
          </p>
          <p className="font-serif text-2xl sm:text-3xl text-gold-gradient tabular-nums">
            <SpringCurrencyCounter
              value={summary.grandTotalCloseout}
              showDelta
              testId="na-grand-closeout-total"
            />
          </p>
          <p className="text-[11px] text-[#F6F2EA]/55 tabular-nums">
            Avg Room {formatINR(summary.adr)} · RevPAR {formatINR(summary.revpar)}
          </p>
        </div>
      </div>

      {/* Main Two-Column Closeout Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: 4-Step Guided Closeout & Detailed Line Inspector */}
        <div className="lg:col-span-7 space-y-5">
          {/* Guided Checklist Card */}
          <div className="bg-[#141416] border border-[#C8A24A]/30 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <h4 className="font-serif text-xl text-[#F6F2EA]">
                  Simple 4-Step Night Closing Checklist
                </h4>
                <p className="text-xs text-[#F6F2EA]/55 mt-0.5">
                  Everything is calculated automatically — just review and click Close Day below.
                </p>
              </div>
              <span className="font-mono text-xs text-[#E6CA7E] tabular-nums">
                {state.businessDate} → {nextBusinessDate}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              {summary.checklist.map((step) => (
                <div
                  key={step.id}
                  className="p-3.5 bg-[#0A0A0B] border border-white/10 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 shrink-0 flex items-center justify-center font-mono text-[11px] font-semibold border ${
                        step.status === 'ready'
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                          : 'bg-amber-950/50 border-amber-500/40 text-amber-300'
                      }`}
                    >
                      {step.stepNumber}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[#F6F2EA] font-medium flex items-center gap-2">
                        <span>{step.title}</span>
                      </p>
                      <p className="text-[#F6F2EA]/60 mt-0.5 leading-relaxed">
                        {step.plainSummary}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 font-mono text-[11px] whitespace-nowrap ${
                      step.status === 'ready' ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {step.status === 'ready' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5" />
                    )}
                    {step.badgeText}
                  </span>
                </div>
              ))}
            </div>

            {/* Auto-Settle Open POS Bills Option */}
            <label className="flex items-start gap-3 p-3.5 bg-[#0D0D10] border border-[#C8A24A]/25 cursor-pointer text-xs">
              <input
                type="checkbox"
                data-testid="night-audit-auto-pos-toggle"
                checked={autoSettleOpenKots}
                onChange={(e) => setAutoSettleOpenKots(e.target.checked)}
                className="mt-0.5 accent-[#C8A24A] w-4 h-4 shrink-0"
              />
              <div>
                <p className="text-[#F6F2EA] font-medium">
                  Automatically close open restaurant &amp; room-service bills ({summary.openPosCount}{' '}
                  open · {formatINR(summary.openPosGrossTotal)})
                </p>
                <p className="text-[#F6F2EA]/55 mt-0.5">
                  Room-service bills are automatically added to the guest&rsquo;s room folio.
                  Unpaid dining table bills close straight into today&rsquo;s POS sales ledger.
                </p>
              </div>
            </label>

            {/* Auditor Sign-off & Primary Action Button */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
              <div>
                <label
                  htmlFor={`na-auditor-${contextModule}`}
                  className="block text-[#F6F2EA]/65 mb-1"
                >
                  Who is closing today? (Duty Manager)
                </label>
                <input
                  id={`na-auditor-${contextModule}`}
                  type="text"
                  value={auditorName}
                  onChange={(e) => setAuditorName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F6F2EA] focus:outline-none focus:border-[#E6CA7E]"
                />
              </div>
              <div>
                <label
                  htmlFor={`na-notes-${contextModule}`}
                  className="block text-[#F6F2EA]/65 mb-1"
                >
                  Short Note for Morning Staff (Optional)
                </label>
                <input
                  id={`na-notes-${contextModule}`}
                  type="text"
                  placeholder="e.g. All rooms & cash checked, ready for morning shift"
                  value={auditNotes}
                  onChange={(e) => setAuditNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F6F2EA] focus:outline-none focus:border-[#E6CA7E]"
                />
              </div>
            </div>

            <motion.button
              type="button"
              data-testid="run-night-audit-btn"
              whileTap={BILLING_TAP_SPRING}
              onClick={handleCloseDay}
              className="btn-luxury-gold w-full py-3.5 text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2"
            >
              <Moon className="w-4 h-4" />
              Close Today ({state.businessDate}) &amp; Start {nextBusinessDate}
            </motion.button>
          </div>

          {/* Transparent Live Breakdown Tabs: Rooms | POS Sales | GST Taxes */}
          <div className="bg-[#141416] border border-white/10 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <h4 className="font-serif text-lg text-[#F6F2EA]">
                Exact Breakdown of Today&rsquo;s Numbers
              </h4>
              <div className="flex items-center gap-1 bg-[#0A0A0B] p-1 border border-white/10 text-xs">
                <button
                  type="button"
                  data-testid="na-detail-tab-rooms"
                  onClick={() => setDetailTab('rooms')}
                  className={`px-3 py-1.5 transition-colors whitespace-nowrap ${
                    detailTab === 'rooms'
                      ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                      : 'text-[#F6F2EA]/70 hover:text-white'
                  }`}
                >
                  Rooms ({summary.roomLines.length})
                </button>
                <button
                  type="button"
                  data-testid="na-detail-tab-pos"
                  onClick={() => setDetailTab('pos')}
                  className={`px-3 py-1.5 transition-colors whitespace-nowrap ${
                    detailTab === 'pos'
                      ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                      : 'text-[#F6F2EA]/70 hover:text-white'
                  }`}
                >
                  POS Bills ({summary.posLines.length})
                </button>
                <button
                  type="button"
                  data-testid="na-detail-tab-taxes"
                  onClick={() => setDetailTab('taxes')}
                  className={`px-3 py-1.5 transition-colors whitespace-nowrap ${
                    detailTab === 'taxes'
                      ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                      : 'text-[#F6F2EA]/70 hover:text-white'
                  }`}
                >
                  GST Taxes
                </button>
              </div>
            </div>

            {detailTab === 'rooms' && (
              <div className="overflow-x-auto">
                {summary.roomLines.length === 0 ? (
                  <p className="text-xs text-[#F6F2EA]/55 py-6 text-center">
                    No rooms are currently occupied for {state.businessDate}.
                  </p>
                ) : (
                  <table className="w-full text-xs text-left tabular-nums">
                    <thead>
                      <tr className="border-b border-white/10 text-[#F6F2EA]/55">
                        <th className="py-2 pr-3 font-medium">Room &amp; Guest</th>
                        <th className="py-2 px-2 font-medium">Plan</th>
                        <th className="py-2 px-2 text-right font-medium">Night Rent</th>
                        <th className="py-2 px-2 text-right font-medium">GST Tax</th>
                        <th className="py-2 pl-2 text-right font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {summary.roomLines.map((line) => (
                        <tr key={line.roomNumber}>
                          <td className="py-2.5 pr-3">
                            <span className="font-mono text-[#E6CA7E] font-semibold">
                              Rm {line.roomNumber}
                            </span>
                            <span className="text-[#F6F2EA]/40 mx-1.5">·</span>
                            <span className="text-[#F6F2EA]">{line.guestName}</span>
                          </td>
                          <td className="py-2.5 px-2 text-[#F6F2EA]/65">{line.mealPlan}</td>
                          <td className="py-2.5 px-2 text-right font-mono text-[#F6F2EA]">
                            {formatINR(line.nightlyRate)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-[#F6F2EA]/70">
                            {line.gstRate}% ({formatINR(line.gstAmount)})
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono font-semibold text-[#E6CA7E]">
                            {formatINR(line.totalWithGst)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {detailTab === 'pos' && (
              <div className="overflow-x-auto">
                {summary.posLines.length === 0 ? (
                  <p className="text-xs text-[#F6F2EA]/55 py-6 text-center">
                    No restaurant or room-service bills recorded yet today.
                  </p>
                ) : (
                  <table className="w-full text-xs text-left tabular-nums">
                    <thead>
                      <tr className="border-b border-white/10 text-[#F6F2EA]/55">
                        <th className="py-2 pr-3 font-medium">Bill &amp; Location</th>
                        <th className="py-2 px-2 font-medium">Status</th>
                        <th className="py-2 px-2 text-right font-medium">Food Subtotal</th>
                        <th className="py-2 px-2 text-right font-medium">5% GST</th>
                        <th className="py-2 pl-2 text-right font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {summary.posLines.map((line) => (
                        <tr key={line.kotId}>
                          <td className="py-2.5 pr-3">
                            <span className="font-mono text-[#E6CA7E] font-semibold">
                              {line.kotNumber}
                            </span>
                            <span className="text-[#F6F2EA]/40 mx-1.5">·</span>
                            <span className="text-[#F6F2EA]">{line.targetLabel}</span>
                          </td>
                          <td className="py-2.5 px-2">
                            <span
                              className={
                                line.settled
                                  ? 'text-emerald-400'
                                  : autoSettleOpenKots
                                  ? 'text-amber-300'
                                  : 'text-[#F6F2EA]/50'
                              }
                            >
                              {line.settled
                                ? `Paid (${line.settlementMethod || 'Settled'})`
                                : autoSettleOpenKots
                                ? line.targetType === 'room'
                                  ? 'Auto-Post to Room'
                                  : 'Auto-Close POS'
                                : 'Carry Forward'}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-[#F6F2EA]">
                            {formatINR(line.subtotal)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-[#F6F2EA]/70">
                            {formatINR(line.gstAmount)}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono font-semibold text-[#E6CA7E]">
                            {formatINR(line.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {detailTab === 'taxes' && (
              <div className="space-y-3 text-xs tabular-nums">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 bg-[#0A0A0B] border border-white/10">
                    <p className="text-[#F6F2EA]/60">5% Food &amp; Dining GST</p>
                    <p className="font-mono text-lg text-[#F6F2EA] mt-1">
                      {formatINR(summary.taxes.slab5Gst)}
                    </p>
                    <p className="text-[11px] text-[#F6F2EA]/45">
                      On {formatINR(summary.taxes.slab5Base)} food sales
                    </p>
                  </div>
                  <div className="p-3.5 bg-[#0A0A0B] border border-white/10">
                    <p className="text-[#F6F2EA]/60">12% Standard Room GST</p>
                    <p className="font-mono text-lg text-[#F6F2EA] mt-1">
                      {formatINR(summary.taxes.slab12Gst)}
                    </p>
                    <p className="text-[11px] text-[#F6F2EA]/45">
                      On {formatINR(summary.taxes.slab12Base)} room/banquet
                    </p>
                  </div>
                  <div className="p-3.5 bg-[#0A0A0B] border border-white/10">
                    <p className="text-[#F6F2EA]/60">18% Luxury Suite GST</p>
                    <p className="font-mono text-lg text-[#F6F2EA] mt-1">
                      {formatINR(summary.taxes.slab18Gst)}
                    </p>
                    <p className="text-[11px] text-[#F6F2EA]/45">
                      On {formatINR(summary.taxes.slab18Base)} luxury rooms
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-[#0A0A0B] border border-emerald-500/30 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-emerald-300 font-medium">
                      Automatic Central + State GST Split ({prop.state})
                    </p>
                    <p className="text-[#F6F2EA]/55 text-[11px] mt-0.5">
                      Taxable Revenue: {formatINR(summary.taxes.totalTaxableBase)} · GSTIN:{' '}
                      {prop.gstin}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 font-mono">
                    <div>
                      <span className="block text-[10px] text-[#F6F2EA]/50">CGST (50%)</span>
                      <span className="text-sm text-[#F6F2EA]">
                        {formatINR(summary.taxes.cgstHalf)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[#F6F2EA]/50">SGST (50%)</span>
                      <span className="text-sm text-[#F6F2EA]">
                        {formatINR(summary.taxes.sgstHalf)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-emerald-300">Total GST</span>
                      <span className="text-sm font-semibold text-emerald-300">
                        {formatINR(summary.taxes.totalOutputGst)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Cols: Completed Night Audits Archive */}
        <div className="lg:col-span-5 bg-[#141416] border border-white/10 p-5 sm:p-6 space-y-4">
          <div className="border-b border-white/10 pb-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E]">
                Saved Daily Closeout History
              </p>
              <h4 className="font-serif text-xl text-[#F6F2EA] mt-0.5">
                Completed Night Audits ({state.nightAudits.length})
              </h4>
            </div>
          </div>

          {state.nightAudits.length === 0 ? (
            <p className="text-xs text-[#F6F2EA]/55 py-8 text-center bg-[#0A0A0B] border border-dashed border-white/15">
              No days closed yet. Run your first Night Audit on the left to save a permanent daily
              revenue &amp; tax report here.
            </p>
          ) : (
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {state.nightAudits.map((snap) => (
                <div
                  key={snap.id}
                  data-testid="completed-night-audit-card"
                  className="p-4 bg-[#0A0A0B] border border-[#C8A24A]/20 space-y-2.5 text-xs tabular-nums"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#E6CA7E]">
                      {snap.businessDate}
                    </span>
                    <span className="text-[10px] text-[#F6F2EA]/50">{snap.executedAt}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div>
                      <span className="text-[10px] text-[#F6F2EA]/50 block">Rooms Posted</span>
                      <span className="font-mono text-[#F6F2EA]">
                        {formatINR(snap.roomTariffPosted)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#F6F2EA]/50 block">POS Sales</span>
                      <span className="font-mono text-[#F6F2EA]">
                        {formatINR(snap.fnbRevenue)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-[#F6F2EA]/50 block">GST Collected</span>
                      <span className="font-mono text-emerald-400">
                        {formatINR(snap.totalGstCollected)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px]">
                    <span className="text-[#F6F2EA]/60">
                      {snap.occupancyPct}% Full · ADR {formatINR(snap.adr)}
                    </span>
                    <span className="font-mono font-semibold text-[#E6CA7E]">
                      Total {formatINR(snap.totalRevenue)}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#F6F2EA]/55 leading-relaxed">
                    {snap.executedBy} — {snap.notes}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

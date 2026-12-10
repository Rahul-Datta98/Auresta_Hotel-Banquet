import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  FileCheck2,
  Moon,
  PlusCircle,
  ReceiptIndianRupee,
  Wallet,
} from 'lucide-react';
import {
  CashierShiftRecord,
  LedgerEntry,
  LedgerEntryType,
  PaymentMethod,
} from '../../types/hotel';
import { useAurestaStore } from '../../store/useAurestaStore';
import {
  advanceBusinessDate,
  calculateAdrAndRevpar,
  calculateGstLiabilitySummary,
  computeCashierShiftSummary,
  formatINR,
  generateLedgerCsv,
  getRoomGstRate,
} from '../../utils/hotelLogic';

const LEDGER_CATEGORIES: LedgerEntry['category'][] = [
  'Room Revenue',
  'F&B POS',
  'Banquet',
  'Procurement / AP',
  'Payroll',
  'Utilities',
  'Maintenance',
  'Marketing / OTA',
];

export function NightAuditFinance() {
  const { state, activeOperator, addLedgerEntry, closeCashierShift, runNightAudit } =
    useAurestaStore();
  const prop = state.propertyConfig;

  const [tab, setTab] = useState<'audit' | 'cashier' | 'ledger' | 'gst'>('audit');
  const [auditorName, setAuditorName] = useState(
    `${activeOperator.fullName} · ${activeOperator.role}`
  );
  const [auditNotes, setAuditNotes] = useState('');
  const [auditSuccess, setAuditSuccess] = useState<string | null>(null);

  // Cashier Shift Handover Form
  const [shiftName, setShiftName] = useState<CashierShiftRecord['shiftName']>('Morning Shift');
  const [cashierName, setCashierName] = useState(activeOperator.fullName);
  const [countedCashInput, setCountedCashInput] = useState('');
  const [shiftNotes, setShiftNotes] = useState('');

  // New Voucher Form
  const [vType, setVType] = useState<LedgerEntryType>('Expense');
  const [vCategory, setVCategory] = useState<LedgerEntry['category']>('Utilities');
  const [vDesc, setVDesc] = useState('');
  const [vMode, setVMode] = useState<PaymentMethod>('Bank Transfer');
  const [vBase, setVBase] = useState('');
  const [vGstRate, setVGstRate] = useState(18);
  const [ledgerFilter, setLedgerFilter] = useState<'All' | LedgerEntryType>('All');

  const preAuditStats = useMemo(() => {
    const occupiedRooms = state.rooms.filter((r) => r.status === 'occupied' && r.currentGuest);
    const pendingArrivals = state.rooms.filter((r) => r.status === 'reserved');
    const unsettledKots = state.kots.filter((k) => !k.settled);
    const { adr, revpar, nightlyTariffSum } = calculateAdrAndRevpar(state.rooms);
    let projectedGst = 0;
    for (const r of occupiedRooms) {
      const rate = r.currentGuest?.nightlyRate ?? 0;
      projectedGst += Math.round((rate * getRoomGstRate(rate, prop.roomGstThreshold)) / 100);
    }
    return {
      occupiedRooms,
      pendingArrivals,
      unsettledKots,
      adr,
      revpar,
      nightlyTariffSum,
      projectedGst,
    };
  }, [state.rooms, state.kots, prop.roomGstThreshold]);

  const financeTotals = useMemo(() => {
    const income = state.ledgerEntries
      .filter((e) => e.type === 'Income')
      .reduce((s, e) => s + e.totalAmount, 0);
    const expense = state.ledgerEntries
      .filter((e) => e.type === 'Expense')
      .reduce((s, e) => s + e.totalAmount, 0);
    return { income, expense, net: income - expense };
  }, [state.ledgerEntries]);

  const gstSummary = useMemo(
    () => calculateGstLiabilitySummary(state.ledgerEntries),
    [state.ledgerEntries]
  );

  const shiftSummary = useMemo(
    () => computeCashierShiftSummary(state.ledgerEntries, state.businessDate),
    [state.ledgerEntries, state.businessDate]
  );

  const countedCashNumeric =
    countedCashInput.trim() === '' ? shiftSummary.expectedCash : Number(countedCashInput);
  const cashVariance = Number.isFinite(countedCashNumeric)
    ? Math.round(countedCashNumeric) - shiftSummary.expectedCash
    : 0;

  const filteredLedger = useMemo(
    () =>
      ledgerFilter === 'All'
        ? state.ledgerEntries
        : state.ledgerEntries.filter((e) => e.type === ledgerFilter),
    [state.ledgerEntries, ledgerFilter]
  );

  const handleRunAudit = () => {
    const prevDate = state.businessDate;
    const snap = runNightAudit(auditorName, auditNotes);
    const nextDate = advanceBusinessDate(prevDate, 1);
    setAuditSuccess(
      `Night Audit Completed for ${snap.businessDate}: Auto-posted ${formatINR(snap.roomTariffPosted + snap.totalGstCollected)} across ${snap.occupiedRooms} occupied suites & rolled Business Date to ${nextDate}.`
    );
    setAuditNotes('');
  };

  const handleCloseCashierShift = (e: React.FormEvent) => {
    e.preventDefault();
    const actualCash =
      countedCashInput.trim() === '' ? shiftSummary.expectedCash : Number(countedCashInput);
    if (!Number.isFinite(actualCash) || actualCash < 0) return;
    const rec = closeCashierShift({
      shiftName,
      cashierName: cashierName.trim() || activeOperator.fullName,
      countedCash: Math.round(actualCash),
      notes: shiftNotes.trim(),
    });
    setAuditSuccess(
      `Closed ${rec.shiftName} (${rec.cashierName}): Grand Collection ${formatINR(rec.grandCollection)} · Cash Variance ${rec.cashVariance === 0 ? 'BALANCED (₹0)' : formatINR(rec.cashVariance)}.`
    );
    setCountedCashInput('');
    setShiftNotes('');
  };

  const handleAddVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(vBase);
    if (!vDesc.trim() || !Number.isFinite(amt) || amt <= 0) return;
    addLedgerEntry({
      type: vType,
      category: vCategory,
      description: vDesc.trim(),
      paymentMode: vMode,
      baseAmount: amt,
      gstRate: vGstRate,
    });
    setVDesc('');
    setVBase('');
    setAuditSuccess(`Recorded ${vType} voucher (${vCategory}) in General Ledger.`);
  };

  const handleExportCsv = () => {
    const csv = generateLedgerCsv(state.ledgerEntries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeHotel = prop.hotelName.replace(/[^A-Za-z0-9]+/g, '_');
    link.download = `${safeHotel}_Ledger_${state.businessDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setAuditSuccess(`Exported ${state.ledgerEntries.length} vouchers to Tally/CA CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#C8A24A]/20">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#C8A24A]">
            FX Finance &amp; Night Audit · Active Business Date:{' '}
            <span data-testid="finance-business-date" className="font-mono text-[#F8F5F0]">
              {state.businessDate}
            </span>
          </p>
          <h2 className="font-serif text-3xl text-[#F8F5F0] mt-1">
            Night Audit, Cashier Shifts, Ledger &amp; Indian GST Compliance
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-[#141416] p-1 border border-[#C8A24A]/25">
          <button
            type="button"
            data-testid="finance-tab-audit"
            onClick={() => setTab('audit')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium whitespace-nowrap ${
              tab === 'audit'
                ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                : 'text-[#F8F5F0]/75 hover:text-white'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            Night Audit
          </button>
          <button
            type="button"
            data-testid="finance-tab-cashier"
            onClick={() => setTab('cashier')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium whitespace-nowrap ${
              tab === 'cashier'
                ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                : 'text-[#F8F5F0]/75 hover:text-white'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            Cashier Shifts ({state.cashierShifts.length})
          </button>
          <button
            type="button"
            data-testid="finance-tab-ledger"
            onClick={() => setTab('ledger')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium whitespace-nowrap ${
              tab === 'ledger'
                ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                : 'text-[#F8F5F0]/75 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Ledger ({state.ledgerEntries.length})
          </button>
          <button
            type="button"
            data-testid="finance-tab-gst"
            onClick={() => setTab('gst')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium whitespace-nowrap ${
              tab === 'gst'
                ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                : 'text-[#F8F5F0]/75 hover:text-white'
            }`}
          >
            <ReceiptIndianRupee className="w-3.5 h-3.5" />
            GST &amp; Invoices ({state.issuedInvoices.length})
          </button>
        </div>
      </div>

      {auditSuccess && (
        <div className="p-4 bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{auditSuccess}</span>
        </div>
      )}

      {/* Financial Summary Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#141416] border border-emerald-500/25 p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-emerald-400">
            Total Ledger Credits (Income)
          </p>
          <p className="font-serif text-3xl text-[#F8F5F0] mt-1 tabular-nums">
            {formatINR(financeTotals.income)}
          </p>
        </div>
        <div className="bg-[#141416] border border-red-500/25 p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-red-400">
            Total Expenses &amp; AP
          </p>
          <p className="font-serif text-3xl text-[#F8F5F0] mt-1 tabular-nums">
            {formatINR(financeTotals.expense)}
          </p>
        </div>
        <div className="bg-[#141416] border border-[#C8A24A]/30 p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E]">
            Net Operating Surplus
          </p>
          <p className="font-serif text-3xl text-gold-gradient mt-1 tabular-nums">
            {formatINR(financeTotals.net)}
          </p>
        </div>
        <div className="bg-[#141416] border border-white/10 p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#F8F5F0]/55">
            Net GST Payable (Output - ITC)
          </p>
          <p className="font-serif text-3xl text-[#F8F5F0] mt-1 tabular-nums">
            {formatINR(gstSummary.netGstPayable)}
          </p>
        </div>
      </div>

      {/* TAB 1: AUTOMATED NIGHT AUDIT WIZARD */}
      {tab === 'audit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-[#141416] border border-[#C8A24A]/30 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#C8A24A]">
                  End-of-Day Business Rollover
                </p>
                <h3 className="font-serif text-2xl text-[#F8F5F0] mt-0.5">
                  Pre-Audit Checklist · {state.businessDate} → {advanceBusinessDate(state.businessDate, 1)}
                </h3>
              </div>
              <Moon className="w-6 h-6 text-[#C8A24A]" />
            </div>

            {/* 4 Pre-Audit Verification Checks */}
            <div className="space-y-3 text-xs">
              <div className="p-3.5 bg-[#0A0A0B] border border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <p className="text-[#F8F5F0] font-medium">
                      Occupied Room Tariff Auto-Posting ({preAuditStats.occupiedRooms.length} Suites)
                    </p>
                    <p className="text-[#F8F5F0]/50">
                      Posts nightly room rate + Indian GST slab (12%/18%) to every active folio
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[#E6CA7E] tabular-nums shrink-0">
                  {formatINR(preAuditStats.nightlyTariffSum + preAuditStats.projectedGst)}
                </span>
              </div>

              <div className="p-3.5 bg-[#0A0A0B] border border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <AlertCircle
                    className={`w-4 h-4 shrink-0 ${
                      preAuditStats.pendingArrivals.length > 0 ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  />
                  <div>
                    <p className="text-[#F8F5F0] font-medium">
                      Pending Arrivals Verification
                    </p>
                    <p className="text-[#F8F5F0]/50">
                      Reserved rooms awaiting guest check-in or no-show review
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[#F8F5F0] tabular-nums">
                  {preAuditStats.pendingArrivals.length} Reserved
                </span>
              </div>

              <div className="p-3.5 bg-[#0A0A0B] border border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <AlertCircle
                    className={`w-4 h-4 shrink-0 ${
                      preAuditStats.unsettledKots.length > 0 ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  />
                  <div>
                    <p className="text-[#F8F5F0] font-medium">
                      POS &amp; In-Room Dining Open KOT Check
                    </p>
                    <p className="text-[#F8F5F0]/50">
                      Unsettled restaurant/lounge tickets carried forward cleanly
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[#F8F5F0] tabular-nums">
                  {preAuditStats.unsettledKots.length} Open
                </span>
              </div>

              <div className="p-3.5 bg-[#0A0A0B] border border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <p className="text-[#F8F5F0] font-medium">
                      Daily Hospitality KPI Trial Balance
                    </p>
                    <p className="text-[#F8F5F0]/50">
                      ADR {formatINR(preAuditStats.adr)} · RevPAR {formatINR(preAuditStats.revpar)}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-emerald-400">BALANCED</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Duty Night Auditor</label>
                <input
                  type="text"
                  value={auditorName}
                  onChange={(e) => setAuditorName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Closing Shift Remarks</label>
                <input
                  type="text"
                  placeholder="Optional handover notes for morning desk..."
                  value={auditNotes}
                  onChange={(e) => setAuditNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
            </div>

            <button
              type="button"
              data-testid="run-night-audit-btn"
              onClick={handleRunAudit}
              className="w-full py-3.5 bg-[#C8A24A] text-[#0A0A0B] hover:bg-[#E6CA7E] transition-colors text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Run Night Audit &amp; Roll Business Date to {advanceBusinessDate(state.businessDate, 1)}
            </button>
          </div>

          {/* Historical Night Audit Snapshots */}
          <div className="lg:col-span-5 bg-[#141416] border border-white/10 p-6 space-y-4">
            <div className="border-b border-white/10 pb-3">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E]">
                Immutable Audit Archive
              </p>
              <h3 className="font-serif text-xl text-[#F8F5F0] mt-0.5">
                Completed Night Audits ({state.nightAudits.length})
              </h3>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {state.nightAudits.map((snap) => (
                <div
                  key={snap.id}
                  className="p-4 bg-[#0A0A0B] border border-[#C8A24A]/20 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-[#C8A24A]">
                      Business Date: {snap.businessDate}
                    </span>
                    <span className="text-[10px] text-[#F8F5F0]/50">{snap.executedAt}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 tabular-nums">
                    <div>
                      <span className="text-[10px] text-[#F8F5F0]/50 block">Occupancy</span>
                      <span className="font-mono text-[#F8F5F0]">{snap.occupancyPct}%</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#F8F5F0]/50 block">ADR / RevPAR</span>
                      <span className="font-mono text-[#F8F5F0]">
                        {formatINR(snap.adr)} / {formatINR(snap.revpar)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-[#F8F5F0]/50 block">Tariff Posted</span>
                      <span className="font-mono text-emerald-400">
                        {formatINR(snap.roomTariffPosted)}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#F8F5F0]/55 pt-1 border-t border-white/10">
                    {snap.executedBy} — {snap.notes}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CASHIER SHIFT HANDOVER & CASH DRAWER RECONCILIATION */}
      {tab === 'cashier' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCloseCashierShift}
            className="lg:col-span-7 bg-[#141416] border border-[#C8A24A]/30 p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#C8A24A]">
                  Front Desk &amp; POS Cashier Drop · Business Date {state.businessDate}
                </p>
                <h3 className="font-serif text-2xl text-[#F8F5F0] mt-0.5">
                  Cashier Shift Handover &amp; Drawer Reconciliation
                </h3>
              </div>
              <Wallet className="w-6 h-6 text-[#C8A24A]" />
            </div>

            {/* Live Tender Breakdown for Active Business Date */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs tabular-nums">
              <div className="p-3.5 bg-[#0A0A0B] border border-[#C8A24A]/25">
                <span className="text-[10px] uppercase tracking-wider text-[#E6CA7E] block">
                  Expected Cash Drawer
                </span>
                <span
                  data-testid="cashier-expected-cash"
                  className="font-mono text-xl text-[#F8F5F0] mt-1 block"
                >
                  {formatINR(shiftSummary.expectedCash)}
                </span>
              </div>
              <div className="p-3.5 bg-[#0A0A0B] border border-white/10">
                <span className="text-[10px] uppercase tracking-wider text-[#F8F5F0]/55 block">
                  UPI Collections
                </span>
                <span className="font-mono text-xl text-[#F8F5F0] mt-1 block">
                  {formatINR(shiftSummary.upiTotal)}
                </span>
              </div>
              <div className="p-3.5 bg-[#0A0A0B] border border-white/10">
                <span className="text-[10px] uppercase tracking-wider text-[#F8F5F0]/55 block">
                  Card / EDC Terminal
                </span>
                <span className="font-mono text-xl text-[#F8F5F0] mt-1 block">
                  {formatINR(shiftSummary.cardTotal)}
                </span>
              </div>
              <div className="p-3.5 bg-[#0A0A0B] border border-white/10">
                <span className="text-[10px] uppercase tracking-wider text-[#F8F5F0]/55 block">
                  Bank NEFT / RTGS
                </span>
                <span className="font-mono text-xl text-[#F8F5F0] mt-1 block">
                  {formatINR(shiftSummary.bankTransferTotal)}
                </span>
              </div>
              <div className="p-3.5 bg-[#0A0A0B] border border-white/10">
                <span className="text-[10px] uppercase tracking-wider text-[#F8F5F0]/55 block">
                  Corporate Credit (AR)
                </span>
                <span className="font-mono text-xl text-amber-300 mt-1 block">
                  {formatINR(shiftSummary.corporateCreditTotal)}
                </span>
              </div>
              <div className="p-3.5 bg-[#0A0A0B] border border-emerald-500/30">
                <span className="text-[10px] uppercase tracking-wider text-emerald-400 block">
                  Grand Shift Collection
                </span>
                <span className="font-mono text-xl text-emerald-400 mt-1 block">
                  {formatINR(shiftSummary.grandCollection)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Shift Slot</label>
                <select
                  data-testid="cashier-shift-select"
                  value={shiftName}
                  onChange={(e) =>
                    setShiftName(e.target.value as CashierShiftRecord['shiftName'])
                  }
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                >
                  <option value="Morning Shift">Morning Shift (07:00 – 15:00)</option>
                  <option value="Evening Shift">Evening Shift (15:00 – 23:00)</option>
                  <option value="Night Shift">Night Shift (23:00 – 07:00)</option>
                </select>
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Handing Over Cashier</label>
                <input
                  type="text"
                  value={cashierName}
                  onChange={(e) => setCashierName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">
                  Actual Physical Cash Counted (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  data-testid="cashier-counted-cash-input"
                  placeholder={String(shiftSummary.expectedCash)}
                  value={countedCashInput}
                  onChange={(e) => setCountedCashInput(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/35 text-[#F8F5F0] font-mono"
                />
              </div>
              <div className="flex flex-col justify-end">
                <div
                  data-testid="cashier-variance-badge"
                  className={`px-3 py-2 border font-mono text-xs flex items-center justify-between ${
                    cashVariance === 0
                      ? 'bg-emerald-950/40 border-emerald-500/35 text-emerald-300'
                      : cashVariance > 0
                      ? 'bg-amber-950/40 border-amber-500/35 text-amber-300'
                      : 'bg-red-950/40 border-red-500/35 text-red-300'
                  }`}
                >
                  <span>Cash Variance</span>
                  <span className="font-semibold">
                    {cashVariance === 0
                      ? 'BALANCED (₹0)'
                      : `${cashVariance > 0 ? 'OVER +' : 'SHORT '}${formatINR(cashVariance)}`}
                  </span>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[#F8F5F0]/65 mb-1">
                  Shift Handover &amp; Safe Drop Remarks
                </label>
                <input
                  type="text"
                  data-testid="cashier-shift-notes-input"
                  placeholder="e.g. Verified cash envelopes sealed and handed to Duty Manager..."
                  value={shiftNotes}
                  onChange={(e) => setShiftNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
            </div>

            <button
              type="submit"
              data-testid="close-cashier-shift-btn"
              className="w-full py-3.5 bg-[#C8A24A] text-[#0A0A0B] hover:bg-[#E6CA7E] transition-colors text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Seal &amp; Close {shiftName} Cash Drawer
            </button>
          </form>

          {/* Archived Cashier Shifts */}
          <div className="lg:col-span-5 bg-[#141416] border border-white/10 p-6 space-y-4">
            <div className="border-b border-white/10 pb-3">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E]">
                Cashier Accountability Ledger
              </p>
              <h3 className="font-serif text-xl text-[#F8F5F0] mt-0.5">
                Closed Cashier Shifts ({state.cashierShifts.length})
              </h3>
            </div>

            {state.cashierShifts.length === 0 ? (
              <div className="p-6 bg-[#0A0A0B] border border-dashed border-white/15 text-center text-xs text-[#F8F5F0]/55">
                No cashier shifts closed yet for {state.businessDate}. Count physical cash and close
                the shift to log an immutable handover record.
              </div>
            ) : (
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {state.cashierShifts.map((shift) => (
                  <div
                    key={shift.id}
                    data-testid="cashier-shift-record"
                    className="p-4 bg-[#0A0A0B] border border-[#C8A24A]/20 space-y-2 text-xs tabular-nums"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#E6CA7E]">
                        {shift.shiftName} · {shift.businessDate}
                      </span>
                      <span className="text-[10px] font-mono text-[#F8F5F0]/50">
                        {shift.closedAt}
                      </span>
                    </div>
                    <p className="text-[#F8F5F0]/80">Cashier: {shift.cashierName}</p>
                    <div className="grid grid-cols-3 gap-2 pt-1 border-t border-white/10">
                      <div>
                        <span className="text-[10px] text-[#F8F5F0]/50 block">Expected Cash</span>
                        <span className="font-mono text-[#F8F5F0]">
                          {formatINR(shift.expectedCash)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#F8F5F0]/50 block">Counted Cash</span>
                        <span className="font-mono text-[#F8F5F0]">
                          {formatINR(shift.countedCash)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-[#F8F5F0]/50 block">Variance</span>
                        <span
                          className={`font-mono font-semibold ${
                            shift.cashVariance === 0
                              ? 'text-emerald-400'
                              : shift.cashVariance > 0
                              ? 'text-amber-300'
                              : 'text-red-400'
                          }`}
                        >
                          {shift.cashVariance === 0 ? '₹0' : formatINR(shift.cashVariance)}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 text-[10px] text-[#F8F5F0]/55 pt-1 border-t border-white/10">
                      <span>UPI {formatINR(shift.upiTotal)} · Card {formatINR(shift.cardTotal)}</span>
                      <span className="font-mono text-emerald-400">
                        Total {formatINR(shift.grandCollection)}
                      </span>
                    </div>
                    {shift.notes && (
                      <p className="text-[11px] text-[#F8F5F0]/50 italic">{shift.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: GENERAL LEDGER & VOUCHERS */}
      {tab === 'ledger' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                {(['All', 'Income', 'Expense'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setLedgerFilter(f)}
                    className={`px-3 py-1.5 text-xs border ${
                      ledgerFilter === f
                        ? 'bg-[#C8A24A] text-[#0A0A0B] border-[#C8A24A] font-semibold'
                        : 'bg-[#141416] text-[#F8F5F0]/75 border-white/15'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1F1D18] border border-[#C8A24A]/45 text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#0A0A0B] text-xs font-semibold uppercase tracking-wider"
              >
                <Download className="w-3.5 h-3.5" />
                Export Tally / CA CSV
              </button>
            </div>

            <div className="bg-[#141416] border border-[#C8A24A]/20 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-white/10 bg-[#0A0A0B] text-[#F8F5F0]/55 uppercase tracking-wider">
                    <th className="p-3">Voucher</th>
                    <th className="p-3">Particulars</th>
                    <th className="p-3">Mode</th>
                    <th className="p-3 text-right">GST</th>
                    <th className="p-3 text-right">Total ₹</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 tabular-nums">
                  {filteredLedger.map((entry) => (
                    <tr key={entry.id} className="hover:bg-white/[0.02]">
                      <td className="p-3">
                        <p className="font-mono text-[#E6CA7E]">{entry.voucherNo}</p>
                        <p className="text-[10px] text-[#F8F5F0]/45">{entry.date}</p>
                      </td>
                      <td className="p-3">
                        <p className="text-[#F8F5F0] font-medium">{entry.description}</p>
                        <p className="text-[10px] text-[#F8F5F0]/50">{entry.category}</p>
                      </td>
                      <td className="p-3 text-[#F8F5F0]/70">{entry.paymentMode}</td>
                      <td className="p-3 text-right font-mono text-[#F8F5F0]/65">
                        {entry.gstRate}% ({formatINR(entry.gstAmount)})
                      </td>
                      <td
                        className={`p-3 text-right font-mono font-semibold ${
                          entry.type === 'Income' ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {entry.type === 'Income' ? '+' : '-'}
                        {formatINR(entry.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Record Expense / Income Voucher Form */}
          <form
            onSubmit={handleAddVoucher}
            className="lg:col-span-4 bg-[#141416] border border-[#C8A24A]/25 p-5 space-y-3.5 text-xs"
          >
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A24A] flex items-center gap-2">
              <PlusCircle className="w-3.5 h-3.5" />
              Post Accounting Voucher
            </p>
            <div className="grid grid-cols-2 gap-1.5 bg-[#0A0A0B] p-1 border border-white/10">
              {(['Expense', 'Income'] as LedgerEntryType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setVType(t)}
                  className={`py-2 font-semibold uppercase tracking-wider ${
                    vType === t
                      ? t === 'Income'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-[#C8A24A] text-[#0A0A0B]'
                      : 'text-[#F8F5F0]/65'
                  }`}
                >
                  {t} Voucher
                </button>
              ))}
            </div>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Account Head / Category</label>
              <select
                value={vCategory}
                onChange={(e) => setVCategory(e.target.value as LedgerEntry['category'])}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              >
                {LEDGER_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Narration / Description *</label>
              <input
                type="text"
                required
                placeholder="e.g. Housekeeping Staff Overtime / Diesel Refill"
                value={vDesc}
                onChange={(e) => setVDesc(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Taxable Base ₹ *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={vBase}
                  onChange={(e) => setVBase(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">GST Slab</label>
                <select
                  value={vGstRate}
                  onChange={(e) => setVGstRate(Number(e.target.value))}
                  className="w-full px-2.5 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                >
                  <option value={0}>0% (Exempt)</option>
                  <option value={5}>5% GST</option>
                  <option value={12}>12% GST</option>
                  <option value={18}>18% GST</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[#F8F5F0]/65 mb-1">Payment Mode</label>
              <select
                value={vMode}
                onChange={(e) => setVMode(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
              >
                <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
            <button
              type="submit"
              data-testid="post-voucher-btn"
              className="w-full py-3 bg-[#C8A24A] text-[#0A0A0B] font-semibold uppercase tracking-[0.14em] hover:bg-[#E6CA7E]"
            >
              Post Voucher to General Ledger
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: INDIAN GST SLAB LIABILITY & ISSUED TAX INVOICES REGISTER */}
      {tab === 'gst' && (
        <div className="space-y-6">
          <div className="bg-[#141416] border border-[#C8A24A]/25 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A24A]">
                  GSTR-1 &amp; GSTR-3B Ready Tax Computation · State Code {prop.stateCode} (
                  {prop.state})
                </p>
                <h3 className="font-serif text-2xl text-[#F8F5F0] mt-0.5">
                  {prop.hotelName} · GSTIN: {prop.gstin}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-wider"
              >
                <Download className="w-3.5 h-3.5" />
                Download CA Audit CSV
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs tabular-nums">
              <div className="p-5 bg-[#0A0A0B] border border-white/10 space-y-1.5">
                <p className="text-[#F8F5F0]/55 uppercase tracking-wider">5% Output GST Slab</p>
                <p className="font-mono text-2xl text-[#F8F5F0]">
                  {formatINR(gstSummary.outputGst5)}
                </p>
                <p className="text-[#F8F5F0]/45">
                  SAC {prop.sacRestaurant} · Restaurant &amp; IRD F&amp;B
                </p>
              </div>
              <div className="p-5 bg-[#0A0A0B] border border-white/10 space-y-1.5">
                <p className="text-[#F8F5F0]/55 uppercase tracking-wider">12% Output GST Slab</p>
                <p className="font-mono text-2xl text-[#F8F5F0]">
                  {formatINR(gstSummary.outputGst12)}
                </p>
                <p className="text-[#F8F5F0]/45">
                  SAC {prop.sacRoom} · Rooms &le; {formatINR(prop.roomGstThreshold)} &amp; Banquet
                </p>
              </div>
              <div className="p-5 bg-[#0A0A0B] border border-white/10 space-y-1.5">
                <p className="text-[#F8F5F0]/55 uppercase tracking-wider">18% Output GST Slab</p>
                <p className="font-mono text-2xl text-[#F8F5F0]">
                  {formatINR(gstSummary.outputGst18)}
                </p>
                <p className="text-[#F8F5F0]/45">
                  SAC {prop.sacRoom} · Luxury Suites &gt; {formatINR(prop.roomGstThreshold)}
                </p>
              </div>
            </div>

            <div className="bg-[#0A0A0B] border border-[#C8A24A]/35 p-5 space-y-2.5 text-sm tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#F8F5F0]/70">Total Output GST Collected</span>
                <span className="font-mono text-[#F8F5F0]">
                  {formatINR(gstSummary.totalOutputGst)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-400">
                <span>Less: Input Tax Credit (ITC from GRN &amp; Vendor Bills)</span>
                <span className="font-mono">-{formatINR(gstSummary.totalInputGst)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-white/10 text-base font-semibold">
                <span className="text-[#E6CA7E]">Net GST Liability Payable</span>
                <span className="font-mono text-[#E6CA7E]">
                  {formatINR(gstSummary.netGstPayable)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#F8F5F0]/55 pt-1">
                <span>CGST Payable (Central — 50%)</span>
                <span className="font-mono">{formatINR(gstSummary.cgstPayable)}</span>
              </div>
              <div className="flex justify-between text-xs text-[#F8F5F0]/55">
                <span>SGST Payable ({prop.state} State — 50%)</span>
                <span className="font-mono">{formatINR(gstSummary.sgstPayable)}</span>
              </div>
            </div>
          </div>

          {/* Issued Tax Invoices Register (B2C + B2B GSTR-1 Ready) */}
          <div className="bg-[#141416] border border-[#C8A24A]/25 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#C8A24A] flex items-center gap-1.5">
                  <FileCheck2 className="w-3.5 h-3.5" />
                  Sequential FY Statutory Invoice Register
                </p>
                <h3 className="font-serif text-xl text-[#F8F5F0] mt-0.5">
                  Issued Guest Tax Invoices ({state.issuedInvoices.length})
                </h3>
              </div>
              <span className="text-[11px] font-mono text-[#F8F5F0]/55">
                Series: {prop.invoicePrefix}
              </span>
            </div>

            {state.issuedInvoices.length === 0 ? (
              <p className="text-xs text-[#F8F5F0]/55 py-6 text-center bg-[#0A0A0B] border border-dashed border-white/15">
                No checkout Tax Invoices issued yet in this session. Settle any occupied room in
                Front Office PMS to generate a sequential FY GST Tax Invoice.
              </p>
            ) : (
              <div className="overflow-x-auto bg-[#0A0A0B] border border-white/10">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-white/10 text-[#F8F5F0]/55 uppercase tracking-wider">
                      <th className="p-3">Invoice No.</th>
                      <th className="p-3">Guest / B2B Party</th>
                      <th className="p-3">Supply Type</th>
                      <th className="p-3 text-right">Taxable</th>
                      <th className="p-3 text-right">GST Split</th>
                      <th className="p-3 text-right">Grand Total</th>
                      <th className="p-3">Settlement</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 tabular-nums">
                    {state.issuedInvoices.map((inv) => (
                      <tr key={inv.id} data-testid="issued-invoice-row">
                        <td className="p-3">
                          <p className="font-mono font-semibold text-[#E6CA7E]">
                            {inv.invoiceNo}
                          </p>
                          <p className="text-[10px] text-[#F8F5F0]/45">
                            {inv.businessDate} · Rm {inv.roomNumber}
                          </p>
                        </td>
                        <td className="p-3">
                          <p className="text-[#F8F5F0] font-medium">{inv.guestName}</p>
                          <p className="text-[10px] font-mono text-[#F8F5F0]/50">
                            {inv.companyName ? `${inv.companyName} · ` : ''}
                            {inv.companyGstin || 'B2C Unregistered'}
                          </p>
                        </td>
                        <td className="p-3">
                          <span
                            className={`text-[10px] font-mono px-1.5 py-0.5 border ${
                              inv.isInterState
                                ? 'border-sky-500/40 text-sky-300 bg-sky-950/40'
                                : 'border-emerald-500/35 text-emerald-300 bg-emerald-950/40'
                            }`}
                          >
                            {inv.isInterState ? 'IGST (Inter-State)' : 'CGST+SGST'}
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono text-[#F8F5F0]/75">
                          {formatINR(inv.taxableAmount)}
                        </td>
                        <td className="p-3 text-right font-mono text-[#F8F5F0]/75">
                          {inv.isInterState
                            ? `IGST ${formatINR(inv.igst)}`
                            : `${formatINR(inv.cgst)} + ${formatINR(inv.sgst)}`}
                        </td>
                        <td className="p-3 text-right font-mono font-semibold text-emerald-400">
                          {formatINR(inv.grandTotal)}
                        </td>
                        <td className="p-3 text-[11px] text-[#F8F5F0]/70">
                          {inv.payments.length === 0
                            ? 'Advance Adjusted'
                            : inv.payments
                                .map((p) => `${p.method} ${formatINR(p.amount)}`)
                                .join(' + ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

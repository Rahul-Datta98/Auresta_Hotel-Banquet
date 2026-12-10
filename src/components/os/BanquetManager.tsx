import React, { useMemo, useState } from 'react';
import { Calendar, FileText, IndianRupee, MessageCircle, Plus, Printer, X } from 'lucide-react';
import {
  BanquetEvent,
  BanquetEventType,
  BanquetLayoutId,
  BanquetSlot,
  CateringTierId,
  DecorTierId,
  PaymentMethod,
} from '../../types/hotel';
import { useAurestaStore } from '../../store/useAurestaStore';
import {
  BANQUET_LAYOUTS,
  CATERING_TIERS,
  DECOR_TIERS,
  checkBanquetConflict,
  formatBanquetWhatsAppMessage,
  formatINR,
} from '../../utils/hotelLogic';
import { AurestaCrest } from '../AurestaLogo';

const DAYS_IN_DEC_2026 = Array.from({ length: 31 }, (_, i) => i + 1);

export function BanquetManager() {
  const { state, createBanquetEvent, recordBanquetPayment, openWhatsAppModal } = useAurestaStore();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [beoEvent, setBeoEvent] = useState<BanquetEvent | null>(null);

  // Custom payment inputs keyed by eventId
  const [payAmountByEvent, setPayAmountByEvent] = useState<Record<string, string>>({});
  const [payModeByEvent, setPayModeByEvent] = useState<Record<string, PaymentMethod>>({});

  // New banquet booking form
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [eventType, setEventType] = useState<BanquetEventType>('Royal Wedding');
  const [layoutId, setLayoutId] = useState<BanquetLayoutId>('cluster');
  const [date, setDate] = useState('2026-12-20');
  const [slot, setSlot] = useState<BanquetSlot>('Evening');
  const [guestCount, setGuestCount] = useState(300);
  const [cateringTier, setCateringTier] = useState<CateringTierId>('heritage_nonveg');
  const [decorTier, setDecorTier] = useState<DecorTierId>('imperial_chandelier');
  const [advanceReceived, setAdvanceReceived] = useState(150000);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const eventsByDate = useMemo(() => {
    const map: Record<string, BanquetEvent[]> = {};
    for (const ev of state.banquetEvents) {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    return map;
  }, [state.banquetEvents]);

  const visibleEvents = useMemo(
    () =>
      selectedDate
        ? state.banquetEvents.filter((e) => e.date === selectedDate)
        : state.banquetEvents,
    [state.banquetEvents, selectedDate]
  );

  const handlePaymentReminder = (ev: BanquetEvent) => {
    const balance = Math.max(0, ev.totalContractValue - ev.advanceReceived);
    const msg = formatBanquetWhatsAppMessage({
      clientName: ev.clientName,
      eventType: ev.eventType,
      date: ev.date,
      slot: ev.slot,
      layoutName: BANQUET_LAYOUTS[ev.layoutId].name,
      guestCount: ev.guestCount,
      cateringName: CATERING_TIERS[ev.cateringTier].name,
      decorName: DECOR_TIERS[ev.decorTier].name,
      grandTotal: ev.totalContractValue,
      referenceCode: ev.referenceCode,
      balanceDue: balance,
      property: state.propertyConfig,
    });

    openWhatsAppModal({
      title: `Banquet Payment Reminder · ${ev.referenceCode}`,
      recipientName: ev.clientName,
      recipientPhone: ev.phone,
      triggerType: 'Banquet Payment Reminder',
      message: msg,
    });
  };

  const handleCustomPayment = (ev: BanquetEvent) => {
    const balance = Math.max(0, ev.totalContractValue - ev.advanceReceived);
    const raw = payAmountByEvent[ev.id];
    const parsed = raw ? Number(raw) : Math.min(balance, 100000);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const mode = payModeByEvent[ev.id] ?? 'Bank Transfer';
    recordBanquetPayment(ev.id, Math.min(balance, parsed), mode);
    setPayAmountByEvent((prev) => ({ ...prev, [ev.id]: '' }));
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!clientName.trim() || phone.replace(/\D/g, '').length < 10) {
      setFormError('Enter valid client name and 10-digit WhatsApp number.');
      return;
    }
    const conflict = checkBanquetConflict(state.banquetEvents, date, slot);
    if (conflict) {
      setFormError(
        `Conflict detected: ${conflict.clientName} already holds ${conflict.date} (${conflict.slot}).`
      );
      return;
    }
    createBanquetEvent({
      clientName,
      phone,
      email,
      eventType,
      layoutId,
      date,
      slot,
      guestCount,
      cateringTier,
      decorTier,
      advanceReceived,
      status: 'Confirmed',
      notes,
    });
    setClientName('');
    setPhone('');
    setEmail('');
    setNotes('');
    setNewModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#C8A24A]/20">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#C8A24A]">
            FX Sales &amp; Catering · Master Calendar &amp; Function Prospectus (BEO)
          </p>
          <h2 className="font-serif text-3xl text-[#F8F5F0] mt-1">
            December 2026 Schedule, Contracts &amp; BEO Sheets
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setNewModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C8A24A] text-[#0A0A0B] hover:bg-[#A88332] transition-colors text-xs font-semibold uppercase tracking-[0.14em]"
        >
          <Plus className="w-4 h-4" />
          Schedule Banquet Event
        </button>
      </div>

      {/* Interactive Monthly Calendar Grid */}
      <div className="bg-[#141416] border border-[#C8A24A]/20 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 text-sm text-[#F8F5F0]">
            <Calendar className="w-4 h-4 text-[#C8A24A]" />
            <span className="font-serif text-xl">December 2026</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-[#F8F5F0]/60">
            <span>Morning · Evening · Full Day Slot Tracking</span>
            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="text-[#C8A24A] underline"
              >
                Show All Dates
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] uppercase tracking-wider text-[#F8F5F0]/45 mb-2">
          {['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon'].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {DAYS_IN_DEC_2026.map((day) => {
            const iso = `2026-12-${String(day).padStart(2, '0')}`;
            const dayEvents = eventsByDate[iso] ?? [];
            const isSelected = selectedDate === iso;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedDate(isSelected ? null : iso)}
                className={`min-h-[68px] p-2 border text-left transition-colors flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#C8A24A]/20 border-[#C8A24A]'
                    : dayEvents.length > 0
                    ? 'bg-[#1D1B17] border-[#C8A24A]/45 hover:border-[#C8A24A]'
                    : 'bg-[#0A0A0B] border-white/10 hover:border-[#C8A24A]/35'
                }`}
              >
                <span className="font-mono text-xs text-[#F8F5F0]/80 tabular-nums">{day}</span>
                {dayEvents.length > 0 && (
                  <div className="space-y-0.5">
                    {dayEvents.map((ev) => (
                      <p
                        key={ev.id}
                        className="text-[10px] leading-tight text-[#C8A24A] truncate font-medium"
                      >
                        {ev.slot} · {ev.eventType.split(' ')[0]}
                      </p>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Catering & Contract Ledger */}
      <div className="space-y-4">
        <p className="text-xs uppercase tracking-[0.18em] text-[#C8A24A]">
          {selectedDate ? `Scheduled Events on ${selectedDate}` : 'All Upcoming Banquet Contracts'} (
          {visibleEvents.length})
        </p>

        {visibleEvents.length === 0 ? (
          <div className="bg-[#141416] border border-dashed border-[#C8A24A]/25 p-8 text-center">
            <p className="text-sm text-[#F8F5F0]">
              No banquet bookings on {selectedDate}. All slots (Morning / Evening / Full Day) are open.
            </p>
            <button
              type="button"
              onClick={() => {
                if (selectedDate) setDate(selectedDate);
                setNewModalOpen(true);
              }}
              className="mt-3 px-4 py-2 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-wider"
            >
              Book {selectedDate}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {visibleEvents.map((ev) => {
              const balanceDue = Math.max(0, ev.totalContractValue - ev.advanceReceived);
              return (
                <div
                  key={ev.id}
                  className="bg-[#141416] border border-[#C8A24A]/25 p-5 space-y-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                      <div>
                        <p className="text-[11px] font-mono text-[#C8A24A] tabular-nums">
                          {ev.referenceCode} · {ev.date} ({ev.slot})
                        </p>
                        <h3 className="font-serif text-2xl text-[#F8F5F0] mt-0.5">
                          {ev.clientName}
                        </h3>
                        <p className="text-xs text-[#F8F5F0]/60 mt-0.5">
                          {ev.eventType} · {BANQUET_LAYOUTS[ev.layoutId].name} · {ev.guestCount}{' '}
                          Guests
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-medium uppercase tracking-wider ${
                          ev.status === 'Confirmed' ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {ev.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3 py-4 text-xs tabular-nums border-b border-white/10">
                      <div>
                        <p className="text-[#F8F5F0]/50">Contract Value</p>
                        <p className="font-mono text-sm text-[#F8F5F0] mt-1">
                          {formatINR(ev.totalContractValue)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#F8F5F0]/50">Advance Paid</p>
                        <p className="font-mono text-sm text-emerald-400 mt-1">
                          {formatINR(ev.advanceReceived)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#F8F5F0]/50">Balance Due</p>
                        <p className="font-mono text-sm text-[#C8A24A] mt-1">
                          {formatINR(balanceDue)}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-[#F8F5F0]/60 mt-3">
                      Catering: {CATERING_TIERS[ev.cateringTier].name} ({formatINR(ev.perPlateRate)}
                      /plate) · Decor: {DECOR_TIERS[ev.decorTier].name}
                    </p>
                  </div>

                  {/* Custom Payment Bar */}
                  {balanceDue > 0 && (
                    <div className="bg-[#0A0A0B] border border-white/10 p-3 flex flex-wrap items-center gap-2 text-xs">
                      <input
                        type="number"
                        min={1}
                        max={balanceDue}
                        placeholder={`Amount ₹ (default ${Math.min(balanceDue, 100000)})`}
                        aria-label={`Payment amount for ${ev.referenceCode}`}
                        value={payAmountByEvent[ev.id] ?? ''}
                        onChange={(e) =>
                          setPayAmountByEvent((prev) => ({ ...prev, [ev.id]: e.target.value }))
                        }
                        className="flex-1 min-w-[120px] px-2.5 py-1.5 bg-[#141416] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                      />
                      <select
                        aria-label={`Payment mode for ${ev.referenceCode}`}
                        value={payModeByEvent[ev.id] ?? 'Bank Transfer'}
                        onChange={(e) =>
                          setPayModeByEvent((prev) => ({
                            ...prev,
                            [ev.id]: e.target.value as PaymentMethod,
                          }))
                        }
                        className="px-2.5 py-1.5 bg-[#141416] border border-[#C8A24A]/25 text-[#F8F5F0]"
                      >
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="UPI">UPI</option>
                        <option value="Card">Card</option>
                        <option value="Cash">Cash</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleCustomPayment(ev)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#C8A24A] text-[#0A0A0B] hover:bg-[#E6CA7E] font-semibold uppercase tracking-wider"
                      >
                        <IndianRupee className="w-3 h-3" />
                        Credit
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      data-testid={`open-beo-${ev.referenceCode}`}
                      onClick={() => setBeoEvent(ev)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1F1D18] border border-[#C8A24A]/50 text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#0A0A0B] transition-colors text-xs font-semibold"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Function Prospectus (BEO)
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePaymentReminder(ev)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0A0A0B] border border-white/20 text-[#F8F5F0] hover:border-[#C8A24A] transition-colors text-xs font-medium"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#C8A24A]" />
                      WhatsApp Reminder
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* PRINTABLE BANQUET EVENT ORDER (BEO / FUNCTION PROSPECTUS) MODAL */}
      {beoEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="beo-modal-title"
        >
          <div className="w-full max-w-2xl bg-[#F8F5F0] text-[#181715] border border-[#C8A24A] max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="p-6 sm:p-8 space-y-5 text-xs">
              <div className="flex items-start justify-between border-b border-[#181715]/15 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#0A0A0B]">
                    <AurestaCrest className="w-6 h-9" />
                  </div>
                  <div>
                    <p className="uppercase tracking-[0.2em] text-[#A88332] font-semibold text-[10px]">
                      {state.propertyConfig.hotelName} · Banquet Event Order (BEO)
                    </p>
                    <h3 id="beo-modal-title" className="font-serif text-2xl font-semibold mt-0.5">
                      {beoEvent.clientName}
                    </h3>
                    <p className="text-[10px] text-[#66625B] mt-0.5">
                      {state.propertyConfig.address}, {state.propertyConfig.city},{' '}
                      {state.propertyConfig.state} {state.propertyConfig.pinCode} · GSTIN{' '}
                      {state.propertyConfig.gstin}
                    </p>
                  </div>
                </div>
                <div className="text-right font-mono">
                  <p className="font-semibold">{beoEvent.referenceCode}</p>
                  <p className="text-[#66625B]">
                    {beoEvent.date} · {beoEvent.slot}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#EFEAE0] p-4">
                <div>
                  <span className="text-[#66625B] block">Event Type</span>
                  <span className="font-semibold">{beoEvent.eventType}</span>
                </div>
                <div>
                  <span className="text-[#66625B] block">Hall Layout</span>
                  <span className="font-semibold">{BANQUET_LAYOUTS[beoEvent.layoutId].name}</span>
                </div>
                <div>
                  <span className="text-[#66625B] block">Guaranteed Pax</span>
                  <span className="font-mono font-semibold">{beoEvent.guestCount} Guests</span>
                </div>
                <div>
                  <span className="text-[#66625B] block">Client Contact</span>
                  <span className="font-mono">{beoEvent.phone}</span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="border border-[#181715]/15 p-3.5">
                  <p className="font-semibold uppercase tracking-wider text-[10px] text-[#A88332]">
                    Culinary &amp; Kitchen Production Instructions
                  </p>
                  <p className="font-medium mt-1">
                    {CATERING_TIERS[beoEvent.cateringTier].name} ({formatINR(beoEvent.perPlateRate)}/plate)
                  </p>
                  <p className="text-[#66625B] mt-0.5">
                    {CATERING_TIERS[beoEvent.cateringTier].summary}
                  </p>
                </div>

                <div className="border border-[#181715]/15 p-3.5">
                  <p className="font-semibold uppercase tracking-wider text-[10px] text-[#A88332]">
                    Decor, Staging &amp; AV Engineering Brief
                  </p>
                  <p className="font-medium mt-1">{DECOR_TIERS[beoEvent.decorTier].name}</p>
                  <p className="text-[#66625B] mt-0.5">
                    {DECOR_TIERS[beoEvent.decorTier].summary} · Hall: {BANQUET_LAYOUTS[beoEvent.layoutId].dimensions}
                  </p>
                </div>

                {beoEvent.notes && (
                  <div className="border border-[#181715]/15 p-3.5 bg-[#FFFDF8]">
                    <p className="font-semibold uppercase tracking-wider text-[10px] text-[#A88332]">
                      Special Host Directives
                    </p>
                    <p className="mt-1">{beoEvent.notes}</p>
                  </div>
                )}
              </div>

              <div className="border-t border-[#181715]/20 pt-3 space-y-1.5 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#66625B]">Contract Total (Incl. GST)</span>
                  <span className="font-mono font-semibold">{formatINR(beoEvent.totalContractValue)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Advance Credited</span>
                  <span className="font-mono">-{formatINR(beoEvent.advanceReceived)}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold pt-2 border-t border-[#181715]/15">
                  <span>Balance Payable Prior to Event</span>
                  <span className="font-mono">
                    {formatINR(Math.max(0, beoEvent.totalContractValue - beoEvent.advanceReceived))}
                  </span>
                </div>
                <div className="pt-2 text-[10px] text-[#66625B] flex flex-wrap justify-between gap-2">
                  <span>
                    Bank: {state.propertyConfig.bankName} · A/C {state.propertyConfig.bankAccountNo}{' '}
                    · IFSC {state.propertyConfig.bankIfsc}
                  </span>
                  <span className="font-mono">UPI: {state.propertyConfig.upiId}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#181715]/15">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#0A0A0B] text-[#F8F5F0] uppercase tracking-wider font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print BEO Sheet
                </button>
                <button
                  type="button"
                  onClick={() => setBeoEvent(null)}
                  className="px-4 py-2.5 border border-[#181715]/25 hover:bg-[#EFEAE0]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NEW BANQUET EVENT MODAL */}
      {newModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-banquet-title"
        >
          <form
            onSubmit={handleCreateEvent}
            className="w-full max-w-xl bg-[#141416] border border-[#C8A24A]/40 text-[#F8F5F0] p-6 space-y-4 max-h-[92vh] overflow-y-auto"
            noValidate
          >
            <div className="flex items-center justify-between border-b border-[#C8A24A]/20 pb-3">
              <h3 id="new-banquet-title" className="font-serif text-2xl">
                Confirm New Banquet Slot
              </h3>
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                aria-label="Close new banquet modal"
                className="p-1.5 text-[#F8F5F0]/65 hover:text-[#F8F5F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Client / Host Name *</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g. Dutta Family Reception"
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">WhatsApp Phone *</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98620 XXXXX"
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="client@domain.com"
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Hall Layout</label>
                <select
                  value={layoutId}
                  onChange={(e) => setLayoutId(e.target.value as BanquetLayoutId)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                >
                  <option value="cluster">Cluster Banquet (350 pax)</option>
                  <option value="theatre">Theatre Style (500 pax)</option>
                  <option value="floating">Reception Floating (700 pax)</option>
                  <option value="boardroom">U-Shape Boardroom (120 pax)</option>
                </select>
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] [color-scheme:dark]"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Slot</label>
                <select
                  value={slot}
                  onChange={(e) => setSlot(e.target.value as BanquetSlot)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                >
                  <option value="Morning">Morning</option>
                  <option value="Evening">Evening</option>
                  <option value="Full Day">Full Day</option>
                </select>
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Event Type</label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value as BanquetEventType)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                >
                  <option value="Royal Wedding">Royal Wedding</option>
                  <option value="Corporate Conference">Corporate Conference</option>
                  <option value="Reception">Reception</option>
                  <option value="Private Gala">Private Gala</option>
                </select>
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Guest Count</label>
                <input
                  type="number"
                  value={guestCount}
                  onChange={(e) => setGuestCount(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Catering Package</label>
                <select
                  value={cateringTier}
                  onChange={(e) => setCateringTier(e.target.value as CateringTierId)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                >
                  <option value="royal_veg">Royal Veg (₹1,150/plate)</option>
                  <option value="heritage_nonveg">Heritage Non-Veg (₹1,550/plate)</option>
                  <option value="maharaja_grand">Maharaja Gala (₹2,100/plate)</option>
                </select>
              </div>
              <div>
                <label className="block text-[#F8F5F0]/65 mb-1">Decor &amp; Production</label>
                <select
                  value={decorTier}
                  onChange={(e) => setDecorTier(e.target.value as DecorTierId)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                >
                  <option value="classic_floral">Classic Floral (₹35,000)</option>
                  <option value="imperial_chandelier">Imperial Chandelier (₹68,000)</option>
                  <option value="royal_mandap">Royal Mandap (₹1,25,000)</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[#F8F5F0]/65 mb-1">Advance Received (₹)</label>
                <input
                  type="number"
                  value={advanceReceived}
                  onChange={(e) => setAdvanceReceived(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[#F8F5F0]/65 mb-1">BEO Special Instructions</label>
                <input
                  type="text"
                  placeholder="Live counters, VIP parking, stage timings..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                />
              </div>
            </div>

            {formError && (
              <p role="alert" className="text-xs text-red-300 bg-red-950/50 border border-red-500/40 p-2.5">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-[#C8A24A] text-[#0A0A0B] hover:bg-[#A88332] text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Lock Banquet Date &amp; Add to Calendar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

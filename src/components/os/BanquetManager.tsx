import React, { useMemo, useState } from 'react';
import { Calendar, IndianRupee, MessageCircle, Plus, X } from 'lucide-react';
import {
  BanquetEvent,
  BanquetEventType,
  BanquetLayoutId,
  BanquetSlot,
  CateringTierId,
  DecorTierId,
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

const DAYS_IN_DEC_2026 = Array.from({ length: 31 }, (_, i) => i + 1);

export function BanquetManager() {
  const { state, createBanquetEvent, recordBanquetPayment, openWhatsAppModal } = useAurestaStore();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [newModalOpen, setNewModalOpen] = useState(false);

  // New banquet booking form
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [eventType, setEventType] = useState<BanquetEventType>('Royal Wedding');
  const [layoutId, setLayoutId] = useState<BanquetLayoutId>('cluster');
  const [date, setDate] = useState('2026-12-20');
  const [slot, setSlot] = useState<BanquetSlot>('Evening');
  const [guestCount, setGuestCount] = useState(300);
  const [cateringTier, setCateringTier] = useState<CateringTierId>('heritage_nonveg');
  const [decorTier, setDecorTier] = useState<DecorTierId>('imperial_chandelier');
  const [advanceReceived, setAdvanceReceived] = useState(150000);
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
    });

    openWhatsAppModal({
      title: `Banquet Payment Reminder · ${ev.referenceCode}`,
      recipientName: ev.clientName,
      recipientPhone: ev.phone,
      triggerType: 'Banquet Payment Reminder',
      message: msg,
    });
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
      eventType,
      layoutId,
      date,
      slot,
      guestCount,
      cateringTier,
      decorTier,
      advanceReceived,
      status: 'Confirmed',
    });
    setClientName('');
    setPhone('');
    setNewModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#C8A24A]/20">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#C8A24A]">
            Banquet Master Calendar · Double-Booking Lock Active
          </p>
          <h2 className="font-serif text-3xl text-[#F8F5F0] mt-1">
            December 2026 Schedule &amp; Catering Contracts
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

                  <div className="flex flex-wrap gap-2.5 pt-2">
                    {balanceDue > 0 && (
                      <button
                        type="button"
                        onClick={() => recordBanquetPayment(ev.id, Math.min(balanceDue, 100000))}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0A0A0B] border border-[#C8A24A]/45 text-[#C8A24A] hover:bg-[#C8A24A] hover:text-[#0A0A0B] transition-colors text-xs font-medium"
                      >
                        <IndianRupee className="w-3.5 h-3.5" />
                        Record ₹1L Payment
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handlePaymentReminder(ev)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0A0A0B] border border-white/20 text-[#F8F5F0] hover:border-[#C8A24A] transition-colors text-xs font-medium"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#C8A24A]" />
                      WhatsApp Payment Reminder
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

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
            className="w-full max-w-lg bg-[#141416] border border-[#C8A24A]/40 text-[#F8F5F0] p-6 space-y-4"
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
                <label className="block text-[#F8F5F0]/65 mb-1">Advance Received (₹)</label>
                <input
                  type="number"
                  value={advanceReceived}
                  onChange={(e) => setAdvanceReceived(Number(e.target.value))}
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

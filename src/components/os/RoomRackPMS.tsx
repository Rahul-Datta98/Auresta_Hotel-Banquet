import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  KeyRound,
  MessageCircle,
  PlusCircle,
  Printer,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { PaymentMethod, Room, RoomStatus } from '../../types/hotel';
import { ROOM_CATEGORIES } from '../../data/seedData';
import { useAurestaStore } from '../../store/useAurestaStore';
import {
  calculateRoomFolioSummary,
  formatFolioWhatsAppMessage,
  formatINR,
} from '../../utils/hotelLogic';
import { AurestaCrest } from '../AurestaLogo';

const STATUS_META: Record<
  RoomStatus,
  { label: string; border: string; bg: string; text: string }
> = {
  vacant_clean: {
    label: 'Vacant Clean',
    border: 'border-emerald-500/35',
    bg: 'bg-emerald-950/25',
    text: 'text-emerald-300',
  },
  occupied: {
    label: 'Occupied',
    border: 'border-[#C8A24A]/55',
    bg: 'bg-[#C8A24A]/12',
    text: 'text-[#E6C975]',
  },
  reserved: {
    label: 'Reserved',
    border: 'border-sky-400/40',
    bg: 'bg-sky-950/30',
    text: 'text-sky-300',
  },
  housekeeping: {
    label: 'Housekeeping / Dirty',
    border: 'border-amber-500/40',
    bg: 'bg-amber-950/25',
    text: 'text-amber-300',
  },
  maintenance: {
    label: 'Maintenance',
    border: 'border-red-500/40',
    bg: 'bg-red-950/25',
    text: 'text-red-300',
  },
};

export function RoomRackPMS() {
  const {
    state,
    updateRoomStatus,
    checkInRoom,
    postCustomRoomCharge,
    checkoutRoom,
    openWhatsAppModal,
  } = useAurestaStore();

  const [statusFilter, setStatusFilter] = useState<'all' | RoomStatus>('all');
  const [selectedRoomNumber, setSelectedRoomNumber] = useState<string | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [checkoutMethod, setCheckoutMethod] = useState<PaymentMethod>('UPI');

  // Service charge form
  const [serviceDesc, setServiceDesc] = useState('');
  const [serviceAmount, setServiceAmount] = useState('');
  const [serviceGst, setServiceGst] = useState(12);

  const selectedRoom: Room | null = useMemo(
    () => state.rooms.find((r) => r.number === selectedRoomNumber) ?? null,
    [state.rooms, selectedRoomNumber]
  );

  const selectedFolio = useMemo(
    () => (selectedRoom ? calculateRoomFolioSummary(selectedRoom) : null),
    [selectedRoom]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<RoomStatus, number> = {
      vacant_clean: 0,
      occupied: 0,
      reserved: 0,
      housekeeping: 0,
      maintenance: 0,
    };
    for (const r of state.rooms) counts[r.status] += 1;
    return counts;
  }, [state.rooms]);

  const floors = [1, 2, 3, 4];

  const handleAddServiceCharge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom) return;
    const amt = Number(serviceAmount);
    if (!serviceDesc.trim() || !Number.isFinite(amt) || amt <= 0) return;
    postCustomRoomCharge(selectedRoom.number, serviceDesc.trim(), amt, serviceGst);
    setServiceDesc('');
    setServiceAmount('');
  };

  const handleSendWhatsAppFolio = () => {
    if (!selectedRoom || !selectedFolio) return;
    const msg = formatFolioWhatsAppMessage(selectedRoom, selectedFolio);
    openWhatsAppModal({
      title: `Digital GST Bill · Room ${selectedRoom.number}`,
      recipientName: selectedRoom.currentGuest?.guestName ?? 'Guest',
      recipientPhone: selectedRoom.currentGuest?.phone ?? state.whatsappConfig.receptionPhone,
      triggerType: 'Guest Digital GST Receipt',
      message: msg,
    });
  };

  const handleConfirmCheckout = () => {
    if (!selectedRoom) return;
    checkoutRoom(selectedRoom.number, checkoutMethod);
    setShowInvoiceModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#C8A24A]/20">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#C8A24A]">
            Front Desk PMS · Live Room Rack (101–404)
          </p>
          <h2 className="font-serif text-3xl text-[#F8F5F0] mt-1">
            Interactive Suite Allocation &amp; Unified Folios
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 text-xs border transition-colors whitespace-nowrap ${
              statusFilter === 'all'
                ? 'bg-[#C8A24A] text-[#0A0A0B] border-[#C8A24A] font-semibold'
                : 'bg-[#141416] text-[#F8F5F0]/75 border-[#C8A24A]/20 hover:border-[#C8A24A]/50'
            }`}
          >
            All ({state.rooms.length})
          </button>
          {(Object.keys(STATUS_META) as RoomStatus[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs border transition-colors whitespace-nowrap tabular-nums ${
                statusFilter === st
                  ? 'bg-[#C8A24A] text-[#0A0A0B] border-[#C8A24A] font-semibold'
                  : 'bg-[#141416] text-[#F8F5F0]/75 border-[#C8A24A]/20 hover:border-[#C8A24A]/50'
              }`}
            >
              {STATUS_META[st].label} ({statusCounts[st]})
            </button>
          ))}
        </div>
      </div>

      {/* Floor-by-Floor Room Grid */}
      <div className="space-y-6">
        {floors.map((floor) => {
          const floorRooms = state.rooms.filter(
            (r) => r.floor === floor && (statusFilter === 'all' || r.status === statusFilter)
          );
          if (floorRooms.length === 0) return null;
          const catInfo = ROOM_CATEGORIES.find((c) => c.id === floorRooms[0].categoryId);

          return (
            <div key={floor} className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#F8F5F0]/60">
                <span className="uppercase tracking-[0.18em] text-[#C8A24A]">
                  Floor 0{floor} · {catInfo?.name}
                </span>
                <span className="font-mono tabular-nums">
                  Base Tariff: {catInfo ? formatINR(catInfo.tariff) : ''}/night
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {floorRooms.map((room) => {
                  const meta = STATUS_META[room.status];
                  const folio = calculateRoomFolioSummary(room);
                  return (
                    <button
                      key={room.number}
                      type="button"
                      onClick={() => setSelectedRoomNumber(room.number)}
                      className={`text-left p-5 border transition-colors hover:border-[#C8A24A] ${meta.bg} ${meta.border}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-2xl font-semibold text-[#F8F5F0] tabular-nums">
                          {room.number}
                        </span>
                        <span className={`text-[11px] font-medium uppercase tracking-wider ${meta.text}`}>
                          {meta.label}
                        </span>
                      </div>

                      {room.currentGuest ? (
                        <div className="mt-4 pt-3 border-t border-white/10 space-y-1">
                          <p className="text-sm font-medium text-[#F8F5F0] truncate">
                            {room.currentGuest.guestName}
                          </p>
                          <p className="text-[11px] font-mono text-[#F8F5F0]/55 tabular-nums">
                            {room.currentGuest.bookingId} · Out: {room.currentGuest.checkOut}
                          </p>
                          <div className="flex items-center justify-between pt-2 text-xs tabular-nums">
                            <span className="text-[#F8F5F0]/55">Pending Folio</span>
                            <span className="font-mono text-[#C8A24A] font-semibold">
                              {formatINR(folio.pendingBalance)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 pt-3 border-t border-white/10 text-xs text-[#F8F5F0]/50">
                          {room.status === 'vacant_clean'
                            ? 'Ready for instant check-in or direct web booking'
                            : room.status === 'housekeeping'
                            ? 'Click to mark clean & release inventory'
                            : 'Scheduled maintenance hold'}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* UNIFIED GUEST FOLIO DRAWER */}
      {selectedRoom && selectedFolio && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="folio-drawer-title"
        >
          <div className="w-full max-w-xl bg-[#141416] text-[#F8F5F0] h-full overflow-y-auto border-l border-[#C8A24A]/35 flex flex-col">
            {/* Drawer Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-5 bg-[#0A0A0B] border-b border-[#C8A24A]/25">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A24A]">
                  Unified Guest Folio · {STATUS_META[selectedRoom.status].label}
                </p>
                <h3 id="folio-drawer-title" className="font-serif text-2xl mt-0.5 tabular-nums">
                  Room {selectedRoom.number} ·{' '}
                  {ROOM_CATEGORIES.find((c) => c.id === selectedRoom.categoryId)?.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoomNumber(null)}
                aria-label="Close guest folio"
                className="p-2 text-[#F8F5F0]/70 hover:text-[#F8F5F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              {/* Quick Room Status Actions */}
              <div className="flex flex-wrap gap-2">
                {selectedRoom.status === 'reserved' && (
                  <button
                    type="button"
                    onClick={() => checkInRoom(selectedRoom.number)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#A88332]"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    Check-In Guest
                  </button>
                )}

                {(selectedRoom.status === 'housekeeping' || selectedRoom.status === 'maintenance') && (
                  <button
                    type="button"
                    onClick={() => updateRoomStatus(selectedRoom.number, 'vacant_clean')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white text-xs font-semibold uppercase tracking-[0.14em] hover:bg-emerald-500"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Mark Vacant Clean
                  </button>
                )}

                {selectedRoom.status === 'vacant_clean' && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateRoomStatus(selectedRoom.number, 'housekeeping')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 border border-amber-500/40 text-amber-300 text-xs uppercase tracking-[0.14em] hover:bg-amber-950/40"
                    >
                      Flag Housekeeping
                    </button>
                    <button
                      type="button"
                      onClick={() => updateRoomStatus(selectedRoom.number, 'maintenance')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 border border-red-500/40 text-red-300 text-xs uppercase tracking-[0.14em] hover:bg-red-950/40"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      Put in Maintenance
                    </button>
                  </>
                )}
              </div>

              {selectedRoom.currentGuest ? (
                <>
                  {/* Guest Info */}
                  <div className="bg-[#0A0A0B] border border-[#C8A24A]/20 p-5 grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="text-[#F8F5F0]/50">Primary Guest</p>
                      <p className="text-sm font-medium text-[#F8F5F0] mt-0.5">
                        {selectedRoom.currentGuest.guestName}
                      </p>
                      <p className="font-mono text-[#C8A24A] mt-0.5 tabular-nums">
                        {selectedRoom.currentGuest.phone}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#F8F5F0]/50">Reservation Reference</p>
                      <p className="font-mono text-sm text-[#F8F5F0] mt-0.5">
                        {selectedRoom.currentGuest.bookingId}
                      </p>
                      <p className="text-[#F8F5F0]/60 mt-0.5 tabular-nums">
                        {selectedRoom.currentGuest.checkIn} → {selectedRoom.currentGuest.checkOut} (
                        {selectedRoom.currentGuest.nights}N)
                      </p>
                    </div>
                  </div>

                  {/* Itemized Folio Ledger (Rooms + Auto-Synced F&B POS) */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs uppercase tracking-[0.18em] text-[#C8A24A]">
                        Live Folio Charges (Room + Auto-Synced F&amp;B)
                      </p>
                      <span className="font-mono text-[11px] text-[#F8F5F0]/55 tabular-nums">
                        {selectedRoom.folioCharges.length} Line Items
                      </span>
                    </div>

                    <div className="border border-[#C8A24A]/20 divide-y divide-[#C8A24A]/15 bg-[#0A0A0B]">
                      {selectedRoom.folioCharges.map((ch) => (
                        <div key={ch.id} className="p-3.5 flex items-start justify-between gap-3 text-xs">
                          <div>
                            <p className="text-[#F8F5F0] font-medium">{ch.description}</p>
                            <p className="text-[#F8F5F0]/50 mt-0.5 tabular-nums">
                              {ch.date} · {ch.category.toUpperCase()} · GST {ch.gstRate}% (
                              {formatINR(ch.gstAmount)})
                            </p>
                          </div>
                          <span className="font-mono text-sm text-[#F8F5F0] tabular-nums shrink-0">
                            {formatINR(ch.total)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Post Custom Service Charge */}
                  <form
                    onSubmit={handleAddServiceCharge}
                    className="bg-[#0A0A0B] border border-[#C8A24A]/20 p-4 space-y-3"
                  >
                    <p className="text-xs uppercase tracking-[0.16em] text-[#C8A24A] flex items-center gap-2">
                      <PlusCircle className="w-3.5 h-3.5" />
                      Post Service Charge (Laundry, Minibar, Airport Sedan)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <input
                        type="text"
                        placeholder="Charge description (e.g. Express Silk Pressing)"
                        aria-label="Service charge description"
                        value={serviceDesc}
                        onChange={(e) => setServiceDesc(e.target.value)}
                        className="sm:col-span-6 px-3 py-2 bg-[#141416] border border-[#C8A24A]/25 text-xs text-[#F8F5F0] focus:outline-none focus:border-[#C8A24A]"
                      />
                      <input
                        type="number"
                        placeholder="Amount ₹"
                        aria-label="Service charge amount in INR"
                        value={serviceAmount}
                        onChange={(e) => setServiceAmount(e.target.value)}
                        className="sm:col-span-3 px-3 py-2 bg-[#141416] border border-[#C8A24A]/25 text-xs text-[#F8F5F0] tabular-nums focus:outline-none focus:border-[#C8A24A]"
                      />
                      <select
                        aria-label="GST rate percentage"
                        value={serviceGst}
                        onChange={(e) => setServiceGst(Number(e.target.value))}
                        className="sm:col-span-3 px-2 py-2 bg-[#141416] border border-[#C8A24A]/25 text-xs text-[#F8F5F0]"
                      >
                        <option value={5}>5% GST</option>
                        <option value={12}>12% GST</option>
                        <option value={18}>18% GST</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] bg-[#1F1D18] border border-[#C8A24A]/45 text-[#C8A24A] hover:bg-[#C8A24A] hover:text-[#0A0A0B] transition-colors"
                    >
                      Post Charge to Room {selectedRoom.number}
                    </button>
                  </form>

                  {/* Folio Summary */}
                  <div className="bg-[#0A0A0B] border border-[#C8A24A]/35 p-5 space-y-2 text-sm">
                    <div className="flex justify-between text-[#F8F5F0]/70">
                      <span>Room &amp; Enhancements (Pre-Tax)</span>
                      <span className="font-mono tabular-nums">
                        {formatINR(selectedFolio.roomSubtotal + selectedFolio.otherSubtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#F8F5F0]/70">
                      <span>Restaurant &amp; In-Room Dining (Pre-Tax)</span>
                      <span className="font-mono tabular-nums">
                        {formatINR(selectedFolio.fnbSubtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-[#F8F5F0]/55">
                      <span>Total Indian GST (CGST + SGST)</span>
                      <span className="font-mono tabular-nums">{formatINR(selectedFolio.totalGst)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#C8A24A]/20 font-medium">
                      <span>Grand Total</span>
                      <span className="font-mono tabular-nums">{formatINR(selectedFolio.grandTotal)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-emerald-400">
                      <span>Advance Paid</span>
                      <span className="font-mono tabular-nums">-{formatINR(selectedFolio.advancePaid)}</span>
                    </div>
                    <div className="flex items-baseline justify-between pt-3 border-t border-[#C8A24A]/30">
                      <span className="text-xs uppercase tracking-[0.16em] text-[#C8A24A]">
                        Pending Balance
                      </span>
                      <span className="font-serif text-3xl text-[#C8A24A] tabular-nums">
                        {formatINR(selectedFolio.pendingBalance)}
                      </span>
                    </div>
                  </div>

                  {/* Checkout & WhatsApp Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setShowInvoiceModal(true)}
                      className="inline-flex items-center justify-center gap-2 py-3.5 px-4 bg-[#C8A24A] text-[#0A0A0B] hover:bg-[#A88332] transition-colors text-xs font-semibold uppercase tracking-[0.14em]"
                    >
                      <FileText className="w-4 h-4" />
                      Checkout &amp; GST Invoice
                    </button>
                    <button
                      type="button"
                      onClick={handleSendWhatsAppFolio}
                      className="inline-flex items-center justify-center gap-2 py-3.5 px-4 border border-[#C8A24A]/45 text-[#F8F5F0] hover:bg-[#C8A24A]/15 transition-colors text-xs font-semibold uppercase tracking-[0.14em]"
                    >
                      <MessageCircle className="w-4 h-4 text-[#C8A24A]" />
                      Send Bill on WhatsApp
                    </button>
                  </div>
                </>
              ) : (
                <div className="p-8 border border-dashed border-[#C8A24A]/25 text-center space-y-2">
                  <CheckCircle2 className="w-7 h-7 text-[#C8A24A] mx-auto" />
                  <p className="font-serif text-xl text-[#F8F5F0]">No Active Guest Folio</p>
                  <p className="text-xs text-[#F8F5F0]/60">
                    Reserve this suite from the Guest Portal to watch it populate here in real time.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FORMAL INDIAN GST TAX INVOICE MODAL */}
      {showInvoiceModal && selectedRoom && selectedFolio && selectedRoom.currentGuest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gst-invoice-title"
        >
          <div className="w-full max-w-2xl bg-[#F8F5F0] text-[#181715] border border-[#C8A24A] shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="p-6 sm:p-8 space-y-6">
              {/* Invoice Masthead */}
              <div className="flex items-start justify-between border-b border-[#181715]/15 pb-5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#0A0A0B]">
                    <AurestaCrest className="w-7 h-10" />
                  </div>
                  <div>
                    <h3 id="gst-invoice-title" className="font-serif text-2xl font-semibold">
                      Hotel Auresta &amp; Banquet Hall
                    </h3>
                    <p className="text-xs text-[#66625B]">
                      R7FC+W57, Bardowali, Agartala, Tripura 799003 · GSTIN: 16AABCA9421K1Z8
                    </p>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <p className="uppercase tracking-[0.18em] text-[#A88332] font-semibold">
                    Tax Invoice (Original)
                  </p>
                  <p className="font-mono mt-1">INV-{selectedRoom.currentGuest.bookingId}</p>
                  <p className="text-[#66625B] mt-0.5">State Code: 16 (Tripura)</p>
                </div>
              </div>

              {/* Guest Details */}
              <div className="grid grid-cols-2 gap-4 text-xs bg-[#EFEAE0] p-4">
                <div>
                  <p className="text-[#66625B]">Billed To</p>
                  <p className="text-sm font-semibold mt-0.5">{selectedRoom.currentGuest.guestName}</p>
                  <p className="mt-0.5">{selectedRoom.currentGuest.phone}</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-[#66625B]">Room {selectedRoom.number}</p>
                  <p className="mt-0.5">
                    Stay: {selectedRoom.currentGuest.checkIn} to {selectedRoom.currentGuest.checkOut}
                  </p>
                  <p className="mt-0.5">SAC: 996311 (Accommodation) / 996332 (F&amp;B)</p>
                </div>
              </div>

              {/* Line Items Table */}
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#181715]/20 text-left text-[#66625B]">
                    <th className="py-2 font-medium">Particulars</th>
                    <th className="py-2 font-medium text-right">Taxable ₹</th>
                    <th className="py-2 font-medium text-right">GST</th>
                    <th className="py-2 font-medium text-right">Total ₹</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#181715]/10 tabular-nums">
                  {selectedRoom.folioCharges.map((ch) => (
                    <tr key={ch.id}>
                      <td className="py-2.5 pr-2">{ch.description}</td>
                      <td className="py-2.5 text-right font-mono">{formatINR(ch.amount)}</td>
                      <td className="py-2.5 text-right font-mono">
                        {ch.gstRate}% ({formatINR(ch.gstAmount)})
                      </td>
                      <td className="py-2.5 text-right font-mono font-medium">
                        {formatINR(ch.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals */}
              <div className="border-t border-[#181715]/20 pt-4 space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#66625B]">CGST + SGST Total</span>
                  <span className="font-mono">{formatINR(selectedFolio.totalGst)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#66625B]">Advance Credited</span>
                  <span className="font-mono">-{formatINR(selectedFolio.advancePaid)}</span>
                </div>
                <div className="flex justify-between text-base font-semibold pt-2 border-t border-[#181715]/15">
                  <span>Net Balance Due</span>
                  <span className="font-mono">{formatINR(selectedFolio.pendingBalance)}</span>
                </div>
              </div>

              {/* Settlement Method & Buttons */}
              <div className="pt-4 border-t border-[#181715]/15 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#66625B]">Settlement Mode:</span>
                  {(['UPI', 'Card', 'Cash', 'Split'] as PaymentMethod[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCheckoutMethod(m)}
                      className={`px-3 py-1.5 text-xs border ${
                        checkoutMethod === m
                          ? 'bg-[#0A0A0B] text-[#F8F5F0] border-[#0A0A0B]'
                          : 'bg-white text-[#181715] border-[#181715]/20'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase tracking-wider border border-[#181715]/30 hover:bg-[#EFEAE0]"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmCheckout}
                    className="px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] bg-[#0A0A0B] text-[#F8F5F0] hover:bg-[#C8A24A] hover:text-[#0A0A0B] transition-colors"
                  >
                    Settle &amp; Checkout Room {selectedRoom.number}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowInvoiceModal(false)}
                    className="px-3 py-2.5 text-xs text-[#66625B] hover:text-[#181715]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

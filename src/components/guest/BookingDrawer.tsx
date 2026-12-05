import React, { useMemo, useState } from 'react';
import { Check, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { BookingAddon, RoomCategory } from '../../types/hotel';
import { ConfirmedBookingResult, useAurestaStore } from '../../store/useAurestaStore';
import {
  BOOKING_ADDONS,
  calculateNights,
  calculateRoomBookingTotals,
  formatBookingWhatsAppMessage,
  formatINR,
} from '../../utils/hotelLogic';
import { AurestaCrest, ImageWithFallback } from '../AurestaLogo';

interface BookingDrawerProps {
  category: RoomCategory | null;
  checkIn: string;
  checkOut: string;
  adults: number;
  childrenCount: number;
  onClose: () => void;
  onSwitchToOS: () => void;
}

export function BookingDrawer({
  category,
  checkIn,
  checkOut,
  adults,
  childrenCount,
  onClose,
  onSwitchToOS,
}: BookingDrawerProps) {
  const { createRoomBooking, openWhatsAppModal } = useAurestaStore();
  const [localCheckIn, setLocalCheckIn] = useState(checkIn);
  const [localCheckOut, setLocalCheckOut] = useState(checkOut);
  const [selectedAddons, setSelectedAddons] = useState<BookingAddon['id'][]>([]);
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedBookingResult | null>(null);

  const nights = useMemo(
    () => calculateNights(localCheckIn, localCheckOut),
    [localCheckIn, localCheckOut]
  );

  const totals = useMemo(() => {
    if (!category) return null;
    return calculateRoomBookingTotals(category.tariff, nights, selectedAddons);
  }, [category, nights, selectedAddons]);

  if (!category || !totals) return null;

  const toggleAddon = (id: BookingAddon['id']) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (guestName.trim().length < 2) {
      setFormError('Please enter the primary guest full name.');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setFormError('Please provide a valid 10-digit mobile number for instant confirmation.');
      return;
    }
    if (!email.includes('@') || !email.includes('.')) {
      setFormError('Please enter a valid email address for your formal GST voucher.');
      return;
    }

    const result = createRoomBooking({
      categoryId: category.id,
      guestName,
      phone,
      email,
      checkIn: localCheckIn,
      checkOut: localCheckOut,
      adults,
      children: childrenCount,
      selectedAddons,
      specialRequests,
    });

    if (!result) {
      setFormError('All suites in this category are currently reserved. Please select another suite.');
      return;
    }

    setConfirmed(result);
  };

  const handleWhatsAppVoucher = () => {
    if (!confirmed) return;
    const msg = formatBookingWhatsAppMessage({
      bookingId: confirmed.bookingId,
      guestName: guestName.trim(),
      roomName: confirmed.roomName,
      roomNumber: confirmed.roomNumber,
      checkIn: localCheckIn,
      checkOut: localCheckOut,
      nights: confirmed.nights,
      grandTotal: confirmed.grandTotal,
    });

    openWhatsAppModal({
      title: 'Send Reservation Voucher',
      recipientName: guestName.trim(),
      recipientPhone: phone.trim(),
      triggerType: 'New Room Booking Alert',
      message: msg,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-drawer-title"
    >
      <div className="w-full max-w-xl bg-[#F8F5F0] text-[#181715] h-full overflow-y-auto shadow-2xl border-l border-[#C8A24A]/30 flex flex-col">
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-5 bg-[#0A0A0B] text-[#F8F5F0] border-b border-[#C8A24A]/25">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#C8A24A]">
              Direct Reservation · Zero Commission
            </p>
            <h3 id="booking-drawer-title" className="font-serif text-2xl mt-0.5">
              {confirmed ? 'Formal Confirmation Voucher' : category.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reservation drawer"
            className="p-2 text-[#F8F5F0]/70 hover:text-[#F8F5F0] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex-1">
          {confirmed ? (
            <div className="space-y-6">
              {/* Formal Voucher Card */}
              <div className="bg-[#0A0A0B] text-[#F8F5F0] p-6 border border-[#C8A24A]/40">
                <div className="flex items-start justify-between border-b border-[#C8A24A]/20 pb-5">
                  <div className="flex items-center gap-3">
                    <AurestaCrest className="w-7 h-10" />
                    <div>
                      <p className="font-serif text-xl tracking-wide text-[#F8F5F0]">Hotel Auresta</p>
                      <p className="text-xs text-[#C8A24A] tracking-wider">R7FC+W57, Bardowali, Agartala, Tripura 799003</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#F8F5F0]/60">
                      Booking Reference
                    </p>
                    <p className="font-mono text-base font-semibold text-[#C8A24A] tabular-nums">
                      {confirmed.bookingId}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 py-5 text-sm border-b border-[#C8A24A]/20">
                  <div>
                    <p className="text-xs text-[#F8F5F0]/55">Guest Name</p>
                    <p className="font-medium mt-0.5">{guestName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#F8F5F0]/55">Allocated Suite</p>
                    <p className="font-medium mt-0.5 tabular-nums">
                      {confirmed.roomName} · Room {confirmed.roomNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#F8F5F0]/55">Check-in (2:00 PM)</p>
                    <p className="font-mono text-xs mt-1">{localCheckIn}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#F8F5F0]/55">Check-out (11:00 AM)</p>
                    <p className="font-mono text-xs mt-1">{localCheckOut}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-5">
                  <div>
                    <p className="text-xs text-[#F8F5F0]/60">Total Tariff (Incl. Indian GST)</p>
                    <p className="text-xs text-emerald-400 mt-0.5">
                      Synced live to AurestaOS Front Desk Rack
                    </p>
                  </div>
                  <p className="font-serif text-3xl text-[#C8A24A] tabular-nums">
                    {formatINR(confirmed.grandTotal)}
                  </p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleWhatsAppVoucher}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#A88332] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send Confirmation via WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSwitchToOS();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 border border-[#181715] text-[#181715] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#181715] hover:text-[#F8F5F0] transition-colors whitespace-nowrap"
                >
                  Inspect in AurestaOS
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleConfirm} className="space-y-6" noValidate>
              {/* Suite Preview Header */}
              <div className="flex gap-4 items-center pb-5 border-b border-[#C8A24A]/25">
                <div className="w-28 h-20 shrink-0 overflow-hidden bg-[#141416]">
                  <ImageWithFallback
                    src={category.images[0]}
                    alt={category.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#66625B] tabular-nums">
                    {category.sizeSqFt} sq. ft. · {category.bedType}
                  </p>
                  <p className="font-serif text-2xl text-[#181715] mt-1 tabular-nums">
                    {formatINR(category.tariff)}
                    <span className="text-xs font-sans text-[#66625B] font-normal"> / night + GST</span>
                  </p>
                </div>
              </div>

              {/* Stay Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="drawer-checkin" className="block text-xs uppercase tracking-[0.14em] text-[#66625B] mb-1.5">
                    Check-in Date
                  </label>
                  <input
                    id="drawer-checkin"
                    type="date"
                    value={localCheckIn}
                    onChange={(e) => setLocalCheckIn(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#181715]/15 text-sm tabular-nums focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
                <div>
                  <label htmlFor="drawer-checkout" className="block text-xs uppercase tracking-[0.14em] text-[#66625B] mb-1.5">
                    Check-out Date
                  </label>
                  <input
                    id="drawer-checkout"
                    type="date"
                    value={localCheckOut}
                    onChange={(e) => setLocalCheckOut(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#181715]/15 text-sm tabular-nums focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
              </div>

              {/* Optional Add-ons */}
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#66625B] mb-3">
                  Curated Stay Enhancements
                </p>
                <div className="space-y-2.5">
                  {BOOKING_ADDONS.map((addon) => {
                    const active = selectedAddons.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() => toggleAddon(addon.id)}
                        className={`w-full text-left p-3.5 border transition-colors flex items-start justify-between gap-4 ${
                          active
                            ? 'bg-[#EFEAE0] border-[#C8A24A]'
                            : 'bg-white border-[#181715]/12 hover:border-[#C8A24A]/50'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 w-4 h-4 border flex items-center justify-center shrink-0 ${
                              active ? 'bg-[#C8A24A] border-[#C8A24A] text-[#0A0A0B]' : 'border-[#66625B]/50'
                            }`}
                          >
                            {active && <Check className="w-3 h-3" />}
                          </span>
                          <div>
                            <p className="text-sm font-medium text-[#181715]">{addon.name}</p>
                            <p className="text-xs text-[#66625B] mt-0.5">{addon.description}</p>
                          </div>
                        </div>
                        <span className="text-sm font-medium text-[#181715] tabular-nums whitespace-nowrap shrink-0">
                          +{formatINR(addon.price)}
                          {addon.perNight ? '/nt' : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Guest Details */}
              <div className="space-y-4 pt-2 border-t border-[#C8A24A]/25">
                <p className="text-xs uppercase tracking-[0.16em] text-[#66625B]">
                  Primary Guest Details
                </p>
                <div>
                  <label htmlFor="guest-full-name" className="block text-xs text-[#66625B] mb-1">
                    Full Name *
                  </label>
                  <input
                    id="guest-full-name"
                    type="text"
                    required
                    placeholder="e.g. Debashish Roy"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#181715]/15 text-sm focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="guest-phone" className="block text-xs text-[#66625B] mb-1">
                      WhatsApp / Mobile Number *
                    </label>
                    <input
                      id="guest-phone"
                      type="tel"
                      required
                      placeholder="+91 98620 XXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-[#181715]/15 text-sm tabular-nums focus:outline-none focus:border-[#C8A24A]"
                    />
                  </div>
                  <div>
                    <label htmlFor="guest-email" className="block text-xs text-[#66625B] mb-1">
                      Email Address *
                    </label>
                    <input
                      id="guest-email"
                      type="email"
                      required
                      placeholder="guest@domain.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-[#181715]/15 text-sm focus:outline-none focus:border-[#C8A24A]"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="guest-requests" className="block text-xs text-[#66625B] mb-1">
                    Bespoke Requests (Optional)
                  </label>
                  <input
                    id="guest-requests"
                    type="text"
                    placeholder="Airport flight number, pillow preference, celebration note"
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#181715]/15 text-sm focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
              </div>

              {/* Itemized Indian GST Calculation */}
              <div className="bg-[#EFEAE0] p-5 border border-[#C8A24A]/30 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#66625B]">
                    {category.name} × {totals.nights} Night{totals.nights > 1 ? 's' : ''}
                  </span>
                  <span className="font-medium tabular-nums">{formatINR(totals.roomBase)}</span>
                </div>
                {totals.addonsTotal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#66625B]">Stay Enhancements</span>
                    <span className="font-medium tabular-nums">{formatINR(totals.addonsTotal)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-[#66625B]">
                  <span>
                    Indian GST ({totals.gstRate}% Room Slab · CGST {formatINR(totals.cgst)} + SGST{' '}
                    {formatINR(totals.sgst)})
                  </span>
                  <span className="tabular-nums">{formatINR(totals.totalGst)}</span>
                </div>
                <div className="pt-3 mt-2 border-t border-[#C8A24A]/30 flex items-baseline justify-between">
                  <div>
                    <span className="text-xs uppercase tracking-[0.16em] text-[#181715] font-semibold">
                      Total Payable
                    </span>
                    <p className="text-[11px] text-[#66625B]">SAC {category.sacCode} · Instant Room Allocation</p>
                  </div>
                  <span className="font-serif text-3xl text-[#181715] tabular-nums">
                    {formatINR(totals.grandTotal)}
                  </span>
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 px-3.5 py-2.5">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-4 bg-[#0A0A0B] text-[#F8F5F0] hover:bg-[#C8A24A] hover:text-[#0A0A0B] transition-colors text-xs font-semibold uppercase tracking-[0.2em]"
              >
                Confirm Instant Reservation · {formatINR(totals.grandTotal)}
              </button>

              <p className="flex items-center justify-center gap-2 text-xs text-[#66625B]">
                <ShieldCheck className="w-4 h-4 text-[#C8A24A]" />
                Real-time inventory lock synced directly with Hotel Auresta Front Desk
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

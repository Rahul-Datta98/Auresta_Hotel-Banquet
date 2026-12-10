import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  KeyRound,
  LogOut,
  MessageCircle,
  ShieldCheck,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useSecurityStore } from '../../store/useSecurityStore';
import { useAurestaStore } from '../../store/useAurestaStore';
import { calculateRoomFolioSummary } from '../../utils/hotelLogic';
import { SpringCurrencyCounter } from '../ui/SpringCurrencyCounter';

interface GuestAuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function GuestAuthModal({ open, onClose }: GuestAuthModalProps) {
  const { state, openWhatsAppModal } = useAurestaStore();
  const {
    guestSession,
    authenticateGuestByBooking,
    authenticateGuestWithGoogle,
    signOutGuest,
  } = useSecurityStore();

  const [bookingId, setBookingId] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeRoom = guestSession?.roomNumber
    ? state.rooms.find((r) => r.number === guestSession.roomNumber)
    : undefined;
  const folio = activeRoom ? calculateRoomFolioSummary(activeRoom) : null;

  const handleBookingVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await authenticateGuestByBooking({ bookingId, phoneLast4, honeypot });
      if (!res.ok) {
        setError(res.error || 'Could not verify booking.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleGuest = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await authenticateGuestWithGoogle();
      if (!res.ok) {
        setError(res.error || 'Google sign-in failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="guest-auth-title"
          data-testid="guest-auth-modal"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="w-full max-w-md bg-[#111115]/96 backdrop-blur-xl border border-[#C8A24A]/45 text-[#F6F2EA] shadow-[0_32px_90px_rgba(0,0,0,0.85)] overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-white/10 bg-[#0A0A0D] flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                  Guest Portal · Verified Stay Access
                </p>
                <h3 id="guest-auth-title" className="font-serif text-2xl text-[#F6F2EA]">
                  {guestSession ? `Welcome, ${guestSession.guestName}` : 'Guest Sign-In & My Stay'}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close guest portal"
                className="glass-hover-btn p-2 border border-white/15 text-[#F6F2EA]/70 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              {guestSession ? (
                <div className="space-y-4">
                  <div className="p-4 bg-[#0A0A0D] border border-emerald-500/35 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                        <CheckCircle2 className="w-4 h-4" />
                        Verified Guest Session
                      </span>
                      <span className="font-mono text-[10px] uppercase text-[#F6F2EA]/55">
                        {guestSession.authMethod === 'google' ? 'Google Auth' : 'Booking Key'}
                      </span>
                    </div>
                    {guestSession.bookingId && (
                      <p className="font-mono text-[#E6CA7E]">
                        Ref: {guestSession.bookingId}
                        {guestSession.roomNumber ? ` · Suite ${guestSession.roomNumber}` : ''}
                      </p>
                    )}
                    {guestSession.email && (
                      <p className="text-[#F6F2EA]/65">{guestSession.email}</p>
                    )}
                  </div>

                  {activeRoom?.currentGuest && folio && (
                    <div className="p-4 bg-[#161512] border border-[#C8A24A]/30 space-y-2.5">
                      <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E] flex items-center gap-1.5">
                        <BedDouble className="w-3.5 h-3.5" />
                        Live Suite Folio · Room {activeRoom.number}
                      </p>
                      <div className="flex justify-between text-[#F6F2EA]/75">
                        <span>Stay Dates</span>
                        <span className="font-mono">
                          {activeRoom.currentGuest.checkIn} → {activeRoom.currentGuest.checkOut}
                        </span>
                      </div>
                      <div className="flex justify-between text-[#F6F2EA]/75">
                        <span>Total Posted Charges</span>
                        <SpringCurrencyCounter value={folio.grandTotal} className="font-mono" />
                      </div>
                      <div className="flex justify-between text-[#F6F2EA]/75">
                        <span>Advance Paid</span>
                        <SpringCurrencyCounter
                          value={folio.advancePaid}
                          className="font-mono text-emerald-300"
                          highlightOnIncrease="text-emerald-200"
                        />
                      </div>
                      <div className="pt-2 border-t border-white/10 flex justify-between items-baseline text-sm font-semibold text-[#E6CA7E]">
                        <span>Balance Due at Checkout</span>
                        <SpringCurrencyCounter
                          value={folio.pendingBalance}
                          showDelta
                          className="font-mono text-[#E6CA7E]"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <a
                      href="#dining"
                      onClick={onClose}
                      className="glass-hover-btn py-2.5 px-3 bg-[#0A0A0D] border border-white/15 text-[#F6F2EA] text-[10px] uppercase tracking-[0.15em] inline-flex items-center justify-center gap-1.5"
                    >
                      <UtensilsCrossed className="w-3.5 h-3.5 text-[#E6CA7E]" />
                      Order Dining
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        openWhatsAppModal({
                          title: 'Verified Guest Butler Request',
                          recipientName: 'Hotel Auresta Concierge',
                          recipientPhone: state.whatsappConfig.receptionPhone,
                          triggerType: 'In-House Guest Request',
                          message: `Namaste, this is ${guestSession.guestName}${
                            guestSession.roomNumber ? ` in Suite ${guestSession.roomNumber}` : ''
                          } (${guestSession.bookingId || 'Verified Guest'}). I need butler assistance.`,
                        });
                      }}
                      className="glass-hover-btn py-2.5 px-3 bg-[#0A0A0D] border border-[#C8A24A]/45 text-[#E6CA7E] text-[10px] uppercase tracking-[0.15em] inline-flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Butler Desk
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => void signOutGuest()}
                    className="w-full py-2 border border-white/15 text-[#F6F2EA]/70 hover:text-rose-300 hover:border-rose-400/40 text-[10px] uppercase tracking-[0.16em] inline-flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out Guest Session
                  </button>
                </div>
              ) : (
                <>
                  {error && (
                    <div
                      role="alert"
                      className="p-3 bg-rose-950/45 border border-rose-500/45 text-rose-200 flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleBookingVerify} className="space-y-3.5">
                    <p className="text-[#F6F2EA]/70 leading-relaxed">
                      Verify your active reservation to view your live suite folio, room key
                      details, and instant in-room dining.
                    </p>

                    <div className="sr-only" aria-hidden="true">
                      <label htmlFor="hp-guest-ref">Extra Ref</label>
                      <input
                        id="hp-guest-ref"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                      />
                    </div>

                    <div>
                      <label htmlFor="guest-booking-id" className="block text-[#F6F2EA]/70 mb-1">
                        Booking Reference ID *
                      </label>
                      <input
                        id="guest-booking-id"
                        data-testid="guest-booking-id-input"
                        type="text"
                        required
                        value={bookingId}
                        onChange={(e) => setBookingId(e.target.value)}
                        placeholder="e.g. AUR-2026-4812"
                        className="w-full px-3 py-2.5 bg-[#09090C] border border-white/15 text-[#F6F2EA] font-mono uppercase focus:outline-none focus:border-[#C8A24A]"
                      />
                    </div>

                    <div>
                      <label htmlFor="guest-phone-4" className="block text-[#F6F2EA]/70 mb-1">
                        Last 4 Digits of Registered Mobile *
                      </label>
                      <input
                        id="guest-phone-4"
                        data-testid="guest-phone-last4-input"
                        type="password"
                        inputMode="numeric"
                        required
                        maxLength={4}
                        value={phoneLast4}
                        onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        className="w-full px-3 py-2.5 bg-[#09090C] border border-white/15 text-[#F6F2EA] font-mono tracking-[0.35em] focus:outline-none focus:border-[#C8A24A]"
                      />
                    </div>

                    <button
                      type="submit"
                      data-testid="guest-verify-btn"
                      disabled={busy}
                      className="btn-luxury-gold w-full py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      {busy ? 'Verifying…' : 'Verify Reservation'}
                    </button>
                  </form>

                  <div className="pt-3 border-t border-white/10 space-y-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleGoogleGuest()}
                      className="glass-hover-btn w-full py-2.5 px-4 bg-[#0A0A0D] border border-white/15 text-[#F6F2EA] text-[11px] uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2"
                    >
                      <User className="w-3.5 h-3.5 text-[#E6CA7E]" />
                      Continue with Google Account
                    </button>
                    <p className="text-[10px] text-[#F6F2EA]/45 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#E6CA7E] shrink-0" />
                      Protected by rate limiting and zero-leak reservation verification.
                    </p>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

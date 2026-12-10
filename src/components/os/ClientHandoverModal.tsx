import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Eye, EyeOff, KeyRound, ShieldCheck, X } from 'lucide-react';
import { useSecurityStore } from '../../store/useSecurityStore';
import { TEMP_STAGING_ADMIN, validatePasswordStrength } from '../../lib/securityEngine';

interface ClientHandoverModalProps {
  open: boolean;
  onClose: () => void;
  onRotated: (newUsername: string) => void;
}

/**
 * Allows the developer to replace the temporary staging Admin ID & Password with
 * permanent client credentials prior to handing over AurestaOS to a hotel.
 */
export function ClientHandoverModal({ open, onClose, onRotated }: ClientHandoverModalProps) {
  const { rotateTemporaryAdminToClient } = useSecurityStore();

  const [displayName, setDisplayName] = useState('Vikramaditya Roy');
  const [username, setUsername] = useState('gm@hotelauresta.com');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pin, setPin] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pwStrength = validatePasswordStrength(password, true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await rotateTemporaryAdminToClient({
        displayName,
        username,
        password,
        pin: pin || undefined,
      });
      if (!res.ok) {
        setError(res.error || 'Unable to update client administrator credentials.');
        return;
      }
      const finalUser = username.trim().toLowerCase();
      setPassword('');
      setConfirmPassword('');
      setPin('');
      onRotated(finalUser);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="client-handover-modal-title"
            data-testid="client-handover-modal"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#101014] border border-[#C8A24A]/40 shadow-[0_32px_90px_rgba(0,0,0,0.9)] text-[#F6F2EA]"
          >
            <div className="px-6 py-4 border-b border-white/10 bg-[#0B0B0E] flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-amber-300 flex items-center gap-1.5">
                  <KeyRound className="w-3 h-3" />
                  Client Handover Security Step
                </p>
                <h2
                  id="client-handover-modal-title"
                  className="font-serif text-2xl text-[#F6F2EA] mt-0.5"
                >
                  Set Production Admin ID &amp; Password
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close credential rotation dialog"
                className="p-1.5 text-[#F6F2EA]/55 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-amber-950/35 border border-amber-500/35 text-amber-200/90 leading-relaxed">
                This permanently replaces temporary ID{' '}
                <span className="font-mono text-amber-100">{TEMP_STAGING_ADMIN.username}</span>,
                encrypts the client&rsquo;s new password using 120,000-round PBKDF2-SHA-256, and{' '}
                <strong className="text-white">automatically disables one-click login</strong> on
                the ERP lock screen.
              </div>

              {error && (
                <div
                  role="alert"
                  data-testid="handover-rotate-error"
                  className="p-3 bg-rose-950/45 border border-rose-500/45 text-rose-200 flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="handover-name" className="block text-[#F6F2EA]/70 mb-1">
                    Client GM / Owner Name *
                  </label>
                  <input
                    id="handover-name"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#09090C] border border-white/15 text-[#F6F2EA] focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
                <div>
                  <label htmlFor="handover-user" className="block text-[#F6F2EA]/70 mb-1">
                    New Client Admin ID / Email *
                  </label>
                  <input
                    id="handover-user"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="gm@clienthotel.com"
                    className="w-full px-3 py-2.5 bg-[#09090C] border border-white/15 text-[#F6F2EA] focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="handover-password" className="block text-[#F6F2EA]/70 mb-1">
                  New Production Master Password *
                </label>
                <div className="relative">
                  <input
                    id="handover-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars, upper, lower, digit & symbol"
                    className="w-full pl-3 pr-10 py-2.5 bg-[#09090C] border border-[#C8A24A]/35 text-[#F6F2EA] focus:outline-none focus:border-[#E6CA7E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#F6F2EA]/55 hover:text-[#E6CA7E]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {password.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-[#F6F2EA]/55">Vault Strength</span>
                      <span
                        className={
                          pwStrength.valid
                            ? 'text-emerald-300 font-semibold'
                            : 'text-amber-300 font-semibold'
                        }
                      >
                        {pwStrength.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 h-1">
                      {[1, 2, 3, 4].map((bar) => (
                        <div
                          key={bar}
                          className={
                            pwStrength.score >= bar
                              ? pwStrength.valid
                                ? 'bg-emerald-400'
                                : 'bg-amber-400'
                              : 'bg-white/10'
                          }
                        />
                      ))}
                    </div>
                    {pwStrength.issues.length > 0 && (
                      <p className="text-[10px] text-amber-300/90">{pwStrength.issues[0]}</p>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="handover-confirm" className="block text-[#F6F2EA]/70 mb-1">
                    Confirm New Password *
                  </label>
                  <input
                    id="handover-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#09090C] border border-white/15 text-[#F6F2EA] focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
                <div>
                  <label htmlFor="handover-pin" className="block text-[#F6F2EA]/70 mb-1">
                    New 6-Digit Quick-PIN (Optional)
                  </label>
                  <input
                    id="handover-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6 digits (optional)"
                    className="w-full px-3 py-2.5 bg-[#09090C] border border-white/15 text-[#F6F2EA] font-mono tracking-[0.2em] placeholder:tracking-normal placeholder:font-sans focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 border border-white/15 text-[#F6F2EA]/75 hover:text-white text-[11px] uppercase tracking-[0.14em]"
                >
                  Keep Staging ID for Now
                </button>
                <button
                  type="submit"
                  data-testid="confirm-handover-rotate-btn"
                  disabled={busy}
                  className="btn-luxury-gold px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2 disabled:opacity-45"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {busy ? 'Encrypting Vault…' : 'Lock In Client Credentials'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

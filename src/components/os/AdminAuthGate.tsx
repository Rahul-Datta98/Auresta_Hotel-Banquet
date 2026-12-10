import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Smartphone,
  Timer,
  UserCheck,
  Zap,
} from 'lucide-react';
import { AurestaCrest } from '../AurestaLogo';
import { useAurestaStore } from '../../store/useAurestaStore';
import { useSecurityStore } from '../../store/useSecurityStore';
import { TEMP_STAGING_ADMIN, validatePasswordStrength } from '../../lib/securityEngine';

interface AdminAuthGateProps {
  onBackToGuest?: () => void;
}

export function AdminAuthGate({ onBackToGuest }: AdminAuthGateProps) {
  const { state, isOnline } = useAurestaStore();
  const {
    vaultReady,
    vault,
    isVaultInitialized,
    isUsingTemporaryDemoAdmin,
    claimMasterAdmin,
    loginWithPassword,
    quickLoginTemporaryAdmin,
    loginWithPin,
    loginErpWithGoogle,
    openAuthorConsole,
  } = useSecurityStore();

  const [authTab, setAuthTab] = useState<'password' | 'pin'>('password');

  // Claim / First-run setup state
  const [setupName, setSetupName] = useState('Vikramaditya Roy');
  const [setupUser, setSetupUser] = useState('gm@hotelauresta.com');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [setupPin, setSetupPin] = useState('');

  // Login state
  const [username, setUsername] = useState(() => vault.credentials[0]?.username || '');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Hidden honeypot trap field (invisible to humans, caught if filled by automated bots)
  const [honeypot, setHoneypot] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  // Discreet triple-click detector on "Author" version mark
  const authorClicksRef = useRef<number[]>([]);

  useEffect(() => {
    if (!username && vault.credentials[0]?.username) {
      setUsername(vault.credentials[0].username);
    }
  }, [vault.credentials, username]);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const t = window.setInterval(() => {
      setLockoutSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [lockoutSeconds]);

  const pwStrength = validatePasswordStrength(setupPassword, vault.policy.enforceStrongPasswords);

  const handleAuthorSecretTap = () => {
    const now = Date.now();
    authorClicksRef.current = [...authorClicksRef.current.filter((t) => now - t < 1800), now];
    if (authorClicksRef.current.length >= 3) {
      authorClicksRef.current = [];
      openAuthorConsole();
    }
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (setupPassword !== setupConfirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await claimMasterAdmin({
        displayName: setupName,
        username: setupUser,
        password: setupPassword,
        pin: setupPin || undefined,
        honeypot,
      });
      if (!res.ok) {
        setError(res.error || 'Unable to initialize admin vault.');
        if (res.retryAfterSeconds) setLockoutSeconds(res.retryAfterSeconds);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0) return;
    setError(null);
    setBusy(true);
    try {
      const res =
        authTab === 'password'
          ? await loginWithPassword({ username, password, honeypot })
          : await loginWithPin({ username, pin, honeypot });
      if (!res.ok) {
        setError(res.error || 'Authentication failed.');
        if (res.retryAfterSeconds) setLockoutSeconds(res.retryAfterSeconds);
        setPassword('');
        setPin('');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await loginErpWithGoogle();
      if (!res.ok) {
        setError(res.error || 'Google Sign-In did not complete.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleOneClickDemoLogin = async () => {
    if (lockoutSeconds > 0) return;
    setError(null);
    setBusy(true);
    try {
      const res = await quickLoginTemporaryAdmin();
      if (!res.ok) {
        setError(res.error || 'Unable to unlock with temporary staging credentials.');
        if (res.retryAfterSeconds) setLockoutSeconds(res.retryAfterSeconds);
      }
    } finally {
      setBusy(false);
    }
  };

  if (!vaultReady) {
    return (
      <div className="min-h-screen bg-[#08080A] flex items-center justify-center p-6 text-[#F6F2EA]">
        <div className="text-center space-y-3">
          <AurestaCrest className="w-8 h-10 mx-auto animate-pulse" />
          <p className="text-xs uppercase tracking-[0.24em] text-[#E6CA7E]">
            Decrypting Local Security Vault…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="admin-auth-gate"
      className="min-h-screen bg-[#070709] text-[#F6F2EA] flex flex-col justify-between p-4 sm:p-8 relative overflow-hidden"
    >
      {/* Subtle Architectural Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(200,162,74,0.11),transparent_58%)]"
      />

      {/* Top Minimal Header */}
      <div className="relative z-10 max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AurestaCrest className="w-6 h-8 shrink-0" />
          <div>
            <p className="font-ceremonial text-sm tracking-[0.18em] uppercase text-[#F6F2EA]">
              {state.propertyConfig.hotelName}
            </p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E]/80">
              AurestaOS · Protected Management Terminal
            </p>
          </div>
        </div>
        {onBackToGuest && (
          <button
            type="button"
            onClick={onBackToGuest}
            className="glass-hover-btn inline-flex items-center gap-2 px-3.5 py-2 border border-white/15 text-[11px] uppercase tracking-[0.14em] text-[#F6F2EA]/80 hover:text-[#E6CA7E]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Guest Website
          </button>
        )}
      </div>

      {/* Center Auth Vault Card */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24 }}
        className="relative z-10 max-w-lg w-full mx-auto my-8 bg-[#101014]/92 backdrop-blur-xl border border-[#C8A24A]/35 shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
      >
        <div className="px-6 py-5 border-b border-white/10 bg-[#0B0B0E]/85 flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6CA7E] flex items-center gap-1.5">
              <Lock className="w-3 h-3" />
              {isVaultInitialized ? 'Encrypted ERP Sign-In' : 'First-Run Security Setup'}
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#F6F2EA] mt-1">
              {isVaultInitialized ? 'Unlock Hotel ERP Console' : 'Claim Master Admin Vault'}
            </h1>
          </div>
          <span
            className={`px-2.5 py-1 text-[10px] font-mono uppercase border shrink-0 ${
              isOnline
                ? 'border-emerald-500/35 bg-emerald-950/35 text-emerald-300'
                : 'border-amber-500/35 bg-amber-950/35 text-amber-300'
            }`}
          >
            {isOnline ? 'Cloud + Local' : 'Offline Vault'}
          </span>
        </div>

        <div className="p-6 space-y-5">
          {/* Rate-Limit Lockout Countdown Banner */}
          {lockoutSeconds > 0 && (
            <div
              role="alert"
              data-testid="auth-lockout-banner"
              className="p-3.5 bg-rose-950/55 border border-rose-500/50 text-xs text-rose-200 flex items-center justify-between gap-3"
            >
              <span className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-rose-400 shrink-0" />
                Rate-limit shield active. Try again in{' '}
                <strong className="font-mono text-white tabular-nums">{lockoutSeconds}s</strong>.
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              data-testid="auth-error-alert"
              className="p-3.5 bg-rose-950/45 border border-rose-500/45 text-xs text-rose-200 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!isVaultInitialized ? (
            /* FIRST-RUN MASTER ADMIN PASSWORD SETUP (ZERO HARDCODED CREDENTIALS) */
            <form onSubmit={handleClaimSubmit} className="space-y-4 text-xs">
              <p className="text-[#F6F2EA]/70 leading-relaxed">
                Set your property&rsquo;s Master Administrator password to lock Front Desk PMS,
                POS, GST Billing, and Staff settings. Stored locally using 120,000-round
                PBKDF2-SHA-256 cryptography so it works 100% offline on PC and phone.
              </p>

              {/* Honeypot anti-bot trap (screen-reader & visually hidden) */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="hp-company-url">Company Website</label>
                <input
                  id="hp-company-url"
                  name="website_url"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="claim-name" className="block text-[#F6F2EA]/70 mb-1">
                    GM / Owner Full Name *
                  </label>
                  <input
                    id="claim-name"
                    type="text"
                    required
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#09090C] border border-white/15 text-[#F6F2EA] focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
                <div>
                  <label htmlFor="claim-user" className="block text-[#F6F2EA]/70 mb-1">
                    Admin Email / Login ID *
                  </label>
                  <input
                    id="claim-user"
                    type="text"
                    required
                    value={setupUser}
                    onChange={(e) => setSetupUser(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#09090C] border border-white/15 text-[#F6F2EA] focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="claim-password" className="block text-[#F6F2EA]/70 mb-1">
                  Master Admin Password *
                </label>
                <div className="relative">
                  <input
                    id="claim-password"
                    data-testid="claim-admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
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

                {/* Password Strength Meter */}
                {setupPassword.length > 0 && (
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
                  <label htmlFor="claim-confirm" className="block text-[#F6F2EA]/70 mb-1">
                    Confirm Password *
                  </label>
                  <input
                    id="claim-confirm"
                    data-testid="claim-admin-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={setupConfirm}
                    onChange={(e) => setSetupConfirm(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#09090C] border border-white/15 text-[#F6F2EA] focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
                <div>
                  <label htmlFor="claim-pin" className="block text-[#F6F2EA]/70 mb-1">
                    6-Digit Quick-PIN (Optional)
                  </label>
                  <input
                    id="claim-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={setupPin}
                    onChange={(e) => setSetupPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6 digits (optional)"
                    className="w-full px-3 py-2.5 bg-[#09090C] border border-white/15 text-[#F6F2EA] font-mono tracking-[0.2em] placeholder:tracking-normal placeholder:font-sans focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                data-testid="claim-admin-submit-btn"
                disabled={busy || lockoutSeconds > 0}
                className="btn-luxury-gold w-full py-3 text-[11px] font-semibold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 disabled:opacity-45"
              >
                <ShieldCheck className="w-4 h-4" />
                {busy ? 'Encrypting Vault…' : 'Set Master Password & Open ERP'}
              </button>
            </form>
          ) : (
            /* RETURNING OPERATOR SIGN-IN (PASSWORD OR QUICK-PIN) */
            <div className="space-y-4">
              {/* Temporary Staging One-Click Login (auto-hidden once client credentials are set) */}
              {isUsingTemporaryDemoAdmin && (
                <div
                  data-testid="staging-demo-login-box"
                  className="p-4 bg-amber-950/25 border border-amber-500/40 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-amber-300 font-semibold">
                        Temporary Staging Access · Pre-Handover
                      </p>
                      <p className="text-[11px] text-[#F6F2EA]/75 leading-relaxed">
                        All security shields (PBKDF2-SHA-256, rate-limiting, audit chain) remain
                        fully active. Replace this dummy ID &amp; password before client handover.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[1.35fr_1.25fr_0.7fr] gap-3 bg-[#09090C]/90 border border-white/10 px-3 py-2 text-[11px] font-mono">
                    <div className="min-w-0">
                      <span className="block text-[9px] uppercase tracking-wider text-[#F6F2EA]/45 font-sans">
                        Dummy ID
                      </span>
                      <span className="text-[#E6CA7E] truncate block">
                        {TEMP_STAGING_ADMIN.username}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[9px] uppercase tracking-wider text-[#F6F2EA]/45 font-sans">
                        Dummy Password
                      </span>
                      <span className="text-[#F6F2EA] truncate block">
                        {TEMP_STAGING_ADMIN.password}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[9px] uppercase tracking-wider text-[#F6F2EA]/45 font-sans">
                        Quick-PIN
                      </span>
                      <span className="text-emerald-300 block">{TEMP_STAGING_ADMIN.pin}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="erp-one-click-demo-login-btn"
                    disabled={busy || lockoutSeconds > 0}
                    onClick={() => void handleOneClickDemoLogin()}
                    className="btn-luxury-gold w-full py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 disabled:opacity-45"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    {busy ? 'Verifying PBKDF2 Vault…' : 'One-Click Login · Staging Admin'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-1 p-1 bg-[#09090C] border border-white/10 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('password');
                    setError(null);
                  }}
                  className={`py-2 uppercase tracking-[0.14em] font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                    authTab === 'password'
                      ? 'bg-[#C8A24A] text-[#08080A] font-semibold'
                      : 'text-[#F6F2EA]/65 hover:text-white'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('pin');
                    setError(null);
                  }}
                  className={`py-2 uppercase tracking-[0.14em] font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                    authTab === 'pin'
                      ? 'bg-[#C8A24A] text-[#08080A] font-semibold'
                      : 'text-[#F6F2EA]/65 hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Quick-PIN
                </button>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
                {/* Hidden bot honeypot */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="hp-login-fax">Fax Number</label>
                  <input
                    id="hp-login-fax"
                    name="fax_ext"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="erp-login-user" className="block text-[#F6F2EA]/70 mb-1">
                    Staff / Admin Login ID
                  </label>
                  <input
                    id="erp-login-user"
                    data-testid="erp-login-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="gm@hotelauresta.com"
                    className="w-full px-3 py-2.5 bg-[#09090C] border border-white/15 text-[#F6F2EA] focus:outline-none focus:border-[#C8A24A]"
                  />
                </div>

                {authTab === 'password' ? (
                  <div>
                    <label htmlFor="erp-login-pw" className="block text-[#F6F2EA]/70 mb-1">
                      Vault Password
                    </label>
                    <div className="relative">
                      <input
                        id="erp-login-pw"
                        data-testid="erp-login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter encrypted vault password"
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
                  </div>
                ) : (
                  <div>
                    <label htmlFor="erp-login-pin" className="block text-[#F6F2EA]/70 mb-1">
                      6-Digit Shift Quick-PIN
                    </label>
                    <input
                      id="erp-login-pin"
                      data-testid="erp-login-pin"
                      type="password"
                      inputMode="numeric"
                      required
                      maxLength={6}
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="••••••"
                      className="w-full px-3 py-2.5 bg-[#09090C] border border-[#C8A24A]/35 text-[#F6F2EA] font-mono text-base tracking-[0.4em] text-center focus:outline-none focus:border-[#E6CA7E]"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  data-testid="erp-login-submit-btn"
                  disabled={busy || lockoutSeconds > 0}
                  className="btn-luxury-gold w-full py-3 text-[11px] font-semibold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 disabled:opacity-45"
                >
                  <UserCheck className="w-4 h-4" />
                  {busy ? 'Verifying PBKDF2 Hash…' : 'Sign In to AurestaOS'}
                </button>
              </form>
            </div>
          )}

          {/* Divider + Firebase Google Cloud SSO */}
          <div className="pt-3 border-t border-white/10 space-y-3">
            <button
              type="button"
              data-testid="erp-google-signin-btn"
              disabled={busy || !isOnline}
              onClick={() => void handleGoogleSignIn()}
              className="glass-hover-btn w-full py-2.5 px-4 bg-[#0A0A0D] border border-white/15 text-[#F6F2EA] text-[11px] font-medium uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#E6CA7E]" />
              Sign In with Google (Firebase Cloud Sync)
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#F6F2EA]/45">
              <span>
                Rate-limited ({vault.policy.maxAttemptsPerWindow} tries / {vault.policy.windowMinutes}m)
                · Auto-lock {vault.policy.idleLockMinutes}m
              </span>
              <span>In-Memory Session Isolation</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Bottom Quiet Footer with Hidden Triple-Click Author Trigger */}
      <div className="relative z-10 max-w-5xl w-full mx-auto flex items-center justify-between text-[11px] text-[#F6F2EA]/40">
        <span>Offline-First Hotel ERP · PC &amp; Mobile PWA</span>
        <button
          type="button"
          data-testid="hidden-author-gate-trigger"
          onClick={handleAuthorSecretTap}
          className="text-[#F6F2EA]/35 hover:text-[#F6F2EA]/55 transition-colors select-none cursor-default"
          title="Software Build Metadata"
        >
          AurestaOS v4.2 · Author
        </button>
      </div>
    </div>
  );
}

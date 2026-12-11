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

  const [setupName, setSetupName] = useState('Vikramaditya Roy');
  const [setupUser, setSetupUser] = useState('gm@hotelauresta.com');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [setupPin, setSetupPin] = useState('');

  const [username, setUsername] = useState(() => vault.credentials[0]?.username || '');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [honeypot, setHoneypot] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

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
      <div className="min-h-screen bg-[#F4F4F5] flex items-center justify-center p-6 text-[#09090B]">
        <div className="text-center space-y-2">
          <AurestaCrest monochrome className="w-7 h-9 mx-auto animate-pulse" />
          <p className="text-xs font-medium text-[#52525B]">Loading security vault…</p>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="admin-auth-gate"
      className="erp-mono-shell min-h-screen bg-[#F4F4F5] text-[#09090B] flex flex-col justify-between p-4 sm:p-6"
    >
      {/* Top Minimal Software Header */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <AurestaCrest monochrome className="w-5 h-7 shrink-0" />
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[#09090B]">
              {state.propertyConfig.hotelName}
            </span>
            <span className="font-mono text-[10px] font-medium px-1.5 py-0.5 rounded bg-white border border-[#E4E4E7] text-[#52525B]">
              ERP
            </span>
          </div>
        </div>
        {onBackToGuest && (
          <button
            type="button"
            onClick={onBackToGuest}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-[#E4E4E7] text-xs font-medium text-[#27272A] hover:border-[#09090B] hover:text-[#09090B] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Guest Website
          </button>
        )}
      </div>

      {/* Center Sign-In Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="max-w-md w-full mx-auto my-6 rounded-lg bg-white border border-[#D4D4D8] shadow-[0_12px_36px_rgba(9,9,11,0.08)] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#E4E4E7] flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-[#09090B]">
              {isVaultInitialized ? 'Hotel ERP Sign-In' : 'Initialize Admin Vault'}
            </h1>
            <p className="text-xs text-[#71717A] mt-0.5">
              {isVaultInitialized
                ? 'Authenticate to open property operations'
                : 'Set master administrator credentials'}
            </p>
          </div>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-mono border shrink-0 ${
              isOnline
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        <div className="p-6 space-y-4">
          {lockoutSeconds > 0 && (
            <div
              role="alert"
              data-testid="auth-lockout-banner"
              className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2"
            >
              <Timer className="w-4 h-4 text-rose-700 shrink-0" />
              <span>
                Too many attempts. Retry in{' '}
                <strong className="font-mono tabular-nums">{lockoutSeconds}s</strong>.
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              data-testid="auth-error-alert"
              className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!isVaultInitialized ? (
            <form onSubmit={handleClaimSubmit} className="space-y-3.5 text-xs">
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
                  <label htmlFor="claim-name" className="block font-medium text-[#3F3F46] mb-1">
                    Full Name
                  </label>
                  <input
                    id="claim-name"
                    type="text"
                    required
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#D4D4D8] text-[#09090B] focus:outline-none focus:border-[#09090B]"
                  />
                </div>
                <div>
                  <label htmlFor="claim-user" className="block font-medium text-[#3F3F46] mb-1">
                    Admin ID
                  </label>
                  <input
                    id="claim-user"
                    type="text"
                    required
                    value={setupUser}
                    onChange={(e) => setSetupUser(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#D4D4D8] text-[#09090B] focus:outline-none focus:border-[#09090B]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="claim-password" className="block font-medium text-[#3F3F46] mb-1">
                  Master Password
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
                    className="w-full pl-3 pr-9 py-2 bg-white border border-[#D4D4D8] text-[#09090B] focus:outline-none focus:border-[#09090B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#09090B]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {setupPassword.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-[#71717A]">Strength</span>
                      <span
                        className={
                          pwStrength.valid
                            ? 'text-emerald-700 font-semibold'
                            : 'text-amber-800 font-semibold'
                        }
                      >
                        {pwStrength.label}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 h-1">
                      {[1, 2, 3, 4].map((bar) => (
                        <div
                          key={bar}
                          className={`rounded-full ${
                            pwStrength.score >= bar
                              ? pwStrength.valid
                                ? 'bg-emerald-500'
                                : 'bg-amber-400'
                              : 'bg-[#E4E4E7]'
                          }`}
                        />
                      ))}
                    </div>
                    {pwStrength.issues.length > 0 && (
                      <p className="text-[10px] text-amber-800">{pwStrength.issues[0]}</p>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="claim-confirm" className="block font-medium text-[#3F3F46] mb-1">
                    Confirm Password
                  </label>
                  <input
                    id="claim-confirm"
                    data-testid="claim-admin-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={setupConfirm}
                    onChange={(e) => setSetupConfirm(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#D4D4D8] text-[#09090B] focus:outline-none focus:border-[#09090B]"
                  />
                </div>
                <div>
                  <label htmlFor="claim-pin" className="block font-medium text-[#3F3F46] mb-1">
                    6-Digit PIN (Optional)
                  </label>
                  <input
                    id="claim-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={setupPin}
                    onChange={(e) => setSetupPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6 digits"
                    className="w-full px-3 py-2 bg-white border border-[#D4D4D8] text-[#09090B] font-mono tracking-[0.2em] placeholder:tracking-normal placeholder:font-sans focus:outline-none focus:border-[#09090B]"
                  />
                </div>
              </div>

              <button
                type="submit"
                data-testid="claim-admin-submit-btn"
                disabled={busy || lockoutSeconds > 0}
                className="w-full py-2.5 rounded-md bg-[#09090B] text-white hover:bg-[#27272A] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-45"
              >
                <ShieldCheck className="w-4 h-4" />
                {busy ? 'Encrypting Vault…' : 'Set Master Password & Open ERP'}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Temporary Staging One-Click Access (auto-hidden once client credentials are set) */}
              {isUsingTemporaryDemoAdmin && (
                <div
                  data-testid="staging-demo-login-box"
                  className="p-3.5 rounded-md bg-amber-50 border border-amber-200 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-amber-950 inline-flex items-center gap-1.5">
                      <Lock className="w-3 h-3 text-amber-700" />
                      Temporary Staging Login (Pre-Handover)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[1.35fr_1.25fr_0.7fr] gap-2 bg-white border border-amber-200 rounded px-2.5 py-2 text-[11px] font-mono">
                    <div className="min-w-0">
                      <span className="block text-[9px] uppercase text-[#71717A] font-sans">
                        ID
                      </span>
                      <span className="text-[#09090B] truncate block">
                        {TEMP_STAGING_ADMIN.username}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[9px] uppercase text-[#71717A] font-sans">
                        Password
                      </span>
                      <span className="text-[#09090B] truncate block">
                        {TEMP_STAGING_ADMIN.password}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[9px] uppercase text-[#71717A] font-sans">
                        PIN
                      </span>
                      <span className="text-emerald-800 block">{TEMP_STAGING_ADMIN.pin}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="erp-one-click-demo-login-btn"
                    disabled={busy || lockoutSeconds > 0}
                    onClick={() => void handleOneClickDemoLogin()}
                    className="w-full py-2 rounded-md bg-[#09090B] text-white hover:bg-[#27272A] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    {busy ? 'Authenticating…' : 'One-Click Staging Sign-In'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-[#F4F4F5] border border-[#E4E4E7] text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('password');
                    setError(null);
                  }}
                  className={`py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                    authTab === 'password'
                      ? 'bg-white text-[#09090B] shadow-2xs'
                      : 'text-[#52525B] hover:text-[#09090B]'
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
                  className={`py-1.5 rounded font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                    authTab === 'pin'
                      ? 'bg-white text-[#09090B] shadow-2xs'
                      : 'text-[#52525B] hover:text-[#09090B]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Quick-PIN
                </button>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-3.5 text-xs">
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
                  <label htmlFor="erp-login-user" className="block font-medium text-[#3F3F46] mb-1">
                    Login ID
                  </label>
                  <input
                    id="erp-login-user"
                    data-testid="erp-login-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="admin@hotel.com"
                    className="w-full px-3 py-2 bg-white border border-[#D4D4D8] text-[#09090B] focus:outline-none focus:border-[#09090B]"
                  />
                </div>

                {authTab === 'password' ? (
                  <div>
                    <label htmlFor="erp-login-pw" className="block font-medium text-[#3F3F46] mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="erp-login-pw"
                        data-testid="erp-login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full pl-3 pr-9 py-2 bg-white border border-[#D4D4D8] text-[#09090B] focus:outline-none focus:border-[#09090B]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#09090B]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="erp-login-pin" className="block font-medium text-[#3F3F46] mb-1">
                      6-Digit Shift PIN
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
                      className="w-full px-3 py-2 bg-white border border-[#D4D4D8] text-[#09090B] font-mono text-base tracking-[0.4em] text-center focus:outline-none focus:border-[#09090B]"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  data-testid="erp-login-submit-btn"
                  disabled={busy || lockoutSeconds > 0}
                  className="w-full py-2.5 rounded-md bg-[#09090B] text-white hover:bg-[#27272A] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-45"
                >
                  <UserCheck className="w-4 h-4" />
                  {busy ? 'Verifying…' : 'Sign In'}
                </button>
              </form>
            </div>
          )}

          <div className="pt-3 border-t border-[#E4E4E7] space-y-2.5">
            <button
              type="button"
              data-testid="erp-google-signin-btn"
              disabled={busy || !isOnline}
              onClick={() => void handleGoogleSignIn()}
              className="w-full py-2 px-3 rounded-md bg-[#FAFAFA] border border-[#E4E4E7] hover:border-[#09090B] text-[#09090B] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#09090B]" />
              Sign In with Google (Firebase Cloud)
            </button>

            <p className="text-[10px] text-[#71717A] text-center">
              Auto-lock {vault.policy.idleLockMinutes}m · Rate-limited ({vault.policy.maxAttemptsPerWindow} tries / {vault.policy.windowMinutes}m)
            </p>
          </div>
        </div>
      </motion.div>

      {/* Minimal Software Footer */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between text-[11px] text-[#71717A]">
        <span>Hotel Management System</span>
        <button
          type="button"
          data-testid="hidden-author-gate-trigger"
          onClick={handleAuthorSecretTap}
          className="text-[#71717A] hover:text-[#52525B] transition-colors select-none cursor-default"
          title="Software Build Metadata"
        >
          v4.2 · Author
        </button>
      </div>
    </div>
  );
}

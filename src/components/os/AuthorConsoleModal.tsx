import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  Bug,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  Eye,
  EyeOff,
  FileWarning,
  KeyRound,
  Lock,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Terminal,
  Unlock,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { StaffRole } from '../../types/hotel';
import { useSecurityStore, AUTHOR_VERIFIED_EMAIL } from '../../store/useSecurityStore';
import { useAurestaStore } from '../../store/useAurestaStore';
import {
  SecuritySeverity,
  validatePasswordStrength,
} from '../../lib/securityEngine';
import { formatBytesCompact } from '../../lib/localDb';

interface BrowserPerfMetrics {
  ttfbMs: number | null;
  domInteractiveMs: number | null;
  loadCompleteMs: number | null;
  fcpMs: number | null;
  resourceCount: number;
  imageResources: number;
  scriptResources: number;
  swRegistrations: number;
  cacheBuckets: string[];
  deviceMemoryGb: number | null;
  hardwareThreads: number | null;
}

const STAFF_ROLES: StaffRole[] = [
  'GM / Owner',
  'Front Office',
  'POS Captain',
  'Housekeeping',
  'Night Auditor',
];

function collectBrowserMetrics(): Promise<BrowserPerfMetrics> {
  return new Promise((resolve) => {
    const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    const nav = navEntries[0];
    const paintEntries = performance.getEntriesByType('paint');
    const fcp = paintEntries.find((p) => p.name === 'first-contentful-paint');
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];

    const imageResources = resources.filter((r) => r.initiatorType === 'img').length;
    const scriptResources = resources.filter((r) => r.initiatorType === 'script').length;

    const base: BrowserPerfMetrics = {
      ttfbMs: nav ? Math.max(0, Math.round(nav.responseStart - nav.requestStart)) : null,
      domInteractiveMs: nav ? Math.max(0, Math.round(nav.domInteractive)) : null,
      loadCompleteMs: nav ? Math.max(0, Math.round(nav.loadEventEnd || nav.domComplete)) : null,
      fcpMs: fcp ? Math.max(0, Math.round(fcp.startTime)) : null,
      resourceCount: resources.length,
      imageResources,
      scriptResources,
      swRegistrations: 0,
      cacheBuckets: [],
      deviceMemoryGb: (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? null,
      hardwareThreads: navigator.hardwareConcurrency ?? null,
    };

    const swPromise =
      'serviceWorker' in navigator
        ? navigator.serviceWorker.getRegistrations().then((r) => r.length).catch(() => 0)
        : Promise.resolve(0);
    const cachePromise =
      'caches' in window ? window.caches.keys().catch(() => [] as string[]) : Promise.resolve([] as string[]);

    void Promise.all([swPromise, cachePromise]).then(([swCount, buckets]) => {
      resolve({
        ...base,
        swRegistrations: swCount,
        cacheBuckets: buckets,
      });
    });
  });
}

export function AuthorConsoleModal() {
  const {
    state,
    localDbStats,
    localCheckpoints,
    cloudSyncState,
    lastCloudLatencyMs,
    isOnline,
  } = useAurestaStore();

  const {
    vault,
    isAuthorInitialized,
    posture,
    authorSession,
    authorModalOpen,
    runtimeErrors,
    closeAuthorConsole,
    claimAuthorVault,
    authenticateAuthor,
    authenticateAuthorWithGoogle,
    lockAuthorSession,
    updateSecurityPolicy,
    clearRateLimitBucket,
    verifySecurityLedger,
    simulateSecurityProbe,
    upsertStaffCredential,
    toggleStaffCredentialActive,
    clearRuntimeErrors,
  } = useSecurityStore();

  const [activeTab, setActiveTab] = useState<'security' | 'analysis' | 'policy'>('security');
  const [severityFilter, setSeverityFilter] = useState<'all' | SecuritySeverity>('all');

  // Author Auth State
  const [authorEmail, setAuthorEmail] = useState(AUTHOR_VERIFIED_EMAIL);
  const [authorName, setAuthorName] = useState('Software Author');
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Chain verification & perf state
  const [chainResult, setChainResult] = useState<{
    intact: boolean;
    checkedCount: number;
    brokenEventId: string | null;
  } | null>(null);
  const [perfMetrics, setPerfMetrics] = useState<BrowserPerfMetrics | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Staff Credential Provisioning State
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffUser, setNewStaffUser] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('Front Office');
  const [newStaffPass, setNewStaffPass] = useState('');
  const [newStaffPin, setNewStaffPin] = useState('');
  const [staffError, setStaffError] = useState<string | null>(null);

  useEffect(() => {
    if (authorModalOpen && authorSession) {
      void collectBrowserMetrics().then(setPerfMetrics);
    }
  }, [authorModalOpen, authorSession, activeTab]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4000);
  };

  const filteredEvents = useMemo(() => {
    if (severityFilter === 'all') return vault.events;
    return vault.events.filter((e) => e.severity === severityFilter);
  }, [vault.events, severityFilter]);

  const rateLimitList = useMemo(() => Object.values(vault.rateLimits), [vault.rateLimits]);

  const passStrength = validatePasswordStrength(passphrase, true);

  const handleClaimAuthor = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passphrase !== confirmPassphrase) {
      setAuthError('Passphrases do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await claimAuthorVault({
        email: authorEmail,
        displayName: authorName,
        passphrase,
        honeypot,
      });
      if (!res.ok) {
        setAuthError(res.error || 'Could not initialize Author vault.');
      } else {
        setPassphrase('');
        setConfirmPassphrase('');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAuthorLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await authenticateAuthor({ passphrase, honeypot });
      if (!res.ok) {
        setAuthError(res.error || 'Invalid Author passphrase.');
        setPassphrase('');
      } else {
        setPassphrase('');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAuthorGoogle = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await authenticateAuthorWithGoogle();
      if (!res.ok) setAuthError(res.error || 'Google author check failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyChain = async () => {
    const res = await verifySecurityLedger();
    setChainResult(res);
    notify(
      res.intact
        ? `SHA-256 hash chain verified intact across ${res.checkedCount} security records.`
        : `Tampering detected at record ${res.brokenEventId}!`
    );
  };

  const handleExportForensics = () => {
    const report = {
      exportedAt: new Date().toISOString(),
      property: state.propertyConfig.hotelName,
      posture,
      policy: vault.policy,
      activeRateLimits: rateLimitList,
      securityEvents: vault.events,
      runtimeErrors,
      localDbStats,
      browserPerf: perfMetrics,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auresta-author-forensics-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported Author security & software diagnostic report (.json).');
  };

  const handleProvisionStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffError(null);
    const res = await upsertStaffCredential({
      username: newStaffUser,
      displayName: newStaffName,
      role: newStaffRole,
      password: newStaffPass,
      pin: newStaffPin || undefined,
    });
    if (!res.ok) {
      setStaffError(res.error || 'Failed to save staff credential.');
      return;
    }
    setNewStaffName('');
    setNewStaffUser('');
    setNewStaffPass('');
    setNewStaffPin('');
    notify(`Encrypted vault account updated for ${newStaffName || newStaffUser}.`);
  };

  return (
    <AnimatePresence>
      {authorModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="author-console-title"
          data-testid="author-console-modal"
          className="fixed inset-0 z-[70] bg-black/84 backdrop-blur-lg flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeAuthorConsole();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-[#0C0C10]/98 border border-[#C8A24A]/50 text-[#F6F2EA] shadow-[0_36px_110px_rgba(0,0,0,0.92)] overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/10 bg-[#08080B] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 bg-[#C8A24A]/15 border border-[#C8A24A]/45 text-[#E6CA7E] shrink-0">
                  <Terminal className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-mono uppercase tracking-[0.24em] text-[#E6CA7E]">
                    Hidden Developer Layer · Author Console
                  </p>
                  <h2 id="author-console-title" className="font-serif text-xl sm:text-2xl text-[#F6F2EA] truncate">
                    Security Breach Forensics &amp; Software Analysis
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {authorSession && (
                  <button
                    type="button"
                    onClick={lockAuthorSession}
                    className="glass-hover-btn px-3 py-1.5 border border-white/15 text-[10px] uppercase tracking-[0.14em] text-[#F6F2EA]/75 hover:text-[#E6CA7E] inline-flex items-center gap-1.5"
                  >
                    <Lock className="w-3 h-3" />
                    Lock
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeAuthorConsole}
                  aria-label="Close Author Console"
                  className="glass-hover-btn p-2 border border-white/15 text-[#F6F2EA]/70 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!authorSession ? (
              /* AUTHOR AUTHENTICATION GATE */
              <div className="p-6 sm:p-8 max-w-lg mx-auto w-full space-y-5 text-xs overflow-y-auto">
                <div className="p-4 bg-[#121217] border border-[#C8A24A]/30 space-y-1.5">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E] font-semibold flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    {isAuthorInitialized ? 'Author Identity Verification' : 'First-Run Author Claim'}
                  </p>
                  <p className="text-[#F6F2EA]/70 leading-relaxed">
                    {isAuthorInitialized
                      ? 'Enter your cryptographic Author passphrase (3-attempt strict lockout) or verify with the registered Developer Google account.'
                      : 'Claim this hidden Author Developer Console with a strong passphrase (150k-iteration PBKDF2-SHA-256). No default developer passwords exist in source code.'}
                  </p>
                </div>

                {authError && (
                  <div
                    role="alert"
                    data-testid="author-auth-error"
                    className="p-3 bg-rose-950/50 border border-rose-500/45 text-rose-200 flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                {!isAuthorInitialized ? (
                  <form onSubmit={handleClaimAuthor} className="space-y-3.5">
                    <div className="sr-only" aria-hidden="true">
                      <label htmlFor="hp-author-claim">Internal Token</label>
                      <input
                        id="hp-author-claim"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="author-name" className="block text-[#F6F2EA]/70 mb-1">
                          Author Name *
                        </label>
                        <input
                          id="author-name"
                          type="text"
                          required
                          value={authorName}
                          onChange={(e) => setAuthorName(e.target.value)}
                          className="w-full px-3 py-2 bg-[#08080B] border border-white/15 text-[#F6F2EA]"
                        />
                      </div>
                      <div>
                        <label htmlFor="author-email" className="block text-[#F6F2EA]/70 mb-1">
                          Developer Email *
                        </label>
                        <input
                          id="author-email"
                          type="email"
                          required
                          value={authorEmail}
                          onChange={(e) => setAuthorEmail(e.target.value)}
                          className="w-full px-3 py-2 bg-[#08080B] border border-white/15 text-[#F6F2EA]"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="author-pass-claim" className="block text-[#F6F2EA]/70 mb-1">
                        Author Master Passphrase *
                      </label>
                      <div className="relative">
                        <input
                          id="author-pass-claim"
                          data-testid="author-passphrase-input"
                          type={showPass ? 'text' : 'password'}
                          required
                          value={passphrase}
                          onChange={(e) => setPassphrase(e.target.value)}
                          placeholder="Min 8 chars, upper, lower, digit & symbol"
                          className="w-full pl-3 pr-10 py-2.5 bg-[#08080B] border border-[#C8A24A]/40 text-[#F6F2EA]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((s) => !s)}
                          aria-label={showPass ? 'Hide passphrase' : 'Show passphrase'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#F6F2EA]/55"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {passphrase.length > 0 && (
                        <p
                          className={`text-[10px] mt-1 ${
                            passStrength.valid ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          Strength: {passStrength.label}
                          {passStrength.issues[0] ? ` · ${passStrength.issues[0]}` : ' · Verified'}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="author-pass-confirm" className="block text-[#F6F2EA]/70 mb-1">
                        Confirm Author Passphrase *
                      </label>
                      <input
                        id="author-pass-confirm"
                        data-testid="author-passphrase-confirm"
                        type={showPass ? 'text' : 'password'}
                        required
                        value={confirmPassphrase}
                        onChange={(e) => setConfirmPassphrase(e.target.value)}
                        className="w-full px-3 py-2.5 bg-[#08080B] border border-white/15 text-[#F6F2EA]"
                      />
                    </div>
                    <button
                      type="submit"
                      data-testid="author-claim-submit-btn"
                      disabled={authBusy}
                      className="btn-luxury-gold w-full py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em]"
                    >
                      {authBusy ? 'Deriving PBKDF2 Key…' : 'Claim & Open Author Console'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleAuthorLogin} className="space-y-3.5">
                    <div className="sr-only" aria-hidden="true">
                      <label htmlFor="hp-author-login">Internal Token</label>
                      <input
                        id="hp-author-login"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="author-pass-login" className="block text-[#F6F2EA]/70 mb-1">
                        Author Passphrase
                      </label>
                      <input
                        id="author-pass-login"
                        data-testid="author-login-passphrase"
                        type={showPass ? 'text' : 'password'}
                        required
                        value={passphrase}
                        onChange={(e) => setPassphrase(e.target.value)}
                        placeholder="Enter encrypted author passphrase"
                        className="w-full px-3 py-2.5 bg-[#08080B] border border-[#C8A24A]/40 text-[#F6F2EA]"
                      />
                    </div>
                    <button
                      type="submit"
                      data-testid="author-login-submit-btn"
                      disabled={authBusy}
                      className="btn-luxury-gold w-full py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em]"
                    >
                      {authBusy ? 'Verifying…' : 'Unlock Author Console'}
                    </button>
                  </form>
                )}

                <div className="pt-3 border-t border-white/10">
                  <button
                    type="button"
                    disabled={authBusy || !isOnline}
                    onClick={() => void handleAuthorGoogle()}
                    className="glass-hover-btn w-full py-2.5 px-4 bg-[#08080B] border border-white/15 text-[#F6F2EA] text-[11px] uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 disabled:opacity-40"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#E6CA7E]" />
                    Verify Author via Google ({AUTHOR_VERIFIED_EMAIL})
                  </button>
                </div>
              </div>
            ) : (
              /* AUTHENTICATED AUTHOR CONSOLE BODY */
              <>
                {/* Navigation Tabs */}
                <div className="px-5 py-2.5 bg-[#0A0A0E] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
                  <div className="flex flex-wrap items-center gap-1.5" role="tablist">
                    {(
                      [
                        ['security', 'Security Breaches & Shield', ShieldAlert],
                        ['analysis', 'Software & Website Analysis', Activity],
                        ['policy', 'Auth Policy & Staff Vault', Sliders],
                      ] as const
                    ).map(([id, label, Icon]) => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === id}
                        data-testid={`author-tab-${id}`}
                        onClick={() => setActiveTab(id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] font-medium transition-colors ${
                          activeTab === id
                            ? 'bg-[#C8A24A] text-[#08080A] font-semibold'
                            : 'text-[#F6F2EA]/70 hover:text-white border border-white/10'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleExportForensics}
                    className="glass-hover-btn px-3 py-1.5 border border-[#C8A24A]/45 text-[#E6CA7E] text-[10px] uppercase tracking-[0.14em] inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Forensics JSON
                  </button>
                </div>

                {toast && (
                  <div
                    role="status"
                    className="mx-5 mt-4 p-3 bg-emerald-950/45 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2 shrink-0"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{toast}</span>
                  </div>
                )}

                <div className="p-5 overflow-y-auto flex-1 space-y-6 text-xs">
                  {/* TAB 1: SECURITY BREACHES & THREAT MONITOR */}
                  {activeTab === 'security' && (
                    <div className="space-y-6">
                      {/* KPI Strip */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="glass-hover-panel p-4 bg-[#121217] border border-[#C8A24A]/30">
                          <p className="text-[10px] uppercase tracking-[0.16em] text-[#F6F2EA]/55">
                            Security Posture
                          </p>
                          <p className="font-mono text-2xl font-semibold text-[#E6CA7E] mt-1 tabular-nums">
                            {posture.score}/100
                          </p>
                          <p className="text-[10px] text-emerald-300 mt-0.5">{posture.status}</p>
                        </div>

                        <div className="glass-hover-panel p-4 bg-[#121217] border border-white/10">
                          <p className="text-[10px] uppercase tracking-[0.16em] text-[#F6F2EA]/55">
                            Critical Breaches (24h)
                          </p>
                          <p
                            className={`font-mono text-2xl font-semibold mt-1 tabular-nums ${
                              posture.criticalCount > 0 ? 'text-rose-400' : 'text-emerald-300'
                            }`}
                          >
                            {posture.criticalCount}
                          </p>
                          <p className="text-[10px] text-[#F6F2EA]/50 mt-0.5">
                            High alerts: {posture.highCount}
                          </p>
                        </div>

                        <div className="glass-hover-panel p-4 bg-[#121217] border border-white/10">
                          <p className="text-[10px] uppercase tracking-[0.16em] text-[#F6F2EA]/55">
                            Active Rate Lockouts
                          </p>
                          <p
                            className={`font-mono text-2xl font-semibold mt-1 tabular-nums ${
                              posture.activeLockouts > 0 ? 'text-amber-300' : 'text-[#F6F2EA]'
                            }`}
                          >
                            {posture.activeLockouts}
                          </p>
                          <p className="text-[10px] text-[#F6F2EA]/50 mt-0.5">
                            Failed logins (24h): {posture.failedLogins24h}
                          </p>
                        </div>

                        <div className="glass-hover-panel p-4 bg-[#121217] border border-white/10">
                          <p className="text-[10px] uppercase tracking-[0.16em] text-[#F6F2EA]/55">
                            Hash Chain Audit
                          </p>
                          <p className="font-mono text-sm font-semibold text-[#F6F2EA] mt-1.5">
                            {chainResult
                              ? chainResult.intact
                                ? `INTACT (${chainResult.checkedCount})`
                                : `BROKEN (${chainResult.brokenEventId})`
                              : `${vault.events.length} Chained Logs`}
                          </p>
                          <button
                            type="button"
                            data-testid="verify-hash-chain-btn"
                            onClick={() => void handleVerifyChain()}
                            className="text-[10px] text-[#E6CA7E] underline underline-offset-4 mt-1 hover:text-white"
                          >
                            Verify SHA-256 Chain →
                          </button>
                        </div>
                      </div>

                      {/* Defense Checklist + Active Rate Limits */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        <div className="lg:col-span-6 p-4 bg-[#121217] border border-white/10 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E]">
                              Active Safeguard Verification
                            </p>
                            <button
                              type="button"
                              data-testid="simulate-probe-btn"
                              onClick={() =>
                                void simulateSecurityProbe().then(() =>
                                  notify('Synthetic security probe blocked and recorded in hash chain.')
                                )
                              }
                              className="glass-hover-btn px-2.5 py-1 border border-amber-500/40 text-amber-300 text-[10px] uppercase tracking-wider"
                            >
                              Run Probe Self-Test
                            </button>
                          </div>
                          {posture.checks.map((chk) => (
                            <div
                              key={chk.label}
                              className="flex items-start justify-between gap-3 py-1.5 border-b border-white/5 last:border-0"
                            >
                              <div className="flex items-start gap-2">
                                {chk.passed ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                ) : (
                                  <FileWarning className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                                )}
                                <div>
                                  <p className="text-[#F6F2EA] font-medium">{chk.label}</p>
                                  <p className="text-[10px] text-[#F6F2EA]/50">{chk.detail}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="lg:col-span-6 p-4 bg-[#121217] border border-white/10 space-y-3">
                          <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E]">
                            Rate-Limit Buckets &amp; Lockout Shield
                          </p>
                          {rateLimitList.length === 0 ? (
                            <div className="py-8 text-center text-[#F6F2EA]/50">
                              No rate-limited identifiers or active lockouts.
                            </div>
                          ) : (
                            <div className="space-y-2 max-h-56 overflow-y-auto">
                              {rateLimitList.map((b) => {
                                const isLocked = Boolean(b.lockedUntil && b.lockedUntil > Date.now());
                                const secsLeft = isLocked && b.lockedUntil
                                  ? Math.max(0, Math.ceil((b.lockedUntil - Date.now()) / 1000))
                                  : 0;
                                return (
                                  <div
                                    key={b.key}
                                    className="p-2.5 bg-[#09090C] border border-white/10 flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <p className="font-mono text-[#F6F2EA] truncate">{b.key}</p>
                                      <p className="text-[10px] text-[#F6F2EA]/55 tabular-nums">
                                        {b.totalFailures} failures · {b.lockoutCount} lockouts
                                        {isLocked ? ` · Locked (${secsLeft}s left)` : ''}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void clearRateLimitBucket(b.key).then(() =>
                                          notify(`Released rate-limit bucket ${b.key}.`)
                                        )
                                      }
                                      className="glass-hover-btn px-2.5 py-1 border border-emerald-500/40 text-emerald-300 text-[10px] uppercase tracking-wider inline-flex items-center gap-1 shrink-0"
                                    >
                                      <Unlock className="w-3 h-3" />
                                      Release
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Tamper-Evident Security Event Stream */}
                      <div className="p-4 bg-[#121217] border border-white/10 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E]">
                            Tamper-Evident Security &amp; Breach Ledger ({filteredEvents.length})
                          </p>
                          <div className="flex items-center gap-1">
                            {(['all', 'critical', 'high', 'warning', 'info'] as const).map((sev) => (
                              <button
                                key={sev}
                                type="button"
                                onClick={() => setSeverityFilter(sev)}
                                className={`px-2.5 py-1 text-[10px] uppercase tracking-wider border ${
                                  severityFilter === sev
                                    ? 'bg-[#C8A24A] text-[#08080A] border-[#C8A24A] font-semibold'
                                    : 'border-white/10 text-[#F6F2EA]/65 hover:text-white'
                                }`}
                              >
                                {sev}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5 max-h-64 overflow-y-auto">
                          {filteredEvents.length === 0 ? (
                            <p className="py-6 text-center text-[#F6F2EA]/50">
                              No security events match this severity filter.
                            </p>
                          ) : (
                            filteredEvents.map((ev) => (
                              <div
                                key={ev.id}
                                className="p-2.5 bg-[#09090C] border border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                                    <span
                                      className={
                                        ev.severity === 'critical'
                                          ? 'text-rose-400 font-semibold uppercase'
                                          : ev.severity === 'high'
                                          ? 'text-amber-300 font-semibold uppercase'
                                          : ev.severity === 'warning'
                                          ? 'text-yellow-200 uppercase'
                                          : 'text-emerald-300 uppercase'
                                      }
                                    >
                                      [{ev.severity}]
                                    </span>
                                    <span className="text-[#E6CA7E]">{ev.type}</span>
                                    <span className="text-[#F6F2EA]/45">· {ev.actor}</span>
                                    <span className="text-[#F6F2EA]/35">
                                      · {new Date(ev.timestamp).toLocaleTimeString('en-IN')}
                                    </span>
                                  </div>
                                  <p className="text-[#F6F2EA]/90 mt-0.5">{ev.summary}</p>
                                  {ev.details && (
                                    <p className="text-[10px] text-[#F6F2EA]/50 mt-0.5">
                                      {ev.details}
                                    </p>
                                  )}
                                </div>
                                <span
                                  className="font-mono text-[9px] text-[#F6F2EA]/35 shrink-0"
                                  title={`SHA-256: ${ev.entryHash}`}
                                >
                                  #{ev.entryHash.slice(0, 10)}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: SOFTWARE & WEBSITE ANALYSIS */}
                  {activeTab === 'analysis' && (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E]">
                          Live Browser Performance, PWA Health &amp; ERP Data Telemetry
                        </p>
                        <button
                          type="button"
                          onClick={() => void collectBrowserMetrics().then(setPerfMetrics)}
                          className="glass-hover-btn px-3 py-1 border border-white/15 text-[10px] uppercase tracking-wider inline-flex items-center gap-1.5"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Refresh Probe
                        </button>
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="p-4 bg-[#121217] border border-white/10">
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[#F6F2EA]/55">
                            First Contentful Paint
                          </p>
                          <p className="font-mono text-2xl text-[#E6CA7E] mt-1 tabular-nums">
                            {perfMetrics?.fcpMs !== null && perfMetrics?.fcpMs !== undefined
                              ? `${perfMetrics.fcpMs} ms`
                              : '—'}
                          </p>
                          <p className="text-[10px] text-[#F6F2EA]/45 mt-0.5">
                            TTFB: {perfMetrics?.ttfbMs ?? '—'} ms
                          </p>
                        </div>

                        <div className="p-4 bg-[#121217] border border-white/10">
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[#F6F2EA]/55">
                            DOM Interactive
                          </p>
                          <p className="font-mono text-2xl text-[#F6F2EA] mt-1 tabular-nums">
                            {perfMetrics?.domInteractiveMs ?? '—'} ms
                          </p>
                          <p className="text-[10px] text-[#F6F2EA]/45 mt-0.5">
                            Resources: {perfMetrics?.resourceCount ?? 0} loaded
                          </p>
                        </div>

                        <div className="p-4 bg-[#121217] border border-white/10">
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[#F6F2EA]/55">
                            Offline PWA &amp; Cache
                          </p>
                          <p className="font-mono text-lg text-emerald-300 mt-1">
                            {perfMetrics && perfMetrics.swRegistrations > 0
                              ? `${perfMetrics.swRegistrations} SW Active`
                              : 'SW Registering'}
                          </p>
                          <p className="text-[10px] text-[#F6F2EA]/45 mt-0.5">
                            {perfMetrics?.cacheBuckets.length ?? 0} cache buckets ·{' '}
                            {isOnline ? 'Online' : 'Offline'}
                          </p>
                        </div>

                        <div className="p-4 bg-[#121217] border border-white/10">
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[#F6F2EA]/55">
                            Local IndexedDB
                          </p>
                          <p className="font-mono text-xl text-[#F6F2EA] mt-1 tabular-nums">
                            {formatBytesCompact(localDbStats.estimatedUsageBytes)}
                          </p>
                          <p className="text-[10px] text-[#F6F2EA]/45 mt-0.5">
                            {localDbStats.totalRecords} records · {localCheckpoints.length} snapshots
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        {/* ERP Collection Density */}
                        <div className="lg:col-span-7 p-4 bg-[#121217] border border-white/10 space-y-3">
                          <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E] flex items-center gap-1.5">
                            <Database className="w-3.5 h-3.5" />
                            Software Data Density &amp; Sync Status
                          </p>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[11px]">
                            {[
                              ['Rooms / Inventory', state.rooms.length],
                              ['Menu Dishes', state.menuItems.length],
                              ['Active KOTs', state.kots.length],
                              ['Banquet Events', state.banquetEvents.length],
                              ['Guest CRM Profiles', state.guestProfiles.length],
                              ['GST Tax Invoices', state.issuedInvoices.length],
                              ['Ledger Vouchers', state.ledgerEntries.length],
                              ['Vault Accounts', vault.credentials.length],
                              ['Security Logs', vault.events.length],
                            ].map(([label, val]) => (
                              <div
                                key={String(label)}
                                className="p-2.5 bg-[#09090C] border border-white/8 flex items-center justify-between"
                              >
                                <span className="text-[#F6F2EA]/65">{label}</span>
                                <span className="font-mono font-semibold text-[#E6CA7E] tabular-nums">
                                  {val}
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#F6F2EA]/55">
                            <span>
                              Firebase Cloud: <strong className="text-[#F6F2EA]">{cloudSyncState}</strong>
                              {lastCloudLatencyMs ? ` (${lastCloudLatencyMs}ms)` : ''}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Cpu className="w-3 h-3 text-[#E6CA7E]" />
                              {perfMetrics?.hardwareThreads ?? '?'} CPU Threads
                              {perfMetrics?.deviceMemoryGb ? ` · ${perfMetrics.deviceMemoryGb}GB RAM` : ''}
                            </span>
                          </div>
                        </div>

                        {/* Runtime Error Capture */}
                        <div className="lg:col-span-5 p-4 bg-[#121217] border border-white/10 space-y-3">
                          <div className="flex items-center justify-between">
                            <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E] flex items-center gap-1.5">
                              <Bug className="w-3.5 h-3.5" />
                              Runtime Exceptions ({runtimeErrors.length})
                            </p>
                            {runtimeErrors.length > 0 && (
                              <button
                                type="button"
                                onClick={clearRuntimeErrors}
                                className="text-[10px] text-[#F6F2EA]/55 hover:text-white underline"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                          {runtimeErrors.length === 0 ? (
                            <div className="py-8 text-center text-emerald-300/85 space-y-1">
                              <CheckCircle2 className="w-5 h-5 mx-auto" />
                              <p>Zero uncaught JS errors or rejected promises in this session.</p>
                            </div>
                          ) : (
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {runtimeErrors.map((err) => (
                                <div
                                  key={err.id}
                                  className="p-2.5 bg-rose-950/30 border border-rose-500/35 text-[10px]"
                                >
                                  <p className="font-mono text-rose-300">{err.source}</p>
                                  <p className="text-[#F6F2EA] mt-0.5">{err.message}</p>
                                  {err.location && (
                                    <p className="text-[#F6F2EA]/45 mt-0.5 truncate">{err.location}</p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: AUTH POLICY & STAFF VAULT MANAGER */}
                  {activeTab === 'policy' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      {/* Policy Knobs */}
                      <div className="lg:col-span-5 p-4 bg-[#121217] border border-white/10 space-y-4">
                        <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E]">
                          Rate-Limit &amp; Session Hardening Policy
                        </p>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="pol-max-attempts" className="block text-[#F6F2EA]/65 mb-1">
                              Max Failed Tries
                            </label>
                            <input
                              id="pol-max-attempts"
                              type="number"
                              min={3}
                              max={10}
                              value={vault.policy.maxAttemptsPerWindow}
                              onChange={(e) =>
                                void updateSecurityPolicy({
                                  maxAttemptsPerWindow: Math.max(3, Math.min(10, Number(e.target.value) || 5)),
                                })
                              }
                              className="w-full px-3 py-2 bg-[#09090C] border border-white/15 font-mono text-[#F6F2EA]"
                            />
                          </div>
                          <div>
                            <label htmlFor="pol-window" className="block text-[#F6F2EA]/65 mb-1">
                              Window (Mins)
                            </label>
                            <input
                              id="pol-window"
                              type="number"
                              min={1}
                              max={30}
                              value={vault.policy.windowMinutes}
                              onChange={(e) =>
                                void updateSecurityPolicy({
                                  windowMinutes: Math.max(1, Math.min(30, Number(e.target.value) || 5)),
                                })
                              }
                              className="w-full px-3 py-2 bg-[#09090C] border border-white/15 font-mono text-[#F6F2EA]"
                            />
                          </div>
                          <div>
                            <label htmlFor="pol-lockout" className="block text-[#F6F2EA]/65 mb-1">
                              Base Lockout (Sec)
                            </label>
                            <input
                              id="pol-lockout"
                              type="number"
                              min={15}
                              max={600}
                              value={vault.policy.baseLockoutSeconds}
                              onChange={(e) =>
                                void updateSecurityPolicy({
                                  baseLockoutSeconds: Math.max(15, Math.min(600, Number(e.target.value) || 30)),
                                })
                              }
                              className="w-full px-3 py-2 bg-[#09090C] border border-white/15 font-mono text-[#F6F2EA]"
                            />
                          </div>
                          <div>
                            <label htmlFor="pol-idle" className="block text-[#F6F2EA]/65 mb-1">
                              Idle Lock (Mins)
                            </label>
                            <input
                              id="pol-idle"
                              type="number"
                              min={2}
                              max={120}
                              value={vault.policy.idleLockMinutes}
                              onChange={(e) =>
                                void updateSecurityPolicy({
                                  idleLockMinutes: Math.max(2, Math.min(120, Number(e.target.value) || 15)),
                                })
                              }
                              className="w-full px-3 py-2 bg-[#09090C] border border-white/15 font-mono text-[#F6F2EA]"
                            />
                          </div>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-white/10">
                          {(
                            [
                              ['enforceStrongPasswords', 'Enforce Strong Password & Breach List'],
                              ['honeypotEnabled', 'Enable Invisible Bot Honeypot Trap'],
                              ['payloadGuardEnabled', 'Block XSS / SQL / NoSQL Payloads'],
                            ] as const
                          ).map(([key, label]) => (
                            <label
                              key={key}
                              className="flex items-center justify-between gap-2 py-1.5 cursor-pointer"
                            >
                              <span className="text-[#F6F2EA]/80">{label}</span>
                              <input
                                type="checkbox"
                                checked={vault.policy[key]}
                                onChange={(e) => void updateSecurityPolicy({ [key]: e.target.checked })}
                                className="accent-[#C8A24A] w-4 h-4"
                              />
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Staff Credential Vault Provisioning */}
                      <div className="lg:col-span-7 space-y-4">
                        <form
                          onSubmit={handleProvisionStaff}
                          className="p-4 bg-[#121217] border border-white/10 space-y-3"
                        >
                          <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E] flex items-center gap-1.5">
                            <UserPlus className="w-3.5 h-3.5" />
                            Provision or Rotate Encrypted Staff Login
                          </p>
                          {staffError && (
                            <p className="p-2.5 bg-rose-950/45 border border-rose-500/40 text-rose-200">
                              {staffError}
                            </p>
                          )}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              required
                              placeholder="Staff Full Name"
                              value={newStaffName}
                              onChange={(e) => setNewStaffName(e.target.value)}
                              className="px-3 py-2 bg-[#09090C] border border-white/15 text-[#F6F2EA]"
                            />
                            <input
                              type="text"
                              required
                              placeholder="Login Email / ID"
                              value={newStaffUser}
                              onChange={(e) => setNewStaffUser(e.target.value)}
                              className="px-3 py-2 bg-[#09090C] border border-white/15 text-[#F6F2EA]"
                            />
                            <select
                              value={newStaffRole}
                              onChange={(e) => setNewStaffRole(e.target.value as StaffRole)}
                              className="px-3 py-2 bg-[#09090C] border border-white/15 text-[#F6F2EA]"
                            >
                              {STAFF_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                            <input
                              type="password"
                              required
                              placeholder="Strong Password"
                              value={newStaffPass}
                              onChange={(e) => setNewStaffPass(e.target.value)}
                              className="px-3 py-2 bg-[#09090C] border border-white/15 text-[#F6F2EA]"
                            />
                            <input
                              type="password"
                              inputMode="numeric"
                              maxLength={6}
                              placeholder="Optional 6-Digit PIN"
                              value={newStaffPin}
                              onChange={(e) =>
                                setNewStaffPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                              }
                              className="px-3 py-2 bg-[#09090C] border border-white/15 text-[#F6F2EA] font-mono"
                            />
                            <button
                              type="submit"
                              className="btn-luxury-gold py-2 px-4 text-[10px] font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-1.5"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              Save Encrypted Login
                            </button>
                          </div>
                        </form>

                        <div className="p-4 bg-[#121217] border border-white/10 space-y-2.5">
                          <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E] flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" />
                            Registered Vault Accounts ({vault.credentials.length})
                          </p>
                          {vault.credentials.length === 0 ? (
                            <p className="text-[#F6F2EA]/50 py-3">
                              No local staff credentials provisioned yet. Claim Master Admin from the ERP Gate or add one above.
                            </p>
                          ) : (
                            <div className="space-y-1.5 max-h-48 overflow-y-auto">
                              {vault.credentials.map((c) => (
                                <div
                                  key={c.id}
                                  className="p-2.5 bg-[#09090C] border border-white/8 flex items-center justify-between gap-3"
                                >
                                  <div className="min-w-0">
                                    <p className="text-[#F6F2EA] font-medium truncate">
                                      {c.displayName}{' '}
                                      <span className="text-[#E6CA7E] font-mono text-[10px]">
                                        ({c.role})
                                      </span>
                                    </p>
                                    <p className="text-[10px] text-[#F6F2EA]/50 font-mono truncate">
                                      {c.username} · {c.pinHashHex ? 'PW + PIN' : 'PW Only'} ·{' '}
                                      {c.failedAttempts} fails
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => void toggleStaffCredentialActive(c.id)}
                                    className={`px-2.5 py-1 text-[10px] uppercase tracking-wider border shrink-0 ${
                                      c.active
                                        ? 'border-emerald-500/40 text-emerald-300'
                                        : 'border-rose-500/40 text-rose-300'
                                    }`}
                                  >
                                    {c.active ? 'Active' : 'Suspended'}
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

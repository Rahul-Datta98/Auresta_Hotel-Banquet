import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  Laptop,
  Lock,
  MonitorDown,
  ShieldCheck,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useAurestaStore } from '../../store/useAurestaStore';
import {
  buildWindowsDesktopLauncherBat,
  formatBytesCompact,
} from '../../lib/localDb';

interface WindowsInstallButtonProps {
  compact?: boolean;
}

export function WindowsInstallButton({ compact = false }: WindowsInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, swReady, install } = usePWAInstall();
  const { state, localDbStats, lockPersistentStorage } = useAurestaStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // When already running inside the installed Windows standalone app, hide the install CTA
  // (mandatory PWA UX rule), and show a quiet offline local DB badge inside Admin Setup instead.
  if (isInstalled) {
    return null;
  }

  const handlePrimaryClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') {
        setStatusMessage('AurestaOS installed to your desktop & Start Menu!');
        return;
      }
    }
    setModalOpen(true);
  };

  const handleDownloadWindowsBat = () => {
    const batContent = buildWindowsDesktopLauncherBat(
      window.location.origin,
      state.propertyConfig.hotelName
    );
    const blob = new Blob([batContent], { type: 'application/x-bat;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.propertyConfig.hotelName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}-windows-erp.bat`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage(
      'Downloaded Windows Desktop Launcher (.bat). Double-click it on any Windows 10/11 PC to launch AurestaOS as a standalone serverless app.'
    );
  };

  const handleLockStorage = async () => {
    const ok = await lockPersistentStorage();
    setStatusMessage(
      ok
        ? 'Persistent local database storage locked — Windows will never auto-clear your hotel records.'
        : 'Local IndexedDB is active. Install the Windows Desktop App to lock permanent OS disk persistence.'
    );
  };

  return (
    <>
      <button
        type="button"
        data-testid="windows-install-btn"
        onClick={() => void handlePrimaryClick()}
        title="Install Offline ERP App on Computer or Phone"
        className={`glass-hover-btn w-full flex items-center ${
          compact ? 'justify-center px-2 py-2' : 'justify-between px-2.5 py-2'
        } border border-[#C8A24A]/40 bg-[#C8A24A]/10 text-[#E6CA7E] text-[11px] font-medium`}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <MonitorDown className="w-3.5 h-3.5 shrink-0" />
          {!compact && <span className="truncate">Install PC &amp; Phone App</span>}
        </span>
        {!compact && (
          <span className="font-mono text-[9px] uppercase tracking-wider opacity-80 shrink-0">
            PWA · Offline
          </span>
        )}
      </button>

      <AnimatePresence>
        {modalOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/78 backdrop-blur-md flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="windows-erp-install-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalOpen(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.16 }}
              className="w-full max-w-2xl bg-[#111114]/95 backdrop-blur-xl border border-[#C8A24A]/45 shadow-[0_32px_90px_rgba(0,0,0,0.85)] overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 bg-[#0B0B0E]/80">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#C8A24A]/15 border border-[#C8A24A]/40 text-[#E6CA7E]">
                    <Laptop className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                      Serverless Offline PWA Software · Computer &amp; Phone
                    </p>
                    <h3 id="windows-erp-install-title" className="font-serif text-2xl text-[#F6F2EA]">
                      Install {state.propertyConfig.hotelName} ERP on PC or Phone
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close installer dialog"
                  className="glass-hover-btn p-2 border border-white/15 text-[#F6F2EA]/70 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-5 text-xs">
                {/* Live Local Database Status Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="glass-hover-panel p-3.5 bg-[#0A0A0D] border border-white/10">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#F6F2EA]/50 flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 text-[#E6CA7E]" />
                      Local Database
                    </p>
                    <p className="text-sm font-medium text-[#F6F2EA] mt-1">
                      {localDbStats.engine}
                    </p>
                    <p className="font-mono text-[10px] text-emerald-300 mt-0.5 tabular-nums">
                      {localDbStats.totalRecords} live hotel records saved
                    </p>
                  </div>

                  <div className="glass-hover-panel p-3.5 bg-[#0A0A0D] border border-white/10">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#F6F2EA]/50 flex items-center gap-1.5">
                      <HardDrive className="w-3.5 h-3.5 text-[#E6CA7E]" />
                      Disk Capacity
                    </p>
                    <p className="text-sm font-mono font-medium text-[#F6F2EA] mt-1 tabular-nums">
                      {formatBytesCompact(localDbStats.estimatedUsageBytes)} used
                    </p>
                    <p className="font-mono text-[10px] text-[#F6F2EA]/55 mt-0.5 tabular-nums">
                      {formatBytesCompact(localDbStats.estimatedQuotaBytes)} available
                    </p>
                  </div>

                  <div className="glass-hover-panel p-3.5 bg-[#0A0A0D] border border-white/10">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#F6F2EA]/50 flex items-center gap-1.5">
                      <WifiOff className="w-3.5 h-3.5 text-[#E6CA7E]" />
                      Offline Engine
                    </p>
                    <p className="text-sm font-medium text-emerald-300 mt-1">
                      {swReady ? 'Offline Cached & Ready' : 'PWA Worker Active'}
                    </p>
                    <p className="text-[10px] text-[#F6F2EA]/55 mt-0.5">
                      Zero internet or server fees required
                    </p>
                  </div>
                </div>

                {/* Three Direct Cross-Device Installation Options (Desktop, Phone, Windows Launcher) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <div className="glass-hover-panel p-4 bg-[#161512] border border-[#C8A24A]/35 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E] font-semibold inline-flex items-center gap-1.5">
                        <Laptop className="w-3.5 h-3.5" />
                        1 · Computer App (PC / Mac)
                      </p>
                      <p className="text-[#F6F2EA]/75 leading-relaxed">
                        Installs as a native desktop app with taskbar icon, Start Menu shortcuts,
                        offline cache, and built-in IndexedDB database.
                      </p>
                    </div>
                    {isInstallable ? (
                      <button
                        type="button"
                        onClick={() => void install()}
                        className="btn-luxury-gold w-full py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2"
                      >
                        <MonitorDown className="w-4 h-4" />
                        Install App Now
                      </button>
                    ) : (
                      <div className="p-2.5 bg-[#0A0A0D] border border-white/10 text-[#F6F2EA]/75 text-[11px] space-y-1">
                        <p className="font-medium text-[#E6CA7E]">Edge or Chrome:</p>
                        <p>
                          Click the <strong>Install</strong> icon in the address bar (or Menu →
                          Apps → Install AurestaOS).
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="glass-hover-panel p-4 bg-[#121215] border border-white/12 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E] font-semibold inline-flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5" />
                        2 · Phone App (Android &amp; iOS)
                      </p>
                      <p className="text-[#F6F2EA]/75 leading-relaxed">
                        Manage rooms, housekeeping, and POS orders directly from your mobile with
                        Quick-PIN sign-in and mobile bottom dock.
                      </p>
                    </div>
                    <div className="p-2.5 bg-[#0A0A0D] border border-white/10 text-[#F6F2EA]/75 text-[11px] space-y-1">
                      {isIOS ? (
                        <>
                          <p className="font-medium text-[#E6CA7E]">iPhone / iPad Safari:</p>
                          <p>Tap Share → &ldquo;Add to Home Screen&rdquo; for full-screen app mode.</p>
                        </>
                      ) : (
                        <>
                          <p className="font-medium text-[#E6CA7E]">Android &amp; iPhone:</p>
                          <p>
                            Android Chrome: Menu (⋮) → <strong>Install app</strong>. iPhone Safari:
                            Share → <strong>Add to Home Screen</strong>.
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="glass-hover-panel p-4 bg-[#121215] border border-white/12 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E] font-semibold inline-flex items-center gap-1.5">
                        <Download className="w-3.5 h-3.5" />
                        3 · Windows Reception .BAT
                      </p>
                      <p className="text-[#F6F2EA]/75 leading-relaxed">
                        Frameless Windows 10/11 launcher storing a private{' '}
                        <span className="font-mono text-[#E6CA7E]">AurestaOS_HotelDB</span> folder
                        on your front-desk PC.
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="download-windows-bat-btn"
                      onClick={handleDownloadWindowsBat}
                      className="glass-hover-btn w-full py-2.5 px-3 bg-[#0A0A0D] border border-[#C8A24A]/50 text-[#E6CA7E] text-[10px] font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Launcher (.BAT)
                    </button>
                  </div>
                </div>

                {/* Persistent Storage Lock + Full-Fledged Offline Guarantee */}
                <div className="p-3.5 bg-[#0A0A0D] border border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-[#F6F2EA]/75">
                    {localDbStats.persistentGranted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <ShieldCheck className="w-4 h-4 text-[#E6CA7E] shrink-0" />
                    )}
                    <span>
                      {localDbStats.persistentGranted
                        ? 'Persistent local database storage is locked and protected on this device.'
                        : 'Lock Windows persistent storage so local hotel folios, KOTs & GST invoices are never evicted.'}
                    </span>
                  </div>
                  {!localDbStats.persistentGranted && (
                    <button
                      type="button"
                      onClick={() => void handleLockStorage()}
                      className="glass-hover-btn px-3 py-1.5 border border-[#C8A24A]/45 text-[#E6CA7E] text-[10px] uppercase tracking-[0.14em] inline-flex items-center gap-1.5"
                    >
                      <Lock className="w-3 h-3" />
                      Lock Local DB
                    </button>
                  )}
                </div>

                {statusMessage && (
                  <p className="p-3 bg-emerald-950/35 border border-emerald-500/35 text-emerald-200 text-[11px]">
                    {statusMessage}
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

import React from 'react';
import { Radio } from 'lucide-react';
import { OSModule } from '../types/hotel';
import { useAurestaStore } from '../store/useAurestaStore';
import { CommandDashboard } from './os/CommandDashboard';
import { RoomRackPMS } from './os/RoomRackPMS';
import { RestaurantPosKds } from './os/RestaurantPosKds';
import { BanquetManager } from './os/BanquetManager';
import { WhatsAppHub } from './os/WhatsAppHub';

interface AurestaOSProps {
  activeModule: OSModule;
  onSelectModule: (mod: OSModule) => void;
}

const MOBILE_MODULES: { id: OSModule; label: string }[] = [
  { id: 'dashboard', label: 'Command' },
  { id: 'rooms', label: 'Room Rack' },
  { id: 'pos', label: 'POS & KDS' },
  { id: 'banquet', label: 'Banquet' },
  { id: 'whatsapp', label: 'WhatsApp' },
];

export function AurestaOS({ activeModule, onSelectModule }: AurestaOSProps) {
  const { state, syncStatus } = useAurestaStore();

  return (
    <div className="min-h-screen bg-obsidian-ambient text-[#F6F2EA] pt-16">
      {/* Subtle Live Sync Sub-Bar */}
      <div className="bg-[#0D0D10]/90 backdrop-blur-md border-b border-[#C8A24A]/18">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Radio
              className={`w-3.5 h-3.5 ${
                syncStatus === 'syncing' ? 'text-[#E6CA7E]' : 'text-emerald-400'
              }`}
              aria-hidden="true"
            />
            <span className="text-[#F6F2EA]/90 font-medium">
              {syncStatus === 'syncing' ? 'Syncing…' : 'Connected'}
            </span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span className="text-[#F6F2EA]/55">Real-Time Sync Active</span>
            <span aria-hidden="true" className="text-white/25 hidden sm:inline">·</span>
            <span className="text-[#F6F2EA]/55 hidden sm:inline">WhatsApp Gateway Ready</span>
          </div>

          <div className="flex items-center gap-4 text-[11px] font-mono text-[#E6CA7E]/75 tabular-nums">
            <span>Synced {state.lastSyncedAt}</span>
            <span className="hidden md:inline text-[#F6F2EA]/40">GSTIN 16AABCA9421K1Z8</span>
          </div>
        </div>
      </div>

      {/* Mobile-only module tabs (desktop uses top navigation cleanly without duplicate sidebar) */}
      <nav
        aria-label="AurestaOS Mobile Navigation"
        className="md:hidden border-b border-white/10 px-4 py-2.5 flex items-center gap-2 overflow-x-auto bg-[#0B0B0D]"
      >
        {MOBILE_MODULES.map((mod) => (
          <button
            key={mod.id}
            type="button"
            onClick={() => onSelectModule(mod.id)}
            className={`px-3.5 py-1.5 text-xs uppercase tracking-[0.14em] whitespace-nowrap shrink-0 transition-colors ${
              activeModule === mod.id
                ? 'bg-gold-satin text-[#08080A] font-semibold'
                : 'text-[#F6F2EA]/70 border border-white/12'
            }`}
          >
            {mod.label}
          </button>
        ))}
      </nav>

      {/* Full-Width Executive Workspace Viewport */}
      <main className="max-w-[1440px] mx-auto px-6 lg:px-10 py-9">
        {activeModule === 'dashboard' && <CommandDashboard onNavigateModule={onSelectModule} />}
        {activeModule === 'rooms' && <RoomRackPMS />}
        {activeModule === 'pos' && <RestaurantPosKds />}
        {activeModule === 'banquet' && <BanquetManager />}
        {activeModule === 'whatsapp' && <WhatsAppHub />}
      </main>
    </div>
  );
}

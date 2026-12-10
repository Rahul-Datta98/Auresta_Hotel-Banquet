import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  DownloadCloud,
  Globe,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import { useAurestaStore } from '../../store/useAurestaStore';
import { formatINR, getAvailableCountByCategory } from '../../utils/hotelLogic';

export function ChannelManager() {
  const {
    state,
    toggleOtaChannel,
    updateRatePlan,
    pushRatesToChannels,
    simulateOtaBooking,
  } = useAurestaStore();

  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const channelSummary = useMemo(() => {
    const active = state.channels.filter((c) => c.active && !c.stopSell).length;
    const totalBookings = state.channels.reduce((s, c) => s + c.bookingsThisMonth, 0);
    const totalRev = state.channels.reduce((s, c) => s + c.revenueThisMonth, 0);
    const vacantTotal = state.rooms.filter((r) => r.status === 'vacant_clean').length;
    return { active, totalBookings, totalRev, vacantTotal };
  }, [state.channels, state.rooms]);

  const handleBulkPush = () => {
    pushRatesToChannels();
    setBannerMessage(
      `ARI Push Complete: Synced ${channelSummary.vacantTotal} vacant rooms & dynamic BAR rates across ${channelSummary.active} connected channels.`
    );
  };

  const handleSimulateOta = (channelId: string, channelName: string) => {
    const res = simulateOtaBooking(channelId);
    if (res) {
      setBannerMessage(
        `2-Way XML Pull: ${channelName} booked ${res.roomName} (Room ${res.roomNumber} · Ref ${res.bookingId} · ${formatINR(res.grandTotal)}) — locked on Front Desk Rack!`
      );
    } else {
      setBannerMessage('No Vacant Clean rooms currently available to allocate an OTA reservation.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#C8A24A]/20">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#C8A24A]">
            FX CRS &amp; 2-Way Channel Manager · Live OTA Rate Parity
          </p>
          <h2 className="font-serif text-3xl text-[#F8F5F0] mt-1">
            OTA Distribution, Stop-Sell &amp; Dynamic Rate Plans
          </h2>
        </div>

        <button
          type="button"
          data-testid="push-ari-btn"
          onClick={handleBulkPush}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8A24A] text-[#0A0A0B] hover:bg-[#E6CA7E] transition-colors text-xs font-semibold uppercase tracking-[0.14em]"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Push Rates &amp; Inventory (ARI)
        </button>
      </div>

      {bannerMessage && (
        <div className="p-4 bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{bannerMessage}</span>
        </div>
      )}

      {/* Channel KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#141416] border border-[#C8A24A]/25 p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E]">Live Selling Channels</p>
          <p className="font-serif text-3xl text-[#F8F5F0] mt-1 tabular-nums">
            {channelSummary.active}
            <span className="text-base text-[#F8F5F0]/45">/{state.channels.length}</span>
          </p>
        </div>
        <div className="bg-[#141416] border border-white/10 p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#F8F5F0]/55">
            Live Sellable Inventory
          </p>
          <p className="font-serif text-3xl text-emerald-400 mt-1 tabular-nums">
            {channelSummary.vacantTotal} Rooms
          </p>
        </div>
        <div className="bg-[#141416] border border-white/10 p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#F8F5F0]/55">
            MTD Channel Bookings
          </p>
          <p className="font-serif text-3xl text-[#F8F5F0] mt-1 tabular-nums">
            {channelSummary.totalBookings}
          </p>
        </div>
        <div className="bg-[#141416] border border-white/10 p-4">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#F8F5F0]/55">
            MTD Channel Gross Volume
          </p>
          <p className="font-serif text-3xl text-[#E6CA7E] mt-1 tabular-nums">
            {formatINR(channelSummary.totalRev)}
          </p>
        </div>
      </div>

      {/* Connected OTA & Direct Channels Table */}
      <div className="bg-[#141416] border border-[#C8A24A]/20 overflow-x-auto">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#C8A24A]" />
            <h3 className="font-serif text-xl text-[#F8F5F0]">
              Connected Distribution Channels (2-Way XML)
            </h3>
          </div>
          <span className="text-xs text-[#F8F5F0]/50">
            Instant inventory lock prevents overbooking
          </span>
        </div>

        <table className="w-full text-xs text-left">
          <thead>
            <tr className="border-b border-white/10 bg-[#0A0A0B] text-[#F8F5F0]/55 uppercase tracking-wider">
              <th className="p-3.5">Channel</th>
              <th className="p-3.5 text-right">Commission</th>
              <th className="p-3.5 text-right">Rate Markup</th>
              <th className="p-3.5 text-right">MTD Volume</th>
              <th className="p-3.5">Connection / Stop-Sell</th>
              <th className="p-3.5 text-right">2-Way Test</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10 tabular-nums">
            {state.channels.map((ch) => (
              <tr key={ch.id} className="hover:bg-white/[0.02]">
                <td className="p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[#0A0A0B] border border-[#C8A24A]/35 text-[#E6CA7E]">
                      {ch.code}
                    </span>
                    <span className="text-sm font-medium text-[#F8F5F0]">{ch.name}</span>
                  </div>
                  <p className="text-[11px] text-[#F8F5F0]/45 mt-0.5">
                    Last ARI sync: {ch.lastSyncedAt}
                  </p>
                </td>
                <td className="p-3.5 text-right font-mono">
                  <span className={ch.commissionPct === 0 ? 'text-emerald-400 font-semibold' : 'text-[#F8F5F0]/80'}>
                    {ch.commissionPct}%
                  </span>
                </td>
                <td className="p-3.5 text-right font-mono text-[#F8F5F0]/80">
                  {ch.rateParityMarkupPct > 0 ? `+${ch.rateParityMarkupPct}%` : `${ch.rateParityMarkupPct}%`}
                </td>
                <td className="p-3.5 text-right font-mono">
                  <p className="text-[#F8F5F0]">{formatINR(ch.revenueThisMonth)}</p>
                  <p className="text-[10px] text-[#F8F5F0]/45">{ch.bookingsThisMonth} bookings</p>
                </td>
                <td className="p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleOtaChannel(ch.id, 'active')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] border ${
                        ch.active
                          ? 'bg-emerald-950/50 border-emerald-500/45 text-emerald-300'
                          : 'bg-[#0A0A0B] border-white/15 text-[#F8F5F0]/50'
                      }`}
                    >
                      {ch.active ? <PlayCircle className="w-3 h-3" /> : <PauseCircle className="w-3 h-3" />}
                      {ch.active ? 'Connected' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleOtaChannel(ch.id, 'stopSell')}
                      className={`px-2.5 py-1 text-[11px] border ${
                        ch.stopSell
                          ? 'bg-red-950/60 border-red-500/50 text-red-300 font-semibold'
                          : 'bg-[#0A0A0B] border-white/15 text-[#F8F5F0]/65 hover:border-red-400/50'
                      }`}
                    >
                      {ch.stopSell ? 'STOP-SELL ON' : 'Selling Open'}
                    </button>
                  </div>
                </td>
                <td className="p-3.5 text-right">
                  <button
                    type="button"
                    data-testid={`simulate-ota-${ch.code}`}
                    disabled={!ch.active || ch.stopSell}
                    onClick={() => handleSimulateOta(ch.id, ch.name)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1F1D18] border border-[#C8A24A]/45 text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#0A0A0B] disabled:opacity-35 transition-colors text-[11px] font-semibold uppercase tracking-wider"
                  >
                    <DownloadCloud className="w-3.5 h-3.5" />
                    Pull OTA Booking
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Dynamic Rate Plans & Meal Plan Supplement Manager */}
      <div className="bg-[#141416] border border-[#C8A24A]/20 p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#C8A24A]" />
            <h3 className="font-serif text-xl text-[#F8F5F0]">
              Dynamic BAR Rate Plans &amp; Meal Supplements (EP / CP / MAP / AP)
            </h3>
          </div>
          <span className="text-xs text-[#F8F5F0]/55">
            Changes sync immediately to Front Desk &amp; Booking Engine
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.ratePlans.map((rp) => {
            const cat = state.roomCategories.find((c) => c.id === rp.categoryId);
            const avail = getAvailableCountByCategory(state.rooms, rp.categoryId);
            return (
              <div
                key={rp.categoryId}
                className="bg-[#0A0A0B] border border-white/10 p-4 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <div>
                    <p className="font-serif text-lg text-[#F8F5F0]">{cat?.name}</p>
                    <p className="text-[11px] text-[#F8F5F0]/50">
                      Live Available: <span className="text-emerald-400 font-mono">{avail} Suites</span>
                    </p>
                  </div>
                  <span className="font-mono text-sm text-[#C8A24A] font-semibold tabular-nums">
                    {formatINR(rp.rackRate)}/N
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] text-[#F8F5F0]/55 mb-1">BAR Rack ₹</label>
                    <input
                      type="number"
                      aria-label={`Rack rate for ${cat?.name}`}
                      value={rp.rackRate}
                      onChange={(e) =>
                        updateRatePlan(rp.categoryId, {
                          rackRate: Math.max(1000, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-[#141416] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#F8F5F0]/55 mb-1">Weekend Surge %</label>
                    <input
                      type="number"
                      aria-label={`Weekend surge for ${cat?.name}`}
                      value={rp.weekendSurgePct}
                      onChange={(e) =>
                        updateRatePlan(rp.categoryId, {
                          weekendSurgePct: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-[#141416] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#F8F5F0]/55 mb-1">Corp Disc %</label>
                    <input
                      type="number"
                      aria-label={`Corporate discount for ${cat?.name}`}
                      value={rp.corporateDiscountPct}
                      onChange={(e) =>
                        updateRatePlan(rp.categoryId, {
                          corporateDiscountPct: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-[#141416] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#F8F5F0]/55 mb-1">CP (B&amp;B) +₹</label>
                    <input
                      type="number"
                      value={rp.cpSupplement}
                      onChange={(e) =>
                        updateRatePlan(rp.categoryId, {
                          cpSupplement: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-[#141416] border border-white/15 text-[#F8F5F0] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#F8F5F0]/55 mb-1">MAP +₹</label>
                    <input
                      type="number"
                      value={rp.mapSupplement}
                      onChange={(e) =>
                        updateRatePlan(rp.categoryId, {
                          mapSupplement: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-[#141416] border border-white/15 text-[#F8F5F0] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#F8F5F0]/55 mb-1">AP (All) +₹</label>
                    <input
                      type="number"
                      value={rp.apSupplement}
                      onChange={(e) =>
                        updateRatePlan(rp.categoryId, {
                          apSupplement: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-[#141416] border border-white/15 text-[#F8F5F0] font-mono"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import {
  Check,
  MessageCircle,
  Radio,
  RefreshCw,
  RotateCcw,
  Send,
  Settings2,
} from 'lucide-react';
import { useAurestaStore } from '../../store/useAurestaStore';
import {
  calculateDashboardKpis,
  calculateRoomFolioSummary,
  formatBanquetWhatsAppMessage,
  formatBookingWhatsAppMessage,
  formatDailyPnlWhatsAppMessage,
  formatFolioWhatsAppMessage,
  BANQUET_LAYOUTS,
  CATERING_TIERS,
  DECOR_TIERS,
} from '../../utils/hotelLogic';

export function WhatsAppHub() {
  const {
    state,
    syncStatus,
    connectedTabsHint,
    updateWhatsAppNumbers,
    toggleWhatsAppTrigger,
    broadcastSyncPing,
    resetDemoData,
    openWhatsAppModal,
  } = useAurestaStore();

  const [ownerPhone, setOwnerPhone] = useState(state.whatsappConfig.ownerPhone);
  const [receptionPhone, setReceptionPhone] = useState(state.whatsappConfig.receptionPhone);
  const [savedNotice, setSavedNotice] = useState(false);

  const kpis = useMemo(() => calculateDashboardKpis(state, '2026-12-05'), [state]);

  const handleSaveNumbers = (e: React.FormEvent) => {
    e.preventDefault();
    updateWhatsAppNumbers(ownerPhone, receptionPhone);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handlePreviewTrigger = (
    triggerId: (typeof state.whatsappConfig.triggers)[number]['id']
  ) => {
    if (triggerId === 'daily_pnl') {
      openWhatsAppModal({
        title: 'Daily Closing P&L Summary',
        recipientName: 'Hotel Auresta Owner',
        recipientPhone: state.whatsappConfig.ownerPhone,
        triggerType: 'Daily Closing P&L Summary',
        message: formatDailyPnlWhatsAppMessage(kpis, '05 Dec 2026'),
      });
      return;
    }

    if (triggerId === 'new_booking') {
      const bookedRoom =
        state.rooms.find((r) => r.status === 'reserved') ??
        state.rooms.find((r) => r.currentGuest);
      const g = bookedRoom?.currentGuest;
      const msg = formatBookingWhatsAppMessage({
        bookingId: g?.bookingId ?? 'AUR-2026-4812',
        guestName: g?.guestName ?? 'Valued Guest',
        roomName: 'Executive Twin Suite',
        roomNumber: bookedRoom?.number ?? '203',
        checkIn: g?.checkIn ?? '2026-12-05',
        checkOut: g?.checkOut ?? '2026-12-07',
        nights: g?.nights ?? 2,
        grandTotal: bookedRoom ? calculateRoomFolioSummary(bookedRoom).grandTotal : 10974,
      });
      openWhatsAppModal({
        title: 'New Room Booking Alert',
        recipientName: g?.guestName ?? 'Guest',
        recipientPhone: g?.phone ?? state.whatsappConfig.receptionPhone,
        triggerType: 'New Room Booking Alert',
        message: msg,
      });
      return;
    }

    if (triggerId === 'digital_receipt') {
      const occRoom = state.rooms.find((r) => r.status === 'occupied' && r.currentGuest);
      if (occRoom) {
        const summary = calculateRoomFolioSummary(occRoom);
        openWhatsAppModal({
          title: `Guest Digital GST Receipt · Room ${occRoom.number}`,
          recipientName: occRoom.currentGuest?.guestName ?? 'Guest',
          recipientPhone: occRoom.currentGuest?.phone ?? state.whatsappConfig.receptionPhone,
          triggerType: 'Guest Digital GST Receipt',
          message: formatFolioWhatsAppMessage(occRoom, summary),
        });
      }
      return;
    }

    if (triggerId === 'banquet_lead') {
      const ev = state.banquetEvents[0];
      if (ev) {
        openWhatsAppModal({
          title: 'High-Value Banquet Lead Alert',
          recipientName: 'Hotel Auresta Owner',
          recipientPhone: state.whatsappConfig.ownerPhone,
          triggerType: 'High-Value Banquet Lead Alert',
          message: formatBanquetWhatsAppMessage({
            clientName: ev.clientName,
            eventType: ev.eventType,
            date: ev.date,
            slot: ev.slot,
            layoutName: BANQUET_LAYOUTS[ev.layoutId].name,
            guestCount: ev.guestCount,
            cateringName: CATERING_TIERS[ev.cateringTier].name,
            decorName: DECOR_TIERS[ev.decorTier].name,
            grandTotal: ev.totalContractValue,
            referenceCode: ev.referenceCode,
            balanceDue: Math.max(0, ev.totalContractValue - ev.advanceReceived),
          }),
        });
      }
      return;
    }

    if (triggerId === 'low_inventory') {
      const lowItems = state.inventory.filter((i) => i.stock <= i.reorderLevel);
      const msg = [
        '*AURESTA OS — LOW INVENTORY ALERT*',
        'Hotel Auresta Kitchen & Bar Procurement',
        '--------------------------------',
        ...(lowItems.length > 0
          ? lowItems.map((i) => `• ${i.name}: ${i.stock} ${i.unit} (Threshold: ${i.reorderLevel} ${i.unit})`)
          : ['All tracked items are well-stocked.']),
      ].join('\n');
      openWhatsAppModal({
        title: 'Low Inventory Alert',
        recipientName: 'Reception & Procurement Desk',
        recipientPhone: state.whatsappConfig.receptionPhone,
        triggerType: 'Low Inventory Alert',
        message: msg,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#C8A24A]/20">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#C8A24A]">
            Live Server Sync &amp; WhatsApp Automation Engine
          </p>
          <h2 className="font-serif text-3xl text-[#F8F5F0] mt-1">
            Multi-Tab Real-Time Bus &amp; Instant Dispatch Rules
          </h2>
        </div>

        <button
          type="button"
          onClick={() => handlePreviewTrigger('daily_pnl')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C8A24A] text-[#0A0A0B] hover:bg-[#A88332] transition-colors text-xs font-semibold uppercase tracking-[0.14em]"
        >
          <Send className="w-3.5 h-3.5" />
          Dispatch Daily P&amp;L Digest
        </button>
      </div>

      {/* Live Sync Bus + Phone Config */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Server Sync Bus */}
        <div className="lg:col-span-5 bg-[#141416] border border-[#C8A24A]/25 p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <Radio className="w-4 h-4 text-emerald-400" />
              <h3 className="font-serif text-2xl text-[#F8F5F0]">Live Sync Engine</h3>
            </div>
            <span className="font-mono text-[11px] text-emerald-400 uppercase">
              {syncStatus === 'syncing' ? 'Syncing…' : 'Connected'}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-white/10">
              <span className="text-[#F8F5F0]/60">Sync Transport</span>
              <span className="font-mono text-[#F8F5F0]">BroadcastChannel + localStorage</span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/10">
              <span className="text-[#F8F5F0]/60">Active Terminals Detected</span>
              <span className="font-mono text-[#C8A24A] tabular-nums">
                {connectedTabsHint} Browser Tab{connectedTabsHint > 1 ? 's' : ''}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/10">
              <span className="text-[#F8F5F0]/60">Last State Commit</span>
              <span className="font-mono text-[#F8F5F0] tabular-nums">{state.lastSyncedAt}</span>
            </div>
          </div>

          <p className="text-xs text-[#F8F5F0]/60 leading-relaxed">
            Every booking made on the Guest Portal, KOT fired in POS, or folio payment recorded at
            Reception synchronizes instantaneously across open browser tabs without page reloads.
          </p>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={broadcastSyncPing}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A0A0B] border border-[#C8A24A]/45 text-[#C8A24A] hover:bg-[#C8A24A] hover:text-[#0A0A0B] transition-colors text-xs font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Test Cross-Tab Sync Ping
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]/75 hover:border-red-400 hover:text-red-300 transition-colors text-xs font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Seed Data
            </button>
          </div>
        </div>

        {/* Configurable Owner & Reception WhatsApp Numbers */}
        <form
          onSubmit={handleSaveNumbers}
          className="lg:col-span-7 bg-[#141416] border border-[#C8A24A]/25 p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <Settings2 className="w-4 h-4 text-[#C8A24A]" />
              <h3 className="font-serif text-2xl text-[#F8F5F0]">
                WhatsApp Gateway Endpoints
              </h3>
            </div>
            <span className="text-xs text-[#C8A24A]">Direct wa.me Dispatch Ready</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wa-owner-phone" className="block text-xs text-[#F8F5F0]/65 mb-1.5">
                Owner / Managing Director WhatsApp
              </label>
              <input
                id="wa-owner-phone"
                type="tel"
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-[#C8A24A]/25 text-sm font-mono text-[#F8F5F0] tabular-nums focus:outline-none focus:border-[#C8A24A]"
              />
              <p className="text-[11px] text-[#F8F5F0]/45 mt-1">
                Receives High-Value Banquet Leads &amp; Daily Closing P&amp;L.
              </p>
            </div>
            <div>
              <label htmlFor="wa-reception-phone" className="block text-xs text-[#F8F5F0]/65 mb-1.5">
                Front Desk / Reception WhatsApp
              </label>
              <input
                id="wa-reception-phone"
                type="tel"
                value={receptionPhone}
                onChange={(e) => setReceptionPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0B] border border-[#C8A24A]/25 text-sm font-mono text-[#F8F5F0] tabular-nums focus:outline-none focus:border-[#C8A24A]"
              />
              <p className="text-[11px] text-[#F8F5F0]/45 mt-1">
                Receives New Room Booking Alerts &amp; Low Inventory triggers.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#C8A24A] text-[#0A0A0B] hover:bg-[#A88332] transition-colors text-xs font-semibold uppercase tracking-[0.14em]"
            >
              Save Gateway Numbers
            </button>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
                <Check className="w-4 h-4" />
                Saved &amp; synced across terminals
              </span>
            )}
          </div>
        </form>
      </div>

      {/* 5 Toggleable Auto-Triggers */}
      <div className="bg-[#141416] border border-[#C8A24A]/20 p-6 space-y-4">
        <p className="text-xs uppercase tracking-[0.2em] text-[#C8A24A]">
          Automated WhatsApp Dispatch Rules
        </p>

        <div className="divide-y divide-white/10">
          {state.whatsappConfig.triggers.map((trigger) => (
            <div
              key={trigger.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <h4 className="text-sm font-medium text-[#F8F5F0]">{trigger.label}</h4>
                  <span className="text-[11px] text-[#F8F5F0]/45 uppercase tracking-wider">
                    Target: {trigger.recipient}
                  </span>
                </div>
                <p className="text-xs text-[#F8F5F0]/60">{trigger.description}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePreviewTrigger(trigger.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0A0A0B] border border-[#C8A24A]/35 text-xs text-[#C8A24A] hover:bg-[#C8A24A] hover:text-[#0A0A0B] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Preview &amp; Send
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={trigger.enabled}
                  aria-label={`Toggle ${trigger.label}`}
                  onClick={() => toggleWhatsAppTrigger(trigger.id)}
                  className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-wider border transition-colors whitespace-nowrap ${
                    trigger.enabled
                      ? 'bg-emerald-950/50 border-emerald-500/45 text-emerald-300'
                      : 'bg-[#0A0A0B] border-white/15 text-[#F8F5F0]/45'
                  }`}
                >
                  {trigger.enabled ? 'Active' : 'Paused'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dispatch Log */}
      <div className="bg-[#141416] border border-[#C8A24A]/20 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs uppercase tracking-[0.2em] text-[#C8A24A]">
            Recent WhatsApp Dispatch Audit Trail
          </p>
          <span className="font-mono text-xs text-[#F8F5F0]/50 tabular-nums">
            {state.whatsappConfig.logs.length} Dispatches
          </span>
        </div>

        <div className="divide-y divide-white/10">
          {state.whatsappConfig.logs.map((log) => (
            <div key={log.id} className="py-3 flex flex-wrap items-start justify-between gap-2 text-xs">
              <div>
                <p className="text-[#F8F5F0] font-medium">
                  {log.triggerType}{' '}
                  <span className="text-[#F8F5F0]/50 font-normal">
                    → {log.recipientName} ({log.recipientPhone})
                  </span>
                </p>
                <p className="text-[#F8F5F0]/55 mt-0.5">{log.preview}</p>
              </div>
              <span className="font-mono text-[#C8A24A] tabular-nums">{log.timestamp}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

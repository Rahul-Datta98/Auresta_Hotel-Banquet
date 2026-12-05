import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  AurestaState,
  BanquetEvent,
  BanquetEventType,
  BanquetLayoutId,
  BanquetSlot,
  BookingAddon,
  CartItem,
  CateringTierId,
  DecorTierId,
  FolioCharge,
  KOTStatus,
  KOTTicket,
  LiveEvent,
  PaymentMethod,
  RoomCategoryId,
  RoomStatus,
  WhatsAppDispatchLog,
} from '../types/hotel';
import { createInitialAurestaState, ROOM_CATEGORIES } from '../data/seedData';
import {
  BOOKING_ADDONS,
  calculateBanquetEstimate,
  calculateFnbOrderTotals,
  calculateNights,
  calculateRoomBookingTotals,
  generateBookingId,
  generateKotNumber,
  getRoomGstRate,
} from '../utils/hotelLogic';

const STORAGE_KEY = 'hotel_auresta_os_state_v1';
const CHANNEL_NAME = 'hotel_auresta_os_live_sync_v1';

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export interface WhatsAppPreviewPayload {
  title: string;
  recipientName: string;
  recipientPhone: string;
  triggerType: string;
  message: string;
}

export interface ConfirmBookingInput {
  categoryId: RoomCategoryId;
  guestName: string;
  phone: string;
  email: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  selectedAddons: BookingAddon['id'][];
  specialRequests?: string;
}

export interface ConfirmedBookingResult {
  bookingId: string;
  roomNumber: string;
  roomName: string;
  nights: number;
  grandTotal: number;
}

export interface CreateBanquetInput {
  clientName: string;
  phone: string;
  email?: string;
  eventType: BanquetEventType;
  layoutId: BanquetLayoutId;
  date: string;
  slot: BanquetSlot;
  guestCount: number;
  cateringTier: CateringTierId;
  decorTier: DecorTierId;
  advanceReceived?: number;
  status?: 'Confirmed' | 'Inquiry';
  notes?: string;
}

interface AurestaContextValue {
  state: AurestaState;
  syncStatus: 'connected' | 'syncing';
  connectedTabsHint: number;
  whatsappModal: WhatsAppPreviewPayload | null;
  openWhatsAppModal: (payload: WhatsAppPreviewPayload) => void;
  closeWhatsAppModal: () => void;
  recordWhatsAppDispatch: (payload: WhatsAppPreviewPayload) => void;
  createRoomBooking: (input: ConfirmBookingInput) => ConfirmedBookingResult | null;
  updateRoomStatus: (roomNumber: string, status: RoomStatus) => void;
  checkInRoom: (roomNumber: string) => void;
  postCustomRoomCharge: (roomNumber: string, description: string, amount: number, gstRate: number) => void;
  checkoutRoom: (roomNumber: string, paymentMethod: PaymentMethod) => void;
  fireKotOrder: (params: {
    targetType: 'table' | 'room';
    targetId: string;
    items: CartItem[];
    kitchenNote: string;
  }) => KOTTicket;
  advanceKotStatus: (kotId: string, nextStatus: KOTStatus) => void;
  settleKotOrder: (kotId: string, paymentMethod: PaymentMethod, targetRoomNumber?: string) => void;
  createBanquetEvent: (input: CreateBanquetInput) => BanquetEvent;
  recordBanquetPayment: (eventId: string, amount: number) => void;
  updateInventoryStock: (itemId: string, delta: number) => void;
  updateWhatsAppNumbers: (ownerPhone: string, receptionPhone: string) => void;
  toggleWhatsAppTrigger: (triggerId: AurestaState['whatsappConfig']['triggers'][number]['id']) => void;
  broadcastSyncPing: () => void;
  resetDemoData: () => void;
}

const AurestaContext = createContext<AurestaContextValue | null>(null);

function loadStateFromStorage(): AurestaState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAurestaState();
    const parsed = JSON.parse(raw) as AurestaState;
    if (!parsed || !Array.isArray(parsed.rooms) || parsed.rooms.length === 0) {
      return createInitialAurestaState();
    }
    return parsed;
  } catch {
    return createInitialAurestaState();
  }
}

export function AurestaProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AurestaState>(() => loadStateFromStorage());
  const [syncStatus, setSyncStatus] = useState<'connected' | 'syncing'>('connected');
  const [connectedTabsHint, setConnectedTabsHint] = useState<number>(1);
  const [whatsappModal, setWhatsappModal] = useState<WhatsAppPreviewPayload | null>(null);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const isRemoteUpdateRef = useRef(false);

  // Set up BroadcastChannel & localStorage cross-tab sync
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = channel;

      channel.onmessage = (event: MessageEvent) => {
        const data = event.data;
        if (!data || typeof data !== 'object') return;
        if (data.type === 'STATE_SYNC' && data.payload) {
          isRemoteUpdateRef.current = true;
          setState(data.payload as AurestaState);
          setSyncStatus('syncing');
          window.setTimeout(() => setSyncStatus('connected'), 450);
        } else if (data.type === 'PING') {
          channel.postMessage({ type: 'PONG' });
          setConnectedTabsHint((prev) => Math.max(2, prev));
        } else if (data.type === 'PONG') {
          setConnectedTabsHint((prev) => Math.max(2, prev));
        }
      };

      channel.postMessage({ type: 'PING' });

      return () => {
        channel.close();
        channelRef.current = null;
      };
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          isRemoteUpdateRef.current = true;
          setState(JSON.parse(e.newValue) as AurestaState);
        } catch {
          // ignore malformed storage update
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Persist & broadcast state changes
  const commitState = (updater: (prev: AurestaState) => AurestaState) => {
    setState((prev) => {
      const next = {
        ...updater(prev),
        lastSyncedAt: nowTimeLabel(),
      };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // storage quota fallback
      }
      if (!isRemoteUpdateRef.current) {
        setSyncStatus('syncing');
        channelRef.current?.postMessage({ type: 'STATE_SYNC', payload: next });
        window.setTimeout(() => setSyncStatus('connected'), 350);
      }
      isRemoteUpdateRef.current = false;
      return next;
    });
  };

  const pushEvent = (
    events: LiveEvent[],
    module: LiveEvent['module'],
    title: string,
    detail: string,
    amount?: number
  ): LiveEvent[] => {
    const entry: LiveEvent = {
      id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: nowTimeLabel(),
      module,
      title,
      detail,
      amount,
    };
    return [entry, ...events].slice(0, 30);
  };

  const openWhatsAppModal = (payload: WhatsAppPreviewPayload) => setWhatsappModal(payload);
  const closeWhatsAppModal = () => setWhatsappModal(null);

  const recordWhatsAppDispatch = (payload: WhatsAppPreviewPayload) => {
    commitState((prev) => {
      const log: WhatsAppDispatchLog = {
        id: `wl-${Date.now()}`,
        timestamp: nowTimeLabel(),
        recipientPhone: payload.recipientPhone,
        recipientName: payload.recipientName,
        triggerType: payload.triggerType,
        preview: payload.message.split('\n').slice(0, 3).join(' · '),
      };
      return {
        ...prev,
        whatsappConfig: {
          ...prev.whatsappConfig,
          logs: [log, ...prev.whatsappConfig.logs].slice(0, 20),
        },
        liveEvents: pushEvent(
          prev.liveEvents,
          'WhatsApp',
          `${payload.triggerType} Sent`,
          `Dispatched to ${payload.recipientName} (${payload.recipientPhone})`
        ),
      };
    });
  };

  const createRoomBooking = (input: ConfirmBookingInput): ConfirmedBookingResult | null => {
    const category = ROOM_CATEGORIES.find((c) => c.id === input.categoryId);
    if (!category) return null;

    const availableRoom = state.rooms.find(
      (r) => r.categoryId === input.categoryId && r.status === 'vacant_clean'
    );
    if (!availableRoom) return null;

    const nights = calculateNights(input.checkIn, input.checkOut);
    const calc = calculateRoomBookingTotals(category.tariff, nights, input.selectedAddons);
    const bookingId = generateBookingId(state.bookingSequence + 1);
    const roomGstRate = getRoomGstRate(category.tariff);
    const roomGstAmount = Math.round((calc.roomBase * roomGstRate) / 100);

    const charges: FolioCharge[] = [
      {
        id: `fc-${Date.now()}-room`,
        date: input.checkIn,
        description: `${category.name} Tariff (${nights} Night${nights > 1 ? 's' : ''})`,
        category: 'room',
        amount: calc.roomBase,
        gstRate: roomGstRate,
        gstAmount: roomGstAmount,
        total: calc.roomBase + roomGstAmount,
      },
    ];

    for (const addonId of input.selectedAddons) {
      const addon = BOOKING_ADDONS.find((a) => a.id === addonId);
      if (!addon) continue;
      const base = addon.perNight ? addon.price * nights : addon.price;
      const gst = Math.round((base * 5) / 100);
      charges.push({
        id: `fc-${Date.now()}-${addon.id}`,
        date: input.checkIn,
        description: addon.perNight ? `${addon.name} (${nights} Nights)` : addon.name,
        category: 'addon',
        amount: base,
        gstRate: 5,
        gstAmount: gst,
        total: base + gst,
      });
    }

    const advancePaid = Math.round(calc.grandTotal * 0.25);

    commitState((prev) => ({
      ...prev,
      bookingSequence: prev.bookingSequence + 1,
      rooms: prev.rooms.map((r) =>
        r.number === availableRoom.number
          ? {
              ...r,
              status: 'reserved',
              currentGuest: {
                bookingId,
                guestName: input.guestName.trim(),
                phone: input.phone.trim(),
                email: input.email.trim(),
                checkIn: input.checkIn,
                checkOut: input.checkOut,
                adults: input.adults,
                children: input.children,
                nights,
                nightlyRate: category.tariff,
                advancePaid,
                specialRequests: input.specialRequests?.trim(),
              },
              folioCharges: charges,
            }
          : r
      ),
      liveEvents: pushEvent(
        prev.liveEvents,
        'Booking',
        `New Booking ${bookingId}`,
        `${input.guestName.trim()} reserved ${category.name} (Room ${availableRoom.number})`,
        calc.grandTotal
      ),
    }));

    return {
      bookingId,
      roomNumber: availableRoom.number,
      roomName: category.name,
      nights,
      grandTotal: calc.grandTotal,
    };
  };

  const updateRoomStatus = (roomNumber: string, status: RoomStatus) => {
    commitState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.number === roomNumber
          ? {
              ...r,
              status,
              ...(status === 'vacant_clean' || status === 'housekeeping' || status === 'maintenance'
                ? { currentGuest: undefined, folioCharges: [] }
                : {}),
            }
          : r
      ),
      liveEvents: pushEvent(
        prev.liveEvents,
        'Front Desk',
        `Room ${roomNumber} Marked ${status.replace('_', ' ')}`,
        `Housekeeping & PMS status updated in real time`
      ),
    }));
  };

  const checkInRoom = (roomNumber: string) => {
    commitState((prev) => {
      const target = prev.rooms.find((r) => r.number === roomNumber);
      return {
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.number === roomNumber
            ? {
                ...r,
                status: 'occupied',
                currentGuest: r.currentGuest
                  ? { ...r.currentGuest, checkedInAt: `Today, ${nowTimeLabel()}` }
                  : undefined,
              }
            : r
        ),
        liveEvents: pushEvent(
          prev.liveEvents,
          'Front Desk',
          `Room ${roomNumber} Checked In`,
          `${target?.currentGuest?.guestName ?? 'Guest'} arrived and keys issued`
        ),
      };
    });
  };

  const postCustomRoomCharge = (
    roomNumber: string,
    description: string,
    amount: number,
    gstRate: number
  ) => {
    const gstAmount = Math.round((amount * gstRate) / 100);
    const total = amount + gstAmount;
    const charge: FolioCharge = {
      id: `fc-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      description,
      category: 'service',
      amount,
      gstRate,
      gstAmount,
      total,
    };

    commitState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.number === roomNumber ? { ...r, folioCharges: [...r.folioCharges, charge] } : r
      ),
      liveEvents: pushEvent(
        prev.liveEvents,
        'Front Desk',
        `Service Charge Posted · Room ${roomNumber}`,
        description,
        total
      ),
    }));
  };

  const checkoutRoom = (roomNumber: string, paymentMethod: PaymentMethod) => {
    commitState((prev) => {
      const target = prev.rooms.find((r) => r.number === roomNumber);
      const guestName = target?.currentGuest?.guestName ?? 'Guest';
      const totalAmt = target?.folioCharges.reduce((sum, c) => sum + c.total, 0) ?? 0;

      return {
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.number === roomNumber
            ? {
                ...r,
                status: 'housekeeping',
                currentGuest: undefined,
                folioCharges: [],
              }
            : r
        ),
        liveEvents: pushEvent(
          prev.liveEvents,
          'Front Desk',
          `Room ${roomNumber} Checked Out (${paymentMethod})`,
          `${guestName} settled folio · Room queued for Housekeeping`,
          totalAmt
        ),
      };
    });
  };

  const fireKotOrder = (params: {
    targetType: 'table' | 'room';
    targetId: string;
    items: CartItem[];
    kitchenNote: string;
  }): KOTTicket => {
    const calc = calculateFnbOrderTotals(params.items);
    const kotNumber = generateKotNumber(state.kotSequence + 1);

    let targetLabel = `Table ${params.targetId}`;
    if (params.targetType === 'room') {
      const room = state.rooms.find((r) => r.number === params.targetId);
      targetLabel = `Room ${params.targetId}${room?.currentGuest ? ` · ${room.currentGuest.guestName}` : ''}`;
    } else {
      const table = state.tables.find((t) => t.id === params.targetId);
      if (table) targetLabel = `Table ${table.label} · ${table.zone}`;
    }

    const newKot: KOTTicket = {
      id: `kot-${Date.now()}`,
      kotNumber,
      targetType: params.targetType,
      targetId: params.targetId,
      targetLabel,
      items: params.items,
      kitchenNote: params.kitchenNote.trim(),
      status: 'new',
      createdAt: Date.now(),
      subtotal: calc.subtotal,
      gstAmount: calc.gstAmount,
      total: calc.total,
      settled: false,
    };

    commitState((prev) => ({
      ...prev,
      kotSequence: prev.kotSequence + 1,
      kots: [newKot, ...prev.kots],
      tables:
        params.targetType === 'table'
          ? prev.tables.map((t) =>
              t.id === params.targetId
                ? { ...t, status: 'occupied', activeKotIds: [...t.activeKotIds, newKot.id] }
                : t
            )
          : prev.tables,
      liveEvents: pushEvent(
        prev.liveEvents,
        'POS / KDS',
        `${kotNumber} Fired to Kitchen`,
        `${targetLabel} · ${params.items.reduce((s, i) => s + i.quantity, 0)} items`,
        calc.total
      ),
    }));

    return newKot;
  };

  const advanceKotStatus = (kotId: string, nextStatus: KOTStatus) => {
    commitState((prev) => {
      const target = prev.kots.find((k) => k.id === kotId);
      return {
        ...prev,
        kots: prev.kots.map((k) => (k.id === kotId ? { ...k, status: nextStatus } : k)),
        liveEvents: pushEvent(
          prev.liveEvents,
          'POS / KDS',
          `${target?.kotNumber ?? 'KOT'} → ${nextStatus.toUpperCase()}`,
          `${target?.targetLabel ?? 'Kitchen ticket'} status updated on KDS`
        ),
      };
    });
  };

  const settleKotOrder = (
    kotId: string,
    paymentMethod: PaymentMethod,
    targetRoomNumber?: string
  ) => {
    commitState((prev) => {
      const kot = prev.kots.find((k) => k.id === kotId);
      if (!kot || kot.settled) return prev;

      const roomToPost =
        paymentMethod === 'Room Folio'
          ? targetRoomNumber || (kot.targetType === 'room' ? kot.targetId : undefined)
          : undefined;

      const updatedRooms = roomToPost
        ? prev.rooms.map((r) => {
            if (r.number !== roomToPost) return r;
            const summaryItems = kot.items.map((i) => `${i.quantity}× ${i.name}`).join(', ');
            const folioCharge: FolioCharge = {
              id: `fc-kot-${Date.now()}`,
              date: new Date().toISOString().slice(0, 10),
              description: `In-Room / Dining · ${kot.kotNumber} (${summaryItems})`,
              category: 'fnb',
              amount: kot.subtotal,
              gstRate: 5,
              gstAmount: kot.gstAmount,
              total: kot.total,
              kotId: kot.id,
            };
            return { ...r, folioCharges: [...r.folioCharges, folioCharge] };
          })
        : prev.rooms;

      const updatedKots = prev.kots.map((k) =>
        k.id === kotId ? { ...k, settled: true, status: 'served' as KOTStatus, paymentMethod } : k
      );

      const updatedTables =
        kot.targetType === 'table'
          ? prev.tables.map((t) => {
              if (t.id !== kot.targetId) return t;
              const remaining = t.activeKotIds.filter((id) => id !== kotId);
              return {
                ...t,
                activeKotIds: remaining,
                status: remaining.length === 0 ? ('available' as const) : t.status,
              };
            })
          : prev.tables;

      return {
        ...prev,
        rooms: updatedRooms,
        kots: updatedKots,
        tables: updatedTables,
        settledOrders: [
          {
            id: `so-${Date.now()}`,
            settledAt: nowTimeLabel(),
            targetLabel: kot.targetLabel,
            amount: kot.total,
            paymentMethod,
            postedToRoom: roomToPost,
          },
          ...prev.settledOrders,
        ],
        liveEvents: pushEvent(
          prev.liveEvents,
          'POS / KDS',
          roomToPost
            ? `${kot.kotNumber} Posted to Room ${roomToPost} Folio`
            : `${kot.kotNumber} Settled via ${paymentMethod}`,
          `${kot.targetLabel} · Auto-synced across AurestaOS`,
          kot.total
        ),
      };
    });
  };

  const createBanquetEvent = (input: CreateBanquetInput): BanquetEvent => {
    const est = calculateBanquetEstimate({
      eventType: input.eventType,
      slot: input.slot,
      guestCount: input.guestCount,
      cateringTier: input.cateringTier,
      decorTier: input.decorTier,
    });

    const newEvent: BanquetEvent = {
      id: `bnq-${Date.now()}`,
      referenceCode: `BNQ-2026-${305 + state.banquetEvents.length}`,
      clientName: input.clientName.trim(),
      phone: input.phone.trim(),
      email: input.email?.trim(),
      eventType: input.eventType,
      layoutId: input.layoutId,
      date: input.date,
      slot: input.slot,
      guestCount: input.guestCount,
      cateringTier: input.cateringTier,
      decorTier: input.decorTier,
      perPlateRate: est.perPlateRate,
      hallRental: est.hallRental,
      decorCost: est.decorCost,
      totalContractValue: est.grandTotal,
      advanceReceived: input.advanceReceived ?? 0,
      status: input.status ?? 'Inquiry',
      notes: input.notes?.trim(),
    };

    commitState((prev) => ({
      ...prev,
      banquetEvents: [newEvent, ...prev.banquetEvents].sort((a, b) => a.date.localeCompare(b.date)),
      liveEvents: pushEvent(
        prev.liveEvents,
        'Banquet',
        `${newEvent.status === 'Confirmed' ? 'Banquet Booked' : 'Banquet Lead'}: ${newEvent.referenceCode}`,
        `${newEvent.clientName} · ${newEvent.eventType} (${newEvent.date}, ${newEvent.slot})`,
        newEvent.totalContractValue
      ),
    }));

    return newEvent;
  };

  const recordBanquetPayment = (eventId: string, amount: number) => {
    commitState((prev) => {
      const target = prev.banquetEvents.find((e) => e.id === eventId);
      return {
        ...prev,
        banquetEvents: prev.banquetEvents.map((e) =>
          e.id === eventId
            ? {
                ...e,
                advanceReceived: Math.min(e.totalContractValue, e.advanceReceived + amount),
                status: 'Confirmed',
              }
            : e
        ),
        liveEvents: pushEvent(
          prev.liveEvents,
          'Banquet',
          `Banquet Payment Recorded · ${target?.referenceCode ?? ''}`,
          `${target?.clientName ?? 'Client'} payment credited`,
          amount
        ),
      };
    });
  };

  const updateInventoryStock = (itemId: string, delta: number) => {
    commitState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) =>
        item.id === itemId
          ? {
              ...item,
              stock: Math.max(0, Number((item.stock + delta).toFixed(1))),
              lastUpdated: nowTimeLabel(),
            }
          : item
      ),
    }));
  };

  const updateWhatsAppNumbers = (ownerPhone: string, receptionPhone: string) => {
    commitState((prev) => ({
      ...prev,
      whatsappConfig: {
        ...prev.whatsappConfig,
        ownerPhone,
        receptionPhone,
      },
      liveEvents: pushEvent(
        prev.liveEvents,
        'WhatsApp',
        'Gateway Numbers Updated',
        `Owner: ${ownerPhone} · Reception: ${receptionPhone}`
      ),
    }));
  };

  const toggleWhatsAppTrigger = (
    triggerId: AurestaState['whatsappConfig']['triggers'][number]['id']
  ) => {
    commitState((prev) => ({
      ...prev,
      whatsappConfig: {
        ...prev.whatsappConfig,
        triggers: prev.whatsappConfig.triggers.map((t) =>
          t.id === triggerId ? { ...t, enabled: !t.enabled } : t
        ),
      },
    }));
  };

  const broadcastSyncPing = () => {
    channelRef.current?.postMessage({ type: 'PING' });
    commitState((prev) => ({
      ...prev,
      liveEvents: pushEvent(
        prev.liveEvents,
        'Sync',
        'Live Server Heartbeat Broadcast',
        'Verified BroadcastChannel & localStorage persistence across active terminals'
      ),
    }));
  };

  const resetDemoData = () => {
    const fresh = createInitialAurestaState();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    setState(fresh);
    channelRef.current?.postMessage({ type: 'STATE_SYNC', payload: fresh });
  };

  return (
    <AurestaContext.Provider
      value={{
        state,
        syncStatus,
        connectedTabsHint,
        whatsappModal,
        openWhatsAppModal,
        closeWhatsAppModal,
        recordWhatsAppDispatch,
        createRoomBooking,
        updateRoomStatus,
        checkInRoom,
        postCustomRoomCharge,
        checkoutRoom,
        fireKotOrder,
        advanceKotStatus,
        settleKotOrder,
        createBanquetEvent,
        recordBanquetPayment,
        updateInventoryStock,
        updateWhatsAppNumbers,
        toggleWhatsAppTrigger,
        broadcastSyncPing,
        resetDemoData,
      }}
    >
      {children}
    </AurestaContext.Provider>
  );
}

export function useAurestaStore(): AurestaContextValue {
  const ctx = useContext(AurestaContext);
  if (!ctx) throw new Error('useAurestaStore must be used inside AurestaProvider');
  return ctx;
}

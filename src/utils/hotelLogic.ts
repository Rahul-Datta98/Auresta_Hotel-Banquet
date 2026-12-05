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
  Room,
  RoomCategoryId,
} from '../types/hotel';

export const BOOKING_ADDONS: BookingAddon[] = [
  {
    id: 'airport_transfer',
    name: 'Chauffeur Airport Transfer',
    description: 'Private sedan pickup from Maharaja Bir Bikram Airport (IXA)',
    price: 1200,
    perNight: false,
  },
  {
    id: 'breakfast_buffet',
    name: 'Royal Breakfast Buffet',
    description: 'Daily artisan breakfast spread for 2 at The Auresta Kitchen',
    price: 650,
    perNight: true,
  },
  {
    id: 'late_checkout',
    name: 'Guaranteed Late Checkout (4 PM)',
    description: 'Unrushed afternoon departure with complimentary high tea',
    price: 1500,
    perNight: false,
  },
];

export const BANQUET_LAYOUTS: Record<
  BanquetLayoutId,
  { id: BanquetLayoutId; name: string; capacity: number; dimensions: string; idealFor: string }
> = {
  theatre: {
    id: 'theatre',
    name: 'Theatre Style',
    capacity: 500,
    dimensions: '8,400 sq. ft. · Column-free',
    idealFor: 'Corporate Summits & Keynotes',
  },
  cluster: {
    id: 'cluster',
    name: 'Cluster Banquet',
    capacity: 350,
    dimensions: '8,400 sq. ft. · 35 Round Tables',
    idealFor: 'Royal Weddings & Seated Dinners',
  },
  floating: {
    id: 'floating',
    name: 'Reception Floating',
    capacity: 700,
    dimensions: '8,400 sq. ft. + Lawn Spillover',
    idealFor: 'Grand Receptions & Cocktail Galas',
  },
  boardroom: {
    id: 'boardroom',
    name: 'U-Shape Boardroom',
    capacity: 120,
    dimensions: 'Executive Acoustic Partition',
    idealFor: 'Diplomatic Meets & Conferences',
  },
};

export const CATERING_TIERS: Record<
  CateringTierId,
  { id: CateringTierId; name: string; perPlate: number; summary: string }
> = {
  royal_veg: {
    id: 'royal_veg',
    name: 'Royal Vegetarian Feast',
    perPlate: 1150,
    summary: '4 Starters · 7 Mains · Live Chaat · Artisan Mithai',
  },
  heritage_nonveg: {
    id: 'heritage_nonveg',
    name: 'Heritage Bengali & North Indian',
    perPlate: 1550,
    summary: '5 Starters · Bhetki, Kosha Mangsho & Tandoor · Dessert Bar',
  },
  maharaja_grand: {
    id: 'maharaja_grand',
    name: 'Maharaja Signature Gala',
    perPlate: 2100,
    summary: 'Live Tripuri Royal Counter · Global Mains · Mocktail Sommelier',
  },
};

export const DECOR_TIERS: Record<
  DecorTierId,
  { id: DecorTierId; name: string; price: number; summary: string }
> = {
  classic_floral: {
    id: 'classic_floral',
    name: 'Classic Ivory & Brass Floral',
    price: 35000,
    summary: 'Stage backdrop, warm chandelier dimming, table florals',
  },
  imperial_chandelier: {
    id: 'imperial_chandelier',
    name: 'Imperial Chandelier & Candlelight',
    price: 68000,
    summary: 'Candelabra centerpieces, acoustic lighting rig, entrance arches',
  },
  royal_mandap: {
    id: 'royal_mandap',
    name: 'Royal Wedding Mandap & Production',
    price: 125000,
    summary: 'Custom architectural mandap, fresh jasmine & marigold canopy, LED wall',
  },
};

export const HALL_RENTAL_BY_SLOT: Record<BanquetSlot, number> = {
  Morning: 65000,
  Evening: 85000,
  'Full Day': 135000,
};

/**
 * Formats an INR currency value using the authentic Indian numbering system (e.g. ₹1,24,500).
 */
export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  const isNegative = rounded < 0;
  const absVal = Math.abs(rounded);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(absVal);
  return `${isNegative ? '-' : ''}₹${formatted}`;
}

/**
 * Calculates number of nights between two YYYY-MM-DD dates (minimum 1).
 */
export function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 1;
  }
  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays);
}

/**
 * Indian Hotel GST slab:
 * - 12% GST for declared room tariff <= ₹7,500/night
 * - 18% GST for declared room tariff > ₹7,500/night
 */
export function getRoomGstRate(nightlyTariff: number): number {
  return nightlyTariff > 7500 ? 18 : 12;
}

export interface RoomBookingCalculation {
  nights: number;
  roomBase: number;
  addonsTotal: number;
  taxableSubtotal: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  totalGst: number;
  grandTotal: number;
}

export function calculateRoomBookingTotals(
  nightlyTariff: number,
  nights: number,
  selectedAddonIds: BookingAddon['id'][]
): RoomBookingCalculation {
  const safeNights = Math.max(1, nights);
  const roomBase = nightlyTariff * safeNights;
  const addonsTotal = selectedAddonIds.reduce((sum, id) => {
    const addon = BOOKING_ADDONS.find((a) => a.id === id);
    if (!addon) return sum;
    return sum + (addon.perNight ? addon.price * safeNights : addon.price);
  }, 0);

  const gstRate = getRoomGstRate(nightlyTariff);
  const roomGst = Math.round((roomBase * gstRate) / 100);
  // Add-ons taxed at 5% for F&B/standard hospitality services or 12% aligned with stay
  const addonsGst = Math.round((addonsTotal * 5) / 100);
  const totalGst = roomGst + addonsGst;
  const cgst = Math.round(totalGst / 2);
  const sgst = totalGst - cgst;
  const taxableSubtotal = roomBase + addonsTotal;

  return {
    nights: safeNights,
    roomBase,
    addonsTotal,
    taxableSubtotal,
    gstRate,
    cgst,
    sgst,
    totalGst,
    grandTotal: taxableSubtotal + totalGst,
  };
}

export interface FnbOrderCalculation {
  subtotal: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  gstAmount: number;
  total: number;
}

/**
 * Standard Indian Restaurant / In-Room Dining F&B GST is 5% (2.5% CGST + 2.5% SGST).
 */
export function calculateFnbOrderTotals(items: CartItem[]): FnbOrderCalculation {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const gstRate = 5;
  const gstAmount = Math.round((subtotal * gstRate) / 100);
  const cgst = Math.round(gstAmount / 2);
  const sgst = gstAmount - cgst;
  return {
    subtotal,
    gstRate,
    cgst,
    sgst,
    gstAmount,
    total: subtotal + gstAmount,
  };
}

export interface BanquetEstimate {
  hallRental: number;
  cateringCost: number;
  decorCost: number;
  subtotal: number;
  gstAmount: number;
  grandTotal: number;
  perPlateRate: number;
}

export function calculateBanquetEstimate(params: {
  eventType: BanquetEventType;
  slot: BanquetSlot;
  guestCount: number;
  cateringTier: CateringTierId;
  decorTier: DecorTierId;
}): BanquetEstimate {
  const safeGuests = Math.max(30, params.guestCount);
  const baseHall = HALL_RENTAL_BY_SLOT[params.slot];
  // Royal Wedding carries a grand staging surcharge for extended ballroom access
  const hallRental = params.eventType === 'Royal Wedding' ? baseHall + 20000 : baseHall;
  const perPlateRate = CATERING_TIERS[params.cateringTier].perPlate;
  const cateringCost = safeGuests * perPlateRate;
  const decorCost = DECOR_TIERS[params.decorTier].price;
  const subtotal = hallRental + cateringCost + decorCost;
  // 18% GST on hall & decor, 5% on catering
  const gstAmount = Math.round(((hallRental + decorCost) * 18) / 100 + (cateringCost * 5) / 100);

  return {
    hallRental,
    cateringCost,
    decorCost,
    subtotal,
    gstAmount,
    grandTotal: subtotal + gstAmount,
    perPlateRate,
  };
}

export function checkBanquetConflict(
  events: BanquetEvent[],
  date: string,
  slot: BanquetSlot
): BanquetEvent | undefined {
  return events.find((ev) => {
    if (ev.date !== date) return false;
    if (ev.slot === 'Full Day' || slot === 'Full Day') return true;
    return ev.slot === slot;
  });
}

export function generateBookingId(sequence: number): string {
  const num = 4800 + sequence;
  return `AUR-2026-${num}`;
}

export function generateKotNumber(sequence: number): string {
  return `KOT-${String(100 + sequence).padStart(4, '0')}`;
}

export function getAvailableCountByCategory(rooms: Room[], categoryId: RoomCategoryId): number {
  return rooms.filter((r) => r.categoryId === categoryId && r.status === 'vacant_clean').length;
}

export interface RoomFolioSummary {
  roomSubtotal: number;
  roomGst: number;
  fnbSubtotal: number;
  fnbGst: number;
  otherSubtotal: number;
  otherGst: number;
  totalBeforeTax: number;
  totalGst: number;
  grandTotal: number;
  advancePaid: number;
  pendingBalance: number;
}

export function calculateRoomFolioSummary(room: Room): RoomFolioSummary {
  let roomSubtotal = 0;
  let roomGst = 0;
  let fnbSubtotal = 0;
  let fnbGst = 0;
  let otherSubtotal = 0;
  let otherGst = 0;

  for (const charge of room.folioCharges) {
    if (charge.category === 'room') {
      roomSubtotal += charge.amount;
      roomGst += charge.gstAmount;
    } else if (charge.category === 'fnb') {
      fnbSubtotal += charge.amount;
      fnbGst += charge.gstAmount;
    } else {
      otherSubtotal += charge.amount;
      otherGst += charge.gstAmount;
    }
  }

  const totalBeforeTax = roomSubtotal + fnbSubtotal + otherSubtotal;
  const totalGst = roomGst + fnbGst + otherGst;
  const grandTotal = totalBeforeTax + totalGst;
  const advancePaid = room.currentGuest?.advancePaid ?? 0;
  const pendingBalance = Math.max(0, grandTotal - advancePaid);

  return {
    roomSubtotal,
    roomGst,
    fnbSubtotal,
    fnbGst,
    otherSubtotal,
    otherGst,
    totalBeforeTax,
    totalGst,
    grandTotal,
    advancePaid,
    pendingBalance,
  };
}

export interface DashboardKpis {
  roomRevenue: number;
  fnbRevenue: number;
  banquetRevenue: number;
  totalRevenue: number;
  occupiedCount: number;
  totalRooms: number;
  occupancyPct: number;
  activeTablesCount: number;
  totalTablesCount: number;
  pendingKotCount: number;
  banquetTodayCount: number;
}

export function calculateDashboardKpis(state: AurestaState, todayIso?: string): DashboardKpis {
  const roomRevenue = state.rooms.reduce((sum, room) => {
    const roomAndAddons = room.folioCharges
      .filter((c) => c.category !== 'fnb')
      .reduce((acc, c) => acc + c.total, 0);
    return sum + roomAndAddons;
  }, 0);

  const folioFnbRevenue = state.rooms.reduce((sum, room) => {
    return (
      sum +
      room.folioCharges
        .filter((c) => c.category === 'fnb')
        .reduce((acc, c) => acc + c.total, 0)
    );
  }, 0);

  const directSettledFnb = state.settledOrders
    .filter((o) => o.paymentMethod !== 'Room Folio')
    .reduce((sum, o) => sum + o.amount, 0);

  const fnbRevenue = folioFnbRevenue + directSettledFnb;

  const banquetRevenue = state.banquetEvents
    .filter((ev) => ev.status !== 'Inquiry')
    .reduce((sum, ev) => sum + ev.advanceReceived, 0);

  const totalRevenue = roomRevenue + fnbRevenue + banquetRevenue;
  const occupiedCount = state.rooms.filter(
    (r) => r.status === 'occupied' || r.status === 'reserved'
  ).length;
  const totalRooms = state.rooms.length;
  const occupancyPct = totalRooms > 0 ? Math.round((occupiedCount / totalRooms) * 100) : 0;

  const activeTablesCount = state.tables.filter((t) => t.status !== 'available').length;
  const pendingKotCount = state.kots.filter(
    (k) => k.status === 'new' || k.status === 'preparing'
  ).length;

  const refDate = todayIso ?? new Date().toISOString().slice(0, 10);
  const banquetTodayCount = state.banquetEvents.filter((ev) => ev.date === refDate).length;

  return {
    roomRevenue,
    fnbRevenue,
    banquetRevenue,
    totalRevenue,
    occupiedCount,
    totalRooms,
    occupancyPct,
    activeTablesCount,
    totalTablesCount: state.tables.length,
    pendingKotCount,
    banquetTodayCount,
  };
}

export function sanitizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits || '919862044500';
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleanPhone = sanitizePhoneForWhatsApp(phone);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function formatBookingWhatsAppMessage(params: {
  bookingId: string;
  guestName: string;
  roomName: string;
  roomNumber: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  grandTotal: number;
}): string {
  return [
    `*HOTEL AURESTA & BANQUET HALL*`,
    `R7FC+W57, Bardowali, Agartala, Tripura 799003`,
    `--------------------------------`,
    `*RESERVATION CONFIRMED*`,
    `Booking ID: *${params.bookingId}*`,
    `Guest: ${params.guestName}`,
    `Suite: ${params.roomName} (Room ${params.roomNumber})`,
    `Check-in: ${params.checkIn} (2:00 PM)`,
    `Check-out: ${params.checkOut} (11:00 AM)`,
    `Stay Duration: ${params.nights} Night${params.nights > 1 ? 's' : ''}`,
    `Total Tariff (Incl. GST): *${formatINR(params.grandTotal)}*`,
    `--------------------------------`,
    `Location Pin: https://maps.google.com/?q=23.824775,91.2704317`,
    `We look forward to welcoming you with timeless comfort and endless hospitality.`,
    `Concierge Desk: +91 98620 44500`,
  ].join('\n');
}

export function formatFolioWhatsAppMessage(room: Room, summary: RoomFolioSummary): string {
  const guest = room.currentGuest;
  return [
    `*HOTEL AURESTA — DIGITAL GST FOLIO*`,
    `Room ${room.number} | Ref: ${guest?.bookingId ?? 'WALK-IN'}`,
    `Guest: ${guest?.guestName ?? 'Valued Guest'}`,
    `--------------------------------`,
    `Room & Stay Charges: ${formatINR(summary.roomSubtotal + summary.otherSubtotal)}`,
    `Dining & In-Room Service: ${formatINR(summary.fnbSubtotal)}`,
    `Total GST (CGST + SGST): ${formatINR(summary.totalGst)}`,
    `*Grand Total: ${formatINR(summary.grandTotal)}*`,
    `Advance Paid: ${formatINR(summary.advancePaid)}`,
    `*Balance Payable: ${formatINR(summary.pendingBalance)}*`,
    `--------------------------------`,
    `GSTIN: 16AABCA9421K1Z8 | SAC: 996311`,
    `Thank you for staying at Hotel Auresta, Agartala.`,
  ].join('\n');
}

export function formatBanquetWhatsAppMessage(params: {
  clientName: string;
  eventType: string;
  date: string;
  slot: string;
  layoutName: string;
  guestCount: number;
  cateringName: string;
  decorName: string;
  grandTotal: number;
  referenceCode?: string;
  balanceDue?: number;
}): string {
  const lines = [
    `*THE GRAND BANQUET — HOTEL AURESTA*`,
    `R7FC+W57, Bardowali, Agartala, Tripura 799003`,
    `--------------------------------`,
    params.referenceCode ? `Event Ref: *${params.referenceCode}*` : `*BANQUET EVENT INQUIRY*`,
    `Host / Client: ${params.clientName}`,
    `Event: ${params.eventType}`,
    `Date & Slot: ${params.date} (${params.slot})`,
    `Layout: ${params.layoutName} · ${params.guestCount} Guests`,
    `Catering: ${params.cateringName}`,
    `Decor: ${params.decorName}`,
    `Estimated Contract (Incl. GST): *${formatINR(params.grandTotal)}*`,
  ];
  if (typeof params.balanceDue === 'number') {
    lines.push(`Balance Payable: *${formatINR(params.balanceDue)}*`);
  }
  lines.push(
    `--------------------------------`,
    `Location Pin: https://maps.google.com/?q=23.824775,91.2704317`,
    `Our Banquet Director will confirm your bespoke menu tasting shortly.`
  );
  return lines.join('\n');
}

export function formatDailyPnlWhatsAppMessage(kpis: DashboardKpis, dateLabel: string): string {
  return [
    `*AURESTA OS — DAILY CLOSING P&L*`,
    `Date: ${dateLabel} | Agartala Flagship`,
    `--------------------------------`,
    `Occupancy: *${kpis.occupancyPct}%* (${kpis.occupiedCount}/${kpis.totalRooms} Suites)`,
    `Room Tariff Revenue: ${formatINR(kpis.roomRevenue)}`,
    `Restaurant & IRD F&B: ${formatINR(kpis.fnbRevenue)}`,
    `Banquet Collections: ${formatINR(kpis.banquetRevenue)}`,
    `--------------------------------`,
    `*TOTAL GROSS REVENUE: ${formatINR(kpis.totalRevenue)}*`,
    `Active Dining Tables: ${kpis.activeTablesCount}/${kpis.totalTablesCount}`,
    `Pending Kitchen KOTs: ${kpis.pendingKotCount}`,
    `Auto-dispatched via AurestaOS Live Engine.`,
  ].join('\n');
}

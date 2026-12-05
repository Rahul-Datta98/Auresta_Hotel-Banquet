export type AppMode = 'guest' | 'os';

export type OSModule = 'dashboard' | 'rooms' | 'pos' | 'banquet' | 'whatsapp';

export type RoomCategoryId = 'deluxe-king' | 'executive-twin' | 'auresta-club' | 'royal-maharaja';

export type RoomStatus = 'vacant_clean' | 'occupied' | 'reserved' | 'housekeeping' | 'maintenance';

export interface RoomCategory {
  id: RoomCategoryId;
  name: string;
  tagline: string;
  tariff: number; // INR per night
  sizeSqFt: number;
  maxAdults: number;
  maxChildren: number;
  bedType: string;
  view: string;
  description: string;
  amenities: string[];
  images: string[];
  sacCode: string;
}

export interface FolioCharge {
  id: string;
  date: string;
  description: string;
  category: 'room' | 'fnb' | 'addon' | 'service';
  amount: number; // pre-tax base
  gstRate: number; // percentage e.g. 5, 12, 18
  gstAmount: number;
  total: number;
  kotId?: string;
}

export interface RoomBookingGuest {
  bookingId: string;
  guestName: string;
  phone: string;
  email: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  nights: number;
  nightlyRate: number;
  advancePaid: number;
  specialRequests?: string;
  checkedInAt?: string;
}

export interface Room {
  number: string;
  floor: number;
  categoryId: RoomCategoryId;
  status: RoomStatus;
  currentGuest?: RoomBookingGuest;
  folioCharges: FolioCharge[];
}

export interface BookingAddon {
  id: 'airport_transfer' | 'breakfast_buffet' | 'late_checkout';
  name: string;
  description: string;
  price: number;
  perNight: boolean;
}

export type MenuCategory = 'Starters' | 'Main Course' | 'Indian Breads' | 'Desserts' | 'Beverages';
export type CuisineType = 'North Indian' | 'Bengali & Tripuri Royal' | 'Continental' | 'Artisanal Beverages';

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  cuisine: CuisineType;
  price: number;
  isVeg: boolean;
  signature?: boolean;
  description: string;
  prepMinutes: number;
}

export interface CartItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  isVeg: boolean;
  notes?: string;
}

export type KOTStatus = 'new' | 'preparing' | 'ready' | 'served';
export type PaymentMethod = 'UPI' | 'Card' | 'Cash' | 'Split' | 'Room Folio';

export interface KOTTicket {
  id: string;
  kotNumber: string;
  targetType: 'table' | 'room';
  targetId: string; // e.g. 'T3' or '201'
  targetLabel: string; // e.g. 'Table T3' or 'Room 201 · Dr. Debbarma'
  items: CartItem[];
  kitchenNote: string;
  status: KOTStatus;
  createdAt: number; // epoch ms
  subtotal: number;
  gstAmount: number;
  total: number;
  settled: boolean;
  paymentMethod?: PaymentMethod;
}

export interface DiningTable {
  id: string;
  label: string;
  seats: number;
  zone: 'Main Dining' | 'Brass Lounge' | 'Courtyard';
  status: 'available' | 'occupied' | 'billed';
  activeKotIds: string[];
}

export type BanquetEventType =
  | 'Royal Wedding'
  | 'Corporate Conference'
  | 'Reception'
  | 'Private Gala';

export type BanquetLayoutId = 'theatre' | 'cluster' | 'floating' | 'boardroom';

export type BanquetSlot = 'Morning' | 'Evening' | 'Full Day';

export type CateringTierId = 'royal_veg' | 'heritage_nonveg' | 'maharaja_grand';
export type DecorTierId = 'classic_floral' | 'imperial_chandelier' | 'royal_mandap';

export interface BanquetEvent {
  id: string;
  referenceCode: string;
  clientName: string;
  phone: string;
  email?: string;
  eventType: BanquetEventType;
  layoutId: BanquetLayoutId;
  date: string; // YYYY-MM-DD
  slot: BanquetSlot;
  guestCount: number;
  cateringTier: CateringTierId;
  decorTier: DecorTierId;
  perPlateRate: number;
  hallRental: number;
  decorCost: number;
  totalContractValue: number;
  advanceReceived: number;
  status: 'Confirmed' | 'Inquiry' | 'Completed';
  notes?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  department: 'Kitchen' | 'Bar' | 'Housekeeping';
  stock: number;
  unit: string;
  reorderLevel: number;
  lastUpdated: string;
}

export interface WhatsAppTriggerConfig {
  id: 'new_booking' | 'digital_receipt' | 'banquet_lead' | 'low_inventory' | 'daily_pnl';
  label: string;
  description: string;
  enabled: boolean;
  recipient: 'guest' | 'owner' | 'reception';
}

export interface WhatsAppDispatchLog {
  id: string;
  timestamp: string;
  recipientPhone: string;
  recipientName: string;
  triggerType: string;
  preview: string;
}

export interface LiveEvent {
  id: string;
  timestamp: string;
  module: 'Booking' | 'Front Desk' | 'POS / KDS' | 'Banquet' | 'WhatsApp' | 'Sync';
  title: string;
  detail: string;
  amount?: number;
}

export interface SettledOrderRecord {
  id: string;
  settledAt: string;
  targetLabel: string;
  amount: number;
  paymentMethod: PaymentMethod;
  postedToRoom?: string;
}

export interface AurestaState {
  rooms: Room[];
  tables: DiningTable[];
  kots: KOTTicket[];
  settledOrders: SettledOrderRecord[];
  banquetEvents: BanquetEvent[];
  inventory: InventoryItem[];
  liveEvents: LiveEvent[];
  whatsappConfig: {
    ownerPhone: string;
    receptionPhone: string;
    triggers: WhatsAppTriggerConfig[];
    logs: WhatsAppDispatchLog[];
  };
  bookingSequence: number;
  kotSequence: number;
  lastSyncedAt: string;
}

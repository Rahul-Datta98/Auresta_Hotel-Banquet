import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatINR,
  calculateNights,
  getRoomGstRate,
  calculateRoomBookingTotals,
  calculateFnbOrderTotals,
  calculateBanquetEstimate,
  checkBanquetConflict,
  calculateRoomFolioSummary,
  buildWhatsAppUrl,
  generateBookingId,
} from './hotelLogic';
import type { BanquetEvent, Room } from '../types/hotel';

test('formatINR formats Indian currency lakhs and thousands properly', () => {
  assert.equal(formatINR(3499), '₹3,499');
  assert.equal(formatINR(124500), '₹1,24,500');
  assert.equal(formatINR(1542300), '₹15,42,300');
});

test('getRoomGstRate applies Indian GST slabs (12% <= 7500, 18% > 7500)', () => {
  assert.equal(getRoomGstRate(3499), 12);
  assert.equal(getRoomGstRate(7500), 12);
  assert.equal(getRoomGstRate(9500), 18);
});

test('calculateRoomBookingTotals computes room base, addons, CGST/SGST, and grand total', () => {
  // Deluxe King (3499/night * 2 nights = 6998, 12% GST = 840) + Airport Transfer (1200, 5% GST = 60)
  const res = calculateRoomBookingTotals(3499, 2, ['airport_transfer']);
  assert.equal(res.roomBase, 6998);
  assert.equal(res.addonsTotal, 1200);
  assert.equal(res.gstRate, 12);
  assert.equal(res.totalGst, 900);
  assert.equal(res.cgst + res.sgst, res.totalGst);
  assert.equal(res.grandTotal, 9098);

  // Royal Maharaja (9500/night * 1 night, 18% GST = 1710)
  const royal = calculateRoomBookingTotals(9500, 1, []);
  assert.equal(royal.gstRate, 18);
  assert.equal(royal.totalGst, 1710);
  assert.equal(royal.grandTotal, 11210);
});

test('calculateFnbOrderTotals calculates 5% GST split cleanly into CGST and SGST', () => {
  const res = calculateFnbOrderTotals([
    { menuItemId: 'm1', name: 'Kosha Mangsho', price: 680, quantity: 2, isVeg: false },
    { menuItemId: 'm2', name: 'Butter Garlic Naan', price: 140, quantity: 2, isVeg: true },
  ]);
  assert.equal(res.subtotal, 1640);
  assert.equal(res.gstRate, 5);
  assert.equal(res.gstAmount, 82);
  assert.equal(res.cgst, 41);
  assert.equal(res.sgst, 41);
  assert.equal(res.total, 1722);
});

test('calculateBanquetEstimate calculates hall, catering, decor and GST accurately', () => {
  const est = calculateBanquetEstimate({
    eventType: 'Royal Wedding',
    slot: 'Evening',
    guestCount: 300,
    cateringTier: 'heritage_nonveg',
    decorTier: 'royal_mandap',
  });
  // Evening hall (85000) + Wedding surcharge (20000) = 105000
  assert.equal(est.hallRental, 105000);
  assert.equal(est.cateringCost, 300 * 1550);
  assert.equal(est.decorCost, 125000);
  assert.equal(est.subtotal, 105000 + 465000 + 125000);
  assert.equal(est.grandTotal, est.subtotal + est.gstAmount);
});

test('checkBanquetConflict detects overlapping Full Day and same-slot bookings', () => {
  const existing: BanquetEvent[] = [
    {
      id: 'b1',
      referenceCode: 'BNQ-2026-101',
      clientName: 'Sengupta Family',
      phone: '9862011111',
      eventType: 'Royal Wedding',
      layoutId: 'cluster',
      date: '2026-12-12',
      slot: 'Evening',
      guestCount: 350,
      cateringTier: 'maharaja_grand',
      decorTier: 'royal_mandap',
      perPlateRate: 2100,
      hallRental: 105000,
      decorCost: 125000,
      totalContractValue: 1000000,
      advanceReceived: 350000,
      status: 'Confirmed',
    },
  ];
  assert.ok(checkBanquetConflict(existing, '2026-12-12', 'Evening'));
  assert.ok(checkBanquetConflict(existing, '2026-12-12', 'Full Day'));
  assert.equal(checkBanquetConflict(existing, '2026-12-12', 'Morning'), undefined);
  assert.equal(checkBanquetConflict(existing, '2026-12-15', 'Evening'), undefined);
});

test('calculateRoomFolioSummary aggregates room and posted F&B charges against advance', () => {
  const mockRoom: Room = {
    number: '201',
    floor: 2,
    categoryId: 'executive-twin',
    status: 'occupied',
    currentGuest: {
      bookingId: 'AUR-2026-4812',
      guestName: 'Dr. Anirban Debbarma',
      phone: '9862012345',
      email: 'anirban@example.com',
      checkIn: '2026-12-05',
      checkOut: '2026-12-07',
      adults: 2,
      children: 0,
      nights: 2,
      nightlyRate: 4899,
      advancePaid: 5000,
    },
    folioCharges: [
      {
        id: 'c1',
        date: '2026-12-05',
        description: 'Executive Twin Suite (2 Nights)',
        category: 'room',
        amount: 9798,
        gstRate: 12,
        gstAmount: 1176,
        total: 10974,
      },
      {
        id: 'c2',
        date: '2026-12-05',
        description: 'In-Room Dining KOT-0102',
        category: 'fnb',
        amount: 1200,
        gstRate: 5,
        gstAmount: 60,
        total: 1260,
      },
    ],
  };

  const folio = calculateRoomFolioSummary(mockRoom);
  assert.equal(folio.grandTotal, 12234);
  assert.equal(folio.advancePaid, 5000);
  assert.equal(folio.pendingBalance, 7234);
});

test('calculateNights, generateBookingId, and buildWhatsAppUrl work deterministically', () => {
  assert.equal(calculateNights('2026-12-05', '2026-12-08'), 3);
  assert.equal(calculateNights('2026-12-08', '2026-12-05'), 1);
  assert.equal(generateBookingId(21), 'AUR-2026-4821');
  const url = buildWhatsAppUrl('9862044500', 'Hello Auresta');
  assert.equal(url, 'https://wa.me/919862044500?text=Hello%20Auresta');
});

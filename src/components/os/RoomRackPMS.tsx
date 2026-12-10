import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRightLeft,
  BadgePercent,
  BedDouble,
  CalendarPlus,
  CheckCircle2,
  CreditCard,
  FileText,
  KeyRound,
  MessageCircle,
  Moon,
  PlusCircle,
  Printer,
  Sparkles,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react';
import {
  BookingSource,
  GuestVipTier,
  IdProofType,
  MealPlan,
  PaymentMethod,
  Room,
  RoomCategoryId,
  RoomStatus,
  Salutation,
  SplitPaymentEntry,
} from '../../types/hotel';
import { useAurestaStore } from '../../store/useAurestaStore';
import {
  advanceBusinessDate,
  calculateGstSplitByState,
  calculateNights,
  calculateRateWithMealPlan,
  calculateRoomFolioSummary,
  formatFolioWhatsAppMessage,
  formatINR,
  formatTaxInvoiceNumber,
  getRoomGstRate,
  MEAL_PLAN_INFO,
  numberToIndianWords,
  validateIndianGstin,
  validateIndianPhone,
  validateSplitPayment,
} from '../../utils/hotelLogic';
import { AurestaCrest } from '../AurestaLogo';
import {
  BILLING_ITEM_SPRING,
  BILLING_TAP_SPRING,
  SettlementReceiptBanner,
  SpringCountBadge,
  SpringCurrencyCounter,
} from '../ui/SpringCurrencyCounter';
import { NightAuditSummaryPanel } from './NightAuditSummaryPanel';

const STATUS_META: Record<
  RoomStatus,
  { label: string; border: string; bg: string; text: string }
> = {
  vacant_clean: {
    label: 'Vacant Clean',
    border: 'border-emerald-500/35',
    bg: 'bg-emerald-950/25',
    text: 'text-emerald-300',
  },
  occupied: {
    label: 'Occupied',
    border: 'border-[#C8A24A]/55',
    bg: 'bg-[#C8A24A]/12',
    text: 'text-[#E6C975]',
  },
  reserved: {
    label: 'Reserved',
    border: 'border-sky-400/40',
    bg: 'bg-sky-950/30',
    text: 'text-sky-300',
  },
  housekeeping: {
    label: 'Housekeeping / Dirty',
    border: 'border-amber-500/40',
    bg: 'bg-amber-950/25',
    text: 'text-amber-300',
  },
  maintenance: {
    label: 'Maintenance',
    border: 'border-red-500/40',
    bg: 'bg-red-950/25',
    text: 'text-red-300',
  },
};

const BOOKING_SOURCES: BookingSource[] = [
  'Direct Walk-In',
  'Hotel Website',
  'MakeMyTrip',
  'Booking.com',
  'Goibibo',
  'Agoda',
  'Expedia',
  'Corporate',
  'Travel Agent',
];

const ID_PROOF_TYPES: IdProofType[] = [
  'Aadhaar Card',
  'Passport',
  'Driving License',
  'Voter ID',
  'PAN Card',
];

const VIP_TIERS: GuestVipTier[] = ['Standard', 'Silver', 'Gold', 'Platinum VIP'];
const SALUTATIONS: Salutation[] = ['Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Prof.'];

export function RoomRackPMS() {
  const {
    state,
    activeOperator,
    createFrontDeskReservation,
    updateRoomStatus,
    checkInRoom,
    postCustomRoomCharge,
    recordRoomAdvance,
    transferRoom,
    extendRoomStay,
    applyRoomDiscount,
    settleRoomCheckout,
    openWhatsAppModal,
  } = useAurestaStore();

  const [pmsTab, setPmsTab] = useState<'rack' | 'night_audit'>('rack');
  const [statusFilter, setStatusFilter] = useState<'all' | RoomStatus>('all');
  const [selectedRoomNumber, setSelectedRoomNumber] = useState<string | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [checkoutMethod, setCheckoutMethod] = useState<PaymentMethod>('UPI');
  const [splitMode, setSplitMode] = useState(false);
  const [primaryTenderAmt, setPrimaryTenderAmt] = useState('');
  const [secondaryMethod, setSecondaryMethod] = useState<PaymentMethod>('Cash');
  const [secondaryTenderAmt, setSecondaryTenderAmt] = useState('');
  const [checkoutCorpId, setCheckoutCorpId] = useState('');
  const [checkoutRef, setCheckoutRef] = useState('');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [folioActionTab, setFolioActionTab] = useState<
    'charge' | 'advance' | 'extend' | 'transfer' | 'discount'
  >('charge');

  // Folio mini-forms
  const [serviceDesc, setServiceDesc] = useState('');
  const [serviceAmount, setServiceAmount] = useState('');
  const [serviceGst, setServiceGst] = useState(12);
  const [advanceAmt, setAdvanceAmt] = useState('');
  const [advanceMode, setAdvanceMode] = useState<PaymentMethod>('UPI');
  const [extendNights, setExtendNights] = useState(1);
  const [transferTargetRoom, setTransferTargetRoom] = useState('');
  const [discountAmt, setDiscountAmt] = useState('');
  const [discountReason, setDiscountReason] = useState('');
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [lastSettlement, setLastSettlement] = useState<{
    invoiceNo: string;
    roomNumber: string;
    guestName: string;
    amount: number;
    methodSummary: string;
  } | null>(null);

  // Express Walk-In / Front Desk Reservation Modal
  const [showNewResModal, setShowNewResModal] = useState(false);
  const vacantCleanRooms = useMemo(
    () => state.rooms.filter((r) => r.status === 'vacant_clean'),
    [state.rooms]
  );

  const [resMode, setResMode] = useState<'walkin' | 'reservation'>('walkin');
  const [resRoomNumber, setResRoomNumber] = useState<string>('');
  const [resBookingSource, setResBookingSource] = useState<BookingSource>('Direct Walk-In');
  const [resMealPlan, setResMealPlan] = useState<MealPlan>('CP');
  const [resCheckIn, setResCheckIn] = useState(state.businessDate);
  const [resCheckOut, setResCheckOut] = useState(advanceBusinessDate(state.businessDate, 2));
  const [resAdults, setResAdults] = useState(2);
  const [resChildren, setResChildren] = useState(0);
  const [resCustomRate, setResCustomRate] = useState('');
  const [resAdvancePaid, setResAdvancePaid] = useState('3000');
  const [resAdvanceMode, setResAdvanceMode] = useState<PaymentMethod>('UPI');
  const [resSalutation, setResSalutation] = useState<Salutation>('Mr.');
  const [resGuestName, setResGuestName] = useState('');
  const [resPhone, setResPhone] = useState('');
  const [resEmail, setResEmail] = useState('');
  const [resNationality, setResNationality] = useState('Indian');
  const [resIdType, setResIdType] = useState<IdProofType>('Aadhaar Card');
  const [resIdNumber, setResIdNumber] = useState('');
  const [resCompanyName, setResCompanyName] = useState('');
  const [resCompanyGstin, setResCompanyGstin] = useState('');
  const [resVipTier, setResVipTier] = useState<GuestVipTier>('Gold');
  const [resSpecialReq, setResSpecialReq] = useState('');
  const [resError, setResError] = useState<string | null>(null);

  const openWalkInModal = (preselectedRoom?: string) => {
    const firstVacant = preselectedRoom || vacantCleanRooms[0]?.number || '';
    setResRoomNumber(firstVacant);
    setResCheckIn(state.businessDate);
    setResCheckOut(advanceBusinessDate(state.businessDate, 2));
    setResCustomRate('');
    setResError(null);
    setShowNewResModal(true);
  };

  const selectedModalRoom = useMemo(
    () => state.rooms.find((r) => r.number === resRoomNumber) ?? vacantCleanRooms[0] ?? null,
    [state.rooms, resRoomNumber, vacantCleanRooms]
  );

  const modalRatePreview = useMemo(() => {
    if (!selectedModalRoom) return { nightly: 0, nights: 1, gstRate: 12, total: 0 };
    const cat = state.roomCategories.find((c) => c.id === selectedModalRoom.categoryId);
    const rp = state.ratePlans.find((r) => r.categoryId === selectedModalRoom.categoryId);
    const base = rp?.rackRate ?? cat?.tariff ?? 3499;
    const planRate = calculateRateWithMealPlan(base, resMealPlan, rp);
    const override = Number(resCustomRate);
    const nightly = Number.isFinite(override) && override > 0 ? override : planRate;
    const nights = calculateNights(resCheckIn, resCheckOut);
    const gstRate = getRoomGstRate(nightly, state.propertyConfig.roomGstThreshold);
    const subtotal = nightly * nights;
    const total = subtotal + Math.round((subtotal * gstRate) / 100);
    return { nightly, nights, gstRate, total };
  }, [
    selectedModalRoom,
    state.roomCategories,
    state.ratePlans,
    state.propertyConfig.roomGstThreshold,
    resMealPlan,
    resCustomRate,
    resCheckIn,
    resCheckOut,
  ]);

  const handleSubmitWalkIn = (e: React.FormEvent) => {
    e.preventDefault();
    setResError(null);
    if (!selectedModalRoom) {
      setResError('No Vacant Clean room available. Please clear a room in Housekeeping first.');
      return;
    }
    if (!resGuestName.trim() || !resPhone.trim() || !resIdNumber.trim()) {
      setResError('Please fill Guest Name, Mobile Phone, and Government KYC ID Number.');
      return;
    }
    if (!validateIndianPhone(resPhone)) {
      setResError('Enter a valid 10-digit Indian mobile number (e.g. 9862077123).');
      return;
    }
    if (resCheckOut <= resCheckIn) {
      setResError('Check-out date must be after Check-in date.');
      return;
    }
    if (resCompanyGstin.trim()) {
      const gstCheck = validateIndianGstin(resCompanyGstin);
      if (!gstCheck.valid) {
        setResError(`Corporate GSTIN error: ${gstCheck.error}`);
        return;
      }
    }
    const created = createFrontDeskReservation({
      mode: resMode,
      roomNumber: selectedModalRoom.number,
      categoryId: selectedModalRoom.categoryId as RoomCategoryId,
      bookingSource: resBookingSource,
      mealPlan: resMealPlan,
      checkIn: resCheckIn,
      checkOut: resCheckOut,
      adults: resAdults,
      children: resChildren,
      customNightlyRate: Number(resCustomRate) > 0 ? Number(resCustomRate) : undefined,
      advancePaid: Math.max(0, Number(resAdvancePaid) || 0),
      advanceMode: resAdvanceMode,
      salutation: resSalutation,
      guestName: resGuestName.trim(),
      phone: resPhone.trim(),
      email: resEmail.trim() || `guest@${state.propertyConfig.email.split('@')[1] || 'hotel.in'}`,
      nationality: resNationality,
      idProofType: resIdType,
      idProofNumber: resIdNumber.trim(),
      companyName: resCompanyName.trim(),
      companyGstin: resCompanyGstin.trim().toUpperCase(),
      vipTier: resVipTier,
      specialRequests: resSpecialReq.trim(),
    });
    if (created) {
      setShowNewResModal(false);
      setSelectedRoomNumber(created.roomNumber);
      setActionToast(
        `${resMode === 'walkin' ? 'Checked In' : 'Reserved'} ${created.bookingId} in Room ${created.roomNumber}`
      );
      setResGuestName('');
      setResPhone('');
      setResEmail('');
      setResIdNumber('');
      setResCompanyName('');
      setResCompanyGstin('');
      setResSpecialReq('');
    }
  };

  const selectedRoom: Room | null = useMemo(
    () => state.rooms.find((r) => r.number === selectedRoomNumber) ?? null,
    [state.rooms, selectedRoomNumber]
  );

  const selectedFolio = useMemo(
    () => (selectedRoom ? calculateRoomFolioSummary(selectedRoom) : null),
    [selectedRoom]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<RoomStatus, number> = {
      vacant_clean: 0,
      occupied: 0,
      reserved: 0,
      housekeeping: 0,
      maintenance: 0,
    };
    for (const r of state.rooms) counts[r.status] += 1;
    return counts;
  }, [state.rooms]);

  const floors = useMemo(
    () => Array.from(new Set(state.rooms.map((r) => r.floor))).sort((a, b) => a - b),
    [state.rooms]
  );

  const handleAddServiceCharge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom) return;
    const amt = Number(serviceAmount);
    if (!serviceDesc.trim() || !Number.isFinite(amt) || amt <= 0) return;
    postCustomRoomCharge(selectedRoom.number, serviceDesc.trim(), amt, serviceGst);
    setServiceDesc('');
    setServiceAmount('');
    setActionToast(`Posted ${formatINR(amt)} service charge to Room ${selectedRoom.number}`);
  };

  const handleRecordAdvance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom) return;
    const amt = Number(advanceAmt);
    if (!Number.isFinite(amt) || amt <= 0) return;
    recordRoomAdvance(selectedRoom.number, amt, advanceMode);
    setAdvanceAmt('');
    setActionToast(`Credited ${formatINR(amt)} advance via ${advanceMode}`);
  };

  const handleExtendStay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom) return;
    extendRoomStay(selectedRoom.number, extendNights);
    setActionToast(`Extended Room ${selectedRoom.number} stay by +${extendNights} night(s)`);
  };

  const handleRoomTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom || !transferTargetRoom) return;
    const ok = transferRoom(selectedRoom.number, transferTargetRoom);
    if (ok) {
      setSelectedRoomNumber(transferTargetRoom);
      setTransferTargetRoom('');
      setActionToast(`Transferred guest & full folio to Room ${transferTargetRoom}`);
    }
  };

  const handleApplyDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom) return;
    const amt = Number(discountAmt);
    if (!Number.isFinite(amt) || amt <= 0) return;
    applyRoomDiscount(selectedRoom.number, amt, discountReason || 'Front Office Courtesy');
    setDiscountAmt('');
    setDiscountReason('');
    setActionToast(`Applied ${formatINR(amt)} folio allowance`);
  };

  const handleSendWhatsAppFolio = () => {
    if (!selectedRoom || !selectedFolio) return;
    const msg = formatFolioWhatsAppMessage(selectedRoom, selectedFolio, state.propertyConfig);
    openWhatsAppModal({
      title: `Digital GST Bill · Room ${selectedRoom.number}`,
      recipientName: selectedRoom.currentGuest?.guestName ?? 'Guest',
      recipientPhone: selectedRoom.currentGuest?.phone ?? state.whatsappConfig.receptionPhone,
      triggerType: 'Guest Digital GST Receipt',
      message: msg,
    });
  };

  const openCheckoutInvoiceModal = () => {
    if (!selectedFolio) return;
    setSplitMode(false);
    setCheckoutMethod('UPI');
    setPrimaryTenderAmt(String(selectedFolio.pendingBalance));
    setSecondaryMethod('Cash');
    setSecondaryTenderAmt('0');
    setCheckoutCorpId(state.corporateAccounts[0]?.id ?? '');
    setCheckoutRef('');
    setCheckoutError(null);
    setShowInvoiceModal(true);
  };

  const handleConfirmCheckout = () => {
    if (!selectedRoom || !selectedFolio) return;
    setCheckoutError(null);

    let payments: SplitPaymentEntry[] = [];
    if (selectedFolio.pendingBalance > 0) {
      if (splitMode) {
        payments = [
          {
            method: checkoutMethod,
            amount: Math.max(0, Math.round(Number(primaryTenderAmt) || 0)),
            reference: checkoutRef.trim() || undefined,
            corporateAccountId:
              checkoutMethod === 'Corporate Credit' ? checkoutCorpId || undefined : undefined,
          },
          {
            method: secondaryMethod,
            amount: Math.max(0, Math.round(Number(secondaryTenderAmt) || 0)),
            corporateAccountId:
              secondaryMethod === 'Corporate Credit' ? checkoutCorpId || undefined : undefined,
          },
        ];
      } else {
        payments = [
          {
            method: checkoutMethod,
            amount: selectedFolio.pendingBalance,
            reference: checkoutRef.trim() || undefined,
            corporateAccountId:
              checkoutMethod === 'Corporate Credit' ? checkoutCorpId || undefined : undefined,
          },
        ];
      }

      const check = validateSplitPayment(payments, selectedFolio.pendingBalance);
      if (!check.valid) {
        setCheckoutError(check.error || 'Tender amounts must equal the payable balance.');
        return;
      }
    }

    const settledAmount = selectedFolio.pendingBalance > 0 ? selectedFolio.pendingBalance : selectedFolio.grandTotal;
    const settledGuest = selectedRoom.currentGuest?.guestName ?? 'Guest';
    const settledRoomNum = selectedRoom.number;
    const methodSummary =
      payments.length > 0
        ? payments.map((p) => `${p.method} (${formatINR(p.amount)})`).join(' + ')
        : 'Advance Covered';

    const issued = settleRoomCheckout(selectedRoom.number, payments);
    if (issued) {
      setShowInvoiceModal(false);
      setSelectedRoomNumber(null);
      setLastSettlement({
        invoiceNo: issued.invoiceNo,
        roomNumber: settledRoomNum,
        guestName: settledGuest,
        amount: settledAmount,
        methodSummary,
      });
      setActionToast(null);
    }
  };

  const previewInvoiceNo = formatTaxInvoiceNumber(
    state.propertyConfig.invoicePrefix,
    state.businessDate,
    state.invoiceSequence
  );

  const previewGstSplit = selectedFolio
    ? calculateGstSplitByState(
        selectedFolio.totalGst,
        state.propertyConfig.stateCode,
        selectedRoom?.currentGuest?.companyGstin
      )
    : { isInterState: false, cgst: 0, sgst: 0, igst: 0 };

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#C8A24A]/20">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#C8A24A]">
            Front Office PMS · Live Room Rack (101–404) · Business Date: {state.businessDate}
          </p>
          <h2 className="font-serif text-3xl text-[#F8F5F0] mt-1">
            Suite Allocation, Walk-In KYC &amp; Unified Folios
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 bg-[#141416] p-1 border border-[#C8A24A]/25">
            <button
              type="button"
              data-testid="pms-tab-rack"
              onClick={() => setPmsTab('rack')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                pmsTab === 'rack'
                  ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                  : 'text-[#F8F5F0]/75 hover:text-white'
              }`}
            >
              <BedDouble className="w-3.5 h-3.5" />
              Room Rack &amp; Folios
            </button>
            <button
              type="button"
              data-testid="pms-tab-night-audit"
              onClick={() => setPmsTab('night_audit')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                pmsTab === 'night_audit'
                  ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                  : 'text-[#F8F5F0]/75 hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Night Audit Summary
            </button>
          </div>

          <button
            type="button"
            data-testid="open-walkin-btn"
            onClick={() => openWalkInModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C8A24A] text-[#0A0A0B] hover:bg-[#E6CA7E] transition-colors text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" />
            New Walk-In / Reservation
          </button>
        </div>
      </div>

      {pmsTab === 'night_audit' ? (
        <NightAuditSummaryPanel
          contextModule="pms"
          onAuditCompleted={(msg) => setActionToast(msg)}
        />
      ) : (
        <>
          {/* Status Filter Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 text-xs border transition-colors whitespace-nowrap ${
              statusFilter === 'all'
                ? 'bg-[#C8A24A] text-[#0A0A0B] border-[#C8A24A] font-semibold'
                : 'bg-[#141416] text-[#F8F5F0]/75 border-[#C8A24A]/20 hover:border-[#C8A24A]/50'
            }`}
          >
            All ({state.rooms.length})
          </button>
          {(Object.keys(STATUS_META) as RoomStatus[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs border transition-colors whitespace-nowrap tabular-nums ${
                statusFilter === st
                  ? 'bg-[#C8A24A] text-[#0A0A0B] border-[#C8A24A] font-semibold'
                  : 'bg-[#141416] text-[#F8F5F0]/75 border-[#C8A24A]/20 hover:border-[#C8A24A]/50'
              }`}
            >
              {STATUS_META[st].label} ({statusCounts[st]})
            </button>
          ))}
        </div>

        {actionToast && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={BILLING_ITEM_SPRING}
            className="flex items-center gap-2 px-3 py-1.5 bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-300"
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{actionToast}</span>
            <button
              type="button"
              onClick={() => setActionToast(null)}
              aria-label="Dismiss message"
              className="ml-1 text-emerald-200/70 hover:text-white"
            >
              <X className="w-3 h-3" />
            </button>
          </motion.div>
        )}
      </div>

      {/* Spring-Animated Checkout Settlement Receipt Banner */}
      <SettlementReceiptBanner
        visible={lastSettlement !== null}
        testId="folio-settlement-banner"
        title={
          lastSettlement
            ? `Room ${lastSettlement.roomNumber} Checked Out & Folio Settled`
            : ''
        }
        reference={lastSettlement?.invoiceNo}
        subtitle={
          lastSettlement
            ? `${lastSettlement.guestName} · ${lastSettlement.methodSummary} · Queued for Housekeeping`
            : ''
        }
        amount={lastSettlement?.amount ?? 0}
        onDismiss={() => setLastSettlement(null)}
      />

      {/* Floor-by-Floor Room Grid */}
      <div className="space-y-6">
        {floors.map((floor) => {
          const floorRooms = state.rooms.filter(
            (r) => r.floor === floor && (statusFilter === 'all' || r.status === statusFilter)
          );
          if (floorRooms.length === 0) return null;
          const catInfo = state.roomCategories.find((c) => c.id === floorRooms[0].categoryId);
          const rp = state.ratePlans.find((r) => r.categoryId === floorRooms[0].categoryId);

          return (
            <div key={floor} className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#F8F5F0]/60">
                <span className="uppercase tracking-[0.18em] text-[#C8A24A]">
                  Floor 0{floor} · {catInfo?.name}
                </span>
                <span className="font-mono tabular-nums">
                  Live BAR Rack: {formatINR(rp?.rackRate ?? catInfo?.tariff ?? 0)}/night
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {floorRooms.map((room) => {
                  const meta = STATUS_META[room.status];
                  const folio = calculateRoomFolioSummary(room);
                  return (
                    <button
                      key={room.number}
                      type="button"
                      data-testid={`room-card-${room.number}`}
                      onClick={() => setSelectedRoomNumber(room.number)}
                      className={`text-left p-5 border transition-colors hover:border-[#C8A24A] ${meta.bg} ${meta.border}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-2xl font-semibold text-[#F8F5F0] tabular-nums">
                          {room.number}
                        </span>
                        <span className={`text-[11px] font-medium uppercase tracking-wider ${meta.text}`}>
                          {meta.label}
                        </span>
                      </div>

                      {room.currentGuest ? (
                        <div className="mt-4 pt-3 border-t border-white/10 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium text-[#F8F5F0] truncate">
                              {room.currentGuest.guestName}
                            </p>
                            {room.currentGuest.mealPlan && (
                              <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[#0A0A0B] border border-[#C8A24A]/30 text-[#E6CA7E] shrink-0">
                                {room.currentGuest.mealPlan}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-[#F8F5F0]/55 tabular-nums truncate">
                            {room.currentGuest.bookingSource ?? 'Direct'} · Out: {room.currentGuest.checkOut}
                          </p>
                          <div className="flex items-center justify-between pt-2 text-xs tabular-nums">
                            <span className="text-[#F8F5F0]/55">Pending Folio</span>
                            <SpringCurrencyCounter
                              value={folio.pendingBalance}
                              className="font-mono text-[#C8A24A] font-semibold"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 pt-3 border-t border-white/10 text-xs text-[#F8F5F0]/50">
                          {room.status === 'vacant_clean'
                            ? 'Ready for express walk-in or OTA booking'
                            : room.status === 'housekeeping'
                            ? 'Dirty turnover · click to inspect & release'
                            : 'Blocked for Engineering maintenance'}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
        </>
      )}

      {/* EXPRESS WALK-IN / ADVANCE RESERVATION MODAL (FULL IDS-NEXT FIELDS) */}
      {showNewResModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="walkin-modal-title"
        >
          <div className="w-full max-w-3xl bg-[#141416] text-[#F8F5F0] border border-[#C8A24A]/45 max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#0A0A0B] border-b border-[#C8A24A]/25">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#C8A24A]">
                  Front Office PMS · Guest Registration Card (GRC)
                </p>
                <h3 id="walkin-modal-title" className="font-serif text-2xl mt-0.5">
                  New Express Walk-In / Advance Reservation
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewResModal(false)}
                aria-label="Close registration modal"
                className="p-2 text-[#F8F5F0]/65 hover:text-[#F8F5F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitWalkIn} className="p-6 space-y-5 text-xs">
              {/* Mode Toggle */}
              <div className="grid grid-cols-2 gap-2 bg-[#0A0A0B] p-1 border border-[#C8A24A]/20">
                <button
                  type="button"
                  onClick={() => setResMode('walkin')}
                  className={`py-2.5 uppercase tracking-[0.16em] font-semibold transition-colors ${
                    resMode === 'walkin'
                      ? 'bg-[#C8A24A] text-[#0A0A0B]'
                      : 'text-[#F8F5F0]/70 hover:text-white'
                  }`}
                >
                  Express Walk-In (Instant Check-In)
                </button>
                <button
                  type="button"
                  onClick={() => setResMode('reservation')}
                  className={`py-2.5 uppercase tracking-[0.16em] font-semibold transition-colors ${
                    resMode === 'reservation'
                      ? 'bg-[#C8A24A] text-[#0A0A0B]'
                      : 'text-[#F8F5F0]/70 hover:text-white'
                  }`}
                >
                  Advance Reservation Hold
                </button>
              </div>

              {/* Stay, Room & Rate Plan */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#F8F5F0]/65 mb-1">Assign Vacant Room *</label>
                  <select
                    aria-label="Assign Vacant Room"
                    value={selectedModalRoom?.number ?? ''}
                    onChange={(e) => setResRoomNumber(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                  >
                    {vacantCleanRooms.map((r) => {
                      const c = state.roomCategories.find((cat) => cat.id === r.categoryId);
                      return (
                        <option key={r.number} value={r.number}>
                          Room {r.number} · {c?.name}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[#F8F5F0]/65 mb-1">Booking Source / Channel</label>
                  <select
                    aria-label="Booking Source"
                    value={resBookingSource}
                    onChange={(e) => setResBookingSource(e.target.value as BookingSource)}
                    className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                  >
                    {BOOKING_SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#F8F5F0]/65 mb-1">Meal Plan (Tariff Plan)</label>
                  <select
                    aria-label="Meal Plan"
                    value={resMealPlan}
                    onChange={(e) => setResMealPlan(e.target.value as MealPlan)}
                    className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                  >
                    {(Object.keys(MEAL_PLAN_INFO) as MealPlan[]).map((mp) => (
                      <option key={mp} value={mp}>
                        {MEAL_PLAN_INFO[mp].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#F8F5F0]/65 mb-1">Check-In Date</label>
                  <input
                    type="date"
                    aria-label="Check-In Date"
                    value={resCheckIn}
                    onChange={(e) => setResCheckIn(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                  />
                </div>

                <div>
                  <label className="block text-[#F8F5F0]/65 mb-1">Check-Out Date</label>
                  <input
                    type="date"
                    aria-label="Check-Out Date"
                    value={resCheckOut}
                    onChange={(e) => setResCheckOut(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[#F8F5F0]/65 mb-1">Adults</label>
                    <input
                      type="number"
                      min={1}
                      max={4}
                      aria-label="Adults"
                      value={resAdults}
                      onChange={(e) => setResAdults(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#F8F5F0]/65 mb-1">Children</label>
                    <input
                      type="number"
                      min={0}
                      max={3}
                      aria-label="Children"
                      value={resChildren}
                      onChange={(e) => setResChildren(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                    />
                  </div>
                </div>
              </div>

              {/* Guest KYC & Contact Details */}
              <div className="border-t border-white/10 pt-4 space-y-3">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#C8A24A]">
                  Guest KYC, Nationality &amp; Corporate GSTIN Details
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[#F8F5F0]/65 mb-1">Title</label>
                    <select
                      aria-label="Salutation"
                      value={resSalutation}
                      onChange={(e) => setResSalutation(e.target.value as Salutation)}
                      className="w-full px-2.5 py-2.5 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                    >
                      {SALUTATIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-[#F8F5F0]/65 mb-1">Guest Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Debapriya Majumdar"
                      aria-label="Guest Full Name"
                      value={resGuestName}
                      onChange={(e) => setResGuestName(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-[#F8F5F0]/65 mb-1">Mobile Phone *</label>
                    <input
                      type="tel"
                      required
                      placeholder="10-digit mobile number"
                      aria-label="Mobile Phone"
                      value={resPhone}
                      onChange={(e) => setResPhone(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[#F8F5F0]/65 mb-1">Email Address</label>
                    <input
                      type="email"
                      placeholder="guest@domain.com"
                      aria-label="Email Address"
                      value={resEmail}
                      onChange={(e) => setResEmail(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[#F8F5F0]/65 mb-1">Government ID Proof *</label>
                    <select
                      aria-label="Government ID Proof"
                      value={resIdType}
                      onChange={(e) => setResIdType(e.target.value as IdProofType)}
                      className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                    >
                      {ID_PROOF_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[#F8F5F0]/65 mb-1">ID Document Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. XXXX-XXXX-9102 / Passport No."
                      aria-label="ID Document Number"
                      value={resIdNumber}
                      onChange={(e) => setResIdNumber(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[#F8F5F0]/65 mb-1">Company Name (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. ONGC Tripura Asset"
                      aria-label="Company Name"
                      value={resCompanyName}
                      onChange={(e) => setResCompanyName(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[#F8F5F0]/65 mb-1">Corporate GSTIN (B2B Invoice)</label>
                    <input
                      type="text"
                      placeholder="e.g. 16AAACO1598A1Z1"
                      aria-label="Corporate GSTIN"
                      value={resCompanyGstin}
                      onChange={(e) => setResCompanyGstin(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono uppercase"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[#F8F5F0]/65 mb-1">Nationality</label>
                    <input
                      type="text"
                      aria-label="Nationality"
                      value={resNationality}
                      onChange={(e) => setResNationality(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[#F8F5F0]/65 mb-1">VIP Tier</label>
                    <select
                      aria-label="VIP Tier"
                      value={resVipTier}
                      onChange={(e) => setResVipTier(e.target.value as GuestVipTier)}
                      className="w-full px-2.5 py-2.5 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                    >
                      {VIP_TIERS.map((tier) => (
                        <option key={tier} value={tier}>
                          {tier}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Rate Override, Advance & Live Tariff Summary */}
              <div className="border-t border-white/10 pt-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-3">
                  <label className="block text-[#F8F5F0]/65 mb-1">
                    Custom Nightly Tariff ₹ (Opt.)
                  </label>
                  <input
                    type="number"
                    placeholder={`Auto: ${modalRatePreview.nightly}`}
                    aria-label="Custom Nightly Tariff"
                    value={resCustomRate}
                    onChange={(e) => setResCustomRate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[#F8F5F0]/65 mb-1">Advance Deposit ₹</label>
                  <input
                    type="number"
                    min={0}
                    aria-label="Advance Deposit"
                    value={resAdvancePaid}
                    onChange={(e) => setResAdvancePaid(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0] font-mono"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[#F8F5F0]/65 mb-1">Advance Mode</label>
                  <select
                    aria-label="Advance Mode"
                    value={resAdvanceMode}
                    onChange={(e) => setResAdvanceMode(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2.5 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
                <div className="sm:col-span-3 bg-[#0A0A0B] border border-[#C8A24A]/35 p-2.5 text-right tabular-nums">
                  <p className="text-[10px] text-[#F8F5F0]/55">
                    {modalRatePreview.nights}N × {formatINR(modalRatePreview.nightly)} +{' '}
                    {modalRatePreview.gstRate}% GST
                  </p>
                  <p className="font-mono text-base font-semibold text-[#C8A24A]">
                    {formatINR(modalRatePreview.total)}
                  </p>
                </div>

                <div className="sm:col-span-12">
                  <label className="block text-[#F8F5F0]/65 mb-1">
                    Special Guest Requests / Arrival Notes
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Early airport pickup, Jain breakfast, extra pillows..."
                    aria-label="Special Guest Requests"
                    value={resSpecialReq}
                    onChange={(e) => setResSpecialReq(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/25 text-[#F8F5F0]"
                  />
                </div>
              </div>

              {resError && (
                <p className="p-3 bg-red-950/50 border border-red-500/40 text-red-300">{resError}</p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowNewResModal(false)}
                  className="px-4 py-2.5 text-[#F8F5F0]/65 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="submit-walkin-btn"
                  className="px-6 py-2.5 bg-[#C8A24A] text-[#0A0A0B] font-semibold uppercase tracking-[0.14em] hover:bg-[#E6CA7E] transition-colors"
                >
                  {resMode === 'walkin'
                    ? `Complete Walk-In & Issue Key`
                    : `Confirm Reservation Hold`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UNIFIED GUEST FOLIO DRAWER */}
      {selectedRoom && selectedFolio && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="folio-drawer-title"
        >
          <div className="w-full max-w-2xl bg-[#141416] text-[#F8F5F0] h-full overflow-y-auto border-l border-[#C8A24A]/35 flex flex-col">
            {/* Drawer Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-5 bg-[#0A0A0B] border-b border-[#C8A24A]/25">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A24A]">
                  Unified Guest Folio · {STATUS_META[selectedRoom.status].label}
                </p>
                <h3 id="folio-drawer-title" className="font-serif text-2xl mt-0.5 tabular-nums">
                  Room {selectedRoom.number} ·{' '}
                  {state.roomCategories.find((c) => c.id === selectedRoom.categoryId)?.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoomNumber(null)}
                aria-label="Close guest folio"
                className="p-2 text-[#F8F5F0]/70 hover:text-[#F8F5F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              {/* Quick Room Status Actions */}
              <div className="flex flex-wrap gap-2">
                {selectedRoom.status === 'reserved' && (
                  <button
                    type="button"
                    onClick={() => checkInRoom(selectedRoom.number)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#A88332]"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    Check-In Guest
                  </button>
                )}

                {(selectedRoom.status === 'housekeeping' || selectedRoom.status === 'maintenance') && (
                  <button
                    type="button"
                    onClick={() => updateRoomStatus(selectedRoom.number, 'vacant_clean')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white text-xs font-semibold uppercase tracking-[0.14em] hover:bg-emerald-500"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Mark Vacant Clean
                  </button>
                )}

                {selectedRoom.status === 'vacant_clean' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRoomNumber(null);
                        openWalkInModal(selectedRoom.number);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#E6CA7E]"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Walk-In Check-In Here
                    </button>
                    <button
                      type="button"
                      onClick={() => updateRoomStatus(selectedRoom.number, 'housekeeping')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 border border-amber-500/40 text-amber-300 text-xs uppercase tracking-[0.14em] hover:bg-amber-950/40"
                    >
                      Flag Housekeeping
                    </button>
                    <button
                      type="button"
                      onClick={() => updateRoomStatus(selectedRoom.number, 'maintenance')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 border border-red-500/40 text-red-300 text-xs uppercase tracking-[0.14em] hover:bg-red-950/40"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      Put in Maintenance
                    </button>
                  </>
                )}
              </div>

              {selectedRoom.currentGuest ? (
                <>
                  {/* Rich Guest KYC & Stay Card */}
                  <div className="bg-[#0A0A0B] border border-[#C8A24A]/20 p-5 space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-[#F8F5F0]/50">Primary Guest</p>
                        <p className="text-sm font-medium text-[#F8F5F0] mt-0.5">
                          {selectedRoom.currentGuest.salutation ? `${selectedRoom.currentGuest.salutation} ` : ''}
                          {selectedRoom.currentGuest.guestName}
                        </p>
                        <p className="font-mono text-[#C8A24A] mt-0.5 tabular-nums">
                          {selectedRoom.currentGuest.phone}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#F8F5F0]/50">Reservation &amp; Source</p>
                        <p className="font-mono text-sm text-[#F8F5F0] mt-0.5">
                          {selectedRoom.currentGuest.bookingId}
                        </p>
                        <p className="text-[#F8F5F0]/60 mt-0.5 tabular-nums">
                          {selectedRoom.currentGuest.checkIn} → {selectedRoom.currentGuest.checkOut} (
                          {selectedRoom.currentGuest.nights}N)
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      <div>
                        <span className="text-[#F8F5F0]/45 block">Channel</span>
                        <span className="text-[#F8F5F0]">
                          {selectedRoom.currentGuest.bookingSource ?? 'Direct'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#F8F5F0]/45 block">Meal Plan</span>
                        <span className="text-[#E6CA7E] font-mono">
                          {selectedRoom.currentGuest.mealPlan ?? 'EP'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#F8F5F0]/45 block">KYC Proof</span>
                        <span className="text-[#F8F5F0] font-mono">
                          {selectedRoom.currentGuest.idProofNumber ?? 'Verified'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#F8F5F0]/45 block">VIP Tier</span>
                        <span className="text-[#E6CA7E]">
                          {selectedRoom.currentGuest.vipTier ?? 'Standard'}
                        </span>
                      </div>
                    </div>

                    {selectedRoom.currentGuest.companyGstin && (
                      <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
                        <span className="text-[#F8F5F0]/55">
                          Corporate: {selectedRoom.currentGuest.companyName}
                        </span>
                        <span className="font-mono text-emerald-300">
                          GSTIN: {selectedRoom.currentGuest.companyGstin}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Itemized Folio Ledger */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs uppercase tracking-[0.18em] text-[#C8A24A]">
                        Live Folio Ledger (Room + Auto-Synced F&amp;B)
                      </p>
                      <SpringCountBadge
                        count={selectedRoom.folioCharges.length}
                        suffix=" Line Items"
                        testId="folio-line-item-count"
                        className="font-mono text-[11px] text-[#F8F5F0]/55"
                      />
                    </div>

                    <div className="border border-[#C8A24A]/20 divide-y divide-[#C8A24A]/15 bg-[#0A0A0B] max-h-56 overflow-y-auto overflow-x-hidden">
                      <AnimatePresence initial={false}>
                        {selectedRoom.folioCharges.map((ch) => (
                          <motion.div
                            key={ch.id}
                            layout
                            initial={{ opacity: 0, y: -12, scale: 0.985 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, x: 16 }}
                            transition={BILLING_ITEM_SPRING}
                            className="p-3.5 flex items-start justify-between gap-3 text-xs"
                          >
                            <div>
                              <p className="text-[#F8F5F0] font-medium">{ch.description}</p>
                              <p className="text-[#F8F5F0]/50 mt-0.5 tabular-nums">
                                {ch.date} · {ch.category.toUpperCase()} · GST {ch.gstRate}% (
                                {formatINR(ch.gstAmount)})
                              </p>
                            </div>
                            <span
                              className={`font-mono text-sm tabular-nums shrink-0 ${
                                ch.total < 0 ? 'text-emerald-400' : 'text-[#F8F5F0]'
                              }`}
                            >
                              {formatINR(ch.total)}
                            </span>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Front Office Folio Operations Tabs */}
                  <div className="bg-[#0A0A0B] border border-[#C8A24A]/25 p-4 space-y-4">
                    <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-3">
                      {[
                        { id: 'charge', label: 'Post Charge', icon: PlusCircle },
                        { id: 'advance', label: 'Record Advance', icon: CreditCard },
                        { id: 'extend', label: 'Extend Stay', icon: CalendarPlus },
                        { id: 'transfer', label: 'Room Transfer', icon: ArrowRightLeft },
                        { id: 'discount', label: 'Allowance', icon: BadgePercent },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const active = folioActionTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() =>
                              setFolioActionTab(
                                tab.id as 'charge' | 'advance' | 'extend' | 'transfer' | 'discount'
                              )
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] border transition-colors ${
                              active
                                ? 'bg-[#C8A24A] text-[#0A0A0B] border-[#C8A24A] font-semibold'
                                : 'bg-[#141416] text-[#F8F5F0]/75 border-white/10 hover:border-[#C8A24A]/50'
                            }`}
                          >
                            <Icon className="w-3 h-3" />
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    {folioActionTab === 'charge' && (
                      <form onSubmit={handleAddServiceCharge} className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                          <input
                            type="text"
                            placeholder="Description (e.g. Express Silk Pressing, Minibar)"
                            aria-label="Service charge description"
                            value={serviceDesc}
                            onChange={(e) => setServiceDesc(e.target.value)}
                            className="sm:col-span-6 px-3 py-2 bg-[#141416] border border-[#C8A24A]/25 text-xs text-[#F8F5F0]"
                          />
                          <input
                            type="number"
                            placeholder="Amount ₹"
                            aria-label="Service charge amount in INR"
                            value={serviceAmount}
                            onChange={(e) => setServiceAmount(e.target.value)}
                            className="sm:col-span-3 px-3 py-2 bg-[#141416] border border-[#C8A24A]/25 text-xs text-[#F8F5F0]"
                          />
                          <select
                            aria-label="GST rate percentage"
                            value={serviceGst}
                            onChange={(e) => setServiceGst(Number(e.target.value))}
                            className="sm:col-span-3 px-2 py-2 bg-[#141416] border border-[#C8A24A]/25 text-xs text-[#F8F5F0]"
                          >
                            <option value={5}>5% GST</option>
                            <option value={12}>12% GST</option>
                            <option value={18}>18% GST</option>
                          </select>
                        </div>
                        <motion.button
                          type="submit"
                          data-testid="post-folio-charge-btn"
                          whileTap={BILLING_TAP_SPRING}
                          className="px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] bg-[#1F1D18] border border-[#C8A24A]/45 text-[#C8A24A] hover:bg-[#C8A24A] hover:text-[#0A0A0B]"
                        >
                          Post Charge to Room {selectedRoom.number}
                        </motion.button>
                      </form>
                    )}

                    {folioActionTab === 'advance' && (
                      <form onSubmit={handleRecordAdvance} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <input
                          type="number"
                          placeholder="Advance Amount ₹"
                          aria-label="Advance payment amount"
                          value={advanceAmt}
                          onChange={(e) => setAdvanceAmt(e.target.value)}
                          className="sm:col-span-5 px-3 py-2 bg-[#141416] border border-[#C8A24A]/25 text-xs text-[#F8F5F0] font-mono"
                        />
                        <select
                          aria-label="Advance payment mode"
                          value={advanceMode}
                          onChange={(e) => setAdvanceMode(e.target.value as PaymentMethod)}
                          className="sm:col-span-4 px-3 py-2 bg-[#141416] border border-[#C8A24A]/25 text-xs text-[#F8F5F0]"
                        >
                          <option value="UPI">UPI</option>
                          <option value="Card">Card</option>
                          <option value="Cash">Cash</option>
                          <option value="Bank Transfer">Bank Transfer</option>
                        </select>
                        <motion.button
                          type="submit"
                          data-testid="credit-folio-advance-btn"
                          whileTap={BILLING_TAP_SPRING}
                          className="sm:col-span-3 py-2 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold uppercase tracking-wider"
                        >
                          Credit Advance
                        </motion.button>
                      </form>
                    )}

                    {folioActionTab === 'extend' && (
                      <form onSubmit={handleExtendStay} className="flex flex-wrap items-center gap-3">
                        <select
                          aria-label="Extra nights to extend"
                          value={extendNights}
                          onChange={(e) => setExtendNights(Number(e.target.value))}
                          className="px-3 py-2 bg-[#141416] border border-[#C8A24A]/25 text-xs text-[#F8F5F0]"
                        >
                          <option value={1}>Extend +1 Night</option>
                          <option value={2}>Extend +2 Nights</option>
                          <option value={3}>Extend +3 Nights</option>
                        </select>
                        <button
                          type="submit"
                          className="px-4 py-2 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-wider hover:bg-[#E6CA7E]"
                        >
                          Confirm Stay Extension &amp; Post Tariff
                        </button>
                      </form>
                    )}

                    {folioActionTab === 'transfer' && (
                      <form onSubmit={handleRoomTransfer} className="flex flex-wrap items-center gap-3">
                        <select
                          aria-label="Target vacant clean room"
                          value={transferTargetRoom}
                          onChange={(e) => setTransferTargetRoom(e.target.value)}
                          className="flex-1 min-w-[200px] px-3 py-2 bg-[#141416] border border-[#C8A24A]/25 text-xs text-[#F8F5F0]"
                        >
                          <option value="">Select target Vacant Clean room...</option>
                          {vacantCleanRooms.map((r) => (
                            <option key={r.number} value={r.number}>
                              Room {r.number} ·{' '}
                              {state.roomCategories.find((c) => c.id === r.categoryId)?.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="submit"
                          disabled={!transferTargetRoom}
                          className="px-4 py-2 bg-[#C8A24A] disabled:opacity-40 text-[#0A0A0B] text-xs font-semibold uppercase tracking-wider"
                        >
                          Transfer Guest &amp; Folio
                        </button>
                      </form>
                    )}

                    {folioActionTab === 'discount' && (
                      <form onSubmit={handleApplyDiscount} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <input
                          type="number"
                          placeholder="Allowance ₹"
                          aria-label="Discount allowance amount"
                          value={discountAmt}
                          onChange={(e) => setDiscountAmt(e.target.value)}
                          className="sm:col-span-3 px-3 py-2 bg-[#141416] border border-[#C8A24A]/25 text-xs text-[#F8F5F0] font-mono"
                        />
                        <input
                          type="text"
                          placeholder="Reason (e.g. Corporate Loyalty Courtesy)"
                          aria-label="Discount reason"
                          value={discountReason}
                          onChange={(e) => setDiscountReason(e.target.value)}
                          className="sm:col-span-6 px-3 py-2 bg-[#141416] border border-[#C8A24A]/25 text-xs text-[#F8F5F0]"
                        />
                        <button
                          type="submit"
                          className="sm:col-span-3 py-2 bg-[#1F1D18] border border-[#C8A24A]/50 text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#0A0A0B] text-xs font-semibold uppercase tracking-wider"
                        >
                          Apply Credit
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Folio Summary with Spring-Physics Currency Counters */}
                  <div
                    data-testid="folio-summary-panel"
                    className="bg-[#0A0A0B] border border-[#C8A24A]/35 p-5 space-y-2 text-sm"
                  >
                    <div className="flex justify-between text-[#F8F5F0]/70">
                      <span>Room &amp; Enhancements (Pre-Tax)</span>
                      <SpringCurrencyCounter
                        value={selectedFolio.roomSubtotal + selectedFolio.otherSubtotal}
                        className="font-mono"
                      />
                    </div>
                    <div className="flex justify-between text-[#F8F5F0]/70">
                      <span>Restaurant &amp; In-Room Dining (Pre-Tax)</span>
                      <SpringCurrencyCounter
                        value={selectedFolio.fnbSubtotal}
                        className="font-mono"
                      />
                    </div>
                    <div className="flex justify-between text-xs text-[#F8F5F0]/55">
                      <span>Total Indian GST (CGST + SGST)</span>
                      <SpringCurrencyCounter
                        value={selectedFolio.totalGst}
                        className="font-mono"
                      />
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#C8A24A]/20 font-medium">
                      <span>Grand Total</span>
                      <SpringCurrencyCounter
                        value={selectedFolio.grandTotal}
                        testId="folio-grand-total"
                        className="font-mono"
                      />
                    </div>
                    <div className="flex justify-between text-xs text-emerald-400">
                      <span>Advance Paid</span>
                      <SpringCurrencyCounter
                        value={selectedFolio.advancePaid}
                        prefix="-"
                        testId="folio-advance-paid"
                        className="font-mono text-emerald-400"
                        highlightOnIncrease="text-emerald-300"
                        highlightOnDecrease="text-emerald-300"
                      />
                    </div>
                    <div className="flex items-baseline justify-between pt-3 border-t border-[#C8A24A]/30">
                      <span className="text-xs uppercase tracking-[0.16em] text-[#C8A24A]">
                        Pending Balance
                      </span>
                      <SpringCurrencyCounter
                        value={selectedFolio.pendingBalance}
                        showDelta
                        testId="folio-pending-balance"
                        className="font-serif text-3xl text-[#C8A24A]"
                      />
                    </div>
                  </div>

                  {/* Checkout & WhatsApp Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      data-testid="open-checkout-invoice-btn"
                      onClick={openCheckoutInvoiceModal}
                      className="inline-flex items-center justify-center gap-2 py-3.5 px-4 bg-[#C8A24A] text-[#0A0A0B] hover:bg-[#A88332] transition-colors text-xs font-semibold uppercase tracking-[0.14em]"
                    >
                      <FileText className="w-4 h-4" />
                      Checkout &amp; GST Invoice
                    </button>
                    <button
                      type="button"
                      onClick={handleSendWhatsAppFolio}
                      className="inline-flex items-center justify-center gap-2 py-3.5 px-4 border border-[#C8A24A]/45 text-[#F8F5F0] hover:bg-[#C8A24A]/15 transition-colors text-xs font-semibold uppercase tracking-[0.14em]"
                    >
                      <MessageCircle className="w-4 h-4 text-[#C8A24A]" />
                      Send Bill on WhatsApp
                    </button>
                  </div>
                </>
              ) : (
                <div className="p-8 border border-dashed border-[#C8A24A]/25 text-center space-y-3">
                  <CheckCircle2 className="w-7 h-7 text-[#C8A24A] mx-auto" />
                  <p className="font-serif text-xl text-[#F8F5F0]">No Active Guest Folio</p>
                  <p className="text-xs text-[#F8F5F0]/60">
                    Click &ldquo;Walk-In Check-In Here&rdquo; above or reserve this suite from the Guest Portal.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FORMAL STATUTORY INDIAN GST TAX INVOICE & SPLIT-TENDER SETTLEMENT MODAL */}
      {showInvoiceModal && selectedRoom && selectedFolio && selectedRoom.currentGuest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gst-invoice-title"
        >
          <div className="w-full max-w-3xl bg-[#F8F5F0] text-[#181715] border border-[#C8A24A] shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="p-6 sm:p-8 space-y-5">
              {/* Statutory Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#181715]/15 pb-5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#0A0A0B]">
                    <AurestaCrest className="w-7 h-10" />
                  </div>
                  <div>
                    <h3 id="gst-invoice-title" className="font-serif text-2xl font-semibold">
                      {state.propertyConfig.hotelName}
                    </h3>
                    <p className="text-[11px] font-medium text-[#181715]/80">
                      {state.propertyConfig.legalName}
                    </p>
                    <p className="text-[11px] text-[#66625B]">
                      {state.propertyConfig.address}, {state.propertyConfig.city},{' '}
                      {state.propertyConfig.state} {state.propertyConfig.pinCode}
                    </p>
                    <p className="text-[11px] font-mono text-[#181715]/80 mt-0.5">
                      GSTIN: {state.propertyConfig.gstin} · FSSAI: {state.propertyConfig.fssaiNo}
                    </p>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <p className="uppercase tracking-[0.18em] text-[#A88332] font-semibold">
                    Tax Invoice (Original)
                  </p>
                  <p data-testid="tax-invoice-number" className="font-mono font-semibold mt-1">
                    {previewInvoiceNo}
                  </p>
                  <p className="text-[#66625B] mt-0.5">
                    Date: {state.businessDate} · State: {state.propertyConfig.stateCode} (
                    {state.propertyConfig.state})
                  </p>
                  <p className="text-[11px] text-[#66625B]">
                    Supply: {previewGstSplit.isInterState ? 'Inter-State (IGST)' : 'Intra-State (CGST + SGST)'}
                  </p>
                </div>
              </div>

              {/* Guest & Stay Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#EFEAE0] p-4">
                <div>
                  <p className="text-[#66625B] uppercase text-[10px] tracking-wider">Billed To</p>
                  <p className="text-sm font-semibold mt-0.5">{selectedRoom.currentGuest.guestName}</p>
                  <p className="mt-0.5">Phone: {selectedRoom.currentGuest.phone}</p>
                  {selectedRoom.currentGuest.idProofNumber && (
                    <p className="text-[11px] text-[#66625B]">
                      KYC: {selectedRoom.currentGuest.idProofType} ({selectedRoom.currentGuest.idProofNumber})
                    </p>
                  )}
                  {selectedRoom.currentGuest.companyName && (
                    <p className="mt-0.5 font-medium">{selectedRoom.currentGuest.companyName}</p>
                  )}
                  {selectedRoom.currentGuest.companyGstin && (
                    <p className="font-mono text-[11px] mt-0.5 font-semibold">
                      Buyer GSTIN: {selectedRoom.currentGuest.companyGstin}
                    </p>
                  )}
                </div>
                <div className="sm:text-right tabular-nums">
                  <p className="text-[#66625B]">
                    Room {selectedRoom.number} · Plan: {selectedRoom.currentGuest.mealPlan ?? 'EP'}
                  </p>
                  <p className="mt-0.5">
                    Booking Ref: <span className="font-mono">{selectedRoom.currentGuest.bookingId}</span>
                  </p>
                  <p className="mt-0.5">
                    Stay: {selectedRoom.currentGuest.checkIn} to {selectedRoom.currentGuest.checkOut}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px]">
                    SAC: {state.propertyConfig.sacRoom} (Rooms) / {state.propertyConfig.sacRestaurant} (F&amp;B)
                  </p>
                </div>
              </div>

              {/* Line Items Table */}
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#181715]/20 text-left text-[#66625B]">
                    <th className="py-2 font-medium">Particulars</th>
                    <th className="py-2 font-medium text-right">Taxable ₹</th>
                    <th className="py-2 font-medium text-right">GST</th>
                    <th className="py-2 font-medium text-right">Total ₹</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#181715]/10 tabular-nums">
                  {selectedRoom.folioCharges.map((ch) => (
                    <tr key={ch.id}>
                      <td className="py-2.5 pr-2">{ch.description}</td>
                      <td className="py-2.5 text-right font-mono">{formatINR(ch.amount)}</td>
                      <td className="py-2.5 text-right font-mono">
                        {ch.gstRate}% ({formatINR(ch.gstAmount)})
                      </td>
                      <td className="py-2.5 text-right font-mono font-medium">
                        {formatINR(ch.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Tax Breakdown & Amount in Indian Words */}
              <div className="border-t border-[#181715]/20 pt-4 space-y-1.5 text-xs tabular-nums">
                {previewGstSplit.isInterState ? (
                  <div className="flex justify-between">
                    <span className="text-[#66625B]">IGST (Inter-State B2B Supply)</span>
                    <span className="font-mono">{formatINR(previewGstSplit.igst)}</span>
                  </div>
                ) : (
                  <div className="flex justify-between">
                    <span className="text-[#66625B]">CGST (50%) + SGST (50%)</span>
                    <span className="font-mono">
                      {formatINR(previewGstSplit.cgst)} + {formatINR(previewGstSplit.sgst)} ={' '}
                      {formatINR(selectedFolio.totalGst)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between font-medium">
                  <span>Invoice Grand Total</span>
                  <SpringCurrencyCounter
                    value={selectedFolio.grandTotal}
                    className="font-mono"
                    highlightOnIncrease="text-[#8E6A1F]"
                    highlightOnDecrease="text-emerald-700"
                  />
                </div>
                <div className="flex justify-between">
                  <span className="text-[#66625B]">Advance Credited</span>
                  <SpringCurrencyCounter
                    value={selectedFolio.advancePaid}
                    prefix="-"
                    className="font-mono"
                    highlightOnIncrease="text-emerald-700"
                    highlightOnDecrease="text-emerald-700"
                  />
                </div>
                <div className="flex justify-between text-base font-semibold pt-2 border-t border-[#181715]/15">
                  <span>Net Balance Due</span>
                  <SpringCurrencyCounter
                    value={selectedFolio.pendingBalance}
                    showDelta
                    className="font-mono"
                    highlightOnIncrease="text-[#8E6A1F]"
                    highlightOnDecrease="text-emerald-700"
                  />
                </div>
                <p className="text-[11px] italic text-[#4A463F] pt-1">
                  Amount in Words: <strong className="not-italic">{numberToIndianWords(selectedFolio.grandTotal)}</strong>
                </p>
              </div>

              {/* Bank & UPI Remittance Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-[#EFEAE0]/70 border border-[#181715]/10 text-[11px]">
                <div>
                  <p className="uppercase tracking-wider text-[#66625B] text-[10px]">
                    Bank &amp; UPI Remittance
                  </p>
                  <p className="font-medium mt-0.5">
                    {state.propertyConfig.bankName} · A/C {state.propertyConfig.bankAccountNo}
                  </p>
                  <p className="font-mono">
                    IFSC: {state.propertyConfig.bankIfsc} · UPI: {state.propertyConfig.upiId}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="uppercase tracking-wider text-[#66625B] text-[10px]">
                    Authorized Signatory
                  </p>
                  <p className="font-medium mt-0.5">{activeOperator.fullName}</p>
                  <p className="text-[#66625B]">{activeOperator.role}</p>
                </div>
              </div>

              {/* Split-Tender / Bill-to-Company Settlement Engine */}
              {selectedFolio.pendingBalance > 0 && (
                <div className="pt-4 border-t border-[#181715]/15 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#181715]">
                      Settlement Mode ({formatINR(selectedFolio.pendingBalance)} Payable)
                    </span>
                    <button
                      type="button"
                      data-testid="toggle-split-tender-btn"
                      onClick={() => {
                        setSplitMode((prev) => {
                          const next = !prev;
                          if (next) {
                            const half = Math.floor(selectedFolio.pendingBalance / 2);
                            setPrimaryTenderAmt(String(half));
                            setSecondaryTenderAmt(String(selectedFolio.pendingBalance - half));
                          } else {
                            setPrimaryTenderAmt(String(selectedFolio.pendingBalance));
                            setSecondaryTenderAmt('0');
                          }
                          setCheckoutError(null);
                          return next;
                        });
                      }}
                      className="px-2.5 py-1 text-[11px] font-medium border border-[#181715]/30 bg-white hover:bg-[#EFEAE0]"
                    >
                      {splitMode ? 'Switch to Single Payment' : '+ Split Tender (2 Modes)'}
                    </button>
                  </div>

                  {checkoutError && (
                    <div
                      role="alert"
                      className="p-2.5 bg-rose-100 border border-rose-400 text-rose-900 text-xs"
                    >
                      {checkoutError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs">
                    <div className={splitMode ? 'sm:col-span-4' : 'sm:col-span-5'}>
                      <label className="block text-[10px] uppercase text-[#66625B] mb-1">
                        {splitMode ? 'Tender 1 Mode' : 'Payment Mode'}
                      </label>
                      <select
                        aria-label="Primary payment mode"
                        value={checkoutMethod}
                        onChange={(e) => setCheckoutMethod(e.target.value as PaymentMethod)}
                        className="w-full px-2.5 py-2 bg-white border border-[#181715]/25"
                      >
                        {(
                          ['UPI', 'Card', 'Cash', 'Bank Transfer', 'Corporate Credit'] as PaymentMethod[]
                        ).map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    {splitMode && (
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] uppercase text-[#66625B] mb-1">
                          Amount 1 ₹
                        </label>
                        <input
                          type="number"
                          aria-label="Primary tender amount"
                          value={primaryTenderAmt}
                          onChange={(e) => setPrimaryTenderAmt(e.target.value)}
                          className="w-full px-2.5 py-2 bg-white border border-[#181715]/25 font-mono"
                        />
                      </div>
                    )}
                    {splitMode && (
                      <>
                        <div className="sm:col-span-4">
                          <label className="block text-[10px] uppercase text-[#66625B] mb-1">
                            Tender 2 Mode
                          </label>
                          <select
                            aria-label="Secondary payment mode"
                            value={secondaryMethod}
                            onChange={(e) => setSecondaryMethod(e.target.value as PaymentMethod)}
                            className="w-full px-2.5 py-2 bg-white border border-[#181715]/25"
                          >
                            {(
                              ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Corporate Credit'] as PaymentMethod[]
                            ).map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] uppercase text-[#66625B] mb-1">
                            Amount 2 ₹
                          </label>
                          <input
                            type="number"
                            aria-label="Secondary tender amount"
                            value={secondaryTenderAmt}
                            onChange={(e) => setSecondaryTenderAmt(e.target.value)}
                            className="w-full px-2.5 py-2 bg-white border border-[#181715]/25 font-mono"
                          />
                        </div>
                      </>
                    )}
                    {!splitMode && (
                      <div className="sm:col-span-7">
                        <label className="block text-[10px] uppercase text-[#66625B] mb-1">
                          UTR / Approval Code (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. UPI-43409281 / Card Auth #8821"
                          value={checkoutRef}
                          onChange={(e) => setCheckoutRef(e.target.value)}
                          className="w-full px-2.5 py-2 bg-white border border-[#181715]/25 font-mono"
                        />
                      </div>
                    )}
                  </div>

                  {(checkoutMethod === 'Corporate Credit' ||
                    (splitMode && secondaryMethod === 'Corporate Credit')) && (
                    <div className="text-xs">
                      <label className="block text-[10px] uppercase text-[#66625B] mb-1">
                        Bill-to-Company Corporate Account (Auto-posts to Corporate AR)
                      </label>
                      <select
                        aria-label="Corporate billing account"
                        value={checkoutCorpId}
                        onChange={(e) => setCheckoutCorpId(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-[#181715]/30"
                      >
                        <option value="">Select Corporate / TA Account...</option>
                        {state.corporateAccounts.map((corp) => (
                          <option key={corp.id} value={corp.id}>
                            {corp.companyName} · GSTIN {corp.gstin} (Limit {formatINR(corp.creditLimit)})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              <div className="pt-4 border-t border-[#181715]/15 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase tracking-wider border border-[#181715]/30 hover:bg-[#EFEAE0]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Invoice
                </button>
                <button
                  type="button"
                  data-testid="confirm-checkout-btn"
                  onClick={handleConfirmCheckout}
                  className="px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] bg-[#0A0A0B] text-[#F8F5F0] hover:bg-[#C8A24A] hover:text-[#0A0A0B] transition-colors"
                >
                  Settle &amp; Checkout Room {selectedRoom.number}
                </button>
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(false)}
                  className="px-3 py-2.5 text-xs text-[#66625B] hover:text-[#181715]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

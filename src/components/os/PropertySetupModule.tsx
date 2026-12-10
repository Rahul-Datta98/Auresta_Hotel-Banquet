import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BedDouble,
  Building2,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudOff,
  Database,
  Download,
  Globe,
  HardDrive,
  KeyRound,
  Laptop,
  Lock,
  LogIn,
  LogOut,
  MonitorDown,
  Plus,
  RefreshCw,
  Rocket,
  RotateCcw,
  Server,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { FIREBASE_SERVER_INFO } from '../../lib/firebase';
import { buildWindowsDesktopLauncherBat, formatBytesCompact } from '../../lib/localDb';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useAurestaStore } from '../../store/useAurestaStore';
import { CuisineType, MenuCategory, RoomCategoryId, StaffRole } from '../../types/hotel';
import {
  formatINR,
  INDIAN_GST_STATES,
  ROLE_MODULE_ACCESS,
  validateIndianGstin,
  validateIndianPhone,
} from '../../utils/hotelLogic';

type SetupTab = 'property' | 'inventory' | 'menu' | 'staff' | 'deploy';

const MENU_CATEGORIES: MenuCategory[] = [
  'Starters',
  'Main Course',
  'Indian Breads',
  'Desserts',
  'Beverages',
];

const CUISINE_TYPES: CuisineType[] = [
  'Bengali & Tripuri Royal',
  'North Indian',
  'Continental',
  'Artisanal Beverages',
];

const STAFF_ROLES: StaffRole[] = [
  'GM / Owner',
  'Front Office',
  'POS Captain',
  'Housekeeping',
  'Night Auditor',
];

export function PropertySetupModule() {
  const {
    state,
    activeOperator,
    cloudUser,
    cloudSyncState,
    cloudError,
    localDbStats,
    localCheckpoints,
    createLocalCheckpoint,
    restoreLocalCheckpoint,
    removeLocalCheckpoint,
    lockPersistentStorage,
    signInCloud,
    signOutCloud,
    syncNowToCloud,
    pullFromCloud,
    updatePropertyConfig,
    addRoomToInventory,
    removeRoomFromInventory,
    updateRoomCategoryTariff,
    addMenuItem,
    updateMenuItemPrice,
    removeMenuItem,
    addDiningTable,
    removeDiningTable,
    addStaffMember,
    toggleStaffMemberActive,
    setActiveOperator,
    importPropertyBackup,
    initializeBlankHotel,
    resetDemoData,
  } = useAurestaStore();

  const { isInstallable, isInstalled, swReady, install: installPwa } = usePWAInstall();
  const [checkpointLabel, setCheckpointLabel] = useState('');
  const [tab, setTab] = useState<SetupTab>('property');
  const [toast, setToast] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Property Config Form State
  const [hotelName, setHotelName] = useState(state.propertyConfig.hotelName);
  const [brandSubtitle, setBrandSubtitle] = useState(state.propertyConfig.brandSubtitle);
  const [legalName, setLegalName] = useState(state.propertyConfig.legalName);
  const [address, setAddress] = useState(state.propertyConfig.address);
  const [city, setCity] = useState(state.propertyConfig.city);
  const [stateCode, setStateCode] = useState(state.propertyConfig.stateCode);
  const [pinCode, setPinCode] = useState(state.propertyConfig.pinCode);
  const [phone, setPhone] = useState(state.propertyConfig.phone);
  const [email, setEmail] = useState(state.propertyConfig.email);
  const [gstin, setGstin] = useState(state.propertyConfig.gstin);
  const [fssaiNo, setFssaiNo] = useState(state.propertyConfig.fssaiNo);
  const [invoicePrefix, setInvoicePrefix] = useState(state.propertyConfig.invoicePrefix);
  const [sacRoom, setSacRoom] = useState(state.propertyConfig.sacRoom);
  const [sacRestaurant, setSacRestaurant] = useState(state.propertyConfig.sacRestaurant);
  const [sacBanquet, setSacBanquet] = useState(state.propertyConfig.sacBanquet);
  const [roomGstThreshold, setRoomGstThreshold] = useState(
    String(state.propertyConfig.roomGstThreshold)
  );
  const [fnbGstRate, setFnbGstRate] = useState(String(state.propertyConfig.fnbGstRate));
  const [checkInTime, setCheckInTime] = useState(state.propertyConfig.checkInTime);
  const [checkOutTime, setCheckOutTime] = useState(state.propertyConfig.checkOutTime);
  const [bankName, setBankName] = useState(state.propertyConfig.bankName);
  const [bankAccountNo, setBankAccountNo] = useState(state.propertyConfig.bankAccountNo);
  const [bankIfsc, setBankIfsc] = useState(state.propertyConfig.bankIfsc);
  const [upiId, setUpiId] = useState(state.propertyConfig.upiId);

  // Room Master Add Form
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newRoomFloor, setNewRoomFloor] = useState('1');
  const [newRoomCat, setNewRoomCat] = useState<RoomCategoryId>('deluxe-king');
  const [roomError, setRoomError] = useState<string | null>(null);

  // Menu & Dining Tables Master Forms
  const [dishName, setDishName] = useState('');
  const [dishCategory, setDishCategory] = useState<MenuCategory>('Main Course');
  const [dishCuisine, setDishCuisine] = useState<CuisineType>('North Indian');
  const [dishPrice, setDishPrice] = useState('450');
  const [dishPrepMins, setDishPrepMins] = useState('18');
  const [dishIsVeg, setDishIsVeg] = useState(true);
  const [dishDesc, setDishDesc] = useState('');
  const [menuError, setMenuError] = useState<string | null>(null);
  const [menuFilter, setMenuFilter] = useState('');
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  const [newTableCode, setNewTableCode] = useState('');
  const [newTableSeats, setNewTableSeats] = useState('4');
  const [newTableZone, setNewTableZone] = useState('Main Dining');
  const [tableError, setTableError] = useState<string | null>(null);
  const [pullingCloud, setPullingCloud] = useState(false);

  // Staff Add Form
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('Front Office');
  const [staffDept, setStaffDept] = useState('Reception & Reservations');
  const [staffError, setStaffError] = useState<string | null>(null);

  // New Client Hotel Onboarding Form
  const [clientName, setClientName] = useState('');
  const [clientLegal, setClientLegal] = useState('');
  const [clientCity, setClientCity] = useState('');
  const [clientStateCode, setClientStateCode] = useState('27');
  const [clientGstin, setClientGstin] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientError, setClientError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4500);
  };

  const stateOptions = useMemo(
    () =>
      Object.entries(INDIAN_GST_STATES).sort((a, b) => a[1].localeCompare(b[1])),
    []
  );

  const handleSaveProperty = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (hotelName.trim().length < 2) {
      setFormError('Hotel Display Name must be at least 2 characters.');
      return;
    }
    if (legalName.trim().length < 2) {
      setFormError('Legal Entity Name is required for Indian GST Tax Invoices.');
      return;
    }
    const gstCheck = validateIndianGstin(gstin);
    if (!gstCheck.valid) {
      setFormError(gstCheck.error || 'Invalid GSTIN.');
      return;
    }
    if (gstCheck.stateCode !== stateCode) {
      setFormError(
        `GSTIN state prefix (${gstCheck.stateCode} - ${gstCheck.stateName}) must match selected Property State (${stateCode} - ${INDIAN_GST_STATES[stateCode]}).`
      );
      return;
    }
    if (!/^[0-9]{6}$/.test(pinCode.trim())) {
      setFormError('Indian PIN Code must be exactly 6 numeric digits.');
      return;
    }
    if (!validateIndianPhone(phone)) {
      setFormError('Enter a valid 10-digit Indian contact phone number.');
      return;
    }
    const thresholdNum = Number(roomGstThreshold);
    const fnbRateNum = Number(fnbGstRate);
    if (Number.isNaN(thresholdNum) || thresholdNum < 0) {
      setFormError('Room GST threshold must be a valid positive INR value.');
      return;
    }

    updatePropertyConfig({
      hotelName: hotelName.trim(),
      brandSubtitle: brandSubtitle.trim(),
      legalName: legalName.trim(),
      address: address.trim(),
      city: city.trim(),
      stateCode,
      state: INDIAN_GST_STATES[stateCode] ?? state.propertyConfig.state,
      pinCode: pinCode.trim(),
      phone: phone.trim(),
      email: email.trim(),
      gstin: gstCheck.normalized,
      fssaiNo: fssaiNo.trim(),
      invoicePrefix: invoicePrefix.trim().toUpperCase() || 'INV',
      sacRoom: sacRoom.trim() || '996311',
      sacRestaurant: sacRestaurant.trim() || '996332',
      sacBanquet: sacBanquet.trim() || '996334',
      roomGstThreshold: Math.round(thresholdNum),
      fnbGstRate: Math.max(0, Math.min(28, Number.isNaN(fnbRateNum) ? 5 : fnbRateNum)),
      checkInTime: checkInTime.trim() || '2:00 PM',
      checkOutTime: checkOutTime.trim() || '11:00 AM',
      bankName: bankName.trim(),
      bankAccountNo: bankAccountNo.trim(),
      bankIfsc: bankIfsc.trim().toUpperCase(),
      upiId: upiId.trim(),
    });
    notify(
      `Property profile saved for ${hotelName.trim()} (${gstCheck.normalized}). All invoices, BEOs, and headers updated.`
    );
  };

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    setRoomError(null);
    const res = addRoomToInventory(newRoomNumber, Number(newRoomFloor) || 1, newRoomCat);
    if (!res.ok) {
      setRoomError(res.error || 'Unable to add room.');
      return;
    }
    notify(`Room ${newRoomNumber.trim().toUpperCase()} added to live PMS & Housekeeping inventory.`);
    setNewRoomNumber('');
  };

  const handleRemoveRoom = (roomNumber: string) => {
    setRoomError(null);
    const res = removeRoomFromInventory(roomNumber);
    if (!res.ok) {
      setRoomError(res.error || 'Cannot remove room.');
      return;
    }
    notify(`Room ${roomNumber} retired from property inventory.`);
  };

  const filteredMenuItems = useMemo(() => {
    const q = menuFilter.trim().toLowerCase();
    if (!q) return state.menuItems;
    return state.menuItems.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.cuisine.toLowerCase().includes(q)
    );
  }, [state.menuItems, menuFilter]);

  const handleAddDish = (e: React.FormEvent) => {
    e.preventDefault();
    setMenuError(null);
    const priceNum = Number(dishPrice);
    const prepNum = Number(dishPrepMins) || 15;
    const res = addMenuItem({
      name: dishName.trim(),
      category: dishCategory,
      cuisine: dishCuisine,
      price: priceNum,
      isVeg: dishIsVeg,
      prepMinutes: Math.max(5, Math.min(90, prepNum)),
      description:
        dishDesc.trim() || `${dishCuisine} ${dishCategory.toLowerCase()} crafted fresh to order.`,
    });
    if (!res.ok) {
      setMenuError(res.error || 'Unable to add dish.');
      return;
    }
    notify(`Added "${dishName.trim()}" (${formatINR(priceNum)}) live to POS & Guest Menu.`);
    setDishName('');
    setDishDesc('');
  };

  const handleApplyDishPrice = (itemId: string, itemName: string) => {
    const raw = priceDrafts[itemId];
    if (raw === undefined) return;
    const parsed = Number(raw);
    if (Number.isNaN(parsed) || parsed < 10) return;
    updateMenuItemPrice(itemId, Math.round(parsed));
    setPriceDrafts((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
    notify(`Updated "${itemName}" price to ${formatINR(Math.round(parsed))}.`);
  };

  const handleAddTable = (e: React.FormEvent) => {
    e.preventDefault();
    setTableError(null);
    const res = addDiningTable(newTableCode, Number(newTableSeats) || 4, newTableZone);
    if (!res.ok) {
      setTableError(res.error || 'Unable to add table.');
      return;
    }
    notify(`Dining Table ${newTableCode.trim().toUpperCase()} added to POS floor plan.`);
    setNewTableCode('');
  };

  const handleRemoveTable = (tableId: string, label: string) => {
    setTableError(null);
    const res = removeDiningTable(tableId);
    if (!res.ok) {
      setTableError(res.error || 'Cannot remove table.');
      return;
    }
    notify(`Dining Table ${label} removed from floor plan.`);
  };

  const handlePullFromCloud = async () => {
    setPullingCloud(true);
    try {
      const res = await pullFromCloud();
      notify(res.message);
    } finally {
      setPullingCloud(false);
    }
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    setStaffError(null);
    if (staffName.trim().length < 2 || !staffEmail.includes('@')) {
      setStaffError('Provide a valid staff full name and email address.');
      return;
    }
    addStaffMember({
      fullName: staffName.trim(),
      email: staffEmail.trim().toLowerCase(),
      role: staffRole,
      department: staffDept.trim() || staffRole,
      active: true,
    });
    notify(`Staff account created for ${staffName.trim()} (${staffRole}).`);
    setStaffName('');
    setStaffEmail('');
  };

  const handleExportBackup = () => {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = state.propertyConfig.hotelName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `${slug}-erp-backup-${state.businessDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Full property JSON backup downloaded.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importPropertyBackup(String(reader.result || ''));
      if (!res.ok) {
        setClientError(res.error || 'Import failed.');
      } else {
        setClientError(null);
        notify('Property backup restored cleanly across all ERP modules.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleProvisionBlankHotel = (e: React.FormEvent) => {
    e.preventDefault();
    setClientError(null);
    if (clientName.trim().length < 2 || clientLegal.trim().length < 2 || clientCity.trim().length < 2) {
      setClientError('Hotel Name, Legal Name, and City are required.');
      return;
    }
    const gstCheck = validateIndianGstin(clientGstin);
    if (!gstCheck.valid) {
      setClientError(gstCheck.error || 'Invalid GSTIN.');
      return;
    }
    if (gstCheck.stateCode !== clientStateCode) {
      setClientError(
        `Client GSTIN state code (${gstCheck.stateCode}) must match selected state (${clientStateCode}).`
      );
      return;
    }
    if (!validateIndianPhone(clientPhone)) {
      setClientError('Enter a valid 10-digit Indian phone number for the client hotel.');
      return;
    }

    const slugPrefix = clientName
      .trim()
      .replace(/[^A-Za-z]/g, '')
      .slice(0, 3)
      .toUpperCase();

    initializeBlankHotel({
      hotelName: clientName.trim(),
      legalName: clientLegal.trim(),
      city: clientCity.trim(),
      stateCode: clientStateCode,
      state: INDIAN_GST_STATES[clientStateCode] ?? 'Maharashtra',
      gstin: gstCheck.normalized,
      phone: clientPhone.trim(),
      invoicePrefix: `${slugPrefix || 'HTL'}-INV`,
    });

    setHotelName(clientName.trim());
    setLegalName(clientLegal.trim());
    setCity(clientCity.trim());
    setStateCode(clientStateCode);
    setGstin(gstCheck.normalized);
    setPhone(clientPhone.trim());
    notify(
      `Provisioned clean live hotel instance for ${clientName.trim()}! Ready for Day-1 check-ins.`
    );
    setTab('property');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#E6CA7E]">
            Commercial White-Label Setup · Tax Engine &amp; RBAC
          </p>
          <h2 className="font-serif text-3xl text-[#F8F5F0] mt-1">
            Property Setup, Cloud Sync &amp; Client Onboarding
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#141416] border border-white/10 p-1">
          {(
            [
              ['property', 'Property & GST', Building2],
              ['inventory', `Rooms & Rates (${state.rooms.length})`, BedDouble],
              ['menu', `Menu & Tables (${state.menuItems.length})`, UtensilsCrossed],
              ['staff', `Staff & Live Cloud (${state.staffMembers.length})`, Users],
              ['deploy', 'Hostinger & Backup', Rocket],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              data-testid={`setup-tab-${id}`}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                tab === id
                  ? 'bg-[#C8A24A] text-[#0A0A0B] font-semibold'
                  : 'text-[#F8F5F0]/75 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="p-3.5 bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* TAB 1: WHITE-LABEL PROPERTY IDENTITY, INDIAN GST & BANK DETAILS */}
      {tab === 'property' && (
        <form onSubmit={handleSaveProperty} className="space-y-6">
          {formError && (
            <div
              role="alert"
              className="p-3.5 bg-rose-950/50 border border-rose-500/50 text-xs text-rose-200 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Brand & Location */}
            <div className="lg:col-span-6 bg-[#141416] border border-white/10 p-6 space-y-4">
              <div className="border-b border-white/10 pb-3">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                  1. White-Label Property Identity
                </p>
                <p className="text-xs text-[#F8F5F0]/55 mt-1">
                  Updates headers, GST Tax Invoices, Banquet BEOs, and WhatsApp vouchers live.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label htmlFor="prop-hotel-name" className="block text-[#F8F5F0]/65 mb-1">
                    Hotel Display Name *
                  </label>
                  <input
                    id="prop-hotel-name"
                    type="text"
                    required
                    value={hotelName}
                    onChange={(e) => setHotelName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/30 text-[#F8F5F0]"
                  />
                </div>
                <div>
                  <label htmlFor="prop-subtitle" className="block text-[#F8F5F0]/65 mb-1">
                    Brand Subtitle
                  </label>
                  <input
                    id="prop-subtitle"
                    type="text"
                    value={brandSubtitle}
                    onChange={(e) => setBrandSubtitle(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="prop-legal-name" className="block text-[#F8F5F0]/65 mb-1">
                    Registered Legal Entity Name (For GST Tax Invoices) *
                  </label>
                  <input
                    id="prop-legal-name"
                    type="text"
                    required
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/30 text-[#F8F5F0]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="prop-address" className="block text-[#F8F5F0]/65 mb-1">
                    Street Address *
                  </label>
                  <input
                    id="prop-address"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                  />
                </div>
                <div>
                  <label htmlFor="prop-city" className="block text-[#F8F5F0]/65 mb-1">
                    City *
                  </label>
                  <input
                    id="prop-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                  />
                </div>
                <div>
                  <label htmlFor="prop-state" className="block text-[#F8F5F0]/65 mb-1">
                    Indian GST State &amp; Code *
                  </label>
                  <select
                    id="prop-state"
                    value={stateCode}
                    onChange={(e) => setStateCode(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/30 text-[#F8F5F0]"
                  >
                    {stateOptions.map(([code, name]) => (
                      <option key={code} value={code}>
                        {code} — {name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="prop-pin" className="block text-[#F8F5F0]/65 mb-1">
                    PIN Code (6 Digits) *
                  </label>
                  <input
                    id="prop-pin"
                    type="text"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="prop-phone" className="block text-[#F8F5F0]/65 mb-1">
                    Front Desk / Concierge Phone *
                  </label>
                  <input
                    id="prop-phone"
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="prop-email" className="block text-[#F8F5F0]/65 mb-1">
                    Official Reservation Email
                  </label>
                  <input
                    id="prop-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                  />
                </div>
                <div>
                  <label htmlFor="prop-checkin" className="block text-[#F8F5F0]/65 mb-1">
                    Standard Check-In Time
                  </label>
                  <input
                    id="prop-checkin"
                    type="text"
                    value={checkInTime}
                    onChange={(e) => setCheckInTime(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                  />
                </div>
                <div>
                  <label htmlFor="prop-checkout" className="block text-[#F8F5F0]/65 mb-1">
                    Standard Check-Out Time
                  </label>
                  <input
                    id="prop-checkout"
                    type="text"
                    value={checkOutTime}
                    onChange={(e) => setCheckOutTime(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                  />
                </div>
              </div>
            </div>

            {/* Statutory Indian GST & Bank Remittance */}
            <div className="lg:col-span-6 bg-[#141416] border border-white/10 p-6 space-y-4">
              <div className="border-b border-white/10 pb-3">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                  2. Indian Statutory Tax Engine &amp; Bank Remittance
                </p>
                <p className="text-xs text-[#F8F5F0]/55 mt-1">
                  Enforces CGST+SGST vs IGST Place-of-Supply rules and sequential FY invoicing.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label htmlFor="prop-gstin" className="block text-[#F8F5F0]/65 mb-1">
                    Hotel GSTIN (15-Char Indian Format) *
                  </label>
                  <input
                    id="prop-gstin"
                    type="text"
                    maxLength={15}
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/40 text-[#E6CA7E] font-mono uppercase"
                  />
                </div>
                <div>
                  <label htmlFor="prop-fssai" className="block text-[#F8F5F0]/65 mb-1">
                    FSSAI License Number (Restaurant / Banquet)
                  </label>
                  <input
                    id="prop-fssai"
                    type="text"
                    value={fssaiNo}
                    onChange={(e) => setFssaiNo(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="prop-inv-prefix" className="block text-[#F8F5F0]/65 mb-1">
                    Tax Invoice Prefix *
                  </label>
                  <input
                    id="prop-inv-prefix"
                    type="text"
                    maxLength={14}
                    value={invoicePrefix}
                    onChange={(e) => setInvoicePrefix(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono uppercase"
                  />
                </div>
                <div>
                  <label htmlFor="prop-threshold" className="block text-[#F8F5F0]/65 mb-1">
                    18% Room GST Threshold (INR)
                  </label>
                  <input
                    id="prop-threshold"
                    type="number"
                    min={0}
                    value={roomGstThreshold}
                    onChange={(e) => setRoomGstThreshold(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                  <div>
                    <label htmlFor="prop-sac-room" className="block text-[#F8F5F0]/65 mb-1">
                      SAC Rooms
                    </label>
                    <input
                      id="prop-sac-room"
                      type="text"
                      value={sacRoom}
                      onChange={(e) => setSacRoom(e.target.value)}
                      className="w-full px-2.5 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="prop-sac-fnb" className="block text-[#F8F5F0]/65 mb-1">
                      SAC F&amp;B
                    </label>
                    <input
                      id="prop-sac-fnb"
                      type="text"
                      value={sacRestaurant}
                      onChange={(e) => setSacRestaurant(e.target.value)}
                      className="w-full px-2.5 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="prop-fnb-gst" className="block text-[#F8F5F0]/65 mb-1">
                      F&amp;B GST %
                    </label>
                    <input
                      id="prop-fnb-gst"
                      type="number"
                      min={0}
                      max={28}
                      value={fnbGstRate}
                      onChange={(e) => setFnbGstRate(e.target.value)}
                      className="w-full px-2.5 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 pt-2 border-t border-white/10">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E] mb-3">
                    Remittance Details (Printed on Tax Invoices &amp; Banquet BEOs)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="prop-bank" className="block text-[#F8F5F0]/65 mb-1">
                        Bank &amp; Branch
                      </label>
                      <input
                        id="prop-bank"
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                      />
                    </div>
                    <div>
                      <label htmlFor="prop-acc" className="block text-[#F8F5F0]/65 mb-1">
                        Account Number
                      </label>
                      <input
                        id="prop-acc"
                        type="text"
                        value={bankAccountNo}
                        onChange={(e) => setBankAccountNo(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="prop-ifsc" className="block text-[#F8F5F0]/65 mb-1">
                        IFSC Code
                      </label>
                      <input
                        id="prop-ifsc"
                        type="text"
                        value={bankIfsc}
                        onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                        className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label htmlFor="prop-upi" className="block text-[#F8F5F0]/65 mb-1">
                        Merchant UPI ID
                      </label>
                      <input
                        id="prop-upi"
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              data-testid="save-property-config-btn"
              className="px-7 py-3 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-[0.18em] hover:bg-[#E6CA7E] transition-colors"
            >
              Save White-Label Property &amp; Tax Settings
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: ROOM INVENTORY & CATEGORY RACK RATES */}
      {tab === 'inventory' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            {/* Category Rack Rate Master */}
            <div className="bg-[#141416] border border-white/10 p-6 space-y-4">
              <div className="border-b border-white/10 pb-3">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                  Category Rack Rate Master
                </p>
                <p className="text-xs text-[#F8F5F0]/55 mt-1">
                  Updates base nightly tariffs across Guest Portal, PMS Walk-Ins, and Channel Manager.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {state.roomCategories.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-4 bg-[#0A0A0B] border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#F8F5F0]">{cat.name}</p>
                      <p className="text-[11px] text-[#F8F5F0]/50 mt-0.5">
                        {state.rooms.filter((r) => r.categoryId === cat.id).length} rooms · SAC{' '}
                        {state.propertyConfig.sacRoom}
                      </p>
                    </div>
                    <div className="w-28">
                      <label className="sr-only" htmlFor={`tariff-${cat.id}`}>
                        Tariff for {cat.name}
                      </label>
                      <input
                        id={`tariff-${cat.id}`}
                        type="number"
                        min={500}
                        step={100}
                        value={cat.tariff}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (!Number.isNaN(val) && val >= 500) {
                            updateRoomCategoryTariff(cat.id, val);
                          }
                        }}
                        className="w-full px-2.5 py-1.5 bg-[#141416] border border-[#C8A24A]/35 text-right font-mono text-xs text-[#E6CA7E]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Physical Room Master Table */}
            <div className="bg-[#141416] border border-white/10 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0A0A0B] border-b border-white/10 text-[10px] uppercase tracking-[0.18em] text-[#F8F5F0]/55">
                  <tr>
                    <th className="px-4 py-3">Room No.</th>
                    <th className="px-4 py-3">Floor</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Current Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {state.rooms.map((room) => {
                    const cat = state.roomCategories.find((c) => c.id === room.categoryId);
                    const locked = room.status === 'occupied' || room.status === 'reserved';
                    return (
                      <tr key={room.number} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-mono font-semibold text-[#E6CA7E]">
                          Room {room.number}
                        </td>
                        <td className="px-4 py-3 font-mono text-[#F8F5F0]/75">Floor {room.floor}</td>
                        <td className="px-4 py-3 text-[#F8F5F0]">{cat?.name ?? room.categoryId}</td>
                        <td className="px-4 py-3 uppercase text-[10px] tracking-wider text-[#F8F5F0]/70">
                          {room.status.replace('_', ' ')}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => handleRemoveRoom(room.number)}
                            aria-label={`Remove Room ${room.number}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-rose-500/35 text-rose-300 text-[10px] uppercase tracking-wider disabled:opacity-35 disabled:cursor-not-allowed hover:bg-rose-950/50"
                          >
                            <Trash2 className="w-3 h-3" />
                            Retire
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add New Room Form */}
          <form
            onSubmit={handleAddRoom}
            className="lg:col-span-4 bg-[#141416] border border-[#C8A24A]/30 p-6 space-y-4 text-xs"
          >
            <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E] flex items-center gap-2">
              <Plus className="w-3.5 h-3.5" />
              Add Physical Room to Hotel
            </h3>
            {roomError && (
              <div className="p-2.5 bg-rose-950/50 border border-rose-500/50 text-rose-200 text-[11px]">
                {roomError}
              </div>
            )}
            <div>
              <label htmlFor="new-room-num" className="block text-[#F8F5F0]/65 mb-1">
                Room Number *
              </label>
              <input
                id="new-room-num"
                type="text"
                required
                placeholder="e.g. 105 or 405"
                value={newRoomNumber}
                onChange={(e) => setNewRoomNumber(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono uppercase"
              />
            </div>
            <div>
              <label htmlFor="new-room-floor" className="block text-[#F8F5F0]/65 mb-1">
                Floor Number
              </label>
              <input
                id="new-room-floor"
                type="number"
                min={1}
                max={50}
                value={newRoomFloor}
                onChange={(e) => setNewRoomFloor(e.target.value)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono"
              />
            </div>
            <div>
              <label htmlFor="new-room-cat" className="block text-[#F8F5F0]/65 mb-1">
                Suite Category
              </label>
              <select
                id="new-room-cat"
                value={newRoomCat}
                onChange={(e) => setNewRoomCat(e.target.value as RoomCategoryId)}
                className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
              >
                {state.roomCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({formatINR(c.tariff)})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              data-testid="add-room-btn"
              className="w-full py-2.5 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Add Room to Live PMS
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: RESTAURANT MENU & DINING TABLES MASTER */}
      {tab === 'menu' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Live Menu Catalog Master */}
          <div className="lg:col-span-7 bg-[#141416] border border-white/10">
            <div className="p-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                  Live Restaurant &amp; In-Room Dining Menu Master
                </p>
                <p className="text-xs text-[#F8F5F0]/55 mt-0.5">
                  Every dish added or repriced syncs instantly to POS Terminal, KDS, and Guest Website.
                </p>
              </div>
              <input
                type="text"
                placeholder="Filter menu..."
                aria-label="Filter menu items"
                value={menuFilter}
                onChange={(e) => setMenuFilter(e.target.value)}
                className="px-3 py-1.5 bg-[#0A0A0B] border border-white/15 text-xs text-[#F8F5F0] w-44"
              />
            </div>

            <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0A0A0B] border-b border-white/10 text-[10px] uppercase tracking-[0.16em] text-[#F8F5F0]/55 sticky top-0">
                  <tr>
                    <th className="px-4 py-3">Dish &amp; Category</th>
                    <th className="px-4 py-3">Dietary</th>
                    <th className="px-4 py-3 text-right">Price (₹)</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredMenuItems.map((item) => {
                    const draft = priceDrafts[item.id] ?? String(item.price);
                    const dirty = priceDrafts[item.id] !== undefined && Number(draft) !== item.price;
                    return (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3">
                          <p className="text-[#F8F5F0] font-medium">{item.name}</p>
                          <p className="text-[10px] text-[#F8F5F0]/50 mt-0.5">
                            {item.category} · {item.cuisine} · {item.prepMinutes}m
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-[10px] font-mono uppercase ${
                              item.isVeg ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {item.isVeg ? 'Veg' : 'Non-Veg'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <input
                              type="number"
                              min={10}
                              aria-label={`Price for ${item.name}`}
                              value={draft}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleApplyDishPrice(item.id, item.name);
                                }
                              }}
                              className="w-20 px-2 py-1 bg-[#0A0A0B] border border-[#C8A24A]/35 text-right font-mono text-xs text-[#E6CA7E] tabular-nums"
                            />
                            {dirty && (
                              <button
                                type="button"
                                onClick={() => handleApplyDishPrice(item.id, item.name)}
                                className="px-2 py-1 bg-[#C8A24A] text-[#0A0A0B] text-[10px] font-semibold uppercase"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              removeMenuItem(item.id);
                              notify(`Removed "${item.name}" from live menu.`);
                            }}
                            aria-label={`Remove ${item.name}`}
                            className="inline-flex items-center gap-1 px-2 py-1 border border-rose-500/35 text-rose-300 text-[10px] uppercase hover:bg-rose-950/50"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right 5 cols: Add Dish Form + Dining Tables Master */}
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleAddDish}
              className="bg-[#141416] border border-[#C8A24A]/30 p-5 space-y-3.5 text-xs"
            >
              <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E] flex items-center gap-2">
                <Plus className="w-3.5 h-3.5" />
                Add New Menu Dish (Live to POS &amp; Website)
              </h3>
              {menuError && (
                <div className="p-2.5 bg-rose-950/50 border border-rose-500/50 text-rose-200 text-[11px]">
                  {menuError}
                </div>
              )}
              <div>
                <label htmlFor="new-dish-name" className="block text-[#F8F5F0]/65 mb-1">
                  Dish Name *
                </label>
                <input
                  id="new-dish-name"
                  type="text"
                  required
                  placeholder="e.g. Royal Paneer Tikka"
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-dish-category" className="block text-[#F8F5F0]/65 mb-1">
                    Course / Category
                  </label>
                  <select
                    id="new-dish-category"
                    value={dishCategory}
                    onChange={(e) => setDishCategory(e.target.value as MenuCategory)}
                    className="w-full px-2.5 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                  >
                    {MENU_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="new-dish-cuisine" className="block text-[#F8F5F0]/65 mb-1">
                    Cuisine
                  </label>
                  <select
                    id="new-dish-cuisine"
                    value={dishCuisine}
                    onChange={(e) => setDishCuisine(e.target.value as CuisineType)}
                    className="w-full px-2.5 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                  >
                    {CUISINE_TYPES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 items-end">
                <div>
                  <label htmlFor="new-dish-price" className="block text-[#F8F5F0]/65 mb-1">
                    Price (₹) *
                  </label>
                  <input
                    id="new-dish-price"
                    type="number"
                    min={10}
                    required
                    value={dishPrice}
                    onChange={(e) => setDishPrice(e.target.value)}
                    className="w-full px-2.5 py-2 bg-[#0A0A0B] border border-[#C8A24A]/35 text-[#E6CA7E] font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="new-dish-prep" className="block text-[#F8F5F0]/65 mb-1">
                    Prep (mins)
                  </label>
                  <input
                    id="new-dish-prep"
                    type="number"
                    min={5}
                    max={90}
                    value={dishPrepMins}
                    onChange={(e) => setDishPrepMins(e.target.value)}
                    className="w-full px-2.5 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setDishIsVeg((v) => !v)}
                  className={`py-2 px-2.5 border text-[11px] font-semibold uppercase tracking-wider ${
                    dishIsVeg
                      ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                      : 'bg-rose-950/60 border-rose-500/50 text-rose-300'
                  }`}
                >
                  {dishIsVeg ? 'Pure Veg' : 'Non-Veg'}
                </button>
              </div>
              <div>
                <label htmlFor="new-dish-desc" className="block text-[#F8F5F0]/65 mb-1">
                  Short Menu Description
                </label>
                <input
                  id="new-dish-desc"
                  type="text"
                  placeholder="Char-grilled cottage cheese marinated in saffron & hung curd"
                  value={dishDesc}
                  onChange={(e) => setDishDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                />
              </div>
              <button
                type="submit"
                data-testid="add-menu-dish-btn"
                className="w-full py-2.5 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#E6CA7E]"
              >
                Publish Dish to Live Menu
              </button>
            </form>

            {/* Dining Tables Floor Master */}
            <div className="bg-[#141416] border border-white/10 p-5 space-y-4 text-xs">
              <div className="border-b border-white/10 pb-2.5 flex items-center justify-between">
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                  Dining Tables Floor Master ({state.tables.length})
                </p>
              </div>

              {tableError && (
                <div className="p-2.5 bg-rose-950/50 border border-rose-500/50 text-rose-200 text-[11px]">
                  {tableError}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
                {state.tables.map((t) => {
                  const busy = t.status !== 'available';
                  return (
                    <div
                      key={t.id}
                      className="p-2.5 bg-[#0A0A0B] border border-white/10 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-semibold text-[#F8F5F0]">{t.label}</p>
                        <p className="text-[10px] text-[#F8F5F0]/50 truncate">
                          {t.seats}p · {t.zone}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRemoveTable(t.id, t.label)}
                        aria-label={`Remove table ${t.label}`}
                        className="p-1 text-rose-300/80 hover:text-rose-200 disabled:opacity-25 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleAddTable} className="pt-3 border-t border-white/10 space-y-2.5">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="new-table-code" className="block text-[10px] text-[#F8F5F0]/60 mb-1">
                      Table Code *
                    </label>
                    <input
                      id="new-table-code"
                      type="text"
                      required
                      placeholder="T13"
                      value={newTableCode}
                      onChange={(e) => setNewTableCode(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-table-seats" className="block text-[10px] text-[#F8F5F0]/60 mb-1">
                      Seats
                    </label>
                    <input
                      id="new-table-seats"
                      type="number"
                      min={1}
                      max={24}
                      value={newTableSeats}
                      onChange={(e) => setNewTableSeats(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-table-zone" className="block text-[10px] text-[#F8F5F0]/60 mb-1">
                      Zone
                    </label>
                    <select
                      id="new-table-zone"
                      value={newTableZone}
                      onChange={(e) => setNewTableZone(e.target.value)}
                      className="w-full px-2 py-1.5 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                    >
                      <option value="Main Dining">Main Dining</option>
                      <option value="Brass Lounge">Brass Lounge</option>
                      <option value="Courtyard">Courtyard</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  data-testid="add-table-btn"
                  className="w-full py-2 border border-[#C8A24A]/60 text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#0A0A0B] text-[11px] font-semibold uppercase tracking-[0.15em] transition-colors"
                >
                  + Add Dining Table to POS
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STAFF RBAC & FIREBASE MULTI-DESK CLOUD SYNC */}
      {tab === 'staff' && (
        <div className="space-y-6">
          {/* Firebase Cloud Sync Control & Live Server Diagnostics Card */}
          <div className="bg-[#141416] border border-[#C8A24A]/35 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2.5">
                  {cloudUser ? (
                    <Cloud className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <CloudOff className="w-5 h-5 text-[#E6CA7E]" />
                  )}
                  <h3 className="font-serif text-xl text-[#F8F5F0]">
                    Live Firebase Cloud Server &amp; Multi-Desk Sync
                  </h3>
                </div>
                <p className="text-xs text-[#F8F5F0]/65 leading-relaxed">
                  {cloudUser
                    ? `Connected as ${cloudUser.email} · Real-time Firestore database sync is active for property "${state.propertyConfig.propertyId}". All desks stay live in sync.`
                    : 'Running in instant offline-first browser mode. Sign in with your Admin Google account to activate real-time encrypted Firestore sync across reception, kitchen KDS, housekeeping, and owner devices.'}
                </p>
                {cloudError && (
                  <p className="text-[11px] text-rose-300 font-mono">{cloudError}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {cloudUser ? (
                  <>
                    <button
                      type="button"
                      data-testid="push-cloud-btn"
                      onClick={() => void syncNowToCloud()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#E6CA7E]"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${cloudSyncState === 'connecting' ? 'animate-spin' : ''}`}
                      />
                      Push to Firebase ({cloudSyncState})
                    </button>
                    <button
                      type="button"
                      data-testid="pull-cloud-btn"
                      disabled={pullingCloud}
                      onClick={() => void handlePullFromCloud()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 border border-emerald-500/45 text-emerald-300 text-xs uppercase tracking-[0.14em] hover:bg-emerald-950/40 disabled:opacity-45"
                    >
                      <CloudDownload className="w-3.5 h-3.5" />
                      {pullingCloud ? 'Pulling...' : 'Pull from Cloud'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void signOutCloud()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 border border-white/20 text-[#F8F5F0]/75 text-xs uppercase tracking-[0.14em] hover:text-white"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    data-testid="connect-firebase-btn"
                    onClick={() => void signInCloud()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#E6CA7E]"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Sign In with Google (Live Firebase)
                  </button>
                )}
              </div>
            </div>

            {/* Live Firebase Server Endpoint Metadata */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-4 border-t border-white/10 text-xs">
              <div className="p-3 bg-[#0A0A0B] border border-white/10">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#F8F5F0]/45 flex items-center gap-1.5">
                  <Server className="w-3 h-3 text-[#E6CA7E]" />
                  Firebase Project ID
                </p>
                <p className="font-mono text-[#F8F5F0] mt-1 truncate">
                  {FIREBASE_SERVER_INFO.projectId}
                </p>
              </div>
              <div className="p-3 bg-[#0A0A0B] border border-white/10">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#F8F5F0]/45 flex items-center gap-1.5">
                  <Cloud className="w-3 h-3 text-emerald-400" />
                  Live Firestore Database
                </p>
                <p className="font-mono text-[#F8F5F0] mt-1 truncate" title={FIREBASE_SERVER_INFO.firestoreDatabaseId}>
                  {FIREBASE_SERVER_INFO.firestoreDatabaseId}
                </p>
              </div>
              <div className="p-3 bg-[#0A0A0B] border border-white/10">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#F8F5F0]/45 flex items-center gap-1.5">
                  <Globe className="w-3 h-3 text-[#E6CA7E]" />
                  Auth Domain &amp; Property Key
                </p>
                <p className="font-mono text-[#F8F5F0] mt-1 truncate">
                  {FIREBASE_SERVER_INFO.authDomain} · {state.propertyConfig.propertyId}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Staff Directory & Active Operator Switcher */}
            <div className="lg:col-span-8 bg-[#141416] border border-white/10 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                    Staff Roster &amp; Role-Based Access Control (RBAC)
                  </p>
                  <p className="text-xs text-[#F8F5F0]/60 mt-0.5">
                    Active Terminal Operator:{' '}
                    <span className="text-[#E6CA7E] font-semibold">
                      {activeOperator.fullName} ({activeOperator.role})
                    </span>
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {state.staffMembers.map((staff) => {
                  const isCurrent = staff.id === activeOperator.id;
                  const moduleCount = ROLE_MODULE_ACCESS[staff.role]?.length ?? 0;
                  return (
                    <div
                      key={staff.id}
                      className={`p-4 border flex flex-wrap items-center justify-between gap-4 text-xs ${
                        isCurrent
                          ? 'bg-[#0A0A0B] border-[#C8A24A]/60'
                          : 'bg-[#0A0A0B]/60 border-white/10'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-[#F8F5F0]">{staff.fullName}</p>
                          <span className="px-2 py-0.5 bg-[#141416] border border-[#C8A24A]/35 text-[10px] text-[#E6CA7E] uppercase tracking-wider">
                            {staff.role}
                          </span>
                          {!staff.active && (
                            <span className="px-2 py-0.5 bg-rose-950/60 border border-rose-500/40 text-[10px] text-rose-300 uppercase">
                              Suspended
                            </span>
                          )}
                        </div>
                        <p className="text-[#F8F5F0]/60 font-mono text-[11px]">
                          {staff.email} · {staff.department} · {moduleCount} ERP Modules Permitted
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!staff.active || isCurrent}
                          onClick={() => {
                            setActiveOperator(staff.id);
                            notify(`Switched active desk session to ${staff.fullName} (${staff.role}).`);
                          }}
                          className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] border ${
                            isCurrent
                              ? 'bg-[#C8A24A] text-[#0A0A0B] border-[#C8A24A] font-semibold'
                              : 'border-white/20 text-[#F8F5F0]/80 hover:border-[#C8A24A]/60 disabled:opacity-35'
                          }`}
                        >
                          {isCurrent ? 'Active Operator' : 'Switch Shift'}
                        </button>
                        {staff.id !== 'staff-gm' && (
                          <button
                            type="button"
                            onClick={() => toggleStaffMemberActive(staff.id)}
                            className="px-2.5 py-1.5 text-[10px] uppercase tracking-wider border border-white/15 text-[#F8F5F0]/65 hover:text-white"
                          >
                            {staff.active ? 'Disable' : 'Enable'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Add New Staff Member */}
            <form
              onSubmit={handleAddStaff}
              className="lg:col-span-4 bg-[#141416] border border-[#C8A24A]/30 p-6 space-y-4 text-xs"
            >
              <h3 className="text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E] flex items-center gap-2">
                <KeyRound className="w-3.5 h-3.5" />
                Provision Staff Operator
              </h3>
              {staffError && (
                <div className="p-2.5 bg-rose-950/50 border border-rose-500/50 text-rose-200 text-[11px]">
                  {staffError}
                </div>
              )}
              <div>
                <label htmlFor="staff-name" className="block text-[#F8F5F0]/65 mb-1">
                  Full Name *
                </label>
                <input
                  id="staff-name"
                  type="text"
                  required
                  placeholder="e.g. Debashis Saha"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label htmlFor="staff-email" className="block text-[#F8F5F0]/65 mb-1">
                  Work Email *
                </label>
                <input
                  id="staff-email"
                  type="email"
                  required
                  placeholder="desk@hotel.com"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label htmlFor="staff-role" className="block text-[#F8F5F0]/65 mb-1">
                  RBAC Security Role
                </label>
                <select
                  id="staff-role"
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as StaffRole)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="staff-dept" className="block text-[#F8F5F0]/65 mb-1">
                  Department
                </label>
                <input
                  id="staff-dept"
                  type="text"
                  value={staffDept}
                  onChange={(e) => setStaffDept(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-[0.16em]"
              >
                Add Staff Account
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 5: WINDOWS SERVERLESS SOFTWARE, LOCAL INDEXEDDB, HOSTING & BACKUP */}
      {tab === 'deploy' && (
        <div className="space-y-6">
          {/* Serverless Windows Desktop Software & Local IndexedDB Engine Card */}
          <div
            data-testid="windows-serverless-hub"
            className="erp-panel border border-[#C8A24A]/40 p-6 space-y-5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E] flex items-center gap-1.5">
                  <Laptop className="w-3.5 h-3.5" />
                  100% Free Serverless Windows Desktop ERP · Local IndexedDB Database
                </p>
                <h3 className="font-serif text-2xl text-[#F8F5F0] mt-1">
                  Download &amp; Run Offline on Any Windows 10/11 Hotel PC (Zero Monthly Server Cost)
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isInstalled && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await installPwa();
                      if (res === 'accepted') {
                        notify('AurestaOS installed to Windows Desktop & Start Menu!');
                      } else if (res === 'manual') {
                        notify(
                          'Open Edge/Chrome Address Bar → Install App icon (or download the .BAT Windows launcher below).'
                        );
                      }
                    }}
                    className="btn-luxury-gold px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2"
                  >
                    <MonitorDown className="w-3.5 h-3.5" />
                    {isInstallable ? 'Install Windows Desktop App' : 'Install as Windows App'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const bat = buildWindowsDesktopLauncherBat(
                      window.location.origin,
                      state.propertyConfig.hotelName
                    );
                    const blob = new Blob([bat], { type: 'application/x-bat;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${state.propertyConfig.hotelName
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')}-windows-erp.bat`;
                    a.click();
                    URL.revokeObjectURL(url);
                    notify(
                      'Downloaded Windows Standalone Launcher (.BAT) — double-click on any Windows hotel PC to launch offline ERP.'
                    );
                  }}
                  className="glass-hover-btn px-4 py-2 border border-[#C8A24A]/50 bg-[#0A0A0B] text-[#E6CA7E] text-[11px] font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Windows .BAT Launcher
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="glass-hover-panel p-3.5 bg-[#0A0A0B] border border-white/10">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#F8F5F0]/50 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-[#E6CA7E]" />
                  Local DB Engine
                </p>
                <p className="text-sm font-medium text-[#F8F5F0] mt-1">{localDbStats.engine}</p>
                <p className="font-mono text-[10px] text-emerald-300 mt-0.5 tabular-nums">
                  {localDbStats.totalRecords} active records stored locally
                </p>
              </div>
              <div className="glass-hover-panel p-3.5 bg-[#0A0A0B] border border-white/10">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#F8F5F0]/50 flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-[#E6CA7E]" />
                  Local Disk Usage
                </p>
                <p className="text-sm font-mono font-medium text-[#F8F5F0] mt-1 tabular-nums">
                  {formatBytesCompact(localDbStats.estimatedUsageBytes)}
                </p>
                <p className="font-mono text-[10px] text-[#F8F5F0]/50 mt-0.5 tabular-nums">
                  Quota: {formatBytesCompact(localDbStats.estimatedQuotaBytes)}
                </p>
              </div>
              <div className="glass-hover-panel p-3.5 bg-[#0A0A0B] border border-white/10">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#F8F5F0]/50 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#E6CA7E]" />
                  Disk Protection
                </p>
                <p className="text-sm font-medium text-[#F8F5F0] mt-1">
                  {localDbStats.persistentGranted ? 'Persistent Lock Active' : 'Standard Browser DB'}
                </p>
                {!localDbStats.persistentGranted ? (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await lockPersistentStorage();
                      notify(
                        ok
                          ? 'Persistent Windows disk lock granted for IndexedDB.'
                          : 'Install the Windows app via Edge/Chrome to grant permanent OS disk lock.'
                      );
                    }}
                    className="text-[10px] text-[#E6CA7E] underline underline-offset-4 mt-0.5"
                  >
                    Request persistent storage lock →
                  </button>
                ) : (
                  <p className="text-[10px] text-emerald-300 mt-0.5">Protected from auto-eviction</p>
                )}
              </div>
              <div className="glass-hover-panel p-3.5 bg-[#0A0A0B] border border-white/10">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#F8F5F0]/50 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Offline App Runtime
                </p>
                <p className="text-sm font-medium text-emerald-300 mt-1">
                  {isInstalled ? 'Running Standalone App' : swReady ? 'Offline Cache Ready' : 'PWA Ready'}
                </p>
                <p className="text-[10px] text-[#F8F5F0]/50 mt-0.5">
                  Full PMS, POS, Banquet &amp; GST offline
                </p>
              </div>
            </div>

            {/* Instant Local IndexedDB Checkpoints (Time-Machine Snapshots on Local PC) */}
            <div className="p-4 bg-[#0A0A0B] border border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E]">
                    Local PC Database Checkpoints (IndexedDB Time-Machine · Last 14 Snapshots)
                  </p>
                  <p className="text-[11px] text-[#F8F5F0]/55 mt-0.5">
                    Create instant restore points stored directly inside your Windows PC&rsquo;s local
                    database before night audits or tariff updates.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder={`e.g. Pre-Audit ${state.businessDate}`}
                    value={checkpointLabel}
                    onChange={(e) => setCheckpointLabel(e.target.value)}
                    className="px-3 py-1.5 bg-[#121215] border border-white/15 text-xs text-[#F8F5F0] w-48 focus:outline-none focus:border-[#C8A24A]"
                  />
                  <button
                    type="button"
                    data-testid="create-local-checkpoint-btn"
                    onClick={async () => {
                      const cp = await createLocalCheckpoint(checkpointLabel);
                      if (cp) {
                        setCheckpointLabel('');
                        notify(`Saved local IndexedDB checkpoint: ${cp.label}`);
                      }
                    }}
                    className="glass-hover-btn px-3 py-1.5 bg-[#C8A24A]/15 border border-[#C8A24A]/45 text-[#E6CA7E] text-[10px] uppercase tracking-[0.14em] font-semibold whitespace-nowrap"
                  >
                    + Save Checkpoint
                  </button>
                </div>
              </div>

              {localCheckpoints.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
                  {localCheckpoints.slice(0, 4).map((cp) => (
                    <div
                      key={cp.id}
                      className="p-3 bg-[#121215] border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F8F5F0] truncate">{cp.label}</p>
                        <p className="font-mono text-[10px] text-[#F8F5F0]/50 tabular-nums">
                          {cp.recordCount} records · {formatBytesCompact(cp.sizeBytes)} ·{' '}
                          {new Date(cp.savedAt).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const res = restoreLocalCheckpoint(cp.id);
                            if (res.ok) notify(`Restored checkpoint: ${cp.label}`);
                          }}
                          className="glass-hover-btn px-2.5 py-1 border border-[#C8A24A]/40 text-[#E6CA7E] text-[10px] uppercase inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeLocalCheckpoint(cp.id)}
                          aria-label={`Delete checkpoint ${cp.label}`}
                          className="p-1 text-[#F8F5F0]/45 hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Hostinger Basic/Shared + Live Firebase Hosting Architecture Card */}
          <div className="erp-panel border border-emerald-500/35 p-6 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-emerald-400 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  Hostinger Basic / Shared Hosting + Live Firebase Server Ready
                </p>
                <h3 className="font-serif text-xl text-[#F8F5F0] mt-1">
                  Zero-Node.js Production Architecture (100% Compatible with Hostinger Single &amp; Above)
                </h3>
              </div>
              <span className="px-2.5 py-1 bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] uppercase">
                .htaccess Included
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3.5 bg-[#0A0A0B] border border-white/10 space-y-1.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E] font-semibold">
                  1. Upload Static Build to public_html
                </p>
                <p className="text-[#F8F5F0]/70 leading-relaxed">
                  Run <span className="font-mono text-[#F8F5F0]">npm run build</span> and upload the
                  entire <span className="font-mono text-[#F8F5F0]">dist/</span> folder (including{' '}
                  <span className="font-mono text-[#F8F5F0]">.htaccess</span>) to Hostinger{' '}
                  <span className="font-mono text-[#F8F5F0]">public_html/</span>. No Node.js server
                  needed.
                </p>
              </div>
              <div className="p-3.5 bg-[#0A0A0B] border border-white/10 space-y-1.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E] font-semibold">
                  2. Direct /admin ERP Entry &amp; SSL
                </p>
                <p className="text-[#F8F5F0]/70 leading-relaxed">
                  Enable free HTTPS SSL in Hostinger hPanel. Guests visit{' '}
                  <span className="font-mono text-[#F8F5F0]">yourdomain.com</span> while hotel staff
                  open <span className="font-mono text-[#F8F5F0]">yourdomain.com/admin</span>{' '}
                  directly.
                </p>
              </div>
              <div className="p-3.5 bg-[#0A0A0B] border border-white/10 space-y-1.5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E] font-semibold">
                  3. Whitelist Domain in Firebase Auth
                </p>
                <p className="text-[#F8F5F0]/70 leading-relaxed">
                  In Firebase Console ({FIREBASE_SERVER_INFO.projectId}) → Authentication → Settings
                  → Authorized domains, add your Hostinger domain so live Google Sign-In &amp;
                  Firestore sync connect instantly.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* New Client Hotel Onboarding */}
          <form
            onSubmit={handleProvisionBlankHotel}
            className="lg:col-span-7 bg-[#141416] border border-[#C8A24A]/35 p-6 space-y-4 text-xs"
          >
            <div className="border-b border-white/10 pb-3">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E] flex items-center gap-1.5">
                <Rocket className="w-3.5 h-3.5" />
                Deploy for a New Client Hotel (Day-1 Blank Production Setup)
              </p>
              <p className="text-[#F8F5F0]/60 mt-1">
                Clears all sample demo bookings, KOTs, and ledgers and provisions a pristine live
                property configured with your client&apos;s legal name, GSTIN, and invoice sequence.
              </p>
            </div>

            {clientError && (
              <div className="p-3 bg-rose-950/50 border border-rose-500/50 text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{clientError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="client-name" className="block text-[#F8F5F0]/65 mb-1">
                  Client Hotel Name *
                </label>
                <input
                  id="client-name"
                  type="text"
                  required
                  placeholder="e.g. The Grand Sovereign"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label htmlFor="client-legal" className="block text-[#F8F5F0]/65 mb-1">
                  Legal Entity Name *
                </label>
                <input
                  id="client-legal"
                  type="text"
                  required
                  placeholder="e.g. Sovereign Hospitality LLP"
                  value={clientLegal}
                  onChange={(e) => setClientLegal(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label htmlFor="client-city" className="block text-[#F8F5F0]/65 mb-1">
                  City *
                </label>
                <input
                  id="client-city"
                  type="text"
                  required
                  placeholder="e.g. Mumbai"
                  value={clientCity}
                  onChange={(e) => setClientCity(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                />
              </div>
              <div>
                <label htmlFor="client-state" className="block text-[#F8F5F0]/65 mb-1">
                  Indian State *
                </label>
                <select
                  id="client-state"
                  value={clientStateCode}
                  onChange={(e) => setClientStateCode(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0]"
                >
                  {stateOptions.map(([code, name]) => (
                    <option key={code} value={code}>
                      {code} — {name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="client-gstin" className="block text-[#F8F5F0]/65 mb-1">
                  Client Hotel GSTIN *
                </label>
                <input
                  id="client-gstin"
                  type="text"
                  maxLength={15}
                  required
                  placeholder="27AABCS1429B1Z5"
                  value={clientGstin}
                  onChange={(e) => setClientGstin(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-[#C8A24A]/35 text-[#E6CA7E] font-mono uppercase"
                />
              </div>
              <div>
                <label htmlFor="client-phone" className="block text-[#F8F5F0]/65 mb-1">
                  Hotel Phone *
                </label>
                <input
                  id="client-phone"
                  type="text"
                  required
                  placeholder="+91 98201 11223"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-[#0A0A0B] border border-white/15 text-[#F8F5F0] font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#C8A24A] text-[#0A0A0B] text-xs font-semibold uppercase tracking-[0.18em] hover:bg-[#E6CA7E]"
            >
              Initialize Blank Production Hotel
            </button>
          </form>

          {/* Data Portability & Backup */}
          <div className="lg:col-span-5 bg-[#141416] border border-white/10 p-6 space-y-5 text-xs">
            <div className="border-b border-white/10 pb-3">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Backup, Restore &amp; Sales Demo Reset
              </p>
              <p className="text-[#F8F5F0]/60 mt-1">
                Export full encrypted JSON backups for CA audits or reset to the full Hotel Auresta
                sales showcase dataset before a client pitch.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleExportBackup}
                className="w-full py-2.5 px-4 border border-[#C8A24A]/50 text-[#E6CA7E] uppercase tracking-[0.14em] flex items-center justify-center gap-2 hover:bg-[#C8A24A]/10"
              >
                <Download className="w-3.5 h-3.5" />
                Download Full Property Backup (.JSON)
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 px-4 border border-white/20 text-[#F8F5F0]/85 uppercase tracking-[0.14em] flex items-center justify-center gap-2 hover:border-white/40"
              >
                <Upload className="w-3.5 h-3.5" />
                Restore Property Backup (.JSON)
              </button>

              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  notify('Restored full Hotel Auresta commercial demo dataset.');
                }}
                className="w-full py-2.5 px-4 border border-white/10 text-[#F8F5F0]/55 uppercase tracking-[0.14em] hover:text-white hover:border-white/25"
              >
                Restore Demo Showcase Dataset
              </button>
            </div>
          </div>
        </div>
        </div>
      )}
    </div>
  );
}

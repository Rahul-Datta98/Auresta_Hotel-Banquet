import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BedDouble,
  CalendarDays,
  ChevronRight,
  Clock,
  Cloud,
  CloudOff,
  Command,
  ExternalLink,
  Globe,
  Keyboard,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Maximize2,
  Menu,
  MessageCircle,
  Minimize2,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  UtensilsCrossed,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { OSModule, StaffRole } from '../types/hotel';
import { useAurestaStore } from '../store/useAurestaStore';
import { useSecurityStore } from '../store/useSecurityStore';
import { TEMP_STAGING_ADMIN } from '../lib/securityEngine';
import { canRoleAccessModule, formatINR, ROLE_MODULE_ACCESS } from '../utils/hotelLogic';
import { AurestaCrest } from './AurestaLogo';
import { CommandDashboard } from './os/CommandDashboard';
import { WindowsInstallButton } from './os/WindowsDesktopModal';
import { AdminAuthGate } from './os/AdminAuthGate';
import { ClientHandoverModal } from './os/ClientHandoverModal';

// Lazy-loaded department modules for instant initial ERP render & silky 24x7 switching
const RoomRackPMS = lazy(() =>
  import('./os/RoomRackPMS').then((m) => ({ default: m.RoomRackPMS }))
);
const HousekeepingModule = lazy(() =>
  import('./os/HousekeepingModule').then((m) => ({ default: m.HousekeepingModule }))
);
const RestaurantPosKds = lazy(() =>
  import('./os/RestaurantPosKds').then((m) => ({ default: m.RestaurantPosKds }))
);
const QrConciergeHub = lazy(() =>
  import('./os/QrConciergeHub').then((m) => ({ default: m.QrConciergeHub }))
);
const ChannelManager = lazy(() =>
  import('./os/ChannelManager').then((m) => ({ default: m.ChannelManager }))
);
const MaterialsProcurement = lazy(() =>
  import('./os/MaterialsProcurement').then((m) => ({ default: m.MaterialsProcurement }))
);
const BanquetManager = lazy(() =>
  import('./os/BanquetManager').then((m) => ({ default: m.BanquetManager }))
);
const GuestCrmModule = lazy(() =>
  import('./os/GuestCrmModule').then((m) => ({ default: m.GuestCrmModule }))
);
const NightAuditFinance = lazy(() =>
  import('./os/NightAuditFinance').then((m) => ({ default: m.NightAuditFinance }))
);
const WhatsAppHub = lazy(() =>
  import('./os/WhatsAppHub').then((m) => ({ default: m.WhatsAppHub }))
);
const PropertySetupModule = lazy(() =>
  import('./os/PropertySetupModule').then((m) => ({ default: m.PropertySetupModule }))
);

interface AurestaOSProps {
  activeModule: OSModule;
  onSelectModule: (mod: OSModule) => void;
  onSwitchToGuest?: () => void;
  onOpenRoomQr?: (roomNumber: string) => void;
}

interface SidebarModuleItem {
  id: OSModule;
  label: string;
  plainHelp: string;
  department: string;
  shortcut: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SIDEBAR_GROUPS: { group: string; items: SidebarModuleItem[] }[] = [
  {
    group: 'Front Desk & Stay',
    items: [
      {
        id: 'dashboard',
        label: 'Command Center',
        plainHelp: "Today's live overview",
        department: 'Executive',
        shortcut: '1',
        keywords: 'kpi flash overview revenue adr revpar',
        icon: LayoutDashboard,
      },
      {
        id: 'rooms',
        label: 'Front Office PMS',
        plainHelp: 'Rooms, check-in & bills',
        department: 'Front Desk',
        shortcut: '2',
        keywords: 'rooms walkin checkin checkout folio invoice kyc night audit',
        icon: BedDouble,
      },
      {
        id: 'housekeeping',
        label: 'Housekeeping & MEP',
        plainHelp: 'Cleaning & repairs',
        department: 'Operations',
        shortcut: '3',
        keywords: 'dirty clean maintenance tickets lost found',
        icon: Sparkles,
      },
      {
        id: 'channels',
        label: 'Channel Manager',
        plainHelp: 'Online bookings & rates',
        department: 'Distribution',
        shortcut: '4',
        keywords: 'ota makemytrip booking rate plan bar stop sell',
        icon: Globe,
      },
    ],
  },
  {
    group: 'Dining, Events & CRM',
    items: [
      {
        id: 'pos',
        label: 'POS & Kitchen KDS',
        plainHelp: 'Food orders & kitchen',
        department: 'Food & Beverage',
        shortcut: '5',
        keywords: 'restaurant dining tables menu kot order lounge ird',
        icon: UtensilsCrossed,
      },
      {
        id: 'concierge',
        label: 'QR Room Concierge',
        plainHelp: 'QR menus & room requests',
        department: 'In-Room QR',
        shortcut: 'Q',
        keywords: 'qr code in-room dining concierge towels butler tent card',
        icon: QrCode,
      },
      {
        id: 'banquet',
        label: 'Banquet & BEO',
        plainHelp: 'Hall & event bookings',
        department: 'Events & MICE',
        shortcut: '6',
        keywords: 'wedding hall catering calendar prospectus contract',
        icon: CalendarDays,
      },
      {
        id: 'crm',
        label: 'Guest CRM & B2B',
        plainHelp: 'Guests & companies',
        department: 'Relations',
        shortcut: '7',
        keywords: 'vip profiles corporate credit company ar',
        icon: Users,
      },
    ],
  },
  {
    group: 'Finance & Inventory',
    items: [
      {
        id: 'finance',
        label: 'Night Audit & GST',
        plainHelp: 'Daily close, cash & tax',
        department: 'Accounting',
        shortcut: '8',
        keywords: 'ledger vouchers cashier shift gst gstr tally csv night audit',
        icon: Moon,
      },
      {
        id: 'inventory',
        label: 'Stores & GRN',
        plainHelp: 'Stock & supplier bills',
        department: 'Procurement',
        shortcut: '9',
        keywords: 'stock purchase order vendors supplier reorder',
        icon: Package,
      },
    ],
  },
  {
    group: 'Admin & Live Cloud',
    items: [
      {
        id: 'whatsapp',
        label: 'WhatsApp Desk',
        plainHelp: 'Guest messages & alerts',
        department: 'Messaging',
        shortcut: 'W',
        keywords: 'alerts automation receipts daily pnl',
        icon: MessageCircle,
      },
      {
        id: 'settings',
        label: 'Admin Control Panel',
        plainHelp: 'Hotel setup & staff',
        department: 'Administration',
        shortcut: '0',
        keywords: 'setup property gstin menu tables rooms staff firebase hostinger backup',
        icon: Settings,
      },
    ],
  },
];

const ALL_MODULES: SidebarModuleItem[] = SIDEBAR_GROUPS.flatMap((g) => g.items);

const DENSITY_STORAGE_KEY = 'auresta_erp_density_v1';

interface PaletteOption {
  id: string;
  section: 'Quick Actions' | 'ERP Modules' | 'Live Rooms' | 'Menu Catalog';
  title: string;
  subtitle: string;
  meta?: string;
  onSelect: () => void;
}

function ModuleLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading module">
      <div className="flex items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-2">
          <div className="h-3 w-48 bg-white/10" />
          <div className="h-8 w-72 bg-white/10" />
        </div>
        <div className="h-9 w-40 bg-white/10" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-24 bg-[#121215] border border-white/10" />
        ))}
      </div>
      <div className="h-72 bg-[#121215] border border-white/10" />
    </div>
  );
}

export function AurestaOS({
  activeModule,
  onSelectModule,
  onSwitchToGuest,
  onOpenRoomQr,
}: AurestaOSProps) {
  const {
    state,
    activeOperator,
    syncStatus,
    cloudSyncState,
    cloudUser,
    isOnline,
    pendingCloudModules,
    lastCloudLatencyMs,
    remoteSyncBanner,
    dismissRemoteSyncBanner,
    syncNowToCloud,
  } = useAurestaStore();

  const {
    session,
    isUsingTemporaryDemoAdmin,
    sessionIdleSecondsLeft,
    lockErpSession,
    signOutErpSession,
  } = useSecurityStore();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [handoverModalOpen, setHandoverModalOpen] = useState(false);
  const [handoverRotatedNotice, setHandoverRotatedNotice] = useState<string | null>(null);
  const [compactDensity, setCompactDensity] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(DENSITY_STORAGE_KEY) === 'compact';
    } catch {
      return false;
    }
  });
  const [liveClock, setLiveClock] = useState<string>(() =>
    new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  );

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const quickActionRef = useRef<HTMLDivElement | null>(null);

  // Live 24x7 desk clock (updates every 15s for low CPU footprint)
  useEffect(() => {
    const tick = () =>
      setLiveClock(
        new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      );
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Close Quick Action menu on outside click
  useEffect(() => {
    if (!quickActionOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (quickActionRef.current && !quickActionRef.current.contains(e.target as Node)) {
        setQuickActionOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [quickActionOpen]);

  // Global keyboard shortcuts (Ctrl+K, Shift+/, Alt+1..9/0, Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickActionOpen(false);
        setShortcutsOpen(false);
        setCommandOpen((prev) => !prev);
        return;
      }

      if (e.key === 'Escape') {
        setCommandOpen(false);
        setMobileMenuOpen(false);
        setQuickActionOpen(false);
        setShortcutsOpen(false);
        return;
      }

      if (!inInput && e.key === '?' && e.shiftKey) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (!inInput && e.altKey && !e.ctrlKey && !e.metaKey) {
        const keyUpper = e.key.toUpperCase();
        const found = ALL_MODULES.find((m) => m.shortcut === keyUpper);
        if (found) {
          e.preventDefault();
          onSelectModule(found.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onSelectModule]);

  useEffect(() => {
    if (commandOpen) {
      setPaletteIndex(0);
      window.setTimeout(() => searchInputRef.current?.focus(), 35);
    } else {
      setCommandQuery('');
    }
  }, [commandOpen]);

  const toggleDensity = () => {
    setCompactDensity((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(DENSITY_STORAGE_KEY, next ? 'compact' : 'comfort');
      } catch {
        // ignore storage
      }
      return next;
    });
  };

  const badges = useMemo(() => {
    const pendingKots = state.kots.filter((k) => !k.settled && k.status !== 'served').length;
    const openMaint = state.maintenanceTickets.filter((t) => t.status !== 'Resolved').length;
    const lowStock = state.inventory.filter((i) => i.stock <= i.reorderLevel).length;
    const dirtyRooms = state.rooms.filter((r) => r.status === 'housekeeping').length;
    const openQrRequests = state.conciergeRequests.filter((r) => r.status !== 'Completed').length;
    const activeQrKots = state.kots.filter(
      (k) =>
        !k.settled &&
        k.status !== 'served' &&
        (k.orderSource === 'Room QR' || k.captain === 'Guest QR Order')
    ).length;
    return {
      pos: pendingKots,
      concierge: openQrRequests + activeQrKots,
      housekeeping: openMaint + dirtyRooms + openQrRequests,
      inventory: lowStock,
    } as Partial<Record<OSModule, number>>;
  }, [state.kots, state.maintenanceTickets, state.inventory, state.rooms, state.conciergeRequests]);

  const hasAccess = canRoleAccessModule(activeOperator.role, activeModule);
  const activeMeta = ALL_MODULES.find((m) => m.id === activeModule) ?? ALL_MODULES[0];

  const authorizedRoles = useMemo(
    () =>
      (Object.keys(ROLE_MODULE_ACCESS) as StaffRole[]).filter((role) =>
        ROLE_MODULE_ACCESS[role].includes(activeModule)
      ),
    [activeModule]
  );

  const handleSelectNav = (mod: OSModule) => {
    onSelectModule(mod);
    setMobileMenuOpen(false);
    setCommandOpen(false);
    setQuickActionOpen(false);
  };

  const quickActions = useMemo(
    () => [
      {
        id: 'qa-walkin',
        label: 'Walk-In Check-In & Folios',
        detail: 'Open Front Office PMS',
        icon: BedDouble,
        run: () => handleSelectNav('rooms'),
      },
      {
        id: 'qa-kot',
        label: 'Fire Restaurant / IRD KOT',
        detail: 'Open POS & Kitchen KDS',
        icon: UtensilsCrossed,
        run: () => handleSelectNav('pos'),
      },
      {
        id: 'qa-hk',
        label: 'Housekeeping & MEP Work Order',
        detail: `${badges.housekeeping ?? 0} pending rooms/tickets`,
        icon: Sparkles,
        run: () => handleSelectNav('housekeeping'),
      },
      {
        id: 'qa-banquet',
        label: 'New Banquet Inquiry / BEO',
        detail: 'Grand Ballroom Master Calendar',
        icon: CalendarDays,
        run: () => handleSelectNav('banquet'),
      },
      {
        id: 'qa-audit',
        label: 'Run Night Audit & GST Ledger',
        detail: `Biz Date ${state.businessDate}`,
        icon: Moon,
        run: () => handleSelectNav('finance'),
      },
      {
        id: 'qa-admin',
        label: 'Admin Panel (Menu, Rates & Cloud)',
        detail: 'White-label masters & Hostinger',
        icon: Settings,
        run: () => handleSelectNav('settings'),
      },
    ],
    [badges.housekeeping, state.businessDate]
  );

  // Unified flat list for keyboard-navigable Command Palette (ArrowUp / ArrowDown / Enter)
  const paletteItems = useMemo<PaletteOption[]>(() => {
    const q = commandQuery.trim().toLowerCase();
    const list: PaletteOption[] = [];

    if (!q || 'sync cloud firebase push walkin kot audit'.includes(q)) {
      if (cloudUser) {
        list.push({
          id: 'act-sync-now',
          section: 'Quick Actions',
          title: 'Push Live Changes to Firebase Now',
          subtitle:
            pendingCloudModules > 0
              ? `${pendingCloudModules} queued module(s) ready`
              : 'Force full cloud synchronization',
          meta: 'Cloud',
          onSelect: () => {
            setCommandOpen(false);
            void syncNowToCloud();
          },
        });
      }
      list.push({
        id: 'act-toggle-density',
        section: 'Quick Actions',
        title: compactDensity ? 'Switch to Comfort Spacing' : 'Switch to High-Density Compact Mode',
        subtitle: 'Adjust table and workspace density for 24×7 shifts',
        meta: 'Display',
        onSelect: () => {
          toggleDensity();
          setCommandOpen(false);
        },
      });
    }

    ALL_MODULES.filter((m) => {
      if (!q) return true;
      return (
        m.label.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q) ||
        m.keywords.includes(q)
      );
    }).forEach((mod) => {
      const allowed = canRoleAccessModule(activeOperator.role, mod.id);
      list.push({
        id: `mod-${mod.id}`,
        section: 'ERP Modules',
        title: mod.label,
        subtitle: `${mod.department} · Alt+${mod.shortcut}`,
        meta: allowed ? undefined : 'Restricted',
        onSelect: () => handleSelectNav(mod.id),
      });
    });

    state.rooms
      .filter((r) => {
        if (!q) return r.status === 'occupied';
        return (
          r.number.toLowerCase().includes(q) ||
          (r.currentGuest?.guestName.toLowerCase().includes(q) ?? false) ||
          r.status.includes(q)
        );
      })
      .slice(0, 5)
      .forEach((room) => {
        list.push({
          id: `rm-${room.number}`,
          section: 'Live Rooms',
          title: `Room ${room.number} · ${room.currentGuest?.guestName ?? 'Vacant / Ready'}`,
          subtitle: `Floor ${room.floor} · ${room.status.replace('_', ' ')}`,
          meta: room.currentGuest ? `Out ${room.currentGuest.checkOut}` : 'Open PMS',
          onSelect: () => handleSelectNav('rooms'),
        });
      });

    if (q.length >= 2) {
      state.menuItems
        .filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.category.toLowerCase().includes(q) ||
            m.cuisine.toLowerCase().includes(q)
        )
        .slice(0, 4)
        .forEach((dish) => {
          list.push({
            id: `dish-${dish.id}`,
            section: 'Menu Catalog',
            title: dish.name,
            subtitle: `${dish.category} · ${dish.cuisine}`,
            meta: formatINR(dish.price),
            onSelect: () => handleSelectNav('pos'),
          });
        });
    }

    return list;
  }, [
    commandQuery,
    cloudUser,
    pendingCloudModules,
    compactDensity,
    activeOperator.role,
    state.rooms,
    state.menuItems,
  ]);

  useEffect(() => {
    setPaletteIndex(0);
  }, [commandQuery]);

  const handlePaletteKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (paletteItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setPaletteIndex((prev) => (prev + 1) % paletteItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setPaletteIndex((prev) => (prev - 1 + paletteItems.length) % paletteItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      paletteItems[paletteIndex]?.onSelect();
    }
  };

  const renderSidebarContent = (compact: boolean) => (
    <div className="flex flex-col h-full bg-[#0B0B0E] border-r border-white/10">
      {/* Brand Lockup */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => handleSelectNav('dashboard')}
          className="flex items-center gap-2.5 min-w-0 text-left focus-visible:outline-2 focus-visible:outline-[#C8A24A]"
        >
          <AurestaCrest className="w-5 h-7 shrink-0" />
          {!compact && (
            <span
              data-testid="brand-header-wordmark"
              className="font-ceremonial text-[15px] tracking-[0.12em] uppercase text-[#F6F2EA] truncate"
            >
              {state.propertyConfig.hotelName}
            </span>
          )}
        </button>

        {!compact && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            aria-label="Collapse sidebar"
            className="hidden lg:inline-flex p-1.5 text-[#F6F2EA]/50 hover:text-[#E6CA7E] transition-colors"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Grouped Department Navigation with Fluid Spring Highlight */}
      <nav
        aria-label="AurestaOS Enterprise Module Dock"
        className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5"
      >
        {SIDEBAR_GROUPS.map((section) => (
          <div key={section.group} className="space-y-0.5">
            {!compact && (
              <p className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#F6F2EA]/38">
                {section.group}
              </p>
            )}
            {section.items.map((mod) => {
              const Icon = mod.icon;
              const active = activeModule === mod.id;
              const count = badges[mod.id];
              const permitted = canRoleAccessModule(activeOperator.role, mod.id);
              return (
                <button
                  key={mod.id}
                  type="button"
                  title={compact ? `${mod.label} — ${mod.plainHelp} (Alt+${mod.shortcut})` : undefined}
                  data-testid={`erp-nav-${mod.id}`}
                  onClick={() => handleSelectNav(mod.id)}
                  className={`relative w-full flex items-center ${
                    compact ? 'justify-center px-2 py-2.5' : 'justify-between px-2.5 py-2'
                  } text-left transition-colors group ${
                    active
                      ? 'text-[#08080A] font-semibold'
                      : permitted
                      ? 'text-[#F6F2EA]/82 hover:text-[#F6F2EA] hover:bg-white/[0.04]'
                      : 'text-[#F6F2EA]/35 hover:bg-white/[0.02]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="erp-sidebar-active"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-0 bg-gold-satin shadow-[0_6px_18px_rgba(200,162,74,0.22)]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-2.5 min-w-0">
                    {permitted ? (
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-[#08080A]' : 'text-[#C8A24A]/85 group-hover:text-[#E6CA7E]'
                        }`}
                      />
                    ) : (
                      <Lock className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    )}
                    {!compact && (
                      <span className="min-w-0 flex flex-col">
                        <span className="text-xs leading-tight truncate">{mod.label}</span>
                        <span
                          className={`text-[10px] leading-tight truncate mt-0.5 ${
                            active
                              ? 'text-[#08080A]/75 font-medium'
                              : 'text-[#F6F2EA]/42 group-hover:text-[#F6F2EA]/68 font-normal'
                          }`}
                        >
                          {mod.plainHelp}
                        </span>
                      </span>
                    )}
                  </span>
                  {!compact && typeof count === 'number' && count > 0 && permitted && (
                    <span
                      className={`relative z-10 font-mono text-[10px] px-1.5 py-0.5 tabular-nums shrink-0 ${
                        active ? 'bg-[#08080A]/20 text-[#08080A] font-bold' : 'text-[#E6CA7E]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Direct Admin Footer: Windows Serverless Install + Local/Cloud DB + Role Switcher */}
      <div className="p-3 border-t border-white/10 space-y-2 shrink-0 bg-[#08080A]">
        <WindowsInstallButton compact={compact} />

        {/* Live Local IndexedDB / Firebase Cloud Control */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="erp-cloud-sync-btn"
            onClick={() => handleSelectNav('settings')}
            title="Local IndexedDB & Live Firebase Sync Settings"
            className={`glass-hover-btn flex-1 inline-flex items-center ${
              compact ? 'justify-center px-2' : 'justify-between px-2.5'
            } py-2 border text-[11px] font-mono transition-colors ${
              !isOnline
                ? 'bg-rose-950/40 border-rose-500/45 text-rose-300'
                : cloudSyncState === 'synced'
                ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-300'
                : cloudSyncState === 'connecting'
                ? 'bg-amber-950/35 border-amber-500/35 text-amber-300'
                : 'bg-[#121215] border-[#C8A24A]/30 text-[#E6CA7E] hover:border-[#C8A24A]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              {!isOnline ? (
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
              ) : cloudSyncState === 'synced' ? (
                <Cloud className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <CloudOff className="w-3.5 h-3.5 shrink-0" />
              )}
              {!compact && (
                <span className="truncate">
                  {!isOnline
                    ? `Offline (${pendingCloudModules} queued)`
                    : cloudSyncState === 'synced'
                    ? lastCloudLatencyMs
                      ? `Live · ${lastCloudLatencyMs}ms`
                      : 'Firebase Live'
                    : cloudSyncState === 'connecting'
                    ? 'Syncing…'
                    : 'Local DB · Offline'}
                </span>
              )}
            </span>
            {!compact && (
              <span className="text-[10px] opacity-70 tabular-nums">{state.lastSyncedAt}</span>
            )}
          </button>

          {!compact && cloudUser && (
            <button
              type="button"
              onClick={() => void syncNowToCloud()}
              aria-label="Push live changes to Firebase now"
              title="Push live changes to Firebase now"
              className="p-2 border border-white/15 bg-[#121215] text-[#E6CA7E] hover:border-[#C8A24A] transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  syncStatus === 'syncing' || cloudSyncState === 'connecting' ? 'animate-spin' : ''
                }`}
              />
            </button>
          )}
        </div>

        {/* Authenticated Desk Operator Card (Password / Quick-PIN / SSO protected) */}
        {!compact ? (
          <div className="p-2.5 bg-[#121215] border border-white/12 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] text-[#E6CA7E] uppercase tracking-[0.14em] inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 shrink-0" />
                  <span className="truncate">{session?.role ?? activeOperator.role}</span>
                </p>
                <p
                  data-testid="erp-authenticated-operator"
                  className="text-xs font-medium text-[#F6F2EA] truncate mt-0.5"
                >
                  {session?.displayName ?? activeOperator.fullName}
                </p>
              </div>
              <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 border border-emerald-500/35 text-emerald-300 bg-emerald-950/35 shrink-0">
                {session?.authMethod === 'pin'
                  ? 'PIN'
                  : session?.authMethod === 'google'
                  ? 'SSO'
                  : 'Vault'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/10">
              <button
                type="button"
                data-testid="erp-sidebar-lock-btn"
                onClick={() => void lockErpSession()}
                className="glass-hover-btn flex-1 py-1.5 px-2 bg-[#0A0A0C] border border-[#C8A24A]/35 text-[#E6CA7E] text-[10px] font-medium uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1"
              >
                <Lock className="w-3 h-3" />
                Lock / Switch
              </button>
              <button
                type="button"
                data-testid="erp-sidebar-signout-btn"
                onClick={() => void signOutErpSession()}
                title="Sign Out of ERP"
                aria-label="Sign Out of ERP"
                className="p-1.5 bg-[#0A0A0C] border border-white/15 text-[#F6F2EA]/60 hover:text-rose-300 hover:border-rose-500/40 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            aria-label="Expand sidebar"
            className="w-full flex justify-center py-2 text-[#F6F2EA]/60 hover:text-[#E6CA7E] border border-white/10"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  // Enforce authenticated ERP session before rendering management workspace
  if (!session) {
    return <AdminAuthGate onBackToGuest={onSwitchToGuest} />;
  }

  return (
    <div className={`min-h-screen bg-[#08080A] text-[#F6F2EA] flex ${compactDensity ? 'erp-compact' : ''}`}>
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen z-30 transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[252px]'
        }`}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Slide-Out Sidebar Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-[272px] max-w-[84vw] h-full"
            >
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-3 right-3 z-20 p-1.5 text-[#F6F2EA]/70 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              {renderSidebarContent(false)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen erp-workspace-bg">
        {/* Clean Single-Row Enterprise Workspace Top Bar */}
        <header className="sticky top-0 z-20 h-14 bg-[#0B0B0E]/95 backdrop-blur-md border-b border-white/10 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Mobile Drawer Button + Contextual Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open ERP menu"
              data-testid="mobile-erp-menu-btn"
              className="lg:hidden p-2 -ml-1 text-[#F6F2EA]/80 hover:text-[#E6CA7E] border border-white/15"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 text-xs min-w-0">
              <span className="hidden sm:inline text-[#F6F2EA]/45 truncate max-w-[150px]">
                {state.propertyConfig.hotelName}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-white/25 hidden sm:inline shrink-0" />
              <span className="hidden md:inline text-[#F6F2EA]/55 whitespace-nowrap">
                {activeMeta.department}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-white/25 hidden md:inline shrink-0" />
              <span className="text-[#F6F2EA] font-medium truncate">{activeMeta.label}</span>
            </div>
          </div>

          {/* Right: Quick Search, Quick Action Menu, Live Clock/BizDate, Density & Site Link */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              data-testid="erp-command-search-btn"
              onClick={() => setCommandOpen(true)}
              className="glass-hover-btn inline-flex items-center gap-2 px-3 py-1.5 bg-[#121215] border border-white/15 hover:border-[#C8A24A]/60 text-xs text-[#F6F2EA]/70 hover:text-[#F6F2EA] transition-colors whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5 text-[#C8A24A]" />
              <span className="hidden sm:inline">Search…</span>
              <span className="hidden md:inline font-mono text-[10px] text-[#F6F2EA]/45 border border-white/15 px-1.5">
                Ctrl K
              </span>
            </button>

            {/* + Quick Action Dropdown for 1-click 24x7 desk jumps */}
            <div className="relative" ref={quickActionRef}>
              <button
                type="button"
                data-testid="erp-quick-action-btn"
                onClick={() => setQuickActionOpen((o) => !o)}
                aria-expanded={quickActionOpen}
                className="btn-luxury-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quick Action</span>
              </button>

              <AnimatePresence>
                {quickActionOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    data-testid="erp-quick-action-menu"
                    className="absolute right-0 mt-2 w-72 bg-[#121215] border border-[#C8A24A]/40 shadow-[0_20px_50px_rgba(0,0,0,0.7)] py-1.5 z-40"
                  >
                    <p className="px-3.5 py-1.5 text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E] border-b border-white/10">
                      Instant 24×7 Desk Actions
                    </p>
                    {quickActions.map((act) => {
                      const Icon = act.icon;
                      return (
                        <button
                          key={act.id}
                          type="button"
                          onClick={act.run}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-white/[0.05] flex items-center gap-3 transition-colors"
                        >
                          <Icon className="w-4 h-4 text-[#C8A24A] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#F6F2EA] truncate">
                              {act.label}
                            </p>
                            <p className="text-[10px] text-[#F6F2EA]/50 truncate">{act.detail}</p>
                          </div>
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="hidden xl:flex items-center gap-2 text-[11px] font-mono text-[#F6F2EA]/55 tabular-nums whitespace-nowrap px-1">
              <span className="text-[#E6CA7E]">Biz {state.businessDate}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#C8A24A]/80" />
                {liveClock}
              </span>
            </div>

            <button
              type="button"
              data-testid="erp-density-toggle"
              onClick={toggleDensity}
              title={compactDensity ? 'Switch to Comfort Spacing' : 'Switch to Compact Density'}
              aria-label={compactDensity ? 'Switch to Comfort Spacing' : 'Switch to Compact Density'}
              className={`hidden md:inline-flex items-center justify-center p-1.5 border transition-colors ${
                compactDensity
                  ? 'border-[#C8A24A]/60 text-[#E6CA7E] bg-[#C8A24A]/10'
                  : 'border-white/15 text-[#F6F2EA]/60 hover:text-[#E6CA7E] hover:border-[#C8A24A]/40'
              }`}
            >
              {compactDensity ? (
                <Maximize2 className="w-3.5 h-3.5" />
              ) : (
                <Minimize2 className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              data-testid="erp-shortcuts-btn"
              onClick={() => setShortcutsOpen(true)}
              title="Keyboard Shortcuts (Shift + ?)"
              aria-label="Keyboard Shortcuts"
              className="hidden lg:inline-flex items-center justify-center p-1.5 border border-white/15 text-[#F6F2EA]/60 hover:text-[#E6CA7E] hover:border-[#C8A24A]/40 transition-colors"
            >
              <Keyboard className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              data-testid="erp-lock-terminal-btn"
              onClick={() => void lockErpSession()}
              title={`Lock Terminal (Auto-locks in ${Math.max(1, Math.ceil(sessionIdleSecondsLeft / 60))}m)`}
              aria-label="Lock ERP terminal"
              className="glass-hover-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-white/15 text-[#F6F2EA]/75 hover:text-[#E6CA7E] hover:border-[#C8A24A]/50 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5 text-[#E6CA7E]" />
              <span className="hidden lg:inline">Lock</span>
            </button>

            {onSwitchToGuest && (
              <button
                type="button"
                data-testid="switch-to-guest-site-btn"
                onClick={onSwitchToGuest}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#C8A24A]/50 text-[#E6CA7E] hover:bg-[#C8A24A] hover:text-[#08080A] transition-colors text-[11px] font-semibold uppercase tracking-[0.12em] whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3 h-3" />
                <span className="hidden sm:inline">Guest Site</span>
                <span className="sm:hidden">Site</span>
              </button>
            )}
          </div>
        </header>

        {/* Pre-Handover Reminder Banner when Temporary Staging Admin ID is Active */}
        {isUsingTemporaryDemoAdmin && (
          <div
            role="status"
            data-testid="demo-handover-reminder-banner"
            className="bg-amber-950/45 border-b border-amber-500/35 px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100"
          >
            <div className="flex items-center gap-2 min-w-0">
              <KeyRound className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">
                <strong className="text-amber-300">Client Handover Reminder:</strong> Temporary
                admin ID{' '}
                <span className="font-mono text-amber-200">{TEMP_STAGING_ADMIN.username}</span> &amp;
                one-click login are active. Change ID &amp; password before delivering to client.
              </span>
            </div>
            <button
              type="button"
              data-testid="open-handover-rotate-btn"
              onClick={() => setHandoverModalOpen(true)}
              className="px-3 py-1 bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-amber-200 hover:text-white text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors whitespace-nowrap shrink-0"
            >
              Set Client ID &amp; Password
            </button>
          </div>
        )}

        {/* Confirmation Banner once Client Production Credentials Replace Dummy Staging Login */}
        {handoverRotatedNotice && (
          <div
            role="status"
            data-testid="handover-rotated-success-banner"
            className="bg-emerald-950/50 border-b border-emerald-500/40 px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-3 text-xs text-emerald-100"
          >
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">
                Production credentials saved for{' '}
                <strong className="font-mono text-emerald-300">{handoverRotatedNotice}</strong>.
                One-click staging login has been permanently disabled.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setHandoverRotatedNotice(null)}
              aria-label="Dismiss credential update confirmation"
              className="p-1 text-emerald-200/70 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* PWA Offline Continuity Banner */}
        {!isOnline && (
          <div
            role="status"
            data-testid="erp-offline-banner"
            className="bg-amber-950/60 border-b border-amber-500/35 px-4 sm:px-6 py-2 flex items-center justify-between gap-3 text-xs text-amber-200"
          >
            <div className="flex items-center gap-2 min-w-0">
              <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">
                Offline Mode Active — All check-ins, KOTs &amp; GST invoices are saving safely to
                local IndexedDB on this device.
              </span>
            </div>
            {pendingCloudModules > 0 && (
              <span className="font-mono text-[10px] text-amber-300 shrink-0">
                {pendingCloudModules} queued
              </span>
            )}
          </div>
        )}

        {/* Active Module Viewport with RBAC Guard, Lazy Suspense & Smooth Motion */}
        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-7 pb-24 md:pb-8">
          {!hasAccess ? (
            <div
              data-testid="rbac-access-restricted"
              className="max-w-xl mx-auto my-12 erp-panel border-[#C8A24A]/35 p-8 text-center space-y-5"
            >
              <div className="w-12 h-12 mx-auto bg-[#0A0A0B] border border-[#C8A24A]/40 flex items-center justify-center">
                <Lock className="w-5 h-5 text-[#C8A24A]" />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#C8A24A]">
                  Role-Based Access Control (RBAC)
                </p>
                <h2 className="font-serif text-3xl text-[#F8F5F0] mt-1">
                  {activeMeta.label} Access Restricted
                </h2>
                <p className="text-xs text-[#F8F5F0]/65 mt-2 leading-relaxed">
                  Signed-in desk operator{' '}
                  <strong className="text-[#F8F5F0]">{activeOperator.fullName}</strong> (
                  <span className="text-[#E6CA7E] font-mono">{activeOperator.role}</span>) does not
                  have permission to access this workspace.
                </p>
                <p className="text-[11px] text-[#F8F5F0]/50 mt-2">
                  Authorized roles:{' '}
                  <span className="font-mono text-[#E6CA7E]">{authorizedRoles.join(' · ')}</span>
                </p>
              </div>

              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  data-testid="rbac-lock-switch-btn"
                  onClick={() => void lockErpSession()}
                  className="glass-hover-btn px-4 py-2.5 bg-[#0A0A0B] border border-[#C8A24A]/45 text-[#E6CA7E] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Lock &amp; Sign In as Authorized Role
                </button>

                <button
                  type="button"
                  onClick={() => onSelectModule('dashboard')}
                  className="px-5 py-2.5 bg-[#C8A24A] text-[#0A0A0B] hover:bg-[#E6CA7E] text-xs font-semibold uppercase tracking-[0.14em]"
                >
                  Return to Command Center
                </button>
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeModule}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
              >
                <Suspense fallback={<ModuleLoadingSkeleton />}>
                  {activeModule === 'dashboard' && (
                    <CommandDashboard onNavigateModule={onSelectModule} />
                  )}
                  {activeModule === 'rooms' && <RoomRackPMS />}
                  {activeModule === 'housekeeping' && <HousekeepingModule />}
                  {activeModule === 'pos' && <RestaurantPosKds />}
                  {activeModule === 'concierge' && (
                    <QrConciergeHub
                      onNavigateModule={onSelectModule}
                      onPreviewRoomQr={onOpenRoomQr}
                    />
                  )}
                  {activeModule === 'channels' && <ChannelManager />}
                  {activeModule === 'inventory' && <MaterialsProcurement />}
                  {activeModule === 'banquet' && <BanquetManager />}
                  {activeModule === 'crm' && <GuestCrmModule />}
                  {activeModule === 'finance' && <NightAuditFinance />}
                  {activeModule === 'whatsapp' && <WhatsAppHub />}
                  {activeModule === 'settings' && <PropertySetupModule />}
                </Suspense>
              </motion.div>
            </AnimatePresence>
          )}
        </main>

        {/* Mobile Phone PWA Bottom Navigation Dock */}
        <nav
          aria-label="Mobile ERP Navigation"
          data-testid="mobile-pwa-bottom-dock"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0B0B0E]/96 backdrop-blur-xl border-t border-[#C8A24A]/25 px-2 py-1.5 grid grid-cols-5 gap-1 shadow-[0_-12px_32px_rgba(0,0,0,0.65)]"
        >
          {(
            [
              { id: 'dashboard' as OSModule, label: 'Home', icon: LayoutDashboard },
              { id: 'rooms' as OSModule, label: 'Rooms', icon: BedDouble },
              { id: 'pos' as OSModule, label: 'POS', icon: UtensilsCrossed },
              { id: 'housekeeping' as OSModule, label: 'HK', icon: Sparkles },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeModule === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectNav(tab.id)}
                className={`flex flex-col items-center justify-center py-1.5 text-[10px] font-medium transition-colors ${
                  active
                    ? 'text-[#E6CA7E] bg-[#C8A24A]/12 border border-[#C8A24A]/35'
                    : 'text-[#F6F2EA]/65 hover:text-[#F6F2EA]'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center py-1.5 text-[10px] font-medium text-[#F6F2EA]/65 hover:text-[#E6CA7E]"
          >
            <Menu className="w-4 h-4 mb-0.5" />
            <span>More</span>
          </button>
        </nav>
      </div>

      {/* Real-Time Multi-Desk Firebase Sync Toast */}
      <AnimatePresence>
        {remoteSyncBanner && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.18 }}
            role="status"
            className="fixed bottom-5 right-5 z-50 max-w-md bg-[#121215] border border-emerald-500/45 shadow-2xl px-4 py-3 flex items-center gap-3 text-xs text-emerald-200"
          >
            <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="leading-snug">{remoteSyncBanner}</span>
            <button
              type="button"
              onClick={dismissRemoteSyncBanner}
              aria-label="Dismiss notification"
              className="p-1 text-emerald-200/60 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Keyboard-Navigable Command Palette (Ctrl+K) */}
      <AnimatePresence>
        {commandOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 backdrop-blur-xs pt-20 px-4"
            role="dialog"
            aria-modal="true"
            aria-label="Quick ERP Command Palette"
            onClick={() => setCommandOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -6 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              data-testid="erp-command-palette"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl bg-[#121215] border border-[#C8A24A]/45 shadow-[0_28px_70px_rgba(0,0,0,0.75)] overflow-hidden"
            >
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
                <Command className="w-4 h-4 text-[#C8A24A] shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  data-testid="erp-command-input"
                  value={commandQuery}
                  onChange={(e) => setCommandQuery(e.target.value)}
                  onKeyDown={handlePaletteKeyDown}
                  placeholder="Jump to module, room number, guest name, dish, or action..."
                  className="flex-1 bg-transparent text-sm text-[#F6F2EA] placeholder:text-[#F6F2EA]/40 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCommandOpen(false)}
                  className="text-xs font-mono text-[#F6F2EA]/45 hover:text-white px-1.5 py-0.5 border border-white/15"
                >
                  ESC
                </button>
              </div>

              <div className="max-h-[410px] overflow-y-auto p-2.5 space-y-1">
                {paletteItems.length === 0 ? (
                  <p className="py-10 text-center text-xs text-[#F6F2EA]/45">
                    No modules, rooms, guests, or dishes match &ldquo;{commandQuery}&rdquo;.
                  </p>
                ) : (
                  paletteItems.map((item, idx) => {
                    const prevSection = idx > 0 ? paletteItems[idx - 1].section : null;
                    const showHeader = item.section !== prevSection;
                    const active = idx === paletteIndex;
                    return (
                      <React.Fragment key={item.id}>
                        {showHeader && (
                          <p className="px-2.5 pt-2.5 pb-1 text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E]">
                            {item.section}
                          </p>
                        )}
                        <button
                          type="button"
                          onMouseEnter={() => setPaletteIndex(idx)}
                          onClick={item.onSelect}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-xs text-left transition-colors ${
                            active
                              ? 'bg-[#C8A24A] text-[#08080A] font-semibold'
                              : 'text-[#F6F2EA] hover:bg-white/[0.05]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate">{item.title}</p>
                            <p
                              className={`text-[10px] truncate ${
                                active ? 'text-[#08080A]/75' : 'text-[#F6F2EA]/45'
                              }`}
                            >
                              {item.subtitle}
                            </p>
                          </div>
                          {item.meta && (
                            <span
                              className={`font-mono text-[10px] shrink-0 tabular-nums ${
                                active ? 'text-[#08080A]' : 'text-[#E6CA7E]'
                              }`}
                            >
                              {item.meta}
                            </span>
                          )}
                        </button>
                      </React.Fragment>
                    );
                  })
                )}
              </div>

              <div className="px-4 py-2 border-t border-white/10 bg-[#0B0B0E] flex items-center justify-between text-[10px] text-[#F6F2EA]/45 font-mono">
                <span>↑↓ Navigate · Enter Open · Esc Close</span>
                <span>24×7 Power Desk</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Keyboard Shortcuts Reference Modal */}
      <AnimatePresence>
        {shortcutsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard Shortcuts Guide"
            onClick={() => setShortcutsOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-[#121215] border border-[#C8A24A]/40 p-6 space-y-5 text-xs"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                    24×7 Manager Speed Controls
                  </p>
                  <h3 className="font-serif text-2xl text-[#F6F2EA] mt-0.5">
                    Keyboard Shortcuts
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShortcutsOpen(false)}
                  aria-label="Close shortcuts guide"
                  className="p-1.5 text-[#F6F2EA]/60 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  ['Ctrl + K', 'Open Quick Command Search'],
                  ['Shift + ?', 'Toggle Keyboard Shortcuts'],
                  ['Alt + 1', 'Command Center'],
                  ['Alt + 2', 'Front Office PMS'],
                  ['Alt + 3', 'Housekeeping & MEP'],
                  ['Alt + 4', 'Channel Manager'],
                  ['Alt + 5', 'POS & Kitchen KDS'],
                  ['Alt + 6', 'Banquet & BEO'],
                  ['Alt + 7', 'Guest CRM & B2B'],
                  ['Alt + 8', 'Night Audit & GST'],
                  ['Alt + 9', 'Stores & GRN'],
                  ['Alt + 0', 'Admin Control Panel'],
                ].map(([keys, desc]) => (
                  <div
                    key={keys}
                    className="flex items-center justify-between px-3 py-2 bg-[#0A0A0B] border border-white/10"
                  >
                    <span className="text-[#F6F2EA]/75">{desc}</span>
                    <kbd className="font-mono text-[10px] text-[#E6CA7E] border border-[#C8A24A]/35 px-1.5 py-0.5">
                      {keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Client Handover Admin Credential Rotation Modal */}
      <ClientHandoverModal
        open={handoverModalOpen}
        onClose={() => setHandoverModalOpen(false)}
        onRotated={(newUser) => setHandoverRotatedNotice(newUser)}
      />
    </div>
  );
}

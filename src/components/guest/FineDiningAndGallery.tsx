import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { CartItem, CuisineType, MenuCategory, MenuItem } from '../../types/hotel';
import { GALLERY_ITEMS, HOTEL_IMAGES } from '../../data/seedData';
import { useAurestaStore } from '../../store/useAurestaStore';
import { useSecurityStore } from '../../store/useSecurityStore';
import { calculateFnbOrderTotals, formatINR } from '../../utils/hotelLogic';
import { AurestaCrest, ImageWithFallback } from '../AurestaLogo';
import {
  BILLING_ITEM_SPRING,
  BILLING_TAP_SPRING,
  SpringCountBadge,
  SpringCurrencyCounter,
} from '../ui/SpringCurrencyCounter';
import {
  GoogleMapsShowcase,
  OFFICIAL_DIRECTIONS_URL,
  OFFICIAL_GOOGLE_MAPS_URL,
} from './GoogleMapsShowcase';
import {
  ArchitecturalRule,
  EditorialReveal,
  KineticHeritageRibbon,
  ParallaxFrame,
} from './ScrollChoreography';
import {
  CornerFiligree,
  GoldTiltCard,
  MagneticWrap,
  SpotlightSurface,
} from './LuxuryEffects';

const CUISINES: ('All' | CuisineType)[] = [
  'All',
  'Bengali & Tripuri Royal',
  'North Indian',
  'Continental',
  'Artisanal Beverages',
];

const COURSE_CHAPTERS: {
  id: MenuCategory;
  roman: string;
  heading: string;
  subtitle: string;
  image: string;
  imageAlt: string;
}[] = [
  {
    id: 'Starters',
    roman: 'Chapter I',
    heading: 'First Impressions & Charcoal Small Plates',
    subtitle: 'Smoked river fish, clay-oven skewers, and botanical chutneys roasted over glowing sal wood.',
    image: HOTEL_IMAGES.menuBhetki,
    imageAlt: 'Smoked Bhetki Paturi unwrapped in banana leaf with Gondhoraj lime and brass cutlery',
  },
  {
    id: 'Main Course',
    roman: 'Chapter II',
    heading: 'Copper Handi & Royal Mains',
    subtitle: 'Slow-braised royal Tripuri curries, 24-hour Dal Auresta, and contemporary plated mains.',
    image: HOTEL_IMAGES.menuHandi,
    imageAlt: 'Hammered copper handi saffron biryani and slow-braised Kosha Mangsho',
  },
  {
    id: 'Indian Breads',
    roman: 'Chapter III',
    heading: 'Clay-Oven Breads & Artisanal Accompaniments',
    subtitle: 'Hand-stretched tandoori rotis, crisp saffron parathas, and roasted garlic naans brushed with cultured ghee.',
    image: HOTEL_IMAGES.fineDining,
    imageAlt: 'The Auresta Kitchen traditional copper handi and clay-oven bread presentation',
  },
  {
    id: 'Desserts',
    roman: 'Chapter IV',
    heading: 'Patisserie & Heritage Sweets',
    subtitle: 'Saffron-steeped rasmalai, terracotta-set mishti doi, and warm spiced confections.',
    image: HOTEL_IMAGES.menuDesserts,
    imageAlt: 'Saffron pistachio baked rasmalai and terracotta mishti doi with Damascus rose petals',
  },
  {
    id: 'Beverages',
    roman: 'Chapter V',
    heading: 'Botanical Infusions & Lounge Elixirs',
    subtitle: 'Single-estate Tripura teas, Gondhoraj coolers, and smoked spice artisanal mocktails.',
    image: HOTEL_IMAGES.brassLounge,
    imageAlt: 'The Onyx and Brass Lounge artisanal evening infusions and tea salon',
  },
];

const SIGNATURE_SERVICES = [
  {
    num: '01',
    title: '24/7 Butler Desk',
    desc: 'Private Agartala itineraries and round-the-clock suite care',
    waPrompt: 'Namaste Butler Desk, I would like to arrange private itinerary assistance and suite preferences.',
  },
  {
    num: '02',
    title: 'Valet & EV Bays',
    desc: 'Covered parking for 180 vehicles with dedicated fast chargers',
    waPrompt: 'Namaste Concierge, please reserve a covered EV charging bay for my arrival at Hotel Auresta.',
  },
  {
    num: '03',
    title: '1 Gbps Fiber Wi-Fi',
    desc: 'Dedicated symmetrical fiber across every suite and ballroom',
    waPrompt: 'Namaste Concierge, I need private VLAN / high-bandwidth setup for an upcoming executive stay.',
  },
  {
    num: '04',
    title: 'IXA Chauffeur Fleet',
    desc: 'Flight-tracked luxury sedan airport transfers in 22 minutes',
    waPrompt: 'Namaste Concierge, I would like to schedule an IXA Airport Chauffeur Sedan transfer.',
  },
  {
    num: '05',
    title: 'Express Silk Care',
    desc: 'Four-hour couture steaming and delicate garment pressing',
    waPrompt: 'Namaste Butler Desk, please arrange four-hour express wedding couture steaming for my suite.',
  },
  {
    num: '06',
    title: 'Executive Salon',
    desc: 'Private 24-seat acoustic boardroom with curated tea service',
    waPrompt: 'Namaste Concierge, I would like to reserve the 24-seat Executive Salon for a private meeting.',
  },
];

export function FineDiningAndGallery({
  onSwitchToOS,
  onOpenGuestAuth,
}: {
  onSwitchToOS: () => void;
  onOpenGuestAuth?: () => void;
}) {
  const { state, fireKotOrder, openWhatsAppModal } = useAurestaStore();
  const { openAuthorConsole } = useSecurityStore();
  const authorTapRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });

  const handleHiddenAuthorTap = () => {
    const now = Date.now();
    if (now - authorTapRef.current.lastAt > 1800) {
      authorTapRef.current = { count: 1, lastAt: now };
    } else {
      authorTapRef.current = { count: authorTapRef.current.count + 1, lastAt: now };
    }
    if (authorTapRef.current.count >= 3) {
      authorTapRef.current = { count: 0, lastAt: 0 };
      openAuthorConsole();
    }
  };

  const [cuisineFilter, setCuisineFilter] = useState<'All' | CuisineType>('All');
  const [courseFilter, setCourseFilter] = useState<'All' | MenuCategory>('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [signatureOnly, setSignatureOnly] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [tastingCurated, setTastingCurated] = useState(false);
  const [qrDrawerOpen, setQrDrawerOpen] = useState(false);
  const [orderMode, setOrderMode] = useState<'room' | 'table'>('room');
  const [selectedTarget, setSelectedTarget] = useState<string>('201');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [kitchenNote, setKitchenNote] = useState('');
  const [dispatchedKotNumber, setDispatchedKotNumber] = useState<string | null>(null);

  const [activeServiceIdx, setActiveServiceIdx] = useState(0);

  const [galleryFilter, setGalleryFilter] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const occupiedRooms = useMemo(
    () => state.rooms.filter((r) => r.status === 'occupied'),
    [state.rooms]
  );

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return state.menuItems.filter((item) => {
      if (cuisineFilter !== 'All' && item.cuisine !== cuisineFilter) return false;
      if (courseFilter !== 'All' && item.category !== courseFilter) return false;
      if (vegOnly && !item.isVeg) return false;
      if (signatureOnly && !item.signature) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q) &&
        !item.cuisine.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.menuItems, cuisineFilter, courseFilter, vegOnly, signatureOnly, menuSearch]);

  const groupedChapters = useMemo(() => {
    return COURSE_CHAPTERS.map((chapter) => ({
      ...chapter,
      items: filteredMenu.filter((item) => item.category === chapter.id),
    })).filter((chapter) => chapter.items.length > 0);
  }, [filteredMenu]);

  const filteredGallery = useMemo(
    () =>
      galleryFilter === 'All'
        ? GALLERY_ITEMS
        : GALLERY_ITEMS.filter((item) => item.category === galleryFilter),
    [galleryFilter]
  );

  const cartTotals = useMemo(() => calculateFnbOrderTotals(cart), [cart]);
  const cartItemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const activeService = SIGNATURE_SERVICES[activeServiceIdx];

  // Keyboard navigation inside Museum Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredGallery.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredGallery.length) % filteredGallery.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, filteredGallery.length]);

  const addToCart = (item: MenuItem) => {
    setDispatchedKotNumber(null);
    setCart((prev) => {
      const exists = prev.find((c) => c.menuItemId === item.id);
      if (exists) {
        return prev.map((c) => (c.menuItemId === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [
        ...prev,
        { menuItemId: item.id, name: item.name, price: item.price, quantity: 1, isVeg: item.isVeg },
      ];
    });
  };

  const updateCartQty = (menuItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.menuItemId === menuItemId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const curateRoyalTasting = () => {
    setDispatchedKotNumber(null);
    // Respect dietary toggle: Vegetarian Royal 3-Course vs. Signature Tripuri Royal 3-Course
    const targetIds = vegOnly ? ['m4', 'm7', 'm14'] : ['m3', 'm5', 'm14'];
    const selected = targetIds
      .map((id) => state.menuItems.find((m) => m.id === id))
      .filter((m): m is MenuItem => Boolean(m));

    setCart((prev) => {
      const next = [...prev];
      for (const dish of selected) {
        const idx = next.findIndex((c) => c.menuItemId === dish.id);
        if (idx === -1) {
          next.push({
            menuItemId: dish.id,
            name: dish.name,
            price: dish.price,
            quantity: 1,
            isVeg: dish.isVeg,
          });
        }
      }
      return next;
    });
    setKitchenNote(
      vegOnly
        ? 'Chef Curated 3-Course Vegetarian Royal Tasting (Course-by-course pacing)'
        : 'Chef Curated 3-Course Royal Tripuri Tasting (Course-by-course pacing)'
    );
    setTastingCurated(true);
    window.setTimeout(() => setTastingCurated(false), 2600);
  };

  const handleSubmitQrOrder = () => {
    if (cart.length === 0) return;
    const kot = fireKotOrder({
      targetType: orderMode,
      targetId: selectedTarget,
      items: cart,
      kitchenNote: kitchenNote || 'Guest QR Pre-Order',
    });
    setDispatchedKotNumber(kot.kotNumber);
    setCart([]);
    setKitchenNote('');
  };

  return (
    <>
      {/* SCROLL-COUPLED IVORY HERITAGE RIBBON */}
      <KineticHeritageRibbon variant="ivory" />

      {/* 03. FINE DINING — EDITORIAL ONLINE RESTAURANT MENU WITH CREATIVE CHAPTER HEADERS */}
      <section
        id="dining"
        data-testid="online-menu-section"
        className="bg-ivory-architectural text-[#171513] py-24 lg:py-32"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          {/* Editorial Dining Masthead & Live Kitchen Banner */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center mb-14">
            <EditorialReveal className="lg:col-span-5 space-y-5">
              <p className="font-ceremonial text-[11px] uppercase tracking-[0.28em] text-[#9B782E]">
                03 · The Auresta Kitchen · Online Dining Menu
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl lg:text-[56px] text-[#171513] font-medium leading-[1.02] text-balance">
                Royal Tripuri Craft,{' '}
                <span className="italic font-normal text-[#8C6A23]">Served to Order</span>
              </h2>
              <ArchitecturalRule tone="light" />
              <p className="text-sm text-[#656057] leading-relaxed">
                Explore our live digital supper &amp; in-room dining menu—smoked river Bhetki
                paturi, bamboo-shoot Mui Borok specialties, and 24-hour Dal Auresta sent straight to
                our kitchen pass.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <MagneticWrap strength={4}>
                  <button
                    type="button"
                    onClick={() => setQrDrawerOpen(true)}
                    className="btn-luxury-obsidian glass-hover-btn inline-flex items-center gap-2.5 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] whitespace-nowrap"
                  >
                    <QrCode className="w-4 h-4 text-[#E6CA7E]" />
                    Open Dining Tray
                    {cartItemCount > 0 && (
                      <span className="font-mono ml-1 text-[#E6CA7E] tabular-nums">
                        ({cartItemCount})
                      </span>
                    )}
                  </button>
                </MagneticWrap>
                <button
                  type="button"
                  onClick={curateRoyalTasting}
                  className="glass-hover-btn inline-flex items-center gap-2 px-5 py-3.5 text-xs uppercase tracking-[0.16em] border border-[#9B782E]/50 bg-[#FAF7F1] text-[#171513] hover:bg-[#171513] hover:text-[#E6CA7E] transition-colors whitespace-nowrap font-medium"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#9B782E]" />
                  {tastingCurated
                    ? '3-Course Tasting Added'
                    : vegOnly
                    ? 'Curate Veg 3-Course'
                    : 'Curate Royal 3-Course'}
                </button>
              </div>
            </EditorialReveal>

            <EditorialReveal delay={0.08} className="lg:col-span-7 relative">
              <div className="grid grid-cols-12 gap-3 items-stretch">
                <div className="col-span-8 relative aspect-[4/3] overflow-hidden bg-[#121215] shadow-[0_22px_54px_rgba(23,21,19,0.16)]">
                  <ParallaxFrame intensity={6} className="w-full h-full">
                    <ImageWithFallback
                      src={HOTEL_IMAGES.menuHandi}
                      alt="Hammered copper handi saffron biryani and royal Kosha Mangsho at The Auresta Kitchen"
                      className="w-full h-full object-cover"
                    />
                  </ParallaxFrame>
                  <CornerFiligree colorClass="border-[#E6CA7E]/55" />
                  <div className="absolute bottom-3.5 left-3.5 bg-[#08080A]/82 backdrop-blur-md px-3.5 py-1.5 border border-[#C8A24A]/35 text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E] tabular-nums z-20">
                    7:00 AM – 11:30 PM · 24/7 Suite Service
                  </div>
                </div>
                <div className="col-span-4 flex flex-col gap-3">
                  <div className="relative flex-1 overflow-hidden bg-[#121215] shadow-[0_14px_34px_rgba(23,21,19,0.14)]">
                    <ImageWithFallback
                      src={HOTEL_IMAGES.menuBhetki}
                      alt="Smoked Bhetki Paturi unwrapped in banana leaf"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="relative flex-1 overflow-hidden bg-[#121215] shadow-[0_14px_34px_rgba(23,21,19,0.14)]">
                    <ImageWithFallback
                      src={HOTEL_IMAGES.menuDesserts}
                      alt="Saffron pistachio baked rasmalai and terracotta mishti doi"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </EditorialReveal>
          </div>

          {/* Interactive Online Menu Navigation, Search & Course Controls */}
          <div className="bg-[#FAF7F1]/90 backdrop-blur-md border border-[#171513]/14 shadow-[0_16px_48px_rgba(23,21,19,0.06)]">
            <div className="p-5 sm:p-7 border-b border-[#171513]/12 space-y-5">
              {/* Top Row: Live Search + Dietary & Signature Toggles */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[#9B782E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    data-testid="online-menu-search"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Search dishes, Bhetki, Dal, Naan, Desserts…"
                    className="w-full pl-10 pr-9 py-2.5 bg-white/85 border border-[#171513]/18 text-sm text-[#171513] placeholder:text-[#656057]/75 focus:outline-none focus:border-[#9B782E]"
                  />
                  {menuSearch && (
                    <button
                      type="button"
                      onClick={() => setMenuSearch('')}
                      aria-label="Clear dish search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#656057] hover:text-[#171513]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    aria-pressed={vegOnly}
                    onClick={() => setVegOnly((v) => !v)}
                    className={`glass-hover-btn px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] border transition-colors whitespace-nowrap ${
                      vegOnly
                        ? 'bg-emerald-900 text-[#F6F2EA] border-emerald-900 font-semibold'
                        : 'bg-white/75 border-[#171513]/20 text-[#171513] hover:border-emerald-800'
                    }`}
                  >
                    {vegOnly ? 'Pure Veg · Active' : 'Pure Vegetarian'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={signatureOnly}
                    onClick={() => setSignatureOnly((s) => !s)}
                    className={`glass-hover-btn px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] border transition-colors whitespace-nowrap ${
                      signatureOnly
                        ? 'bg-[#171513] text-[#E6CA7E] border-[#171513] font-semibold'
                        : 'bg-white/75 border-[#171513]/20 text-[#171513] hover:border-[#9B782E]'
                    }`}
                  >
                    {signatureOnly ? "Chef's Signatures · On" : "Chef's Signatures"}
                  </button>
                  <span className="text-xs font-mono text-[#656057] tabular-nums pl-1">
                    {filteredMenu.length} dishes
                  </span>
                </div>
              </div>

              {/* Second Row: Course Jump Bar + Cuisine Filter */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-4 border-t border-[#171513]/10">
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="tablist"
                  aria-label="Course Chapters"
                >
                  {(['All', ...COURSE_CHAPTERS.map((c) => c.id)] as ('All' | MenuCategory)[]).map(
                    (course) => {
                      const active = courseFilter === course;
                      return (
                        <button
                          key={course}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setCourseFilter(course)}
                          className={`glass-hover-btn px-3.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#171513] text-[#E6CA7E] border-[#171513]'
                              : 'bg-white/60 border-[#171513]/15 text-[#171513]/80 hover:border-[#9B782E]'
                          }`}
                        >
                          {course === 'All' ? 'All Courses' : course}
                        </button>
                      );
                    }
                  )}
                </div>

                <div
                  className="flex flex-wrap items-center gap-5"
                  role="tablist"
                  aria-label="Cuisine Filter"
                >
                  {CUISINES.map((cuisine) => {
                    const active = cuisineFilter === cuisine;
                    return (
                      <button
                        key={cuisine}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCuisineFilter(cuisine)}
                        className={`relative pb-1.5 text-[11px] uppercase tracking-[0.14em] transition-colors whitespace-nowrap ${
                          active
                            ? 'text-[#171513] font-semibold'
                            : 'text-[#656057] hover:text-[#171513]'
                        }`}
                      >
                        {cuisine}
                        {active && (
                          <motion.span
                            layoutId="cuisine-tab-line"
                            className="absolute bottom-0 inset-x-0 h-[2px] bg-[#9B782E]"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Course-by-Course Illustrated Online Menu Chapters */}
            <div className="p-6 sm:p-10 space-y-14">
              {groupedChapters.length === 0 ? (
                <div className="py-14 text-center space-y-3">
                  <p className="font-serif text-2xl text-[#171513]">
                    No dishes match your active filters
                  </p>
                  <p className="text-xs text-[#656057]">
                    Clear search terms or broaden your cuisine and dietary selection.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCuisineFilter('All');
                      setCourseFilter('All');
                      setVegOnly(false);
                      setSignatureOnly(false);
                      setMenuSearch('');
                    }}
                    className="glass-hover-btn px-5 py-2.5 bg-[#171513] text-[#E6CA7E] text-xs uppercase tracking-[0.16em]"
                  >
                    Reset Full Dining Menu
                  </button>
                </div>
              ) : (
                groupedChapters.map((chapter) => (
                  <div key={chapter.id} data-testid={`menu-chapter-${chapter.id}`}>
                    {/* Creative Architectural Chapter Header with Bespoke Culinary Thumbnail */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center pb-6 mb-7 border-b border-[#171513]/15">
                      <div className="md:col-span-3">
                        <div className="relative aspect-[16/10] overflow-hidden bg-[#121215] border border-[#171513]/15">
                          <ImageWithFallback
                            src={chapter.image}
                            alt={chapter.imageAlt}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#08080A]/65 via-transparent to-transparent pointer-events-none" />
                          <span className="absolute bottom-2 left-2.5 font-ceremonial text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                            {chapter.roman}
                          </span>
                        </div>
                      </div>
                      <div className="md:col-span-9 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        <div className="space-y-1.5">
                          <p className="font-ceremonial text-[10px] uppercase tracking-[0.26em] text-[#9B782E]">
                            {chapter.roman} · {chapter.id}
                          </p>
                          <h3 className="font-serif text-3xl sm:text-4xl text-[#171513] font-medium leading-tight">
                            {chapter.heading}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#656057] max-w-2xl leading-relaxed">
                            {chapter.subtitle}
                          </p>
                        </div>
                        <span className="font-mono text-xs text-[#656057] tabular-nums whitespace-nowrap shrink-0">
                          {chapter.items.length} {chapter.items.length === 1 ? 'Course' : 'Selections'}
                        </span>
                      </div>
                    </div>

                    {/* Dish Plates Grid with Glass-on-Hover Surfaces */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {chapter.items.map((item) => {
                        const inCart = cart.find((c) => c.menuItemId === item.id);
                        return (
                          <motion.article
                            key={item.id}
                            layout
                            className="glass-hover-light group bg-white/65 border border-[#171513]/10 p-5 flex flex-col justify-between gap-4"
                          >
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#656057]">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={
                                      item.isVeg
                                        ? 'text-emerald-800 font-semibold'
                                        : 'text-red-900 font-semibold'
                                    }
                                  >
                                    {item.isVeg ? 'Veg' : 'Non-Veg'}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{item.cuisine}</span>
                                  {item.signature && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-[#9B782E] font-semibold">
                                        Chef&rsquo;s Signature
                                      </span>
                                    </>
                                  )}
                                </div>
                                <span className="font-mono text-[10px] text-[#656057] tabular-nums">
                                  ~{item.prepMinutes} mins
                                </span>
                              </div>

                              <div className="flex items-baseline justify-between gap-3 mt-2">
                                <h4 className="font-serif text-[23px] text-[#171513] leading-snug group-hover:text-[#9B782E] transition-colors">
                                  {item.name}
                                </h4>
                                <span className="font-mono text-base font-semibold text-[#171513] tabular-nums shrink-0">
                                  {formatINR(item.price)}
                                </span>
                              </div>

                              <p className="text-xs text-[#656057] mt-1.5 leading-relaxed">
                                {item.description}
                              </p>
                            </div>

                            <div className="flex items-center justify-between pt-3 border-t border-dotted border-[#171513]/15">
                              <span className="text-[11px] text-[#656057]/80">
                                Live Kitchen KDS · Made fresh
                              </span>

                              {inCart ? (
                                <div className="inline-flex items-center border border-[#171513] bg-[#FAF7F1]">
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(item.id, -1)}
                                    aria-label={`Remove one ${item.name}`}
                                    className="px-2.5 py-1.5 hover:bg-[#EBE4D6] transition-colors"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="px-3 text-xs font-mono font-semibold tabular-nums">
                                    {inCart.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(item.id, 1)}
                                    aria-label={`Add one ${item.name}`}
                                    className="px-2.5 py-1.5 hover:bg-[#EBE4D6] transition-colors"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => addToCart(item)}
                                  className="glass-hover-btn inline-flex items-center gap-1.5 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] bg-[#FAF7F1] border border-[#171513]/25 text-[#171513] hover:bg-[#171513] hover:text-[#E6CA7E] hover:border-[#171513]"
                                >
                                  <Plus className="w-3 h-3" />
                                  Add to Tray
                                </button>
                              )}
                            </div>
                          </motion.article>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}

              {/* Smooth Frosted Glass Live Dining Tray Strip when Dishes are Selected */}
              <AnimatePresence>
                {cartItemCount > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.22 }}
                    className="sticky bottom-4 z-30 glass-hover-panel bg-[#0A0A0D]/92 backdrop-blur-xl text-[#F6F2EA] border border-[#C8A24A]/45 px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-[0_24px_60px_rgba(0,0,0,0.5)]"
                  >
                    <div className="flex items-center gap-3 text-xs">
                      <ShoppingBag className="w-4 h-4 text-[#E6CA7E]" />
                      <span className="tabular-nums">
                        <strong className="font-mono text-[#E6CA7E]">{cartItemCount}</strong>{' '}
                        dish{cartItemCount > 1 ? 'es' : ''} in dining tray ·{' '}
                        <strong className="font-mono text-[#F6F2EA]">
                          {formatINR(cartTotals.total)}
                        </strong>{' '}
                        <span className="text-[#F6F2EA]/55">(incl. 5% GST)</span>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQrDrawerOpen(true)}
                      className="btn-luxury-gold inline-flex items-center gap-2 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] whitespace-nowrap"
                    >
                      Review &amp; Dispatch to Kitchen
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE ATMOSPHERIC INTERLUDE — THE BRASS LOUNGE & HOUSE PRIVILEGES */}
      <section className="bg-[#0B0B0D] text-[#F6F2EA] border-y border-[#C8A24A]/25">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 relative min-h-[360px] lg:min-h-[560px] overflow-hidden">
            <ParallaxFrame intensity={7} className="w-full h-full min-h-[360px] lg:min-h-[560px]">
              <ImageWithFallback
                src={HOTEL_IMAGES.brassLounge}
                alt="The Brass Lounge evening onyx bar and tea salon at Hotel Auresta Agartala"
                className="w-full h-full object-cover"
              />
            </ParallaxFrame>
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/85 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#0B0B0D]/75 pointer-events-none" />
            <CornerFiligree colorClass="border-[#E6CA7E]/45" />
            <EditorialReveal className="absolute bottom-7 left-7 right-7 z-20">
              <p className="font-ceremonial text-[11px] uppercase tracking-[0.26em] text-[#E6CA7E]">
                The Onyx &amp; Brass Lounge
              </p>
              <p className="font-serif text-3xl sm:text-4xl text-[#F6F2EA] mt-1 font-medium">
                Unwind in Candlelit <span className="italic font-normal text-gold-gradient">Serenity</span>
              </p>
            </EditorialReveal>
          </div>

          <SpotlightSurface className="lg:col-span-6 bg-obsidian-ambient flex flex-col justify-center">
            <CornerFiligree colorClass="border-[#E6CA7E]/30" />
            <EditorialReveal delay={0.08} className="relative z-10 p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
              <p className="font-ceremonial text-[11px] uppercase tracking-[0.28em] text-[#E6CA7E] mb-2">
                Interactive House Privileges
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-[#F6F2EA] font-medium mb-8">
                Effortless Five-Star <span className="italic font-normal text-gold-gradient">Attentiveness</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {SIGNATURE_SERVICES.map((svc, idx) => {
                  const active = idx === activeServiceIdx;
                  return (
                    <button
                      key={svc.title}
                      type="button"
                      onClick={() => setActiveServiceIdx(idx)}
                      className={`text-left p-4 border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#1A1610] border-[#C8A24A] shadow-[inset_0_1px_0_rgba(230,202,126,0.3)]'
                          : 'bg-white/[0.02] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-serif italic text-sm text-[#E6CA7E]">{svc.num}</span>
                        <h3 className="font-serif text-xl text-[#F6F2EA] font-normal">
                          {svc.title}
                        </h3>
                      </div>
                      <p className="text-xs text-[#F6F2EA]/60 mt-1.5 leading-relaxed">{svc.desc}</p>
                    </button>
                  );
                })}
              </div>

              {/* Direct Concierge Dispatch Bar for Selected Privilege */}
              <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E]">
                    Selected Privilege · {activeService.num}
                  </p>
                  <p className="text-sm text-[#F6F2EA]/85 mt-0.5">{activeService.title}</p>
                </div>
                <MagneticWrap strength={5}>
                  <button
                    type="button"
                    onClick={() =>
                      openWhatsAppModal({
                        title: `Arrange ${activeService.title}`,
                        recipientName: 'Hotel Auresta Butler Desk',
                        recipientPhone: state.whatsappConfig.receptionPhone,
                        triggerType: 'Signature Privilege Request',
                        message: activeService.waPrompt,
                      })
                    }
                    className="btn-luxury-gold inline-flex items-center gap-2 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Request via Concierge
                  </button>
                </MagneticWrap>
              </div>
            </EditorialReveal>
          </SpotlightSurface>
        </div>
      </section>

      {/* 04. BORDERLESS MUSEUM GALLERY WITH ANIMATED FILTERS & FILMSTRIP LIGHTBOX */}
      <section id="gallery" className="bg-[#F6F2EA] text-[#171513] py-24 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <EditorialReveal className="mb-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6">
              <div>
                <p className="font-ceremonial text-[11px] uppercase tracking-[0.28em] text-[#9B782E] mb-2">
                  04 · Visual Chronicle
                </p>
                <h2 className="font-serif text-4xl sm:text-5xl lg:text-[54px] text-[#171513] font-medium">
                  Spaces &amp; <span className="italic font-normal text-[#8C6A23]">Atmosphere</span>
                </h2>
              </div>
              <div className="flex flex-wrap gap-6" role="tablist" aria-label="Gallery Categories">
                {['All', 'Suites', 'Banquet Hall', 'Fine Dining', 'Architecture'].map((cat) => {
                  const active = galleryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setGalleryFilter(cat)}
                      className={`relative pb-2 text-xs uppercase tracking-[0.16em] transition-colors whitespace-nowrap ${
                        active
                          ? 'text-[#171513] font-semibold'
                          : 'text-[#656057] hover:text-[#171513]'
                      }`}
                    >
                      {cat}
                      {active && (
                        <motion.span
                          layoutId="gallery-tab-line"
                          className="absolute bottom-0 inset-x-0 h-[2px] bg-[#9B782E]"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
            <ArchitecturalRule tone="light" />
          </EditorialReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredGallery.map((item, idx) => (
              <GoldTiltCard key={item.id} maxTilt={3.5} className="aspect-[16/10]">
                <motion.button
                  layout
                  initial={{ opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.65,
                    delay: (idx % 3) * 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`Inspect ${item.title}`}
                  className="group relative w-full h-full overflow-hidden bg-[#121215] text-left cursor-pointer shadow-[0_14px_34px_rgba(23,21,19,0.12)]"
                >
                  <ImageWithFallback
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-3 border border-[#E6CA7E]/0 group-hover:border-[#E6CA7E]/55 transition-colors duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#08080A]/85 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-6">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                        {item.category}
                      </p>
                      <p className="font-serif text-xl text-[#F6F2EA] mt-0.5">{item.title}</p>
                    </div>
                  </div>
                </motion.button>
              </GoldTiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* 05. LIVE INTERACTIVE GOOGLE MAPS, PLACES & ROUTES SHOWCASE */}
      <GoogleMapsShowcase />

      {/* FORMAL ARCHITECTURAL FOOTER */}
      <footer className="bg-[#08080A] text-[#F6F2EA] pt-16 pb-24 sm:pb-14 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-14 border-b border-white/10 items-start">
            <div className="lg:col-span-6 space-y-5">
              <div className="flex items-center gap-4">
                <AurestaCrest className="w-9 h-12" />
                <div>
                  <p className="font-serif text-2xl tracking-wide text-[#F6F2EA]">
                    Hotel Auresta &amp; Banquet Hall
                  </p>
                  <p className="text-[11px] text-[#E6CA7E] tracking-[0.22em] uppercase">
                    Timeless Comfort, Endless Hospitality
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-sm text-[#F6F2EA]/75">
                <p className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#C8A24A] shrink-0 mt-0.5" />
                  <span>R7FC+W57, Bardowali, Agartala, Tripura 799003, India</span>
                </p>
                <p className="flex items-center gap-3 tabular-nums">
                  <Phone className="w-4 h-4 text-[#C8A24A] shrink-0" />
                  <a href="tel:+919862044500" className="hover:text-[#E6CA7E] transition-colors">
                    +91 98620 44500 · 24/7 Reservations &amp; Banquet Desk
                  </a>
                </p>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    openWhatsAppModal({
                      title: 'WhatsApp Concierge Desk',
                      recipientName: 'Hotel Auresta Concierge',
                      recipientPhone: state.whatsappConfig.receptionPhone,
                      triggerType: 'Guest Concierge Inquiry',
                      message:
                        'Namaste Hotel Auresta Concierge, I would like assistance with a room reservation / banquet visit in Agartala.',
                    })
                  }
                  className="btn-luxury-gold inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Concierge
                </button>
                <a
                  href="tel:+919862044500"
                  className="inline-flex items-center gap-2 px-5 py-3 border border-white/20 text-[#F6F2EA] text-xs font-medium uppercase tracking-[0.16em] hover:border-[#C8A24A] transition-colors whitespace-nowrap"
                >
                  Direct Call
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 lg:text-right space-y-4">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#E6CA7E]">
                Verified Google Maps Coordinates
              </p>
              <p className="font-mono text-sm text-[#F6F2EA]/85 tabular-nums">
                23.824775° N, 91.2704317° E · Plus Code R7FC+W57
              </p>
              <div className="flex flex-wrap lg:justify-end gap-4 pt-1 text-xs uppercase tracking-[0.16em]">
                <a
                  href={OFFICIAL_GOOGLE_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#E6CA7E] hover:underline underline-offset-4"
                >
                  Google Maps Profile
                </a>
                <a
                  href={OFFICIAL_DIRECTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F6F2EA]/80 hover:text-[#E6CA7E] transition-colors"
                >
                  Directions via Google Maps
                </a>
              </div>
            </div>
          </div>

          <div className="pt-8 sm:pr-40 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F6F2EA]/45">
            <p className="select-none">
              © 2026 Hotel Auresta &amp; Banquet Hall, Agartala · GSTIN 16AABCA9421K1Z8 ·{' '}
              <button
                type="button"
                data-testid="hidden-footer-author-trigger"
                onClick={handleHiddenAuthorTap}
                className="text-[#F6F2EA]/30 hover:text-[#F6F2EA]/55 transition-colors cursor-default"
                aria-label="Author"
              >
                Author
              </button>
            </p>
            <div className="flex items-center gap-6">
              <a href="#suites" className="hover:text-[#E6CA7E] transition-colors">
                Suites
              </a>
              <a href="#banquet" className="hover:text-[#E6CA7E] transition-colors">
                Banquet
              </a>
              <a href="#dining" className="hover:text-[#E6CA7E] transition-colors">
                Dining
              </a>
              {onOpenGuestAuth && (
                <button
                  type="button"
                  data-testid="footer-guest-signin-btn"
                  onClick={onOpenGuestAuth}
                  className="hover:text-[#E6CA7E] transition-colors"
                >
                  Guest Sign-In
                </button>
              )}
              <button
                type="button"
                onClick={onSwitchToOS}
                className="text-[#E6CA7E] hover:underline underline-offset-4"
              >
                AurestaOS
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* QR IN-ROOM / TABLE PRE-ORDER DRAWER */}
      {qrDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-order-title"
        >
          <div className="w-full max-w-md bg-[#F6F2EA] text-[#171513] h-full flex flex-col border-l border-[#C8A24A]/35 shadow-2xl">
            <div className="flex items-center justify-between px-6 py-5 bg-[#08080A] text-[#F6F2EA] border-b border-white/10">
              <div className="flex items-center gap-3">
                <UtensilsCrossed className="w-4 h-4 text-[#E6CA7E]" />
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                    Direct to Kitchen KDS
                  </p>
                  <h3 id="qr-order-title" className="font-serif text-xl">
                    In-Room &amp; Table Order
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQrDrawerOpen(false)}
                aria-label="Close dining tray"
                className="p-2 text-[#F6F2EA]/70 hover:text-[#F6F2EA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex-1 overflow-y-auto space-y-5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setOrderMode('room');
                    if (occupiedRooms[0]) setSelectedTarget(occupiedRooms[0].number);
                  }}
                  className={`py-2.5 text-xs font-semibold uppercase tracking-[0.14em] border ${
                    orderMode === 'room'
                      ? 'bg-[#08080A] text-[#F6F2EA] border-[#08080A]'
                      : 'bg-white text-[#171513] border-[#171513]/20'
                  }`}
                >
                  Deliver to Suite
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOrderMode('table');
                    setSelectedTarget('T2');
                  }}
                  className={`py-2.5 text-xs font-semibold uppercase tracking-[0.14em] border ${
                    orderMode === 'table'
                      ? 'bg-[#08080A] text-[#F6F2EA] border-[#08080A]'
                      : 'bg-white text-[#171513] border-[#171513]/20'
                  }`}
                >
                  Pre-Order Table
                </button>
              </div>

              <div>
                <label htmlFor="qr-target-select" className="block text-xs text-[#656057] mb-1.5">
                  {orderMode === 'room' ? 'Select Active Guest Suite' : 'Select Dining Table'}
                </label>
                <select
                  id="qr-target-select"
                  value={selectedTarget}
                  onChange={(e) => setSelectedTarget(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#171513]/20 text-sm focus:outline-none focus:border-[#C8A24A]"
                >
                  {orderMode === 'room'
                    ? occupiedRooms.map((r) => (
                        <option key={r.number} value={r.number}>
                          Room {r.number} · {r.currentGuest?.guestName ?? 'Guest'}
                        </option>
                      ))
                    : state.tables.map((t) => (
                        <option key={t.id} value={t.id}>
                          Table {t.label} ({t.zone} · {t.seats} Seats)
                        </option>
                      ))}
                </select>
              </div>

              {cart.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-[#171513]/20 bg-[#EBE4D6]/50">
                  <ShoppingBag className="w-6 h-6 text-[#9B782E] mx-auto mb-2" />
                  <p className="text-sm text-[#171513] font-medium">Your dining tray is empty</p>
                  <p className="text-xs text-[#656057] mt-1">
                    Add signature dishes from the menu to send a live KOT to our chefs.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <AnimatePresence initial={false}>
                    {cart.map((item) => (
                      <motion.div
                        key={item.menuItemId}
                        layout
                        initial={{ opacity: 0, x: -12, scale: 0.97 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 16, scale: 0.95 }}
                        transition={BILLING_ITEM_SPRING}
                        className="flex items-center justify-between gap-3 py-2.5 border-b border-[#171513]/10"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{item.name}</p>
                          <p className="text-xs text-[#656057] tabular-nums">
                            {formatINR(item.price)} × {item.quantity}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <motion.button
                            type="button"
                            whileTap={BILLING_TAP_SPRING}
                            onClick={() => updateCartQty(item.menuItemId, -1)}
                            aria-label={`Decrease ${item.name}`}
                            className="p-1 border border-[#171513]/20 bg-white"
                          >
                            <Minus className="w-3 h-3" />
                          </motion.button>
                          <SpringCountBadge count={item.quantity} className="font-mono text-xs" />
                          <motion.button
                            type="button"
                            whileTap={BILLING_TAP_SPRING}
                            onClick={() => updateCartQty(item.menuItemId, 1)}
                            aria-label={`Increase ${item.name}`}
                            className="p-1 border border-[#171513]/20 bg-white"
                          >
                            <Plus className="w-3 h-3" />
                          </motion.button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  <div>
                    <label htmlFor="qr-kitchen-note" className="block text-xs text-[#656057] mb-1">
                      Chef&rsquo;s Preparation Note
                    </label>
                    <input
                      id="qr-kitchen-note"
                      type="text"
                      placeholder="e.g. Less spicy, Jain prep"
                      value={kitchenNote}
                      onChange={(e) => setKitchenNote(e.target.value)}
                      className="w-full px-3.5 py-2 bg-white border border-[#171513]/20 text-sm focus:outline-none focus:border-[#C8A24A]"
                    />
                  </div>

                  <div className="bg-[#EBE4D6] p-4 space-y-1.5 text-sm">
                    <div className="flex justify-between text-[#656057]">
                      <span>Subtotal</span>
                      <SpringCurrencyCounter
                        value={cartTotals.subtotal}
                        className="font-mono"
                        highlightOnIncrease="text-[#8E6A1F]"
                        highlightOnDecrease="text-emerald-700"
                      />
                    </div>
                    <div className="flex justify-between text-xs text-[#656057]">
                      <span>F&amp;B GST (5%)</span>
                      <SpringCurrencyCounter
                        value={cartTotals.gstAmount}
                        className="font-mono"
                        highlightOnIncrease="text-[#8E6A1F]"
                        highlightOnDecrease="text-emerald-700"
                      />
                    </div>
                    <div className="flex justify-between items-baseline font-semibold pt-2 border-t border-[#171513]/15">
                      <span>Total</span>
                      <SpringCurrencyCounter
                        value={cartTotals.total}
                        showDelta
                        className="font-mono"
                        highlightOnIncrease="text-[#8E6A1F]"
                        highlightOnDecrease="text-emerald-700"
                      />
                    </div>
                  </div>
                </div>
              )}

              {dispatchedKotNumber && (
                <div className="p-4 bg-[#08080A] text-[#F6F2EA] border border-[#C8A24A]/40 space-y-2">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#E6CA7E]">
                    Kitchen Ticket Fired
                  </p>
                  <p className="text-sm">
                    Order <strong className="font-mono text-[#E6CA7E]">{dispatchedKotNumber}</strong>{' '}
                    is now live on AurestaOS KDS.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQrDrawerOpen(false);
                      onSwitchToOS();
                    }}
                    className="text-xs text-[#E6CA7E] underline"
                  >
                    Open AurestaOS KDS →
                  </button>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-[#171513]/12 bg-[#EBE4D6]">
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleSubmitQrOrder}
                className="btn-luxury-obsidian w-full py-3.5 disabled:opacity-40 text-xs font-semibold uppercase tracking-[0.18em]"
              >
                Send Order to Kitchen · {formatINR(cartTotals.total)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GALLERY FILMSTRIP LIGHTBOX MODAL WITH KEYBOARD SUPPORT */}
      {lightboxIndex !== null && filteredGallery[lightboxIndex] && (
        <div
          className="fixed inset-0 z-50 bg-black/94 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Photo gallery lightbox"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIndex(null);
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close lightbox"
            className="absolute top-5 right-5 p-3 text-[#F6F2EA]/80 hover:text-[#E6CA7E]"
          >
            <X className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={() =>
              setLightboxIndex((lightboxIndex - 1 + filteredGallery.length) % filteredGallery.length)
            }
            aria-label="Previous photograph"
            className="p-3 text-[#F6F2EA]/80 hover:text-[#E6CA7E] hidden sm:block"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>

          <div className="max-w-4xl w-full space-y-4">
            <div className="aspect-[16/10] bg-[#121215] overflow-hidden border border-[#C8A24A]/30">
              <ImageWithFallback
                src={filteredGallery[lightboxIndex].image}
                alt={filteredGallery[lightboxIndex].title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex items-center justify-between text-[#F6F2EA]">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                  {filteredGallery[lightboxIndex].category}
                </p>
                <p className="font-serif text-2xl mt-0.5">{filteredGallery[lightboxIndex].title}</p>
              </div>
              <span className="font-mono text-xs text-[#F6F2EA]/60 tabular-nums">
                {lightboxIndex + 1} / {filteredGallery.length}
              </span>
            </div>

            {/* Interactive Filmstrip Thumbnails */}
            <div className="flex items-center gap-2 overflow-x-auto pt-1">
              {filteredGallery.map((thumb, idx) => (
                <button
                  key={thumb.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`Jump to ${thumb.title}`}
                  className={`w-20 h-12 shrink-0 overflow-hidden border transition-all ${
                    idx === lightboxIndex
                      ? 'border-[#E6CA7E] opacity-100'
                      : 'border-white/15 opacity-45 hover:opacity-85'
                  }`}
                >
                  <ImageWithFallback
                    src={thumb.image}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLightboxIndex((lightboxIndex + 1) % filteredGallery.length)}
            aria-label="Next photograph"
            className="p-3 text-[#F6F2EA]/80 hover:text-[#E6CA7E] hidden sm:block"
          >
            <ChevronRight className="w-8 h-8" />
          </button>
        </div>
      )}
    </>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, MoveHorizontal, Moon, Sun, X } from 'lucide-react';
import { Room, RoomCategory } from '../../types/hotel';
import { formatINR, getRoomGstRate } from '../../utils/hotelLogic';
import { ImageWithFallback } from '../AurestaLogo';

interface SuiteInspectModalProps {
  category: RoomCategory | null;
  readyRooms: Room[];
  onClose: () => void;
  onReserve: (category: RoomCategory) => void;
}

export function SuiteInspectModal({
  category,
  readyRooms,
  onClose,
  onReserve,
}: SuiteInspectModalProps) {
  const [photoIdx, setPhotoIdx] = useState(0);
  // splitPercent: 0 = full Evening Turndown, 50 = split curtain, 100 = full Morning Daylight
  const [splitPercent, setSplitPercent] = useState(55);
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPhotoIdx(0);
    setSplitPercent(55);
  }, [category?.id]);

  useEffect(() => {
    if (!category) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') setSplitPercent((p) => Math.max(0, p - 8));
      if (e.key === 'ArrowRight') setSplitPercent((p) => Math.min(100, p + 8));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [category, onClose]);

  if (!category) return null;

  const gstRate = getRoomGstRate(category.tariff);

  const updateFromClientX = (clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.min(100, Math.max(0, Math.round(pct))));
  };

  const modeLabel =
    splitPercent >= 92
      ? 'Morning Daylight'
      : splitPercent <= 8
        ? 'Candlelit Evening Turndown'
        : `Daylight ${splitPercent}% · Turndown ${100 - splitPercent}%`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="suite-inspect-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl bg-[#0D0D10] text-[#F6F2EA] border border-[#C8A24A]/35 grid grid-cols-1 lg:grid-cols-12 overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.75)] max-h-[90vh]"
      >
        {/* Left 7 cols: Interactive Draggable Daylight vs Evening Turndown Curtain */}
        <div
          ref={stageRef}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            setDragging(true);
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            updateFromClientX(e.clientX);
          }}
          onPointerUp={(e) => {
            if (!dragging) return;
            setDragging(false);
            e.currentTarget.releasePointerCapture(e.pointerId);
          }}
          className="lg:col-span-7 relative min-h-[300px] lg:min-h-[540px] bg-[#08080A] overflow-hidden select-none touch-none cursor-ew-resize"
        >
          {/* Base Layer: Morning Daylight Architecture */}
          <ImageWithFallback
            src={category.images[photoIdx]}
            alt={`${category.name} in morning daylight`}
            className="w-full h-full object-cover pointer-events-none"
          />

          {/* Clipped Right Layer: Candlelit Evening Turndown Ritual */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ clipPath: `inset(0 0 0 ${splitPercent}%)` }}
          >
            <ImageWithFallback
              src={category.images[photoIdx]}
              alt=""
              className="w-full h-full object-cover brightness-[0.64] contrast-[1.1] saturate-[1.15] sepia-[0.26]"
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#08080A]/75 via-[#4A2D09]/35 to-[#08080A]/55 mix-blend-multiply" />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 72% 45%, rgba(235, 186, 92, 0.24) 0%, transparent 62%)',
              }}
            />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08080A]/82 via-transparent to-[#08080A]/35"
          />

          {/* Sculptural Brushed-Brass Curtain Divider & Drag Medallion */}
          <div
            aria-hidden="true"
            style={{ left: `${splitPercent}%` }}
            className="pointer-events-none absolute inset-y-0 z-10 w-[2px] -translate-x-1/2 bg-gradient-to-b from-[#E6CA7E]/40 via-[#F0D999] to-[#E6CA7E]/40 shadow-[0_0_20px_rgba(230,202,126,0.7)]"
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-[#08080A]/92 border border-[#E6CA7E] shadow-[0_8px_24px_rgba(0,0,0,0.75)] flex items-center justify-center">
              <MoveHorizontal className="w-4 h-4 text-[#E6CA7E]" />
            </div>
          </div>

          {/* Interactive Ambiance Lighting Presets (Quick Snap + Drag Curtain) */}
          <div className="absolute top-4 left-4 z-20 flex items-center gap-1 bg-[#08080A]/92 backdrop-blur-md p-1 border border-[#C8A24A]/35 shadow-lg">
            <button
              type="button"
              onClick={() => setSplitPercent(100)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                splitPercent >= 92
                  ? 'bg-[#E6CA7E] text-[#08080A] font-semibold'
                  : 'text-[#F6F2EA] hover:text-[#E6CA7E]'
              }`}
            >
              <Sun className="w-3 h-3" />
              Daylight
            </button>
            <button
              type="button"
              onClick={() => setSplitPercent(50)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                splitPercent > 8 && splitPercent < 92
                  ? 'bg-[#E6CA7E] text-[#08080A] font-semibold'
                  : 'text-[#F6F2EA] hover:text-[#E6CA7E]'
              }`}
            >
              Split
            </button>
            <button
              type="button"
              onClick={() => setSplitPercent(0)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                splitPercent <= 8
                  ? 'bg-[#E6CA7E] text-[#08080A] font-semibold'
                  : 'text-[#F6F2EA] hover:text-[#E6CA7E]'
              }`}
            >
              <Moon className="w-3 h-3" />
              Turndown
            </button>
          </div>

          {/* Drag Hint Pill top-right */}
          <div className="pointer-events-none absolute top-4 right-4 z-20 hidden sm:block bg-[#08080A]/80 backdrop-blur-sm border border-white/12 px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] text-[#F6F2EA]/75">
            Drag to sweep light
          </div>

          {/* Photo Filmstrip Switcher */}
          <div className="absolute bottom-4 inset-x-4 z-20 flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E] tabular-nums">
                {modeLabel}
              </p>
              <p className="text-xs text-[#F6F2EA]/80 mt-0.5">{category.bedType}</p>
            </div>
            <div className="flex items-center gap-1.5">
              {category.images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setPhotoIdx(i)}
                  aria-label={`Select angle ${i + 1}`}
                  className={`w-12 h-8 overflow-hidden border transition-all cursor-pointer ${
                    photoIdx === i
                      ? 'border-[#E6CA7E] scale-105'
                      : 'border-white/25 opacity-65 hover:opacity-100'
                  }`}
                >
                  <ImageWithFallback
                    src={img}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right 5 cols: Live Suite Dossier & Direct Booking Trigger */}
        <div className="lg:col-span-5 p-7 sm:p-8 flex flex-col justify-between overflow-y-auto bg-obsidian-ambient">
          <div>
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/10">
              <div>
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6CA7E]">
                  Interactive Suite Dossier
                </p>
                <h3
                  id="suite-inspect-title"
                  className="font-serif text-3xl text-[#F6F2EA] mt-1 font-normal"
                >
                  {category.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close suite dossier"
                className="p-2 text-[#F6F2EA]/65 hover:text-[#E6CA7E] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 py-4 border-b border-white/10 text-center">
              <div>
                <p className="font-serif text-lg text-[#E6CA7E] tabular-nums">{category.sizeSqFt}</p>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#F6F2EA]/50">Sq. Ft.</p>
              </div>
              <div className="border-x border-white/10">
                <p className="font-serif text-lg text-[#F6F2EA] tabular-nums">
                  {category.maxAdults} Guests
                </p>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#F6F2EA]/50">Capacity</p>
              </div>
              <div>
                <p className="font-serif text-lg text-emerald-400 tabular-nums">
                  {readyRooms.length} Ready
                </p>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#F6F2EA]/50">Tonight</p>
              </div>
            </div>

            <p className="text-sm text-[#F6F2EA]/75 leading-relaxed mt-5">
              {category.description}
            </p>

            {/* Live Ready Room Numbers Synced from AurestaOS */}
            {readyRooms.length > 0 && (
              <div className="mt-5 p-3.5 bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2 text-xs">
                <span className="text-[#F6F2EA]/60">Ready for Instant Check-In:</span>
                <span className="font-mono text-[#E6CA7E] tabular-nums">
                  {readyRooms.map((r) => `Room ${r.number}`).join(' · ')}
                </span>
              </div>
            )}

            <div className="mt-5 space-y-2">
              {category.amenities.map((amenity) => (
                <div key={amenity} className="flex items-center gap-2.5 text-xs text-[#F6F2EA]/80">
                  <Check className="w-3.5 h-3.5 text-[#C8A24A] shrink-0" />
                  <span>{amenity}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-7 pt-5 border-t border-[#C8A24A]/25 flex items-end justify-between gap-4">
            <div>
              <p className="font-serif text-3xl text-gold-gradient tabular-nums leading-none">
                {formatINR(category.tariff)}
              </p>
              <p className="text-[11px] text-[#F6F2EA]/50 mt-1 tabular-nums">
                per night · +{gstRate}% Indian GST
              </p>
            </div>
            <button
              type="button"
              disabled={readyRooms.length === 0}
              onClick={() => {
                onClose();
                onReserve(category);
              }}
              className="btn-luxury-gold inline-flex items-center gap-2 px-5 py-3.5 disabled:opacity-40 text-xs font-semibold uppercase tracking-[0.18em] whitespace-nowrap cursor-pointer"
            >
              Reserve This Suite
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

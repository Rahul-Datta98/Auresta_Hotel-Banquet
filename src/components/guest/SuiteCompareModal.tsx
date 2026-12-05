import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, Eye, X } from 'lucide-react';
import { Room, RoomCategory } from '../../types/hotel';
import {
  calculateRoomBookingTotals,
  formatINR,
  getRoomGstRate,
} from '../../utils/hotelLogic';
import { ImageWithFallback } from '../AurestaLogo';

interface SuiteCompareModalProps {
  categories: RoomCategory[];
  rooms: Room[];
  nights: number;
  checkIn: string;
  checkOut: string;
  onRemove: (id: RoomCategory['id']) => void;
  onClose: () => void;
  onInspect: (category: RoomCategory) => void;
  onReserve: (category: RoomCategory) => void;
}

export function SuiteCompareModal({
  categories,
  rooms,
  nights,
  checkIn,
  checkOut,
  onRemove,
  onClose,
  onInspect,
  onReserve,
}: SuiteCompareModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (categories.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="suite-compare-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-6xl bg-[#0D0D10] text-[#F6F2EA] border border-[#C8A24A]/35 shadow-[0_32px_90px_rgba(0,0,0,0.8)] max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 sm:px-8 py-5 border-b border-white/10 flex items-center justify-between gap-4 bg-obsidian-ambient">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6CA7E]">
              Architectural Residence Ledger · {checkIn} → {checkOut} ({nights}{' '}
              {nights === 1 ? 'Night' : 'Nights'})
            </p>
            <h3 id="suite-compare-title" className="font-serif text-2xl sm:text-3xl font-normal mt-0.5">
              Side-by-Side Suite Comparison
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close suite comparison"
            className="p-2 text-[#F6F2EA]/65 hover:text-[#E6CA7E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Comparison Columns */}
        <div className="p-6 sm:p-8 overflow-y-auto">
          <div
            className={`grid grid-cols-1 ${
              categories.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
            } gap-6`}
          >
            {categories.map((cat) => {
              const readyRooms = rooms.filter(
                (r) => r.categoryId === cat.id && r.status === 'vacant_clean'
              );
              const gstRate = getRoomGstRate(cat.tariff);
              const totals = calculateRoomBookingTotals(cat.tariff, nights, []);

              return (
                <div
                  key={cat.id}
                  className="bg-white/[0.02] border border-white/12 flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[16/10] bg-[#08080A] overflow-hidden">
                      <ImageWithFallback
                        src={cat.images[0]}
                        alt={cat.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onRemove(cat.id)}
                        aria-label={`Remove ${cat.name} from comparison`}
                        className="absolute top-2.5 right-2.5 bg-[#08080A]/85 border border-white/15 p-1.5 text-[#F6F2EA]/75 hover:text-[#E6CA7E] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <span
                        className={`absolute bottom-2.5 left-2.5 px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.14em] bg-[#08080A]/88 border border-white/15 ${
                          readyRooms.length > 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {readyRooms.length > 0
                          ? `${readyRooms.length} Ready (${readyRooms.map((r) => r.number).join(', ')})`
                          : 'Sold Out'}
                      </span>
                    </div>

                    <div className="p-5 space-y-4">
                      <div>
                        <h4 className="font-serif text-2xl text-[#F6F2EA] font-normal">
                          {cat.name}
                        </h4>
                        <p className="text-xs text-[#F6F2EA]/55 mt-0.5">{cat.tagline}</p>
                      </div>

                      {/* Key Metric Spec Rows */}
                      <dl className="divide-y divide-white/10 border-y border-white/10 text-xs">
                        <div className="py-2.5 flex justify-between gap-2">
                          <dt className="text-[#F6F2EA]/55">Nightly Direct Tariff</dt>
                          <dd className="font-mono text-[#E6CA7E] font-semibold tabular-nums">
                            {formatINR(cat.tariff)} (+{gstRate}% GST)
                          </dd>
                        </div>
                        <div className="py-2.5 flex justify-between gap-2">
                          <dt className="text-[#F6F2EA]/55">
                            Est. {nights}-Night Stay (Incl. GST)
                          </dt>
                          <dd className="font-mono text-[#F6F2EA] font-semibold tabular-nums">
                            {formatINR(totals.grandTotal)}
                          </dd>
                        </div>
                        <div className="py-2.5 flex justify-between gap-2">
                          <dt className="text-[#F6F2EA]/55">Floor Area</dt>
                          <dd className="font-mono text-[#F6F2EA] tabular-nums">
                            {cat.sizeSqFt} sq. ft.
                          </dd>
                        </div>
                        <div className="py-2.5 flex justify-between gap-2">
                          <dt className="text-[#F6F2EA]/55">Max Occupancy</dt>
                          <dd className="text-[#F6F2EA] tabular-nums">
                            {cat.maxAdults} Adults · {cat.maxChildren} Child
                          </dd>
                        </div>
                        <div className="py-2.5 flex justify-between gap-2">
                          <dt className="text-[#F6F2EA]/55">Architectural View</dt>
                          <dd className="text-[#F6F2EA] text-right">{cat.view}</dd>
                        </div>
                      </dl>

                      {/* Privileges */}
                      <div className="space-y-1.5">
                        {cat.amenities.map((amenity) => (
                          <div
                            key={amenity}
                            className="flex items-start gap-2 text-xs text-[#F6F2EA]/75"
                          >
                            <Check className="w-3.5 h-3.5 text-[#C8A24A] shrink-0 mt-0.5" />
                            <span>{amenity}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="p-5 pt-0 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onInspect(cat);
                      }}
                      className="px-3.5 py-3 border border-white/20 text-[#F6F2EA]/85 hover:border-[#C8A24A] hover:text-[#E6CA7E] transition-colors text-[10px] uppercase tracking-[0.16em] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Tour
                    </button>
                    <button
                      type="button"
                      disabled={readyRooms.length === 0}
                      onClick={() => {
                        onClose();
                        onReserve(cat);
                      }}
                      className="flex-1 btn-luxury-gold inline-flex items-center justify-center gap-2 px-4 py-3 disabled:opacity-40 text-[11px] font-semibold uppercase tracking-[0.16em] cursor-pointer"
                    >
                      Reserve Suite
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

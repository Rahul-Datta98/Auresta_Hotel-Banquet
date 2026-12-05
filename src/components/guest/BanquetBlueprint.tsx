import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BanquetLayoutId, DecorTierId } from '../../types/hotel';
import { BANQUET_LAYOUTS } from '../../utils/hotelLogic';

interface BanquetBlueprintProps {
  layoutId: BanquetLayoutId;
  guestCount: number;
  decorTier: DecorTierId;
}

type BlueprintZoneId = 'stage' | 'floor' | 'chandelier' | 'greenrooms' | 'foyer';

interface BlueprintZoneSpec {
  id: BlueprintZoneId;
  code: string;
  label: string;
  shortLabel: string;
  dimensions: string;
  spec: string;
  detail: string;
}

const BLUEPRINT_ZONES: BlueprintZoneSpec[] = [
  {
    id: 'stage',
    code: 'Z-01',
    label: 'Grand Stage & Mandap Dais',
    shortLabel: 'Stage & Dais',
    dimensions: '48 FT × 14 FT · 3.5 FT ELEVATION',
    spec: 'Dual-truss DMX rigging · 12 kW warm wash',
    detail:
      'Reinforced hardwood dais engineered for royal wedding mandaps, live symphony ensembles, or keynote podiums with concealed cable channels.',
  },
  {
    id: 'floor',
    code: 'Z-02',
    label: 'Column-Free Ballroom Floor',
    shortLabel: 'Seating Floor',
    dimensions: '120 FT × 70 FT · 8,400 SQ. FT.',
    spec: 'Zero structural pillars · Unbroken sightlines',
    detail:
      'Acoustic timber wall panelling and hand-tufted Axminster carpet engineered for effortless circulation across cluster banquets or gala receptions.',
  },
  {
    id: 'chandelier',
    code: 'Z-03',
    label: 'Bohemian Crystal Chandelier Axis',
    shortLabel: 'Chandelier Axis',
    dimensions: '24 FT CEILING CLEARANCE · 3 TIERS',
    spec: '2700K–3200K scene-memory dimming',
    detail:
      'Three custom-blown crystal chandeliers aligned along the central processional axis, programmable from bridal entrance brilliance to candlelit dining.',
  },
  {
    id: 'greenrooms',
    code: 'Z-04',
    label: 'Bridal & VIP Green Rooms',
    shortLabel: 'Green Rooms',
    dimensions: '2 PRIVATE EN-SUITE SALONS',
    spec: 'Direct stage-wing entry · Hair & drape vanity',
    detail:
      'Sound-insulated private preparation suites flanking both wings of the stage with full-length daylight mirrors, safe lockers, and butler service.',
  },
  {
    id: 'foyer',
    code: 'Z-05',
    label: 'Grand Foyer & Arrival Portico',
    shortLabel: 'Grand Foyer',
    dimensions: '2,200 SQ. FT. PRE-FUNCTION COURT',
    spec: 'Direct covered valet · Live welcome bar',
    detail:
      'Italian travertine arrival gallery connecting the porte-cochère directly to the ballroom doors for effortless baraat welcomes and cocktail receptions.',
  },
];

const DECOR_AMBIENCE: Record<
  DecorTierId,
  { glow: string; accent: string; label: string }
> = {
  classic_floral: {
    glow: 'rgba(235, 224, 200, 0.14)',
    accent: '#E6D5B3',
    label: 'Ivory & Brass Floral Wash',
  },
  imperial_chandelier: {
    glow: 'rgba(200, 162, 74, 0.22)',
    accent: '#E6CA7E',
    label: 'Imperial Crystal Candlelight',
  },
  royal_mandap: {
    glow: 'rgba(230, 178, 74, 0.30)',
    accent: '#F5D587',
    label: 'Royal Mandap & Stage Production',
  },
};

export function BanquetBlueprint({
  layoutId,
  guestCount,
  decorTier,
}: BanquetBlueprintProps) {
  const layout = BANQUET_LAYOUTS[layoutId];
  const fillRatio = Math.min(1, Math.max(0.12, guestCount / layout.capacity));
  const ambience = DECOR_AMBIENCE[decorTier];

  const [activeZone, setActiveZone] = useState<BlueprintZoneId>('floor');
  const activeZoneSpec =
    BLUEPRINT_ZONES.find((z) => z.id === activeZone) ?? BLUEPRINT_ZONES[1];

  // Precomputed architectural geometry for each seating plan
  const clusterTables = useMemo(() => {
    const tables: { id: number; cx: number; cy: number }[] = [];
    const cols = 6;
    const rows = 4;
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Leave central royal aisle open
        const xOffset = c >= 3 ? 34 : 0;
        tables.push({
          id: idx++,
          cx: 95 + c * 62 + xOffset,
          cy: 112 + r * 46,
        });
      }
    }
    return tables;
  }, []);

  const theatreRows = useMemo(() => {
    const rows: { id: number; y: number; seats: number }[] = [];
    for (let r = 0; r < 8; r++) {
      rows.push({ id: r, y: 102 + r * 22, seats: 14 });
    }
    return rows;
  }, []);

  const receptionClusters = useMemo(() => {
    const spots: { id: number; cx: number; cy: number; r: number }[] = [];
    const coords = [
      [110, 118], [180, 108], [260, 122], [340, 122], [420, 108], [490, 118],
      [135, 175], [220, 172], [380, 172], [465, 175],
      [110, 232], [195, 236], [285, 228], [315, 228], [405, 236], [490, 232],
    ];
    coords.forEach(([cx, cy], idx) => spots.push({ id: idx, cx, cy, r: idx % 3 === 0 ? 14 : 10 }));
    return spots;
  }, []);

  const activeClusterCount = Math.max(2, Math.round(clusterTables.length * fillRatio));
  const activeTheatreRows = Math.max(1, Math.round(theatreRows.length * fillRatio));
  const activeReceptionCount = Math.max(3, Math.round(receptionClusters.length * fillRatio));

  return (
    <div className="bg-[#0D0D10] border border-[#C8A24A]/25 p-5 sm:p-6 relative overflow-hidden">
      {/* Dynamic Chandelier Ambient Glow synced to Decor Tier */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-500"
        style={{
          background: `radial-gradient(ellipse 65% 55% at 50% 42%, ${ambience.glow} 0%, transparent 72%)`,
        }}
      />

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-white/10">
        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#E6CA7E]">
            Interactive Architectural Floorplan
          </p>
          <p className="font-serif text-lg text-[#F6F2EA] mt-0.5">
            {layout.name} <span className="italic text-[#E6CA7E]">Blueprint</span>
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-xs text-[#E6CA7E] tabular-nums">
            {Math.round(fillRatio * 100)}% Floor Utilization
          </p>
          <p className="text-[11px] text-[#F6F2EA]/50">{ambience.label}</p>
        </div>
      </div>

      {/* Architectural Brass-on-Obsidian Ballroom SVG with Interactive Zone Hotspots */}
      <div className="relative z-10 w-full aspect-[16/8.4] min-h-[230px]">
        <svg
          viewBox="0 0 600 310"
          className="w-full h-full select-none"
          role="img"
          aria-label={`Interactive architectural floorplan for ${layout.name} seating ${guestCount} guests`}
        >
          {/* Outer Architectural Hall Boundary (8,400 sq. ft. Column-Free) */}
          <rect
            x="24"
            y="16"
            width="552"
            height="268"
            fill="rgba(8,8,10,0.68)"
            stroke={activeZone === 'floor' ? '#F5D587' : 'rgba(200,162,74,0.45)'}
            strokeWidth={activeZone === 'floor' ? '1.6' : '1.1'}
            onClick={() => setActiveZone('floor')}
            className="cursor-pointer transition-all duration-300"
          />
          <rect
            x="32"
            y="24"
            width="536"
            height="252"
            fill="none"
            stroke={activeZone === 'floor' ? 'rgba(245,213,135,0.35)' : 'rgba(255,255,255,0.08)'}
            strokeWidth="0.8"
            strokeDasharray="3 3"
            className="pointer-events-none"
          />

          {/* Architectural Dimension Ticks (120 FT × 70 FT) */}
          <g className="pointer-events-none" opacity={activeZone === 'floor' ? 0.95 : 0.45}>
            <line x1="24" y1="8" x2="576" y2="8" stroke="#E6CA7E" strokeWidth="0.6" />
            <line x1="24" y1="5" x2="24" y2="11" stroke="#E6CA7E" strokeWidth="0.8" />
            <line x1="576" y1="5" x2="576" y2="11" stroke="#E6CA7E" strokeWidth="0.8" />
            <rect x="264" y="2" width="72" height="11" fill="#0D0D10" />
            <text
              x="300"
              y="10"
              textAnchor="middle"
              fill="#E6CA7E"
              fontSize="7"
              letterSpacing="1.6"
              fontFamily="JetBrains Mono, monospace"
            >
              120 FT SPAN
            </text>
          </g>

          {/* Subtle Architectural Grid Hairlines */}
          {[150, 300, 450].map((x) => (
            <line
              key={x}
              x1={x}
              y1="24"
              x2={x}
              y2="276"
              stroke="rgba(255,255,255,0.04)"
              strokeWidth="0.7"
              className="pointer-events-none"
            />
          ))}

          {/* Interactive Backstage Wing Green Rooms (Left & Right of Stage) */}
          <g
            onClick={() => setActiveZone('greenrooms')}
            onMouseEnter={() => setActiveZone('greenrooms')}
            className="cursor-pointer"
          >
            <rect
              x="40"
              y="34"
              width="120"
              height="34"
              fill={
                activeZone === 'greenrooms'
                  ? 'rgba(200,162,74,0.28)'
                  : 'rgba(255,255,255,0.03)'
              }
              stroke={
                activeZone === 'greenrooms' ? '#F5D587' : 'rgba(200,162,74,0.28)'
              }
              strokeWidth={activeZone === 'greenrooms' ? '1.3' : '0.8'}
              strokeDasharray={activeZone === 'greenrooms' ? undefined : '2 2'}
            />
            <text
              x="100"
              y="54"
              textAnchor="middle"
              fill={activeZone === 'greenrooms' ? '#F5D587' : 'rgba(246,242,234,0.55)'}
              fontSize="7.2"
              letterSpacing="1.4"
              fontFamily="DM Sans, sans-serif"
            >
              BRIDAL SUITE
            </text>

            <rect
              x="440"
              y="34"
              width="120"
              height="34"
              fill={
                activeZone === 'greenrooms'
                  ? 'rgba(200,162,74,0.28)'
                  : 'rgba(255,255,255,0.03)'
              }
              stroke={
                activeZone === 'greenrooms' ? '#F5D587' : 'rgba(200,162,74,0.28)'
              }
              strokeWidth={activeZone === 'greenrooms' ? '1.3' : '0.8'}
              strokeDasharray={activeZone === 'greenrooms' ? undefined : '2 2'}
            />
            <text
              x="500"
              y="54"
              textAnchor="middle"
              fill={activeZone === 'greenrooms' ? '#F5D587' : 'rgba(246,242,234,0.55)'}
              fontSize="7.2"
              letterSpacing="1.4"
              fontFamily="DM Sans, sans-serif"
            >
              VIP GREEN ROOM
            </text>
          </g>

          {/* Grand Illuminated Stage / Mandap Dais (Clickable Zone) */}
          <g
            onClick={() => setActiveZone('stage')}
            onMouseEnter={() => setActiveZone('stage')}
            className="cursor-pointer"
          >
            <rect
              x="175"
              y="34"
              width="250"
              height="34"
              fill={
                activeZone === 'stage'
                  ? 'rgba(230,185,78,0.34)'
                  : decorTier === 'royal_mandap'
                  ? 'rgba(200,162,74,0.24)'
                  : 'rgba(200,162,74,0.13)'
              }
              stroke={activeZone === 'stage' ? '#F5D587' : ambience.accent}
              strokeWidth={activeZone === 'stage' ? '1.6' : '1'}
            />
            <text
              x="300"
              y="54"
              textAnchor="middle"
              fill="#F6F2EA"
              fontSize="8.8"
              letterSpacing="2.2"
              fontFamily="DM Sans, sans-serif"
            >
              {decorTier === 'royal_mandap' ? 'ROYAL MANDAP & GRAND STAGE' : 'GRAND STAGE & DAIS'}
            </text>
          </g>

          {/* Animated Layout Configuration */}
          <AnimatePresence mode="wait">
            {layoutId === 'cluster' && (
              <motion.g
                key="cluster"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.3 }}
                style={{ transformOrigin: '300px 165px' }}
                onClick={() => setActiveZone('floor')}
                className="cursor-pointer"
              >
                {/* Central Royal Processional Aisle */}
                <line
                  x1="300"
                  y1="72"
                  x2="300"
                  y2="266"
                  stroke="rgba(200,162,74,0.35)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                {clusterTables.map((t, i) => {
                  const active = i < activeClusterCount;
                  return (
                    <g key={t.id}>
                      <circle
                        cx={t.cx}
                        cy={t.cy}
                        r="14"
                        fill={
                          active
                            ? activeZone === 'floor'
                              ? 'rgba(200,162,74,0.28)'
                              : 'rgba(200,162,74,0.18)'
                            : 'rgba(255,255,255,0.03)'
                        }
                        stroke={active ? ambience.accent : 'rgba(255,255,255,0.14)'}
                        strokeWidth={active ? '1.2' : '0.8'}
                      />
                      <circle
                        cx={t.cx}
                        cy={t.cy}
                        r="3"
                        fill={active ? ambience.accent : 'rgba(255,255,255,0.18)'}
                      />
                    </g>
                  );
                })}
              </motion.g>
            )}

            {layoutId === 'theatre' && (
              <motion.g
                key="theatre"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.3 }}
                style={{ transformOrigin: '300px 165px' }}
                onClick={() => setActiveZone('floor')}
                className="cursor-pointer"
              >
                {theatreRows.map((row, rIdx) => {
                  const active = rIdx < activeTheatreRows;
                  return (
                    <g key={row.id}>
                      {Array.from({ length: row.seats }).map((_, sIdx) => {
                        const aisleGap = sIdx >= 7 ? 32 : 0;
                        const x = 86 + sIdx * 28 + aisleGap;
                        return (
                          <rect
                            key={sIdx}
                            x={x}
                            y={row.y}
                            width="16"
                            height="9"
                            rx="1"
                            fill={active ? 'rgba(200,162,74,0.32)' : 'rgba(255,255,255,0.04)'}
                            stroke={active ? ambience.accent : 'rgba(255,255,255,0.14)'}
                            strokeWidth="0.7"
                          />
                        );
                      })}
                    </g>
                  );
                })}
              </motion.g>
            )}

            {layoutId === 'floating' && (
              <motion.g
                key="floating"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.3 }}
                style={{ transformOrigin: '300px 165px' }}
                onClick={() => setActiveZone('floor')}
                className="cursor-pointer"
              >
                {/* Central Crystal Chandelier Dance & Mingling Court */}
                <circle
                  cx="300"
                  cy="172"
                  r="42"
                  fill="rgba(200,162,74,0.10)"
                  stroke="rgba(200,162,74,0.5)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <text
                  x="300"
                  y="175"
                  textAnchor="middle"
                  fill="#E6CA7E"
                  fontSize="7.5"
                  letterSpacing="1.6"
                  fontFamily="DM Sans, sans-serif"
                >
                  CHANDELIER COURT
                </text>
                {receptionClusters.map((spot, idx) => {
                  const active = idx < activeReceptionCount;
                  return (
                    <g key={spot.id}>
                      <circle
                        cx={spot.cx}
                        cy={spot.cy}
                        r={spot.r}
                        fill={active ? 'rgba(200,162,74,0.22)' : 'rgba(255,255,255,0.03)'}
                        stroke={active ? ambience.accent : 'rgba(255,255,255,0.15)'}
                        strokeWidth="1"
                      />
                      <circle
                        cx={spot.cx}
                        cy={spot.cy}
                        r="2.5"
                        fill={active ? '#F6F2EA' : 'rgba(255,255,255,0.2)'}
                      />
                    </g>
                  );
                })}
              </motion.g>
            )}

            {layoutId === 'boardroom' && (
              <motion.g
                key="boardroom"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.3 }}
                style={{ transformOrigin: '300px 165px' }}
                onClick={() => setActiveZone('floor')}
                className="cursor-pointer"
              >
                {/* Executive U-Shape Mahogany Conference Table */}
                <path
                  d="M 155 100 L 195 100 L 195 215 L 405 215 L 405 100 L 445 100 L 445 250 L 155 250 Z"
                  fill="rgba(200,162,74,0.18)"
                  stroke={ambience.accent}
                  strokeWidth="1.4"
                />
                {/* Executive Chairs around outer perimeter */}
                {Array.from({ length: 18 }).map((_, idx) => {
                  const active = idx < Math.max(4, Math.round(18 * fillRatio));
                  let cx = 136;
                  let cy = 110 + idx * 24;
                  if (idx >= 6 && idx < 12) {
                    cx = 185 + (idx - 6) * 46;
                    cy = 264;
                  } else if (idx >= 12) {
                    cx = 464;
                    cy = 110 + (idx - 12) * 24;
                  }
                  return (
                    <circle
                      key={idx}
                      cx={cx}
                      cy={cy}
                      r="5.5"
                      fill={active ? ambience.accent : 'rgba(255,255,255,0.08)'}
                    />
                  );
                })}
                <text
                  x="300"
                  y="165"
                  textAnchor="middle"
                  fill="#F6F2EA"
                  opacity="0.65"
                  fontSize="8.5"
                  letterSpacing="2"
                  fontFamily="DM Sans, sans-serif"
                >
                  ACOUSTIC BOARDROOM WELL
                </text>
              </motion.g>
            )}
          </AnimatePresence>

          {/* Overhead Bohemian Crystal Chandelier Nodes (Interactive) */}
          <g
            onClick={() => setActiveZone('chandelier')}
            onMouseEnter={() => setActiveZone('chandelier')}
            className="cursor-pointer"
          >
            {[170, 300, 430].map((cx, i) => {
              const highlighted = activeZone === 'chandelier';
              return (
                <g key={cx}>
                  {highlighted && (
                    <circle
                      cx={cx}
                      cy="172"
                      r={i === 1 ? 26 : 19}
                      fill="rgba(245,213,135,0.14)"
                      stroke="#F5D587"
                      strokeWidth="1"
                      strokeDasharray="2 2"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy="172"
                    r={i === 1 ? 8 : 6}
                    fill={highlighted ? '#F5D587' : 'rgba(230,202,126,0.35)'}
                    stroke="#E6CA7E"
                    strokeWidth="0.9"
                  />
                  <circle cx={cx} cy="172" r="2.2" fill="#0D0D10" />
                </g>
              );
            })}
          </g>

          {/* Grand Entrance Portico Marker (Interactive Foyer Zone) */}
          <g
            onClick={() => setActiveZone('foyer')}
            onMouseEnter={() => setActiveZone('foyer')}
            className="cursor-pointer"
          >
            <rect
              x="210"
              y="276"
              width="180"
              height="28"
              fill={activeZone === 'foyer' ? 'rgba(200,162,74,0.2)' : 'transparent'}
              stroke={activeZone === 'foyer' ? '#F5D587' : 'transparent'}
              strokeWidth="0.9"
            />
            <line
              x1="255"
              y1="284"
              x2="345"
              y2="284"
              stroke={activeZone === 'foyer' ? '#F5D587' : '#E6CA7E'}
              strokeWidth={activeZone === 'foyer' ? '3' : '2.2'}
            />
            <text
              x="300"
              y="298"
              textAnchor="middle"
              fill={activeZone === 'foyer' ? '#F5D587' : '#A69F93'}
              fontSize="7.6"
              letterSpacing="2"
              fontFamily="DM Sans, sans-serif"
            >
              GRAND FOYER ENTRANCE · 2,200 SQ. FT.
            </text>
          </g>
        </svg>
      </div>

      {/* Interactive Architectural Zone Selector Pills */}
      <div
        className="relative z-10 mt-3 pt-3 border-t border-white/10 flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Inspect Ballroom Architectural Zones"
      >
        {BLUEPRINT_ZONES.map((zone) => {
          const isSelected = zone.id === activeZone;
          return (
            <button
              key={zone.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveZone(zone.id)}
              className={`px-2.5 py-1.5 text-[10px] uppercase tracking-[0.15em] border transition-all whitespace-nowrap ${
                isSelected
                  ? 'bg-[#C8A24A] text-[#08080A] border-[#C8A24A] font-semibold'
                  : 'bg-white/[0.03] text-[#F6F2EA]/70 border-white/12 hover:border-[#C8A24A]/50 hover:text-[#F6F2EA]'
              }`}
            >
              <span className="font-mono opacity-75 mr-1">{zone.code}</span>
              {zone.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Active Architectural Zone Drafting Inspector HUD */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeZoneSpec.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="relative z-10 mt-3 bg-[#141418]/90 border border-[#C8A24A]/25 p-3.5 sm:p-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-serif text-base text-[#F6F2EA]">
              <span className="font-mono text-[11px] text-[#E6CA7E] mr-2">
                {activeZoneSpec.code}
              </span>
              {activeZoneSpec.label}
            </p>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#E6CA7E] tabular-nums">
              {activeZoneSpec.dimensions}
            </span>
          </div>
          <p className="text-xs text-[#F6F2EA]/68 mt-1.5 leading-relaxed">
            {activeZoneSpec.detail}
          </p>
          <p className="text-[11px] text-[#E6CA7E]/80 mt-2 font-mono">
            {activeZoneSpec.spec}
          </p>
        </motion.div>
      </AnimatePresence>

      {/* Live Floorplan Legend */}
      <div className="relative z-10 mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#F6F2EA]/60">
        <span className="tabular-nums">
          Configured for <strong className="text-[#E6CA7E] font-mono">{guestCount}</strong> of{' '}
          <strong className="text-[#F6F2EA] font-mono">{layout.capacity}</strong> max capacity
        </span>
        <span className="font-mono text-[#F6F2EA]/45">CLICK ZONES TO INSPECT · SCALE 1:250</span>
      </div>
    </div>
  );
}

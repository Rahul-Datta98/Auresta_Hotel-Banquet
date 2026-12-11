import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Camera,
  Check,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  Globe,
  Layers,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
  Route as RouteIcon,
  Star,
} from 'lucide-react';
import { AurestaCrest } from '../AurestaLogo';
import { ArchitecturalRule, EditorialReveal } from './ScrollChoreography';
import { CornerFiligree, MagneticWrap } from './LuxuryEffects';

/**
 * Exact coordinates and listing URL supplied for Hotel Auresta & Banquet Hall, Agartala.
 * All live listing attributes (rating, reviews, photos, hours, address, routes) are fetched
 * dynamically via Google Maps Platform Places API (New) and Routes API.
 * Docs: https://developers.google.com/maps/documentation/javascript/place?utm_campaign=gmp_mcp_codeassist_v1_aistudio
 */
export const HOTEL_MAP_COORDS: google.maps.LatLngLiteral = {
  lat: 23.824775,
  lng: 91.2704317,
};

export const OFFICIAL_GOOGLE_MAPS_URL =
  'https://www.google.com/maps/place/Hotel+Auresta+%26+Banquet+Hall/@23.824775,91.2704317,17z/data=!3m1!4b1!4m9!3m8!1s0x3753f50018c52893:0x9935e729d500c8ce!5m2!4m1!1i2!8m2!3d23.824775!4d91.2704317!16s%2Fg%2F11z8jzwjmj';

export const OFFICIAL_DIRECTIONS_URL =
  'https://www.google.com/maps/dir/?api=1&destination=23.824775,91.2704317';

const ARRIVAL_ORIGINS = [
  {
    id: 'airport',
    label: 'Maharaja Bir Bikram Airport (IXA)',
    query: 'Maharaja Bir Bikram Airport, Agartala, Tripura, India',
  },
  {
    id: 'railway',
    label: 'Agartala Railway Station',
    query: 'Agartala Railway Station, Tripura, India',
  },
  {
    id: 'palace',
    label: 'Ujjayanta Palace Museum',
    query: 'Ujjayanta Palace, Agartala, Tripura, India',
  },
  {
    id: 'heritage',
    label: 'Heritage Park, Agartala',
    query: 'Heritage Park, Agartala, Tripura, India',
  },
] as const;

interface LivePlaceReview {
  rating: number | null;
  text: string;
  relativePublishTimeDescription: string;
  authorName: string;
  authorUri: string | null;
  authorPhotoUri: string | null;
}

interface LivePlacePhoto {
  uri: string;
  authorName: string | null;
  authorUri: string | null;
}

interface LivePlaceDetails {
  id: string;
  displayName: string;
  formattedAddress: string | null;
  location: google.maps.LatLngLiteral;
  plusCode: string | null;
  businessStatus: string | null;
  rating: number | null;
  userRatingCount: number | null;
  nationalPhoneNumber: string | null;
  internationalPhoneNumber: string | null;
  websiteURI: string | null;
  googleMapsURI: string | null;
  editorialSummary: string | null;
  weekdayDescriptions: string[];
  reviews: LivePlaceReview[];
  photos: LivePlacePhoto[];
  attributes: string[];
}

interface ComputedRouteInfo {
  originId: string;
  originLabel: string;
  distanceKm: string;
  durationMin: number;
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('429') ||
    msg.includes('QuotaExceeded')
  );
}

interface MapInnerProps {
  mapType: 'roadmap' | 'satellite';
  placeData: LivePlaceDetails | null;
  selectedOriginId: string | null;
  onPlaceLoaded: (details: LivePlaceDetails) => void;
  onPlaceLoadingChange: (loading: boolean) => void;
  onPlaceError: (error: string | null) => void;
  onRouteComputed: (info: ComputedRouteInfo | null) => void;
  onRouteLoadingChange: (loading: boolean) => void;
  onRouteError: (error: string | null) => void;
  resetSignal: number;
}

function AurestaMapContent({
  mapType,
  placeData,
  selectedOriginId,
  onPlaceLoaded,
  onPlaceLoadingChange,
  onPlaceError,
  onRouteComputed,
  onRouteLoadingChange,
  onRouteError,
  resetSignal,
}: MapInnerProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const routesLib = useMapsLibrary('routes');
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoWindowOpen, setInfoWindowOpen] = useState(true);

  // Refs to prevent StrictMode double-fetching and stale callback closures
  const placeFetchedRef = useRef(false);
  const placeInFlightRef = useRef<Promise<void> | null>(null);
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastRouteKeyRef = useRef<string | null>(null);
  const routeInFlightRef = useRef<{
    key: string;
    promise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
  } | null>(null);

  const callbacksRef = useRef({
    onPlaceLoaded,
    onPlaceLoadingChange,
    onPlaceError,
    onRouteComputed,
    onRouteLoadingChange,
    onRouteError,
  });

  useEffect(() => {
    callbacksRef.current = {
      onPlaceLoaded,
      onPlaceLoadingChange,
      onPlaceError,
      onRouteComputed,
      onRouteLoadingChange,
      onRouteError,
    };
  });

  // Sync map type imperatively
  useEffect(() => {
    if (!map) return;
    map.setMapTypeId(mapType);
  }, [map, mapType]);

  // Reset camera to hotel pin when requested
  useEffect(() => {
    if (!map || resetSignal === 0) return;
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
    lastRouteKeyRef.current = null;
    map.panTo(placeData?.location ?? HOTEL_MAP_COORDS);
    map.setZoom(16);
    setInfoWindowOpen(true);
  }, [map, resetSignal, placeData?.location]);

  // 1. Fetch live Place Details for Hotel Auresta & Banquet Hall via Places API (New)
  useEffect(() => {
    if (!placesLib || placeFetchedRef.current) return;

    let cancelled = false;

    const runFetch = async () => {
      callbacksRef.current.onPlaceLoadingChange(true);
      callbacksRef.current.onPlaceError(null);
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: 'Hotel Auresta & Banquet Hall, Bardowali, Agartala',
          locationBias: {
            center: HOTEL_MAP_COORDS,
            radius: 500,
          },
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'googleMapsURI',
            'plusCode',
            'businessStatus',
          ],
          maxResultCount: 1,
        });

        const matchedPlace = places?.[0];
        if (!matchedPlace) {
          if (!cancelled) {
            placeFetchedRef.current = true;
            callbacksRef.current.onPlaceLoadingChange(false);
          }
          return;
        }

        // Request extended live Google Maps listing attributes via Place.fetchFields()
        await matchedPlace.fetchFields({
          fields: [
            'displayName',
            'formattedAddress',
            'location',
            'rating',
            'userRatingCount',
            'reviews',
            'photos',
            'regularOpeningHours',
            'nationalPhoneNumber',
            'internationalPhoneNumber',
            'websiteURI',
            'googleMapsURI',
            'plusCode',
            'businessStatus',
            'editorialSummary',
            'parkingOptions',
            'accessibilityOptions',
            'paymentOptions',
            'servesBreakfast',
            'isReservable',
            'hasDineIn',
            'isGoodForGroups',
            'primaryTypeDisplayName',
          ],
        });

        if (cancelled) return;

        const loc = matchedPlace.location
          ? { lat: matchedPlace.location.lat(), lng: matchedPlace.location.lng() }
          : HOTEL_MAP_COORDS;

        const extractedReviews: LivePlaceReview[] = (matchedPlace.reviews ?? [])
          .filter((r) => Boolean(r.text || r.rating))
          .map((r) => ({
            rating: r.rating ?? null,
            text: r.text ?? '',
            relativePublishTimeDescription: r.relativePublishTimeDescription ?? '',
            authorName: r.authorAttribution?.displayName ?? 'Google Maps Reviewer',
            authorUri: r.authorAttribution?.uri ?? null,
            authorPhotoUri: r.authorAttribution?.photoURI ?? null,
          }));

        const extractedPhotos: LivePlacePhoto[] = (matchedPlace.photos ?? [])
          .slice(0, 6)
          .map((photo) => {
            const firstCredit = photo.authorAttributions?.[0];
            return {
              uri: photo.getURI({ maxWidth: 960, maxHeight: 640 }),
              authorName: firstCredit?.displayName ?? null,
              authorUri: firstCredit?.uri ?? null,
            };
          });

        const dynamicAttributes: string[] = [];
        if (matchedPlace.primaryTypeDisplayName) {
          dynamicAttributes.push(matchedPlace.primaryTypeDisplayName);
        }
        if (matchedPlace.hasDineIn === true) dynamicAttributes.push('Dine-In Restaurant');
        if (matchedPlace.servesBreakfast === true) dynamicAttributes.push('Breakfast Service');
        if (matchedPlace.isReservable === true) dynamicAttributes.push('Reservations Accepted');
        if (matchedPlace.isGoodForGroups === true) dynamicAttributes.push('Ideal for Groups');

        const parking = matchedPlace.parkingOptions as
          | Record<string, boolean | null>
          | null
          | undefined;
        if (parking?.hasFreeParkingLot || parking?.hasFreeGarageParking) {
          dynamicAttributes.push('Complimentary On-Site Parking');
        } else if (parking?.hasValetParking) {
          dynamicAttributes.push('Valet Parking');
        }

        const access = matchedPlace.accessibilityOptions as
          | Record<string, boolean | null>
          | null
          | undefined;
        if (access?.hasWheelchairAccessibleEntrance) {
          dynamicAttributes.push('Wheelchair Accessible Entrance');
        }

        const payments = matchedPlace.paymentOptions as
          | Record<string, boolean | null>
          | null
          | undefined;
        if (payments?.acceptsCreditCards || payments?.acceptsDebitCards) {
          dynamicAttributes.push('Cards & Digital Payments');
        }

        const plusCodeObj = matchedPlace.plusCode as
          | { compoundCode?: string | null; globalCode?: string | null }
          | null
          | undefined;

        const details: LivePlaceDetails = {
          id: matchedPlace.id,
          displayName: matchedPlace.displayName ?? 'Hotel Auresta & Banquet Hall',
          formattedAddress: matchedPlace.formattedAddress ?? null,
          location: loc,
          plusCode: plusCodeObj?.compoundCode ?? plusCodeObj?.globalCode ?? null,
          businessStatus: matchedPlace.businessStatus ?? null,
          rating: matchedPlace.rating ?? null,
          userRatingCount: matchedPlace.userRatingCount ?? null,
          nationalPhoneNumber: matchedPlace.nationalPhoneNumber ?? null,
          internationalPhoneNumber: matchedPlace.internationalPhoneNumber ?? null,
          websiteURI: matchedPlace.websiteURI ?? null,
          googleMapsURI: matchedPlace.googleMapsURI ?? OFFICIAL_GOOGLE_MAPS_URL,
          editorialSummary: matchedPlace.editorialSummary ?? null,
          weekdayDescriptions: matchedPlace.regularOpeningHours?.weekdayDescriptions ?? [],
          reviews: extractedReviews,
          photos: extractedPhotos,
          attributes: dynamicAttributes,
        };

        placeFetchedRef.current = true;
        callbacksRef.current.onPlaceLoaded(details);
        callbacksRef.current.onPlaceLoadingChange(false);
      } catch (err: unknown) {
        if (cancelled) return;
        placeFetchedRef.current = true;
        callbacksRef.current.onPlaceLoadingChange(false);
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        callbacksRef.current.onPlaceError(
          'Live Google Places details could not be loaded right now. Direct Google Maps directions remain active.'
        );
      }
    };

    if (!placeInFlightRef.current) {
      placeInFlightRef.current = runFetch().finally(() => {
        placeInFlightRef.current = null;
      });
    }

    return () => {
      cancelled = true;
    };
  }, [placesLib]);

  // 2. Compute Live Arrival Route via Routes API (Route.computeRoutes)
  useEffect(() => {
    if (!selectedOriginId) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastRouteKeyRef.current = null;
      callbacksRef.current.onRouteComputed(null);
      callbacksRef.current.onRouteError(null);
      callbacksRef.current.onRouteLoadingChange(false);
      return;
    }

    if (!routesLib || !map) return;

    setInfoWindowOpen(false);

    const originEntry = ARRIVAL_ORIGINS.find((o) => o.id === selectedOriginId);
    if (!originEntry) return;

    const destLat = placeData?.location.lat ?? HOTEL_MAP_COORDS.lat;
    const destLng = placeData?.location.lng ?? HOTEL_MAP_COORDS.lng;
    const requestKey = `${originEntry.id}->${destLat},${destLng}:DRIVING`;

    if (lastRouteKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      callbacksRef.current.onRouteLoadingChange(false);
      return;
    }

    let cancelled = false;
    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;

    if (routeInFlightRef.current?.key === requestKey) {
      activePromise = routeInFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastRouteKeyRef.current = null;

      activePromise = routesLib.Route.computeRoutes({
        origin: originEntry.query,
        destination: { lat: destLat, lng: destLng },
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      routeInFlightRef.current = { key: requestKey, promise: activePromise };
    }

    callbacksRef.current.onRouteError(null);
    callbacksRef.current.onRouteLoadingChange(true);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (routeInFlightRef.current?.key === requestKey) {
          routeInFlightRef.current = null;
        }
        lastRouteKeyRef.current = requestKey;
        callbacksRef.current.onRouteLoadingChange(false);

        const primaryRoute = routes?.[0];
        if (!primaryRoute) {
          callbacksRef.current.onRouteComputed(null);
          callbacksRef.current.onRouteError('No driving route returned for this origin.');
          return;
        }

        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#C8A24A',
            strokeWeight: 5,
            strokeOpacity: 0.92,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 52);
        }

        const distanceMeters = primaryRoute.distanceMeters ?? 0;
        const durationMillis = primaryRoute.durationMillis ?? 0;
        callbacksRef.current.onRouteComputed({
          originId: originEntry.id,
          originLabel: originEntry.label,
          distanceKm: (distanceMeters / 1000).toFixed(1),
          durationMin: Math.max(1, Math.round(durationMillis / 60000)),
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (routeInFlightRef.current?.key === requestKey) {
          routeInFlightRef.current = null;
        }
        lastRouteKeyRef.current = requestKey;
        callbacksRef.current.onRouteLoadingChange(false);
        callbacksRef.current.onRouteComputed(null);
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        callbacksRef.current.onRouteError(
          'Unable to compute live route right now. Open Google Maps for turn-by-turn directions.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, selectedOriginId, placeData?.location.lat, placeData?.location.lng]);

  // Clean up polylines on unmount
  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  const markerPosition = placeData?.location ?? HOTEL_MAP_COORDS;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={markerPosition}
        title={placeData?.displayName ?? 'Hotel Auresta & Banquet Hall'}
        onClick={() => setInfoWindowOpen((prev) => !prev)}
      >
        <div className="flex flex-col items-center cursor-pointer select-none group">
          <div className="flex items-center gap-2 bg-[#08080A] text-[#F6F2EA] border border-[#C8A24A] px-3 py-1.5 shadow-[0_12px_28px_rgba(0,0,0,0.65)] transition-transform group-hover:scale-105">
            <AurestaCrest className="w-4 h-5 shrink-0" />
            <span className="font-serif text-xs tracking-wide whitespace-nowrap text-[#E6CA7E]">
              Hotel Auresta
            </span>
          </div>
          <div className="w-2.5 h-2.5 bg-[#C8A24A] rotate-45 -mt-1.5 border-r border-b border-[#08080A]" />
        </div>
      </AdvancedMarker>

      {infoWindowOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={270}
          onCloseClick={() => setInfoWindowOpen(false)}
        >
          <div className="p-1 text-[#171513] font-sans">
            <p className="font-serif text-base font-semibold leading-snug text-[#171513]">
              {placeData?.displayName ?? 'Hotel Auresta & Banquet Hall'}
            </p>
            {placeData?.rating !== null && placeData?.rating !== undefined && (
              <div className="flex items-center gap-1.5 mt-1 text-xs">
                <span className="font-semibold text-[#9B782E] tabular-nums">
                  {placeData.rating.toFixed(1)}
                </span>
                <span className="text-amber-500">★</span>
                {placeData.userRatingCount ? (
                  <span className="text-[#656057] tabular-nums">
                    ({placeData.userRatingCount} Google reviews)
                  </span>
                ) : null}
              </div>
            )}
            <p className="text-xs text-[#656057] mt-1.5 leading-relaxed">
              {placeData?.formattedAddress ?? '23.824775° N, 91.2704317° E · Agartala, Tripura'}
            </p>
            <a
              href={placeData?.googleMapsURI ?? OFFICIAL_GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9B782E] hover:underline"
            >
              Open in Google Maps →
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

type DossierTab = 'overview' | 'photos' | 'reviews';

export function GoogleMapsShowcase() {
  const rawApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim();
  const apiKey =
    rawApiKey && rawApiKey !== 'MY_GOOGLE_MAPS_API_KEY' && rawApiKey.length > 10
      ? rawApiKey
      : undefined;

  const [placeData, setPlaceData] = useState<LivePlaceDetails | null>(null);
  const [placeLoading, setPlaceLoading] = useState(Boolean(apiKey));
  const [placeError, setPlaceError] = useState<string | null>(null);

  const [mapType, setMapType] = useState<'roadmap' | 'satellite'>('roadmap');
  const [activeTab, setActiveTab] = useState<DossierTab>('overview');
  const [selectedOriginId, setSelectedOriginId] = useState<string | null>(null);
  const [routeInfo, setRouteInfo] = useState<ComputedRouteInfo | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null);

  const handleCopy = (label: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => undefined);
    setCopiedField(label);
    window.setTimeout(() => {
      setCopiedField((cur) => (cur === label ? null : cur));
    }, 2000);
  };

  const mapExternalUrl = placeData?.googleMapsURI ?? OFFICIAL_GOOGLE_MAPS_URL;
  const formattedCoords = `${(placeData?.location.lat ?? HOTEL_MAP_COORDS.lat).toFixed(4)}° N, ${(
    placeData?.location.lng ?? HOTEL_MAP_COORDS.lng
  ).toFixed(4)}° E`;

  return (
    <section
      id="location"
      className="bg-obsidian-ambient text-[#F6F2EA] py-24 lg:py-28 border-t border-[#C8A24A]/25"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {/* Editorial Section Header */}
        <EditorialReveal className="mb-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6">
            <div>
              <p className="font-ceremonial text-[11px] uppercase tracking-[0.28em] text-[#E6CA7E] mb-2">
                05 · Live Google Maps &amp; Arrival Dossier
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl lg:text-[54px] text-[#F6F2EA] font-medium">
                Find Us in <span className="italic font-normal text-gold-gradient">Bardowali, Agartala</span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <MagneticWrap strength={4}>
                <a
                  href={OFFICIAL_DIRECTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-luxury-gold inline-flex items-center gap-2 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] whitespace-nowrap"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Get Turn-by-Turn Directions
                </a>
              </MagneticWrap>
              <a
                href={mapExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 border border-[#C8A24A]/45 text-[#E6CA7E] hover:bg-[#C8A24A]/10 transition-colors text-[11px] font-semibold uppercase tracking-[0.18em] whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Google Maps Listing
              </a>
            </div>
          </div>
          <ArchitecturalRule tone="dark" />
        </EditorialReveal>

        {/* Main 12-Column Interactive Split: Live Google Map + Live Google Places Dossier */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 border border-[#C8A24A]/35 brass-frame-glow bg-[#0D0D10] shadow-[0_28px_80px_rgba(0,0,0,0.55)] overflow-hidden">
          <CornerFiligree colorClass="border-[#E6CA7E]/45" />
          {/* Left 7 cols: Live Interactive Google Map */}
          <div className="lg:col-span-7 relative h-[440px] lg:h-[580px] w-full bg-[#111216]">
            {apiKey ? (
              <APIProvider
                apiKey={apiKey}
                libraries={['places', 'routes', 'marker']}
                language="en"
                region="IN"
              >
                <GoogleMap
                  className="w-full h-full"
                  mapId="DEMO_MAP_ID"
                  defaultCenter={HOTEL_MAP_COORDS}
                  defaultZoom={16}
                  gestureHandling="cooperative"
                  mapTypeControl={false}
                  streetViewControl={true}
                  fullscreenControl={true}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                >
                  <AurestaMapContent
                    mapType={mapType}
                    placeData={placeData}
                    selectedOriginId={selectedOriginId}
                    onPlaceLoaded={setPlaceData}
                    onPlaceLoadingChange={setPlaceLoading}
                    onPlaceError={setPlaceError}
                    onRouteComputed={setRouteInfo}
                    onRouteLoadingChange={setRouteLoading}
                    onRouteError={setRouteError}
                    resetSignal={resetSignal}
                  />
                </GoogleMap>
              </APIProvider>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#0D0D10]">
                <MapPin className="w-8 h-8 text-[#C8A24A] mb-3" />
                <p className="font-serif text-2xl text-[#F6F2EA]">
                  Hotel Auresta &amp; Banquet Hall
                </p>
                <p className="text-xs text-[#F6F2EA]/65 mt-2 font-mono">{formattedCoords}</p>
                <a
                  href={OFFICIAL_GOOGLE_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 btn-luxury-gold px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em]"
                >
                  Open Live Google Map
                </a>
              </div>
            )}

            {/* Floating Map View Switcher (Road / Satellite / Recenter) */}
            {apiKey && (
              <div className="absolute top-4 left-4 z-10 flex items-center gap-1 bg-[#08080A]/92 backdrop-blur-md p-1 border border-[#C8A24A]/35 shadow-lg">
                <button
                  type="button"
                  onClick={() => setMapType('roadmap')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                    mapType === 'roadmap'
                      ? 'bg-[#E6CA7E] text-[#08080A] font-semibold'
                      : 'text-[#F6F2EA] hover:text-[#E6CA7E]'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  Map
                </button>
                <button
                  type="button"
                  onClick={() => setMapType('satellite')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                    mapType === 'satellite'
                      ? 'bg-[#E6CA7E] text-[#08080A] font-semibold'
                      : 'text-[#F6F2EA] hover:text-[#E6CA7E]'
                  }`}
                >
                  Satellite
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOriginId(null);
                    setResetSignal((n) => n + 1);
                  }}
                  title="Recenter on Hotel Auresta"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.14em] text-[#E6CA7E] hover:bg-white/10 border-l border-white/15 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Pin
                </button>
              </div>
            )}

            {/* Live Route Telemetry Overlay when an arrival route is active */}
            {(routeLoading || routeInfo || routeError) && (
              <div className="absolute bottom-4 left-4 right-14 z-10 bg-[#08080A]/92 backdrop-blur-md border border-[#C8A24A]/45 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xl">
                {routeLoading ? (
                  <p className="text-xs text-[#E6CA7E] tracking-wide">
                    Computing live driving route via Google Routes API…
                  </p>
                ) : routeError ? (
                  <p className="text-xs text-amber-300">{routeError}</p>
                ) : routeInfo ? (
                  <>
                    <div className="flex items-center gap-2.5">
                      <RouteIcon className="w-4 h-4 text-[#E6CA7E] shrink-0" />
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6CA7E]">
                          Live Driving Route · From {routeInfo.originLabel}
                        </p>
                        <p className="text-sm font-medium text-[#F6F2EA] tabular-nums mt-0.5">
                          {routeInfo.distanceKm} km · approx. {routeInfo.durationMin} min drive
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOriginId(null);
                        setResetSignal((n) => n + 1);
                      }}
                      className="text-[10px] uppercase tracking-[0.16em] text-[#F6F2EA]/70 hover:text-[#E6CA7E] underline underline-offset-4 cursor-pointer"
                    >
                      Clear Route
                    </button>
                  </>
                ) : null}
              </div>
            )}
          </div>

          {/* Right 5 cols: Live Google Maps Listing Data Dossier */}
          <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-8 bg-[#0D0D10] lg:border-l border-t lg:border-t-0 border-[#C8A24A]/25 max-h-[580px] overflow-y-auto">
            <div>
              {/* Live Verified Place Header */}
              <div className="pb-5 border-b border-white/10">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[10px] uppercase tracking-[0.22em] text-[#E6CA7E]">
                    Google Maps Live Profile
                  </span>
                  {placeData?.businessStatus === 'OPERATIONAL' && (
                    <span className="text-[10px] uppercase tracking-[0.16em] text-emerald-400 font-medium">
                      ● Operational
                    </span>
                  )}
                </div>

                <h3 className="font-serif text-2xl sm:text-3xl text-[#F6F2EA] font-normal mt-1.5">
                  {placeData?.displayName ?? 'Hotel Auresta & Banquet Hall'}
                </h3>

                {/* Live Rating from Google Maps Places API */}
                <div className="mt-2.5 flex flex-wrap items-center gap-3">
                  {placeLoading ? (
                    <span className="text-xs text-[#F6F2EA]/50">
                      Syncing live Google Maps listing…
                    </span>
                  ) : placeData?.rating !== null && placeData?.rating !== undefined ? (
                    <>
                      <div className="inline-flex items-center gap-1.5 bg-[#C8A24A]/15 border border-[#C8A24A]/35 px-2.5 py-1">
                        <span className="font-mono text-sm font-semibold text-[#E6CA7E] tabular-nums">
                          {placeData.rating.toFixed(1)}
                        </span>
                        <div className="flex items-center gap-0.5 text-[#E6CA7E]">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-3 h-3 ${
                                star <= Math.round(placeData.rating ?? 0)
                                  ? 'fill-[#E6CA7E] text-[#E6CA7E]'
                                  : 'text-[#F6F2EA]/25'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      {placeData.userRatingCount !== null && (
                        <span className="text-xs text-[#F6F2EA]/65 tabular-nums">
                          {placeData.userRatingCount} verified Google reviews
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="text-xs text-[#F6F2EA]/60">
                      Verified Google Maps Coordinates · Agartala, Tripura
                    </span>
                  )}
                </div>

                {placeError && (
                  <p className="text-[11px] text-amber-300/90 mt-2">{placeError}</p>
                )}
              </div>

              {/* Animated Dossier Sub-Tabs */}
              <div
                className="flex items-center gap-5 pt-4 border-b border-white/10"
                role="tablist"
                aria-label="Google Maps Listing Details"
              >
                {(
                  [
                    ['overview', 'Address & Routes'],
                    [
                      'photos',
                      `Google Photos${placeData?.photos.length ? ` (${placeData.photos.length})` : ''}`,
                    ],
                    [
                      'reviews',
                      `Reviews${placeData?.reviews.length ? ` (${placeData.reviews.length})` : ''}`,
                    ],
                  ] as [DossierTab, string][]
                ).map(([tabId, label]) => {
                  const active = activeTab === tabId;
                  return (
                    <button
                      key={tabId}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tabId)}
                      className={`relative pb-3 text-[11px] uppercase tracking-[0.16em] transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'text-[#E6CA7E] font-semibold'
                          : 'text-[#F6F2EA]/55 hover:text-[#F6F2EA]'
                      }`}
                    >
                      {label}
                      {active && (
                        <motion.span
                          layoutId="gmaps-dossier-tab"
                          className="absolute bottom-0 inset-x-0 h-[2px] bg-[#C8A24A]"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: OVERVIEW, ADDRESS, PLUS CODE, HOURS & LIVE ARRIVAL ROUTES */}
              {activeTab === 'overview' && (
                <div className="py-5 space-y-5">
                  {placeData?.editorialSummary && (
                    <p className="text-xs text-[#F6F2EA]/75 leading-relaxed italic border-l-2 border-[#C8A24A]/60 pl-3">
                      {placeData.editorialSummary}
                    </p>
                  )}

                  {/* Official Copiable Address & Coordinates */}
                  <div className="space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-3 p-3 bg-white/[0.03] border border-white/10">
                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-[#C8A24A] shrink-0 mt-0.5" />
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.16em] text-[#E6CA7E]">
                            Official Google Maps Address
                          </p>
                          <p className="text-[#F6F2EA]/90 mt-0.5 leading-relaxed">
                            {placeData?.formattedAddress ??
                              'R7FC+W57, Bardowali, Agartala, Tripura 799003, India'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            'address',
                            placeData?.formattedAddress ??
                              'R7FC+W57, Bardowali, Agartala, Tripura 799003, India'
                          )
                        }
                        aria-label="Copy official address"
                        className="p-1.5 text-[#F6F2EA]/60 hover:text-[#E6CA7E] shrink-0 cursor-pointer"
                      >
                        {copiedField === 'address' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="flex items-center justify-between gap-2 p-2.5 bg-white/[0.02] border border-white/10">
                        <div className="min-w-0">
                          <p className="text-[9px] uppercase tracking-[0.16em] text-[#F6F2EA]/50">
                            GPS Coordinates
                          </p>
                          <p className="font-mono text-[11px] text-[#E6CA7E] truncate tabular-nums mt-0.5">
                            {formattedCoords}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              'coords',
                              `${HOTEL_MAP_COORDS.lat},${HOTEL_MAP_COORDS.lng}`
                            )
                          }
                          aria-label="Copy GPS coordinates"
                          className="p-1 text-[#F6F2EA]/55 hover:text-[#E6CA7E] shrink-0 cursor-pointer"
                        >
                          {copiedField === 'coords' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 p-2.5 bg-white/[0.02] border border-white/10">
                        <div className="min-w-0">
                          <p className="text-[9px] uppercase tracking-[0.16em] text-[#F6F2EA]/50">
                            Google Plus Code
                          </p>
                          <p className="font-mono text-[11px] text-[#F6F2EA]/85 truncate mt-0.5">
                            {placeData?.plusCode ?? 'R7FC+W57 Agartala, Tripura'}
                          </p>
                        </div>
                        <Compass className="w-3.5 h-3.5 text-[#C8A24A] shrink-0" />
                      </div>
                    </div>

                    {/* Live Phone / Website from Google Maps if present */}
                    {(placeData?.nationalPhoneNumber || placeData?.websiteURI) && (
                      <div className="flex flex-wrap gap-3 pt-1">
                        {placeData.nationalPhoneNumber && (
                          <a
                            href={`tel:${placeData.internationalPhoneNumber ?? placeData.nationalPhoneNumber}`}
                            className="inline-flex items-center gap-1.5 text-xs text-[#E6CA7E] hover:underline tabular-nums"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            {placeData.nationalPhoneNumber}
                          </a>
                        )}
                        {placeData.websiteURI && (
                          <a
                            href={placeData.websiteURI}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-[#E6CA7E] hover:underline"
                          >
                            <Globe className="w-3.5 h-3.5" />
                            Listed Website
                          </a>
                        )}
                      </div>
                    )}

                    {/* Live Google Maps Amenities/Attributes if returned */}
                    {placeData && placeData.attributes.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {placeData.attributes.map((attr) => (
                          <span
                            key={attr}
                            className="px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] bg-[#C8A24A]/10 border border-[#C8A24A]/30 text-[#E6CA7E]"
                          >
                            {attr}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Live Opening Hours from Google Maps if listed */}
                    {placeData && placeData.weekdayDescriptions.length > 0 && (
                      <div className="p-3 bg-white/[0.02] border border-white/10 space-y-1.5">
                        <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-[#E6CA7E]">
                          <Clock className="w-3 h-3" />
                          Listed Hours on Google Maps
                        </p>
                        <div className="grid grid-cols-1 gap-0.5 text-[11px] text-[#F6F2EA]/75">
                          {placeData.weekdayDescriptions.map((line) => (
                            <p key={line}>{line}</p>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Interactive Live Route Calculator (Google Routes API) */}
                  <div className="pt-3 border-t border-white/10">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6CA7E]">
                        Compute Live Arrival Route
                      </p>
                      <span className="text-[10px] text-[#F6F2EA]/45">Tap any hub</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ARRIVAL_ORIGINS.map((origin) => {
                        const active = selectedOriginId === origin.id;
                        const matchedRoute =
                          routeInfo?.originId === origin.id ? routeInfo : null;
                        return (
                          <button
                            key={origin.id}
                            type="button"
                            onClick={() =>
                              setSelectedOriginId(active ? null : origin.id)
                            }
                            className={`text-left p-2.5 border transition-all cursor-pointer ${
                              active
                                ? 'bg-[#1D1810] border-[#C8A24A] text-[#F6F2EA]'
                                : 'bg-white/[0.02] border-white/10 text-[#F6F2EA]/75 hover:border-[#C8A24A]/45 hover:text-[#F6F2EA]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium leading-snug">
                                {origin.label}
                              </span>
                              <RouteIcon
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  active ? 'text-[#E6CA7E]' : 'text-[#F6F2EA]/35'
                                }`}
                              />
                            </div>
                            {matchedRoute ? (
                              <p className="font-mono text-[10px] text-[#E6CA7E] mt-1 tabular-nums">
                                {matchedRoute.distanceKm} km · {matchedRoute.durationMin} min
                              </p>
                            ) : (
                              <p className="text-[10px] text-[#F6F2EA]/45 mt-0.5">
                                {active && routeLoading
                                  ? 'Calculating…'
                                  : apiKey
                                  ? 'Plot live route'
                                  : active
                                  ? 'Directions ready below'
                                  : 'Get directions link'}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {!apiKey && selectedOriginId && (() => {
                      const chosen = ARRIVAL_ORIGINS.find((o) => o.id === selectedOriginId);
                      if (!chosen) return null;
                      const dirUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
                        chosen.query
                      )}&destination=${HOTEL_MAP_COORDS.lat},${HOTEL_MAP_COORDS.lng}`;
                      return (
                        <div className="mt-3 p-3 bg-[#1D1810]/80 border border-[#C8A24A]/45 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-[#F6F2EA]/85">
                            Route from <strong className="text-[#E6CA7E]">{chosen.label}</strong>
                          </span>
                          <a
                            href={dirUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E6CA7E] hover:underline"
                          >
                            Open Directions
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* TAB 2: LIVE GOOGLE MAPS PHOTOS WITH MANDATORY ATTRIBUTION */}
              {activeTab === 'photos' && (
                <div className="py-5 space-y-4">
                  {placeLoading ? (
                    <p className="text-xs text-[#F6F2EA]/60">
                      Loading live Google Maps photographs…
                    </p>
                  ) : placeData && placeData.photos.length > 0 ? (
                    <>
                      <div className="grid grid-cols-2 gap-2.5">
                        {placeData.photos.map((photo, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setActivePhotoIndex(idx)}
                            className="group relative aspect-[4/3] overflow-hidden border border-white/10 bg-[#141418] text-left cursor-pointer"
                          >
                            <img
                              src={photo.uri}
                              alt={`Hotel Auresta & Banquet Hall Google Maps photo ${idx + 1}`}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              loading="lazy"
                            />
                            {photo.authorName && (
                              <span className="absolute bottom-1.5 left-1.5 right-1.5 truncate bg-[#08080A]/80 px-2 py-0.5 text-[9px] text-[#F6F2EA]/80">
                                Photo: {photo.authorName}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                      <p className="text-[10px] text-[#F6F2EA]/45">
                        Live photographs retrieved directly from Google Maps Platform Places API.
                      </p>
                    </>
                  ) : (
                    <div className="p-5 border border-white/10 bg-white/[0.02] text-center space-y-3">
                      <Camera className="w-6 h-6 text-[#C8A24A] mx-auto" />
                      <p className="text-xs text-[#F6F2EA]/75">
                        View the full contributor gallery directly on the official Google Maps listing.
                      </p>
                      <a
                        href={mapExternalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#E6CA7E] hover:underline"
                      >
                        Open Google Maps Photos →
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: LIVE VERIFIED GOOGLE REVIEWS WITH MANDATORY AUTHOR ATTRIBUTIONS */}
              {activeTab === 'reviews' && (
                <div className="py-5 space-y-3.5">
                  {placeLoading ? (
                    <p className="text-xs text-[#F6F2EA]/60">
                      Loading verified Google Maps guest reviews…
                    </p>
                  ) : placeData && placeData.reviews.length > 0 ? (
                    <>
                      {placeData.reviews.map((review, idx) => (
                        <article
                          key={`${review.authorName}-${idx}`}
                          className="p-3.5 bg-white/[0.03] border border-white/10 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              {review.authorPhotoUri ? (
                                <img
                                  src={review.authorPhotoUri}
                                  alt=""
                                  className="w-6 h-6 rounded-full object-cover border border-white/15 shrink-0"
                                  referrerPolicy="no-referrer"
                                />
                              ) : null}
                              {review.authorUri ? (
                                <a
                                  href={review.authorUri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-medium text-[#E6CA7E] hover:underline truncate"
                                >
                                  {review.authorName}
                                </a>
                              ) : (
                                <span className="text-xs font-medium text-[#E6CA7E] truncate">
                                  {review.authorName}
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-[#F6F2EA]/45 whitespace-nowrap">
                              {review.relativePublishTimeDescription}
                            </span>
                          </div>

                          {review.rating !== null && (
                            <div className="flex items-center gap-0.5 text-[#E6CA7E]">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3 h-3 ${
                                    s <= (review.rating ?? 0)
                                      ? 'fill-[#E6CA7E] text-[#E6CA7E]'
                                      : 'text-[#F6F2EA]/20'
                                  }`}
                                />
                              ))}
                            </div>
                          )}

                          {review.text && (
                            <p className="text-xs text-[#F6F2EA]/80 leading-relaxed">
                              {review.text}
                            </p>
                          )}
                        </article>
                      ))}
                      <a
                        href={mapExternalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 pt-1 text-[11px] uppercase tracking-[0.16em] text-[#E6CA7E] hover:underline"
                      >
                        Read All Reviews on Google Maps →
                      </a>
                    </>
                  ) : (
                    <div className="p-5 border border-white/10 bg-white/[0.02] text-center space-y-3">
                      <Star className="w-6 h-6 text-[#C8A24A] mx-auto" />
                      <p className="text-xs text-[#F6F2EA]/75">
                        {placeData?.rating
                          ? `Rated ${placeData.rating.toFixed(1)} ★ on Google Maps. View full ratings or share your stay experience directly on Google Maps.`
                          : 'View ratings or share your stay experience directly on Google Maps.'}
                      </p>
                      <a
                        href={mapExternalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#E6CA7E] hover:underline"
                      >
                        Open Google Maps Reviews →
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer Attribution Note inside Dossier */}
            <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3 text-[10px] text-[#F6F2EA]/45">
              <span>Live data powered by Google Maps Platform</span>
              <a
                href={OFFICIAL_DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#E6CA7E] hover:underline uppercase tracking-[0.14em]"
              >
                Navigate →
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Photo Preview Modal for Live Google Maps Photos */}
      {activePhotoIndex !== null && placeData?.photos[activePhotoIndex] && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActivePhotoIndex(null)}
        >
          <div
            className="max-w-4xl w-full bg-[#0D0D10] border border-[#C8A24A]/40 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={placeData.photos[activePhotoIndex].uri}
              alt="Hotel Auresta & Banquet Hall Google Maps photograph"
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="px-5 py-3 flex items-center justify-between gap-4 text-xs text-[#F6F2EA]/75 border-t border-white/10">
              <div>
                {placeData.photos[activePhotoIndex].authorName ? (
                  placeData.photos[activePhotoIndex].authorUri ? (
                    <a
                      href={placeData.photos[activePhotoIndex].authorUri ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#E6CA7E] hover:underline"
                    >
                      Photo contributor: {placeData.photos[activePhotoIndex].authorName}
                    </a>
                  ) : (
                    <span>
                      Photo contributor: {placeData.photos[activePhotoIndex].authorName}
                    </span>
                  )
                ) : (
                  <span>Google Maps Listing Photograph</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActivePhotoIndex(null)}
                className="uppercase tracking-[0.16em] text-[10px] text-[#E6CA7E] hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

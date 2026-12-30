'use client';

import React, { useEffect, useRef, useState } from 'react';
import { TripFull } from '@/lib/types/trip';
import { Navigation, MapPin, Clock, Route, Layers } from 'lucide-react';
import { BadgeLiveDemo } from '../BadgeLiveDemo';
import { calculateDistanceKm, estimateTransitMinutes, getRecommendedLocalTransport } from '@/lib/engine/rules';
import { GoogleMapsRouteMap } from './GoogleMapsRouteMap';
import { googleMapsConfigured } from '@/lib/services/google-maps';

interface TripRouteMapProps {
  trip: TripFull;
  activeDay?: number;
  selectedActivityId?: string | null;
  onSelectActivity?: (activityId: string) => void;
  onSelectDay?: (day: number) => void;
}

export function TripRouteMap({
  trip,
  activeDay = 1,
  selectedActivityId = null,
  onSelectActivity,
  onSelectDay,
}: TripRouteMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const layerGroupRef = useRef<any>(null);
  const [selectedDay, setSelectedDay] = useState<number>(activeDay);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapProvider, setMapProvider] = useState<'LEAFLET' | 'GOOGLE'>(() =>
    googleMapsConfigured() ? 'GOOGLE' : 'LEAFLET'
  );
  const [travelMode, setTravelMode] = useState<'driving' | 'walking' | 'bicycling'>('driving');

  useEffect(() => {
    setSelectedDay(activeDay);
  }, [activeDay]);

  useEffect(() => {
    let isMounted = true;

    async function initLeafletMap() {
      if (typeof window === 'undefined' || !mapContainerRef.current) return;

      const L = (await import('leaflet')).default;
      if (!isMounted) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      let centerLat = 35.6762;
      let centerLng = 139.6503;

      const firstAct = trip.dayPlans[0]?.activities[0];
      if (firstAct && firstAct.lat && firstAct.lng) {
        centerLat = firstAct.lat;
        centerLng = firstAct.lng;
      }

      const map = L.map(mapContainerRef.current, {
        center: [centerLat, centerLng],
        zoom: 13,
        zoomControl: false,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        maxZoom: 19,
      }).addTo(map);

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      setIsMapLoaded(true);

      renderMarkers(L, map, selectedDay);
    }

    initLeafletMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !isMapLoaded) return;

    import('leaflet').then((module) => {
      const L = module.default;
      renderMarkers(L, mapInstanceRef.current, selectedDay);
    });
  }, [selectedDay, trip, isMapLoaded, selectedActivityId]);

  function renderMarkers(L: any, map: any, dayNum: number) {
    if (!layerGroupRef.current) return;
    layerGroupRef.current.clearLayers();

    const targetDay = trip.dayPlans.find((dp) => dp.dayNumber === dayNum) || trip.dayPlans[0];
    if (!targetDay) return;

    const coordinates: [number, number][] = [];

    if (trip.accommodations && trip.accommodations[0]?.lat && trip.accommodations[0]?.lng) {
      const hotel = trip.accommodations[0];
      const hotelIcon = L.divIcon({
        className: 'custom-hotel-pin',
        html: `
          <div style="background: #263A32; color: #FFFFFF; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 3px 10px rgba(48, 60, 50, 0.35); border: 2px solid #FFFFFF; font-size: 14px;">
            🏨
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      L.marker([hotel.lat, hotel.lng], { icon: hotelIcon })
        .bindPopup(`<b>${hotel.name}</b><br/><span style="color:#0B6B50">Base Accommodation</span><br/>${hotel.address || ''}`)
        .addTo(layerGroupRef.current);
    }

    targetDay.activities.forEach((act, idx) => {
      if (act.lat && act.lng) {
        coordinates.push([act.lat, act.lng]);

        const isHighlighted = selectedActivityId === act.id;
        const markerBg = isHighlighted
          ? '#F4A340'
          : act.timeSlot === 'MORNING'
          ? '#0B6B50'
          : act.timeSlot === 'AFTERNOON'
          ? '#064B3C'
          : '#263A32';

        const customIcon = L.divIcon({
          className: 'custom-map-pin',
          html: `
            <div style="background: ${markerBg}; color: ${isHighlighted ? '#102B46' : '#FFFFFF'}; width: ${isHighlighted ? 36 : 30}px; height: ${isHighlighted ? 36 : 30}px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: ${isHighlighted ? '0 0 0 4px rgba(244,163,64,0.35), 0 4px 12px rgba(16,43,70,0.4)' : '0 3px 10px rgba(64, 91, 72, 0.4)'}; border: 2px solid #FFFFFF; font-weight: 800; font-size: 12px;">
              ${idx + 1}
            </div>
          `,
          iconSize: [isHighlighted ? 36 : 30, isHighlighted ? 36 : 30],
          iconAnchor: [isHighlighted ? 18 : 15, isHighlighted ? 18 : 15],
        });

        const marker = L.marker([act.lat, act.lng], { icon: customIcon }).addTo(layerGroupRef.current);

        marker.on('click', () => {
          if (onSelectActivity) onSelectActivity(act.id);
        });

        const imgHtml = act.imageUrl
          ? `<img src="${act.imageUrl}" alt="${act.title}" style="width:100%;height:96px;object-fit:cover;border-radius:6px;margin-bottom:6px;" />`
          : '';
        marker.bindPopup(`
          <div style="font-family: sans-serif; font-size: 13px; max-width: 230px; color: #263A32;">
            ${imgHtml}
            <div style="font-weight: bold; color: #0B6B50; margin-bottom: 3px;">Stop ${idx + 1}: ${act.title}</div>
            ${act.address ? `<div style="font-size: 10px; color: #748078; margin-bottom: 3px;">📍 ${act.address}</div>` : ''}
            <div style="font-size: 11px; color: #526356; margin-bottom: 4px;">${act.suggestedArrivalTime || act.timeSlot} • ${act.durationMinutes} mins</div>
            <div style="font-size: 11px;">${act.description.substring(0, 90)}${act.description.length > 90 ? '...' : ''}</div>
          </div>
        `);
      }
    });

    if (coordinates.length >= 2) {
      const polyline = L.polyline(coordinates, {
        color: '#0B6B50',
        weight: 4,
        opacity: 0.85,
        dashArray: '7, 7',
      }).addTo(layerGroupRef.current);

      map.fitBounds(polyline.getBounds(), { padding: [45, 45] });
    } else if (coordinates.length === 1) {
      map.setView(coordinates[0], 14);
    }
  }

  const currentDayPlan = trip.dayPlans.find((dp) => dp.dayNumber === selectedDay) || trip.dayPlans[0];
  const dayLegs = (currentDayPlan?.activities || []).map((act, idx, arr) => {
    if (idx === 0) {
      return {
        from: 'Accommodation / Start',
        to: act.title,
        distKm: 0,
        mins: 0,
        mode: act.recommendedTransport || 'Arrival',
      };
    }
    const prev = arr[idx - 1];
    const distKm = act.distanceFromPreviousKm ?? calculateDistanceKm(prev.lat, prev.lng, act.lat, act.lng);
    const mins = act.transitFromPreviousMinutes ?? estimateTransitMinutes(distKm);
    const mode = act.recommendedTransport || getRecommendedLocalTransport(distKm, false);
    return {
      from: prev.title,
      to: act.title,
      distKm,
      mins,
      mode,
    };
  });

  const totalDayKm = Math.round(dayLegs.reduce((s, l) => s + l.distKm, 0) * 10) / 10;
  const totalDayTravelMins = dayLegs.reduce((s, l) => s + l.mins, 0);

  // Build Google Maps Directions URL using exact day-wise attraction coordinates/addresses
  const dayStops = (currentDayPlan?.activities || []).filter((a) => (a.lat && a.lng) || a.address);
  const googleDirectionsUrl = (() => {
    if (dayStops.length === 0) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trip.destination)}`;
    }
    const formatPoint = (a: typeof dayStops[number]) =>
      a.lat && a.lng ? `${a.lat},${a.lng}` : a.address || `${a.title}, ${trip.destination}`;
    const origin = formatPoint(dayStops[0]);
    const destination = formatPoint(dayStops[dayStops.length - 1]);
    const waypoints = dayStops.slice(1, -1).map(formatPoint).join('|');
    const base = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&travelmode=${travelMode}`;
    return waypoints ? `${base}&waypoints=${encodeURIComponent(waypoints)}` : base;
  })();

  return (
    <div className="glass-panel" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div
        style={{
          padding: '1.1rem 1.35rem',
          borderBottom: '1px solid #DCE8DF',
          backgroundColor: '#EFF5EC',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Navigation size={18} color="#0B6B50" />
          <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0B6B50' }}>
            Interactive Attraction Map & Consecutive Routes
          </h3>
          <BadgeLiveDemo
            source="LIVE"
            providerName="OpenStreetMap + Leaflet"
            tooltipText="Interactive map tiles with sequential daily route coordinates."
          />
        </div>

        {/* Day selector & Map Provider Toggle */}
        <div className="no-print" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {googleMapsConfigured() && (
            <>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700, marginRight: '0.4rem', whiteSpace: 'nowrap' }}>
                Map Provider:
              </span>
              <button
                key="leaflet"
                type="button"
                onClick={() => setMapProvider('LEAFLET')}
                style={{
                  padding: '0.3rem 0.75rem',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  backgroundColor: mapProvider === 'LEAFLET' ? '#0B6B50' : '#FFFFFF',
                  color: mapProvider === 'LEAFLET' ? '#FFFFFF' : '#0B6B50',
                  border: `1px solid ${mapProvider === 'LEAFLET' ? '#0B6B50' : '#DCE8DF'}`,
                  transition: 'all var(--transition-fast)',
                }}
              >
                <Layers size={12} style={{ marginRight: '4px' }} /> OSM
              </button>
              <button
                key="google"
                type="button"
                onClick={() => setMapProvider('GOOGLE')}
                style={{
                  padding: '0.3rem 0.75rem',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  backgroundColor: mapProvider === 'GOOGLE' ? '#0B6B50' : '#FFFFFF',
                  color: mapProvider === 'GOOGLE' ? '#FFFFFF' : '#0B6B50',
                  border: `1px solid ${mapProvider === 'GOOGLE' ? '#0B6B50' : '#DCE8DF'}`,
                  transition: 'all var(--transition-fast)',
                }}
              >
                Google Maps
              </button>
            </>
          )}

          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {trip.dayPlans.map((dp) => {
              const isActive = selectedDay === dp.dayNumber;
              return (
                <button
                  key={dp.dayNumber}
                  type="button"
                  onClick={() => {
                    setSelectedDay(dp.dayNumber);
                    if (onSelectDay) onSelectDay(dp.dayNumber);
                  }}
                  style={{
                    padding: '0.38rem 0.85rem',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    backgroundColor: isActive ? '#0B6B50' : '#FFFFFF',
                    color: isActive ? '#FFFFFF' : '#0B6B50',
                    border: `1px solid ${isActive ? '#0B6B50' : '#DCE8DF'}`,
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  Day {dp.dayNumber}
                </button>
              );
            })}
          </div>

          {/* Travel Mode Selector & Get Directions */}
          <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {(
              [
                { id: 'driving', label: 'Drive' },
                { id: 'walking', label: 'Walk' },
                { id: 'bicycling', label: 'Cycle' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setTravelMode(m.id)}
                style={{
                  padding: '0.32rem 0.65rem',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  backgroundColor: travelMode === m.id ? '#254D35' : '#FFFFFF',
                  color: travelMode === m.id ? '#FFFFFF' : '#526747',
                  border: `1px solid ${travelMode === m.id ? '#254D35' : '#DCE8DF'}`,
                }}
              >
                {m.label}
              </button>
            ))}

            <a
              href={googleDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.36rem 0.8rem',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.75rem',
                fontWeight: 700,
                backgroundColor: '#26734F',
                color: '#FFFFFF',
                textDecoration: 'none',
              }}
            >
              <Navigation size={12} /> Get Directions
            </a>
          </div>
        </div>
      </div>

      {/* Responsive Split: Map Canvas + Leg Distance & Duration Summary */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(280px, 1.45fr) minmax(260px, 1fr)',
          gap: 0,
        }}
        className="map-layout-grid"
      >
        {/* Map Canvas: Leaflet (OSM) or Google Maps */}
        {mapProvider === 'GOOGLE' ? (
          <GoogleMapsRouteMap
            trip={trip}
            activeDay={selectedDay}
            onSelectDay={(dayNum) => setSelectedDay(dayNum)}
          />
        ) : (
          <div style={{ position: 'relative', width: '100%', minHeight: '420px', height: '100%' }}>
            <link
              rel="stylesheet"
              href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
              integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
              crossOrigin=""
            />
            <div ref={mapContainerRef} style={{ width: '100%', height: '100%', minHeight: '420px', zIndex: 10 }} />

            {/* Map Legend Overlay */}
            <div
              style={{
                position: 'absolute',
                bottom: '12px',
                left: '12px',
                zIndex: 100,
                backgroundColor: 'rgba(255, 255, 255, 0.94)',
                border: '1px solid #DCE8DF',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '0.72rem',
                display: 'flex',
                gap: '10px',
                alignItems: 'center',
                color: '#263A32',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#0B6B50' }} /> Morning
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#064B3C' }} /> Afternoon
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#263A32' }} /> Evening
              </span>
              <span>🏨 Stay Base</span>
            </div>
          </div>
        )}

        {/* Route Legs & Distance Breakdown */}
        <div
          style={{
            padding: '1.25rem',
            backgroundColor: '#FAFAF5',
            borderLeft: '1px solid #DCE8DF',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.9rem',
          }}
        >
          <div>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0B6B50', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Day {selectedDay} Route Sequence
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#263A32', marginTop: '2px' }}>
              {currentDayPlan?.destinationArea || trip.destination}
            </div>
            <div style={{ display: 'flex', gap: '0.85rem', marginTop: '0.45rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Route size={13} color="#0B6B50" /> <b>{totalDayKm} km</b> total
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Clock size={13} color="#0B6B50" /> <b>~{totalDayTravelMins} mins</b> transit
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: '330px', overflowY: 'auto' }}>
            {dayLegs.length === 0 ? (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                No attraction coordinates available for Day {selectedDay}.
              </div>
            ) : (
              dayLegs.map((leg, i) => (
                <div
                  key={i}
                  style={{
                    padding: '0.75rem',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '10px',
                    border: '1px solid #DCE8DF',
                    fontSize: '0.8rem',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#0B6B50', marginBottom: '2px' }}>
                    Stop {i + 1}: {leg.to}
                  </div>
                  {i === 0 ? (
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      <MapPin size={11} style={{ display: 'inline', marginRight: 3 }} />
                      Opening stop • {leg.mode}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      From Stop {i}: <b>{leg.distKm} km</b> • <b>~{leg.mins} mins</b> • {leg.mode}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <style jsx>{`
        @media (max-width: 860px) {
          .map-layout-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}

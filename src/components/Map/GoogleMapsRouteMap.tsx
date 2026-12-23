'use client';

declare const google: any;

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { TripFull } from '@/lib/types/trip';
import { Navigation, MapPin, Clock, Route, RefreshCw } from 'lucide-react';
import { BadgeLiveDemo } from '../BadgeLiveDemo';
import { googleMapsConfigured } from '@/lib/services/google-maps';

interface GoogleMapsRouteMapProps {
  trip: TripFull;
  activeDay?: number;
  onSelectDay?: (day: number) => void;
}

const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
const MAP_LIBRARIES = ['places', 'routes', 'geometry'];

export function GoogleMapsRouteMap({ trip, activeDay = 1, onSelectDay }: GoogleMapsRouteMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const polylinesRef = useRef<any[]>([]);
  const infoWindowRef = useRef<any>(null);
  const [selectedDay, setSelectedDay] = useState<number>(activeDay);
  const [mapsLoaded, setMapsLoaded] = useState<boolean>(false);
  const [isRouteLoading, setIsRouteLoading] = useState<boolean>(false);
  const [routeSummary, setRouteSummary] = useState<{ distanceKm: number; durationMins: number; trafficMins: number } | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedDay(activeDay);
  }, [activeDay]);

  const loadGoogleMaps = useCallback((): Promise<void> => {
    if (typeof window === 'undefined' || !GOOGLE_MAPS_KEY) return Promise.resolve();
    if ((window as any).google?.maps) {
      setMapsLoaded(true);
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      const scriptId = 'google-maps-script';
      if (document.getElementById(scriptId)) {
        const checkInterval = setInterval(() => {
          if ((window as any).google?.maps) {
            clearInterval(checkInterval);
            setMapsLoaded(true);
            resolve();
          }
        }, 100);
        setTimeout(() => { clearInterval(checkInterval); reject(new Error('Google Maps script timed out')); }, 10000);
        return;
      }

      const script = document.createElement('script');
      script.id = scriptId;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_KEY}&libraries=${MAP_LIBRARIES.join(',')}&v=weekly`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        setMapsLoaded(true);
        resolve();
      };
      script.onerror = () => {
        setMapError('Failed to load Google Maps JavaScript API');
        reject(new Error('Google Maps script failed to load'));
      };
      document.head.appendChild(script);
    });
  }, [GOOGLE_MAPS_KEY]);

  useEffect(() => {
    let mounted = true;
    loadGoogleMaps()
      .then(() => { if (mounted) initMap(); })
      .catch((err) => { if (mounted) console.warn('Google Maps init error:', err); });
    return () => { mounted = false; };
  }, [loadGoogleMaps]);

  function initMap() {
    if (!mapContainerRef.current || !(window as any).google?.maps) return;

    const { maps } = (window as any).google;

    let centerLat = 35.6762;
    let centerLng = 139.6503;

    const firstAct = trip.dayPlans[0]?.activities.find((a) => a.lat && a.lng);
    if (firstAct) {
      centerLat = firstAct.lat!;
      centerLng = firstAct.lng!;
    }

    const map = new maps.Map(mapContainerRef.current, {
      center: { lat: centerLat, lng: centerLng },
      zoom: 13,
      zoomControl: true,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true,
      styles: [
        { featureType: 'poi.business', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
        { featureType: 'poi.attraction', elementType: 'labels.text', stylers: [{ saturation: -50 }] },
      ],
    });

    mapRef.current = map;
    infoWindowRef.current = new maps.InfoWindow();
    renderDay(map, selectedDay);
  }

  function clearLayers() {
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
    if (infoWindowRef.current) infoWindowRef.current.close();
  }

  const markerColors: Record<string, string> = {
    MORNING: '#0B6B50',
    AFTERNOON: '#064B3C',
    EVENING: '#263A32',
  };

  async function renderDay(map: any, dayNum: number) {
    clearLayers();

    const targetDay = trip.dayPlans.find((dp) => dp.dayNumber === dayNum) || trip.dayPlans[0];
    if (!targetDay) return;

    const coordinates: any[] = [];
    const bounds = new (window as any).google.maps.LatLngBounds();

    const hotel = trip.accommodations?.[0];
    if (hotel?.lat && hotel?.lng) {
      const hotelPos = { lat: hotel.lat, lng: hotel.lng };
      coordinates.push(hotelPos);
      bounds.extend(hotelPos);

      const hotelMarker = new (window as any).google.maps.Marker({
        position: hotelPos,
        map,
        title: hotel.name,
        label: '🏨',
        optimized: false,
      });

      const hotelInfo = new (window as any).google.maps.InfoWindow({
        content: `<div style="font-family:sans-serif;font-size:13px;max-width:240px;color:#263A32;"><b style="color:#0B6B50">${hotel.name}</b><br/><span style="color:#526356">Base Accommodation</span><br/>${hotel.address || ''}</div>`,
      });

      hotelMarker.addListener('click', () => {
        infoWindowRef.current?.close();
        hotelInfo.open(map, hotelMarker);
      });

      markersRef.current.push(hotelMarker);
    }

    const routeRequests: Array<{ origin: string; destination: string; fromLat: number; fromLng: number; toLat: number; toLng: number; actTitle: string; actIndex: number }> = [];

    targetDay.activities.forEach((act, idx) => {
      if (act.lat && act.lng) {
        const pos = { lat: act.lat, lng: act.lng };
        coordinates.push(pos);
        bounds.extend(pos);

        const color = markerColors[act.timeSlot] || '#0B6B50';

        const marker = new (window as any).google.maps.Marker({
          position: pos,
          map,
          title: act.title,
          label: {
            text: String(idx + 1),
            color: '#FFFFFF',
            fontWeight: 'bold',
            fontSize: '12px',
          },
          icon: {
            path: (window as any).google.maps.SymbolPath.CIRCLE,
            fillColor: color,
            fillOpacity: 1,
            strokeColor: '#FFFFFF',
            strokeWeight: 2,
            scale: 14,
          },
          optimized: false,
        });

        const timeLabel = act.suggestedArrivalTime || act.timeSlot;
        const infoContent = `
          <div style="font-family:sans-serif;font-size:13px;max-width:260px;color:#263A32;">
            <div style="font-weight:bold;color:#0B6B50;margin-bottom:4px;">Stop ${idx + 1}: ${act.title}</div>
            <div style="font-size:11px;color:#526356;margin-bottom:4px;">${timeLabel} • ${act.durationMinutes} mins</div>
            <div style="font-size:11px;">${act.description.substring(0, 100)}...</div>
            ${act.address ? `<div style="font-size:10px;color:#526356;margin-top:4px;">${act.address}</div>` : ''}
          </div>
        `;

        const infoWindow = new (window as any).google.maps.InfoWindow({ content: infoContent });

        marker.addListener('click', () => {
          infoWindowRef.current?.close();
          infoWindow.open(map, marker);
        });

        markersRef.current.push(marker);

        if (idx > 0) {
          const prev = targetDay.activities[idx - 1];
          if (prev.lat && prev.lng) {
            routeRequests.push({
              origin: `${prev.lat},${prev.lng}`,
              destination: `${act.lat},${act.lng}`,
              fromLat: prev.lat,
              fromLng: prev.lng,
              toLat: act.lat,
              toLng: act.lng,
              actTitle: act.title,
              actIndex: idx,
            });
          }
        }
      }
    });

    if (coordinates.length >= 2) {
      const polyPath = coordinates.map((c) => ({ lat: c.lat, lng: c.lng }));
      const polyline = new (window as any).google.maps.Polyline({
        path: polyPath,
        geodesic: true,
        strokeColor: '#0B6B50',
        strokeOpacity: 0.85,
        strokeWeight: 4,
        icons: [{ icon: { path: (window as any).google.maps.SymbolPath.FORWARD_CLOSED_ARROW }, offset: '50%' }],
        map,
      });
      polylinesRef.current.push(polyline);
      map.fitBounds(bounds, { padding: 60 });
    } else if (coordinates.length === 1) {
      map.setCenter(coordinates[0]);
      map.setZoom(15);
    }

    if (routeRequests.length > 0) {
      await fetchRouteLegs(routeRequests, map);
    }
  }

  async function fetchRouteLegs(
    requests: Array<{ origin: string; destination: string; fromLat: number; fromLng: number; toLat: number; toLng: number; actTitle: string; actIndex: number }>,
    map: any
  ) {
    setIsRouteLoading(true);
    try {
      const res = await fetch('/api/google-maps/directions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          legs: requests.map((r) => ({ origin: r.origin, destination: r.destination })),
        }),
      });
      const data = await res.json();

      if (data.success && data.legs) {
        let totalDistanceKm = 0;
        let totalDurationMins = 0;
        let totalTrafficMins = 0;

        data.legs.forEach((leg: any, idx: number) => {
          const req = requests[idx];
          if (!leg.polyline) return;

          const path = leg.polyline.map((p: { lat: number; lng: number }) => ({ lat: p.lat, lng: p.lng }));
          const poly = new (window as any).google.maps.Polyline({
            path,
            geodesic: true,
            strokeColor: '#1A73E8',
            strokeOpacity: 0.7,
            strokeWeight: 5,
            map,
          });
          polylinesRef.current.push(poly);

          totalDistanceKm += leg.distanceKm || 0;
          totalDurationMins += leg.durationMinutes || 0;
          totalTrafficMins += leg.durationInTrafficMinutes || leg.durationMinutes || 0;
        });

        setRouteSummary({
          distanceKm: Math.round(totalDistanceKm * 10) / 10,
          durationMins: totalDurationMins,
          trafficMins: totalTrafficMins,
        });
      }
    } catch (err) {
      console.warn('Route fetch failed:', err);
    } finally {
      setIsRouteLoading(false);
    }
  }

  if (!GOOGLE_MAPS_KEY) {
    return (
      <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <Navigation size={24} style={{ marginBottom: '1rem', opacity: 0.5 }} />
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0B6B50', marginBottom: '0.5rem' }}>
          Google Maps Integration
        </h3>
        <p style={{ fontSize: '0.88rem' }}>
          Set <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> in <code>.env</code> to enable real-time Google Maps data.
        </p>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '0.5rem' }}>
          Obtain a key at: Google Cloud Console → Maps JavaScript API
        </p>
      </div>
    );
  }

  if (!mapsLoaded || !mapRef.current) {
    return (
      <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '420px', gap: '1rem', color: 'var(--text-muted)' }}>
        <RefreshCw size={24} className="animate-spin" style={{ opacity: 0.5 }} />
        <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#0B6B50' }}>
          Loading Google Maps…
        </span>
      </div>
    );
  }

  if (mapError) {
    return (
      <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <MapPin size={24} style={{ marginBottom: '1rem', opacity: 0.5 }} />
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0B6B50', marginBottom: '0.5rem' }}>Map Error</h3>
        <p style={{ fontSize: '0.88rem' }}>{mapError}</p>
      </div>
    );
  }

  const currentDayPlan = trip.dayPlans.find((dp) => dp.dayNumber === selectedDay) || trip.dayPlans[0];
  const dayActivities = currentDayPlan?.activities || [];
  const mappedActivities = dayActivities.filter((a) => a.lat && a.lng);

  return (
    <div className="glass-panel" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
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
            Google Maps • Real-Time Routes & Places
          </h3>
          <BadgeLiveDemo
            source={googleMapsConfigured() ? 'LIVE' : 'DEMO'}
            providerName="Google Maps Platform"
            tooltipText="Live Google Maps tiles, Places data, and traffic-aware directions from Google Maps Platform."
          />
        </div>

        <div className="no-print" style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {trip.dayPlans.map((dp) => {
            const isActive = selectedDay === dp.dayNumber;
            return (
              <button
                key={dp.dayNumber}
                type="button"
                onClick={() => {
                  setSelectedDay(dp.dayNumber);
                  if (mapRef.current) renderDay(mapRef.current, dp.dayNumber);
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
          {isRouteLoading && (
            <button type="button" disabled style={{ padding: '0.38rem 0.85rem', fontSize: '0.78rem', opacity: 0.6 }}>
              <RefreshCw size={13} className="animate-spin" />
            </button>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(280px, 1.45fr) minmax(260px, 1fr)',
          gap: 0,
        }}
        className="map-layout-grid"
      >
        <div style={{ position: 'relative', width: '100%', minHeight: '420px', height: '100%' }}>
          <div ref={mapContainerRef} style={{ width: '100%', height: '100%', minHeight: '420px', zIndex: 10 }} />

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
              <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#0B6B50' }} /> Morning
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#064B3C' }} /> Afternoon
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#263A32' }} /> Evening
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#1A73E8' }} /> Live Route
            </span>
            <span>🏨 Stay Base</span>
          </div>

          {mappedActivities.length === 0 && (
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: '0.9rem',
                zIndex: 50,
              }}
            >
              No coordinates available for Day {selectedDay}.<br />
              Activities with lat/lng appear on the map.
            </div>
          )}
        </div>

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
            {routeSummary && (
              <div style={{ display: 'flex', gap: '0.85rem', marginTop: '0.45rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Route size={13} color="#0B6B50" /> <b>{routeSummary.distanceKm} km</b> total
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={13} color="#0B6B50" /> <b>~{routeSummary.durationMins} mins</b> standard
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#1A73E8' }}>
                  <Clock size={13} color="#1A73E8" /> <b>~{routeSummary.trafficMins} mins</b> in traffic
                </span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: '330px', overflowY: 'auto' }}>
            {mappedActivities.length === 0 ? (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                No geocoded attraction coordinates for Day {selectedDay}.
              </div>
            ) : (
              mappedActivities.map((act, i) => (
                <div
                  key={act.id}
                  style={{
                    padding: '0.75rem',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '10px',
                    border: '1px solid #DCE8DF',
                    fontSize: '0.8rem',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#0B6B50', marginBottom: '2px' }}>
                    Stop {i + 1}: {act.title}
                  </div>
                  {i === 0 ? (
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      <MapPin size={11} style={{ display: 'inline', marginRight: 3 }} />
                      Opening stop • {act.recommendedTransport || 'Arrival'}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      <span style={{ color: '#1A73E8', fontWeight: 700 }}>Live Route:</span>{' '}
                      ~{Math.round((act.distanceFromPreviousKm || 0) * 10) / 10} km •{' '}
                      ~{act.transitFromPreviousMinutes || 0} mins{' '}
                      {act.recommendedTransport ? `• ${act.recommendedTransport}` : ''}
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

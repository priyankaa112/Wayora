'use client';

import React, { useState, useEffect } from 'react';
import { FlightTrackingResult } from '@/lib/types/providers';
import { BadgeLiveDemo } from '../BadgeLiveDemo';
import {
  Plane,
  Clock,
  MapPin,
  Compass,
  Search,
  Radio,
  AlertCircle,
  CheckCircle2,
  Luggage,
} from 'lucide-react';

interface FlightTrackerCardProps {
  initialFlightNumber?: string;
}

export function FlightTrackerCard({ initialFlightNumber = 'SW-824' }: FlightTrackerCardProps) {
  const [flightNumber, setFlightNumber] = useState(initialFlightNumber);
  const [trackingData, setTrackingData] = useState<FlightTrackingResult | null>(null);
  const [providerSource, setProviderSource] = useState<'LIVE' | 'DEMO'>('DEMO');
  const [providerName, setProviderName] = useState('Wayora Radar');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function fetchFlightStatus(targetNum: string) {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/flight-tracker?flightNumber=${encodeURIComponent(targetNum)}`);

      if (!res.ok) {
        const text = await res.text();
        console.error('[FlightTracker] Server error:', res.status, text);
        setErrorMsg(`Flight tracking unavailable (${res.status})`);
        setIsLoading(false);
        return;
      }

      const data = await res.json();
      if (data.success && data.tracking) {
        setTrackingData(data.tracking.data);
        setProviderSource(data.tracking.source);
        setProviderName(data.tracking.providerName);
      } else {
        setErrorMsg('Flight not found in radar network.');
      }
    } catch (err: any) {
      setErrorMsg('Failed to query flight radar.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    fetchFlightStatus(initialFlightNumber);
  }, [initialFlightNumber]);

  return (
    <div className="glass-panel" style={{ padding: '2rem' }}>
      {/* Search Bar */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.75rem' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <input
            type="text"
            className="form-input"
            placeholder=""
            value={flightNumber}
            onChange={(e) => setFlightNumber(e.target.value)}
            style={{ paddingLeft: '2.5rem' }}
          />
          <Search
            size={18}
            color="var(--text-dim)"
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
          />
        </div>

        <button
          onClick={() => fetchFlightStatus(flightNumber)}
          className="btn-primary"
          disabled={isLoading}
          style={{ padding: '0.65rem 1.5rem' }}
        >
          {isLoading ? 'Scanning Radar...' : 'Track Flight'}
        </button>
      </div>

      {errorMsg && (
        <div
          style={{
            padding: '0.85rem',
            backgroundColor: 'rgba(244, 63, 94, 0.15)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            borderRadius: 'var(--radius-md)',
            color: '#fb7185',
            fontSize: '0.85rem',
            marginBottom: '1rem',
          }}
        >
          {errorMsg}
        </div>
      )}

      {trackingData && (
        <div className="animate-fade-in">
          {/* Card Header with Status & Live/Demo Badge */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              marginBottom: '1.5rem',
              borderBottom: '1px solid var(--border-subtle)',
              paddingBottom: '1.25rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.35rem' }}>
                <h3 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  {trackingData.airlineName} {trackingData.flightNumber}
                </h3>
                <span
                  style={{
                    padding: '0.25rem 0.65rem',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    letterSpacing: '0.04em',
                    backgroundColor:
                      trackingData.status === 'ACTIVE' ? '#EDF4EF' : '#EFF5EC',
                    color: '#0B6B50',
                    border: '1px solid #DCE8DF',
                  }}
                >
                  ● {trackingData.status}
                </span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Operated under IATA code {trackingData.airlineIata}
              </div>
            </div>

            <BadgeLiveDemo
              source={providerSource}
              providerName={providerName}
              tooltipText={
                providerSource === 'LIVE'
                  ? 'Real-time transponder data verified from AviationStack radar'
                  : 'Radar simulator active: Add AVIATIONSTACK_API_KEY in .env for live commercial ADS-B transponder telemetry.'
              }
            />
          </div>

          {/* Route Progression Graphic */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              alignItems: 'center',
              gap: '1.5rem',
              backgroundColor: '#EFF5EC',
              padding: '1.5rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.5rem',
              border: '1px solid #DCE8DF',
            }}
          >
            {/* Origin */}
            <div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>
                {trackingData.departure.iata}
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-main)', marginBottom: '0.2rem' }}>
                {trackingData.departure.airport}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Gate {trackingData.departure.gate || 'TBD'} • Terminal {trackingData.departure.terminal || '1'}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#0B6B50', marginTop: '0.35rem' }}>
                Departed: {trackingData.departure.scheduled.replace('T', ' ').substring(0, 16)}
              </div>
            </div>

            {/* Flight In-Air Animation Indicator */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem', minWidth: '120px' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>EN ROUTE</div>
              <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                <div style={{ flex: 1, height: '2px', backgroundColor: '#C6B58A' }} />
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    backgroundColor: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1px solid #0B6B50',
                  }}
                >
                  <Plane size={16} color="#0B6B50" style={{ transform: 'rotate(45deg)' }} />
                </div>
                <div style={{ flex: 1, height: '2px', backgroundColor: '#C6B58A' }} />
              </div>
              <div style={{ fontSize: '0.7rem', color: '#0B6B50', fontWeight: 600 }}>On Schedule</div>
            </div>

            {/* Destination */}
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>
                {trackingData.arrival.iata}
              </div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-main)', marginBottom: '0.2rem' }}>
                {trackingData.arrival.airport}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Gate {trackingData.arrival.gate || 'TBD'} • Terminal {trackingData.arrival.terminal || 'Intl'}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#0B6B50', marginTop: '0.35rem' }}>
                Estimated: {trackingData.arrival.scheduled.replace('T', ' ').substring(0, 16)}
              </div>
            </div>
          </div>

          {/* Telemetry Radar Metrics */}
          {trackingData.liveTelemetry && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: '1rem',
                backgroundColor: '#EFF5EC',
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid #DCE8DF',
              }}
            >
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Altitude</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  {trackingData.liveTelemetry.altitudeMeters.toLocaleString()} m
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Ground Speed</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  {trackingData.liveTelemetry.speedKmh} km/h
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Coordinates</div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)', fontFamily: 'monospace' }}>
                  {trackingData.liveTelemetry.latitude.toFixed(2)}°, {trackingData.liveTelemetry.longitude.toFixed(2)}°
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Baggage Carousel</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Luggage size={14} />
                  {trackingData.arrival.baggageBelt || 'Carousel 4'}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

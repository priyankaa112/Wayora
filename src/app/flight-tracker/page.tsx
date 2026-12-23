'use client';

import React, { useState } from 'react';
import { FlightTrackerCard } from '@/components/FlightTracker/FlightTrackerCard';
import { BadgeLiveDemo } from '@/components/BadgeLiveDemo';
import { Plane, Radio, ShieldCheck, Compass } from 'lucide-react';

export default function FlightTrackerPage() {
  const [selectedFlight, setSelectedFlight] = useState('SW-824');

  return (
    <div className="container" style={{ paddingTop: '3rem', paddingBottom: '6rem' }}>
      {/* Page Header */}
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.35rem 0.95rem',
            borderRadius: 'var(--radius-full)',
            backgroundColor: '#E5EFE5',
            border: '1px solid #C8D8C0',
            fontSize: '0.8rem',
            fontWeight: 700,
            color: '#405B48',
            marginBottom: '1rem',
          }}
        >
          <Radio size={14} color="#2E6F40" />
          <span>Global ADS-B Flight Radar</span>
        </div>

        <h1
          style={{
            fontSize: 'clamp(2rem, 4vw, 2.5rem)',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            marginBottom: '0.85rem',
            color: '#405B48',
          }}
        >
          Live & Verified Flight Status Tracker
        </h1>

        <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', maxWidth: '640px', margin: '0 auto', lineHeight: 1.6 }}>
          Track real-time flight telemetry, terminal gates, baggage belts, and delay advisories. Powered by AviationStack with transparent labeled demo mode.
        </p>
      </div>

      {/* Preset Fast Track Buttons */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '0.65rem',
          flexWrap: 'wrap',
          marginBottom: '2rem',
        }}
      >
        <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)', fontWeight: 600 }}>Quick Flight Searches:</span>
        {[
          { code: 'SW-824', label: 'SW-824 (JFK → HND Tokyo)' },
          { code: 'AC-109', label: 'AC-109 (LHR → CDG Paris)' },
          { code: 'PA-550', label: 'PA-550 (FCO Rome → DPS Bali)' },
        ].map((f) => (
          <button
            key={f.code}
            onClick={() => setSelectedFlight(f.code)}
            style={{
              padding: '0.4rem 0.85rem',
              borderRadius: 'var(--radius-full)',
              backgroundColor: selectedFlight === f.code ? '#405B48' : '#EFF5EC',
              color: selectedFlight === f.code ? '#FFFFFF' : '#405B48',
              fontSize: '0.78rem',
              fontWeight: 600,
              border: selectedFlight === f.code ? '1px solid #405B48' : '1px solid #C8D8C0',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Flight Tracker Component */}
      <div style={{ maxWidth: '820px', margin: '0 auto' }}>
        <FlightTrackerCard key={selectedFlight} initialFlightNumber={selectedFlight} />
      </div>

      {/* Transparency Note */}
      <div
        className="glass-card"
        style={{
          maxWidth: '820px',
          margin: '2rem auto 0',
          padding: '1.25rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <ShieldCheck size={28} color="#16a34a" style={{ flexShrink: 0 }} />
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)', marginBottom: '0.2rem' }}>
            Data Integrity Guarantee
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
            When an <code style={{ color: 'var(--primary)' }}>AVIATIONSTACK_API_KEY</code> is provided in your environment, Wayora connects directly to live commercial radar feeds. When unconfigured, deterministic simulation provides realistic training telemetry without fabricating live statuses.
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import { TripWizard } from '@/components/MultiStepForm/TripWizard';
import { Sparkles, Compass, ShieldCheck } from 'lucide-react';

export default function PlanTripPage() {
  return (
    <div className="container" style={{ paddingTop: '3rem', paddingBottom: '6rem' }}>
      {/* Header */}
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
            fontSize: '0.82rem',
            fontWeight: 700,
            color: '#405B48',
            marginBottom: '1rem',
          }}
        >
          <Sparkles size={14} />
          <span>Intelligent Trip Creation</span>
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
          Design Your Perfect Journey with Wayora
        </h1>

        <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', maxWidth: '640px', margin: '0 auto', lineHeight: 1.6 }}>
          Multi-step intelligent trip wizard combining live official travel APIs, rule-based budget optimization, and AI itinerary generation.
        </p>
      </div>

      {/* The Multi-Step Wizard */}
      <TripWizard />
    </div>
  );
}

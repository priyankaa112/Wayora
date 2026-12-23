'use client';

import React from 'react';
import Link from 'next/link';
import { Compass, ShieldCheck, Leaf } from 'lucide-react';

export function Footer() {
  return (
    <footer
      style={{
        borderTop: '1px solid #DCE8DF',
        backgroundColor: '#FAFAF5',
        padding: '3rem 0 2rem',
        marginTop: '4.5rem',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '2.25rem',
            marginBottom: '2.25rem',
          }}
        >
          {/* Brand info */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.85rem' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: '#0B6B50',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                }}
              >
                <Compass size={18} />
              </div>
              <span style={{ fontFamily: 'var(--font-heading)', fontSize: '1.3rem', fontWeight: 800, color: '#123C32' }}>
                Wayora
              </span>
            </div>
            <p style={{ color: '#748078', fontSize: '0.86rem', lineHeight: 1.6, fontFamily: 'var(--font-body)' }}>
              Calm, organized travel planning with day-by-day route mapping, accurate budget optimization, multi-modal transit comparison, and honest API transparency.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h4 style={{ fontSize: '0.85rem', marginBottom: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#0B6B50', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
              Explore
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.88rem', color: '#748078', fontFamily: 'var(--font-body)' }}>
              <Link href="/plan">Trip Planner Wizard</Link>
              <Link href="/trips">Saved Trips Dashboard</Link>
            </div>
          </div>

          {/* Live vs Demo Transparency */}
          <div>
            <h4 style={{ fontSize: '0.85rem', marginBottom: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#0B6B50', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
              Data Integrity
            </h4>
            <p style={{ color: '#748078', fontSize: '0.83rem', lineHeight: 1.55, marginBottom: '0.6rem', fontFamily: 'var(--font-body)' }}>
              Wayora never fabricates live rates or seat inventory. Unavailable or unconfigured live feeds fall back transparently to labeled estimates.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#0B6B50', fontSize: '0.78rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
              <ShieldCheck size={16} />
              Zero Hallucinated Availability
            </div>
          </div>

          {/* Integrations */}
          <div>
            <h4 style={{ fontSize: '0.85rem', marginBottom: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#0B6B50', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
              Supported APIs
            </h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {['Amadeus', 'Google Places', 'OpenWeather', 'Gemini AI', 'OpenStreetMap', 'Prisma ORM'].map((tech) => (
                <span
                  key={tech}
                  style={{
                    fontSize: '0.74rem',
                    padding: '0.25rem 0.6rem',
                    borderRadius: '6px',
                    backgroundColor: '#FFFFFF',
                    color: '#0B6B50',
                    border: '1px solid #DCE8DF',
                    fontWeight: 600,
                    fontFamily: 'var(--font-display)',
                  }}
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px solid #DCE8DF',
            paddingTop: '1.35rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            fontSize: '0.8rem',
            color: '#9AA9A2',
            fontFamily: 'var(--font-body)',
          }}
        >
          <div>© 2026 Wayora. Thoughtfully designed for mindful travelers.</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#0B6B50', fontWeight: 600, fontFamily: 'var(--font-display)' }}>
            <Leaf size={14} color="#0B6B50" /> Soft Sage Edition
          </div>
        </div>
      </div>
    </footer>
  );
}

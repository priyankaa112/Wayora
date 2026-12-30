'use client';

import React from 'react';
import Link from 'next/link';
import { Compass, ShieldCheck, Mountain } from 'lucide-react';

export function Footer() {
  return (
    <footer
      style={{
        borderTop: '3px solid #258BC5',
        backgroundColor: '#123653',
        color: '#DCEFFA',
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
                  backgroundColor: '#258BC5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                }}
              >
                <Compass size={18} />
              </div>
              <span style={{ fontFamily: 'var(--font-heading)', fontSize: '1.3rem', fontWeight: 800, color: '#FFFFFF' }}>
                Wayora
              </span>
            </div>
            <p style={{ color: '#DCEFFA', fontSize: '0.86rem', lineHeight: 1.6, fontFamily: 'var(--font-body)', opacity: 0.9 }}>
              Calm, organized travel planning with day-by-day route mapping, accurate budget optimization, multi-modal transit comparison, and honest API transparency.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h4 style={{ fontSize: '0.85rem', marginBottom: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#FFFFFF', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
              Explore
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.88rem', color: '#DCEFFA', fontFamily: 'var(--font-body)' }}>
              <Link href="/" style={{ color: '#DCEFFA' }}>Home</Link>
              <Link href="/plan" style={{ color: '#DCEFFA' }}>Trip Planner Wizard</Link>
              <Link href="/trips" style={{ color: '#DCEFFA' }}>Saved Trips Dashboard</Link>
            </div>
          </div>

          {/* Live vs Demo Transparency */}
          <div>
            <h4 style={{ fontSize: '0.85rem', marginBottom: '0.95rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#FFFFFF', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
              Data Integrity
            </h4>
            <p style={{ color: '#DCEFFA', fontSize: '0.83rem', lineHeight: 1.55, marginBottom: '0.6rem', fontFamily: 'var(--font-body)', opacity: 0.9 }}>
              Wayora never fabricates live rates or seat inventory. Unavailable or unconfigured live feeds fall back transparently to labeled estimates.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#16866B', fontSize: '0.78rem', fontWeight: 700, fontFamily: 'var(--font-display)', backgroundColor: '#FFFFFF', padding: '0.3rem 0.65rem', borderRadius: '9999px', width: 'fit-content' }}>
              <ShieldCheck size={15} />
              Zero Hallucinated Availability
            </div>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px solid rgba(220, 239, 250, 0.2)',
            paddingTop: '1.35rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            fontSize: '0.8rem',
            color: '#DCEFFA',
            fontFamily: 'var(--font-body)',
          }}
        >
          <div>© 2026 Wayora. Thoughtfully designed for mindful travelers.</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#E8B83D', fontWeight: 600, fontFamily: 'var(--font-display)' }}>
            <Mountain size={15} color="#E8B83D" /> Himalayan Edition
          </div>
        </div>
      </div>
    </footer>
  );
}

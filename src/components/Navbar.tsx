'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Globe,
  MapPin,
  Plane,
  BookmarkCheck,
  ShieldCheck,
  Menu,
  X,
  Radio,
  Sparkles,
  Compass,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { LANGUAGES, LanguageCode } from '@/lib/i18n/translations';

export function Navbar() {
  const pathname = usePathname();
  const { language, setLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [providerStatuses, setProviderStatuses] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/providers/status')
      .then((res) => {
        if (!res.ok) {
          return res.text().then((text) => {
            console.warn('[Navbar] Provider status error:', res.status, text);
            throw new Error(`Server error: ${res.status}`);
          });
        }
        return res.json();
      })
      .then((data) => {
        if (data.providers) setProviderStatuses(data.providers);
      })
      .catch((err) => console.warn('Could not fetch provider statuses:', err));
  }, []);

  const liveCount = providerStatuses.filter((p) => p.mode === 'LIVE').length;
  const demoCount = providerStatuses.filter((p) => p.mode === 'DEMO').length;

  return (
    <>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 1000,
          backgroundColor: '#123653',
          borderBottom: '1px solid rgba(220, 239, 250, 0.18)',
          padding: '0.85rem 0',
          boxShadow: '0 4px 18px rgba(18, 54, 83, 0.16)',
        }}
      >
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Logo */}
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  backgroundColor: '#258BC5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                }}
              >
                <Compass size={22} />
              </div>
              <span
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '1.45rem',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: '#FFFFFF',
                }}
              >
                Wayora
              </span>
            </div>
            <span
              style={{
                display: 'block',
                fontSize: '0.65rem',
                color: '#DCEFFA',
                textTransform: 'uppercase',
                letterSpacing: '0.12em',
                fontWeight: 600,
                marginTop: '-3px',
              }}
            >
              {t('nav.tagline')}
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav style={{ display: 'none', alignItems: 'center', gap: '1.35rem' }} className="desktop-nav">
            <Link
              href="/"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.92rem',
                fontWeight: 600,
                color: pathname === '/' ? '#E8B83D' : '#FFFFFF',
                transition: 'color var(--transition-fast)',
                fontFamily: 'var(--font-display)',
              }}
              aria-label={t('nav.home')}
            >
              <Home size={16} />
              {t('nav.home')}
            </Link>

            <Link
              href="/plan"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontSize: '0.92rem',
                fontWeight: 600,
                color: pathname === '/plan' ? '#E8B83D' : '#FFFFFF',
                transition: 'color var(--transition-fast)',
                fontFamily: 'var(--font-display)',
              }}
            >
              <Sparkles size={16} />
              {t('nav.plan')}
            </Link>

            <Link
              href="/trips"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontSize: '0.92rem',
                fontWeight: 600,
                color: pathname === '/trips' ? '#E8B83D' : '#FFFFFF',
                transition: 'color var(--transition-fast)',
                fontFamily: 'var(--font-display)',
              }}
            >
              <BookmarkCheck size={16} />
              {t('nav.saved')}
            </Link>

            {/* Provider Transparency Pill */}
            <button
              onClick={() => setStatusModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                background: 'rgba(220, 239, 250, 0.14)',
                border: '1px solid rgba(220, 239, 250, 0.35)',
                padding: '0.35rem 0.78rem',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.78rem',
                color: '#FFFFFF',
                fontFamily: 'var(--font-display)',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
              }}
              title="Inspect Live vs Demo Provider APIs"
            >
              <Radio size={12} color="#16866B" />
              <span>
                {t('nav.apis')}: <b style={{ color: '#DCEFFA' }}>{liveCount} {t('nav.live')}</b> /{' '}
                <b style={{ color: '#E8B83D' }}>{demoCount} {t('nav.demo')}</b>
              </span>
            </button>
          </nav>

          {/* Right Action */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', border: '1px solid #C6DCEB', borderRadius: 'var(--radius-full)', padding: '0.28rem 0.55rem', backgroundColor: '#FFFFFF' }}>
              <Globe size={14} color="#258BC5" />
              <select
                aria-label={t('nav.language')}
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#123653',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  outline: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-display)',
                }}
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName}
                  </option>
                ))}
              </select>
            </div>

            <Link href="/plan" className="btn-primary navbar-cta" style={{ padding: '0.55rem 1.05rem', fontSize: '0.86rem' }}>
              {t('nav.create')}
            </Link>

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="mobile-menu-btn"
              style={{
                color: '#FFFFFF',
                padding: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div
            style={{
              padding: '1rem 1.5rem 1.5rem',
              backgroundColor: 'var(--bg-secondary)',
              borderTop: '1px solid var(--border-light)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#123653', fontSize: '1rem', fontWeight: 600, fontFamily: 'var(--font-display)' }}
            >
              <Home size={18} color="#258BC5" />
              {t('nav.home')}
            </Link>
            <Link
              href="/plan"
              onClick={() => setMobileMenuOpen(false)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#123653', fontSize: '1rem', fontWeight: 600, fontFamily: 'var(--font-display)' }}
            >
              <Sparkles size={18} stroke="#258BC5" />
              {t('nav.plan')}
            </Link>
            <Link
              href="/trips"
              onClick={() => setMobileMenuOpen(false)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#123653', fontSize: '1rem', fontWeight: 600, fontFamily: 'var(--font-display)' }}
            >
              <BookmarkCheck size={18} color="#258BC5" />
              {t('nav.saved')}
            </Link>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setStatusModalOpen(true);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                color: '#4D687F',
                textAlign: 'left',
                fontSize: '0.9rem',
                fontWeight: 600,
                fontFamily: 'var(--font-display)',
              }}
            >
              <ShieldCheck size={18} color="#258BC5" />
              {t('nav.apis')} ({liveCount} {t('nav.live')} / {demoCount} {t('nav.demo')})
            </button>
          </div>
        )}
      </header>

      {/* Provider Transparency Modal */}
      {statusModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(48, 60, 50, 0.45)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setStatusModalOpen(false)}
        >
          <div
            className="glass-panel"
            style={{
              maxWidth: '680px',
              width: '100%',
              backgroundColor: 'var(--bg-primary)',
              padding: '2rem',
              borderRadius: 'var(--radius-xl)',
              maxHeight: '85vh',
              overflowY: 'auto',
              border: '1px solid var(--border-light)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ fontSize: '1.35rem', marginBottom: '0.25rem', color: 'var(--text-main)' }}>
                  🔌 Official Provider APIs & Transparency
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Wayora never fabricates live availability or rates. Transparent adapters switch to labeled demo data when keys are unset.
                </p>
              </div>
              <button
                onClick={() => setStatusModalOpen(false)}
                style={{ color: 'var(--text-muted)', padding: '0.25rem' }}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {providerStatuses.map((p, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-light)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.35rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-main)' }}>
                      {p.category}: {p.provider}
                    </span>
                    <span className={p.mode === 'LIVE' ? 'badge-live' : 'badge-demo'}>
                      {p.mode === 'LIVE' ? '🟢 LIVE' : '🟡 DEMO'}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{p.description}</p>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontFamily: 'monospace' }}>
                    Env: {p.envVar}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '1.5rem', textAlign: 'right' }}>
              <button onClick={() => setStatusModalOpen(false)} className="btn-secondary" style={{ padding: '0.6rem 1.25rem' }}>
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @media (min-width: 768px) {
          .desktop-nav {
            display: flex !important;
          }
          .mobile-menu-btn {
            display: none !important;
          }
        }
      `}</style>
    </>
  );
}

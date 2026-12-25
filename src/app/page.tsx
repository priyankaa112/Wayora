'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BadgeLiveDemo } from '@/components/BadgeLiveDemo';
import { saveClientTrip } from '@/lib/storage/client-trips';
import {
  Compass,
  Sparkles,
  Building,
  MapPin,
  PieChart,
  Bot,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Calendar,
  Layers,
  Radio,
  Clock,
  Navigation,
} from 'lucide-react';

const FEATURED_DESTINATIONS = [
  {
    city: 'Tokyo',
    country: 'Japan',
    image: '🗼',
    days: 5,
    budget: '$3,200',
    tag: 'Culture & High-Tech Gastronomy',
    highlights: ['Senso-ji Temple', 'teamLab Planets', 'Shibuya Sky', 'Tsukiji Market'],
    origin: 'New York (JFK)',
  },
  {
    city: 'Paris',
    country: 'France',
    image: '🥐',
    days: 4,
    budget: '$2,800',
    tag: 'Art, Architecture & Romance',
    highlights: ['Louvre Museum', 'Eiffel Tower', 'Montmartre', 'Seine River Cruise'],
    origin: 'London (LHR)',
  },
  {
    city: 'Rome',
    country: 'Italy',
    image: '🏛️',
    days: 5,
    budget: '$2,400',
    tag: 'Imperial History & Trastevere Dining',
    highlights: ['Colosseum & Forum', 'Vatican Museums', 'Pantheon', 'Trevi Fountain'],
    origin: 'New York (JFK)',
  },
  {
    city: 'Bali',
    country: 'Indonesia',
    image: '🌴',
    days: 7,
    budget: '$1,900',
    tag: 'Tropical Terraces & Sacred Temples',
    highlights: ['Tegallalang Terraces', 'Ubud Monkey Forest', 'Uluwatu Fire Dance', 'Jimbaran Feast'],
    origin: 'Sydney (SYD)',
  },
];

export default function HomePage() {
  const router = useRouter();

  async function handleQuickLaunch(dest: typeof FEATURED_DESTINATIONS[0]) {
    const today = new Date();
    const start = new Date(today.getTime() + 14 * 86400000).toISOString().split('T')[0];
    const end = new Date(today.getTime() + (14 + dest.days) * 86400000).toISOString().split('T')[0];

    const payload = {
      origin: dest.origin,
      destination: dest.city,
      destinationCountry: dest.country,
      startDate: start,
      endDate: end,
      travelersCount: 2,
      travelerType: 'FAMILY',
      totalBudget: parseInt(dest.budget.replace(/[^0-9]/g, ''), 10) || 2500,
      currency: 'USD',
      budgetTier: 'MODERATE',
      pace: 'BALANCED',
      interests: ['CULTURE', 'FOOD', 'NATURE'],
      preferences: {
        accommodationType: 'HOTEL',
        transitPreference: 'ANY',
      },
    };

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        router.push('/plan');
        return;
      }
      const data = await res.json();
      if (data.success && data.trip?.id) {
        saveClientTrip(data.trip);
        router.push(`/trip/${data.trip.id}`);
      }
    } catch (err) {
      router.push('/plan');
    }
  }

  return (
    <div style={{ overflow: 'hidden' }}>
      {/* Hero Section */}
      <section style={{ padding: '5rem 0 4rem', position: 'relative' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          {/* Top Pill */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.4rem 1.1rem',
                borderRadius: 'var(--radius-full)',
                backgroundColor: '#EDF4EF',
                border: '1px solid #DCE8DF',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#0B6B50',
                marginBottom: '1.75rem',
                fontFamily: 'var(--font-display)',
              }}
            >
              <Sparkles size={15} />
              <span>Wayora 2.0 • Hybrid AI & Rule-Based Travel Intelligence</span>
            </div>

            {/* Main Title */}
            <h1
              style={{
                fontSize: 'clamp(2.5rem, 6vw, 4.2rem)',
                fontWeight: 800,
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                marginBottom: '1.5rem',
                maxWidth: '900px',
                margin: '0 auto 1.35rem',
                color: '#123C32',
                fontFamily: 'var(--font-heading)',
              }}
            >
              Plan smarter, travel calmly. <br />
              <span style={{ color: '#0B6B50', fontWeight: 800 }}>
                Organized itineraries with zero guesswork.
              </span>
            </h1>

          <p
            style={{
              fontSize: 'clamp(1rem, 2vw, 1.2rem)',
              color: 'var(--text-muted)',
              maxWidth: '720px',
              margin: '0 auto 2.5rem',
              lineHeight: 1.6,
            }}
          >
            End-to-end trip creation combining official travel APIs, rule-based budget optimization, day-by-day interactive route maps, and a persistent AI Copilot that adapts to you in real-time.
          </p>

          {/* CTA Buttons */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '3.5rem' }}>
            <Link
              href="/plan"
              className="btn-primary"
              style={{ padding: '0.9rem 2.2rem', fontSize: '1.05rem', borderRadius: 'var(--radius-full)' }}
            >
              <Sparkles size={18} /> Start Planning Your Trip
            </Link>
          </div>

          {/* Trust Metrics Bar */}
          <div
            className="glass-panel"
            style={{
              maxWidth: '920px',
              margin: '0 auto',
              padding: '1.5rem 2rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1.5rem',
              textAlign: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#0B6B50', fontFamily: 'var(--font-heading)' }}>100%</div>
              <div style={{ fontSize: '0.8rem', color: '#748078' }}>Transparent API Attribution</div>
            </div>
            <div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#0B6B50', fontFamily: 'var(--font-heading)' }}>Zero</div>
              <div style={{ fontSize: '0.8rem', color: '#748078' }}>Fabricated Live Rates</div>
            </div>
            <div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#0B6B50', fontFamily: 'var(--font-heading)' }}>Hybrid AI</div>
              <div style={{ fontSize: '0.8rem', color: '#748078' }}>LLM + Rule-Based Engine</div>
            </div>
            <div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#0B6B50', fontFamily: 'var(--font-heading)' }}>Live Radar</div>
              <div style={{ fontSize: '0.8rem', color: '#748078' }}>ADS-B Flight Tracking</div>
            </div>
          </div>
        </div>
      </section>

      {/* 1-Click Itinerary Starters */}
      <section style={{ padding: '4rem 0' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Curated Expeditions
              </span>
              <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.35rem' }}>
                One-Click Instant Trip Demonstrations
              </h2>
            </div>
            <Link href="/plan" style={{ color: 'var(--primary)', fontSize: '0.9rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
              Custom Trip Planner <ArrowRight size={16} />
            </Link>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {FEATURED_DESTINATIONS.map((dest) => (
              <div
                key={dest.city}
                className="glass-card"
                style={{
                  padding: '1.75rem',
                  display: 'flex',
                  flexDirection: 'column',
                  borderRadius: 'var(--radius-lg)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <span style={{ fontSize: '2.3rem' }}>{dest.image}</span>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: '#E5EFE5',
                      color: '#405B48',
                      border: '1px solid #C8D8C0',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                    }}
                  >
                    {dest.days} Days • {dest.budget}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.25rem' }}>
                  {dest.city}, {dest.country}
                </h3>
                <p style={{ color: 'var(--text-dim)', fontSize: '0.78rem', marginBottom: '1rem' }}>
                  {dest.tag}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginBottom: '1.5rem' }}>
                  {dest.highlights.map((h, i) => (
                    <div key={i} style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <CheckCircle2 size={13} color="#16a34a" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => handleQuickLaunch(dest)}
                  className="btn-primary"
                  style={{
                    marginTop: 'auto',
                    width: '100%',
                    padding: '0.75rem',
                    fontSize: '0.88rem',
                  }}
                >
                  <Sparkles size={15} /> Generate {dest.city} Itinerary
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Architectural Pillars */}
      <section style={{ padding: '4rem 0', backgroundColor: '#EFF5EC', borderTop: '1px solid #C8D8C0', borderBottom: '1px solid #C8D8C0' }}>
        <div className="container">
            <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0B6B50', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'var(--font-display)' }}>
                Built for Modern Travelers
              </span>
              <h2 style={{ fontSize: '2.3rem', fontWeight: 800, color: '#123C32', marginTop: '0.35rem', fontFamily: 'var(--font-heading)' }}>
                Why Wayora is Built Different
              </h2>
            </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: '1.75rem',
            }}
          >
            {/* Pillar 1 */}
            <div className="glass-panel" style={{ padding: '1.85rem' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  backgroundColor: '#EDF4EF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#0B6B50',
                  marginBottom: '1.15rem',
                }}
              >
                <PieChart size={22} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#123C32', marginBottom: '0.5rem', fontFamily: 'var(--font-heading)' }}>
                Algorithmic Budget Optimizer
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                Dynamic reallocation engine balancing flights, stays, dining, and sightseeing. Select strategies like "Luxury Stays + Saver Flights" or "Maximum Sightseeing" with real-time budget warnings.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="glass-panel" style={{ padding: '1.85rem' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  backgroundColor: '#EDF4EF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#0B6B50',
                  marginBottom: '1.15rem',
                }}
              >
                <Navigation size={22} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#123C32', marginBottom: '0.5rem', fontFamily: 'var(--font-heading)' }}>
                Haversine Geographic Clustering
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                Activities within each day are sequenced using nearest-neighbor coordinates, cutting transit times and rendering clean daily polyline routes on interactive Leaflet maps.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="glass-panel" style={{ padding: '1.85rem' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  backgroundColor: '#EDF4EF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#0B6B50',
                  marginBottom: '1.15rem',
                }}
              >
                <Bot size={22} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#123C32', marginBottom: '0.5rem', fontFamily: 'var(--font-heading)' }}>
                Persistent Conversational Copilot
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                Chat with your dedicated AI assistant to make Day 2 more kid-friendly, swap rain-day activities, or reduce total budget. All refinements persist directly to the database.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Provider Transparency Section */}
      <section style={{ padding: '4.5rem 0' }}>
        <div className="container">
          <div
            className="glass-panel"
            style={{
              padding: '2.75rem',
              borderRadius: 'var(--radius-xl)',
              backgroundColor: '#EFF5EC',
              border: '1px solid #C8D8C0',
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '2.25rem', alignItems: 'center' }}>
              <div>
                <span
                  style={{
                    backgroundColor: '#E5EFE5',
                    color: '#405B48',
                    border: '1px solid #C8D8C0',
                    padding: '4px 12px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                  }}
                >
                  Honest Data Guarantee
                </span>
                <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#405B48', marginTop: '0.75rem', marginBottom: '1rem' }}>
                  Live Data When Authorized. <br />
                  Labeled Estimates Otherwise.
                </h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                  Wayora adheres to strict data authenticity standards. We never pretend estimated rates are live. Every flight, stay, and activity clearly indicates its data origin.
                </p>

                <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
                  <span className="badge-live">Verified Live: Amadeus API</span>
                  <span className="badge-demo">Estimated: Curated Dataset</span>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  padding: '1.5rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid #C8D8C0',
                  fontSize: '0.84rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.7rem',
                  color: '#303C32',
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--text-main)', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
                  Supported Official Integrations:
                </div>
                <div>✈️ <b>Amadeus API:</b> Live flight offers & hotel lists</div>
                <div>📍 <b>Google Places:</b> Real-time points of interest & photos</div>
                <div>⛅ <b>OpenWeatherMap:</b> Atmospheric 7-day forecasts</div>
                <div>🧠 <b>Google Gemini:</b> Hyper-personalized itinerary reasoning</div>
                <div>🗺️ <b>OpenStreetMap:</b> Vector tile layers & waypoint pathfinding</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section style={{ padding: '3rem 0 5rem', textAlign: 'center' }}>
        <div className="container">
          <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '1rem' }}>
            Ready to experience the future of travel planning?
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', maxWidth: '580px', margin: '0 auto 2rem' }}>
            No more messy spreadsheets or tabs. Create, optimize, refine, and save your trip today.
          </p>
          <Link
            href="/plan"
            className="btn-primary"
            style={{ padding: '0.95rem 2.5rem', fontSize: '1.1rem', borderRadius: 'var(--radius-full)' }}
          >
            <Sparkles size={20} /> Create Your Wayora Itinerary
          </Link>
        </div>
      </section>
    </div>
  );
}

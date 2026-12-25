'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TripFull } from '@/lib/types/trip';
import { BadgeLiveDemo } from '@/components/BadgeLiveDemo';
import { getAllClientTrips, saveClientTrip, deleteClientTrip } from '@/lib/storage/client-trips';
import {
  Compass,
  Calendar,
  Users,
  DollarSign,
  Plus,
  Trash2,
  Copy,
  Upload,
  Search,
  ExternalLink,
  Sparkles,
  MapPin,
  Clock,
} from 'lucide-react';

export default function SavedTripsPage() {
  const router = useRouter();
  const [trips, setTrips] = useState<TripFull[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [importJsonText, setImportJsonText] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    loadTrips();
  }, []);

  async function loadTrips() {
    setIsLoading(true);
    const localTrips = getAllClientTrips();
    const mergedMap = new Map<string, TripFull>();
    for (const lt of localTrips) mergedMap.set(lt.id, lt);

    try {
      const res = await fetch('/api/trips', { cache: 'no-store' });

      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.trips)) {
          for (const st of data.trips as TripFull[]) {
            mergedMap.set(st.id, st);
          }
        }
      } else {
        const text = await res.text().catch(() => '');
        console.error('[Trips] Load error:', res.status, text);
      }
    } catch (err) {
      console.error('Failed to load trips:', err);
    } finally {
      const merged = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setTrips(merged);
      setIsLoading(false);
    }
  }

  async function handleDeleteTrip(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this trip?')) return;

    try {
      await fetch(`/api/trips/${id}`, { method: 'DELETE' });
      deleteClientTrip(id);
      setTrips((prev) => prev.filter((t) => t.id !== id));
      setStatusMessage('Trip deleted successfully.');
      setTimeout(() => setStatusMessage(''), 3000);
    } catch (err) {
      console.error('Delete error:', err);
    }
  }

  async function handleCloneTrip(trip: TripFull, e: React.MouseEvent) {
    e.stopPropagation();
    const cloned: TripFull = {
      ...trip,
      id: `trip-clone-${Date.now()}`,
      title: `Copy of ${trip.title}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cloned),
      });

      if (!res.ok) {
        const text = await res.text();
        console.error('[Trips] Clone error:', res.status, text);
        alert('Failed to clone trip. Please try again.');
        return;
      }

      const data = await res.json();
      if (data.success && data.trip?.id) {
        saveClientTrip(data.trip);
        router.push(`/trip/${data.trip.id}`);
      }
    } catch (err) {
      console.error('Clone error:', err);
    }
  }

  async function handleImportJSON() {
    try {
      const parsed: TripFull = JSON.parse(importJsonText);
      parsed.id = `trip-import-${Date.now()}`;
      parsed.title = `${parsed.title} (Imported)`;

      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });

      if (!res.ok) {
        const text = await res.text();
        console.error('[Trips] Import error:', res.status, text);
        alert('Failed to import trip. Please try again.');
        return;
      }

      const data = await res.json();
      if (data.success && data.trip?.id) {
        setShowImportModal(false);
        router.push(`/trip/${data.trip.id}`);
      }
    } catch (err) {
      alert('Invalid Trip JSON format.');
    }
  }

  const filteredTrips = trips.filter(
    (t) =>
      t.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.destinationCountry && t.destinationCountry.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="container" style={{ paddingTop: '3rem', paddingBottom: '6rem' }}>
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '2.5rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.4rem' }}>
            Saved Trips Dashboard
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
            Manage, clone, reopen, or export your saved travel itineraries.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => setShowImportModal(true)}
            className="btn-secondary"
            style={{ padding: '0.6rem 1.15rem' }}
          >
            <Upload size={16} /> Import JSON
          </button>
          <Link href="/plan" className="btn-primary" style={{ padding: '0.6rem 1.25rem' }}>
            <Plus size={16} /> Create New Trip
          </Link>
        </div>
      </div>

      {statusMessage && (
        <div
          style={{
            padding: '0.75rem 1rem',
            backgroundColor: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: 'var(--radius-md)',
            color: '#34d399',
            fontSize: '0.85rem',
            marginBottom: '1.5rem',
          }}
        >
          {statusMessage}
        </div>
      )}

      {/* Search Bar */}
      <div style={{ position: 'relative', marginBottom: '2rem' }}>
        <input
          type="text"
          className="form-input"
          placeholder=""
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ paddingLeft: '2.6rem' }}
        />
        <Search
          size={18}
          color="var(--text-dim)"
          style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }}
        />
      </div>

      {/* Loading indicator */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--primary)' }}>
          <Sparkles size={24} className="animate-spin" />
          <div style={{ marginTop: '0.5rem' }}>Loading saved journeys...</div>
        </div>
      ) : filteredTrips.length === 0 ? (
        /* Empty State */
        <div
          className="glass-panel"
          style={{ textAlign: 'center', padding: '4rem 2rem', borderRadius: 'var(--radius-xl)' }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '16px',
              backgroundColor: '#E5EFE5',
              border: '1px solid #C8D8C0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem',
              color: '#405B48',
            }}
          >
            <Compass size={32} />
          </div>
          <h3 style={{ fontSize: '1.35rem', marginBottom: '0.5rem' }}>No Saved Trips Yet</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: '420px', margin: '0 auto 1.75rem' }}>
            Start with our intelligent multi-step planner to create your first customized itinerary!
          </p>
          <Link href="/plan" className="btn-primary" style={{ padding: '0.75rem 1.75rem' }}>
            Plan Your First Trip
          </Link>
        </div>
      ) : (
        /* Trips Grid */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
            gap: '1.75rem',
          }}
        >
          {filteredTrips.map((t) => {
            const totalActs = t.dayPlans.reduce((s, dp) => s + dp.activities.length, 0);

            return (
              <div
                key={t.id}
                onClick={() => router.push(`/trip/${t.id}`)}
                className="glass-card"
                style={{
                  padding: '1.75rem',
                  display: 'flex',
                  flexDirection: 'column',
                  cursor: 'pointer',
                  position: 'relative',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: '#E5EFE5',
                      color: '#405B48',
                      border: '1px solid #C8D8C0',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                    }}
                  >
                    {t.destination} • {t.durationDays} Days
                  </span>

                  <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    {t.travelerType}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#405B48', marginBottom: '0.5rem' }}>
                  {t.title}
                </h3>

                <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: '1.25rem', lineHeight: 1.5 }}>
                  {t.startDate} to {t.endDate} • From {t.origin}
                </p>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '0.75rem',
                    backgroundColor: '#EFF5EC',
                    padding: '0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid #C8D8C0',
                    marginBottom: '1.25rem',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Budget</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#2E6F40' }}>
                      {t.currency} {t.totalBudget.toLocaleString()}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Activities</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
                      {totalActs} stops
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: 'auto',
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: '0.85rem',
                  }}
                >
                  <span style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    Open Itinerary <ExternalLink size={13} />
                  </span>

                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      onClick={(e) => handleCloneTrip(t, e)}
                      style={{ color: 'var(--text-muted)', padding: '0.35rem', borderRadius: '4px' }}
                      title="Clone Trip"
                    >
                      <Copy size={15} />
                    </button>
                    <button
                      onClick={(e) => handleDeleteTrip(t.id, e)}
                      style={{ color: 'var(--accent-rose)', padding: '0.35rem', borderRadius: '4px' }}
                      title="Delete Trip"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Import JSON Modal */}
      {showImportModal && (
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
          onClick={() => setShowImportModal(false)}
        >
          <div
            className="glass-panel"
            style={{
              maxWidth: '560px',
              width: '100%',
              backgroundColor: '#FFFFFF',
              padding: '2rem',
              borderRadius: 'var(--radius-xl)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Import Wayora Itinerary JSON</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              Paste a previously shared or exported Wayora JSON payload to restore and edit it.
            </p>

            <textarea
              className="form-input"
              rows={8}
              placeholder=''
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              style={{ fontFamily: 'monospace', fontSize: '0.8rem', marginBottom: '1.25rem' }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button onClick={() => setShowImportModal(false)} className="btn-secondary">
                Cancel
              </button>
              <button onClick={handleImportJSON} className="btn-primary">
                Import & Open
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

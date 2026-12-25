'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  TripFull,
  BudgetAllocationItem,
  TransportMode,
  RouteOptionDetail,
  AccommodationOptionItem,
} from '@/lib/types/trip';
import { DayTimeline } from '@/components/Itinerary/DayTimeline';
import { TripRouteMap } from '@/components/Map/TripRouteMap';
import { BudgetOptimizer } from '@/components/Budget/BudgetOptimizer';
import { MultiModalRouteNavigator } from '@/components/Transport/MultiModalRouteNavigator';
import { TripAssistantChat } from '@/components/Chat/TripAssistantChat';
import { BadgeLiveDemo } from '@/components/BadgeLiveDemo';
import { DualPrice } from '@/components/DualPrice';
import { SafeImage } from '@/components/SafeImage';
import { inferDestinationCurrency } from '@/lib/engine/currency';
import { formatDateWithWeekday, recalculateBudgetFromTrip } from '@/lib/engine/rules';
import { getStayImageUrl } from '@/lib/data/media';
import { getClientTrip, saveClientTrip } from '@/lib/storage/client-trips';
import {
  Calendar,
  Share2,
  FileDown,
  Copy,
  Save,
  Check,
  Building,
  MapPin,
  Sparkles,
  ArrowLeft,
  Pencil,
  Plus,
  Home,
  Star,
  ExternalLink,
  CheckCircle2,
  Info,
} from 'lucide-react';

export default function TripDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [trip, setTrip] = useState<TripFull | null>(null);
  const [activeDay, setActiveDay] = useState<number>(1);
  const [stayFilter, setStayFilter] = useState<'ALL' | 'GOIBIBO' | 'AIRBNB'>('ALL');
  const [selectedStayId, setSelectedStayId] = useState<string>('');
  const [isEditMode, setIsEditMode] = useState<boolean>(true);
  const [addTrigger, setAddTrigger] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [copyShareMsg, setCopyShareMsg] = useState('');

  useEffect(() => {
    if (!id) return;

    fetch(`/api/trips/${id}`, { cache: 'no-store' })
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.trip) {
            setTrip(data.trip);
            saveClientTrip(data.trip);
            if (data.trip.accommodations?.[0]?.id) {
              setSelectedStayId(data.trip.accommodations[0].id);
            }
            return;
          }
        }
        // Fallback: check local saved trips (handles Vercel serverless cross-container cold starts)
        const localTrip = getClientTrip(id);
        if (localTrip) {
          setTrip(localTrip);
          if (localTrip.accommodations?.[0]?.id) {
            setSelectedStayId(localTrip.accommodations[0].id);
          }
          // Re-sync to server storage in background
          fetch('/api/trips', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(localTrip),
          }).catch(() => {});
          return;
        }
        const text = await res.text().catch(() => '');
        console.error('[TripDetail] Load error:', res.status, text);
      })
      .catch((err) => {
        console.error('Failed to load trip:', err);
        const localTrip = getClientTrip(id);
        if (localTrip) {
          setTrip(localTrip);
          if (localTrip.accommodations?.[0]?.id) {
            setSelectedStayId(localTrip.accommodations[0].id);
          }
        }
      })
      .finally(() => setIsLoading(false));
  }, [id]);

  async function handleUpdateTrip(updatedTrip: TripFull, customToast?: string) {
    const syncedTrip: TripFull = {
      ...updatedTrip,
      budget: recalculateBudgetFromTrip(updatedTrip),
      updatedAt: new Date().toISOString(),
    };
    setTrip(syncedTrip);
    saveClientTrip(syncedTrip);
    setIsSaving(true);
    try {
      const res = await fetch(`/api/trips/${syncedTrip.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(syncedTrip),
      });

      if (!res.ok) {
        const text = await res.text();
        console.error('[TripDetail] Save error:', res.status, text);
        setSaveSuccessMsg('Failed to save trip');
        setTimeout(() => setSaveSuccessMsg(''), 3000);
        return;
      }

      setSaveSuccessMsg(customToast || 'Trip changes saved.');
      setTimeout(() => setSaveSuccessMsg(''), 3000);
    } catch (err) {
      console.warn('Save error:', err);
    } finally {
      setIsSaving(false);
    }
  }

  function handleSelectTransportMode(mode: TransportMode, option: RouteOptionDetail) {
    if (!trip) return;

    const updatedBudget: BudgetAllocationItem = {
      ...trip.budget,
      flightsActual: option.totalPrice,
    };

    const updatedTrip: TripFull = {
      ...trip,
      selectedTransportMode: mode,
      budget: updatedBudget,
    };

    handleUpdateTrip(
      updatedTrip,
      `Switched intercity mode to ${option.operator} (${mode}) & updated budget.`
    );
  }

  function handleSelectStay(hotel: AccommodationOptionItem) {
    if (!trip) return;
    setSelectedStayId(hotel.id);

    const stayTotal = hotel.pricePerNight * Math.max(1, trip.durationDays);
    const updatedBudget: BudgetAllocationItem = {
      ...trip.budget,
      staysActual: stayTotal,
    };

    const updatedTrip: TripFull = {
      ...trip,
      budget: updatedBudget,
    };

    handleUpdateTrip(updatedTrip, `Selected ${hotel.name} & updated accommodation budget.`);
  }

  function handleDownloadPDF() {
    window.print();
  }

  function handleShareJSON() {
    if (!trip) return;
    const jsonStr = JSON.stringify(trip, null, 2);
    navigator.clipboard.writeText(jsonStr);
    setCopyShareMsg('Trip JSON copied to clipboard.');
    setTimeout(() => setCopyShareMsg(''), 3000);
  }

  async function handleCloneTrip() {
    if (!trip) return;
    const clonedTrip: TripFull = {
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
        body: JSON.stringify(clonedTrip),
      });
      const data = await res.json();
      if (data.success && data.trip?.id) {
        router.push(`/trip/${data.trip.id}`);
      }
    } catch (err) {
      console.error('Clone failed:', err);
    }
  }

  function scrollToSection(sectionId: string) {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  if (isLoading) {
    return (
      <div className="container" style={{ padding: '6rem 1.5rem', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.15rem', color: '#405B48', fontWeight: 700 }}>
          <Sparkles size={22} className="animate-spin" />
          <span>Loading your Wayora Itinerary...</span>
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="container" style={{ padding: '6rem 1.5rem', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.75rem', marginBottom: '0.75rem' }}>Trip Not Found</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          The requested itinerary could not be loaded from the database.
        </p>
        <button onClick={() => router.push('/plan')} className="btn-primary">
          Plan a New Trip
        </button>
      </div>
    );
  }

  const currMeta = inferDestinationCurrency(trip.destination, trip.destinationCountry);
  const localCurrency = trip.localCurrency || currMeta.localCurrency;
  const isInIndia = trip.isInIndia ?? currMeta.isInIndia;

  const allStays = trip.accommodations || [];
  const goibiboStays = allStays.filter(
    (h) => h.providerType === 'GOIBIBO' || (!h.providerType && !h.name.toLowerCase().includes('villa') && !h.name.toLowerCase().includes('loft'))
  );
  const airbnbStays = allStays.filter(
    (h) => h.providerType === 'AIRBNB' || (!h.providerType && (h.name.toLowerCase().includes('villa') || h.name.toLowerCase().includes('loft') || h.name.toLowerCase().includes('penthouse')))
  );
  const displayStays =
    stayFilter === 'GOIBIBO' ? goibiboStays : stayFilter === 'AIRBNB' ? airbnbStays : allStays;

  return (
    <div style={{ paddingBottom: '5.5rem' }}>
      {/* Print-only Header Banner for Clean PDF Export */}
      <div
        className="print-only-block"
        style={{
          display: 'none',
          padding: '1.25rem 1.5rem',
          backgroundColor: '#EFF5EC',
          borderBottom: '2px solid #405B48',
          marginBottom: '1.5rem',
        }}
      >
        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#405B48', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Wayora Travel Itinerary • Generated {new Date().toLocaleDateString()}
        </div>
        <h1 style={{ fontSize: '1.85rem', color: '#405B48', marginTop: '0.25rem' }}>{trip.title}</h1>
      </div>

      {/* Sticky Actions & Quick-Jump Toolbar */}
      <div
        className="no-print"
        style={{
          backgroundColor: '#EFF5EC',
          borderBottom: '1px solid #C8D8C0',
          padding: '0.9rem 0',
        }}
      >
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <button
              type="button"
              onClick={() => router.push('/trips')}
              className="btn-secondary"
              style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}
            >
              <ArrowLeft size={14} /> Saved Trips
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              {saveSuccessMsg && (
                <span style={{ fontSize: '0.8rem', color: '#2E6F40', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Check size={14} /> {saveSuccessMsg}
                </span>
              )}
              {copyShareMsg && (
                <span style={{ fontSize: '0.8rem', color: '#405B48', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Check size={14} /> {copyShareMsg}
                </span>
              )}
            </div>

            {/* Primary Itinerary Actions */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setIsEditMode((v) => !v)}
                className={isEditMode ? 'btn-sage' : 'btn-secondary'}
                style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}
              >
                <Pencil size={14} />
                {isEditMode ? 'Editing On' : 'Edit Itinerary'}
              </button>

              <button
                type="button"
                onClick={() => {
                  scrollToSection('section-daywise');
                  setAddTrigger((n) => n + 1);
                }}
                className="btn-secondary"
                style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}
              >
                <Plus size={14} /> Add Activity
              </button>

              <button
                type="button"
                onClick={() => handleUpdateTrip(trip, 'Itinerary saved to database.')}
                disabled={isSaving}
                className="btn-secondary"
                style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}
              >
                <Save size={14} /> {isSaving ? 'Saving...' : 'Save Trip'}
              </button>

              <button
                type="button"
                onClick={handleDownloadPDF}
                className="btn-primary"
                style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
                title="Download complete updated itinerary as PDF"
              >
                <FileDown size={14} /> Download as PDF
              </button>

              <button
                type="button"
                onClick={handleShareJSON}
                className="btn-secondary"
                style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}
                title="Copy shareable trip JSON"
              >
                <Share2 size={14} />
              </button>

              <button
                type="button"
                onClick={handleCloneTrip}
                className="btn-secondary"
                style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}
                title="Duplicate this trip"
              >
                <Copy size={14} />
              </button>
            </div>
          </div>

          {/* Section Quick-Jump Navigation */}
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', paddingTop: '0.5rem', borderTop: '1px solid #C8D8C0' }}>
            {[
              { id: 'section-overview', label: 'A. Trip Overview' },
              { id: 'section-daywise', label: 'B. Day-Wise Itinerary' },
              { id: 'section-map', label: 'C. Map & Routes' },
              { id: 'section-transport', label: 'D. Transportation' },
              { id: 'section-stays', label: 'E. Accommodation' },
              { id: 'section-budget', label: 'F. Budget Breakdown' },
            ].map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => scrollToSection(nav.id)}
                style={{
                  padding: '0.35rem 0.85rem',
                  borderRadius: '9999px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  backgroundColor: '#FFFFFF',
                  color: '#405B48',
                  border: '1px solid #C8D8C0',
                }}
              >
                {nav.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Container: All 6 Organized Sections */}
      <div className="container" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '2.75rem' }}>
        {/* SECTION A: TRIP OVERVIEW */}
        <section id="section-overview" className="glass-panel" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#405B48', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.3rem' }}>
                Section A • Trip Overview
              </div>
              <h1 style={{ fontSize: 'clamp(1.65rem, 3.2vw, 2.25rem)', fontWeight: 800, color: '#405B48', lineHeight: 1.2 }}>
                {trip.title}
              </h1>
            </div>
            <BadgeLiveDemo
              source="DEMO"
              providerName="Wayora Hybrid Engine"
              tooltipText="Schedules, routes, and costs distinguish live API responses from curated estimates."
            />
          </div>

          {/* 6 Structured Overview Metrics */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '1rem',
              marginBottom: '1.5rem',
            }}
          >
            <div style={{ padding: '1rem', backgroundColor: '#EFF5EC', borderRadius: '10px', border: '1px solid #C8D8C0' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>Destination</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#303C32', marginTop: '3px' }}>
                {trip.destination}{trip.destinationCountry ? `, ${trip.destinationCountry}` : ''}
              </div>
            </div>

            <div style={{ padding: '1rem', backgroundColor: '#EFF5EC', borderRadius: '10px', border: '1px solid #C8D8C0' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>Starting Location</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#303C32', marginTop: '3px' }}>
                {trip.origin || 'Not specified'}
              </div>
            </div>

            <div style={{ padding: '1rem', backgroundColor: '#EFF5EC', borderRadius: '10px', border: '1px solid #C8D8C0' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>Travel Dates</div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#303C32', marginTop: '3px', lineHeight: 1.35 }}>
                {formatDateWithWeekday(trip.startDate)} <br />
                to {formatDateWithWeekday(trip.endDate)}
              </div>
            </div>

            <div style={{ padding: '1rem', backgroundColor: '#EFF5EC', borderRadius: '10px', border: '1px solid #C8D8C0' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase' }}>Duration & Travellers</div>
              <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#303C32', marginTop: '3px' }}>
                {trip.durationDays} {trip.durationDays === 1 ? 'Day' : 'Days'} • {trip.travelersCount}{' '}
                {trip.travelersCount === 1 ? 'Traveler' : 'Travelers'}
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Group Type: {trip.travelerType}</div>
            </div>
          </div>

          {/* Total Estimated Budget + Preferences */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1rem',
              padding: '1.15rem',
              backgroundColor: '#FAFAF5',
              borderRadius: '12px',
              border: '1px solid #C8D8C0',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: '4px' }}>
                Total Estimated Budget (Matches Breakdown Below)
              </div>
              <DualPrice
                amount={trip.budget.totalEstimated}
                currency={trip.currency}
                destination={trip.destination}
                destinationCountry={trip.destinationCountry}
                localCurrency={localCurrency}
                isInIndia={isInIndia}
                size="xl"
                color="#405B48"
              />
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                Target Limit: <b>{trip.currency} {trip.totalBudget.toLocaleString()}</b>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: '0.45rem' }}>
                Travel Preferences
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                <span style={{ fontSize: '0.76rem', fontWeight: 700, padding: '3px 10px', borderRadius: '9999px', backgroundColor: '#E5EFE5', color: '#405B48' }}>
                  Tier: {trip.budgetTier}
                </span>
                <span style={{ fontSize: '0.76rem', fontWeight: 700, padding: '3px 10px', borderRadius: '9999px', backgroundColor: '#E5EFE5', color: '#405B48' }}>
                  Pace: {trip.pace}
                </span>
                {trip.preferences?.accommodationType && (
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, padding: '3px 10px', borderRadius: '9999px', backgroundColor: '#E5EFE5', color: '#405B48' }}>
                    Stay: {trip.preferences.accommodationType}
                  </span>
                )}
                {trip.selectedTransportMode && (
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, padding: '3px 10px', borderRadius: '9999px', backgroundColor: '#E5EFE5', color: '#405B48' }}>
                    Transport: {trip.selectedTransportMode}
                  </span>
                )}
                {trip.interests?.map((interest) => (
                  <span
                    key={interest}
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      padding: '3px 9px',
                      borderRadius: '9999px',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #C8D8C0',
                      color: '#526356',
                    }}
                  >
                    {interest}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION B: DAY-WISE ITINERARY */}
        <section id="section-daywise" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#405B48', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Section B • Chronological Schedule
              </div>
              <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#405B48' }}>
                Day-Wise Itinerary
              </h2>
            </div>
          </div>

          <DayTimeline
            trip={trip}
            activeDay={activeDay}
            isEditMode={isEditMode}
            externalAddTrigger={addTrigger}
            onSelectDay={(dayNum) => setActiveDay(dayNum)}
            onUpdateTrip={(updated) => handleUpdateTrip(updated)}
          />
        </section>

        {/* SECTION C: INTERACTIVE MAP & ROUTES */}
        <section id="section-map" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#405B48', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Section C • Spatial Route & Travel Legs
            </div>
            <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#405B48' }}>
              Interactive Map and Routes
            </h2>
          </div>

          <TripRouteMap
            trip={trip}
            activeDay={activeDay}
            onSelectDay={(dayNum) => setActiveDay(dayNum)}
          />
        </section>

        {/* SECTION D: TRANSPORTATION DETAILS */}
        <section id="section-transport" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#405B48', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Section D • Intercity & Local Travel
            </div>
            <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#405B48' }}>
              Transportation Details
            </h2>
          </div>

          {trip.routeNetwork ? (
            <MultiModalRouteNavigator
              network={trip.routeNetwork}
              localTransits={trip.transits}
              currency={trip.currency}
              destination={trip.destination}
              destinationCountry={trip.destinationCountry}
              localCurrency={localCurrency}
              isInIndia={isInIndia}
              travelersCount={trip.travelersCount}
              selectedMode={trip.selectedTransportMode || 'FLIGHT'}
              onSelectMode={handleSelectTransportMode}
            />
          ) : (
            <div className="glass-panel" style={{ padding: '2rem', color: 'var(--text-muted)' }}>
              Transportation information is currently unavailable for this itinerary.
            </div>
          )}
        </section>

        {/* SECTION E: ACCOMMODATION */}
        <section id="section-stays" className="glass-panel" style={{ padding: '1.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#405B48', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.25rem' }}>
                Section E • Verified & Curated Lodging
              </div>
              <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#405B48' }}>
                Accommodation Suggestions
              </h2>
            </div>

            <BadgeLiveDemo
              source={allStays[0]?.providerSource || 'DEMO'}
              providerName={allStays[0]?.providerName || 'Goibibo & Airbnb Directory'}
              tooltipText="Displays verified rates when live credentials are configured, or clearly labeled market estimates."
            />
          </div>

          {!isInIndia && localCurrency !== 'INR' && (
            <div
              style={{
                padding: '0.7rem 1rem',
                borderRadius: '10px',
                backgroundColor: '#EFF5EC',
                border: '1px solid #C8D8C0',
                color: '#405B48',
                fontSize: '0.82rem',
                fontWeight: 600,
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <Info size={16} />
              <span>
                Showing prices for <b>{trip.destination}</b> in both <b>Indian Rupee (₹ INR)</b> and local currency (<b>{localCurrency}</b>).
              </span>
            </div>
          )}

          {/* Stay Provider Filter Tabs */}
          <div className="no-print" style={{ display: 'flex', gap: '0.6rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setStayFilter('ALL')}
              className={stayFilter === 'ALL' ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
            >
              All Stays ({allStays.length})
            </button>
            <button
              type="button"
              onClick={() => setStayFilter('GOIBIBO')}
              className={stayFilter === 'GOIBIBO' ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
            >
              <Building size={14} /> Goibibo Hotels ({goibiboStays.length})
            </button>
            <button
              type="button"
              onClick={() => setStayFilter('AIRBNB')}
              className={stayFilter === 'AIRBNB' ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
            >
              <Home size={14} /> Airbnb Stays ({airbnbStays.length})
            </button>
          </div>

          {displayStays.length === 0 ? (
            <div style={{ padding: '1.5rem', backgroundColor: '#EFF5EC', borderRadius: '10px', color: 'var(--text-muted)' }}>
              Accommodation information currently unavailable for this filter.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: '1.35rem',
                alignItems: 'stretch',
              }}
            >
              {displayStays.map((hotel, idx) => {
                const isAirbnb =
                  hotel.providerType === 'AIRBNB' ||
                  (!hotel.providerType && (hotel.name.toLowerCase().includes('villa') || hotel.name.toLowerCase().includes('loft')));
                const isChosen = selectedStayId === hotel.id;

                return (
                  <div
                    key={hotel.id}
                    className="glass-card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                      border: isChosen ? '2px solid #405B48' : '1px solid #C8D8C0',
                      height: '100%',
                    }}
                  >
                    {/* Consistent Property Image */}
                    <SafeImage
                      src={hotel.imageUrl || getStayImageUrl(hotel.providerType, idx)}
                      alt={hotel.name}
                      height={175}
                      width="100%"
                      borderRadius="0"
                      fallbackLabel={hotel.name}
                      variant="stay"
                    />

                    <div style={{ padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.7rem', flex: 1 }}>
                      {/* Provider & Rating Row */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            padding: '2px 9px',
                            borderRadius: '9999px',
                            backgroundColor: isAirbnb ? '#E5EFE5' : '#EFF5EC',
                            color: '#405B48',
                            border: '1px solid #C8D8C0',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          {isAirbnb ? <Home size={11} /> : <Building size={11} />}
                          {hotel.propertyBadge || (isAirbnb ? 'AIRBNB' : 'GOIBIBO')}
                        </span>

                        {hotel.rating ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.82rem', fontWeight: 700, color: '#405B48' }}>
                            <Star size={13} fill="#405B48" color="#405B48" />
                            {hotel.rating}
                            {hotel.ratingCount ? (
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontWeight: 500 }}>
                                ({hotel.ratingCount.toLocaleString()})
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>Rating unavailable</span>
                        )}
                      </div>

                      {/* Name & Location */}
                      <div>
                        <h4 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#303C32', lineHeight: 1.3, marginBottom: '0.2rem' }}>
                          {hotel.name}
                        </h4>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <MapPin size={12} color="#405B48" />
                          <span>{hotel.address || `${trip.destination} Central`}</span>
                        </div>
                        {hotel.hostName && (
                          <div style={{ fontSize: '0.74rem', color: '#405B48', fontWeight: 600, marginTop: '3px' }}>
                            Hosted by {hotel.hostName}
                          </div>
                        )}
                      </div>

                      {/* Facilities */}
                      {hotel.amenities && hotel.amenities.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                          {hotel.amenities.slice(0, 4).map((am, i) => (
                            <span
                              key={i}
                              style={{
                                fontSize: '0.7rem',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                backgroundColor: '#EFF5EC',
                                color: '#405B48',
                                border: '1px solid #C8D8C0',
                              }}
                            >
                              {am}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Pricing & Actions Footer */}
                      <div
                        style={{
                          marginTop: 'auto',
                          paddingTop: '0.85rem',
                          borderTop: '1px solid #E5EFE5',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.7rem',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <div>
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>
                              {hotel.providerSource === 'LIVE' ? 'Verified Nightly Rate' : 'Estimated Nightly Rate'}
                            </div>
                            <DualPrice
                              amount={hotel.pricePerNight}
                              currency={trip.currency}
                              destination={trip.destination}
                              destinationCountry={trip.destinationCountry}
                              localCurrency={hotel.localCurrency || localCurrency}
                              isInIndia={isInIndia}
                              inrOverride={hotel.pricePerNightINR}
                              localOverride={hotel.pricePerNightLocal}
                              size="md"
                              suffix=" / night"
                              color="#405B48"
                            />
                          </div>

                          <div style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Est. {trip.durationDays}N Total:
                            <br />
                            <DualPrice
                              amount={hotel.pricePerNight * trip.durationDays}
                              currency={trip.currency}
                              destination={trip.destination}
                              destinationCountry={trip.destinationCountry}
                              localCurrency={hotel.localCurrency || localCurrency}
                              isInIndia={isInIndia}
                              inrOverride={hotel.pricePerNightINR !== undefined ? hotel.pricePerNightINR * trip.durationDays : undefined}
                              localOverride={hotel.pricePerNightLocal !== undefined ? hotel.pricePerNightLocal * trip.durationDays : undefined}
                              size="sm"
                              layout="inline"
                            />
                          </div>
                        </div>

                        <div className="no-print" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => handleSelectStay(hotel)}
                            className={isChosen ? 'btn-sage' : 'btn-primary'}
                            style={{ flex: 1, padding: '0.5rem 0.75rem', fontSize: '0.8rem' }}
                          >
                            <CheckCircle2 size={14} />
                            {isChosen ? 'Selected Stay' : 'Use in Budget'}
                          </button>

                          {hotel.bookingUrl && (
                            <a
                              href={hotel.bookingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-secondary"
                              style={{ padding: '0.5rem 0.85rem', fontSize: '0.8rem' }}
                            >
                              {isAirbnb ? 'Airbnb' : 'Goibibo'} <ExternalLink size={12} />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* SECTION F: BUDGET BREAKDOWN */}
        <section id="section-budget" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#405B48', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Section F • Expense Summary & Optimizer
            </div>
            <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#405B48' }}>
              Budget Breakdown
            </h2>
          </div>

          <BudgetOptimizer
            initialBudget={trip.budget}
            currency={trip.currency}
            trip={trip}
            onUpdateBudget={(updatedBudget: BudgetAllocationItem) => {
              handleUpdateTrip({ ...trip, budget: updatedBudget }, 'Budget breakdown updated & saved.');
            }}
          />
        </section>
      </div>

      {/* Persistent Copilot Chatbot */}
      <TripAssistantChat
        trip={trip}
        activeDay={activeDay}
        onTripUpdated={(updatedTrip) => {
          setTrip(updatedTrip);
          setSaveSuccessMsg('Itinerary updated by Copilot.');
          setTimeout(() => setSaveSuccessMsg(''), 3000);
        }}
      />
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  TripWizardFormData,
  TravelerType,
  BudgetTier,
  TravelPace,
} from '@/lib/types/trip';
import {
  MapPin,
  Calendar,
  Users,
  DollarSign,
  Heart,
  Settings2,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  Plane,
  Building,
  Utensils,
  Compass,
  Globe,
} from 'lucide-react';
import { COUNTRIES_CITIES, findCountryData } from '@/lib/data/countries-cities';
import { AutocompleteInput, AutocompleteOption } from './AutocompleteInput';
import { saveClientTrip } from '@/lib/storage/client-trips';
import { useLanguage } from '@/lib/i18n/LanguageContext';

const DEFAULT_TRAVELERS_BY_TYPE: Record<TravelerType, number> = {
  SOLO: 1,
  COUPLE: 2,
  FAMILY: 4,
  FRIENDS: 3,
};

const INTEREST_OPTIONS = [
  { id: 'CULTURE', label: 'Historic & Cultural Heritage', icon: '🏛️' },
  { id: 'FOOD', label: 'Culinary & Local Gastronomy', icon: '🍣' },
  { id: 'NATURE', label: 'Nature & Scenic Landscapes', icon: '🌿' },
  { id: 'ADVENTURE', label: 'Adventure & Active Outdoor', icon: '🧗' },
  { id: 'RELAXATION', label: 'Wellness, Spas & Leisure', icon: '🧘' },
  { id: 'NIGHTLIFE', label: 'Nightlife & Live Performances', icon: '🍸' },
  { id: 'SHOPPING', label: 'Artisan Markets & Boutiques', icon: '🛍️' },
  { id: 'PHOTOGRAPHY', label: 'Architecture & Panoramic Views', icon: '📸' },
];

export function TripWizard() {
  const router = useRouter();
  const { t } = useLanguage();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Default dates: next week for 5 days
  const today = new Date();
  const defaultStart = new Date(today.getTime() + 7 * 86400000).toISOString().split('T')[0];
  const defaultEnd = new Date(today.getTime() + 12 * 86400000).toISOString().split('T')[0];

  // Location state (no hardcoded sample values)
  const [sourceCountry, setSourceCountry] = useState('');
  const [sourceCity, setSourceCity] = useState('');
  const [destCountry, setDestCountry] = useState('');
  const [destCity, setDestCity] = useState('');
  const [budgetInput, setBudgetInput] = useState('');
  const [travelersInput, setTravelersInput] = useState('1');

  const [formData, setFormData] = useState<TripWizardFormData>({
    origin: '',
    destination: '',
    destinationCountry: '',
    startDate: defaultStart,
    endDate: defaultEnd,
    travelersCount: 1,
    travelerType: 'SOLO',
    totalBudget: 0,
    currency: 'USD',
    budgetTier: 'MODERATE',
    pace: 'BALANCED',
    interests: ['CULTURE', 'FOOD', 'NATURE'],
    preferences: {
      dietary: [],
      accommodationType: 'HOTEL',
      transitPreference: 'ANY',
      mobilityNeeds: false,
      indoorPreference: false,
      notes: '',
    },
  });

  // Country & city autocomplete options (all 195 countries sorted alphabetically)
  const countryOptions: AutocompleteOption[] = COUNTRIES_CITIES.map((c) => ({
    value: c.country,
    label: c.country,
    sublabel: c.currency,
  }));

  const sourceCountryObj = findCountryData(sourceCountry);
  const sourceCities = sourceCountryObj ? sourceCountryObj.cities : [];
  const sourceCityOptions: AutocompleteOption[] = sourceCities.map((city) => ({
    value: city.name,
    label: city.name,
    sublabel: city.airportCode,
  }));

  const destCountryObj = findCountryData(destCountry);
  const destCities = destCountryObj ? destCountryObj.cities : [];
  const destCityOptions: AutocompleteOption[] = destCities.map((city) => ({
    value: city.name,
    label: city.name,
    sublabel: city.airportCode,
  }));

  // Update origin/destination strings when user types or selects
  const handleSourceCountryChange = (country: string) => {
    const prevCountry = sourceCountry;
    setSourceCountry(country);
    const match = findCountryData(country);
    if (match?.country.toLowerCase() !== prevCountry.trim().toLowerCase()) {
      setSourceCity('');
      setFormData((prev) => ({
        ...prev,
        origin: '',
        currency: match?.currency || prev.currency,
      }));
    } else if (match?.currency) {
      setFormData((prev) => ({
        ...prev,
        currency: match.currency,
      }));
    }
  };

  const handleSourceCityChange = (cityName: string, airportCode?: string) => {
    setSourceCity(cityName);
    const code = airportCode || sourceCities.find((c) => c.name.toLowerCase() === cityName.trim().toLowerCase())?.airportCode;
    const formattedOrigin = cityName.trim()
      ? code
        ? `${cityName.trim()} (${code})`
        : cityName.trim()
      : '';
    setFormData((prev) => ({
      ...prev,
      origin: formattedOrigin,
    }));
  };

  const handleDestCountryChange = (country: string) => {
    const prevCountry = destCountry;
    setDestCountry(country);
    const match = findCountryData(country);
    if (match?.country.toLowerCase() !== prevCountry.trim().toLowerCase()) {
      setDestCity('');
      setFormData((prev) => ({
        ...prev,
        destination: '',
        destinationCountry: country.trim(),
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        destinationCountry: country.trim(),
      }));
    }
  };

  const handleDestCityChange = (cityName: string) => {
    setDestCity(cityName);
    setFormData((prev) => ({
      ...prev,
      destination: cityName.trim(),
      destinationCountry: destCountry.trim(),
    }));
  };

  const handleTravelerTypeSelect = (type: TravelerType) => {
    const defaultCount = DEFAULT_TRAVELERS_BY_TYPE[type];
    setTravelersInput(String(defaultCount));
    setFormData((prev) => ({
      ...prev,
      travelerType: type,
      travelersCount: defaultCount,
    }));
  };

  const handleTravelersCountChange = (rawValue: string) => {
    // Allow clearing/typing freely, especially for Group of Friends custom count
    setTravelersInput(rawValue);
    const parsed = parseInt(rawValue, 10);
    if (isNaN(parsed) || parsed < 1) {
      return;
    }
    const clamped = Math.min(99, parsed);
    setFormData((prev) => ({
      ...prev,
      travelersCount: clamped,
      // Keep Group of Friends selected when user enters a custom count
      travelerType:
        prev.travelerType === 'FRIENDS'
          ? 'FRIENDS'
          : clamped === 1
          ? 'SOLO'
          : clamped === 2 && prev.travelerType === 'SOLO'
          ? 'COUPLE'
          : prev.travelerType,
    }));
  };

  const handleBudgetInputChange = (rawValue: string) => {
    setBudgetInput(rawValue);
    const parsed = parseFloat(rawValue);
    setFormData((prev) => ({
      ...prev,
      totalBudget: !isNaN(parsed) && parsed > 0 ? parsed : 0,
    }));
  };

  function validateStep(currentStep: number): string | null {
    if (currentStep === 1) {
      if (!formData.origin.trim()) return 'Please enter a source city.';
      if (!formData.destination.trim()) return 'Please enter a destination city.';
      if (!formData.startDate || !formData.endDate) return 'Please select both start and end dates.';
      if (Date.parse(formData.endDate) < Date.parse(formData.startDate)) {
        return 'End date must be on or after the start date.';
      }
    }
    if (currentStep === 2) {
      const parsedCount = parseInt(travelersInput, 10);
      if (travelersInput.trim() === '' || isNaN(parsedCount) || parsedCount < 1) {
        return 'Please enter a valid number of travelers (at least 1).';
      }
    }
    if (currentStep === 3) {
      const parsed = parseFloat(budgetInput);
      if (budgetInput.trim() === '' || isNaN(parsed) || parsed <= 0) {
        return 'Please enter a valid positive budget amount.';
      }
    }
    return null;
  }

  function handleContinue() {
    const validationError = validateStep(step);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }
    setErrorMsg('');
    setStep(step + 1);
  }

  // Calculate days accurately using UTC date boundaries
  const startMs = Date.parse(formData.startDate);
  const endMs = Date.parse(formData.endDate);
  const diffDays =
    !isNaN(startMs) && !isNaN(endMs) && endMs >= startMs
      ? Math.max(1, Math.round((endMs - startMs) / 86400000))
      : 5;

  function toggleInterest(id: string) {
    setFormData((prev) => {
      const exists = prev.interests.includes(id);
      return {
        ...prev,
        interests: exists ? prev.interests.filter((i) => i !== id) : [...prev.interests, id],
      };
    });
  }

  async function handleGenerateTrip() {
    const locError = validateStep(1);
    if (locError) {
      setErrorMsg(locError);
      setStep(1);
      return;
    }
    const budgetError = validateStep(3);
    if (budgetError) {
      setErrorMsg(budgetError);
      setStep(3);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    const payload: TripWizardFormData = {
      ...formData,
      totalBudget: parseFloat(budgetInput),
    };

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text();
        let serverError = 'Failed to generate itinerary';
        try {
          const errorData = JSON.parse(text);
          serverError = errorData.error || serverError;
        } catch {
          serverError = `Server error (${res.status})`;
        }
        setErrorMsg(serverError);
        setIsSubmitting(false);
        return;
      }

      const data = await res.json();
      if (data.success && data.trip?.id) {
        saveClientTrip(data.trip);
        router.push(`/trip/${data.trip.id}`);
      } else {
        setErrorMsg(data.error || 'Failed to generate itinerary. Please try again.');
        setIsSubmitting(false);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error generating trip.');
      setIsSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: '840px', margin: '0 auto' }}>
      {/* Step Indicator Progress Bar */}
      <div
        className="glass-panel"
        style={{
          padding: '1.25rem 1.5rem',
          marginBottom: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'relative',
        }}
      >
        {[
          { num: 1, title: t('wizard.step1'), icon: MapPin },
          { num: 2, title: t('wizard.step2'), icon: Users },
          { num: 3, title: t('wizard.step3'), icon: DollarSign },
          { num: 4, title: t('wizard.step4'), icon: Heart },
          { num: 5, title: t('wizard.step5'), icon: Settings2 },
          { num: 6, title: t('wizard.step6'), icon: Sparkles },
        ].map((s) => {
          const Icon = s.icon;
          const isDone = s.num < step;
          const isCurrent = s.num === step;

          return (
            <div
              key={s.num}
              onClick={() => s.num < step && setStep(s.num)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.35rem',
                cursor: s.num < step ? 'pointer' : 'default',
                opacity: isCurrent || isDone ? 1 : 0.45,
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: isCurrent
                    ? '#258BC5'
                    : isDone
                    ? '#DCEFFA'
                    : '#F3F7FA',
                  color: isCurrent ? '#FFFFFF' : isDone ? '#258BC5' : '#3C5A73',
                  border: `2px solid ${
                    isCurrent
                      ? '#258BC5'
                      : isDone
                      ? '#E8B83D'
                      : '#C6DCEB'
                  }`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  transition: 'all 0.2s ease',
                }}
              >
                {isDone ? <Check size={16} /> : <Icon size={16} />}
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  color: isCurrent ? '#258BC5' : 'var(--text-muted)',
                }}
              >
                {s.title}
              </span>
            </div>
          );
        })}
      </div>

      {errorMsg && (
        <div
          style={{
            padding: '1rem',
            backgroundColor: 'rgba(244, 63, 94, 0.15)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            borderRadius: 'var(--radius-md)',
            color: '#fb7185',
            fontSize: '0.85rem',
            marginBottom: '1.5rem',
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Step Content Container */}
      <div className="glass-panel" style={{ padding: '2.5rem', minHeight: '440px' }}>
        {/* STEP 1: DESTINATION & DATES WITH SEARCHABLE AUTOCOMPLETE */}
        {step === 1 && (
          <div className="animate-fade-in">
            <h3 style={{ fontSize: '1.45rem', marginBottom: '0.4rem' }}>{t('wizard.whereTitle')}</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
              {t('wizard.whereDesc')}
            </p>

            {/* A. Source Location Section */}
            <div style={{ marginBottom: '1.5rem', padding: '1.25rem', backgroundColor: '#DCEFFA', borderRadius: 'var(--radius-md)', border: '1px solid #C6DCEB' }}>
              <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#258BC5', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Globe size={16} /> {t('wizard.fromLabel')}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                <AutocompleteInput
                  id="source-country"
                  label={t('wizard.sourceCountry')}
                  value={sourceCountry}
                  onChange={handleSourceCountryChange}
                  onSelect={(opt) => handleSourceCountryChange(opt.value)}
                  options={countryOptions}
                />

                <AutocompleteInput
                  id="source-city"
                  label={t('wizard.sourceCity')}
                  value={sourceCity}
                  onChange={(val) => handleSourceCityChange(val)}
                  onSelect={(opt) => handleSourceCityChange(opt.value, opt.sublabel)}
                  options={sourceCityOptions}
                />
              </div>
            </div>

            {/* B. Destination Location Section */}
            <div style={{ marginBottom: '1.75rem', padding: '1.25rem', backgroundColor: '#DCEFFA', borderRadius: 'var(--radius-md)', border: '1px solid #C6DCEB' }}>
              <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#258BC5', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={16} /> {t('wizard.toLabel')}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                <AutocompleteInput
                  id="dest-country"
                  label={t('wizard.destCountry')}
                  value={destCountry}
                  onChange={handleDestCountryChange}
                  onSelect={(opt) => handleDestCountryChange(opt.value)}
                  options={countryOptions}
                />

                <AutocompleteInput
                  id="dest-city"
                  label={t('wizard.destCity')}
                  value={destCity}
                  onChange={handleDestCityChange}
                  onSelect={(opt) => handleDestCityChange(opt.value)}
                  options={destCityOptions}
                />
              </div>
            </div>

            {/* Dates Selection */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
              <div>
                <label className="form-label">Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                />
              </div>

              <div>
                <label className="form-label">End Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                />
              </div>
            </div>

            <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#258BC5', fontWeight: 600 }}>
              🗓️ Calculated trip length: {diffDays} Days
            </div>
          </div>
        )}

        {/* STEP 2: TRAVELERS */}
        {step === 2 && (
          <div className="animate-fade-in">
            <h3 style={{ fontSize: '1.45rem', marginBottom: '0.4rem' }}>Who is joining the adventure?</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
              Wayora customizes activity pacing, venue selections, and logistics according to your travel group.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
              {[
                { type: 'SOLO' as TravelerType, title: 'Solo Explorer', desc: 'Social spots, flexible walks', icon: '🎒' },
                { type: 'COUPLE' as TravelerType, title: 'Couple', desc: 'Intimate dining, scenic views', icon: '🥂' },
                { type: 'FAMILY' as TravelerType, title: 'Family with Kids', desc: 'Child-friendly, relaxed pacing', icon: '🧸' },
                { type: 'FRIENDS' as TravelerType, title: 'Group of Friends', desc: 'Nightlife, shared adventures', icon: '🎉' },
              ].map((t) => {
                const isSelected = formData.travelerType === t.type;
                return (
                  <div
                    key={t.type}
                    onClick={() => handleTravelerTypeSelect(t.type)}
                    className="glass-card"
                    style={{
                      padding: '1.25rem',
                      cursor: 'pointer',
                      border: `2px solid ${isSelected ? '#258BC5' : 'var(--border-subtle)'}`,
                      backgroundColor: isSelected ? '#DCEFFA' : '#FFFFFF',
                      boxShadow: isSelected ? 'var(--shadow-sm)' : 'none',
                    }}
                  >
                    <div style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>{t.icon}</div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#123653', marginBottom: '0.25rem' }}>
                      {t.title}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#4D687F' }}>{t.desc}</div>
                  </div>
                );
              })}
            </div>

            <div>
              <label className="form-label" htmlFor="travelers-count">Total Number of Travelers</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <input
                  id="travelers-count"
                  type="number"
                  min="1"
                  max="99"
                  className="form-input"
                  style={{ maxWidth: '140px' }}
                  value={travelersInput}
                  onChange={(e) => handleTravelersCountChange(e.target.value)}
                />
                <span style={{ color: '#4D687F', fontSize: '0.85rem' }}>
                  {formData.travelersCount === 1 ? 'traveler' : 'travelers in party'}
                  {formData.travelerType === 'FRIENDS' ? ' (enter your own group size)' : ''}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: BUDGET */}
        {step === 3 && (
          <div className="animate-fade-in">
            <h3 style={{ fontSize: '1.45rem', marginBottom: '0.4rem' }}>What is your budget & spending tier?</h3>
            <p style={{ color: '#4D687F', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
              We optimize allocation across flights, stays, dining, and activities with zero hidden fees.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.25rem', marginBottom: '1.75rem' }}>
              <div>
                <label className="form-label" htmlFor="total-budget">Total Trip Budget</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="total-budget"
                    type="number"
                    min="0.01"
                    step="any"
                    className="form-input"
                    style={{ fontSize: '1.15rem', fontWeight: 700 }}
                    value={budgetInput}
                    onChange={(e) => handleBudgetInputChange(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Currency</label>
                <select
                  className="form-input"
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="INR">INR (₹)</option>
                  <option value="JPY">JPY (¥)</option>
                  <option value="AUD">AUD (A$)</option>
                  <option value="CAD">CAD (C$)</option>
                </select>
              </div>
            </div>

            <label className="form-label" style={{ marginBottom: '0.75rem' }}>Travel Tier / Style</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
              {[
                { tier: 'BUDGET' as BudgetTier, label: 'Backpacker / Saver', desc: 'Hostels, street food, public transit', icon: '🪙' },
                { tier: 'MODERATE' as BudgetTier, label: 'Balanced Comfort', desc: '3-4★ boutique hotels, quality bistros', icon: '⭐' },
                { tier: 'LUXURY' as BudgetTier, label: 'Luxury & Fine Living', desc: '5★ resorts, private tours, fine dining', icon: '💎' },
              ].map((b) => {
                const isSelected = formData.budgetTier === b.tier;
                return (
                  <div
                    key={b.tier}
                    onClick={() => setFormData({ ...formData, budgetTier: b.tier })}
                    className="glass-card"
                    style={{
                      padding: '1.25rem',
                      cursor: 'pointer',
                      border: `2px solid ${isSelected ? '#258BC5' : 'var(--border-subtle)'}`,
                      backgroundColor: isSelected ? '#DCEFFA' : '#FFFFFF',
                    }}
                  >
                    <div style={{ fontSize: '1.5rem', marginBottom: '0.4rem' }}>{b.icon}</div>
                    <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#123653', marginBottom: '0.2rem' }}>
                      {b.label}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#4D687F' }}>{b.desc}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 4: INTERESTS & PACE */}
        {step === 4 && (
          <div className="animate-fade-in">
            <h3 style={{ fontSize: '1.45rem', marginBottom: '0.4rem' }}>Interests & Travel Pacing</h3>
            <p style={{ color: '#4D687F', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              Select everything that excites you. We use this to curate day themes and recommendations.
            </p>

            <label className="form-label" style={{ marginBottom: '0.65rem' }}>Select Interests</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', marginBottom: '1.75rem' }}>
              {INTEREST_OPTIONS.map((opt) => {
                const isSelected = formData.interests.includes(opt.id);
                return (
                  <div
                    key={opt.id}
                    onClick={() => toggleInterest(opt.id)}
                    className="glass-card"
                    style={{
                      padding: '0.85rem 1rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.65rem',
                    border: `1.5px solid ${isSelected ? '#258BC5' : 'var(--border-subtle)'}`,
                    backgroundColor: isSelected ? '#DCEFFA' : '#FFFFFF',
                    }}
                  >
                    <span style={{ fontSize: '1.25rem' }}>{opt.icon}</span>
                    <span style={{ fontSize: '0.82rem', fontWeight: 600, color: isSelected ? 'var(--primary)' : 'var(--text-main)' }}>
                      {opt.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <label className="form-label" style={{ marginBottom: '0.65rem' }}>Daily Travel Pace</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
              {[
                { pace: 'RELAXED' as TravelPace, label: 'Relaxed & Leisurely', desc: '1-2 major sights/day, lots of cafe breaks', icon: '☕' },
                { pace: 'BALANCED' as TravelPace, label: 'Balanced & Steady', desc: '3-4 sights/day, optimal exploration', icon: '⚖️' },
                { pace: 'PACKED' as TravelPace, label: 'High Energy & Packed', desc: '5+ sights/day, maximize every hour', icon: '⚡' },
              ].map((p) => {
                const isSelected = formData.pace === p.pace;
                return (
                  <div
                    key={p.pace}
                    onClick={() => setFormData({ ...formData, pace: p.pace })}
                    className="glass-card"
                    style={{
                      padding: '1rem',
                      cursor: 'pointer',
                      border: `2px solid ${isSelected ? '#258BC5' : 'var(--border-subtle)'}`,
                      backgroundColor: isSelected ? '#DCEFFA' : '#FFFFFF',
                    }}
                  >
                    <div style={{ fontSize: '1.3rem', marginBottom: '0.3rem' }}>{p.icon}</div>
                    <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#123653', marginBottom: '0.2rem' }}>
                      {p.label}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#4D687F' }}>{p.desc}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 5: PREFERENCES & CONSTRAINTS */}
        {step === 5 && (
          <div className="animate-fade-in">
            <h3 style={{ fontSize: '1.45rem', marginBottom: '0.4rem' }}>Logistics, Stays & Constraints</h3>
            <p style={{ color: '#4D687F', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
              Fine-tune lodging, transit preferences, and special accessibility requirements.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
              <div>
                <label className="form-label">Accommodation Style</label>
                <select
                  className="form-input"
                  value={formData.preferences?.accommodationType || 'HOTEL'}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      preferences: { ...formData.preferences, accommodationType: e.target.value as any },
                    })
                  }
                >
                  <option value="HOTEL">Traditional Hotel (3-4 Star)</option>
                  <option value="BOUTIQUE">Boutique & Heritage Hotel</option>
                  <option value="RESORT">Scenic Resort & Spa</option>
                  <option value="HOSTEL">Social Hostel / Pod Stay</option>
                  <option value="APARTMENT">Furnished City Apartment</option>
                </select>
              </div>

              <div>
                <label className="form-label">Transit Preference</label>
                <select
                  className="form-input"
                  value={formData.preferences?.transitPreference || 'ANY'}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      preferences: { ...formData.preferences, transitPreference: e.target.value as any },
                    })
                  }
                >
                  <option value="ANY">Best Mix (Flights, Trains, Metro)</option>
                  <option value="TRAIN">Scenic Trains & High-Speed Rail</option>
                  <option value="FLIGHT">Direct Flight Priority</option>
                  <option value="BUS">Budget Coach & Transit Passes</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.5rem' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  fontSize: '0.88rem',
                  color: '#123653',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={formData.preferences?.mobilityNeeds || false}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      preferences: { ...formData.preferences, mobilityNeeds: e.target.checked },
                    })
                  }
                  style={{ width: '18px', height: '18px', accentColor: '#258BC5' }}
                />
                <span>Accessibility Priority (Step-free access, elevator venues, minimal walking)</span>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  fontSize: '0.88rem',
                  color: '#123653',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={formData.preferences?.indoorPreference || false}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      preferences: { ...formData.preferences, indoorPreference: e.target.checked },
                    })
                  }
                  style={{ width: '18px', height: '18px', accentColor: '#258BC5' }}
                />
                <span>Prioritize Weather-Protected & Indoor Venues</span>
              </label>
            </div>

            <div>
              <label className="form-label">Custom Notes or Special Requests</label>
              <textarea
                className="form-input"
                rows={2}
                value={formData.preferences?.notes || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    preferences: { ...formData.preferences, notes: e.target.value },
                  })
                }
              />
            </div>
          </div>
        )}

        {/* STEP 6: REVIEW & GENERATE */}
        {step === 6 && (
          <div className="animate-fade-in">
            <h3 style={{ fontSize: '1.45rem', marginBottom: '0.4rem' }}>Ready to generate your journey!</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              Wayora will assemble flight options, lodging, day-by-day routes, and budget balance.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1rem',
                backgroundColor: '#DCEFFA',
                padding: '1.25rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-light)',
                marginBottom: '1.5rem',
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Destination & Dates</div>
                <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-main)' }}>
                  {formData.destination} ({diffDays} Days)
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  From: {formData.origin}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Travelers & Pace</div>
                <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-main)' }}>
                  {formData.travelersCount} Travelers • {formData.travelerType}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Pace: {formData.pace}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Budget & Tier</div>
                <div style={{ fontWeight: 800, fontSize: '1rem', color: '#258BC5' }}>
                  {formData.currency} {formData.totalBudget.toLocaleString()}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Tier: {formData.budgetTier}
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                Key Focus Areas:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {formData.interests.map((i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      padding: '4px 12px',
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: '#DCEFFA',
                      color: '#258BC5',
                      border: '1px solid #C6DCEB',
                    }}
                  >
                    {i}
                  </span>
                ))}
              </div>
            </div>

            <div
              style={{
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: '#F3F7FA',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.82rem',
                color: '#4D687F',
                marginBottom: '1rem',
              }}
            >
              ℹ️ <b>Transparency Note:</b> Wayora queries available official APIs (Amadeus, Google Places, OpenWeather). When live credentials are unset, deterministic, verified demo data is provided with clear [DEMO DATA] labels.
            </div>
          </div>
        )}

        {/* Wizard Navigation Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '2rem',
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '1.5rem',
          }}
        >
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="btn-secondary"
              disabled={isSubmitting}
            >
              <ArrowLeft size={16} /> {t('wizard.back')}
            </button>
          ) : (
            <div />
          )}

          {step < 6 ? (
            <button
              type="button"
              onClick={handleContinue}
              className="btn-primary"
            >
              {t('wizard.continue')} <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGenerateTrip}
              className="btn-primary"
              disabled={isSubmitting}
              style={{
                backgroundColor: '#258BC5',
                padding: '0.85rem 2rem',
                fontSize: '1.02rem',
              }}
            >
              {isSubmitting ? (
                <>
                  <Sparkles size={18} className="animate-spin" />
                  {t('wizard.generating')}
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  {t('wizard.generate')}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
'use client';

import React, { useState, useEffect } from 'react';
import { BudgetAllocationItem, TripFull } from '@/lib/types/trip';
import {
  optimizeBudgetAllocation,
  BudgetOptimizationPreset,
} from '@/lib/engine/rules';
import { DualPrice } from '../DualPrice';
import { convertCurrency } from '@/lib/engine/currency';
import {
  PieChart,
  Sliders,
  AlertCircle,
  CheckCircle2,
  Calendar,
} from 'lucide-react';

interface BudgetOptimizerProps {
  initialBudget: BudgetAllocationItem;
  currency: string;
  trip?: TripFull;
  onUpdateBudget: (updated: BudgetAllocationItem) => void;
}

export function BudgetOptimizer({
  initialBudget,
  currency,
  trip,
  onUpdateBudget,
}: BudgetOptimizerProps) {
  const [budget, setBudget] = useState<BudgetAllocationItem>(initialBudget);
  const [activePreset, setActivePreset] = useState<BudgetOptimizationPreset>('BALANCED');
  const [showSliders, setShowSliders] = useState<boolean>(false);
  const [isSaved, setIsSaved] = useState<boolean>(false);

  useEffect(() => {
    setBudget(initialBudget);
  }, [initialBudget]);

  const travelersCount = Math.max(1, trip?.travelersCount || 1);
  const durationDays = Math.max(1, trip?.durationDays || 5);
  const totalTarget = budget.totalTarget;
  const totalEstimated =
    (budget.flightsActual || 0) +
    (budget.staysActual || 0) +
    (budget.foodActual || 0) +
    (budget.activitiesActual || 0) +
    (budget.transitActual || 0) +
    (budget.bufferActual || 0);

  const remainingBudget = totalTarget - totalEstimated;
  const isOverBudget = remainingBudget < 0;

  const flightLive = trip?.flights?.[0]?.providerSource === 'LIVE';
  const stayLive = trip?.accommodations?.[0]?.providerSource === 'LIVE';

  const categories = [
    {
      name: 'Transportation',
      detail: trip?.selectedTransportMode
        ? `${trip.selectedTransportMode} (${trip.origin} ➔ ${trip.destination})`
        : 'Intercity flights & transit',
      barColor: '#0B6B50',
      target: budget.flightsTarget,
      actual: budget.flightsActual,
      targetKey: 'flightsTarget' as const,
      priceType: flightLive ? 'Verified Live' : 'Estimated',
    },
    {
      name: 'Accommodation',
      detail: trip?.accommodations?.[0]
        ? `${trip.accommodations[0].name} (${durationDays} nights)`
        : `${durationDays} nights stay`,
      barColor: '#123C32',
      target: budget.staysTarget,
      actual: budget.staysActual,
      targetKey: 'staysTarget' as const,
      priceType: stayLive ? 'Verified Live' : 'Estimated',
    },
    {
      name: 'Food & Dining',
      detail: `${travelersCount} traveler${travelersCount > 1 ? 's' : ''} × ${durationDays} days`,
      barColor: '#064B3C',
      target: budget.foodTarget,
      actual: budget.foodActual,
      targetKey: 'foodTarget' as const,
      priceType: 'Estimated',
    },
    {
      name: 'Attractions & Activities',
      detail: 'Entry tickets & scheduled tours across itinerary',
      barColor: '#DCE8DF',
      target: budget.activitiesTarget,
      actual: budget.activitiesActual,
      targetKey: 'activitiesTarget' as const,
      priceType: 'Estimated',
    },
    {
      name: 'Local Travel',
      detail: 'City metro, buses & short hops',
      barColor: '#EDF4EF',
      target: budget.transitTarget,
      actual: budget.transitActual,
      targetKey: 'transitTarget' as const,
      priceType: 'Estimated',
    },
    {
      name: 'Other Expenses',
      detail: 'Contingency & incidental reserve',
      barColor: '#C6B58A',
      target: budget.bufferTarget,
      actual: budget.bufferActual,
      targetKey: 'bufferTarget' as const,
      priceType: 'Estimated',
    },
  ];

  function handleSliderChange(key: keyof BudgetAllocationItem, value: number) {
    const updated = { ...budget, [key]: value };
    updated.totalEstimated =
      updated.flightsActual +
      updated.staysActual +
      updated.foodActual +
      updated.activitiesActual +
      updated.transitActual +
      updated.bufferActual;

    setBudget(updated);
    onUpdateBudget(updated);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  }

  function applyPreset(preset: BudgetOptimizationPreset) {
    setActivePreset(preset);
    const optimized = optimizeBudgetAllocation(budget, preset);
    setBudget(optimized);
    onUpdateBudget(optimized);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  }

  const dailyMealsAllowance = Math.round(budget.foodActual / durationDays);
  const dailyTransitPass = Math.round(budget.transitActual / durationDays);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Summary & Visual Chart Card */}
      <div className="glass-panel" style={{ padding: '1.85rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.35rem',
          }}
        >
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#0B6B50', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
              <PieChart size={15} /> Expense Breakdown & Budget Plan
            </div>
            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#123C32' }}>
              Financial Summary & Allocation
            </h3>
          </div>

          <div className="no-print" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            {isSaved && (
              <span style={{ fontSize: '0.8rem', color: '#0B6B50', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle2 size={15} /> Synced
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowSliders(!showSliders)}
              className="btn-secondary"
              style={{ padding: '0.48rem 0.95rem', fontSize: '0.82rem' }}
            >
              <Sliders size={14} />
              {showSliders ? 'Hide Target Controls' : 'Adjust Category Targets'}
            </button>
          </div>
        </div>

        {/* Visual Stacked Allocation Bar */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0B6B50', marginBottom: '0.5rem' }}>
            Visual Budget Distribution ({totalEstimated.toLocaleString()} {currency} Total)
          </div>
          <div
            style={{
              display: 'flex',
              height: '20px',
              width: '100%',
              borderRadius: '9999px',
              overflow: 'hidden',
              backgroundColor: '#EDF4EF',
              border: '1px solid #DCE8DF',
            }}
          >
            {categories.map((cat) => {
              const pct = totalEstimated > 0 ? (cat.actual / totalEstimated) * 100 : 0;
              if (pct <= 0.5) return null;
              return (
                <div
                  key={cat.name}
                  title={`${cat.name}: ${currency} ${cat.actual.toLocaleString()} (${Math.round(pct)}%)`}
                  style={{
                    width: `${pct}%`,
                    backgroundColor: cat.barColor,
                    transition: 'width 0.3s ease',
                  }}
                />
              );
            })}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.9rem', marginTop: '0.6rem', fontSize: '0.74rem', color: '#748078' }}>
            {categories.map((cat) => {
              const pct = totalEstimated > 0 ? Math.round((cat.actual / totalEstimated) * 100) : 0;
              return (
                <span key={cat.name} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ width: 10, height: 10, borderRadius: '3px', backgroundColor: cat.barColor, display: 'inline-block' }} />
                  {cat.name} ({pct}%)
                </span>
              );
            })}
          </div>
        </div>

        {/* Clean Expense Summary Table */}
        <div style={{ overflowX: 'auto', marginBottom: '1.5rem' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
            <thead>
                <tr style={{ borderBottom: '2px solid #DCE8DF', backgroundColor: '#EDF4EF', textAlign: 'left', color: '#0B6B50' }}>
                <th style={{ padding: '0.75rem 1rem' }}>Expense Category</th>
                <th style={{ padding: '0.75rem 1rem' }}>Details</th>
                <th style={{ padding: '0.75rem 1rem' }}>Price Type</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Target Limit</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Estimated / Actual Cost</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.name} style={{ borderBottom: '1px solid #EDF4EF' }}>
                  <td style={{ padding: '0.8rem 1rem', fontWeight: 700, color: '#263A32' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: cat.barColor }} />
                      {cat.name}
                    </span>
                  </td>
                  <td style={{ padding: '0.8rem 1rem', color: '#748078', fontSize: '0.82rem' }}>{cat.detail}</td>
                  <td style={{ padding: '0.8rem 1rem' }}>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        backgroundColor: cat.priceType === 'Verified Live' ? '#EDF4EF' : '#FAFAF5',
                        color: cat.priceType === 'Verified Live' ? '#0B6B50' : '#064B3C',
                      }}
                    >
                      {cat.priceType}
                    </span>
                  </td>
                  <td style={{ padding: '0.8rem 1rem', textAlign: 'right', color: '#748078' }}>
                    {currency} {cat.target.toLocaleString()}
                  </td>
                  <td style={{ padding: '0.8rem 1rem', textAlign: 'right', fontWeight: 700, color: '#263A32' }}>
                    <DualPrice
                      amount={cat.actual}
                      currency={currency}
                      destination={trip?.destination}
                      destinationCountry={trip?.destinationCountry}
                      localCurrency={trip?.localCurrency}
                      isInIndia={trip?.isInIndia}
                      size="sm"
                      layout="inline"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ borderTop: '2px solid #0B6B50', backgroundColor: '#EDF4EF' }}>
                <td colSpan={4} style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#123C32' }}>
                  Total Estimated Cost
                </td>
                <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                  <DualPrice
                    amount={totalEstimated}
                    currency={currency}
                    destination={trip?.destination}
                    destinationCountry={trip?.destinationCountry}
                    localCurrency={trip?.localCurrency}
                    isInIndia={trip?.isInIndia}
                    size="md"
                    layout="inline"
                    color="#0B6B50"
                  />
                </td>
              </tr>
              <tr style={{ backgroundColor: isOverBudget ? '#FDF2F2' : '#EDF4EF' }}>
                <td colSpan={4} style={{ padding: '0.85rem 1rem', fontWeight: 800, color: isOverBudget ? '#B4434A' : '#0B6B50' }}>
                  {isOverBudget ? 'Over Planned Budget By' : 'Remaining Budget'}
                </td>
                <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 800, color: isOverBudget ? '#B4434A' : '#0B6B50' }}>
                  {isOverBudget ? '-' : ''}
                  {currency} {Math.abs(remainingBudget).toLocaleString()}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Status Callout */}
        {isOverBudget ? (
          <div
            style={{
              padding: '0.9rem 1.15rem',
              backgroundColor: '#FDF2F2',
              border: '1px solid #ECCACA',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              color: '#8D2D34',
              fontSize: '0.86rem',
            }}
          >
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <span>
              Estimated expenses exceed your target budget by <b>{currency} {Math.abs(remainingBudget).toLocaleString()}</b>. Consider choosing a budget hotel or removing high-cost stops.
            </span>
          </div>
        ) : (
          <div
            style={{
              padding: '0.9rem 1.15rem',
              backgroundColor: '#EDF4EF',
              border: '1px solid #DCE8DF',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              color: '#0B6B50',
              fontSize: '0.86rem',
            }}
          >
            <CheckCircle2 size={20} style={{ flexShrink: 0 }} />
            <span>
              Your itinerary fits comfortably within your planned budget with a remaining balance of <b>{currency} {remainingBudget.toLocaleString()}</b>.
            </span>
          </div>
        )}

        {/* Target Sliders & Presets */}
        {showSliders && (
          <div className="no-print" style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid #EDF4EF' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0B6B50', marginBottom: '0.6rem', textTransform: 'uppercase' }}>
              Allocation Strategy Presets:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
              {[
                { id: 'BALANCED' as const, label: 'Balanced Distribution' },
                { id: 'LUXURY_STAYS_SAVER_FLIGHTS' as const, label: 'Comfort Stays + Saver Transit' },
                { id: 'MAX_ACTIVITIES' as const, label: 'Prioritize Attractions' },
                { id: 'FOODIE_PARADISE' as const, label: 'Culinary Focus' },
                { id: 'MAX_SAVINGS' as const, label: 'Maximum Savings Reserve' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className={activePreset === p.id ? 'btn-primary' : 'btn-secondary'}
                  style={{ padding: '0.45rem 0.9rem', fontSize: '0.8rem' }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
              {categories.map((cat) => (
                <div
                  key={cat.name}
                  style={{
                    padding: '0.85rem',
                    borderRadius: '10px',
                    backgroundColor: '#FAFAF5',
                    border: '1px solid #DCE8DF',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                    <span>{cat.name} Target</span>
                    <span>{currency} {cat.target.toLocaleString()}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={Math.max(500, Math.round(totalTarget * 0.7))}
                    step={Math.max(10, Math.round(convertCurrency(10, currency)))}
                    value={cat.target}
                    onChange={(e) => handleSliderChange(cat.targetKey, parseInt(e.target.value, 10))}
                    style={{ width: '100%', accentColor: '#0B6B50', cursor: 'pointer' }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Day-by-Day Spending Schedule Table */}
      {trip && trip.dayPlans && trip.dayPlans.length > 0 && (
        <div className="glass-panel" style={{ padding: '1.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#123C32' }}>
                Day-by-Day Expense Schedule
              </h3>
                <p style={{ color: '#748078', fontSize: '0.84rem' }}>
                Scheduled activity entry costs combined with daily dining and local transit allowances.
              </p>
            </div>
            <span style={{ fontSize: '0.8rem', color: '#0B6B50', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Calendar size={14} /> {durationDays} Days
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
              <tr style={{ borderBottom: '2px solid #DCE8DF', backgroundColor: '#EDF4EF', textAlign: 'left', color: '#0B6B50' }}>
                  <th style={{ padding: '0.7rem 0.9rem' }}>Day</th>
                  <th style={{ padding: '0.7rem 0.9rem' }}>Focus & Date</th>
                  <th style={{ padding: '0.7rem 0.9rem' }}>Activities</th>
                  <th style={{ padding: '0.7rem 0.9rem' }}>Dining Est.</th>
                  <th style={{ padding: '0.7rem 0.9rem' }}>Local Travel Est.</th>
                  <th style={{ padding: '0.7rem 0.9rem', textAlign: 'right' }}>Daily Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {trip.dayPlans.map((dp) => {
                  const dayActCost = dp.activities.reduce((s, a) => s + (a.cost || 0), 0) * travelersCount;
                  const dayTotal = dayActCost + dailyMealsAllowance + dailyTransitPass;

                  return (
                    <tr key={dp.id} style={{ borderBottom: '1px solid #EDF4EF' }}>
                      <td style={{ padding: '0.75rem 0.9rem', fontWeight: 800, color: '#0B6B50' }}>
                        Day {dp.dayNumber}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', color: '#263A32', fontWeight: 600 }}>
                        {dp.destinationArea || dp.theme || dp.title}
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{dp.date}</div>
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem' }}>
                        {currency} {dayActCost.toLocaleString()}{' '}
                          <span style={{ fontSize: '0.72rem', color: '#9AA9A2' }}>
                          ({dp.activities.length} stops)
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem' }}>
                        {currency} {dailyMealsAllowance.toLocaleString()}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem' }}>
                        {currency} {dailyTransitPass.toLocaleString()}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', textAlign: 'right', fontWeight: 800, color: '#0B6B50' }}>
                        <DualPrice
                          amount={dayTotal}
                          currency={currency}
                          destination={trip.destination}
                          destinationCountry={trip.destinationCountry}
                          localCurrency={trip.localCurrency}
                          isInIndia={trip.isInIndia}
                          size="sm"
                          layout="inline"
                          color="#0B6B50"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

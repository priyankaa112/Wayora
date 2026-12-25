'use client';

import React from 'react';
import { getDualCurrencyDisplay, CURRENCY_SYMBOLS, convertBetweenCurrencies } from '@/lib/engine/currency';

interface DualPriceProps {
  amount: number;
  currency: string;
  destination?: string;
  destinationCountry?: string | null;
  localCurrency?: string;
  isInIndia?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  layout?: 'inline' | 'stacked';
  color?: string;
  suffix?: string;
  inrOverride?: number;
  localOverride?: number;
}

/**
 * Displays price in the trip's source currency, and when destination is outside India,
 * also shows the exact price in that destination's local currency and INR for reference.
 * When destination is in India or source currency is INR, shows only the source currency (INR).
 */
export function DualPrice({
  amount,
  currency,
  destination,
  destinationCountry,
  localCurrency,
  isInIndia,
  size = 'md',
  layout = 'stacked',
  color = 'var(--text-main)',
  suffix,
  inrOverride,
  localOverride,
}: DualPriceProps) {
  const sourceCurrency = (currency || 'USD').toUpperCase();
  const dual = getDualCurrencyDisplay(
    amount,
    currency,
    destination,
    destinationCountry,
    localCurrency,
    isInIndia
  );

  const inrVal = inrOverride !== undefined ? inrOverride : dual.inrAmount;
  const localVal = localOverride !== undefined ? localOverride : dual.localAmount;
  const localSym = CURRENCY_SYMBOLS[dual.localCurrency] || '';
  const sourceSym = CURRENCY_SYMBOLS[sourceCurrency] || sourceCurrency;

  // Determine display logic:
  // - If source is INR or destination is in India: show only source currency (which is INR)
  // - If source is not INR and destination is outside India: show source currency + local currency + INR
  const isSourceINR = sourceCurrency === 'INR';
  const isDestinationInIndia = !dual.isOutsideIndia;
  const showOnlySource = isSourceINR || isDestinationInIndia;
  const showAllThree = !isSourceINR && dual.isOutsideIndia;
  const showSourceAndLocal = !isSourceINR && isDestinationInIndia; // destination in India but source not INR

  const fontSizeMap = {
    sm: '0.85rem',
    md: '1rem',
    lg: '1.25rem',
    xl: '1.75rem',
  };

  const subFontSizeMap = {
    sm: '0.7rem',
    md: '0.75rem',
    lg: '0.82rem',
    xl: '0.9rem',
  };

  // Format source amount
  const sourceAmount = convertBetweenCurrencies(amount, currency, sourceCurrency);

  if (layout === 'inline') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
        {/* Primary: Source Currency */}
        <span style={{ fontSize: fontSizeMap[size], fontWeight: 800, color }}>
          {sourceSym}{sourceAmount.toLocaleString()}
          {suffix && <span style={{ fontSize: '0.72em', fontWeight: 500, color: 'var(--text-dim)' }}>{suffix}</span>}
        </span>

        {/* Secondary: INR (when source is not INR and destination outside India) */}
        {showAllThree && (
          <span
            style={{
              fontSize: subFontSizeMap[size],
              fontWeight: 700,
              color: '#0B6B50',
              backgroundColor: '#EDF4EF',
              border: '1px solid #DCE8DF',
              padding: '1px 7px',
              borderRadius: '9999px',
            }}
          >
            ₹{inrVal.toLocaleString()} INR
          </span>
        )}

        {/* Tertiary: Local Currency (when destination outside India) */}
        {dual.isOutsideIndia && (
          <span
            style={{
              fontSize: subFontSizeMap[size],
              fontWeight: 700,
              color: '#0B6B50',
              backgroundColor: '#EDF4EF',
              border: '1px solid #DCE8DF',
              padding: '1px 7px',
              borderRadius: '9999px',
            }}
          >
            {localSym && !localSym.endsWith(' ') ? localSym : ''}
            {localVal.toLocaleString()} {dual.localCurrency}
          </span>
        )}

        {/* When destination in India but source not INR: show INR as secondary */}
        {showSourceAndLocal && (
          <span
            style={{
              fontSize: subFontSizeMap[size],
              fontWeight: 700,
              color: '#0B6B50',
              backgroundColor: '#EDF4EF',
              border: '1px solid #DCE8DF',
              padding: '1px 7px',
              borderRadius: '9999px',
            }}
          >
            ₹{inrVal.toLocaleString()} INR
          </span>
        )}
      </span>
    );
  }

  // Stacked layout
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
      {/* Primary: Source Currency */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: fontSizeMap[size], fontWeight: 800, color }}>
          {sourceSym}{sourceAmount.toLocaleString()}
        </span>
        {suffix && (
          <span style={{ fontSize: subFontSizeMap[size], color: 'var(--text-dim)' }}>{suffix}</span>
        )}
      </div>

      {/* Secondary: INR (when applicable) */}
      {(showAllThree || showSourceAndLocal) && (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            fontSize: subFontSizeMap[size],
            fontWeight: 700,
            color: '#0B6B50',
          }}
        >
          <span
            style={{
              backgroundColor: '#EDF4EF',
              border: '1px solid #DCE8DF',
              padding: '1px 7px',
              borderRadius: '6px',
            }}
          >
            ≈ ₹{inrVal.toLocaleString()} INR
          </span>
        </div>
      )}

      {/* Tertiary: Local Currency (when destination outside India) */}
      {dual.isOutsideIndia && (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            fontSize: subFontSizeMap[size],
            fontWeight: 700,
            color: '#0B6B50',
          }}
        >
          <span
            style={{
              backgroundColor: '#EDF4EF',
              border: '1px solid #DCE8DF',
              padding: '1px 7px',
              borderRadius: '6px',
            }}
          >
            Local: {localSym && !localSym.endsWith(' ') ? localSym : ''}
            {localVal.toLocaleString()} {dual.localCurrency}
          </span>
        </div>
      )}
    </div>
  );
}

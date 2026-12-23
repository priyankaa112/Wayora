'use client';

import React, { useState } from 'react';
import { DataSource } from '@/lib/types/trip';
import { Info, CheckCircle2, AlertTriangle } from 'lucide-react';

interface BadgeLiveDemoProps {
  source: DataSource;
  providerName?: string;
  tooltipText?: string;
}

export function BadgeLiveDemo({ source, providerName, tooltipText }: BadgeLiveDemoProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  const isLive = source === 'LIVE';
  const defaultProvider = isLive ? 'Verified Live Price' : 'Estimated / Demo';
  const displayProvider = providerName || defaultProvider;

  const defaultExplanation = isLive
    ? 'Direct real-time inventory from official API. Rates & availability are verified live.'
    : 'Estimated rate from curated dataset. Live API keys are unconfigured in .env.';

  return (
    <div
      style={{ position: 'relative', display: 'inline-block' }}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <span
        className={isLive ? 'badge-live' : 'badge-demo'}
        onClick={() => setShowTooltip(!showTooltip)}
        role="button"
        tabIndex={0}
        aria-label={`${isLive ? 'Verified Live' : 'Estimated Demo'} from ${displayProvider}`}
      >
        {isLive ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
        <span>{isLive ? 'Verified Live' : 'Estimated'}: {displayProvider}</span>
        <Info size={10} style={{ opacity: 0.7, marginLeft: 2 }} />
      </span>

      {showTooltip && (
        <div
          role="tooltip"
          style={{
            position: 'absolute',
            bottom: 'calc(100% + 8px)',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '260px',
            backgroundColor: '#FFFFFF',
            border: `1px solid ${isLive ? '#C6B58A' : '#DCE8DF'}`,
            borderRadius: '10px',
            padding: '10px 12px',
            fontSize: '0.78rem',
            lineHeight: 1.45,
            color: '#263A32',
            boxShadow: '0 8px 24px rgba(64, 91, 72, 0.15)',
            zIndex: 9999,
            pointerEvents: 'none',
            animation: 'fadeIn 0.15s ease-out',
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: '4px', color: isLive ? '#0B6B50' : '#748078' }}>
            {isLive ? 'Verified Live Connection' : 'Estimated / Demo Information'}
          </div>
          <div style={{ marginBottom: '6px' }}>{tooltipText || defaultExplanation}</div>
          <div style={{ fontSize: '0.7rem', color: '#748070', borderTop: '1px solid #DCE8DF', paddingTop: '4px' }}>
            Wayora Transparency: Live prices are always distinguished from estimates.
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { MapPin, Building } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  height?: number | string;
  width?: number | string;
  borderRadius?: string;
  fallbackLabel?: string;
  variant?: 'attraction' | 'stay';
}

/**
 * Aspect-locked image component with seamless pastel-green fallback
 * so broken links or offline environments never break card layout.
 */
export function SafeImage({
  src,
  alt,
  height = 160,
  width = '100%',
  borderRadius = '10px',
  fallbackLabel,
  variant = 'attraction',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        aria-label={alt}
        style={{
          width,
          height,
          borderRadius,
          backgroundColor: '#EDF4EF',
          border: '1px solid #DCE8DF',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.35rem',
          padding: '0.75rem',
          color: '#0B6B50',
          textAlign: 'center',
          flexShrink: 0,
        }}
      >
        {variant === 'stay' ? <Building size={24} color="#0B6B50" /> : <MapPin size={22} color="#0B6B50" />}
        <span style={{ fontSize: '0.72rem', fontWeight: 700, lineHeight: 1.25, maxWidth: '90%' }}>
          {variant === 'stay' ? (fallbackLabel || 'Photo unavailable') : 'Photo unavailable'}
        </span>
      </div>
    );
  }

  return (
    <div
      style={{
        width,
        height,
        borderRadius,
        overflow: 'hidden',
        backgroundColor: '#EFF5EC',
        border: '1px solid #DCE8DF',
        flexShrink: 0,
      }}
    >
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
        }}
        loading="lazy"
      />
    </div>
  );
}

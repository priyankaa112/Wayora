'use client';

import React from 'react';
import { ActivityItem } from '@/lib/types/trip';
import { DualPrice } from '../DualPrice';import { SafeImage } from '../SafeImage';
import {
  Clock,
  MapPin,
  Trash2,
  RefreshCw,
  CheckCircle,
  Pencil,
  ArrowUp,
  ArrowDown,
  Navigation,
} from 'lucide-react';

interface ActivityCardProps {
  activity: ActivityItem;
  indexInDay: number;
  totalInDay: number;
  currency: string;
  destination?: string;
  destinationCountry?: string | null;
  localCurrency?: string;
  isInIndia?: boolean;
  isEditMode?: boolean;
  onRemove?: (id: string) => void;
  onSwap?: (id: string) => void;
  onEdit?: (activity: ActivityItem) => void;
  onMoveUp?: (id: string) => void;
  onMoveDown?: (id: string) => void;
  onToggleComplete?: (id: string) => void;
}

export function ActivityCard({
  activity,
  indexInDay,
  totalInDay,
  currency,
  destination,
  destinationCountry,
  localCurrency,
  isInIndia,
  isEditMode = true,
  onRemove,
  onSwap,
  onEdit,
  onMoveUp,
  onMoveDown,
  onToggleComplete,
}: ActivityCardProps) {
  const isDone = activity.completed;

  const getCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'FOOD':
        return 'Dining & Flavors';
      case 'CULTURE':
        return 'Heritage & Culture';
      case 'NATURE':
        return 'Nature & Scenic';
      case 'ADVENTURE':
        return 'Adventure';
      case 'RELAXATION':
        return 'Wellness & Leisure';
      case 'SHOPPING':
        return 'Markets & Crafts';
      case 'ENTERTAINMENT':
        return 'Evening & Arts';
      default:
        return 'Sightseeing';
    }
  };

  const hasTransitFromPrev =
    indexInDay > 0 &&
    ((activity.distanceFromPreviousKm !== undefined && activity.distanceFromPreviousKm > 0) ||
      (activity.transitFromPreviousMinutes !== undefined && activity.transitFromPreviousMinutes > 0));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      {/* Transit / Distance Connector from Previous Stop */}
      {hasTransitFromPrev && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            flexWrap: 'wrap',
            padding: '0.45rem 0.9rem',
            marginLeft: '1rem',
            backgroundColor: '#EFF5EC',
            borderLeft: '3px solid #C6B58A',
            borderRadius: '0 8px 8px 0',
            fontSize: '0.78rem',
            color: '#0B6B50',
            fontWeight: 600,
          }}
        >
          <Navigation size={13} color="#0B6B50" />
          <span>
            Distance from previous stop:{' '}
            <b>
              {activity.distanceFromPreviousKm !== undefined
                ? `${activity.distanceFromPreviousKm} km`
                : 'Distance unavailable'}
            </b>
          </span>
          <span>•</span>
          <span>
            Est. travel time:{' '}
            <b>
              {activity.transitFromPreviousMinutes
                ? `${activity.transitFromPreviousMinutes} mins`
                : '15 mins'}
            </b>
          </span>
          <span>•</span>
          <span>
            Recommended transport:{' '}
            <b>{activity.recommendedTransport || 'Local Metro / City Bus'}</b>
          </span>
        </div>
      )}

      {/* Main Activity Card */}
      <div
        className="glass-card"
        style={{
          padding: '1.25rem',
          opacity: isDone ? 0.65 : 1,
          borderLeft: '4px solid #0B6B50',
          transition: 'all var(--transition-normal)',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(110px, 130px) 1fr',
            gap: '1.15rem',
            alignItems: 'start',
          }}
          className="activity-card-grid"
        >
          {/* Consistent Image Thumbnail */}
          <SafeImage
            src={activity.imageUrl}
            alt={activity.title}
            height={110}
            width="100%"
            borderRadius="10px"
            fallbackLabel={getCategoryLabel(activity.category)}
            variant="attraction"
          />

          {/* Main Details Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', minWidth: 0 }}>
            {/* Top Row: Meta & Price */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '0.85rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                  {activity.suggestedArrivalTime && activity.suggestedDepartureTime && (
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '6px',
                        backgroundColor: '#0B6B50',
                        color: '#FFFFFF',
                      }}
                    >
                      {activity.suggestedArrivalTime} – {activity.suggestedDepartureTime}
                    </span>
                  )}

                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      backgroundColor: '#EDF4EF',
                      color: '#0B6B50',
                      border: '1px solid #DCE8DF',
                    }}
                  >
                    {getCategoryLabel(activity.category)}
                  </span>
                </div>

                <h4
                  style={{
                    fontSize: '1.08rem',
                    fontWeight: 800,
                    color: '#0B6B50',
                    textDecoration: isDone ? 'line-through' : 'none',
                    lineHeight: 1.3,
                  }}
                >
                  {activity.title}
                </h4>
              </div>

              {/* Cost Block */}
              <div
                style={{
                  textAlign: 'right',
                  backgroundColor: '#EFF5EC',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '8px',
                  border: '1px solid #DCE8DF',
                  flexShrink: 0,
                }}
              >
                {activity.cost === 0 ? (
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0B6B50' }}>
                    Free Entry
                  </div>
                ) : (
                  <DualPrice
                    amount={activity.cost}
                    currency={currency}
                    destination={destination}
                    destinationCountry={destinationCountry}
                    localCurrency={localCurrency}
                    isInIndia={isInIndia}
                    size="sm"
                    layout="stacked"
                  />
                )}
                <div style={{ fontSize: '0.67rem', color: 'var(--text-dim)', fontWeight: 600 }}>
                  {activity.cost === 0 ? 'Free entry' : ''}
                </div>
              </div>
            </div>

            {/* Description */}
            <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', lineHeight: 1.5 }}>
              {activity.description}
            </p>

            {/* Location, Duration & Hours Strip */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.9rem',
                flexWrap: 'wrap',
                fontSize: '0.78rem',
                color: 'var(--text-dim)',
                paddingTop: '0.35rem',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Clock size={13} color="#0B6B50" />
                {activity.durationMinutes} mins visit
              </span>

              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <MapPin size={13} color="#0B6B50" />
                {activity.address || 'Location details currently unavailable'}
              </span>

              {activity.openingHours && (
                <span>
                  Open: <b>{activity.openingHours}</b>
                </span>
              )}

              {indexInDay === 0 && (
                <span style={{ color: '#0B6B50', fontWeight: 600 }}>
                  • {activity.recommendedTransport || 'Start of Day'}
                </span>
              )}
            </div>

            {/* Action Buttons Row */}
            <div
              className="no-print"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem',
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: '0.65rem',
                marginTop: '0.25rem',
              }}
            >
              <button
                type="button"
                onClick={() => onToggleComplete && onToggleComplete(activity.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: '6px',
                  backgroundColor: isDone ? '#EDF4EF' : '#EFF5EC',
                  color: isDone ? '#0B6B50' : '#0B6B50',
                  border: '1px solid #DCE8DF',
                }}
              >
                <CheckCircle size={13} />
                {isDone ? 'Visited' : 'Mark Visited'}
              </button>

              {isEditMode && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {onMoveUp && (
                    <button
                      type="button"
                      onClick={() => onMoveUp(activity.id)}
                      disabled={indexInDay === 0}
                      title="Move Earlier"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        padding: '4px 8px',
                        borderRadius: '6px',
                        backgroundColor: '#FFFFFF',
                        color: '#0B6B50',
                        border: '1px solid #DCE8DF',
                        opacity: indexInDay === 0 ? 0.4 : 1,
                        cursor: indexInDay === 0 ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <ArrowUp size={12} /> Up
                    </button>
                  )}

                  {onMoveDown && (
                    <button
                      type="button"
                      onClick={() => onMoveDown(activity.id)}
                      disabled={indexInDay >= totalInDay - 1}
                      title="Move Later"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        padding: '4px 8px',
                        borderRadius: '6px',
                        backgroundColor: '#FFFFFF',
                        color: '#0B6B50',
                        border: '1px solid #DCE8DF',
                        opacity: indexInDay >= totalInDay - 1 ? 0.4 : 1,
                        cursor: indexInDay >= totalInDay - 1 ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <ArrowDown size={12} /> Down
                    </button>
                  )}

                  {onEdit && (
                    <button
                      type="button"
                      onClick={() => onEdit(activity)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        padding: '4px 9px',
                        borderRadius: '6px',
                        backgroundColor: '#EFF5EC',
                        color: '#0B6B50',
                        border: '1px solid #DCE8DF',
                      }}
                    >
                      <Pencil size={12} /> Edit
                    </button>
                  )}

                  {onSwap && (
                    <button
                      type="button"
                      onClick={() => onSwap(activity.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        padding: '4px 9px',
                        borderRadius: '6px',
                        backgroundColor: '#EFF5EC',
                        color: '#0B6B50',
                        border: '1px solid #DCE8DF',
                      }}
                    >
                      <RefreshCw size={12} /> Replace
                    </button>
                  )}

                  {onRemove && (
                    <button
                      type="button"
                      onClick={() => onRemove(activity.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        padding: '4px 9px',
                        borderRadius: '6px',
                        backgroundColor: '#FDF2F2',
                        color: '#B4434A',
                        border: '1px solid #ECCACA',
                      }}
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @media (max-width: 600px) {
          .activity-card-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}

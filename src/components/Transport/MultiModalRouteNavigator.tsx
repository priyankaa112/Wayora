'use client';

import React, { useState } from 'react';
import {
  TransportMode,
  RouteOptionDetail,
  MultiModalRouteNetwork,
  TransitOptionItem,
} from '@/lib/types/trip';
import {
  Plane,
  Train,
  Bus,
  Car,
  Clock,
  Compass,
  CheckCircle2,
  ExternalLink,
  Info,
  Navigation,
} from 'lucide-react';
import { BadgeLiveDemo } from '@/components/BadgeLiveDemo';
import { DualPrice } from '@/components/DualPrice';

interface MultiModalRouteNavigatorProps {
  network: MultiModalRouteNetwork;
  localTransits?: TransitOptionItem[];
  currency: string;
  destination?: string;
  destinationCountry?: string | null;
  localCurrency?: string;
  isInIndia?: boolean;
  travelersCount: number;
  selectedMode: TransportMode;
  onSelectMode: (mode: TransportMode, option: RouteOptionDetail) => void;
}

export function MultiModalRouteNavigator({
  network,
  localTransits = [],
  currency,
  destination,
  destinationCountry,
  localCurrency,
  isInIndia,
  travelersCount,
  selectedMode,
  onSelectMode,
}: MultiModalRouteNavigatorProps) {
  const [viewFilter, setViewFilter] = useState<'ALL' | TransportMode>('ALL');
  const destLabel = destination || network.destination;

  const renderRouteCards = (options: RouteOptionDetail[], mode: TransportMode, emptyText: string) => {
    if (!options || options.length === 0) {
      return (
        <div
          style={{
            padding: '1.15rem 1.25rem',
            borderRadius: '10px',
            backgroundColor: '#EFF5EC',
            border: '1px solid #DCE8DF',
            color: '#526356',
            fontSize: '0.86rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
          }}
        >
          <Info size={18} color="#0B6B50" style={{ flexShrink: 0 }} />
          <span>{emptyText}</span>
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {options.map((opt) => {
          const isSelected = selectedMode === mode;

          return (
            <div
              key={opt.id}
              className="glass-card"
              style={{
                padding: '1.35rem',
                border: isSelected ? '2px solid #0B6B50' : '1px solid #DCE8DF',
                backgroundColor: '#FFFFFF',
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: '0.85rem',
                  paddingBottom: '0.85rem',
                  marginBottom: '0.95rem',
                  borderBottom: '1px solid #EDF4EF',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                    <span
                      style={{
                        padding: '2px 9px',
                        borderRadius: '9999px',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        backgroundColor: '#EDF4EF',
                        color: '#0B6B50',
                        border: '1px solid #DCE8DF',
                      }}
                    >
                      {opt.mode}
                    </span>
                    <h4 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#263A32' }}>{opt.title}</h4>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Provider: <b>{opt.operator}</b> • {opt.routeNumber || opt.ticketClass} • {opt.frequency || 'Scheduled'}
                  </div>
                </div>

                <BadgeLiveDemo
                  source={opt.providerSource}
                  providerName={opt.providerName}
                  tooltipText="Verified API schedule when authorized, or estimated fare when unconfigured."
                />
              </div>

              {/* Origin -> Arrival Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: '1rem',
                  alignItems: 'center',
                  marginBottom: '1rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Departure</div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#263A32' }}>{opt.from}</div>
                  <div style={{ fontSize: '0.78rem', color: '#0B6B50', fontWeight: 700 }}>
                    {opt.departureTime ? opt.departureTime.replace('T', ' ').substring(11, 16) : 'Time unavailable'}
                  </div>
                </div>

                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0B6B50', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={13} /> {opt.durationFormatted} ({opt.stops === 0 ? 'Nonstop' : `${opt.stops} stops`})
                  </div>
                  <div style={{ height: '2px', backgroundColor: '#DCE8DF', margin: '6px auto', maxWidth: '160px' }} />
                  <div style={{ fontSize: '0.7rem', color: '#526356' }}>
                    Est. {opt.carbonKg} kg CO₂ / traveler
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Arrival</div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#263A32' }}>{opt.to}</div>
                  <div style={{ fontSize: '0.78rem', color: '#0B6B50', fontWeight: 700 }}>
                    {opt.arrivalTime ? opt.arrivalTime.replace('T', ' ').substring(11, 16) : 'Time unavailable'}
                  </div>
                </div>
              </div>

              {/* Price & Actions */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  paddingTop: '0.85rem',
                  borderTop: '1px solid #EDF4EF',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <DualPrice
                      amount={opt.totalPrice}
                      currency={currency}
                      destination={destLabel}
                      destinationCountry={destinationCountry}
                      localCurrency={localCurrency}
                      isInIndia={isInIndia}
                      size="lg"
                      color="#0B6B50"
                    />
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Total ({travelersCount} traveler{travelersCount > 1 ? 's' : ''})
                    </span>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '2px' }}>
                    <DualPrice
                      amount={opt.pricePerPerson}
                      currency={currency}
                      destination={destLabel}
                      destinationCountry={destinationCountry}
                      localCurrency={localCurrency}
                      isInIndia={isInIndia}
                      size="sm"
                      layout="inline"
                      suffix=" / traveler"
                      color="var(--text-muted)"
                    />
                  </div>
                </div>

                <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                  {opt.bookingUrl && (
                    <a
                      href={opt.bookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary"
                      style={{ padding: '0.5rem 1rem', fontSize: '0.82rem' }}
                    >
                      Book on {opt.operator} <ExternalLink size={13} />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectMode(mode, opt)}
                    className={isSelected ? 'btn-sage' : 'btn-primary'}
                    style={{ padding: '0.5rem 1.05rem', fontSize: '0.82rem' }}
                  >
                    <CheckCircle2 size={14} />
                    {isSelected ? 'Selected in Budget' : `Use ${mode} in Budget`}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Overview Bar & Mode Filter */}
      <div className="glass-panel" style={{ padding: '1.75rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#0B6B50', fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
              <Compass size={15} /> Corridor Overview
            </div>
            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0B6B50' }}>
              {network.origin} ➔ {network.destination}
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              Approximate corridor distance: <b>{network.distanceKm.toLocaleString()} km</b> ({network.distanceMiles.toLocaleString()} miles)
            </p>
          </div>

          <div
            style={{
              backgroundColor: '#EFF5EC',
              padding: '0.7rem 1.15rem',
              borderRadius: '10px',
              border: '1px solid #DCE8DF',
              fontSize: '0.82rem',
            }}
          >
            <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Selected Mode</div>
            <div style={{ fontWeight: 800, color: '#0B6B50', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <CheckCircle2 size={15} /> {selectedMode}
            </div>
          </div>
        </div>

        {network.overlandNote && (
          <div
            style={{
              padding: '0.8rem 1rem',
              borderRadius: '10px',
              backgroundColor: '#EFF5EC',
              border: '1px solid #DCE8DF',
              color: '#0B6B50',
              fontSize: '0.82rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              marginBottom: '1.25rem',
            }}
          >
            <Info size={16} style={{ flexShrink: 0 }} />
            <span>{network.overlandNote}</span>
          </div>
        )}

        {/* Section Filter Buttons */}
        <div className="no-print" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {[
            { id: 'ALL', label: 'All Sections' },
            { id: 'FLIGHT', label: `Flights (${network.flights.length})` },
            { id: 'TRAIN', label: `Trains (${network.trains.length})` },
            { id: 'BUS', label: `Buses (${network.buses.length})` },
            { id: 'CAR', label: `Road & Local (${network.driving.length + localTransits.length})` },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setViewFilter(btn.id as any)}
              className={viewFilter === btn.id ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '0.45rem 0.95rem', fontSize: '0.82rem' }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Flights */}
      {(viewFilter === 'ALL' || viewFilter === 'FLIGHT') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0B6B50', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Plane size={18} /> Flights
          </h4>
          {renderRouteCards(
            network.flights,
            'FLIGHT',
            'Flight schedule information is currently unavailable for this corridor.'
          )}
        </div>
      )}

      {/* 2. Trains */}
      {(viewFilter === 'ALL' || viewFilter === 'TRAIN') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0B6B50', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Train size={18} /> Trains
          </h4>
          {renderRouteCards(
            network.trains,
            'TRAIN',
            `Direct intercity train service is currently unavailable between ${network.origin} and ${network.destination}.`
          )}
        </div>
      )}

      {/* 3. Buses */}
      {(viewFilter === 'ALL' || viewFilter === 'BUS') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0B6B50', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Bus size={18} /> Buses
          </h4>
          {renderRouteCards(
            network.buses,
            'BUS',
            `Direct intercity bus service is currently unavailable between ${network.origin} and ${network.destination}.`
          )}
        </div>
      )}

      {/* 4. Local Transportation & Driving */}
      {(viewFilter === 'ALL' || viewFilter === 'CAR') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0B6B50', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Navigation size={18} /> Local Transportation in {destLabel}
          </h4>

          {localTransits.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
              {localTransits.map((tr) => (
                <div
                  key={tr.id}
                  className="glass-card"
                  style={{ padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        backgroundColor: '#EDF4EF',
                        color: '#0B6B50',
                      }}
                    >
                      {tr.type}
                    </span>
                    <BadgeLiveDemo source={tr.providerSource} providerName={tr.providerName} />
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '1rem', color: '#263A32' }}>{tr.operator}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {tr.fromStation} ➔ {tr.toStation}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '0.6rem', borderTop: '1px solid #EDF4EF' }}>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-dim)' }}>~{tr.durationMinutes} mins avg</span>
                    <DualPrice
                      amount={tr.price}
                      currency={currency}
                      destination={destLabel}
                      destinationCountry={destinationCountry}
                      localCurrency={localCurrency}
                      isInIndia={isInIndia}
                      size="sm"
                      layout="inline"
                      color="#0B6B50"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                padding: '1rem 1.25rem',
                borderRadius: '10px',
                backgroundColor: '#EFF5EC',
                border: '1px solid #DCE8DF',
                fontSize: '0.85rem',
                color: '#526356',
              }}
            >
              Local public transit pass information is currently unavailable for {destLabel}.
            </div>
          )}

          {network.driving.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
              <h5 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0B6B50', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Car size={16} /> Road Trip & Self-Drive Options
              </h5>
              {renderRouteCards(network.driving, 'CAR', 'Overland road route information currently unavailable.')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

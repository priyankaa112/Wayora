'use client';

import React, { useState } from 'react';
import { TripFull, ActivityItem, DayPlanItem } from '@/lib/types/trip';
import { ActivityCard } from './ActivityCard';
import { AddActivityModal } from './AddActivityModal';
import { EditActivityModal } from './EditActivityModal';
import { DualPrice } from '../DualPrice';
import { findDestinationData } from '@/lib/data/curated-destinations';
import { getAttractionImageUrl } from '@/lib/data/media';
import { convertCurrency } from '@/lib/engine/currency';
import {
  scheduleDayChronologically,
  recalculateBudgetFromTrip,
  formatDateWithWeekday,
  sequenceDayActivities,
  getActivitiesCountForPace,
} from '@/lib/engine/rules';
import {
  Plus,
  RefreshCw,
  Sun,
  Sunset,
  Moon,
  MapPin,
  Layers,
  Calendar,
} from 'lucide-react';

interface DayTimelineProps {
  trip: TripFull;
  activeDay: number;
  isEditMode?: boolean;
  externalAddTrigger?: number;
  selectedActivityId?: string | null;
  onSelectActivity?: (activityId: string) => void;
  onSelectDay: (dayNum: number) => void;
  onUpdateTrip: (updatedTrip: TripFull) => void;
}

export function DayTimeline({
  trip,
  activeDay,
  isEditMode = true,
  externalAddTrigger = 0,
  selectedActivityId = null,
  onSelectActivity,
  onSelectDay,
  onUpdateTrip,
}: DayTimelineProps) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalDay, setAddModalDay] = useState<number>(activeDay);
  const [editingActivity, setEditingActivity] = useState<{ dayNumber: number; activity: ActivityItem } | null>(null);
  const [viewAllDays, setViewAllDays] = useState<boolean>(true);

  React.useEffect(() => {
    if (externalAddTrigger > 0) {
      setAddModalDay(activeDay);
      setIsAddModalOpen(true);
    }
  }, [externalAddTrigger, activeDay]);

  function commitDayUpdate(dayNumber: number, updatedActivities: ActivityItem[], extraDayUpdates?: Partial<DayPlanItem>) {
    const scheduled = scheduleDayChronologically(updatedActivities);
    const dayCost = scheduled.reduce((s, a) => s + (a.cost || 0), 0);

    const updatedDayPlans = trip.dayPlans.map((dp) =>
      dp.dayNumber === dayNumber
        ? {
            ...dp,
            ...extraDayUpdates,
            activities: scheduled,
            dailyEstimatedCost: dayCost,
          }
        : dp
    );

    const draftTrip: TripFull = {
      ...trip,
      dayPlans: updatedDayPlans,
    };

    const recalculatedBudget = recalculateBudgetFromTrip(draftTrip);
    onUpdateTrip({
      ...draftTrip,
      budget: recalculatedBudget,
    });
  }

  function handleRemoveActivity(dayNumber: number, actId: string) {
    const dp = trip.dayPlans.find((d) => d.dayNumber === dayNumber);
    if (!dp) return;
    const filtered = dp.activities.filter((a) => a.id !== actId);
    commitDayUpdate(dayNumber, filtered);
  }

  function handleSaveEditedActivity(dayNumber: number, updatedAct: ActivityItem) {
    const dp = trip.dayPlans.find((d) => d.dayNumber === dayNumber);
    if (!dp) return;
    const mapped = dp.activities.map((a) => (a.id === updatedAct.id ? updatedAct : a));
    commitDayUpdate(dayNumber, mapped);
  }

  function handleMoveActivity(dayNumber: number, actId: string, direction: 'UP' | 'DOWN') {
    const dp = trip.dayPlans.find((d) => d.dayNumber === dayNumber);
    if (!dp) return;

    const list = [...dp.activities];
    const idx = list.findIndex((a) => a.id === actId);
    if (idx === -1) return;

    const targetIdx = direction === 'UP' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;

    // Swap positions and update slots to preserve user's desired chronological move
    const moved = list[idx];
    const displaced = list[targetIdx];
    const swappedMovedSlot = displaced.timeSlot;
    const swappedDisplacedSlot = moved.timeSlot;

    list[idx] = { ...displaced, timeSlot: swappedDisplacedSlot };
    list[targetIdx] = { ...moved, timeSlot: moved.timeSlot === displaced.timeSlot ? moved.timeSlot : swappedMovedSlot };

    // Keep explicit order then re-compute distances and times sequentially
    const orderedSlots: Record<number, 'MORNING' | 'AFTERNOON' | 'EVENING'> = {};
    list.forEach((item, i) => {
      if (list.length >= 3) {
        orderedSlots[i] = i === 0 ? 'MORNING' : i === list.length - 1 ? 'EVENING' : 'AFTERNOON';
      } else {
        orderedSlots[i] = item.timeSlot;
      }
    });

    const normalized = list.map((item, i) => ({ ...item, timeSlot: orderedSlots[i] }));
    commitDayUpdate(dayNumber, normalized);
  }

  function handleSwapActivity(dayNumber: number, actId: string) {
    const dp = trip.dayPlans.find((d) => d.dayNumber === dayNumber);
    if (!dp) return;
    const targetAct = dp.activities.find((a) => a.id === actId);
    if (!targetAct) return;

    const existingTitles = new Set(
      trip.dayPlans.flatMap((d) => d.activities.map((a) => a.title.toLowerCase()))
    );

    const destData = findDestinationData(trip.destination);
    const unusedCurated = destData.attractions.filter(
      (att) => !existingTitles.has(att.title.toLowerCase())
    );

    let replacement: Partial<ActivityItem> | null = null;

    if (unusedCurated.length > 0) {
      const sameSlot = unusedCurated.find((a) => a.timeSlotPreference === targetAct.timeSlot);
      const chosen = sameSlot || unusedCurated[0];
      replacement = {
        title: chosen.title,
        category: chosen.category,
        description: chosen.description,
        cost: chosen.cost > 0 ? convertCurrency(chosen.cost, trip.currency) : 0,
        durationMinutes: chosen.durationMinutes,
        lat: chosen.lat,
        lng: chosen.lng,
        address: chosen.address,
        imageUrl: undefined,
        destinationArea: chosen.destinationArea || dp.destinationArea,
        providerSource: 'DEMO',
        providerName: 'Curated Replacement',
      };
    } else {
      const fallbackAlts = [
        {
          title: `${destData.city} Artisan Tea & Coffee Roastery`,
          category: 'FOOD' as const,
          description: `Quiet regional cafe experience sampling local single-origin brews and pastries.`,
          cost: convertCurrency(12, trip.currency),
          durationMinutes: 60,
        },
        {
          title: `${destData.city} Botanical Conservatory & Stroll`,
          category: 'NATURE' as const,
          description: `Peaceful afternoon walk through curated tropical and native botanical gardens.`,
          cost: convertCurrency(10, trip.currency),
          durationMinutes: 75,
        },
        {
          title: `${destData.city} Local Heritage Craft Studio`,
          category: 'CULTURE' as const,
          description: `Visit regional artisans showcasing traditional handicrafts and design.`,
          cost: convertCurrency(18, trip.currency),
          durationMinutes: 90,
        },
      ].filter((alt) => !existingTitles.has(alt.title.toLowerCase()));

      const chosen = fallbackAlts[0] || {
        title: `Leisurely Promenade Walk in ${destData.city}`,
        category: 'RELAXATION' as const,
        description: `Unplanned scenic exploration through quiet local avenues and parks.`,
        cost: 0,
        durationMinutes: 60,
      };
      replacement = {
        ...chosen,
        imageUrl: undefined,
        providerSource: 'DEMO',
        providerName: 'Curated Alternative',
      };
    }

    const updatedActivities = dp.activities.map((a) =>
      a.id === actId
        ? {
            ...a,
            ...replacement,
            id: a.id,
            timeSlot: a.timeSlot,
            isCustom: true,
          }
        : a
    );

    commitDayUpdate(dayNumber, updatedActivities);
  }

  function handleRegenerateDay(dayNumber: number) {
    const dp = trip.dayPlans.find((d) => d.dayNumber === dayNumber);
    if (!dp) return;

    const otherDaysTitles = new Set(
      trip.dayPlans
        .filter((d) => d.dayNumber !== dayNumber)
        .flatMap((d) => d.activities.map((a) => a.title.toLowerCase()))
    );
    const currentTitles = new Set(dp.activities.map((a) => a.title.toLowerCase()));

    const destData = findDestinationData(trip.destination);
    const desiredCount = getActivitiesCountForPace(trip.pace);

    // Prefer attractions not used on ANY other day AND ideally different from current day
    let candidates = destData.attractions.filter(
      (a) => !otherDaysTitles.has(a.title.toLowerCase()) && !currentTitles.has(a.title.toLowerCase())
    );
    if (candidates.length < desiredCount) {
      candidates = destData.attractions.filter((a) => !otherDaysTitles.has(a.title.toLowerCase()));
    }
    if (candidates.length === 0) {
      candidates = [...destData.attractions];
    }

    // Shuffle lightly so repeated clicks explore new combinations
    const rotated = [...candidates];
    const shift = dayNumber % Math.max(1, rotated.length);
    const pool = [...rotated.slice(shift), ...rotated.slice(0, shift)];

    const newArea = pool[0]?.destinationArea || dp.destinationArea || `${destData.city} Exploration`;

    const chosen: ActivityItem[] = pool.slice(0, desiredCount).map((att, idx) => ({
      id: `act-${trip.id}-d${dayNumber}-regen-${Date.now()}-${idx}`,
      dayPlanId: dp.id,
      timeSlot: att.timeSlotPreference,
      title: att.title,
      description: att.description,
      category: att.category,
      cost: att.cost > 0 ? convertCurrency(att.cost, trip.currency) : 0,
      durationMinutes: att.durationMinutes,
      lat: att.lat,
      lng: att.lng,
      address: att.address,
      imageUrl: undefined,
      destinationArea: att.destinationArea || newArea,
      providerSource: 'DEMO',
      providerName: 'Wayora Curated Knowledge',
    }));

    const sequenced = sequenceDayActivities(chosen);
    commitDayUpdate(dayNumber, sequenced, {
      destinationArea: newArea,
      title: `Day ${dayNumber}: ${newArea}`,
      theme: `${newArea} • Regenerated Itinerary`,
      notes: `Refreshed schedule highlighting unvisited experiences in ${newArea}.`,
    });
  }

  function handleToggleComplete(dayNumber: number, actId: string) {
    const dp = trip.dayPlans.find((d) => d.dayNumber === dayNumber);
    if (!dp) return;
    const updatedActivities = dp.activities.map((a) =>
      a.id === actId ? { ...a, completed: !a.completed } : a
    );
    commitDayUpdate(dayNumber, updatedActivities);
  }

  function handleAddActivity(newAct: Partial<ActivityItem>) {
    const dp = trip.dayPlans.find((d) => d.dayNumber === addModalDay) || trip.dayPlans[0];
    if (!dp) return;

    const category = newAct.category || 'CULTURE';
    const act: ActivityItem = {
      id: `act-user-${Date.now()}`,
      dayPlanId: dp.id,
      timeSlot: newAct.timeSlot || 'AFTERNOON',
      title: newAct.title || 'Custom Activity',
      description: newAct.description || 'Custom traveler activity.',
      category,
      cost: newAct.cost || 0,
      durationMinutes: newAct.durationMinutes || 60,
      address: newAct.address || `${trip.destination} Central`,
      imageUrl: undefined,
      destinationArea: dp.destinationArea,
      isCustom: true,
      providerSource: 'DEMO',
      providerName: 'Custom Entry',
    };

    commitDayUpdate(dp.dayNumber, [...dp.activities, act]);
  }

  const daysToRender = viewAllDays
    ? trip.dayPlans
    : trip.dayPlans.filter((dp) => dp.dayNumber === activeDay);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Controls & Day Selector Bar */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.85rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: '0.5rem',
            overflowX: 'auto',
            maxWidth: '100%',
            paddingBottom: '0.25rem',
          }}
        >
          {trip.dayPlans.map((dp) => {
            const isActive = !viewAllDays && dp.dayNumber === activeDay;
            return (
              <button
                key={dp.dayNumber}
                type="button"
                onClick={() => {
                  setViewAllDays(false);
                  onSelectDay(dp.dayNumber);
                }}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '0.55rem 1rem',
                  borderRadius: '10px',
                  backgroundColor: isActive ? '#258BC5' : '#FFFFFF',
                  color: isActive ? '#FFFFFF' : '#123653',
                  border: `1px solid ${isActive ? '#258BC5' : '#C6DCEB'}`,
                  minWidth: '128px',
                  textAlign: 'left',
                  transition: 'all var(--transition-fast)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '0.4rem' }}>
                  <span style={{ fontSize: '0.86rem', fontWeight: 800 }}>Day {dp.dayNumber}</span>
                  <span style={{ fontSize: '0.68rem', opacity: 0.8 }}>{dp.activities.length} stops</span>
                </div>
                <span style={{ fontSize: '0.7rem', opacity: 0.85, marginTop: '2px' }}>{dp.date}</span>
              </button>
            );
          })}
        </div>

        {/* Toggle All Days vs Single Day */}
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button
            type="button"
            onClick={() => setViewAllDays(true)}
            className={viewAllDays ? 'btn-primary' : 'btn-secondary'}
            style={{ padding: '0.5rem 0.95rem', fontSize: '0.82rem' }}
          >
            <Layers size={14} /> Show All Days ({trip.dayPlans.length})
          </button>
          <button
            type="button"
            onClick={() => setViewAllDays(false)}
            className={!viewAllDays ? 'btn-primary' : 'btn-secondary'}
            style={{ padding: '0.5rem 0.95rem', fontSize: '0.82rem' }}
          >
            <Calendar size={14} /> Single Day Focus
          </button>
        </div>
      </div>

      {/* Render Selected Day(s) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        {daysToRender.map((dp) => {
          const morningActs = dp.activities.filter((a) => a.timeSlot === 'MORNING');
          const afternoonActs = dp.activities.filter((a) => a.timeSlot === 'AFTERNOON');
          const eveningActs = dp.activities.filter((a) => a.timeSlot === 'EVENING');
          const dayCost = dp.activities.reduce((s, a) => s + (a.cost || 0), 0);

          const renderSlotSection = (
            slotTitle: string,
            slotActs: ActivityItem[],
            icon: React.ReactNode
          ) => {
            if (slotActs.length === 0) return null;
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    paddingBottom: '0.4rem',
                    borderBottom: '1px solid #DCEFFA',
                  }}
                >
                  {icon}
                  <h4 style={{ fontSize: '0.96rem', fontWeight: 700, color: '#258BC5' }}>
                    {slotTitle}
                  </h4>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
                  {slotActs.map((act) => {
                    const indexInDay = dp.activities.findIndex((x) => x.id === act.id);
                    const isSelected = selectedActivityId === act.id;
                    return (
                      <div
                        key={act.id}
                        id={`activity-card-${act.id}`}
                        onClick={() => {
                          if (onSelectActivity) onSelectActivity(act.id);
                        }}
                        style={{
                          borderRadius: 'var(--radius-md)',
                          outline: isSelected ? '2.5px solid #258BC5' : 'none',
                          boxShadow: isSelected ? '0 0 0 4px rgba(37, 139, 197, 0.14)' : 'none',
                          transition: 'outline 0.18s ease, box-shadow 0.18s ease',
                          cursor: 'pointer',
                        }}
                      >
                        <ActivityCard
                          activity={act}
                          indexInDay={indexInDay}
                          totalInDay={dp.activities.length}
                          currency={trip.currency}
                          destination={trip.destination}
                          destinationCountry={trip.destinationCountry}
                          localCurrency={trip.localCurrency}
                          isInIndia={trip.isInIndia}
                          isEditMode={isEditMode}
                          onRemove={(id) => handleRemoveActivity(dp.dayNumber, id)}
                          onSwap={(id) => handleSwapActivity(dp.dayNumber, id)}
                          onEdit={(a) => setEditingActivity({ dayNumber: dp.dayNumber, activity: a })}
                          onMoveUp={(id) => handleMoveActivity(dp.dayNumber, id, 'UP')}
                          onMoveDown={(id) => handleMoveActivity(dp.dayNumber, id, 'DOWN')}
                          onToggleComplete={(id) => handleToggleComplete(dp.dayNumber, id)}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          };

          return (
            <section
              key={dp.id}
              className="glass-panel"
              style={{
                padding: '1.75rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.35rem',
              }}
            >
              {/* Day Header Banner */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  paddingBottom: '1rem',
                  borderBottom: '1px solid #DCEFFA',
                }}
              >
                <div style={{ flex: '1 1 320px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                    <span
                      style={{
                        backgroundColor: '#258BC5',
                        color: '#FFFFFF',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        padding: '3px 10px',
                        borderRadius: '9999px',
                      }}
                    >
                      Day {dp.dayNumber}
                    </span>
                    <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#258BC5' }}>
                      {formatDateWithWeekday(dp.date)}
                    </span>
                    {dp.destinationArea && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          color: '#258BC5',
                          backgroundColor: '#F3F7FA',
                          border: '1px solid #C6DCEB',
                          padding: '2px 9px',
                          borderRadius: '9999px',
                        }}
                      >
                        <MapPin size={12} /> {dp.destinationArea}
                      </span>
                    )}
                  </div>

                  <h3 style={{ fontSize: '1.28rem', fontWeight: 800, color: '#123653', marginBottom: '0.25rem' }}>
                    {dp.theme || dp.title}
                  </h3>
                  {dp.notes && (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{dp.notes}</p>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div
                    style={{
                      textAlign: 'right',
                      padding: '0.45rem 0.85rem',
                      backgroundColor: '#F3F7FA',
                      borderRadius: '8px',
                      border: '1px solid #C6DCEB',
                    }}
                  >
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>
                      Day {dp.dayNumber} Activities
                    </div>
                    <DualPrice
                      amount={dayCost}
                      currency={trip.currency}
                      destination={trip.destination}
                      destinationCountry={trip.destinationCountry}
                      localCurrency={trip.localCurrency}
                      isInIndia={trip.isInIndia}
                      size="md"
                      color="#258BC5"
                    />
                  </div>

                  {isEditMode && (
                    <div className="no-print" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => handleRegenerateDay(dp.dayNumber)}
                        className="btn-secondary"
                        style={{ padding: '0.5rem 0.9rem', fontSize: '0.82rem' }}
                      >
                        <RefreshCw size={14} /> Regenerate Day
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddModalDay(dp.dayNumber);
                          setIsAddModalOpen(true);
                        }}
                        className="btn-primary"
                        style={{ padding: '0.5rem 0.95rem', fontSize: '0.82rem' }}
                      >
                        <Plus size={14} /> Add Activity
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Chronological Slots */}
              {dp.activities.length === 0 ? (
                <div
                  style={{
                    padding: '2rem',
                    textAlign: 'center',
                    backgroundColor: '#F3F7FA',
                    borderRadius: '12px',
                    color: 'var(--text-muted)',
                    fontSize: '0.9rem',
                  }}
                >
                  No activities scheduled for Day {dp.dayNumber} yet. Use <b>Add Activity</b> or{' '}
                  <b>Regenerate Day</b> to populate this schedule.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {renderSlotSection('Morning Schedule (09:00 – 12:30)', morningActs, <Sun size={17} color="#258BC5" />)}
                  {renderSlotSection('Afternoon Highlights (13:00 – 17:30)', afternoonActs, <Sunset size={17} color="#258BC5" />)}
                  {renderSlotSection('Evening Experience (18:00 – 22:30)', eveningActs, <Moon size={17} color="#258BC5" />)}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Add Activity Modal */}
      <AddActivityModal
        dayNumber={addModalDay}
        isOpen={isAddModalOpen}
        currency={trip.currency}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddActivity}
      />

      {/* Edit Activity Modal */}
      <EditActivityModal
        activity={editingActivity?.activity || null}
        currency={trip.currency}
        isOpen={Boolean(editingActivity)}
        onClose={() => setEditingActivity(null)}
        onSave={(updated) => {
          if (editingActivity) {
            handleSaveEditedActivity(editingActivity.dayNumber, updated);
          }
        }}
      />
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { ActivityItem, TimeSlot, ActivityCategory } from '@/lib/types/trip';
import { X, Plus, Clock, DollarSign, MapPin } from 'lucide-react';

interface AddActivityModalProps {
  dayNumber: number;
  isOpen: boolean;
  currency: string;
  onClose: () => void;
  onAdd: (newAct: Partial<ActivityItem>) => void;
}

export function AddActivityModal({
  dayNumber,
  isOpen,
  currency,
  onClose,
  onAdd,
}: AddActivityModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('AFTERNOON');
  const [category, setCategory] = useState<ActivityCategory>('CULTURE');
  const [cost, setCost] = useState<number>(15);
  const [durationMinutes, setDurationMinutes] = useState<number>(90);
  const [address, setAddress] = useState('');

  if (!isOpen) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    onAdd({
      title,
      description: description || 'Custom traveler activity',
      timeSlot,
      category,
      cost: Number(cost) || 0,
      durationMinutes: Number(durationMinutes) || 60,
      address,
      isCustom: true,
      providerSource: 'DEMO',
      providerName: 'Custom Entry',
    });

    // Reset and close
    setTitle('');
    setDescription('');
    onClose();
  }

  return (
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
      onClick={onClose}
    >
      <div
        className="glass-panel"
        style={{
          maxWidth: '540px',
          width: '100%',
          backgroundColor: '#FFFFFF',
          padding: '2rem',
          borderRadius: 'var(--radius-xl)',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Add Activity to Day {dayNumber}</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              Custom stop inserted into the day's timeline and budget calculations.
            </p>
          </div>
          <button onClick={onClose} style={{ color: 'var(--text-muted)' }} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label className="form-label">Activity Title</label>
            <input
              type="text"
              className="form-input"
              placeholder=""
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label className="form-label">Time Slot</label>
              <select
                className="form-input"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value as TimeSlot)}
              >
                <option value="MORNING">Morning (09:00 - 12:00)</option>
                <option value="AFTERNOON">Afternoon (13:00 - 17:00)</option>
                <option value="EVENING">Evening (18:00 - 22:00)</option>
              </select>
            </div>

            <div>
              <label className="form-label">Category</label>
              <select
                className="form-input"
                value={category}
                onChange={(e) => setCategory(e.target.value as ActivityCategory)}
              >
                <option value="SIGHTSEEING">Sightseeing</option>
                <option value="FOOD">Food & Dining</option>
                <option value="CULTURE">Culture & Museum</option>
                <option value="NATURE">Nature & Scenic</option>
                <option value="ADVENTURE">Adventure</option>
                <option value="RELAXATION">Relaxation & Spa</option>
                <option value="SHOPPING">Shopping</option>
                <option value="ENTERTAINMENT">Entertainment</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label className="form-label">Cost ({currency})</label>
              <input
                type="number"
                min="0"
                className="form-input"
                value={cost}
                onChange={(e) => setCost(parseFloat(e.target.value) || 0)}
              />
            </div>

            <div>
              <label className="form-label">Duration (Minutes)</label>
              <input
                type="number"
                min="15"
                step="15"
                className="form-input"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10) || 60)}
              />
            </div>
          </div>

          <div>
            <label className="form-label">Location / Address (Optional)</label>
            <input
              type="text"
              className="form-input"
              placeholder=""
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label">Description / Notes</label>
            <textarea
              className="form-input"
              rows={2}
              placeholder=""
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button type="button" onClick={onClose} className="btn-secondary" style={{ padding: '0.6rem 1.25rem' }}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" style={{ padding: '0.6rem 1.4rem' }}>
              <Plus size={16} />
              Add Activity
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

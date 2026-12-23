'use client';

import React, { useState, useEffect } from 'react';
import { ActivityItem, TimeSlot, ActivityCategory } from '@/lib/types/trip';
import { X, Save } from 'lucide-react';

interface EditActivityModalProps {
  activity: ActivityItem | null;
  currency: string;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: ActivityItem) => void;
}

export function EditActivityModal({
  activity,
  currency,
  isOpen,
  onClose,
  onSave,
}: EditActivityModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('AFTERNOON');
  const [category, setCategory] = useState<ActivityCategory>('CULTURE');
  const [cost, setCost] = useState<number>(0);
  const [durationMinutes, setDurationMinutes] = useState<number>(90);
  const [address, setAddress] = useState('');
  const [openingHours, setOpeningHours] = useState('');

  useEffect(() => {
    if (activity) {
      setTitle(activity.title || '');
      setDescription(activity.description || '');
      setTimeSlot(activity.timeSlot || 'AFTERNOON');
      setCategory(activity.category || 'CULTURE');
      setCost(activity.cost || 0);
      setDurationMinutes(activity.durationMinutes || 90);
      setAddress(activity.address || '');
      setOpeningHours(activity.openingHours || '09:00 – 18:00');
    }
  }, [activity]);

  if (!isOpen || !activity) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !activity) return;

    onSave({
      ...activity,
      title: title.trim(),
      description: description.trim() || activity.description,
      timeSlot,
      category,
      cost: Math.max(0, Number(cost) || 0),
      durationMinutes: Math.max(15, Number(durationMinutes) || 60),
      address: address.trim() || activity.address,
      openingHours: openingHours.trim() || activity.openingHours,
      isCustom: true,
    });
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
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0B6B50' }}>Edit Activity Details</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              Updates timeline schedule and recalculates budget totals automatically.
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
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
            <div>
              <label className="form-label">Time Slot</label>
              <select
                className="form-input"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value as TimeSlot)}
              >
                <option value="MORNING">Morning</option>
                <option value="AFTERNOON">Afternoon</option>
                <option value="EVENING">Evening</option>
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

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem' }}>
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

            <div>
              <label className="form-label">Opening Hours</label>
              <input
                type="text"
                className="form-input"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                placeholder=""
              />
            </div>
          </div>

          <div>
            <label className="form-label">Location / Address</label>
            <input
              type="text"
              className="form-input"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label">Description</label>
            <textarea
              className="form-input"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <Save size={15} /> Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

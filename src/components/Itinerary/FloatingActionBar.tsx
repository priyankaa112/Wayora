'use client';

import React, { useState } from 'react';
import { Pencil, Plus, Save, FileDown, Share2, Copy, MoreVertical, X } from 'lucide-react';

interface FloatingActionBarProps {
  isEditMode: boolean;
  isSaving: boolean;
  onToggleEdit: () => void;
  onAddActivity: () => void;
  onSaveTrip: () => void;
  onDownloadPDF: () => void;
  onShare: () => void;
  onCopy: () => void;
}

interface ActionItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  primary?: boolean;
  disabled?: boolean;
}

export function FloatingActionBar({
  isEditMode,
  isSaving,
  onToggleEdit,
  onAddActivity,
  onSaveTrip,
  onDownloadPDF,
  onShare,
  onCopy,
}: FloatingActionBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const actions: ActionItem[] = [
    {
      key: 'edit',
      label: isEditMode ? 'Editing On' : 'Edit Itinerary',
      icon: <Pencil size={18} />,
      onClick: onToggleEdit,
      active: isEditMode,
    },
    {
      key: 'add',
      label: 'Add Activity',
      icon: <Plus size={18} />,
      onClick: onAddActivity,
    },
    {
      key: 'save',
      label: isSaving ? 'Saving...' : 'Save Trip',
      icon: <Save size={18} />,
      onClick: onSaveTrip,
      disabled: isSaving,
    },
    {
      key: 'pdf',
      label: 'Download as PDF',
      icon: <FileDown size={18} />,
      onClick: onDownloadPDF,
      primary: true,
    },
    {
      key: 'share',
      label: 'Share',
      icon: <Share2 size={18} />,
      onClick: onShare,
    },
    {
      key: 'copy',
      label: 'Copy',
      icon: <Copy size={18} />,
      onClick: onCopy,
    },
  ];

  return (
    <div className="no-print">
      {/* Desktop Vertical Floating Toolbar (Right Side, Clear of Bottom-Right Chatbot) */}
      <aside className="wayora-fab-desktop" aria-label="Itinerary actions">
        {actions.map((action) => (
          <div key={action.key} className="wayora-fab-item">
            <button
              type="button"
              onClick={action.onClick}
              disabled={action.disabled}
              aria-label={action.label}
              aria-pressed={action.active}
              className={`wayora-fab-btn ${action.active ? 'active' : ''} ${action.primary ? 'primary' : ''}`}
            >
              {action.icon}
            </button>
            <span className="wayora-fab-tooltip">{action.label}</span>
          </div>
        ))}
      </aside>

      {/* Mobile Compact Expandable Floating Menu (Above Bottom-Right Chatbot) */}
      <div className="wayora-fab-mobile">
        {mobileOpen && (
          <div className="wayora-fab-mobile-menu">
            {actions.map((action) => (
              <button
                key={action.key}
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  action.onClick();
                }}
                disabled={action.disabled}
                className={`wayora-fab-mobile-item ${action.active ? 'active' : ''} ${action.primary ? 'primary' : ''}`}
              >
                {action.icon}
                <span>{action.label}</span>
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle itinerary actions"
          aria-expanded={mobileOpen}
          className="wayora-fab-mobile-trigger"
        >
          {mobileOpen ? <X size={22} /> : <MoreVertical size={22} />}
        </button>
      </div>

      <style jsx>{`
        .wayora-fab-desktop {
          position: fixed;
          right: 20px;
          top: 50%;
          transform: translateY(-50%);
          z-index: 950;
          display: flex;
          flex-direction: column;
          gap: 0.45rem;
          padding: 0.55rem;
          background: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(10px);
          border: 1px solid #C6DCEB;
          border-radius: 20px;
          box-shadow: 0 10px 30px rgba(18, 54, 83, 0.14);
        }

        .wayora-fab-item {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .wayora-fab-btn {
          width: 42px;
          height: 42px;
          border-radius: 13px;
          border: 1px solid transparent;
          background: #F3F7FA;
          color: #123653;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: transform 0.18s ease, background-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
        }

        .wayora-fab-btn:hover:not(:disabled) {
          transform: translateY(-1px) scale(1.06);
          background: #DCEFFA;
          border-color: #C6DCEB;
          color: #258BC5;
          box-shadow: 0 4px 12px rgba(37, 139, 197, 0.16);
        }

        .wayora-fab-btn.active {
          background: #258BC5;
          color: #ffffff;
          border-color: #258BC5;
          box-shadow: 0 4px 12px rgba(37, 139, 197, 0.28);
        }

        .wayora-fab-btn.primary {
          background: #1B6FA0;
          color: #ffffff;
        }

        .wayora-fab-btn.primary:hover:not(:disabled) {
          background: #258BC5;
          color: #ffffff;
        }

        .wayora-fab-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .wayora-fab-tooltip {
          position: absolute;
          right: calc(100% + 10px);
          background: #123653;
          color: #ffffff;
          font-size: 0.76rem;
          font-weight: 600;
          padding: 0.35rem 0.65rem;
          border-radius: 8px;
          white-space: nowrap;
          pointer-events: none;
          opacity: 0;
          transform: translateX(6px);
          transition: opacity 0.16s ease, transform 0.16s ease;
          box-shadow: 0 4px 12px rgba(18, 54, 83, 0.2);
        }

        .wayora-fab-item:hover .wayora-fab-tooltip,
        .wayora-fab-item:focus-within .wayora-fab-tooltip {
          opacity: 1;
          transform: translateX(0);
        }

        .wayora-fab-mobile {
          display: none;
          position: fixed;
          right: 24px;
          bottom: 96px;
          z-index: 950;
          flex-direction: column;
          align-items: flex-end;
          gap: 0.6rem;
        }

        .wayora-fab-mobile-trigger {
          width: 50px;
          height: 50px;
          border-radius: 50%;
          border: 2px solid #ffffff;
          background: #258BC5;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 6px 20px rgba(37, 139, 197, 0.32);
          cursor: pointer;
        }

        .wayora-fab-mobile-menu {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
          background: #ffffff;
          border: 1px solid #C6DCEB;
          border-radius: 16px;
          padding: 0.5rem;
          box-shadow: 0 12px 32px rgba(18, 54, 83, 0.2);
          min-width: 190px;
        }

        .wayora-fab-mobile-item {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          padding: 0.6rem 0.85rem;
          border-radius: 10px;
          border: none;
          background: transparent;
          color: #123653;
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          text-align: left;
        }

        .wayora-fab-mobile-item.active {
          background: #DCEFFA;
          color: #258BC5;
        }

        .wayora-fab-mobile-item.primary {
          background: #258BC5;
          color: #ffffff;
        }

        @media (max-width: 768px) {
          .wayora-fab-desktop {
            display: none;
          }
          .wayora-fab-mobile {
            display: flex;
          }
        }
      `}</style>
    </div>
  );
}

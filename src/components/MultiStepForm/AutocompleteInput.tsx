'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';

export interface AutocompleteOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface AutocompleteInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSelect?: (option: AutocompleteOption) => void;
  options: AutocompleteOption[];
  disabled?: boolean;
  id?: string;
}

export function AutocompleteInput({
  label,
  value,
  onChange,
  onSelect,
  options,
  disabled = false,
  id,
}: AutocompleteInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const filteredOptions = useMemo(() => {
    const query = value.trim().toLowerCase();
    const sorted = [...options].sort((a, b) => a.label.localeCompare(b.label));
    if (!query) return sorted.slice(0, 50);
    return sorted
      .filter(
        (opt) =>
          opt.label.toLowerCase().includes(query) ||
          opt.value.toLowerCase().includes(query) ||
          (opt.sublabel && opt.sublabel.toLowerCase().includes(query))
      )
      .slice(0, 50);
  }, [options, value]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function commitSelection(option: AutocompleteOption) {
    onChange(option.value);
    if (onSelect) onSelect(option);
    setIsOpen(false);
    setHighlightedIndex(-1);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      setHighlightedIndex(0);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < filteredOptions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : Math.max(0, filteredOptions.length - 1)
      );
    } else if (e.key === 'Enter' && isOpen && highlightedIndex >= 0) {
      const chosen = filteredOptions[highlightedIndex];
      if (chosen) {
        e.preventDefault();
        commitSelection(chosen);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  }

  return (
    <div ref={wrapperRef} style={{ position: 'relative' }}>
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        className="form-input"
        value={value}
        disabled={disabled}
        autoComplete="off"
        role="combobox"
        aria-expanded={isOpen}
        aria-autocomplete="list"
        onFocus={() => setIsOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
          setHighlightedIndex(-1);
        }}
        onKeyDown={handleKeyDown}
      />

      {isOpen && !disabled && filteredOptions.length > 0 && (
        <ul
          role="listbox"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 50,
            maxHeight: '220px',
            overflowY: 'auto',
            backgroundColor: '#FFFFFF',
            border: '1px solid #DCE8DF',
            borderRadius: 'var(--radius-md)',
            boxShadow: '0 8px 24px rgba(18, 60, 50, 0.12)',
            listStyle: 'none',
            padding: '0.25rem',
            margin: 0,
          }}
        >
          {filteredOptions.map((opt, idx) => {
            const isActive = idx === highlightedIndex;
            return (
              <li
                key={`${opt.value}-${opt.sublabel || ''}`}
                role="option"
                aria-selected={isActive}
                onMouseDown={(e) => {
                  e.preventDefault();
                  commitSelection(opt);
                }}
                onMouseEnter={() => setHighlightedIndex(idx)}
                style={{
                  padding: '0.5rem 0.75rem',
                  borderRadius: '6px',
                  fontSize: '0.88rem',
                  color: '#263A32',
                  backgroundColor: isActive ? '#EDF4EF' : 'transparent',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <span style={{ fontWeight: 500 }}>{opt.label}</span>
                {opt.sublabel && (
                  <span style={{ fontSize: '0.75rem', color: '#748078', fontWeight: 600 }}>
                    {opt.sublabel}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

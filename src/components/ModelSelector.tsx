'use client';

import { useState, useRef, useEffect } from 'react';
import { MODELS, type Model } from '@/lib/types';

interface ModelSelectorProps {
  value: string;
  onChange: (modelId: string) => void;
}

export default function ModelSelector({ value, onChange }: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const current = MODELS.find(m => m.id === value) || MODELS[0];

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 h-8 px-3 rounded-full bg-action-bg hover:bg-action-bg-hover transition-colors text-sm text-text-secondary"
      >
        <span className="truncate max-w-[140px]">{current.name}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${open ? 'rotate-180' : ''}`}>
          <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>

      {open && (
        <div className="absolute bottom-full left-0 mb-2 w-64 rounded-xl bg-bg-primary border border-border shadow-lg overflow-hidden z-50">
          {MODELS.map((model: Model) => (
            <button
              key={model.id}
              onClick={() => { onChange(model.id); setOpen(false); }}
              className={`w-full text-left px-4 py-3 hover:bg-action-bg transition-colors ${
                model.id === value ? 'bg-action-bg' : ''
              }`}
            >
              <div className="text-sm font-medium text-text-primary">{model.name}</div>
              <div className="text-xs text-text-tertiary">{model.provider}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

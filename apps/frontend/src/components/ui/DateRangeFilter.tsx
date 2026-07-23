import React, { useState } from 'react';
import { Calendar, ChevronDown, X } from 'lucide-react';
import {
  PRESETS,
  presetToRange,
  describeRange,
  type DateRangePreset,
  type DateRangeValue,
  type DateRange,
} from '../../utils/dateRange';

interface DateRangeFilterProps {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
  presets?: DateRangePreset[];
  compact?: boolean;
  className?: string;
}

const todayStr = () => new Date().toISOString().split('T')[0];
const yearAgoStr = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 1);
  return d.toISOString().split('T')[0];
};

export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
  value,
  onChange,
  presets,
  compact = false,
  className = '',
}) => {
  const available = presets
    ? PRESETS.filter((p) => presets.includes(p.id))
    : PRESETS;
  const [open, setOpen] = useState(false);
  const range: DateRange | null = presetToRange(
    value.preset,
    value.preset === 'custom' ? value.custom : undefined
  );
  const activeLabel =
    PRESETS.find((p) => p.id === value.preset)?.label ?? 'Custom';
  const description = describeRange(range, value.preset);

  const setPreset = (id: DateRangePreset) => {
    if (id === 'custom') {
      onChange({
        preset: 'custom',
        custom: {
          from: value.custom.from || yearAgoStr(),
          to: value.custom.to || todayStr(),
        },
      });
    } else {
      onChange({ preset: id, custom: value.custom });
    }
  };

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`mono flex items-center gap-2 px-3 py-1.5 text-sm border rounded-md transition-colors bg-white ${
          open
            ? 'border-[color:var(--accent)] ring-2'
            : 'border-zinc-300 hover:border-zinc-400'
        }`}
        style={open ? { boxShadow: '0 0 0 2px var(--accent-glow)' } : undefined}
      >
        <Calendar size={13} className="text-zinc-500" />
        <span className="font-medium text-zinc-900">{activeLabel}</span>
        <span className="text-zinc-400 text-xs hidden sm:inline">
          {description}
        </span>
        <ChevronDown
          size={13}
          className={`text-zinc-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-[420px] max-w-[92vw] bg-white border border-zinc-200 rounded-lg shadow-lg z-20 overflow-hidden">
            <div className="px-3 py-2 border-b border-zinc-100 flex items-center justify-between">
              <span className="mono text-[10px] uppercase tracking-wider text-zinc-500">
                period
              </span>
              {value.preset !== 'all-time' && (
                <button
                  onClick={() => {
                    onChange({ preset: 'all-time', custom: value.custom });
                    setOpen(false);
                  }}
                  className="mono text-[11px] text-zinc-500 hover:text-rose-600 flex items-center gap-1"
                >
                  <X size={11} />
                  clear
                </button>
              )}
            </div>

            <div className={`p-3 grid gap-1.5 ${compact ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {available.map((p) => {
                const active = value.preset === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      setPreset(p.id);
                      if (p.id !== 'custom') setOpen(false);
                    }}
                    className={`mono text-xs px-3 py-2 rounded-md text-left transition-colors border ${
                      active
                        ? 'text-white font-medium border-[color:var(--accent)]'
                        : 'text-zinc-700 hover:bg-[color:var(--accent-soft)] hover:text-[color:var(--accent-strong)] border-transparent hover:border-[color:var(--accent-swatch)]'
                    }`}
                    style={
                      active
                        ? { backgroundColor: 'var(--accent)' }
                        : undefined
                    }
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {value.preset === 'custom' && (
              <div className="px-3 pb-3 pt-1 border-t border-zinc-100 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label className="mono text-[10px] uppercase tracking-wider text-zinc-500 block mb-1">
                      from
                    </label>
                    <input
                      type="date"
                      value={value.custom.from}
                      max={value.custom.to || todayStr()}
                      onChange={(e) =>
                        onChange({
                          preset: 'custom',
                          custom: { ...value.custom, from: e.target.value },
                        })
                      }
                      className="mono text-xs w-full px-2 py-1.5 border border-zinc-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)] bg-white"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="mono text-[10px] uppercase tracking-wider text-zinc-500 block mb-1">
                      to
                    </label>
                    <input
                      type="date"
                      value={value.custom.to}
                      min={value.custom.from}
                      max={todayStr()}
                      onChange={(e) =>
                        onChange({
                          preset: 'custom',
                          custom: { ...value.custom, to: e.target.value },
                        })
                      }
                      className="mono text-xs w-full px-2 py-1.5 border border-zinc-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)] bg-white"
                    />
                  </div>
                </div>
                <div className="mono text-[10px] text-zinc-500 flex items-center gap-1">
                  <span style={{ color: 'var(--accent)' }}>~</span>
                  <span>{description}</span>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export const DEFAULT_DATE_RANGE: DateRangeValue = {
  preset: 'this-month',
  custom: {
    from: yearAgoStr(),
    to: todayStr(),
  },
};

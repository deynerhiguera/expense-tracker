import React, { useState } from 'react';
import { CheckCircle2, Flame } from 'lucide-react';
import { IS_DEMO } from '../../../config/app';

// "H" of the CASH method: check your numbers one minute a day. Opening the
// dashboard counts as a check-in; the streak lives in this browser only.

const KEY = 'expensive-tracker:checkin';
const DEMO_START_STREAK = 12;

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const readCheckIn = (): { last: string; streak: number } | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
};

const checkIn = (): number => {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const prev = readCheckIn();

  let streak: number;
  if (!prev) streak = IS_DEMO ? DEMO_START_STREAK : 1;
  else if (prev.last === dayKey(today)) streak = prev.streak;
  else if (prev.last === dayKey(yesterday)) streak = prev.streak + 1;
  else streak = 1;

  localStorage.setItem(KEY, JSON.stringify({ last: dayKey(today), streak }));
  return streak;
};

export const CheckInStreak: React.FC = () => {
  // Same-day re-runs are idempotent, so StrictMode's double call is harmless.
  const [streak] = useState(checkIn);

  return (
    <div className="inline-flex items-center gap-2 mono text-[11px] text-zinc-500">
      <span className="inline-flex items-center gap-1 text-emerald-600">
        <CheckCircle2 size={12} />
        last checked: today
      </span>
      <span className="text-zinc-300">·</span>
      <span className="inline-flex items-center gap-1 text-amber-600">
        <Flame size={12} />
        {streak}-day streak
      </span>
    </div>
  );
};

export interface AccentPreset {
  key: string;
  label: string;
  hint: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentStrong: string;
  swatch: string;
  text: string;
  glow: string;
}

const darken = (hex: string, amount = 0.12): string => {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const f = (c: number) => Math.max(0, Math.round(c * (1 - amount)));
  return `#${[f(r), f(g), f(b)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
};

const hexToRgba = (hex: string, alpha: number): string => {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    key: 'violet',
    label: 'violet',
    hint: 'default',
    accent: '#8b5cf6',
    accentHover: darken('#8b5cf6'),
    accentSoft: '#f5f3ff',
    accentStrong: '#6d28d9',
    swatch: '#a78bfa',
    text: '#5b21b6',
    glow: hexToRgba('#8b5cf6', 0.2),
  },
  {
    key: 'indigo',
    label: 'indigo',
    hint: 'deep-focus',
    accent: '#6366f1',
    accentHover: darken('#6366f1'),
    accentSoft: '#eef2ff',
    accentStrong: '#4338ca',
    swatch: '#818cf8',
    text: '#3730a3',
    glow: hexToRgba('#6366f1', 0.2),
  },
  {
    key: 'sky',
    label: 'sky',
    hint: 'cyan',
    accent: '#0ea5e9',
    accentHover: darken('#0ea5e9'),
    accentSoft: '#f0f9ff',
    accentStrong: '#0369a1',
    swatch: '#38bdf8',
    text: '#075985',
    glow: hexToRgba('#0ea5e9', 0.2),
  },
  {
    key: 'emerald',
    label: 'emerald',
    hint: 'terminal',
    accent: '#10b981',
    accentHover: darken('#10b981'),
    accentSoft: '#ecfdf5',
    accentStrong: '#047857',
    swatch: '#34d399',
    text: '#065f46',
    glow: hexToRgba('#10b981', 0.2),
  },
  {
    key: 'amber',
    label: 'amber',
    hint: 'warning',
    accent: '#f59e0b',
    accentHover: darken('#f59e0b'),
    accentSoft: '#fffbeb',
    accentStrong: '#b45309',
    swatch: '#fbbf24',
    text: '#92400e',
    glow: hexToRgba('#f59e0b', 0.2),
  },
  {
    key: 'rose',
    label: 'rose',
    hint: 'alert',
    accent: '#f43f5e',
    accentHover: darken('#f43f5e'),
    accentSoft: '#fff1f2',
    accentStrong: '#be123c',
    swatch: '#fb7185',
    text: '#9f1239',
    glow: hexToRgba('#f43f5e', 0.2),
  },
  {
    key: 'fuchsia',
    label: 'fuchsia',
    hint: 'magenta',
    accent: '#d946ef',
    accentHover: darken('#d946ef'),
    accentSoft: '#fdf4ff',
    accentStrong: '#a21caf',
    swatch: '#e879f9',
    text: '#86198f',
    glow: hexToRgba('#d946ef', 0.2),
  },
  {
    key: 'zinc',
    label: 'zinc',
    hint: 'mono',
    accent: '#52525b',
    accentHover: darken('#52525b'),
    accentSoft: '#f4f4f5',
    accentStrong: '#27272a',
    swatch: '#71717a',
    text: '#18181b',
    glow: hexToRgba('#52525b', 0.2),
  },
];

export interface IconOption {
  name: string;
  component: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}

import {
  User,
  Code2,
  Terminal,
  Cpu,
  Zap,
  Star,
  Hash,
  Command,
  Coffee,
  Heart,
  Rocket,
  Sparkles,
  Crown,
  Shield,
  Bot,
  Smile,
} from 'lucide-react';

export const ICON_OPTIONS: IconOption[] = [
  { name: 'User', component: User },
  { name: 'Code2', component: Code2 },
  { name: 'Terminal', component: Terminal },
  { name: 'Cpu', component: Cpu },
  { name: 'Zap', component: Zap },
  { name: 'Star', component: Star },
  { name: 'Hash', component: Hash },
  { name: 'Command', component: Command },
  { name: 'Coffee', component: Coffee },
  { name: 'Heart', component: Heart },
  { name: 'Rocket', component: Rocket },
  { name: 'Sparkles', component: Sparkles },
  { name: 'Crown', component: Crown },
  { name: 'Shield', component: Shield },
  { name: 'Bot', component: Bot },
  { name: 'Smile', component: Smile },
];

export const findPreset = (key: string): AccentPreset =>
  ACCENT_PRESETS.find((p) => p.key === key) ?? ACCENT_PRESETS[0];

export const findIcon = (name: string): IconOption =>
  ICON_OPTIONS.find((i) => i.name === name) ?? ICON_OPTIONS[0];

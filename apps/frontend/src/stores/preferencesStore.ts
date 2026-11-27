import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PROFILE } from '../config/app';

interface PreferencesStore {
  displayName: string;
  iconName: string;
  accentKey: string;
  darkMode: boolean;
  setDisplayName: (name: string) => void;
  setIconName: (name: string) => void;
  setAccentKey: (key: string) => void;
  setDarkMode: (v: boolean) => void;
  toggleDarkMode: () => void;
  reset: () => void;
}

const DEFAULTS = {
  displayName: PROFILE.displayName,
  iconName: 'User',
  accentKey: 'violet',
  darkMode: false,
};

export const usePreferencesStore = create<PreferencesStore>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      setDisplayName: (name) => set({ displayName: name }),
      setIconName: (name) => set({ iconName: name }),
      setAccentKey: (key) => set({ accentKey: key }),
      setDarkMode: (v) => set({ darkMode: v }),
      toggleDarkMode: () => set((s) => ({ darkMode: !s.darkMode })),
      reset: () => set(DEFAULTS),
    }),
    { name: 'expensive-tracker:preferences' },
  ),
);

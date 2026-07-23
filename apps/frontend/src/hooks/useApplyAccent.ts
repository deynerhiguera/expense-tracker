import { useEffect } from 'react';
import { usePreferencesStore } from '../stores/preferencesStore';
import { findPreset } from '../lib/preferences';

export function useApplyAccent() {
  const accentKey = usePreferencesStore((s) => s.accentKey);
  const darkMode = usePreferencesStore((s) => s.darkMode);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const preset = findPreset(accentKey);
    const root = document.documentElement;
    root.style.setProperty('--accent', preset.accent);
    root.style.setProperty('--accent-hover', preset.accentHover);
    root.style.setProperty('--accent-soft', preset.accentSoft);
    root.style.setProperty('--accent-strong', preset.accentStrong);
    root.style.setProperty('--accent-swatch', preset.swatch);
    root.style.setProperty('--accent-text', preset.text);
    root.style.setProperty('--accent-glow', preset.glow);
  }, [accentKey]);
}

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const COLOR_THEMES = [
  { id: 'zinc', label: 'Zinc', color: '#71717a' },
  { id: 'blue', label: 'Blue', color: '#3b82f6' },
  { id: 'green', label: 'Green', color: '#22c55e' },
  { id: 'rose', label: 'Rose', color: '#f43f5e' },
  { id: 'orange', label: 'Orange', color: '#f97316' },
  { id: 'violet', label: 'Violet', color: '#8b5cf6' },
  { id: 'yellow', label: 'Yellow', color: '#eab308' },
] as const;

export type ColorThemeId = (typeof COLOR_THEMES)[number]['id'];

interface ThemeState {
  colorTheme: ColorThemeId;
  setColorTheme: (theme: ColorThemeId) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      colorTheme: 'zinc',
      setColorTheme: (theme) => set({ colorTheme: theme }),
    }),
    { name: 'theme-storage' }
  )
);

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Theme = 'light' | 'dark';
type Lang = 'es' | 'pt';

interface PreferencesState {
  theme: Theme;
  lang: Lang;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
}

export const useThemeStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'light',
      lang: 'es',
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
      setLang: (lang) => set({ lang }),
      toggleLang: () => set((state) => ({ lang: state.lang === 'es' ? 'pt' : 'es' })),
    }),
    { name: 'olea-theme' },
  ),
);

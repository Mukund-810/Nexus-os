import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { DEFAULT_THEME_ID, THEMES, THEME_STORAGE_KEY } from '../lib/themes';
import type { ThemeId } from '../types';

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (next: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (THEMES.some((t) => t.id === raw)) {
      return raw as ThemeId;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_THEME_ID;
}

export function ThemeProvider({
  isSupporter,
  children,
}: {
  isSupporter: boolean;
  children: ReactNode;
}) {
  const [theme, setThemeState] = useState<ThemeId>(() => readStoredTheme());

  // Enforce Midnight Dark if user loses supporter status
  const effectiveTheme: ThemeId =
    THEMES.find((t) => t.id === theme)?.supporterOnly && !isSupporter
      ? DEFAULT_THEME_ID
      : theme;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', effectiveTheme);
    const meta = document.querySelector('meta[name="theme-color"]');
    const def = THEMES.find((t) => t.id === effectiveTheme);
    if (meta && def) {
      meta.setAttribute('content', def.swatch.bg);
    }
  }, [effectiveTheme]);

  const setTheme = useCallback(
    (next: ThemeId) => {
      const def = THEMES.find((t) => t.id === next);
      if (!def) return;
      if (def.supporterOnly && !isSupporter) return;
      setThemeState(next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
    },
    [isSupporter]
  );

  return (
    <ThemeContext.Provider value={{ theme: effectiveTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

import { createTheme, MantineProvider } from '@mantine/core';
import { createContext, useCallback, useContext, useLayoutEffect, useState } from 'react';
import { ThemeEnum } from '@/constants/common';

//#region ThemeProvider

type ThemeProviderProps = {
  children: React.ReactNode;
  defaultTheme?: ThemeEnum;
  storageKey?: string;
};

type ThemeProviderState = {
  theme: ThemeEnum;
  setTheme: (theme: ThemeEnum, persist?: boolean) => void;
};

const ThemeContext = createContext<ThemeProviderState>({ theme: ThemeEnum.Light, setTheme: () => {} });

// 直接使用 Mantine 原生主色，不再自定义色板；语义化颜色在 global.css 中统一映射到原生变量。
const mantineTheme = createTheme({
  primaryColor: 'blue',
  primaryShade: { light: 6, dark: 8 },
  defaultRadius: 'md',
  cursorType: 'pointer',
  fontFamily: 'var(--font-sans)',
  fontFamilyMonospace: 'var(--font-mono)',
  headings: { fontFamily: 'var(--font-display)', fontWeight: '700' },
});

export function ThemeProvider({
  children,
  defaultTheme = ThemeEnum.Light,
  storageKey = 'ragflux-theme',
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ThemeEnum>(() => {
    const stored = localStorage.getItem(storageKey);
    return stored === ThemeEnum.Light || stored === ThemeEnum.Dark ? stored : defaultTheme;
  });

  const setTheme = useCallback(
    (nextTheme: ThemeEnum, persist = true) => {
      if (persist) localStorage.setItem(storageKey, nextTheme);
      setThemeState(nextTheme);
    },
    [storageKey],
  );

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.remove(ThemeEnum.Light, ThemeEnum.Dark);
    root.classList.add(theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      <MantineProvider theme={mantineTheme} forceColorScheme={theme}>
        {children}
      </MantineProvider>
    </ThemeContext.Provider>
  );
}

//#endregion

//#region hooks

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme 必须在 ThemeProvider 内使用');

  return context;
}

export function useIsDarkTheme() {
  const { theme } = useTheme();
  return theme === ThemeEnum.Dark;
}

//#endregion

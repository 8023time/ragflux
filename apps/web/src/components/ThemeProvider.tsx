import {
  createTheme,
  defaultVariantColorsResolver,
  MantineProvider,
  type CSSVariablesResolver,
  type MantineColorsTuple,
} from '@mantine/core';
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

const ink: MantineColorsTuple = [
  '#fafafa',
  '#f5f5f5',
  '#e5e5e5',
  '#d4d4d4',
  '#a3a3a3',
  '#737373',
  '#525252',
  '#404040',
  '#262626',
  '#171717',
];

const inkCssVariables: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    '--mantine-color-ink-filled': 'var(--mantine-color-ink-9)',
    '--mantine-color-ink-filled-hover': 'var(--mantine-color-ink-8)',
    '--mantine-color-ink-outline': 'var(--mantine-color-ink-9)',
    '--mantine-color-anchor': 'var(--mantine-color-ink-9)',
  },
  dark: {
    '--mantine-color-ink-filled': 'var(--mantine-color-ink-0)',
    '--mantine-color-ink-filled-hover': 'var(--mantine-color-ink-1)',
    '--mantine-color-ink-outline': 'var(--mantine-color-ink-0)',
  },
});

const mantineTheme = createTheme({
  primaryColor: 'ink',
  primaryShade: { light: 6, dark: 8 },
  defaultRadius: 'md',
  variantColorResolver: (input) => {
    const resolved = defaultVariantColorsResolver(input);
    const primary = input.color === undefined || input.color === 'ink' || input.color === input.theme.primaryColor;
    if (input.variant === 'filled' && primary) {
      return {
        ...resolved,
        color: 'light-dark(var(--mantine-color-white), var(--mantine-color-black))',
      };
    }
    return resolved;
  },
  cursorType: 'pointer',
  fontFamily: 'var(--font-sans)',
  fontFamilyMonospace: 'var(--font-mono)',
  headings: { fontFamily: 'var(--font-display)', fontWeight: '700' },
  colors: { ink },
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
      <MantineProvider theme={mantineTheme} forceColorScheme={theme} cssVariablesResolver={inkCssVariables}>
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

import { Moon, Sun } from 'lucide-react';
import { useTheme, useIsDarkTheme } from '@/components/ThemeProvider';
import { ThemeEnum } from '@/constants/common';

const iconButtonClass =
  'inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--muted-foreground)] outline-none transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)]';

export function ThemeButton() {
  const { setTheme } = useTheme();
  const isDark = useIsDarkTheme();

  return (
    <button
      type="button"
      className={iconButtonClass}
      aria-label="切换主题"
      onClick={() => setTheme(isDark ? ThemeEnum.Light : ThemeEnum.Dark)}
    >
      {isDark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}

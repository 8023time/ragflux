import { Image } from '@mantine/core';
import { UserRound } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import logo from '@/assets/img/logo.svg';
import { GithubIcon } from '@/components/icon';
import { ThemeButton } from '@/components/ThemeButton';
import { appConfig } from '@/configs/global-info';
import { cn } from '@/utils/class-name';
import { routePaths } from '@/routes';

export function Header({ className }: { className?: string }) {
  const NAV = [
    {
      key: routePaths.chat,
      label: '对话',
      active: (pathname: string) => pathname.startsWith(routePaths.chat),
    },
    {
      key: routePaths.datasets,
      label: '知识库',
      active: (pathname: string) =>
        pathname.startsWith(routePaths.datasets) || pathname.startsWith(routePaths.documents),
    },
  ] as const;
  const { pathname } = useLocation();

  return (
    <header className={cn('grid grid-cols-[1fr_auto_1fr] items-center', className)}>
      <Link
        to={routePaths.chat}
        aria-label="返回首页"
        className="flex w-fit items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
      >
        <Image src={logo} alt="" w={28} h={28} />
        <span className="text-[15px] font-semibold tracking-tight">{appConfig.appName}</span>
      </Link>

      <nav
        aria-label="主导航"
        className="flex items-center gap-0.5 rounded-full border border-[var(--mantine-color-default-border)] bg-[var(--secondary)] p-1"
      >
        {NAV.map((item) => {
          const active = item.active(pathname);
          return (
            <Link
              key={item.key}
              to={item.key}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'rounded-full px-3 py-1.5 text-sm transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                active
                  ? 'bg-[var(--mantine-color-body)] font-medium text-[var(--foreground)]'
                  : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center justify-end gap-3">
        <div className="flex items-center gap-0.5">
          <a
            href={appConfig.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-[var(--muted-foreground)] outline-none transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <GithubIcon className="size-4" />
          </a>
          <ThemeButton />
        </div>
        <Link
          to={routePaths.userSetting}
          aria-label="用户设置"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--secondary)] text-[var(--muted-foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        >
          <UserRound size={16} />
        </Link>
      </div>
    </header>
  );
}

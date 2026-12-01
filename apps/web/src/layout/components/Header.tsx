import { Image } from '@mantine/core';
import { Link, useLocation } from 'react-router';
import logo from '@/assets/svg/logo.svg';
import { GithubIcon } from '@/components/icon';
import { ThemeButton } from '@/components/ThemeButton';
import { appConfig } from '@/configs/global-info';
import { cn } from '@/utils/class-name';
import { routePaths } from '@/routes';
import { RagFluxAvatar } from '@/components/RagFluxAvatar';

export function Header({ className }: { className?: string }) {
  const NAV = [
    {
      key: routePaths.Chat,
      label: '对话',
      active: (pathname: string) => pathname.startsWith(routePaths.Chat),
    },
    {
      key: routePaths.Datasets,
      label: '知识库',
      active: (pathname: string) => [routePaths.Datasets, routePaths.Dataset].some((path) => pathname.startsWith(path)),
    },
    {
      key: routePaths.UserSetting,
      label: '用户设置',
      active: (pathname: string) => pathname.startsWith(routePaths.UserSetting),
    },
  ] as const;
  const { pathname } = useLocation();

  return (
    <header className={cn('grid grid-cols-[1fr_auto_1fr] items-center', className)}>
      <Link
        to={routePaths.Chat}
        aria-label="返回首页"
        className="flex w-fit items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Image src={logo} alt="" w={28} h={28} />
        <span className="text-[15px] font-semibold tracking-tight">{appConfig.appName}</span>
      </Link>

      <nav
        aria-label="主导航"
        className="flex items-center gap-0.5 rounded-full border border-(--mantine-color-default-border) bg-secondary p-1"
      >
        {NAV.map((item) => {
          const active = item.active(pathname);
          return (
            <Link
              key={item.key}
              to={item.key}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'rounded-full px-3 py-1.5 text-sm transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active
                  ? 'bg-(--segment-active) font-medium text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center justify-end gap-6">
        <div className="flex items-center gap-0.5">
          <a
            href={appConfig.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <GithubIcon className="size-4" />
          </a>
          <ThemeButton />
        </div>
        <Link to={routePaths.UserSetting} aria-label="用户设置">
          <RagFluxAvatar />
        </Link>
      </div>
    </header>
  );
}

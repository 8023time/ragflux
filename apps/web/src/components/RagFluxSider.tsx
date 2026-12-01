import { NavLink, ScrollArea, Stack } from '@mantine/core';
import { Link, useLocation } from 'react-router';
import { cn } from '@/utils/class-name';

interface MenuItem {
  to: string;
  label: string;
  icon?: React.ReactNode;
}

interface RagFluxSiderProps {
  menuItems: MenuItem[];
  listClassName?: string;
  ariaLabel?: string;
}

export function RagFluxSider({ menuItems, listClassName, ariaLabel = '用户设置' }: RagFluxSiderProps) {
  const { pathname } = useLocation();

  return (
    <ScrollArea className="min-h-0 flex-1" type="auto">
      <Stack
        component="nav"
        aria-label={ariaLabel}
        className={cn('items-center gap-2 px-2 md:items-stretch md:gap-5 md:px-6', listClassName)}
      >
        {menuItems.map((item) => {
          const active = pathname === item.to;
          return (
            <NavLink
              key={item.to}
              component={Link}
              to={item.to}
              label={item.label}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              active={active}
              variant="subtle"
              noWrap
              leftSection={item.icon}
              classNames={{
                root: cn(
                  'h-10 w-full items-center justify-center gap-2.5 rounded-lg px-3 text-base transition-colors',
                  'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  'max-md:size-10 max-md:px-0 md:justify-start',
                  active
                    ? 'bg-(--sidebar-item-active) text-(--sidebar-item-active-foreground) hover:bg-(--sidebar-item-active)'
                    : 'text-muted-foreground hover:bg-(--sidebar-item-hover) hover:text-(--sidebar-item-hover-foreground)',
                ),
                body: 'hidden min-w-0 md:block',
                label: 'truncate text-base',
                section: 'm-0',
              }}
            />
          );
        })}
      </Stack>
    </ScrollArea>
  );
}

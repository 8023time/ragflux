import { useLocation, Link } from 'react-router';
import { cn } from '@/utils/class-name';

interface MenuItem {
  to: string;
  label: string;
  icon?: React.ReactNode;
}

interface RagFluxSiderProps {
  menuItems: MenuItem[];
  listClassName?: string;
}

export function RagFluxSider({ menuItems, listClassName }: RagFluxSiderProps) {
  const { pathname } = useLocation();

  return (
    <nav aria-label="用户设置" className="min-h-0 flex-1 overflow-y-auto">
      <ul className={cn('flex flex-col items-center gap-2 px-2 md:items-stretch md:gap-5 md:px-6', listClassName)}>
        {menuItems.map((item) => {
          const active = pathname === item.to;

          return (
            <li key={item.to} className="w-full">
              <Link
                to={item.to}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-10 w-full items-center justify-center gap-2.5 rounded-lg px-3 text-base transition-colors',
                  'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  'max-md:size-10 max-md:px-0 md:justify-start',
                  active
                    ? 'bg-(--sidebar-item-active) text-(--sidebar-item-active-foreground) hover:bg-(--sidebar-item-active)'
                    : 'text-muted-foreground hover:bg-(--sidebar-item-hover) hover:text-(--sidebar-item-hover-foreground)',
                )}
              >
                {item.icon}
                <span className="hidden truncate md:inline">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

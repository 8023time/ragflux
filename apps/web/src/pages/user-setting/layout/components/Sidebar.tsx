import { Button } from '@mantine/core';
import { Boxes, LogOut, SlidersHorizontal, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ConfirmModal } from '@/components/ConfirmModal';
import { useLogout } from '@/hooks/use-login-request';
import { useUserInfoStore } from '@/stores/user-info-store';
import { cn } from '@/utils/class-name';
import { routePaths } from '@/routes';

const menuItems = [
  { icon: <SlidersHorizontal className="size-4 shrink-0" />, label: '通用', key: routePaths.userSettingGeneral },
  { icon: <Boxes className="size-4 shrink-0" />, label: '模型', key: routePaths.userSettingModels },
] as const;

export function Sidebar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { logout } = useLogout();
  const user = useUserInfoStore((state) => state.user);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const accountLabel = user?.email || user?.nickname || '当前账号';

  return (
    <aside className="flex h-full min-h-0 flex-col overflow-hidden pt-2">
      <div className="flex items-center justify-center gap-2.5 px-2 md:justify-start md:px-6">
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-foreground">
          <UserRound className="size-4 shrink-0" />
        </span>
        <p className="hidden min-w-0 truncate text-sm text-foreground md:block">{accountLabel}</p>
      </div>

      <nav aria-label="用户设置" className="mt-4 min-h-0 flex-1 overflow-y-auto py-1">
        <ul className="flex flex-col items-center gap-2 px-2 md:items-stretch md:gap-5 md:px-6">
          {menuItems.map((item) => {
            const active = pathname === item.key;

            return (
              <li key={item.key} className="w-full">
                <Link
                  to={item.key}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-10 w-full items-center justify-center gap-2.5 rounded-md px-3 text-base text-muted-foreground transition-colors',
                    'hover:bg-accent hover:text-foreground',
                    'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    'max-md:size-10 max-md:px-0 md:justify-start',
                    active && 'bg-accent text-foreground',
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

      <div className="mt-auto p-2 md:p-6">
        <Button variant="default" color="gray" fullWidth aria-label="退出登录" onClick={() => setLogoutOpen(true)}>
          <LogOut className="size-4 md:hidden" />
          <span className="hidden md:inline">退出登录</span>
        </Button>
      </div>

      <ConfirmModal
        open={logoutOpen}
        title="退出登录"
        message="确定要退出当前账号吗？未发送的内容不会保存。"
        confirmText="退出"
        danger
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false);
          logout().then(
            () => navigate(routePaths.login),
            () => undefined,
          );
        }}
      />
    </aside>
  );
}

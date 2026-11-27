import { Button } from '@mantine/core';
import { Boxes, LogOut, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ConfirmModal } from '@/components/ConfirmModal';
import { useLogout } from '@/hooks/use-login-request';
import { useUserInfoStore } from '@/stores/user-info-store';
import { routePaths } from '@/routes';
import { RagFluxAvatar } from '@/components/RagFluxAvatar';
import { RagFluxSider } from '@/components/RagFluxSider';

const menuItems = [
  { icon: <SlidersHorizontal className="size-4 shrink-0" />, label: '通用', to: routePaths.UserSettingGeneral },
  { icon: <Boxes className="size-4 shrink-0" />, label: '模型', to: routePaths.UserSettingModels },
];
export function Sidebar() {
  const navigate = useNavigate();
  const { logout } = useLogout();
  const user = useUserInfoStore((state) => state.user);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const accountLabel = user?.email || user?.nickname || '当前账号';

  return (
    <aside className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-(--mantine-color-default-border) bg-(--mantine-color-body)">
      <div className="flex items-center justify-center gap-2.5 px-2 py-3 md:justify-start md:px-4 md:py-4">
        <RagFluxAvatar size="md" />
        <p className="hidden min-w-0 truncate text-sm text-foreground md:block">{accountLabel}</p>
      </div>

      <RagFluxSider menuItems={menuItems} listClassName="md:gap-1 md:px-3" />

      <div className="mt-auto p-2 md:p-4">
        <Button variant="default" color="gray" fullWidth aria-label="退出登录" onClick={() => setLogoutOpen(true)}>
          <LogOut className="size-4 shrink-0" />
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
            () => navigate(routePaths.Login),
            () => undefined,
          );
        }}
      />
    </aside>
  );
}

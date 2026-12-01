import { Box, Button, Group, Paper, Stack, Text } from '@mantine/core';
import { Boxes, LogOut, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ConfirmModal } from '@/components/ConfirmModal';
import { RagFluxAvatar } from '@/components/RagFluxAvatar';
import { RagFluxSider } from '@/components/RagFluxSider';
import { useLogout } from '@/hooks/use-login-request';
import { routePaths } from '@/routes';
import { useUserInfoStore } from '@/stores/user-info-store';

const menuItems = [
  { icon: <UserRound size={16} />, label: '基本信息', to: routePaths.UserSettingProfile },
  { icon: <Boxes size={16} />, label: '模型管理', to: routePaths.UserSettingModels },
];

export function Sidebar() {
  const navigate = useNavigate();
  const { logout } = useLogout();
  const user = useUserInfoStore((state) => state.user);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const accountLabel = user?.email || user?.nickname || '当前账号';

  return (
    <Paper
      component="aside"
      withBorder
      h="100%"
      w={{ base: 64, md: 280 }}
      miw={{ base: 64, md: 280 }}
      style={{ flexShrink: 0, overflow: 'hidden' }}
    >
      <Stack h="100%" gap={0}>
        <Group
          className="justify-center md:justify-start"
          wrap="nowrap"
          gap="sm"
          px={{ base: 'xs', md: 'md' }}
          py={{ base: 'sm', md: 'md' }}
        >
          <RagFluxAvatar size="md" />
          <Text visibleFrom="md" size="sm" truncate="end" style={{ minWidth: 0 }}>
            {accountLabel}
          </Text>
        </Group>

        <RagFluxSider menuItems={menuItems} listClassName="md:gap-3 md:px-5" />

        <Box px={{ base: 'xs', md: 'md' }} py={{ base: 'xs', md: 'md' }}>
          <Button
            variant="default"
            color="gray"
            fullWidth
            aria-label="退出登录"
            leftSection={<LogOut size={16} />}
            justify="center"
            classNames={{ section: 'max-md:me-0' }}
            onClick={() => setLogoutOpen(true)}
          >
            <Text visibleFrom="md" component="span" size="sm">
              退出登录
            </Text>
          </Button>
        </Box>
      </Stack>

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
    </Paper>
  );
}

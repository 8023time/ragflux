import { Paper, ScrollArea, Stack, Text, Title, Divider, Box } from '@mantine/core';
import { PageContainer } from '@/layout/components/PageContainer';
import { useUserInfoStore } from '@/stores/user-info-store';
import { HeaderCard } from '@/components/header-card';

export default function GeneralSettingsPage() {
  const user = useUserInfoStore((state) => state.user);

  return (
    <PageContainer>
      <ScrollArea h="100%">
        <Stack maw={800} mx="auto" p={{ base: 'lg', md: 32 }} gap={32}>
          <HeaderCard title="账号信息" description="当前账号的基本资料" />

          <Paper withBorder radius="md" p={{ base: 'lg', md: 'xl' }}>
            <Stack gap="lg">
              <Stack gap={6}>
                <Text size="sm" c="dimmed">
                  昵称
                </Text>
                <Text size="sm" fw={500}>
                  {user?.nickname || '未设置'}
                </Text>
              </Stack>

              <Divider />

              <Stack gap={6}>
                <Text size="sm" c="dimmed">
                  邮箱
                </Text>
                <Text size="sm" fw={500}>
                  {user?.email || '未获取到邮箱'}
                </Text>
              </Stack>
            </Stack>
          </Paper>
        </Stack>
      </ScrollArea>
    </PageContainer>
  );
}

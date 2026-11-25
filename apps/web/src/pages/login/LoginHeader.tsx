import { Anchor, Group } from '@mantine/core';
import { Link } from 'react-router';
import { ThemeButton } from '@/components/ThemeButton';
import { appConfig } from '@/configs/global-info';
import { routePaths } from '@/routes';

export default function LoginHeader() {
  return (
    <Group justify="space-between" px="xl" h={64} pos="absolute" top={0} left={0} right={0}>
      <Anchor
        component={Link}
        to={routePaths.root}
        fw={600}
        size="lg"
        c="inherit"
        aria-label={`返回 ${appConfig.appName} 首页`}
      >
        {appConfig.appName}
      </Anchor>
      <ThemeButton />
    </Group>
  );
}

import { EmptyState, Button, Image, Stack } from '@mantine/core';
import { Link } from 'react-router';
import { routePaths } from '@/routes';
import NotFound_Png from '@/assets/img/404.png';

export default function NotFoundPage() {
  return (
    <Stack align="center" justify="center" mih="100vh" px="md">
      <EmptyState>
        <EmptyState.Indicator>
          <Image src={NotFound_Png} alt="页面未找到插画" fit="contain" h={200} w="auto" />
        </EmptyState.Indicator>
        <EmptyState.Title>404</EmptyState.Title>
        <EmptyState.Description>
          你要找的地址不存在，可能已经被移动或暂时不可用。回到首页，我们继续探索。
        </EmptyState.Description>
        <EmptyState.Actions>
          <Button variant="default" component={Link} to={routePaths.Root}>
            返回首页
          </Button>
        </EmptyState.Actions>
      </EmptyState>
    </Stack>
  );
}

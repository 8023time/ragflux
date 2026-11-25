import { Button, Center, Image, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router';
import emoji from '@/assets/img/emoji.png';
import { routePaths } from '@/routes';

export default function NotFoundPage() {
  return (
    <Center h="100vh" px="md">
      <Stack align="center" maw={520} gap="sm">
        <Image src={emoji} alt="" w={96} h={96} />
        <Title order={1}>404</Title>
        <Title order={3}>这页暂时走丢了</Title>
        <Text c="dimmed" size="sm" ta="center">
          你要找的地址不存在，可能已经被移动或暂时不可用。回到首页，我们继续探索。
        </Text>
        <Button component={Link} to={routePaths.root} mt="md">
          返回首页
        </Button>
      </Stack>
    </Center>
  );
}

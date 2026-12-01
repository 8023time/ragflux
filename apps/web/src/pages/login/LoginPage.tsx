import { Center, Flex, Stack, Text } from '@mantine/core';
import { LoginContent } from './LoginContent';
import { LoginHeader } from './LoginHeader';

export default function LoginPage() {
  return (
    <Flex direction="column" h="100%" mih="100dvh" pos="relative">
      <LoginHeader />
      <Center flex={1} px="md">
        <Stack w="100%" maw={350} gap="lg">
          <LoginContent />
          <Text c="dimmed" size="xs" ta="center">
            未注册用户，验证邮箱后将自动创建账号
          </Text>
        </Stack>
      </Center>
    </Flex>
  );
}

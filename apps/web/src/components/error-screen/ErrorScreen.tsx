import { Button, Center, Group, Image, Stack, Text, Title } from '@mantine/core';
import { Component, type ReactNode } from 'react';
import errorImage from '@/assets/img/error.png';
import { Link } from 'react-router';
import { routePaths } from '@/routes';

export interface ErrorScreenProps {
  title: string;
  description: string;
  extra?: string;
  primary: { to: string; label: string };
  secondary?: { label: string; onClick: () => void };
}

export function ErrorScreen({ title, description, extra, primary, secondary }: ErrorScreenProps) {
  return (
    <Center h="100vh" px="md">
      <Stack align="center" maw={480} gap="sm">
        <Image src={errorImage} alt="" w={160} h={160} fit="contain" />
        <Title order={3}>{title}</Title>
        <Text c="dimmed" size="sm" ta="center">
          {description}
        </Text>
        {extra ? (
          <Text c="dimmed" size="xs">
            编号 {extra}
          </Text>
        ) : null}
        <Group mt="md">
          {secondary ? (
            <Button variant="default" onClick={secondary.onClick}>
              {secondary.label}
            </Button>
          ) : null}
          <Button component={Link} to={primary.to}>
            {primary.label}
          </Button>
        </Group>
      </Stack>
    </Center>
  );
}

interface State {
  error: Error | null;
}

export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override render() {
    if (this.state.error) {
      return (
        <ErrorScreen
          title="页面没有加载出来"
          description="再试一次。如果还是不行，回到首页。"
          primary={{ to: routePaths.root, label: '返回首页' }}
          secondary={{
            label: '重新加载',
            onClick: () => this.setState({ error: null }),
          }}
        />
      );
    }
    return this.props.children;
  }
}

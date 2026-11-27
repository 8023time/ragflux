import { Button, Image, Stack, Text, EmptyState } from '@mantine/core';
import Error_Png from '@/assets/img/加载失败.png';
import { Link } from 'react-router';

export interface ErrorScreenProps {
  title: string;
  description: string;
  extra?: string;
  primary: { label: string; to: string };
  secondary?: { label: string; onClick: () => void };
}

export function ErrorScreen({ title, description, extra, primary, secondary }: ErrorScreenProps) {
  return (
    <Stack align="center" justify="center" mih="100vh" px="md">
      <EmptyState>
        <EmptyState.Indicator>
          <Image src={Error_Png} alt={title} fit="contain" h={200} w="auto" />
        </EmptyState.Indicator>
        <EmptyState.Title>{title}</EmptyState.Title>
        <EmptyState.Description>
          {description}
          {extra && (
            <Text c="dimmed" size="xs">
              编号 {extra}
            </Text>
          )}
        </EmptyState.Description>
        <EmptyState.Actions>
          <Button variant="default" component={Link} to={primary.to}>
            {primary.label || '返回首页'}
          </Button>
          {secondary && (
            <Button variant="default" onClick={secondary.onClick}>
              {secondary.label || '重新加载'}
            </Button>
          )}
        </EmptyState.Actions>
      </EmptyState>
    </Stack>
  );
}

import { EmptyState, Image, Center, Loader, Text } from '@mantine/core';
import FailedState_Png from '@/assets/img/加载失败.png';
import EmptyState_Png from '@/assets/img/页面内容为空.png';

interface RagFluxFailedStateProps {
  className?: string;
  description?: string;
}

interface RagFluxEmptyStateProps {
  className?: string;
  description?: string;
}

export interface RagFluxLoadingStateProps {
  className?: string;
  label?: string;
}

export function RagFluxFailedState({ className, description = '数据加载失败' }: RagFluxFailedStateProps) {
  return (
    <Center className={className} w="100%" h="100%">
      <EmptyState>
        <EmptyState.Indicator>
          <Image src={FailedState_Png} alt="加载失败插画" fit="contain" h={200} w="auto" />
        </EmptyState.Indicator>
        <EmptyState.Description>{description}</EmptyState.Description>
      </EmptyState>
    </Center>
  );
}

export function RagFluxEmptyState({ className, description = '暂无数据' }: RagFluxEmptyStateProps) {
  return (
    <Center className={className} w="100%" h="100%">
      <EmptyState>
        <EmptyState.Indicator>
          <Image src={EmptyState_Png} alt="页面内容为空插画" fit="contain" h={200} w="auto" />
        </EmptyState.Indicator>
        <EmptyState.Description>{description}</EmptyState.Description>
      </EmptyState>
    </Center>
  );
}

export function RagFluxLoadingState({ label = '加载中 . . .', className }: RagFluxLoadingStateProps) {
  return (
    <Center className={className} w="100%" h="100%" role="status">
      <Loader size="sm" />
      <Text c="dimmed" ml="xs">
        {label}
      </Text>
    </Center>
  );
}

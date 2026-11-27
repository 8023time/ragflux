import { EmptyState, Image } from '@mantine/core';
import EmptyState_Png from '@/assets/img/页面内容为空.png';

interface RagFluxEmptyStateProps {
  className?: string;
  description?: string;
}

export function RagFluxEmptyState({ className, description = '暂无数据' }: RagFluxEmptyStateProps) {
  return (
    <EmptyState className={className}>
      <EmptyState.Indicator>
        <Image src={EmptyState_Png} alt="页面内容为空插画" fit="contain" h={200} w="auto" />
      </EmptyState.Indicator>
      <EmptyState.Description>{description}</EmptyState.Description>
    </EmptyState>
  );
}

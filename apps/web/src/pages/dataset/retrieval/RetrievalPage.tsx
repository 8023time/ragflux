import { Flex } from '@mantine/core';
import { HeaderCard } from '@/components/header-card';
import { RetrievalTest } from './RetrievalTest';

export default function RetrievalPage() {
  return (
    <Flex direction="column" flex={1} h="100%" mih={0} px="lg" pt="lg">
      <HeaderCard className="shrink-0" title="检索测试" description="只召回已启用的文档分块，不调用大模型。" />
      <RetrievalTest />
    </Flex>
  );
}

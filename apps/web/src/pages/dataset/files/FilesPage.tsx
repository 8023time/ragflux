import { Flex } from '@mantine/core';
import { HeaderCard } from '@/components/header-card';
import { FilesList } from './FilesList';

export default function FilesPage() {
  return (
    <Flex direction="column" flex={1} h="100%" mih={0} px="lg" pt="lg">
      <HeaderCard className="shrink-0" title="文件列表" description="解析成功后才能问答哦。" />
      <FilesList />
    </Flex>
  );
}

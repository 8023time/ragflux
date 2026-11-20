import { Flex } from '@mantine/core';
import { PageContainer } from '@/layout/components/PageContainer';
import { DocumentHeader } from '@/pages/document/DocumentHeader';
import { DocumentList } from '@/pages/document/DocumentList';

export default function DocumentPage() {
  return (
    <PageContainer>
      <Flex direction="column" h="100%">
        <DocumentHeader />
        <DocumentList />
      </Flex>
    </PageContainer>
  );
}

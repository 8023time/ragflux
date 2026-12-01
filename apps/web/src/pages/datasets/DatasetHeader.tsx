import { useState } from 'react';
import { Button, Group, Text, Title } from '@mantine/core';
import { Plus } from 'lucide-react';
import { DatasetEditor } from './DatasetEditor';
import { useDatasetsList } from './hooks/use-datasetsList';

export function DatasetHeader() {
  const [editorOpen, setEditorOpen] = useState(false);
  const { setPage } = useDatasetsList();

  return (
    <>
      <Group justify="space-between" mb="lg">
        <div>
          <Title order={3}>知识库</Title>
          <Text c="dimmed" size="sm">
            上传文档构建知识库，基于向量检索智能问答
          </Text>
        </div>
        <Button leftSection={<Plus size={16} />} onClick={() => setEditorOpen(true)}>
          新建知识库
        </Button>
      </Group>

      {editorOpen && (
        <DatasetEditor
          editing={null}
          onClose={() => setEditorOpen(false)}
          onSaved={() => {
            setEditorOpen(false);
            setPage(1);
          }}
        />
      )}
    </>
  );
}

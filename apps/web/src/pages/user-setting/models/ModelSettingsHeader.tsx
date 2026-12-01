import { useState } from 'react';
import { Alert, Button, Group, SegmentedControl, Stack, Text } from '@mantine/core';
import { ModelEditorModal } from './ModelEditorModal';
import { ModelTab, useModelTabsContext } from './contexts/model-tabs-context';

const tabs: Array<{ label: string; value: ModelTab }> = [
  { label: '对话模型', value: ModelTab.Chat },
  { label: '嵌入模型', value: ModelTab.Embedding },
  { label: '视觉模型', value: ModelTab.Vision },
];

const copy: Record<ModelTab, { hint: string; label: string; placeholder: string }> = {
  [ModelTab.Chat]: {
    hint: '用于知识问答和文本生成，默认使用最近添加的模型。',
    label: '对话',
    placeholder: '例如 gpt-4o',
  },
  [ModelTab.Embedding]: {
    hint: '用于文本向量化，创建知识库时绑定，绑定后不可更换。',
    label: '嵌入',
    placeholder: '例如 BAAI/bge-m3',
  },
  [ModelTab.Vision]: {
    hint: '用于识别和理解文档中的图片，属于可选配置。',
    label: '视觉',
    placeholder: '例如 google/gemma',
  },
};

function isModelTab(value: string): value is ModelTab {
  return Object.values(ModelTab).includes(value as ModelTab);
}

export function ModelSettingsHeader() {
  const { activeTab, setActiveTab } = useModelTabsContext();
  const [creating, setCreating] = useState(false);

  const current = copy[activeTab];

  const handleTabChange = (value: string) => {
    if (!isModelTab(value) || value === activeTab) return;

    setActiveTab(value);
    setCreating(false);
  };

  return (
    <Stack gap="md" p={{ base: 'md', md: 'lg' }} className="shrink-0">
      <Group justify="space-between" align="center" wrap="wrap">
        <SegmentedControl
          size="md"
          radius="md"
          value={activeTab}
          onChange={handleTabChange}
          data={tabs}
          aria-label="模型类型"
        />

        <Button size="sm" radius="md" onClick={() => setCreating(true)}>
          添加模型
        </Button>
      </Group>

      <Alert color="blue" variant="light" radius="md" p="sm">
        <Text size="sm" c="dimmed" lh={1.5}>
          {current.hint}
        </Text>
      </Alert>

      {creating && (
        <ModelEditorModal
          kind={activeTab}
          editing={null}
          label={current.label}
          placeholder={current.placeholder}
          onClose={() => setCreating(false)}
        />
      )}
    </Stack>
  );
}

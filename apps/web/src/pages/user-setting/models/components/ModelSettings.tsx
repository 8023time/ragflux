import type { ModelView } from '@ragflux/shared/model';
import {
  ActionIcon,
  Button,
  Group,
  LoadingOverlay,
  Modal,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { Trash2 } from 'lucide-react';
import { ConfirmModal } from '@/components/ConfirmModal';
import { showRequestError } from '@/utils/request';
import type { ModelKind, ModelSettingsProps } from '@/pages/user-setting/models/use-model-settings';
export function ModelSettings({
  embedModels,
  visionModels,
  loading,
  modelOpen,
  setModelOpen,
  modelKind,
  form,
  tested,
  testing,
  modelSaving,
  pendingDelete,
  setPendingDelete,
  openModel,
  testModel,
  saveModel,
  removeModel,
}: ModelSettingsProps) {
  const panels: Array<{
    kind: ModelKind;
    title: string;
    hint: string;
    empty: string;
    models: ModelView[];
  }> = [
    {
      kind: 'embed',
      title: '嵌入模型',
      hint: '登记后绑定到知识库。',
      empty: '还没有自定义嵌入模型。新建知识库会使用服务端默认模型。',
      models: embedModels,
    },
    {
      kind: 'vision',
      title: '视觉模型',
      hint: '用于识别文档中的图片，生成文字描述后参与检索；可随时更换。',
      empty: '还没有视觉模型。',
      models: visionModels,
    },
  ];

  return (
    <ScrollArea h="100%">
      <div className="relative mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 md:p-8">
        <LoadingOverlay visible={loading} />
        <header>
          <Title order={3}>模型</Title>
          <Text c="dimmed" size="sm" mt={4}>
            管理知识库使用的嵌入模型与视觉模型
          </Text>
        </header>
        {panels.map((panel) => (
          <section
            key={panel.kind}
            className="overflow-hidden rounded-xl border border-(--mantine-color-default-border)"
          >
            <div className="flex flex-col gap-3 border-b border-(--mantine-color-default-border) p-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <Text fw={600} size="sm">
                  {panel.title}
                </Text>
                <Text size="xs" c="dimmed" mt={4} maw={520} lh={1.6}>
                  {panel.hint}
                </Text>
              </div>
              <Button variant="default" size="sm" className="shrink-0" onClick={() => openModel(panel.kind)}>
                添加模型
              </Button>
            </div>
            {panel.models.length === 0 ? (
              <Text size="sm" c="dimmed" px="md" py="lg" ta="center">
                {panel.empty}
              </Text>
            ) : (
              <ul className="flex flex-col py-2">
                {panel.models.map((model) => (
                  <li key={model.id} className="flex items-center justify-between gap-3 px-3 py-1">
                    <Text size="sm" className="min-w-0 flex-1 truncate">
                      {model.name}
                    </Text>
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      size="lg"
                      aria-label={`删除${model.name}`}
                      onClick={() =>
                        setPendingDelete({
                          title: panel.kind === 'vision' ? '删除视觉模型' : '删除嵌入模型',
                          message: `确定删除「${model.name}」吗？此操作不可恢复。`,
                          run: () => removeModel(panel.kind, model.id),
                        })
                      }
                    >
                      <Trash2 size={16} />
                    </ActionIcon>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <Modal
        opened={modelOpen}
        onClose={() => setModelOpen(false)}
        title={modelKind === 'vision' ? '添加视觉模型' : '添加嵌入模型'}
        centered
      >
        <form
          onSubmit={(event) => {
            saveModel(event);
          }}
        >
          <Stack gap="md">
            <TextInput id="model-name" label="名称" placeholder="展示名" {...form.getInputProps('name')} />
            <TextInput
              id="model-id"
              label="模型 ID"
              placeholder={modelKind === 'vision' ? '例如 google/gemma' : '例如 BAAI/bge-m3'}
              {...form.getInputProps('modelId')}
            />
            <TextInput
              id="model-url"
              label="接口前缀"
              placeholder="例如 https://api.example.com/v1"
              {...form.getInputProps('apiUrl')}
            />
            <TextInput
              id="model-key"
              label="API Key"
              type="password"
              placeholder="sk-…"
              {...form.getInputProps('apiKey')}
            />
            <Group justify="space-between" align="center" wrap="wrap" mt="xs">
              <Text size="xs" c="dimmed">
                {tested ? '连接测试已通过，可以保存' : '保存前需要先测试连通性'}
              </Text>
              <Group gap="xs">
                <Button type="button" variant="default" size="sm" disabled={testing} onClick={() => testModel()}>
                  {testing ? '测试中...' : '测试连通性'}
                </Button>
                <Button type="submit" size="sm" disabled={!tested || modelSaving}>
                  {modelSaving ? '保存中...' : '保存'}
                </Button>
              </Group>
            </Group>
          </Stack>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title={pendingDelete?.title ?? ''}
        message={pendingDelete?.message ?? ''}
        confirmText="删除"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          const action = pendingDelete?.run;
          setPendingDelete(null);
          if (!action) return;
          action().catch((error) => showRequestError(error, '删除失败'));
        }}
      />
    </ScrollArea>
  );
}

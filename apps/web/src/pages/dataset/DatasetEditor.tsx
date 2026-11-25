import type { DatasetListItem, UpdateDatasetRequest } from '@ragflux/shared/dataset';
import type { DefaultModels } from '@ragflux/shared/model';
import { schemaResolver, useForm } from '@mantine/form';
import { Button, Modal, Select, SimpleGrid, Stack, Text, Textarea, TextInput } from '@mantine/core';
import { useState } from 'react';
import { useCreateDataset, useUpdateDataset } from '@/hooks/use-dataset-request';
import { useFetchDefaultModels, useFetchEmbedModels, useFetchVisionModels } from '@/hooks/use-model-request';
import message from '@/components/ui/message';
import { datasetFormSchema, type DatasetFormValues } from '@/pages/dataset/schemas';
import { CHUNK_STRATEGIES, strategyLabel } from '@/utils/format';

const emptyDatasetForm: DatasetFormValues = {
  name: '',
  description: '',
  chunkStrategy: 'general',
  embedModelId: null,
  visionModelId: null,
};

interface DatasetEditorProps {
  editing: DatasetListItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export function DatasetEditor({ editing, onClose, onSaved }: DatasetEditorProps) {
  const { createDataset } = useCreateDataset();
  const { updateDataset } = useUpdateDataset();
  const { data: embedResult } = useFetchEmbedModels();
  const { data: visionResult } = useFetchVisionModels();
  const { data: defaultResult } = useFetchDefaultModels();
  const embedModels = embedResult?.data ?? [];
  const visionModels = visionResult?.data ?? [];
  const defaultModels = defaultResult?.data ?? null;
  const form = useForm({
    mode: 'controlled',
    initialValues: editing ? editValues(editing) : emptyDatasetForm,
    validate: schemaResolver(datasetFormSchema, { sync: true }),
  });
  const [saving, setSaving] = useState(false);

  const saveDataset = form.onSubmit(async (value) => {
    const parsed = datasetFormSchema.parse(value);
    setSaving(true);
    try {
      const saved = await persistDataset();
      if (saved) onSaved();
    } finally {
      setSaving(false);
    }

    async function persistDataset() {
      if (editing) {
        const vision =
          parsed.visionModelId == null
            ? defaultVisionPatch(defaultModels, editing.visionModelId, editing.visionModel)
            : { visionModelId: parsed.visionModelId };
        if (!vision) {
          message.error('默认视觉模型不可用');
          return false;
        }
        await updateDataset({
          datasetId: editing.id,
          body: {
            name: parsed.name,
            description: parsed.description,
            ...vision,
            ...embedPatch(editing, parsed.embedModelId, defaultModels),
          },
        });
        return true;
      }
      const created = await createDataset({
        name: parsed.name,
        description: parsed.description,
        chunkStrategy: parsed.chunkStrategy,
      });
      if (!created.data) return false;
      const patch = customModelPatch(parsed.embedModelId, parsed.visionModelId);
      if (patch) await updateDataset({ datasetId: created.data.id, body: patch });
      return true;
    }
  });

  return (
    <Modal opened onClose={onClose} title={editing ? '编辑知识库' : '新建知识库'} centered size="lg">
      <form
        onSubmit={(event) => {
          saveDataset(event);
        }}
      >
        <Stack gap="md">
          <TextInput
            id="dataset-name"
            label="名称"
            maxLength={128}
            placeholder="例如：产品手册"
            {...form.getInputProps('name')}
          />
          <Textarea
            id="dataset-description"
            label="描述"
            minRows={3}
            placeholder="可选"
            {...form.getInputProps('description')}
          />
          <SimpleGrid cols={2}>
            {editing ? (
              <TextInput label="解析模板" disabled value={strategyLabel(editing.chunkStrategy)} />
            ) : (
              <Select
                label="解析模板"
                allowDeselect={false}
                data={CHUNK_STRATEGIES.map((item) => ({ value: item.value, label: item.label }))}
                value={form.values.chunkStrategy}
                error={form.errors.chunkStrategy}
                onChange={(value) => {
                  if (value) form.setFieldValue('chunkStrategy', value as DatasetFormValues['chunkStrategy']);
                }}
              />
            )}
            {editing && (editing.embedModelId || editing.embedModel) ? (
              <TextInput label="嵌入模型" disabled value={editing.embedModel || '默认模型'} />
            ) : (
              <Select
                label="嵌入模型"
                allowDeselect={false}
                data={[
                  { value: 'default', label: defaultLabel(defaultModels?.embed.modelId) },
                  ...embedModels.map((model) => ({ value: String(model.id), label: model.name })),
                ]}
                value={form.values.embedModelId == null ? 'default' : String(form.values.embedModelId)}
                error={form.errors.embedModelId}
                onChange={(value) => {
                  if (value == null) return;
                  form.setFieldValue('embedModelId', value === 'default' ? null : value);
                }}
              />
            )}
          </SimpleGrid>
          <Text size="xs" c="dimmed">
            {editing
              ? '解析模板与已绑定的嵌入模型创建后不可更换'
              : '知识库中的全部文档将使用所选解析模板。嵌入和视觉默认使用服务端模型，自定义模型在用户设置中添加。'}
          </Text>
          <Select
            label="视觉模型"
            description="仅用于识别图片内容，可随时更换"
            allowDeselect={false}
            data={[
              { value: 'default', label: defaultLabel(defaultModels?.vision.modelId) },
              { value: '0', label: '不使用' },
              ...visionModels.map((model) => ({ value: String(model.id), label: model.name })),
            ]}
            value={visionSelectValue(form.values.visionModelId)}
            error={form.errors.visionModelId}
            onChange={(value) => {
              if (value == null) return;
              form.setFieldValue('visionModelId', parseVisionSelect(value));
            }}
          />
          <Button type="submit" disabled={saving} fullWidth>
            {saving ? '保存中...' : '保存'}
          </Button>
        </Stack>
      </form>
    </Modal>
  );
}

function editValues(dataset: DatasetListItem): DatasetFormValues {
  return {
    name: dataset.name,
    description: dataset.description,
    chunkStrategy: knownStrategy(dataset.chunkStrategy),
    embedModelId: dataset.embedModelId,
    visionModelId: dataset.visionModelId ? dataset.visionModelId : dataset.visionModel ? null : '',
  };
}

function knownStrategy(value: string): DatasetFormValues['chunkStrategy'] {
  return CHUNK_STRATEGIES.some((item) => item.value === value)
    ? (value as DatasetFormValues['chunkStrategy'])
    : 'general';
}

function customModelPatch(embedModelId: string | null, visionModelId: string | null): UpdateDatasetRequest | null {
  const patch: UpdateDatasetRequest = {};
  if (embedModelId != null) patch.embedModelId = embedModelId;
  if (visionModelId != null) patch.visionModelId = visionModelId;
  return Object.keys(patch).length > 0 ? patch : null;
}

function defaultVisionPatch(
  defaults: DefaultModels | null,
  currentVisionModelId: string,
  currentVisionModel: string,
): Pick<UpdateDatasetRequest, 'visionModelId' | 'visionModel'> | null {
  const modelId = defaults?.vision.modelId || (currentVisionModelId === '' ? currentVisionModel : '');
  if (!modelId) return null;
  return { visionModelId: '', visionModel: modelId };
}

function embedPatch(
  editing: DatasetListItem,
  embedModelId: string | null,
  defaults: DefaultModels | null,
): UpdateDatasetRequest {
  if (editing.embedModelId || editing.embedModel) return {};
  if (embedModelId != null) return { embedModelId };
  if (!defaults) return {};
  return { embedModelId: null, embedModel: defaults.embed.modelId };
}

function defaultLabel(modelId: string | undefined) {
  return modelId ? `默认 · ${modelId}` : '默认模型';
}

function visionSelectValue(modelId: string | null) {
  if (modelId == null) return 'default';
  if (modelId === '') return '0';
  return modelId;
}

function parseVisionSelect(value: string): string | null {
  if (value === 'default') return null;
  if (value === '0') return '';
  return value;
}

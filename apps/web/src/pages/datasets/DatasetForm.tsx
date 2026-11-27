import type { DatasetDetail, UpdateDatasetRequest } from '@ragflux/shared/dataset';
import { schemaResolver, useForm } from '@mantine/form';
import { Button, Select, SimpleGrid, Stack, Textarea, TextInput } from '@mantine/core';
import { useState } from 'react';
import { InfoPopover } from '@/components/InfoPopover';
import { useCreateDataset, useUpdateDataset } from '@/hooks/use-dataset-request';
import { useFetchDefaultModels, useFetchEmbedModels, useFetchVisionModels } from '@/hooks/use-model-request';
import message from '@/components/ui/message';
import { datasetFormSchema, type DatasetFormValues } from '@/pages/datasets/schemas';
import { CHUNK_STRATEGIES, strategyLabel } from '@/utils/format';

const emptyDatasetForm: DatasetFormValues = {
  name: '',
  description: '',
  chunkStrategy: 'general',
  embedModelId: null,
  visionModelId: null,
};

interface DatasetFormProps {
  editing: DatasetDetail | null;
  onSaved: () => void;
}

export function DatasetForm({ editing, onSaved }: DatasetFormProps) {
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
    initialValues: editing
      ? {
          name: editing.name,
          description: editing.description,
          chunkStrategy: CHUNK_STRATEGIES.some((item) => item.value === editing.chunkStrategy)
            ? (editing.chunkStrategy as DatasetFormValues['chunkStrategy'])
            : 'general',
          embedModelId: editing.embedModelId,
          visionModelId: editing.visionModelId ? editing.visionModelId : editing.visionModel ? null : '',
        }
      : emptyDatasetForm,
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
        const defaultVisionModel =
          defaultModels?.vision.modelId || (editing.visionModelId === '' ? editing.visionModel : '');
        const vision =
          parsed.visionModelId == null
            ? defaultVisionModel
              ? { visionModelId: '', visionModel: defaultVisionModel }
              : null
            : { visionModelId: parsed.visionModelId };
        if (!vision) {
          message.error('默认视觉模型不可用');
          return false;
        }

        const embed: UpdateDatasetRequest = {};
        if (!editing.embedModelId && !editing.embedModel) {
          if (parsed.embedModelId != null) {
            embed.embedModelId = parsed.embedModelId;
          } else if (defaultModels) {
            embed.embedModelId = null;
            embed.embedModel = defaultModels.embed.modelId;
          }
        }

        await updateDataset({
          datasetId: editing.id,
          body: {
            name: parsed.name,
            description: parsed.description,
            ...vision,
            ...embed,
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
      const patch: UpdateDatasetRequest = {};
      if (parsed.embedModelId != null) patch.embedModelId = parsed.embedModelId;
      if (parsed.visionModelId != null) patch.visionModelId = parsed.visionModelId;
      if (Object.keys(patch).length > 0) {
        await updateDataset({ datasetId: created.data.id, body: patch });
      }
      return true;
    }
  });

  return (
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
          {editing && (editing.embedModelId || editing.embedModel) ? (
            <TextInput
              label={
                <span className="flex w-full items-center justify-between gap-2">
                  <span>嵌入模型</span>
                  <InfoPopover
                    ariaLabel="嵌入模型说明"
                    info="默认使用服务端模型；自定义模型可在用户设置中添加。知识库创建后，已绑定的嵌入模型不可更换。"
                  />
                </span>
              }
              disabled
              value={editing.embedModel || '默认模型'}
            />
          ) : (
            <Select
              label={
                <span className="flex w-full items-center justify-between gap-2">
                  <span>嵌入模型</span>
                  <InfoPopover
                    ariaLabel="嵌入模型说明"
                    info="默认使用服务端模型；自定义模型可在用户设置中添加。知识库创建后，已绑定的嵌入模型不可更换。"
                  />
                </span>
              }
              allowDeselect={false}
              data={[
                {
                  value: 'default',
                  label: defaultModels?.embed.modelId ? `默认 · ${defaultModels?.embed.modelId}` : '默认模型',
                },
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
          <Select
            label={
              <span className="flex w-full items-center justify-between gap-2">
                <span>视觉模型</span>
                <InfoPopover
                  ariaLabel="视觉模型说明"
                  info="仅用于识别图片内容，可随时更换。默认使用服务端模型；自定义模型可在用户设置中添加。"
                />
              </span>
            }
            allowDeselect={false}
            data={[
              {
                value: 'default',
                label: defaultModels?.vision.modelId ? `默认 · ${defaultModels?.vision.modelId}` : '默认模型',
              },
              { value: '0', label: '不使用' },
              ...visionModels.map((model) => ({ value: String(model.id), label: model.name })),
            ]}
            value={
              form.values.visionModelId == null
                ? 'default'
                : form.values.visionModelId === ''
                  ? '0'
                  : form.values.visionModelId
            }
            error={form.errors.visionModelId}
            onChange={(value) => {
              if (value == null) return;
              form.setFieldValue('visionModelId', value === 'default' ? null : value === '0' ? '' : value);
            }}
          />
        </SimpleGrid>
        {editing ? (
          <TextInput
            label={
              <span className="flex w-full items-center justify-between gap-2">
                <span>解析模板</span>
                <InfoPopover
                  ariaLabel="解析模板说明"
                  info="知识库中的全部文档将使用所选解析模板。知识库创建后，解析模板不可更换。"
                />
              </span>
            }
            disabled
            value={strategyLabel(editing.chunkStrategy)}
          />
        ) : (
          <Select
            label={
              <span className="flex w-full items-center justify-between gap-2">
                <span>解析模板</span>
                <InfoPopover
                  ariaLabel="解析模板说明"
                  info="知识库中的全部文档将使用所选解析模板。知识库创建后，解析模板不可更换。"
                />
              </span>
            }
            allowDeselect={false}
            data={CHUNK_STRATEGIES.map((item) => ({ value: item.value, label: item.label }))}
            value={form.values.chunkStrategy}
            error={form.errors.chunkStrategy}
            onChange={(value) => {
              if (value) form.setFieldValue('chunkStrategy', value as DatasetFormValues['chunkStrategy']);
            }}
          />
        )}

        <Button type="submit" disabled={saving} className="self-end">
          {saving ? '保存中...' : '保存'}
        </Button>
      </Stack>
    </form>
  );
}

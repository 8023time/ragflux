import type { DatasetDetail, UpdateDatasetRequest } from '@ragflux/shared/dataset';
import { schemaResolver, useForm } from '@mantine/form';
import { Button, Select, SimpleGrid, Stack, Textarea, TextInput } from '@mantine/core';
import { useState } from 'react';
import { InfoPopover } from '@/components/InfoPopover';
import { useCreateDataset, useUpdateDataset } from '@/hooks/use-dataset-request';
import { useFetchEmbedModels, useFetchVisionModels } from '@/hooks/use-model-request';
import { datasetFormSchema, type DatasetFormValues } from './schemas';
import { CHUNK_STRATEGIES, strategyLabel } from '@/utils/format';

const emptyDatasetForm: DatasetFormValues = {
  name: '',
  description: '',
  chunkStrategy: 'general',
  embedModelId: '',
  visionModelId: '',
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
  const embedModels = embedResult?.data?.items ?? [];
  const visionModels = visionResult?.data?.items ?? [];
  const embedLocked = Boolean(editing?.embedModelId);
  const form = useForm({
    mode: 'controlled',
    initialValues: editing
      ? {
          name: editing.name,
          description: editing.description,
          chunkStrategy: CHUNK_STRATEGIES.some((item) => item.value === editing.chunkStrategy)
            ? (editing.chunkStrategy as DatasetFormValues['chunkStrategy'])
            : 'general',
          embedModelId: editing.embedModelId ?? '',
          visionModelId: editing.visionModelId || '',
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
      const models: Pick<UpdateDatasetRequest, 'embedModelId' | 'embedModel' | 'visionModelId' | 'visionModel'> = {
        visionModelId: parsed.visionModelId,
      };
      if (!parsed.visionModelId) models.visionModel = '';
      if (!embedLocked) models.embedModelId = parsed.embedModelId;

      if (editing) {
        await updateDataset({
          datasetId: editing.id,
          body: {
            name: parsed.name,
            description: parsed.description,
            ...models,
          },
        });
        return true;
      }
      const created = await createDataset({
        name: parsed.name,
        description: parsed.description,
        chunkStrategy: parsed.chunkStrategy,
        ...models,
      });
      if (!created.data) return false;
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
          {embedLocked && editing ? (
            <TextInput
              label={
                <span className="flex w-full items-center justify-between gap-2">
                  <span>嵌入模型</span>
                  <InfoPopover
                    ariaLabel="嵌入模型说明"
                    info="使用在用户设置中登记的外部嵌入模型。知识库绑定后不可更换。"
                  />
                </span>
              }
              disabled
              value={editing.embedModel || '已绑定'}
            />
          ) : (
            <Select
              label={
                <span className="flex w-full items-center justify-between gap-2">
                  <span>嵌入模型</span>
                  <InfoPopover
                    ariaLabel="嵌入模型说明"
                    info="请先在用户设置中登记外部嵌入模型。知识库绑定后不可更换。"
                  />
                </span>
              }
              allowDeselect={false}
              placeholder="请选择嵌入模型"
              data={embedModels.map((model) => ({ value: String(model.id), label: model.name }))}
              value={form.values.embedModelId || null}
              error={form.errors.embedModelId}
              onChange={(value) => {
                if (value == null) return;
                form.setFieldValue('embedModelId', value);
              }}
            />
          )}
          <Select
            label={
              <span className="flex w-full items-center justify-between gap-2">
                <span>视觉模型</span>
                <InfoPopover
                  ariaLabel="视觉模型说明"
                  info="仅用于识别图片内容，可随时更换。请选择已登记的外部视觉模型，或选择不使用。"
                />
              </span>
            }
            allowDeselect={false}
            data={[
              { value: '0', label: '不使用' },
              ...visionModels.map((model) => ({ value: String(model.id), label: model.name })),
            ]}
            value={form.values.visionModelId ? form.values.visionModelId : '0'}
            error={form.errors.visionModelId}
            onChange={(value) => {
              if (value == null) return;
              form.setFieldValue('visionModelId', value === '0' ? '' : value);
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

import type { DatasetDetail, UpdateDatasetRequest } from '@ragflux/shared/dataset';
import { schemaResolver, useForm } from '@mantine/form';
import { Button, Group, Paper, Select, Stack, Text, Textarea, TextInput } from '@mantine/core';
import { useState, type ReactNode } from 'react';
import { InfoPopover } from '@/components/InfoPopover';
import message from '@/components/ui/message';
import { useUpdateDataset } from '@/hooks/use-dataset-request';
import { useFetchDefaultModels, useFetchEmbedModels, useFetchVisionModels } from '@/hooks/use-model-request';
import { CHUNK_STRATEGIES } from '@/utils/format';
import { settingFormSchema, type SettingFormValues } from './schemas';

function strategyDetail(value: string) {
  const normalized = value === 'recursive' || value === 'fixed' || !value ? 'general' : value;
  return CHUNK_STRATEGIES.find((item) => item.value === normalized);
}

function SettingRow({
  label,
  hint,
  info,
  children,
}: {
  label: string;
  hint?: string;
  info: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 border-b border-(--mantine-color-default-border) py-4 last:border-b-0 md:grid-cols-[11rem_1fr] md:items-start md:gap-6">
      <div className="min-w-0">
        <div className="flex items-center gap-1">
          <Text size="sm" fw={500}>
            {label}
          </Text>
          <InfoPopover ariaLabel={`${label}说明`} info={info} />
        </div>
        {hint && (
          <Text size="xs" c="dimmed">
            {hint}
          </Text>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function SettingForm({ dataset }: { dataset: DatasetDetail }) {
  const { updateDataset } = useUpdateDataset();
  const { data: embedResult } = useFetchEmbedModels();
  const { data: visionResult } = useFetchVisionModels();
  const { data: defaultResult } = useFetchDefaultModels();
  const embedModels = embedResult?.data ?? [];
  const visionModels = visionResult?.data ?? [];
  const defaultModels = defaultResult?.data ?? null;
  const embedLocked = Boolean(dataset.embedModelId || dataset.embedModel);
  const strategy = strategyDetail(dataset.chunkStrategy);
  const form = useForm<SettingFormValues>({
    mode: 'controlled',
    initialValues: {
      name: dataset.name,
      description: dataset.description,
      embedModelId: dataset.embedModelId,
      visionModelId: dataset.visionModelId ? dataset.visionModelId : dataset.visionModel ? null : '',
    },
    validate: schemaResolver(settingFormSchema, { sync: true }),
  });
  const [saving, setSaving] = useState(false);

  const save = form.onSubmit(async (value) => {
    const parsed = settingFormSchema.parse(value);
    setSaving(true);
    try {
      await persist(parsed);
    } finally {
      setSaving(false);
    }
  });

  async function persist(parsed: SettingFormValues) {
    const defaultVisionModel =
      defaultModels?.vision.modelId || (dataset.visionModelId === '' ? dataset.visionModel : '');
    const vision =
      parsed.visionModelId == null
        ? defaultVisionModel
          ? { visionModelId: '', visionModel: defaultVisionModel }
          : null
        : { visionModelId: parsed.visionModelId };
    if (!vision) {
      message.error('默认视觉模型不可用');
      return;
    }

    const embed: UpdateDatasetRequest = {};
    if (!embedLocked) {
      if (parsed.embedModelId != null) {
        embed.embedModelId = parsed.embedModelId;
      } else if (defaultModels) {
        embed.embedModelId = null;
        embed.embedModel = defaultModels.embed.modelId;
      }
    }

    await updateDataset({
      datasetId: dataset.id,
      body: {
        name: parsed.name,
        description: parsed.description,
        ...vision,
        ...embed,
      },
    });
  }

  return (
    <form
      onSubmit={(event) => {
        save(event);
      }}
    >
      <Stack gap="md">
        <Paper withBorder p="lg" radius="md">
          <Text fw={600}>基本信息</Text>
          <SettingRow label="名称" info="知识库在列表和对话中显示的名称。">
            <TextInput aria-label="名称" maxLength={128} placeholder="例如：产品手册" {...form.getInputProps('name')} />
          </SettingRow>
          <SettingRow label="描述" info="可选。用于说明这份知识库收录什么内容。">
            <Textarea aria-label="描述" minRows={3} placeholder="可选" {...form.getInputProps('description')} />
          </SettingRow>
        </Paper>

        <Paper withBorder p="lg" radius="md">
          <Text fw={600}>解析与模型</Text>
          <SettingRow
            label="解析模板"
            hint="创建后不可更换"
            info="知识库中的全部文档将使用所选解析模板。知识库创建后，解析模板不可更换。"
          >
            <div>
              <Text size="sm">{strategy?.label ?? '通用文档'}</Text>
              {strategy && (
                <Text size="xs" c="dimmed">
                  {strategy.description}
                </Text>
              )}
            </div>
          </SettingRow>
          <SettingRow
            label="嵌入模型"
            hint={embedLocked ? '创建后不可更换' : '绑定后不可更换'}
            info="默认使用服务端模型；自定义模型可在用户设置中添加。知识库创建后，已绑定的嵌入模型不可更换。"
          >
            {embedLocked ? (
              <Text size="sm">{dataset.embedModel || '默认模型'}</Text>
            ) : (
              <Select
                aria-label="嵌入模型"
                allowDeselect={false}
                data={[
                  {
                    value: 'default',
                    label: defaultModels?.embed.modelId ? `默认 · ${defaultModels.embed.modelId}` : '默认模型',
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
          </SettingRow>
          <SettingRow
            label="视觉模型"
            hint="可随时更换"
            info="仅用于识别图片内容，可随时更换。默认使用服务端模型；自定义模型可在用户设置中添加。"
          >
            <Select
              aria-label="视觉模型"
              allowDeselect={false}
              data={[
                {
                  value: 'default',
                  label: defaultModels?.vision.modelId ? `默认 · ${defaultModels.vision.modelId}` : '默认模型',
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
          </SettingRow>
        </Paper>

        <Group justify="flex-end">
          <Button type="submit" disabled={saving}>
            {saving ? '保存中...' : '保存'}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

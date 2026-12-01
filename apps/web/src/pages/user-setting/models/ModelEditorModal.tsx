import { schemaResolver, useForm } from '@mantine/form';
import { Button, Group, Modal, Stack, Text, TextInput } from '@mantine/core';
import { useState } from 'react';
import type { ModelView, UpdateModelRequest } from '@ragflux/shared/model';
import message from '@/components/ui/message';
import {
  useCreateChatModel,
  useCreateEmbedModel,
  useCreateVisionModel,
  useTestChatModel,
  useTestEmbedModel,
  useTestVisionModel,
  useUpdateChatModel,
  useUpdateEmbedModel,
  useUpdateVisionModel,
} from '@/hooks/use-model-request';
import { ModelTab } from './contexts/model-tabs-context';
import { modelConnectionSchema, modelEditSchema, modelSaveSchema, type ModelFormInput } from './schemas';

const emptyModelForm: ModelFormInput = {
  name: '',
  modelId: '',
  apiUrl: '',
  apiKey: '',
};

function isConnectionDirty(values: ModelFormInput, source: ModelView) {
  return (
    values.modelId.trim() !== source.modelId || values.apiUrl.trim() !== source.apiUrl || values.apiKey.trim() !== ''
  );
}

function toUpdateBody(source: ModelView, value: ModelFormInput): UpdateModelRequest {
  const next = modelEditSchema.parse(value);
  const body: UpdateModelRequest = {};
  if (next.name !== source.name) body.name = next.name;
  if (next.modelId !== source.modelId) body.modelId = next.modelId;
  if (next.apiUrl !== source.apiUrl) body.apiUrl = next.apiUrl;
  if (next.apiKey) body.apiKey = next.apiKey;
  return body;
}

interface ModelEditorModalProps {
  kind: ModelTab;
  editing: ModelView | null;
  label: string;
  placeholder: string;
  onClose: () => void;
}

export function ModelEditorModal({ kind, editing, label, placeholder, onClose }: ModelEditorModalProps) {
  const [tested, setTested] = useState(false);
  const { loading: testingChat, testChatModel } = useTestChatModel();
  const { loading: testingEmbed, testEmbedModel } = useTestEmbedModel();
  const { loading: testingVision, testVisionModel } = useTestVisionModel();
  const { loading: savingChat, createChatModel } = useCreateChatModel();
  const { loading: savingEmbed, createEmbedModel } = useCreateEmbedModel();
  const { loading: savingVision, createVisionModel } = useCreateVisionModel();
  const { loading: updatingChat, updateChatModel } = useUpdateChatModel();
  const { loading: updatingEmbed, updateEmbedModel } = useUpdateEmbedModel();
  const { loading: updatingVision, updateVisionModel } = useUpdateVisionModel();
  const testing = testingChat || testingEmbed || testingVision;
  const saving = savingChat || savingEmbed || savingVision || updatingChat || updatingEmbed || updatingVision;
  const form = useForm({
    mode: 'controlled',
    initialValues: editing
      ? { name: editing.name, modelId: editing.modelId, apiUrl: editing.apiUrl, apiKey: '' }
      : emptyModelForm,
    validate: schemaResolver(modelEditSchema, { sync: true }),
    onValuesChange: (values, previous) => {
      if (
        values.modelId !== previous.modelId ||
        values.apiUrl !== previous.apiUrl ||
        values.apiKey !== previous.apiKey
      ) {
        setTested(false);
      }
    },
  });
  const connectionDirty = editing ? isConnectionDirty(form.getValues(), editing) : false;
  const canSave = editing ? !connectionDirty || tested : tested;
  let saveHint = tested ? '连接测试已通过，可以保存' : '保存前需要先测试连通性';
  if (editing && !connectionDirty) saveHint = '未修改连接信息，可以直接保存。密钥留空则保持不变';
  if (editing && connectionDirty && !tested) saveHint = '修改了连接信息，需要重新填写密钥并测试';

  async function testConnection() {
    const modelId = form.validateField('modelId');
    const apiUrl = form.validateField('apiUrl');
    const values = form.getValues();
    if (!values.apiKey.trim()) form.setFieldError('apiKey', '请填写密钥');
    else form.clearFieldError('apiKey');
    const parsed = modelConnectionSchema.safeParse(values);
    if (modelId.hasError || apiUrl.hasError || !parsed.success) {
      setTested(false);
      return;
    }
    try {
      if (kind === ModelTab.Chat) await testChatModel(parsed.data);
      else if (kind === ModelTab.Vision) await testVisionModel(parsed.data);
      else await testEmbedModel(parsed.data);
      setTested(true);
    } catch {
      setTested(false);
    }
  }

  const saveModel = form.onSubmit(async (value) => {
    if (editing) {
      if (connectionDirty && !tested) {
        message.error('修改了连接信息，请先测试连接');
        return;
      }
      const body = toUpdateBody(editing, value);
      if (Object.keys(body).length > 0) {
        if (kind === ModelTab.Chat) await updateChatModel({ id: editing.id, body });
        else if (kind === ModelTab.Vision) await updateVisionModel({ id: editing.id, body });
        else await updateEmbedModel({ id: editing.id, body });
      }
      onClose();
      return;
    }

    const parsed = modelSaveSchema.safeParse(value);
    if (!parsed.success) {
      form.setFieldError('apiKey', '请填写密钥');
      return;
    }
    if (!tested) {
      message.error('请先测试连接成功后再保存');
      return;
    }
    if (kind === ModelTab.Chat) await createChatModel(parsed.data);
    else if (kind === ModelTab.Vision) await createVisionModel(parsed.data);
    else await createEmbedModel(parsed.data);
    onClose();
  });

  return (
    <Modal opened onClose={onClose} title={editing ? `编辑${label}模型` : `添加${label}模型`} centered>
      <form onSubmit={saveModel}>
        <Stack gap="md">
          <TextInput id="model-name" label="名称" placeholder="展示名" {...form.getInputProps('name')} />
          <TextInput id="model-id" label="模型 ID" placeholder={placeholder} {...form.getInputProps('modelId')} />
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
            placeholder={editing ? '不修改请留空' : 'sk-…'}
            {...form.getInputProps('apiKey')}
          />
          <Group justify="space-between" align="center" wrap="wrap" mt="xs">
            <Text size="xs" c="dimmed">
              {saveHint}
            </Text>
            <Group gap="xs">
              <Button type="button" variant="default" size="sm" disabled={testing} onClick={() => testConnection()}>
                {testing ? '测试中...' : '测试连通性'}
              </Button>
              <Button type="submit" size="sm" disabled={!canSave || saving}>
                {saving ? '保存中...' : '保存'}
              </Button>
            </Group>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

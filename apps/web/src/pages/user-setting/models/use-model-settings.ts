import { schemaResolver, useForm } from '@mantine/form';
import { useState } from 'react';
import {
  useCreateEmbedModel,
  useCreateVisionModel,
  useDeleteEmbedModel,
  useDeleteVisionModel,
  useFetchEmbedModels,
  useTestEmbedModel,
  useTestVisionModel,
  useFetchVisionModels,
} from '@/hooks/use-model-request';
import message from '@/components/ui/message';
import { modelConnectionSchema, modelSaveSchema, type ModelFormInput } from '@/pages/user-setting/models/schemas';

/** 模型种类：嵌入模型或视觉模型。 */
export type ModelKind = 'embed' | 'vision';

const emptyModelForm: ModelFormInput = {
  name: '',
  modelId: '',
  apiUrl: '',
  apiKey: '',
};

export function useModelSettings() {
  const { data: embedResult, loading: embedLoading } = useFetchEmbedModels();
  const { data: visionResult, loading: visionLoading } = useFetchVisionModels();
  const embedModels = embedResult?.data ?? [];
  const visionModels = visionResult?.data ?? [];
  const loading = embedLoading || visionLoading;
  const { loading: testingEmbed, testEmbedModel } = useTestEmbedModel();
  const { loading: testingVision, testVisionModel } = useTestVisionModel();
  const { loading: savingEmbed, createEmbedModel } = useCreateEmbedModel();
  const { loading: savingVision, createVisionModel } = useCreateVisionModel();
  const { deleteEmbedModel } = useDeleteEmbedModel();
  const { deleteVisionModel } = useDeleteVisionModel();
  const testing = testingEmbed || testingVision;
  const modelSaving = savingEmbed || savingVision;

  const [modelOpen, setModelOpen] = useState(false);
  const [modelKind, setModelKind] = useState<ModelKind>('embed');
  const [tested, setTested] = useState(false);
  const form = useForm({
    mode: 'controlled',
    initialValues: emptyModelForm,
    validate: schemaResolver(modelSaveSchema, { sync: true }),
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
  const [pendingDelete, setPendingDelete] = useState<null | {
    title: string;
    message: string;
    run: () => Promise<void>;
  }>(null);

  function openModel(kind: ModelKind) {
    setModelKind(kind);
    form.setValues(emptyModelForm);
    form.clearErrors();
    setTested(false);
    setModelOpen(true);
  }

  async function testConnection() {
    const modelId = form.validateField('modelId');
    const apiUrl = form.validateField('apiUrl');
    const apiKey = form.validateField('apiKey');
    const parsed = modelConnectionSchema.safeParse(form.getValues());
    if (modelId.hasError || apiUrl.hasError || apiKey.hasError || !parsed.success) {
      setTested(false);
      return;
    }
    try {
      if (modelKind === 'vision') await testVisionModel(parsed.data);
      else await testEmbedModel(parsed.data);
      setTested(true);
    } catch {
      setTested(false);
    }
  }

  const saveModel = form.onSubmit(async (value) => {
    if (!tested) {
      message.error('请先测试连接成功后再保存');
      return;
    }
    const parsed = modelSaveSchema.parse(value);
    if (modelKind === 'vision') await createVisionModel(parsed);
    else await createEmbedModel(parsed);
    setModelOpen(false);
  });

  async function removeModel(kind: ModelKind, id: string) {
    if (kind === 'vision') await deleteVisionModel(id);
    else await deleteEmbedModel(id);
  }

  return {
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
    testModel: testConnection,
    saveModel,
    removeModel,
  };
}

export type ModelSettingsProps = ReturnType<typeof useModelSettings>;

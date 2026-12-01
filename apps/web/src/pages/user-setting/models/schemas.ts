import { z } from 'zod';

const httpUrl = z
  .string()
  .trim()
  .min(1, '请填写接口地址')
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }, '请填写有效的接口地址');

const modelFormSchema = z.object({
  name: z.string().trim(),
  modelId: z.string().trim().min(1, '请填写模型 ID'),
  apiUrl: httpUrl,
  apiKey: z.string().trim(),
});

export const modelConnectionSchema = modelFormSchema.pick({ modelId: true, apiUrl: true }).extend({
  apiKey: z.string().trim().min(1, '请填写密钥'),
});

const modelOutput = (value: z.infer<typeof modelFormSchema>) => ({
  name: value.name || value.modelId,
  modelId: value.modelId,
  apiUrl: value.apiUrl,
  apiKey: value.apiKey,
});

export const modelSaveSchema = modelFormSchema
  .extend({
    apiKey: z.string().trim().min(1, '请填写密钥'),
  })
  .transform(modelOutput);

export const modelEditSchema = modelFormSchema.transform(modelOutput);

export type ModelFormInput = z.input<typeof modelFormSchema>;

import { Button, Group, ScrollArea, SegmentedControl, Stack, Text, TextInput, Title } from '@mantine/core';
import { useState } from 'react';
import { PageContainer } from '@/layout/components/PageContainer';

const chatModelFields = [
  ['名称', '仅方便自己查看', 'text'],
  ['模型 ID', '例如 deepseek-chat', 'text'],
  ['接口', 'https://api.example.com/v1', 'text'],
  ['密钥', 'sk-…', 'password'],
] as const;

export default function GeneralSettingsPage() {
  const [customOpen, setCustomOpen] = useState(false);

  return (
    <PageContainer>
      <ScrollArea h="100%">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 md:p-8">
          <header>
            <Title order={3}>通用</Title>
            <Text c="dimmed" size="sm" mt={4}>
              问答使用的对话模型
            </Text>
          </header>

          <section className="overflow-hidden rounded-xl border border-(--mantine-color-default-border)">
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <Text fw={600} size="sm">
                  问答模型
                </Text>
                <Text size="xs" c="dimmed" mt={4} maw={460} lh={1.6}>
                  服务端默认模型。仅用于生成回答；检索嵌入由知识库绑定的模型完成。
                </Text>
              </div>
              <SegmentedControl
                value={customOpen ? 'custom' : 'default'}
                onChange={(value) => setCustomOpen(value === 'custom')}
                data={[
                  { value: 'default', label: '默认' },
                  { value: 'custom', label: '自定义' },
                ]}
                className="shrink-0"
              />
            </div>

            {customOpen && (
              <Stack gap="sm" className="border-t border-(--mantine-color-default-border)" p="md">
                {chatModelFields.map(([label, placeholder, type]) => (
                  <TextInput key={label} label={label} placeholder={placeholder} type={type} disabled />
                ))}
                <Group justify="flex-end">
                  <Button size="sm" variant="default" disabled title="当前后端没有对话模型连通测试接口">
                    测试连接
                  </Button>
                  <Button size="sm" disabled title="当前后端没有自定义对话模型接口">
                    保存并启用
                  </Button>
                </Group>
              </Stack>
            )}
          </section>
        </div>
      </ScrollArea>
    </PageContainer>
  );
}

import { Button, Group, ScrollArea, SegmentedControl, Stack, Text, TextInput, Title } from '@mantine/core';
import { useState } from 'react';
import { PageContainer } from '@/layout/components/PageContainer';

export default function GeneralSettingsPage() {
  const [customOpen, setCustomOpen] = useState(false);

  return (
    <PageContainer>
      <ScrollArea h="100%">
        <Stack p="xl" maw={640} gap="md">
          <div>
            <Title order={3}>通用</Title>
            <Text c="dimmed" size="sm">
              问答使用的对话模型
            </Text>
          </div>
          <Group justify="space-between">
            <Text fw={500} size="sm">
              问答模型
            </Text>
            <SegmentedControl
              size="xs"
              value={customOpen ? 'custom' : 'default'}
              onChange={(value) => setCustomOpen(value === 'custom')}
              data={[
                { value: 'default', label: '默认' },
                { value: 'custom', label: '自定义' },
              ]}
            />
          </Group>
          <Text size="xs" c="dimmed">
            服务端默认模型。仅用于生成回答；检索嵌入由知识库绑定的模型完成。
          </Text>
          {customOpen ? (
            <Stack gap="sm">
              {[
                ['名称', '仅方便自己查看', 'text'],
                ['模型 ID', '例如 deepseek-chat', 'text'],
                ['接口', 'https://api.example.com/v1', 'text'],
                ['密钥', 'sk-…', 'password'],
              ].map(([label, placeholder, type]) => (
                <TextInput key={label} label={label} placeholder={placeholder} type={type} disabled />
              ))}
              <Group justify="flex-end">
                <Button size="xs" variant="default" disabled title="当前后端没有对话模型连通测试接口">
                  测试连接
                </Button>
                <Button size="xs" disabled title="当前后端没有自定义对话模型接口">
                  保存并启用
                </Button>
              </Group>
            </Stack>
          ) : null}
        </Stack>
      </ScrollArea>
    </PageContainer>
  );
}

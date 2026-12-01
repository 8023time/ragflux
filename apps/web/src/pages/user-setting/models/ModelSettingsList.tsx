import { useState } from 'react';
import { ActionIcon, Group, Box } from '@mantine/core';
import { Pencil, Trash2 } from 'lucide-react';
import type { ModelView } from '@ragflux/shared/model';
import { ConfirmModal } from '@/components/ConfirmModal';
import { RagFluxTable, type RagFluxTableColumn } from '@/components/ragFlux-table';
import { useDeleteChatModel, useDeleteEmbedModel, useDeleteVisionModel } from '@/hooks/use-model-request';
import { formatDate } from '@/utils/date';
import { ModelEditorModal } from './ModelEditorModal';
import { ModelTab, useModelTabsContext } from './contexts/model-tabs-context';
import { useModelList } from './hooks/use-model-list';

const copy: Record<ModelTab, { empty: string; deleteTitle: string; label: string; placeholder: string }> = {
  [ModelTab.Chat]: {
    empty: '还没有对话模型。',
    deleteTitle: '删除对话模型',
    label: '对话',
    placeholder: '例如 gpt-4o',
  },
  [ModelTab.Embedding]: {
    empty: '还没有嵌入模型。',
    deleteTitle: '删除嵌入模型',
    label: '嵌入',
    placeholder: '例如 BAAI/bge-m3',
  },
  [ModelTab.Vision]: {
    empty: '还没有视觉模型。',
    deleteTitle: '删除视觉模型',
    label: '视觉',
    placeholder: '例如 google/gemma',
  },
};

function cellText(value: string) {
  return (
    <span className="block truncate" title={value}>
      {value || '—'}
    </span>
  );
}

export function ModelSettingsList() {
  const { activeTab } = useModelTabsContext();
  const { page, setPage, pageSize, setPageSize, total, models, loading, failed } = useModelList(activeTab);
  const { deleteChatModel } = useDeleteChatModel();
  const { deleteEmbedModel } = useDeleteEmbedModel();
  const { deleteVisionModel } = useDeleteVisionModel();
  const [editing, setEditing] = useState<ModelView | null>(null);
  const [pendingDelete, setPendingDelete] = useState<null | {
    title: string;
    message: string;
    run: () => Promise<void>;
  }>(null);
  const [trackedTab, setTrackedTab] = useState(activeTab);
  if (trackedTab !== activeTab) {
    setTrackedTab(activeTab);
    setEditing(null);
    setPendingDelete(null);
  }
  const current = copy[activeTab];

  async function removeModel(id: string) {
    if (activeTab === ModelTab.Chat) await deleteChatModel(id);
    else if (activeTab === ModelTab.Vision) await deleteVisionModel(id);
    else await deleteEmbedModel(id);
  }

  const columns: RagFluxTableColumn<ModelView>[] = [
    {
      key: 'name',
      title: '名称',
      width: 180,
      render: (model) => cellText(model.name),
    },
    {
      key: 'modelId',
      title: '模型 ID',
      width: 200,
      render: (model) => cellText(model.modelId),
    },
    {
      key: 'apiUrl',
      title: '接口前缀',
      render: (model) => cellText(model.apiUrl),
    },
    {
      key: 'createdAt',
      title: '创建时间',
      width: 168,
      render: (model) => cellText(model.createdAt ? formatDate(model.createdAt) : ''),
    },
    {
      key: 'updatedAt',
      title: '更新时间',
      width: 168,
      render: (model) => cellText(model.updatedAt ? formatDate(model.updatedAt) : ''),
    },
    {
      key: 'actions',
      title: '操作',
      width: 96,
      render: (model) => (
        <Group justify="center" gap={4} wrap="nowrap">
          <ActionIcon variant="subtle" aria-label={`编辑${model.name}`} onClick={() => setEditing(model)}>
            <Pencil size={16} />
          </ActionIcon>
          <ActionIcon
            variant="subtle"
            color="red"
            aria-label={`删除${model.name}`}
            onClick={() =>
              setPendingDelete({
                title: current.deleteTitle,
                message: `确定删除「${model.name}」吗？此操作不可恢复。`,
                run: () => removeModel(model.id),
              })
            }
          >
            <Trash2 size={16} />
          </ActionIcon>
        </Group>
      ),
    },
  ];

  return (
    <Box
      style={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
      }}
      px={{ base: 'md', md: 'lg' }}
      pb={{ base: 'md', md: 'lg' }}
    >
      <RagFluxTable
        columns={columns}
        data={models}
        rowKey={(model) => model.id}
        loading={loading}
        failed={failed}
        emptyText={current.empty}
        failedText="模型加载失败"
        pagination={{
          total,
          page,
          pageSize,
          onPageChange: setPage,
          onPageSizeChange: (size) => {
            setPageSize(size);
            setPage(1);
          },
        }}
      />
      {editing && (
        <ModelEditorModal
          kind={activeTab}
          editing={editing}
          label={current.label}
          placeholder={current.placeholder}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmModal
        open={Boolean(pendingDelete)}
        title={pendingDelete?.title ?? ''}
        message={pendingDelete?.message ?? ''}
        confirmText="删除"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          await pendingDelete?.run();
          setPendingDelete(null);
        }}
      />
    </Box>
  );
}

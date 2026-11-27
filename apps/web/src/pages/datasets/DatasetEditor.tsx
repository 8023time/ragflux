import type { DatasetDetail } from '@ragflux/shared/dataset';
import { Modal } from '@mantine/core';
import { DatasetForm } from '@/pages/datasets/DatasetForm';

interface DatasetEditorProps {
  editing: DatasetDetail | null;
  onClose: () => void;
  onSaved: () => void;
}

export function DatasetEditor({ editing, onClose, onSaved }: DatasetEditorProps) {
  return (
    <Modal opened onClose={onClose} title={editing ? '编辑知识库' : '新建知识库'} centered size="lg">
      <DatasetForm editing={editing} onSaved={onSaved} />
    </Modal>
  );
}

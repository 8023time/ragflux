import type { KeyboardEvent, MouseEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { SessionView } from '@ragflux/shared/session';
import { ActionIcon, Checkbox, Menu, TextInput } from '@mantine/core';
import { Ellipsis, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/utils/class-name';

interface SessionItemProps {
  session: SessionView;
  selecting: boolean;
  selected: boolean;
  active: boolean;
  onSelect: () => void;
  onToggleSelected: () => void;
  onDelete: () => void;
  onRename: (title: string) => Promise<void> | void;
}

export function SessionItem({
  session,
  selecting,
  selected,
  active,
  onSelect,
  onToggleSelected,
  onDelete,
  onRename,
}: SessionItemProps) {
  const title = session.title || '新会话';
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(session.title);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const committing = useRef(false);

  useEffect(() => {
    if (!editing) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [editing]);

  function startRename(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    committing.current = false;
    setName(session.title);
    setEditing(true);
  }

  function cancelRename() {
    committing.current = true;
    setName(session.title);
    setEditing(false);
  }

  async function commitRename() {
    if (committing.current) return;
    committing.current = true;
    const next = name.trim();
    if (!next || next === session.title.trim()) {
      setName(session.title);
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      await onRename(next);
      setEditing(false);
    } catch {
      committing.current = false;
      inputRef.current?.focus();
    } finally {
      setSaving(false);
    }
  }

  function onRenameKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    event.stopPropagation();
    if (event.key === 'Enter') {
      event.preventDefault();
      void commitRename();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelRename();
    }
  }

  function onRowKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (selecting) onToggleSelected();
    else onSelect();
  }

  return (
    <div
      className={cn(
        'group relative flex h-9 w-full items-center rounded-lg px-3 text-left text-sm',
        !editing && 'cursor-pointer',
        active
          ? 'bg-(--sidebar-item-active) text-(--sidebar-item-active-foreground) hover:bg-(--sidebar-item-active)'
          : 'hover:bg-(--sidebar-item-hover) has-data-expanded:bg-(--sidebar-item-hover)',
      )}
      role={editing ? undefined : 'button'}
      tabIndex={editing ? undefined : 0}
      aria-current={active ? 'page' : undefined}
      onClick={editing ? undefined : selecting ? onToggleSelected : onSelect}
      onKeyDown={editing ? undefined : onRowKeyDown}
    >
      {selecting && (
        <Checkbox
          aria-label={`选择${title}`}
          className="mr-2"
          checked={selected}
          onChange={onToggleSelected}
          onClick={(event) => event.stopPropagation()}
        />
      )}
      {editing ? (
        <TextInput
          ref={inputRef}
          aria-label="会话名称"
          size="sm"
          maxLength={80}
          placeholder="新会话"
          value={name}
          disabled={saving}
          classNames={{
            root: 'min-w-0 flex-1',
            wrapper: 'h-7',
            input: 'h-7 min-h-7 text-sm leading-7',
          }}
          styles={{ wrapper: { '--input-height': '1.75rem' } }}
          onMouseDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => setName(event.currentTarget.value)}
          onKeyDown={onRenameKeyDown}
          onBlur={() => {
            void commitRename();
          }}
        />
      ) : (
        <span className="min-w-0 flex-1 truncate group-hover:pr-7 group-has-data-expanded:pr-7">{title}</span>
      )}
      {!(selecting || editing) && (
        <Menu position="bottom-end" withinPortal>
          <Menu.Target>
            <ActionIcon
              variant="subtle"
              color="gray"
              size="sm"
              aria-label={`${title}的操作`}
              className="absolute top-1/2 right-1 -translate-y-1/2 pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 data-expanded:pointer-events-auto data-expanded:opacity-100 data-expanded:bg-(--sidebar-item-hover) data-expanded:text-(--sidebar-item-hover-foreground)"
              onClick={(event) => event.stopPropagation()}
            >
              <Ellipsis size={14} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown onClick={(event) => event.stopPropagation()}>
            <Menu.Item leftSection={<Pencil size={14} />} onClick={startRename}>
              重命名
            </Menu.Item>
            <Menu.Item
              color="red"
              rightSection={<Trash2 size={14} />}
              onClick={(event) => {
                event.stopPropagation();
                onDelete();
              }}
            >
              删除
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      )}
    </div>
  );
}

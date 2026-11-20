import type { SessionView } from '@ragflux/shared/session';
import { Checkbox, Menu, NavLink } from '@mantine/core';
import { Ellipsis, Trash2 } from 'lucide-react';

interface SessionItemProps {
  session: SessionView;
  selecting: boolean;
  selected: boolean;
  active: boolean;
  onSelect: () => void;
  onToggleSelected: () => void;
  onDelete: () => void;
}

export function SessionItem({
  session,
  selecting,
  selected,
  active,
  onSelect,
  onToggleSelected,
  onDelete,
}: SessionItemProps) {
  const title = session.title || '新会话';

  return (
    <NavLink
      active={active}
      style={{ borderRadius: 'var(--radius-lg)' }}
      leftSection={
        selecting ? (
          <Checkbox
            aria-label={`选择${title}`}
            checked={selected}
            onChange={onToggleSelected}
            onClick={(event) => event.stopPropagation()}
          />
        ) : null
      }
      label={title}
      rightSection={
        selecting ? null : (
          <Menu position="bottom-end" withinPortal>
            <Menu.Target>
              <Ellipsis size={14} />
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item color="red" rightSection={<Trash2 size={14} />} onClick={onDelete}>
                删除
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        )
      }
      onClick={selecting ? onToggleSelected : onSelect}
    />
  );
}

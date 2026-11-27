import { Popover, Text } from '@mantine/core';
import { CircleHelp } from 'lucide-react';
import { useDisclosure } from '@mantine/hooks';

interface InfoPopoverProps {
  ariaLabel: string;
  info: string;
}

export function InfoPopover({ ariaLabel, info }: InfoPopoverProps) {
  const [opened, { close, open }] = useDisclosure(false);

  return (
    <Popover opened={opened} withArrow shadow="md" width={280}>
      <Popover.Target>
        <Text
          component="span"
          size="sm"
          c="dimmed"
          role="button"
          tabIndex={0}
          aria-label={ariaLabel}
          className="inline-flex cursor-help"
          onMouseEnter={open}
          onMouseLeave={close}
          onFocus={open}
          onBlur={close}
        >
          <CircleHelp size={14} />
        </Text>
      </Popover.Target>
      <Popover.Dropdown style={{ pointerEvents: 'none' }}>
        <Text size="xs">{info}</Text>
      </Popover.Dropdown>
    </Popover>
  );
}

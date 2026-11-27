import { Avatar } from '@mantine/core';
import defaultAvatar from '@/assets/img/avatar.jpg';
import type { MantineSize } from '@mantine/core';
import { Bot } from 'lucide-react';

interface RagFluxAvatarProps {
  avatar?: string | React.ReactNode;
  isBot?: boolean;
  size?: MantineSize | (string & {}) | number;
  className?: string;
}

export function RagFluxAvatar({ avatar = defaultAvatar, isBot = false, size = 'sm', className }: RagFluxAvatarProps) {
  return (
    <Avatar
      src={isBot ? null : (avatar as string)}
      color={isBot ? 'violet' : ''}
      size={size}
      radius="xl"
      alt={isBot ? 'AI Assistant' : 'User Avatar'}
      className={className}
    >
      {isBot && <Bot size="65%" />}
    </Avatar>
  );
}

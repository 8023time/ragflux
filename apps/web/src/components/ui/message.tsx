import { notifications, type NotificationData } from '@mantine/notifications';
import { AlertTriangle, Check, Info, X } from 'lucide-react';

interface MessageOptions {
  duration?: number;
  position?: NotificationData['position'];
}

const defaultConfig: MessageOptions = {
  duration: 3000,
  position: 'top-center',
};

const message = {
  success: (content: string, options?: MessageOptions) =>
    notifications.show({
      message: content,
      color: 'green',
      icon: <Check size={20} />,
      autoClose: options?.duration ?? defaultConfig.duration,
      position: options?.position ?? defaultConfig.position,
    }),

  error: (content: string, options?: MessageOptions) =>
    notifications.show({
      message: content,
      color: 'red',
      icon: <X size={20} />,
      autoClose: options?.duration ?? defaultConfig.duration,
      position: options?.position ?? defaultConfig.position,
    }),

  warning: (content: string, options?: MessageOptions) =>
    notifications.show({
      message: content,
      color: 'yellow',
      icon: <AlertTriangle size={20} />,
      autoClose: options?.duration ?? defaultConfig.duration,
      position: options?.position ?? defaultConfig.position,
    }),

  info: (content: string, options?: MessageOptions) =>
    notifications.show({
      message: content,
      color: 'blue',
      icon: <Info size={20} />,
      autoClose: options?.duration ?? defaultConfig.duration,
      position: options?.position ?? defaultConfig.position,
    }),
};

export default message;

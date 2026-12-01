import type { CSSProperties, ReactNode } from 'react';
import { Button, Group } from '@mantine/core';
import { cn } from '@/utils/class-name';

const illustrationSrc =
  'https://sf3-scmcdn-cn.feishucdn.com/obj/feishu-static/ee/suite/admin/lark_admin_billingorder/static/imgs/illustration@a73d997a.svg';
const vector1Src =
  'https://sf3-scmcdn-cn.feishucdn.com/obj/feishu-static/ee/suite/admin/lark_admin_billingorder/static/imgs/vector1@ff67abfb.svg';
const vector2Src =
  'https://sf3-scmcdn-cn.feishucdn.com/obj/feishu-static/ee/suite/admin/lark_admin_billingorder/static/imgs/vector2@1d0b5fde.svg';

type HeaderCardActionType = 'primary' | 'default' | 'dashed' | 'text' | 'link';

export interface HeaderCardAction {
  label: string;
  onClick?: () => void;
  type?: HeaderCardActionType;
  icon?: ReactNode;
}

export interface HeaderCardProps {
  title?: string;
  description?: string;
  actions?: HeaderCardAction[];
  className?: string;
  style?: CSSProperties;
  contentStyle?: CSSProperties;
}

function buttonVariant(type: HeaderCardActionType): 'filled' | 'default' | 'outline' | 'subtle' {
  if (type === 'primary') return 'filled';
  if (type === 'dashed') return 'outline';
  if (type === 'text' || type === 'link') return 'subtle';
  return 'default';
}

export function HeaderCard({
  title = '标题',
  description = '描述信息',
  actions = [],
  className = '',
  style,
  contentStyle,
}: HeaderCardProps) {
  return (
    <div
      className={cn(
        'relative w-full overflow-hidden rounded-xl p-5 pl-10 pr-10 select-none bg-linear-to-r from-[#F0F5FF] to-[#E6F7FF]',
        className,
      )}
      style={{
        background: 'var(--banner-background)',
        minHeight: '130px',
        ...style,
      }}
    >
      <img
        src={vector2Src}
        alt=""
        className="pointer-events-none absolute inset-y-0 left-0 z-0 h-full w-auto dark:opacity-20"
      />
      <img
        src={vector1Src}
        alt=""
        className="pointer-events-none absolute inset-y-0 left-0 z-0 h-full w-auto dark:opacity-20"
      />

      <div className="relative z-10 flex min-h-20 w-full items-center justify-between gap-8">
        <div className="flex min-w-0 flex-1 flex-col items-start" style={contentStyle}>
          <span className="mb-1 block text-xl font-bold text-(--banner-title)" style={{ letterSpacing: '0.5px' }}>
            {title}
          </span>

          {description && (
            <span className="mb-2 block max-w-2xl text-sm leading-relaxed text-(--banner-muted)">{description}</span>
          )}

          {actions.length > 0 && (
            <Group gap={24} wrap="wrap">
              {actions.map((action, index) => {
                const resolvedType = action.type ?? (index === 0 ? 'primary' : 'default');
                const isLink = action.type === 'link' || (action.type === undefined && index > 0);
                return (
                  <Button
                    key={`${action.label}-${index}`}
                    variant={isLink ? 'transparent' : buttonVariant(resolvedType)}
                    color={isLink ? 'blue' : undefined}
                    size="xs"
                    leftSection={action.icon}
                    onClick={action.onClick}
                    style={{
                      height: isLink ? 'auto' : undefined,
                      padding: isLink ? 0 : undefined,
                      fontWeight: isLink ? 500 : undefined,
                      zIndex: isLink ? 1 : undefined,
                      borderStyle: resolvedType === 'dashed' ? 'dashed' : undefined,
                    }}
                  >
                    {action.label}
                  </Button>
                );
              })}
            </Group>
          )}
        </div>

        <div className="hidden shrink-0 md:block">
          <img src={illustrationSrc} alt="illustration" className="h-23 object-contain" />
        </div>
      </div>
    </div>
  );
}

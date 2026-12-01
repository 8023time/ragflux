import { cn } from '@/utils/class-name';

interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
}

export function PageContainer({ children, className }: React.PropsWithChildren<PageContainerProps>) {
  return (
    <div
      className={cn(
        'h-full min-h-0 min-w-0 overflow-hidden rounded-xl border border-(--mantine-color-default-border) bg-(--mantine-color-body)',
        className,
      )}
    >
      {children}
    </div>
  );
}

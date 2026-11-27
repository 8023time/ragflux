import { cn } from '@/utils/class-name';

interface CardContainerProps {
  className?: string;
  children: React.ReactNode;
}

export function CardContainer({ children, className }: CardContainerProps) {
  return (
    <div
      className={cn(
        'grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 auto-rows-auto content-start',
        className,
      )}
    >
      {children}
      {/* <div className="col-span-full h-6" aria-hidden="true" /> */}
    </div>
  );
}

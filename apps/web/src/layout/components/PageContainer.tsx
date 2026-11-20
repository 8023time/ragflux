export function PageContainer({ children }: React.PropsWithChildren) {
  return (
    <div className="h-full min-h-0 min-w-0 overflow-hidden rounded-xl border border-[var(--mantine-color-default-border)] bg-[var(--mantine-color-body)]">
      {children}
    </div>
  );
}

import { Skeleton, Table, type SkeletonProps } from '@mantine/core';
import type { ReactNode } from 'react';
import { cn } from '@/utils/class-name';

export type RagFluxSkeletonVariant = 'cards' | 'chunks' | 'hits' | 'form' | 'document' | 'sessions' | 'messages';

export interface RagFluxSkeletonProps {
  variant: RagFluxSkeletonVariant;
  count?: number;
  className?: string;
  label?: string;
}

const FILL_VARIANTS = new Set<RagFluxSkeletonVariant>(['document', 'messages']);

function range(length: number) {
  return Array.from({ length }, (_, index) => index);
}

function Bone({ radius = 'sm', ...props }: SkeletonProps) {
  return <Skeleton radius={radius} {...props} />;
}

function Lines({ widths }: { widths: readonly string[] }) {
  return (
    <div className="flex flex-col gap-2">
      {widths.map((width, index) => (
        <Bone key={index} height={12} width={width} />
      ))}
    </div>
  );
}

function DatasetCardBones() {
  return (
    <div className="rounded-md border border-(--mantine-color-default-border) p-5">
      <Bone height={44} width={44} radius="md" />
      <Bone className="mt-4" height={16} width="58%" />
      <div className="mt-3">
        <Lines widths={['100%', '72%']} />
      </div>
      <div className="mt-4 flex gap-4">
        <Bone height={12} width={72} />
        <Bone height={12} width={88} />
      </div>
    </div>
  );
}

function ChunkBones() {
  return (
    <div className="rounded-md border border-(--mantine-color-default-border) p-4">
      <div className="flex items-center gap-3">
        <Bone height={18} width={18} />
        <Bone height={20} width={36} radius="xl" />
        <Bone height={12} width={72} />
        <Bone height={12} width={56} />
        <span className="flex-1" />
        <Bone height={18} width={36} radius="xl" />
      </div>
      <div className="mt-3">
        <Lines widths={['100%', '92%', '70%']} />
      </div>
    </div>
  );
}

function HitBones() {
  return (
    <div className="rounded-md border border-(--mantine-color-default-border) p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Bone height={20} width={20} />
          <Bone height={14} width="46%" />
        </div>
        <Bone height={12} width={88} />
      </div>
      <div className="mt-3">
        <Lines widths={['100%', '96%', '84%', '62%']} />
      </div>
    </div>
  );
}

function FormRow({ tall }: { tall?: boolean }) {
  return (
    <div className="grid grid-cols-1 gap-2 border-b border-(--mantine-color-default-border) py-4 last:border-b-0 md:grid-cols-[11rem_1fr] md:items-center md:gap-6">
      <Bone height={14} width={72} />
      <Bone height={tall ? 76 : 36} radius="sm" />
    </div>
  );
}

function FormSection({ titleWidth, children }: { titleWidth: number; children: ReactNode }) {
  return (
    <div className="rounded-md border border-(--mantine-color-default-border) p-6">
      <Bone height={16} width={titleWidth} />
      <div className="mt-2">{children}</div>
    </div>
  );
}

function CardsBones({ count }: { count: number }) {
  return (
    <div className="grid auto-rows-auto content-start gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
      {range(count).map((index) => (
        <DatasetCardBones key={index} />
      ))}
    </div>
  );
}

function StackedBones({ count, bone }: { count: number; bone: 'chunks' | 'hits' }) {
  return (
    <div className="flex flex-col gap-3">
      {range(count).map((index) => (bone === 'chunks' ? <ChunkBones key={index} /> : <HitBones key={index} />))}
    </div>
  );
}

function FormBones() {
  return (
    <div className="flex flex-col gap-4">
      <FormSection titleWidth={80}>
        <FormRow />
        <FormRow tall />
      </FormSection>
      <FormSection titleWidth={96}>
        <FormRow />
        <FormRow />
        <FormRow />
      </FormSection>
      <div className="flex justify-end">
        <Bone height={36} width={72} radius="sm" />
      </div>
    </div>
  );
}

function DocumentBones() {
  return (
    <div className="flex h-full min-h-40 flex-col gap-3 p-6">
      <Lines widths={['42%', '88%', '76%', '63%', '91%', '54%']} />
      <Bone className="mt-2 min-h-32 flex-1" radius="md" />
    </div>
  );
}

function SessionBones({ count }: { count: number }) {
  const widths = ['100%', '78%', '88%', '64%', '92%', '72%'];
  return (
    <div className="flex flex-col gap-2">
      {range(count).map((index) => (
        <Bone key={index} height={36} radius="md" width={widths[index % widths.length] ?? '100%'} />
      ))}
    </div>
  );
}

function Bubble({ align, width }: { align: 'start' | 'end'; width: string }) {
  const mine = align === 'end';
  return (
    <div className={cn('flex items-start gap-3', mine && 'justify-end')}>
      {!mine && <Bone height={36} circle />}
      <Bone height={mine ? 44 : 12} width={width} radius={mine ? 'xl' : 'sm'} />
      {mine && <Bone height={36} circle />}
    </div>
  );
}

function MessageBones() {
  return (
    <div className="flex h-full flex-col justify-end gap-6 px-6 py-6">
      <Bubble align="end" width="38%" />
      <div className="flex items-start gap-3">
        <Bone height={36} circle />
        <div className="min-w-0 flex-1">
          <Lines widths={['22%', '76%', '58%']} />
        </div>
      </div>
      <Bubble align="end" width="52%" />
      <div className="flex items-start gap-3">
        <Bone height={36} circle />
        <div className="min-w-0 flex-1">
          <Lines widths={['18%', '84%', '70%', '46%']} />
        </div>
      </div>
    </div>
  );
}

function variantBones(variant: RagFluxSkeletonVariant, count: number | undefined) {
  switch (variant) {
    case 'cards':
      return <CardsBones count={count ?? 8} />;
    case 'chunks':
      return <StackedBones count={count ?? 4} bone="chunks" />;
    case 'hits':
      return <StackedBones count={count ?? 3} bone="hits" />;
    case 'form':
      return <FormBones />;
    case 'document':
      return <DocumentBones />;
    case 'sessions':
      return <SessionBones count={count ?? 6} />;
    case 'messages':
      return <MessageBones />;
  }
}

export function RagFluxSkeleton({ variant, count, className, label = '内容加载中' }: RagFluxSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={cn(FILL_VARIANTS.has(variant) && 'h-full', className)}
    >
      {variantBones(variant, count)}
    </div>
  );
}

const CELL_WIDTHS = ['78%', '64%', '88%', '52%', '70%'];

function cellWidth(column: number, columns: number) {
  if (columns > 1 && column === columns - 1) return '36%';
  return CELL_WIDTHS[column % CELL_WIDTHS.length] ?? '70%';
}

export function RagFluxTableSkeleton({ columns, rows = 8 }: { columns: number; rows?: number }) {
  return range(rows).map((row) => (
    <Table.Tr key={row} aria-hidden>
      {range(columns).map((column) => (
        <Table.Td key={column}>
          <Bone className="mx-auto" height={12} width={cellWidth(column, columns)} />
        </Table.Td>
      ))}
    </Table.Tr>
  ));
}

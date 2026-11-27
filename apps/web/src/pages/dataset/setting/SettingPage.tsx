import { ScrollArea } from '@mantine/core';
import { HeaderCard } from '@/components/header-card';
import { RagFluxEmptyState } from '@/components/RagFluxEmpty';
import { Loading } from '@/components/loading';
import { useGetDatasetParams } from '@/hooks/use-dataset-params';
import { useFetchDataset } from '@/hooks/use-dataset-request';
import { SettingForm } from '@/pages/dataset/setting/SettingForm';

export default function SettingPage() {
  const { datasetId = '' } = useGetDatasetParams();
  const { data, loading } = useFetchDataset(datasetId);
  const dataset = data?.data;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col px-5 pt-5">
      <HeaderCard
        className="shrink-0"
        title="知识库配置"
        description="名称和描述可以修改。嵌入模型与解析模板在创建后不能更换。"
      />

      <ScrollArea className="min-h-0 flex-1" scrollbars="y" offsetScrollbars="y">
        <div className="py-5">
          {dataset ? (
            <SettingForm key={dataset.id} dataset={dataset} />
          ) : loading ? (
            <Loading className="py-20" />
          ) : (
            <RagFluxEmptyState description="知识库不存在或已被删除" />
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

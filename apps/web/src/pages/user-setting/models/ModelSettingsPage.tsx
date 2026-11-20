import { PageContainer } from '@/layout/components/PageContainer';
import { useModelSettings } from '@/pages/user-setting/models/use-model-settings';
import { ModelSettings } from '@/pages/user-setting/models/components/ModelSettings';

export default function ModelSettingsPage() {
  const state = useModelSettings();
  return (
    <PageContainer>
      <ModelSettings {...state} />
    </PageContainer>
  );
}

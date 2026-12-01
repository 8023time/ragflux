import { PageContainer } from '@/layout/components/PageContainer';
import { ModelSettingsHeader } from './ModelSettingsHeader';
import { ModelSettingsList } from './ModelSettingsList';
import { ModelTabsProvider } from './contexts/model-tabs-context';

export default function ModelSettingsPage() {
  return (
    <PageContainer className="flex h-full min-h-0 flex-col">
      <ModelTabsProvider>
        <ModelSettingsHeader />
        <ModelSettingsList />
      </ModelTabsProvider>
    </PageContainer>
  );
}

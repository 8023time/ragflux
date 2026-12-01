import { createContext, useContext, useState } from 'react';

export enum ModelTab {
  Chat = 'chat',
  Embedding = 'embedding',
  Vision = 'vision',
}

interface ModelTabsContextState {
  activeTab: ModelTab;
  setActiveTab: (tab: ModelTab) => void;
}

const ModelTabsContext = createContext<ModelTabsContextState>({
  activeTab: ModelTab.Chat,
  setActiveTab: () => {},
});

export function ModelTabsProvider({ children }: { children: React.ReactNode }) {
  const [activeTab, setActiveTab] = useState<ModelTab>(ModelTab.Chat);

  return <ModelTabsContext.Provider value={{ activeTab, setActiveTab }}>{children}</ModelTabsContext.Provider>;
}

export function useModelTabsContext() {
  const context = useContext(ModelTabsContext);

  if (!context) {
    throw new Error('useModelTabsContext must be used within ModelTabsProvider');
  }

  return context;
}

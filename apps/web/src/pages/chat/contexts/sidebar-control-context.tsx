import { createContext, useContext, useState } from 'react';
import type { ReactNode, FC } from 'react';

interface SidebarControlContextProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

const SidebarControlContext = createContext<SidebarControlContextProps>({
  isOpen: true,
  setIsOpen: () => {},
});

export const SidebarControlProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(true);
  return <SidebarControlContext.Provider value={{ isOpen, setIsOpen }}>{children}</SidebarControlContext.Provider>;
};

export const useSidebarControl = (): SidebarControlContextProps => {
  const context = useContext(SidebarControlContext);
  if (!context) {
    throw new Error('useSidebarControl 必须在 SidebarControlProvider 内使用');
  }
  return context;
};

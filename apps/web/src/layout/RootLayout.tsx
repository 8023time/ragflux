import { Outlet } from 'react-router';
import { Header } from './components/Header';

export function RootLayoutContainer({ children }: React.PropsWithChildren) {
  return (
    <div className="grid size-full min-w-0 grid-flow-col grid-cols-1 grid-rows-[auto_1fr]">
      <Header className="px-5 pt-3" />
      <main className="flex size-full min-w-0 flex-col overflow-hidden p-3">
        <div className="min-h-0 min-w-0 flex-1 overflow-hidden">{children}</div>
      </main>
    </div>
  );
}

export default function RootLayout() {
  return (
    <RootLayoutContainer>
      <Outlet />
    </RootLayoutContainer>
  );
}

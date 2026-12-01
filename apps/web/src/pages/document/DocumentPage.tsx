import { Outlet } from 'react-router';

export default function DocumentPage() {
  return (
    <main className="flex size-full min-w-0 flex-col overflow-hidden p-3">
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <Outlet />
      </div>
    </main>
  );
}

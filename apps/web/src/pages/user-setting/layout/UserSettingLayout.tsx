import { Outlet } from 'react-router';
import { Sidebar } from './components/Sidebar';

function UserSettingLayout() {
  return (
    <section className="grid h-full min-h-0 min-w-0 grid-cols-[4rem_minmax(0,1fr)] gap-3 md:grid-cols-[280px_minmax(0,1fr)]">
      <Sidebar />
      <Outlet />
    </section>
  );
}

export default UserSettingLayout;

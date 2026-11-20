import { useEffect } from 'react';
import { useMe, useRefresh } from '@/hooks/use-login-request';
import { useAuthStore } from '@/stores/auth-store';
import { useUserInfoStore } from '@/stores/user-info-store';

/**
 * 应用启动时通过 Refresh Token 恢复登录态。
 */
export function useAuthBootstrap() {
  const { refresh } = useRefresh();
  const { me } = useMe();
  const clearUserInfo = useUserInfoStore((state) => state.clearUserInfo);
  const setBooted = useAuthStore((state) => state.setBooted);

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        await refresh();
        if (cancelled) return;
        await me();
      } catch {
        if (!cancelled) clearUserInfo();
      } finally {
        if (!cancelled) setBooted(true);
      }
    };

    bootstrap();

    return () => {
      cancelled = true;
    };
  }, [clearUserInfo, me, refresh, setBooted]);
}

import type { AuthUser } from '@ragflux/shared/auth';
import { create } from 'zustand';
import storage from '@/utils/authorization-util';

interface UserInfoState {
  user: AuthUser | null;
  accessToken: string | null;
  setUserInfo: (user: AuthUser) => void;
  setAccessToken: (accessToken: string) => void;
  clearUserInfo: () => void;
}

/** localStorage 是外部输入，落库的可能是任意 JSON，这里校验形状再信任。 */
function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== 'object' || value === null) return false;
  const user = value as Record<string, unknown>;
  return typeof user.email === 'string' && typeof user.nickname === 'string';
}

const storedUser = storage.getUserInfo();
const initialUser = isAuthUser(storedUser) ? storedUser : null;

export const useUserInfoStore = create<UserInfoState>((set) => ({
  user: initialUser,
  accessToken: null,

  setUserInfo: (user) => {
    storage.setUserInfo(JSON.stringify(user));
    set({ user });
  },

  setAccessToken: (accessToken) => {
    set({ accessToken });
  },

  clearUserInfo: () => {
    storage.removeAll();
    set({ user: null, accessToken: null });
  },
}));

export const useIsLogin = () => {
  return useUserInfoStore((state) => Boolean(state.user && state.accessToken));
};

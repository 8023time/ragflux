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

const initialUser = storage.getUserInfo() as AuthUser | null;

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

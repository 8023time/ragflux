import type { LoginRequest, SendCodeRequest } from '@ragflux/shared/auth';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import userService from '@/services/user-service';
import { useUserInfoStore } from '@/stores/user-info-store';
import { refreshAccessToken } from '@/utils/refresh-token';
import message from '@/components/ui/message';

const enum LoginApiAction {
  SendCode = 'sendCode',
  Login = 'login',
  Logout = 'logout',
  Refresh = 'refresh',
  Me = 'me',
}

export function useSendCode() {
  const { isPending, mutateAsync } = useMutation({
    mutationKey: [LoginApiAction.SendCode],
    mutationFn: (body: SendCodeRequest) => userService.sendCode(body),
    onSuccess: () => {
      message.success('验证码已发送');
    },
  });

  return { loading: isPending, sendCode: mutateAsync };
}

export function useLogin() {
  const setUserInfo = useUserInfoStore((state) => state.setUserInfo);
  const setAccessToken = useUserInfoStore((state) => state.setAccessToken);

  const { isPending: loading, mutateAsync } = useMutation({
    mutationKey: [LoginApiAction.Login],
    mutationFn: (body: LoginRequest) => userService.login(body),
    onSuccess: ({ data }) => {
      if (!data) return;
      setAccessToken(data.accessToken);
      setUserInfo(data.user);
      message.success('登录成功');
    },
  });

  return { loading, login: mutateAsync };
}

export function useRefresh() {
  const setAccessToken = useUserInfoStore((state) => state.setAccessToken);

  const { isPending: loading, mutateAsync } = useMutation({
    mutationKey: [LoginApiAction.Refresh],
    mutationFn: () => refreshAccessToken(),
    onSuccess: (accessToken) => {
      setAccessToken(accessToken);
    },
  });

  return { loading, refresh: mutateAsync };
}

export function useMe() {
  const setUserInfo = useUserInfoStore((state) => state.setUserInfo);

  const { isPending: loading, mutateAsync } = useMutation({
    mutationKey: [LoginApiAction.Me],
    mutationFn: () => userService.me(),
    onSuccess: ({ data }) => {
      if (data) setUserInfo(data);
    },
  });

  return { loading, me: mutateAsync };
}

export function useLogout() {
  const queryClient = useQueryClient();
  const clearUserInfo = useUserInfoStore((state) => state.clearUserInfo);

  const { isPending: loading, mutateAsync } = useMutation({
    mutationKey: [LoginApiAction.Logout],
    mutationFn: () => userService.logout(),
    onSuccess: () => {
      clearUserInfo();
      message.success('已退出登录');
      queryClient.clear();
    },
  });

  return { loading, logout: mutateAsync };
}

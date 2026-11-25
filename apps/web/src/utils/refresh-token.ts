import userService from '@/services/user-service';

let inflightRefresh: Promise<string> | null = null;

/**
 * 单飞刷新访问令牌。
 * - 并发调用只发起一次 /auth/refresh，其余调用等待同一个结果。
 * - 成功返回新的访问令牌；失败抛出错误，由调用方决定是否清除登录态。
 */
export function refreshAccessToken(): Promise<string> {
  inflightRefresh ??= (async () => {
    try {
      const body = await userService.refresh();
      const accessToken = body.data?.accessToken;
      if (!accessToken) throw new Error(body.msg || '登录已过期');
      return accessToken;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

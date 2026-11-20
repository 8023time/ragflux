import type { AuthUser, LoginRequest, LoginResponse, RefreshResponse, SendCodeRequest } from '@ragflux/shared/auth';
import type { ApiResponse } from '@ragflux/shared/common';
import { apiPaths } from '@/api/api-paths';
import request from '@/utils/request';

const userService = {
  /**
   * 向邮箱发送登录验证码
   * - 请求不携带访问令牌
   * @param {SendCodeRequest} body 邮箱地址
   * @returns {ApiResponse<null>} null
   */
  sendCode: (body: SendCodeRequest): Promise<ApiResponse<null>> =>
    request.post<null, ApiResponse<null>>(apiPaths.auth.sendCode, body, { skipAuth: true }),

  /**
   * 使用邮箱验证码登录
   * - 请求不携带访问令牌
   * - 服务端会在响应中写入刷新令牌 Cookie
   * @param {LoginRequest} body 邮箱与验证码
   * @returns {ApiResponse<LoginResponse>} 用户信息与访问令牌
   */
  login: (body: LoginRequest): Promise<ApiResponse<LoginResponse>> =>
    request.post<LoginResponse, ApiResponse<LoginResponse>>(apiPaths.auth.login, body, { skipAuth: true }),

  /**
   * 退出登录并清除服务端刷新令牌 Cookie
   * @returns {ApiResponse<null>} null
   */
  logout: (): Promise<ApiResponse<null>> => request.post<null, ApiResponse<null>>(apiPaths.auth.logout, null),

  /**
   * 获取当前登录用户信息
   * @returns {ApiResponse<AuthUser>} 用户信息
   */
  me: (): Promise<ApiResponse<AuthUser>> => request.get<AuthUser, ApiResponse<AuthUser>>(apiPaths.auth.me),

  /**
   * 使用 Cookie 中的刷新令牌换取新的访问令牌
   * - 请求不携带访问令牌
   * - 不弹出全局错误提示
   * @returns {ApiResponse<RefreshResponse>} 访问令牌
   */
  refresh: (): Promise<ApiResponse<RefreshResponse>> =>
    request.post<RefreshResponse, ApiResponse<RefreshResponse>>(apiPaths.auth.refresh, null, {
      skipAuth: true,
      skipGlobalErrorToast: true,
    }),
};

export default userService;

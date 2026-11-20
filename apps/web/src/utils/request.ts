import axios, { type InternalAxiosRequestConfig } from 'axios';
import { useUserInfoStore } from '@/stores/user-info-store';
import userService from '@/services/user-service';
import message from '@/components/ui/message';

//#region 请求错误码与提示
export type ResultCode = 200 | 201 | 202 | 204 | 400 | 401 | 403 | 404 | 406 | 410 | 413 | 422 | 500 | 502 | 503 | 504;
export const RetcodeMessage: Record<ResultCode, string> = {
  200: '请求成功',
  201: '创建成功',
  202: '请求已接受',
  204: '请求成功但无内容',
  400: '请求参数错误',
  401: '未授权，请登录',
  403: '禁止访问',
  404: '请求资源不存在',
  406: '请求格式不支持',
  410: '请求资源已被删除',
  413: '请求体过大',
  422: '请求参数验证失败',
  500: '服务器内部错误',
  502: '网关错误',
  503: '服务不可用',
  504: '网关超时',
};
//#endregion

/** 业务失败。HTTP 成功但 code 不是 0 时由拦截器抛出，React Query 会把它记成错误。 */
export class ApiError extends Error {
  readonly code: number;
  readonly data?: unknown;

  constructor(code: number, message: string, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.data = data;
  }
}

/** 拦截器已经弹出过的错误。调用方不要再弹一次。 */
const toastedErrors = new WeakSet<Error>();

function requestError(text: string, toast = false) {
  const error = new Error(text);
  if (toast) {
    message.error(text);
    toastedErrors.add(error);
  }
  return error;
}

function apiError(code: number, text: string, data: unknown, toast: boolean) {
  const error = new ApiError(code, text, data);
  if (toast) {
    message.error(text);
    toastedErrors.add(error);
  }
  return error;
}

/** 弹出请求错误。拦截器已经提示过时不再重复弹出。 */
export function showRequestError(error: unknown, fallback: string) {
  if (error instanceof Error && toastedErrors.has(error)) return;
  message.error(error instanceof Error && error.message ? error.message : fallback);
}

interface QueuedRequest {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}

let isRefreshing = false; // 刷新 token 的请求是否正在进行中
const failedQueue: QueuedRequest[] = []; // 刷新 token 期间被挂起的请求队列

function processQueue(error: unknown, newAccessToken: string | null = null) {
  failedQueue.forEach((item) => {
    if (error) item.reject(error);
    else if (newAccessToken) item.resolve(newAccessToken);
    else item.reject(requestError('登录已过期'));
  });
  failedQueue.length = 0;
}

function errorMessage(error: unknown) {
  if (!axios.isAxiosError(error)) return '网络连接失败，请检查网络';
  const data = error.response?.data;
  if (data && typeof data === 'object' && 'msg' in data && typeof data.msg === 'string' && data.msg) {
    return data.msg;
  }
  const status = error.response?.status;
  if (status != null && status in RetcodeMessage) return RetcodeMessage[status as ResultCode];
  return error.response ? '请求失败' : '网络连接失败，请检查网络';
}

function replay(config: InternalAxiosRequestConfig, token: string) {
  config._retry = true;
  config.headers.set('Authorization', `Bearer ${token}`);
  return request.request(config);
}

//#region axios 实例
const request = axios.create({
  timeout: 100000,
  withCredentials: true,
});
//#endregion

//#region 请求拦截器
request.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const accessToken = useUserInfoStore.getState().accessToken;
    if (!config.skipAuth && accessToken) {
      config.headers.set('Authorization', `Bearer ${accessToken}`);
    }
    return config;
  },
  (error: unknown) => Promise.reject(error instanceof Error ? error : requestError('请求发送失败')),
);
//#endregion

//#region 响应拦截器
request.interceptors.response.use(
  (res) => {
    const body = res.data as { code?: number; msg?: string; data?: unknown } | undefined;
    if (body && typeof body.code === 'number' && body.code !== 0) {
      const text = body.msg || '请求失败';
      return Promise.reject(apiError(body.code, text, body.data, !res.config.skipGlobalErrorToast));
    }
    return res.data;
  },
  async (error: unknown) => {
    // 调用方主动取消时原样拒绝，避免被当成网络失败。
    if (axios.isCancel(error)) return Promise.reject(error);

    if (!axios.isAxiosError(error)) {
      return Promise.reject(requestError(errorMessage(error)));
    }

    if (!error.response) {
      return Promise.reject(requestError('网络连接失败，请检查网络'));
    }

    const originalRequest = error.config as InternalAxiosRequestConfig | undefined;
    const text = errorMessage(error);
    if (error.response.status !== 401 || !originalRequest) {
      return Promise.reject(requestError(text, !error.config?.skipGlobalErrorToast));
    }

    // 登录、退出和刷新本身不再进入刷新流程。刷新接口 401 说明会话已经失效。
    // 刷新失败不在这里提示：启动时没有会话是正常情况，由原始请求的收尾统一提示。
    const refreshing = Boolean(originalRequest.url?.includes('/auth/refresh'));
    if (originalRequest.skipAuth || refreshing) {
      if (refreshing) {
        useUserInfoStore.getState().clearUserInfo();
        return Promise.reject(requestError(text));
      }
      return Promise.reject(requestError(text, !originalRequest.skipGlobalErrorToast));
    }

    if (!useUserInfoStore.getState().user || !useUserInfoStore.getState().accessToken) {
      return Promise.reject(requestError(text));
    }

    if (originalRequest._retry) {
      useUserInfoStore.getState().clearUserInfo();
      return Promise.reject(requestError('登录已过期', !originalRequest.skipGlobalErrorToast));
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({
          resolve: (token) => {
            resolve(replay(originalRequest, token));
          },
          reject,
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;
    try {
      const body = await userService.refresh();
      const accessToken = body.data?.accessToken;
      const { user, accessToken: currentToken, setAccessToken, clearUserInfo } = useUserInfoStore.getState();
      if (!accessToken || !user || !currentToken) {
        clearUserInfo();
        const refreshError = requestError(body.msg || '登录已过期');
        processQueue(refreshError, null);
        return await Promise.reject(refreshError);
      }
      setAccessToken(accessToken);
      processQueue(null, accessToken);
      return await replay(originalRequest, accessToken);
    } catch (refreshError) {
      const normalized = refreshError instanceof Error ? refreshError : requestError(errorMessage(refreshError));
      useUserInfoStore.getState().clearUserInfo();
      processQueue(normalized, null);
      return await Promise.reject(normalized);
    } finally {
      isRefreshing = false;
    }
  },
);
//#endregion

export default request;

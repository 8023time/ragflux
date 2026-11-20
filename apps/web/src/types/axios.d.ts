import type { AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** 是否跳过身份验证,携带对应的 token 到请求头 */
    skipAuth?: boolean;
    /** 不弹出全局错误提示。HTTP 非 2xx 和业务 code 非 0 都跳过，由调用方自行处理。 */
    skipGlobalErrorToast?: boolean;
  }

  interface InternalAxiosRequestConfig {
    /** 是否已经重试过，避免无限循环 */
    _retry?: boolean;
  }
}

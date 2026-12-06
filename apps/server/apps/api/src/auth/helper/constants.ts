/** 验证码 TTL */
export const CODE_TTL_SECONDS = 5 * 60;
/** 验证码冷却期 */
export const RESEND_COOLDOWN_SECONDS = 60;
/** 验证码失败次数上限 */
export const CODE_ATTEMPTS_LIMIT = 5;
/** 发送验证码次数上限 */
export const SEND_CODE_HOURLY_LIMIT = 10;
/** 发送验证码次数上线时间窗口 */
export const SEND_CODE_HOURLY_WINDOW_SECONDS = 60 * 60;
/** 刷新 token 最大年龄 */
export const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export const RedisKeys = {
  /** 验证码 */
  code: (email: string) => `auth:code:${email}`,
  /** 验证码冷却期 */
  cooldown: (email: string) => `auth:code:cooldown:${email}`,
  /** 验证码失败次数 */
  attempts: (email: string) => `auth:code:attempts:${email}`,
  /** 发送验证码次数 */
  sendCodeRate: (email: string) => `auth:code:rate:${email}`,
};

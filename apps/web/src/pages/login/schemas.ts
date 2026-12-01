import { z } from 'zod';
import { LOGIN_CODE_LENGTH } from '@/constants/login';

export const emailSchema = z.string().trim().min(1, '请输入邮箱').toLowerCase().pipe(z.email('请输入正确的邮箱地址'));

export const loginSchema = z.object({
  email: emailSchema,
  code: z
    .string()
    .trim()
    .regex(new RegExp(`^\\d{${LOGIN_CODE_LENGTH}}$`), `请输入 ${LOGIN_CODE_LENGTH} 位数字验证码`),
});

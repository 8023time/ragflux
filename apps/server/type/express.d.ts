import type { AuthUser } from '@libs/shared/auth';

declare module 'express' {
  interface Request {
    user: AuthUser;
  }
}

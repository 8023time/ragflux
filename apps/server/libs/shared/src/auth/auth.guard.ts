import { CanActivate, ExecutionContext, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import type { AuthUser } from './auth.service';
import { AuthService } from './auth.service';
import type { Request } from 'express';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const authorization = req.headers.authorization;

    // 严格按 Bearer 前缀解析，避免 replace 误改非标准头。
    if (!authorization?.startsWith('Bearer ')) {
      this.logger.warn(`鉴权失败: 缺少 Authorization header`);
      throw new UnauthorizedException('未授权');
    }

    const token = authorization.slice('Bearer '.length);
    const payload = this.authService.verifyToken(token);
    if (!payload || payload.tokenType !== 'access') {
      this.logger.warn(`鉴权失败: token 无效`);
      throw new UnauthorizedException('token 过期或无效');
    }

    // 将用户信息保存在请求中
    req.user = {
      userId: payload.userId,
    };
    return true;
  }
}

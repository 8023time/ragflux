import { Module } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { DatabaseModule } from '@libs/shared/database';
import { ResponseModule } from '@libs/shared/common';
import { AuthModule as AuthLibModule } from '@libs/shared/auth';
import { MailModule } from '@libs/shared/mail';
import { RedisModule } from '@libs/shared/redis';
import { AuthRepository } from './auth.repository.js';

@Module({
  imports: [AuthLibModule, DatabaseModule, ResponseModule, MailModule, RedisModule],
  controllers: [AuthController],
  providers: [AuthService, AuthRepository],
})
export class AuthModule {}

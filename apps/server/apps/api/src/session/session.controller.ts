/**
 * 会话和历史消息。用户编号来自登录态，不从请求体读取。
 */
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ParseIdPipe } from '@libs/shared/common';
import { AuthGuard } from '@libs/shared/auth';
import { CreateSessionDto } from './dto/create-session.dto.js';
import { ListSessionDto } from './dto/list-session.dto.js';
import { UpdateSessionDto } from './dto/update-session.dto.js';
import { SessionService } from './session.service.js';

@Controller('sessions')
@UseGuards(AuthGuard)
export class SessionController {
  constructor(private readonly sessionService: SessionService) {}

  @Get()
  list(@Req() req: Request, @Query() query: ListSessionDto) {
    return this.sessionService.list(req.user.userId, query.datasetId);
  }

  @Post()
  create(@Req() req: Request, @Body() body: CreateSessionDto) {
    return this.sessionService.create(req.user.userId, body);
  }

  @Patch(':sessionId')
  rename(@Req() req: Request, @Param('sessionId', ParseIdPipe) sessionId: string, @Body() body: UpdateSessionDto) {
    return this.sessionService.rename(req.user.userId, sessionId, body);
  }

  @Delete(':sessionId')
  remove(@Req() req: Request, @Param('sessionId', ParseIdPipe) sessionId: string) {
    return this.sessionService.remove(req.user.userId, sessionId);
  }

  @Get(':sessionId/messages')
  messages(@Req() req: Request, @Param('sessionId', ParseIdPipe) sessionId: string) {
    return this.sessionService.messages(req.user.userId, sessionId);
  }
}

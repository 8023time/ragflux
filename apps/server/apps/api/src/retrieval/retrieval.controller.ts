/**
 * POST /retrieval/test。按条件召回后分页返回分块。
 */
import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AuthGuard } from '@libs/shared/auth';
import { RetrievalTestDto } from './dto/retrieval-test.dto.js';
import { RetrievalService } from './retrieval.service.js';

@Controller('retrieval')
@UseGuards(AuthGuard)
export class RetrievalController {
  constructor(private readonly retrievalService: RetrievalService) {}

  @Post('test')
  test(@Req() req: Request, @Body() body: RetrievalTestDto) {
    return this.retrievalService.test(req.user.userId, body);
  }
}

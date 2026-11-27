/**
 * 分块列表和修改。编号由解析流水线生成。
 */
import { Body, Controller, Get, Param, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ParseIdPipe } from '@libs/shared/common';
import { AuthGuard } from '@libs/shared/auth';
import { ChunkService } from './chunk.service.js';
import { UpdateChunkDto } from './dto/update-chunk.dto.js';

@Controller()
@UseGuards(AuthGuard)
export class ChunkController {
  constructor(private readonly chunkService: ChunkService) {}

  @Get('documents/:documentId/chunks')
  list(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string) {
    return this.chunkService.list(req.user.userId, documentId);
  }

  @Put('chunks/:chunkId')
  update(@Req() req: Request, @Param('chunkId') chunkId: string, @Body() body: UpdateChunkDto) {
    return this.chunkService.update(req.user.userId, chunkId, body);
  }
}

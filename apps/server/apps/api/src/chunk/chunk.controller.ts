/**
 * 分块分页查询、单个修改和批量启停。编号由解析流水线生成。
 */
import { Body, Controller, Get, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ParseIdPipe } from '@libs/shared/common';
import { AuthGuard } from '@libs/shared/auth';
import { ChunkService } from './chunk.service.js';
import { BatchUpdateChunkDto } from './dto/batch-update-chunk.dto.js';
import { ListChunkDto } from './dto/list-chunk.dto.js';
import { UpdateChunkDto } from './dto/update-chunk.dto.js';

@Controller()
@UseGuards(AuthGuard)
export class ChunkController {
  constructor(private readonly chunkService: ChunkService) {}

  @Get('documents/:documentId/chunks')
  list(@Req() req: Request, @Param('documentId', ParseIdPipe) documentId: string, @Query() query: ListChunkDto) {
    return this.chunkService.list(req.user.userId, documentId, query);
  }

  @Put('chunks/batch')
  batchUpdate(@Req() req: Request, @Body() body: BatchUpdateChunkDto) {
    return this.chunkService.batchUpdate(req.user.userId, body);
  }

  @Put('chunks/:chunkId')
  update(@Req() req: Request, @Param('chunkId') chunkId: string, @Body() body: UpdateChunkDto) {
    return this.chunkService.update(req.user.userId, chunkId, body);
  }
}

/**
 * 当前用户的对话模型。密钥只以提示形式返回。
 */
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ParseIdPipe } from '@libs/shared/common';
import { AuthGuard } from '@libs/shared/auth';
import { CreateChatModelDto } from './dto/create-chat-model.dto.js';
import { ListChatModelDto } from './dto/list-chat-model.dto.js';
import { UpdateChatModelDto } from './dto/update-chat-model.dto.js';
import { ModelService } from './model.service.js';

@Controller('chat-models')
@UseGuards(AuthGuard)
export class ChatModelController {
  constructor(private readonly modelService: ModelService) {}

  @Get()
  list(@Req() req: Request, @Query() query: ListChatModelDto) {
    return this.modelService.listChat(req.user.userId, query);
  }

  @Post()
  create(@Req() req: Request, @Body() body: CreateChatModelDto) {
    return this.modelService.createChat(req.user.userId, body);
  }

  @Patch(':id')
  update(@Req() req: Request, @Param('id', ParseIdPipe) id: string, @Body() body: UpdateChatModelDto) {
    return this.modelService.updateChat(req.user.userId, id, body);
  }

  @Delete(':id')
  remove(@Req() req: Request, @Param('id', ParseIdPipe) id: string) {
    return this.modelService.removeChat(req.user.userId, id);
  }
}

/**
 * 当前用户的视觉模型。密钥只以提示形式返回。
 */
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ParseIdPipe } from '@libs/shared/common';
import { AuthGuard } from '@libs/shared/auth';
import { CreateModelDto } from './dto/create-model.dto.js';
import { ListModelDto } from './dto/list-model.dto.js';
import { TestModelDto } from './dto/test-model.dto.js';
import { UpdateModelDto } from './dto/update-model.dto.js';
import { ModelKind, ModelService } from './model.service.js';

@Controller('vision-models')
@UseGuards(AuthGuard)
export class VisionModelController {
  constructor(private readonly modelService: ModelService) {}

  @Get()
  list(@Req() req: Request, @Query() query: ListModelDto) {
    return this.modelService.list(req.user.userId, ModelKind.Vision, query);
  }

  @Post()
  create(@Req() req: Request, @Body() body: CreateModelDto) {
    return this.modelService.create(req.user.userId, ModelKind.Vision, body);
  }

  @Post('test')
  test(@Body() body: TestModelDto) {
    return this.modelService.testVision(body);
  }

  @Patch(':id')
  update(@Req() req: Request, @Param('id', ParseIdPipe) id: string, @Body() body: UpdateModelDto) {
    return this.modelService.update(req.user.userId, ModelKind.Vision, id, body);
  }

  @Delete(':id')
  remove(@Req() req: Request, @Param('id', ParseIdPipe) id: string) {
    return this.modelService.remove(req.user.userId, ModelKind.Vision, id);
  }
}

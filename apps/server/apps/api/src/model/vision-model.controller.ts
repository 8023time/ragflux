/**
 * 当前用户的视觉模型。密钥只以提示形式返回。
 */
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ParseIdPipe } from '@libs/shared/common';
import { AuthGuard } from '@libs/shared/auth';
import { CreateVisionModelDto } from './dto/create-vision-model.dto.js';
import { ListVisionModelDto } from './dto/list-vision-model.dto.js';
import { UpdateVisionModelDto } from './dto/update-vision-model.dto.js';
import { ModelService } from './model.service.js';

@Controller('vision-models')
@UseGuards(AuthGuard)
export class VisionModelController {
  constructor(private readonly modelService: ModelService) {}

  /** GET /vision-models */
  @Get()
  list(@Req() req: Request, @Query() query: ListVisionModelDto) {
    return this.modelService.listVision(req.user.userId, query);
  }

  @Post()
  create(@Req() req: Request, @Body() body: CreateVisionModelDto) {
    return this.modelService.createVision(req.user.userId, body);
  }

  @Patch(':id')
  update(@Req() req: Request, @Param('id', ParseIdPipe) id: string, @Body() body: UpdateVisionModelDto) {
    return this.modelService.updateVision(req.user.userId, id, body);
  }

  @Delete(':id')
  remove(@Req() req: Request, @Param('id', ParseIdPipe) id: string) {
    return this.modelService.removeVision(req.user.userId, id);
  }
}

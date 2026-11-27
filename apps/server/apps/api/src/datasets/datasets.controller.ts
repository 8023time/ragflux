import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AuthGuard } from '@libs/shared/auth';
import { CreateDatasetDto } from './dto/create-dataset.dto.js';
import { ListDatasetDto } from './dto/list-dataset.dto.js';
import { DatasetsService } from './datasets.service.js';

@Controller('datasets')
@UseGuards(AuthGuard)
export class DatasetsController {
  constructor(private readonly datasetsService: DatasetsService) {}

  @Get()
  list(@Req() req: Request, @Query() query: ListDatasetDto) {
    return this.datasetsService.list(req.user.userId, query);
  }

  @Post()
  create(@Req() req: Request, @Body() body: CreateDatasetDto) {
    return this.datasetsService.create(req.user.userId, body);
  }
}

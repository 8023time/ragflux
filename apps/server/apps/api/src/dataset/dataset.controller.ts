import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ParseIdPipe } from '@libs/shared/common';
import { AuthGuard } from '@libs/shared/auth';
import { DatasetService } from './dataset.service.js';
import { CreateDatasetDto } from './dto/create-dataset.dto.js';
import { DeleteDatasetDto } from './dto/delete-dataset.dto.js';
import { ListDatasetDto } from './dto/list-dataset.dto.js';
import { UpdateDatasetDto } from './dto/update-dataset.dto.js';

@Controller('dataset')
@UseGuards(AuthGuard)
export class DatasetController {
  constructor(private readonly datasetService: DatasetService) {}

  @Get()
  list(@Req() req: Request, @Query() query: ListDatasetDto) {
    return this.datasetService.list(req.user.userId, query);
  }

  @Post()
  create(@Req() req: Request, @Body() body: CreateDatasetDto) {
    return this.datasetService.create(req.user.userId, body);
  }

  @Get(':datasetId')
  detail(@Req() req: Request, @Param('datasetId', ParseIdPipe) datasetId: string) {
    return this.datasetService.detail(req.user.userId, datasetId);
  }

  @Put(':datasetId')
  update(@Req() req: Request, @Param('datasetId', ParseIdPipe) datasetId: string, @Body() body: UpdateDatasetDto) {
    return this.datasetService.update(req.user.userId, datasetId, body);
  }

  @Delete(':datasetId')
  remove(@Req() req: Request, @Param() params: DeleteDatasetDto) {
    return this.datasetService.remove(req.user.userId, params.datasetId);
  }
}

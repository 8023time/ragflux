import { Body, Controller, Delete, Get, Param, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ParseIdPipe } from '@libs/shared/common';
import { AuthGuard } from '@libs/shared/auth';
import { DatasetService } from './dataset.service.js';
import { DeleteDatasetDto } from './dto/delete-dataset.dto.js';
import { UpdateDatasetDto } from './dto/update-dataset.dto.js';

@Controller('dataset')
@UseGuards(AuthGuard)
export class DatasetController {
  constructor(private readonly datasetService: DatasetService) {}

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

import { Module } from '@nestjs/common';
import { AuthModule } from '@libs/shared/auth';
import { ResponseModule } from '@libs/shared/common';
import { DatabaseModule } from '@libs/shared/database';
import { ModelModule } from '@app/api/model/model.module.js';
import { DatasetController } from './dataset.controller.js';
import { DatasetRepository } from './dataset.repository.js';
import { DatasetService } from './dataset.service.js';

@Module({
  imports: [AuthModule, DatabaseModule, ResponseModule, ModelModule],
  controllers: [DatasetController],
  providers: [DatasetService, DatasetRepository],
  exports: [DatasetService],
})
export class DatasetModule {}

import { Module } from '@nestjs/common';
import { AuthModule } from '@libs/shared/auth';
import { ResponseModule } from '@libs/shared/common';
import { DatabaseModule } from '@libs/shared/database';
import { AiModule } from '@libs/ai';
import { ModelModule } from '../model/model.module.js';
import { DatasetService } from './dataset.service.js';
import { DatasetController } from './dataset.controller.js';
import { DatasetRepository } from './dataset.repository.js';

@Module({
  imports: [AuthModule, DatabaseModule, ResponseModule, ModelModule, AiModule],
  controllers: [DatasetController],
  providers: [DatasetService, DatasetRepository],
  exports: [DatasetRepository],
})
export class DatasetModule {}

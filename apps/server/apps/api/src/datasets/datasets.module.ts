import { Module } from '@nestjs/common';
import { AuthModule } from '@libs/shared/auth';
import { ResponseModule } from '@libs/shared/common';
import { DatabaseModule } from '@libs/shared/database';
import { AiModule } from '@libs/ai';
import { DatasetsController } from './datasets.controller.js';
import { DatasetsRepository } from './datasets.repository.js';
import { DatasetsService } from './datasets.service.js';

@Module({
  imports: [AuthModule, DatabaseModule, ResponseModule, AiModule],
  controllers: [DatasetsController],
  providers: [DatasetsService, DatasetsRepository],
})
export class DatasetsModule {}

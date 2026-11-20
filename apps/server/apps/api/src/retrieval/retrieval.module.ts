import { Module } from '@nestjs/common';
import { AuthModule } from '@libs/shared/auth';
import { ResponseModule } from '@libs/shared/common';
import { AiModule } from '@libs/ai';
import { RagModule } from '@libs/rag';
import { DatasetModule } from '../dataset/dataset.module.js';
import { ModelModule } from '../model/model.module.js';
import { RetrievalController } from './retrieval.controller.js';
import { RetrievalService } from './retrieval.service.js';

@Module({
  imports: [AuthModule, ResponseModule, AiModule, RagModule, DatasetModule, ModelModule],
  controllers: [RetrievalController],
  providers: [RetrievalService],
})
export class RetrievalModule {}

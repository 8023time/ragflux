import { Module } from '@nestjs/common';
import { AuthModule } from '@libs/shared/auth';
import { ResponseModule } from '@libs/shared/common';
import { DatabaseModule } from '@libs/shared/database';
import { RedisModule } from '@libs/shared/redis';
import { StorageModule } from '@libs/shared/storage';
import { DatasetModule } from '@app/api/dataset/dataset.module.js';
import { DocumentController } from './document.controller.js';
import { DocumentRepository } from './document.repository.js';
import { DocumentService } from './document.service.js';

@Module({
  imports: [AuthModule, DatabaseModule, ResponseModule, StorageModule, RedisModule, DatasetModule],
  controllers: [DocumentController],
  providers: [DocumentService, DocumentRepository],
  exports: [DocumentService],
})
export class DocumentModule {}

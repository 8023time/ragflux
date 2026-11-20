import { Module } from '@nestjs/common';
import { AiModule } from '@libs/ai';
import { DatabaseModule } from '@libs/shared/database';
import { RedisModule } from '@libs/shared/redis';
import { StorageModule } from '@libs/shared/storage';
import { RagService } from './rag.service.js';

@Module({
  imports: [DatabaseModule, StorageModule, AiModule, RedisModule],
  providers: [RagService],
  exports: [RagService],
})
export class RagModule {}

import { Module } from '@nestjs/common';
import { AppConfigModule } from '@libs/shared/config';
import { RagModule } from '@libs/rag';
import { QueueModule } from '@libs/shared/queue';
import { WorkerService } from './worker.service.js';

@Module({
  imports: [AppConfigModule, QueueModule, RagModule],
  providers: [WorkerService],
})
export class WorkerModule {}

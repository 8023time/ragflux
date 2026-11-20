/**
 * 消费文档解析消息并执行文档流水线。
 * 过期的 parseVersion 由流水线丢弃。这里不提供业务 HTTP。
 */
import { Injectable, OnModuleInit } from '@nestjs/common';
import { RagService } from '@libs/rag';
import { QueueService } from '@libs/shared/queue';

@Injectable()
export class WorkerService implements OnModuleInit {
  constructor(
    private readonly queue: QueueService,
    private readonly engine: RagService,
  ) {}

  onModuleInit() {
    this.queue.consume((message) => this.engine.runDocument(message));
  }
}

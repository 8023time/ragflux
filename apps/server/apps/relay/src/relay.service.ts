/**
 * 轮询 t_outbox，把到期的 document.parse 消息发布到 RabbitMQ。
 * 同一时间只跑一个 Relay。发布成功标为 published；失败增加次数并推迟 nextAttemptAt。
 * 超过次数后标为 failed，并把仍停在 pending 的文档标为失败。正文不进队列。
 */
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DatabaseService } from '@libs/shared/database';
import { DOCUMENT_PARSE_TOPIC, QueueService, readDocumentParseMessage } from '@libs/shared/queue';

const POLL_MS = 2_000;
const BATCH = 20;
const MAX_PUBLISH_ATTEMPTS = 8;

@Injectable()
export class RelayService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RelayService.name);
  private timer: NodeJS.Timeout | null = null;
  private ticking = false;
  private reclaimed = false;

  constructor(
    private readonly database: DatabaseService,
    private readonly queue: QueueService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      this.tick();
    }, POLL_MS);
    this.tick();
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  /** 进程中途退出会把行留在 publishing。先退回 pending，再开始投递。 */
  private async resetPublishing() {
    await this.database.client.orm.public.Outbox.where((row) => row.status.eq('publishing')).update({
      status: 'pending',
    });
    this.logger.log('已将未完成的 Outbox 发布退回 pending');
  }

  private async tick() {
    if (this.ticking) {
      return;
    }
    this.ticking = true;
    try {
      if (!this.reclaimed) {
        await this.resetPublishing();
        this.reclaimed = true;
      }
      const now = new Date().toISOString();
      const rows = await this.database.client.orm.public.Outbox.where((row) => row.status.eq('pending'))
        .where((row) => row.topic.eq(DOCUMENT_PARSE_TOPIC))
        .where((row) => row.nextAttemptAt.lte(now))
        .orderBy((row) => row.id.asc())
        .limit(BATCH)
        .all();
      for (const row of rows) {
        await this.publishRow(row.id, row.payload, row.publishAttempts);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`扫描 Outbox 失败: ${message}`);
    } finally {
      this.ticking = false;
    }
  }

  private async publishRow(id: number, payload: unknown, publishAttempts: number) {
    const claimed = await this.database.client.orm.public.Outbox.where((row) => row.id.eq(id))
      .where((row) => row.status.eq('pending'))
      .where((row) => row.publishAttempts.eq(publishAttempts))
      .update({ status: 'publishing' });
    if (!firstRow(claimed)) {
      return;
    }

    const message = readDocumentParseMessage(payload);
    if (!message) {
      await this.database.client.orm.public.Outbox.where((row) => row.id.eq(id)).update({
        status: 'failed',
        lastError: '消息格式不正确',
      });
      return;
    }

    try {
      await this.queue.publish(message);
      await this.database.client.orm.public.Outbox.where((row) => row.id.eq(id)).update({
        status: 'published',
        publishedAt: new Date().toISOString(),
        lastError: null,
      });
    } catch (error) {
      const attempts = publishAttempts + 1;
      const reason = (error instanceof Error ? error.message : '发布失败').slice(0, 500);
      try {
        if (attempts >= MAX_PUBLISH_ATTEMPTS) {
          await this.giveUp(id, message.documentId, message.parseVersion, attempts, reason);
          return;
        }
        const delayMs = Math.min(300, 5 * 2 ** Math.max(0, attempts - 1)) * 1000;
        await this.database.client.orm.public.Outbox.where((row) => row.id.eq(id)).update({
          status: 'pending',
          publishAttempts: attempts,
          lastError: reason,
          nextAttemptAt: new Date(Date.now() + delayMs).toISOString(),
        });
        this.logger.warn(`Outbox 发布失败 id=${id} attempts=${attempts}: ${reason}`);
      } catch (updateError) {
        const text = updateError instanceof Error ? updateError.message : String(updateError);
        this.logger.error(`Outbox 失败状态写入失败 id=${id}: ${text}`);
        await this.database.client.orm.public.Outbox.where((row) => row.id.eq(id))
          .where((row) => row.status.eq('publishing'))
          .update({
            status: 'pending',
            nextAttemptAt: new Date(Date.now() + POLL_MS).toISOString(),
          })
          .catch(() => undefined);
      }
    }
  }

  /** 发布不再重试。文档若还停在这一版的 pending，标为失败，避免进度一直为 0。 */
  private async giveUp(id: number, documentId: string, parseVersion: number, attempts: number, reason: string) {
    await this.database.client.orm.public.Document.where((row) => row.id.eq(documentId))
      .where((row) => row.parseVersion.eq(parseVersion))
      .where((row) => row.status.eq('pending'))
      .update({ status: 'failed', lastError: reason, parseError: reason });
    await this.database.client.orm.public.Outbox.where((row) => row.id.eq(id)).update({
      status: 'failed',
      publishAttempts: attempts,
      lastError: reason,
    });
    this.logger.warn(`Outbox 放弃发布 id=${id} documentId=${documentId} attempts=${attempts}: ${reason}`);
  }
}

function firstRow<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value ?? null;
}

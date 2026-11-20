/**
 * Relay 发布、Worker 消费。API 不导入本模块，因此不会连接 RabbitMQ。
 * 发布使用 confirm，broker 确认落盘后才返回。连接失败时按间隔重试，不挡住进程监听端口。
 * 处理失败或解析锁被占用时，消息进入延时队列，到期后由死信回到主队列。
 */
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { connect, type ChannelModel, type ConfirmChannel, type ConsumeMessage } from 'amqplib';
import type { AppConfig } from '@libs/shared/config';
import {
  DOCUMENT_PARSE_RETRY_DELAY_MS,
  DOCUMENT_PARSE_RETRY_TOPIC,
  DOCUMENT_PARSE_TOPIC,
  isDocumentParseBusy,
  type DocumentParseMessage,
  readDocumentParseMessage,
} from './document-parse.js';

const RECONNECT_MS = 5_000;
const MAX_FAILURE_RETRIES = 5;
const MAX_BUSY_RETRIES = 40;

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private connection: ChannelModel | null = null;
  private channel: ConfirmChannel | null = null;
  private consumer: ((message: DocumentParseMessage) => Promise<void>) | null = null;
  private consuming = false;
  private connecting = false;
  private closed = false;
  private reconnectTimer: NodeJS.Timeout | null = null;

  constructor(private readonly configService: ConfigService<AppConfig, true>) {}

  onModuleInit() {
    void this.connect();
  }

  async onModuleDestroy() {
    this.closed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
    this.channel = null;
    this.connection = null;
  }

  /** Worker 注册消费。连接尚未就绪时先记下处理函数，连上后再订阅。 */
  consume(handler: (message: DocumentParseMessage) => Promise<void>) {
    this.consumer = handler;
    void this.ensureConsumer();
  }

  /** Relay 发布一条解析消息。未连接或 broker 未确认时抛错，由 Outbox 记录下次重试。 */
  async publish(message: DocumentParseMessage): Promise<void> {
    const channel = this.channel;
    if (!channel) {
      throw new Error('队列未连接');
    }
    const sent = channel.sendToQueue(DOCUMENT_PARSE_TOPIC, Buffer.from(JSON.stringify(message)), {
      persistent: true,
      contentType: 'application/json',
    });
    if (!sent) {
      await new Promise<void>((resolve) => channel.once('drain', () => resolve()));
    }
    await channel.waitForConfirms();
  }

  private async connect() {
    if (this.closed || this.connection || this.connecting) {
      return;
    }
    this.connecting = true;
    let connection: ChannelModel | null = null;
    try {
      const url = this.configService.get('queue', { infer: true }).url;
      connection = await connect(url);
      connection.on('error', (error: Error) => {
        this.logger.error(`RabbitMQ 连接错误: ${error.message}`);
      });
      connection.on('close', () => {
        if (this.connection === connection) {
          this.connection = null;
          this.channel = null;
          this.consuming = false;
        }
        this.scheduleReconnect();
      });
      const channel = await connection.createConfirmChannel();
      channel.on('error', (error: Error) => {
        this.logger.error(`RabbitMQ 通道错误: ${error.message}`);
      });
      channel.on('close', () => {
        if (this.channel === channel) {
          this.channel = null;
          this.consuming = false;
        }
        // 通道断开后连接上的消费已经失效，关掉连接让重连重新声明队列。
        if (!this.closed) {
          void connection?.close().catch(() => undefined);
        }
      });
      await channel.assertQueue(DOCUMENT_PARSE_TOPIC, { durable: true });
      await channel.assertQueue(DOCUMENT_PARSE_RETRY_TOPIC, {
        durable: true,
        arguments: {
          'x-message-ttl': DOCUMENT_PARSE_RETRY_DELAY_MS,
          'x-dead-letter-exchange': '',
          'x-dead-letter-routing-key': DOCUMENT_PARSE_TOPIC,
        },
      });
      this.connection = connection;
      this.channel = channel;
      this.logger.log('RabbitMQ 已连接');
      await this.ensureConsumer();
    } catch (error) {
      await connection?.close().catch(() => undefined);
      this.connection = null;
      this.channel = null;
      this.consuming = false;
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`RabbitMQ 连接失败: ${message}`);
      this.scheduleReconnect();
    } finally {
      this.connecting = false;
    }
  }

  private scheduleReconnect() {
    if (this.closed || this.reconnectTimer) {
      return;
    }
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.connect();
    }, RECONNECT_MS);
  }

  private async ensureConsumer() {
    const channel = this.channel;
    if (!channel || !this.consumer || this.consuming) {
      return;
    }
    this.consuming = true;
    try {
      await channel.prefetch(1);
      const handler = this.consumer;
      await channel.consume(DOCUMENT_PARSE_TOPIC, (msg) => {
        if (!msg) {
          return;
        }
        void this.handle(msg, handler);
      });
    } catch (error) {
      this.consuming = false;
      throw error;
    }
  }

  private async handle(msg: ConsumeMessage, handler: (message: DocumentParseMessage) => Promise<void>) {
    const channel = this.channel;
    if (!channel) {
      return;
    }
    const message = readDocumentParseMessage(parseJson(msg.content.toString()));
    if (!message) {
      channel.ack(msg);
      this.logger.warn('丢弃无法识别的解析消息');
      return;
    }
    try {
      await handler(message);
      channel.ack(msg);
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      if (isDocumentParseBusy(error)) {
        this.logger.warn(`文档正在解析，稍后重试 documentId=${message.documentId}`);
      } else {
        this.logger.error(`解析消息处理失败 documentId=${message.documentId}: ${text}`);
      }
      try {
        await this.defer(msg, isDocumentParseBusy(error));
      } catch (deferError) {
        const reason = deferError instanceof Error ? deferError.message : String(deferError);
        this.logger.error(`解析消息延时重试失败 documentId=${message.documentId}: ${reason}`);
        this.channel?.nack(msg, false, true);
      }
    }
  }

  /** 确认写入延时队列后再 ack。超过次数则丢弃，避免失败消息无限循环。 */
  private async defer(msg: ConsumeMessage, busy: boolean) {
    const channel = this.channel;
    if (!channel) {
      throw new Error('队列未连接');
    }
    const headers = msg.properties.headers;
    const retryCount = headerCount(headers, 'x-retry-count');
    const busyCount = headerCount(headers, 'x-busy-count');
    const nextRetry = busy ? retryCount : retryCount + 1;
    const nextBusy = busy ? busyCount + 1 : busyCount;
    if ((!busy && nextRetry > MAX_FAILURE_RETRIES) || (busy && nextBusy > MAX_BUSY_RETRIES)) {
      channel.nack(msg, false, false);
      this.logger.error(`解析消息重试次数已用尽 busy=${busy}`);
      return;
    }
    const sent = channel.sendToQueue(DOCUMENT_PARSE_RETRY_TOPIC, msg.content, {
      persistent: true,
      contentType: 'application/json',
      headers: retryHeaders(headers, nextRetry, nextBusy),
    });
    if (!sent) {
      await new Promise<void>((resolve) => channel.once('drain', () => resolve()));
    }
    await channel.waitForConfirms();
    channel.ack(msg);
  }
}

function headerCount(headers: ConsumeMessage['properties']['headers'], key: string): number {
  if (!headers) {
    return 0;
  }
  const value = headers[key];
  const count = typeof value === 'number' ? value : Number(value);
  return Number.isInteger(count) && count > 0 ? count : 0;
}

function retryHeaders(
  headers: ConsumeMessage['properties']['headers'],
  retryCount: number,
  busyCount: number,
): Record<string, unknown> {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(headers ?? {})) {
    if (key === 'x-death' || key.startsWith('x-first-death-')) {
      continue;
    }
    next[key] = value;
  }
  next['x-retry-count'] = retryCount;
  next['x-busy-count'] = busyCount;
  return next;
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

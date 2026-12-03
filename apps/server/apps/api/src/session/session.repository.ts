/**
 * 读写 t_session、t_message、t_message_citation。
 * 删除会话时同时删掉它的消息和引用。
 */
import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import type { AppConfig } from '@libs/shared/config';
import { createId } from '@libs/shared/common';
import { DatabaseService } from '@libs/shared/database';

export type CitationInput = {
  position: number;
  chunkId: string;
  score: number;
  documentId: string;
  documentName: string;
  pageNumber: number;
  elementType: string;
  chunkIndex: number;
};

@Injectable()
export class SessionRepository implements OnModuleInit {
  private readonly pool: Pool;

  constructor(
    private readonly database: DatabaseService,
    config: ConfigService<AppConfig>,
  ) {
    const db = config.getOrThrow('database');
    this.pool = new Pool({
      host: db.host,
      port: db.port,
      user: db.user,
      password: db.password,
      database: db.database,
    });
  }

  /** 启动时确保引用表的定位列存在。分块重解析会重建分块，引用因此存快照列而非外键。
   * @returns 执行完成的 Promise
   */
  async onModuleInit() {
    await this.pool.query(`
      ALTER TABLE t_message_citation
        ADD COLUMN IF NOT EXISTS document_id TEXT,
        ADD COLUMN IF NOT EXISTS document_name TEXT,
        ADD COLUMN IF NOT EXISTS page_number INTEGER,
        ADD COLUMN IF NOT EXISTS element_type TEXT,
        ADD COLUMN IF NOT EXISTS chunk_index INTEGER
    `);
    await this.pool.end();
  }

  /** 查询当前用户的会话，可按知识库筛选。只选择侧边栏用到的列。
   * @param userId 当前用户编号
   * @param datasetId 可选知识库编号
   * @returns 会话列表
   */
  listByUser(userId: string, datasetId?: string) {
    const query = this.database.client.orm.public.Session.where((row) => row.userId.eq(userId));
    const scoped = datasetId === undefined ? query : query.where((row) => row.datasetId.eq(datasetId));
    return scoped
      .orderBy((row) => row.id.desc())
      .select('id', 'datasetId', 'title', 'status')
      .all();
  }

  /** 查询当前用户的指定会话。
   * @param userId 当前用户编号
   * @param sessionId 会话编号
   * @returns 会话记录，不存在时返回 null
   */
  findByUser(userId: string, sessionId: string) {
    return this.database.client.orm.public.Session.where((row) => row.userId.eq(userId))
      .where((row) => row.id.eq(sessionId))
      .first();
  }

  /**
   * 创建正式会话。
   * 编号在这里用 createId 生成，不使用前端的临时编号。
   * @param data 会话数据，包含用户、知识库和会话名称
   * @returns 新建的会话记录
   */
  create(data: { userId: string; datasetId: string; title: string }) {
    return this.database.client.orm.public.Session.create({ id: createId(), ...data });
  }

  /** 更新当前用户会话标题。
   * @param userId 当前用户编号
   * @param sessionId 会话编号
   * @param title 新标题
   * @returns 更新后的记录，不存在时返回 null
   */
  async updateTitle(userId: string, sessionId: string, title: string) {
    const updated = await this.database.client.orm.public.Session.where((row) => row.userId.eq(userId))
      .where((row) => row.id.eq(sessionId))
      .update({ title });
    return firstRow(updated);
  }

  /** 在事务中删除会话及其消息引用。
   * @param sessionId 会话编号
   * @returns 删除完成的 Promise
   */
  async deleteSession(sessionId: string) {
    await this.database.client.transaction(async (tx) => {
      const messages = await tx.orm.public.Message.where((row) => row.sessionId.eq(sessionId))
        .select('id')
        .all();
      const messageIds = messages.map((message) => message.id);
      if (messageIds.length > 0) {
        await tx.orm.public.MessageCitation.where((row) => row.messageId.in(messageIds)).delete();
      }
      await tx.orm.public.Message.where((row) => row.sessionId.eq(sessionId)).delete();
      await tx.orm.public.Session.where((row) => row.id.eq(sessionId)).delete();
    });
  }

  /** 查询会话消息。只选择正文展示用到的列。
   * @param sessionId 会话编号
   * @returns 按时间顺序排列的消息列表
   */
  listMessages(sessionId: string) {
    return this.database.client.orm.public.Message.where((row) => row.sessionId.eq(sessionId))
      .orderBy((row) => row.id.asc())
      .select('id', 'role', 'content')
      .all();
  }

  /** 判断指定知识库是否存在没有消息的有效会话。批量查出有消息的会话，避免逐会话查询。
   * @param userId 当前用户编号
   * @param datasetId 知识库编号
   * @returns 存在空会话时为 true
   */
  async hasEmptySession(userId: string, datasetId: string) {
    const sessions = await this.listByUser(userId, datasetId);
    const activeIds = sessions.filter((session) => session.status === 1).map((session) => session.id);
    if (activeIds.length === 0) return false;
    const messages = await this.database.client.orm.public.Message.where((row) =>
      row.sessionId.in(activeIds),
    )
      .select('sessionId')
      .all();
    const withMessages = new Set(messages.map((message) => message.sessionId));
    return activeIds.some((id) => !withMessages.has(id));
  }

  /** 查询消息引用。
   * @param messageIds 消息编号列表
   * @returns 按引用位置排列的引用列表
   */
  listCitations(messageIds: string[]) {
    return this.database.client.orm.public.MessageCitation.where((row) => row.messageId.in(messageIds))
      .orderBy((row) => row.position.asc())
      .all();
  }

  /** 创建消息记录。
   * @param data 消息数据
   * @returns 新建的消息记录
   */
  createMessage(data: { sessionId: string; role: string; content: string }) {
    return this.database.client.orm.public.Message.create({ id: createId(), ...data });
  }

  /** 在事务中创建助手消息及其引用。
   * @param sessionId 会话编号
   * @param content 助手消息内容
   * @param citations 消息引用
   * @returns 新建的助手消息
   */
  async createAssistantMessage(sessionId: string, content: string, citations: CitationInput[]) {
    return this.database.client.transaction(async (tx) => {
      const message = await tx.orm.public.Message.create({ id: createId(), sessionId, role: 'assistant', content });
      for (const citation of citations) {
        await tx.orm.public.MessageCitation.create({
          messageId: message.id,
          position: citation.position,
          chunkId: citation.chunkId,
          score: citation.score,
          documentId: citation.documentId,
          documentName: citation.documentName,
          pageNumber: citation.pageNumber,
          elementType: citation.elementType,
          chunkIndex: citation.chunkIndex,
        });
      }
      return message;
    });
  }
}

function firstRow<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value ?? null;
}

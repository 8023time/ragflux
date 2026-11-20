import { Module } from '@nestjs/common';
import { AuthModule } from '@libs/shared/auth';
import { AiModule } from '@libs/ai';
import { RagModule } from '@libs/rag';
import { DatasetModule } from '../dataset/dataset.module.js';
import { ModelModule } from '../model/model.module.js';
import { SessionModule } from '../session/session.module.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';

@Module({
  imports: [AuthModule, AiModule, RagModule, DatasetModule, ModelModule, SessionModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}

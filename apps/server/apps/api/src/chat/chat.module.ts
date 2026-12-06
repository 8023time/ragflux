import { Module } from '@nestjs/common';
import { AuthModule } from '@libs/shared/auth';
import { RagModule } from '@libs/rag';
import { DatasetModule } from '@app/api/dataset/dataset.module.js';
import { ModelModule } from '@app/api/model/model.module.js';
import { SessionModule } from '@app/api/session/session.module.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';

@Module({
  imports: [AuthModule, RagModule, DatasetModule, ModelModule, SessionModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}

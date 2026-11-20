import { Module } from '@nestjs/common';
import { ChatService } from './chat/chat.service.js';
import { EmbeddingService } from './embedding/embedding.service.js';
import { VisionService } from './vision/vision.service.js';

@Module({
  providers: [EmbeddingService, ChatService, VisionService],
  exports: [EmbeddingService, ChatService, VisionService],
})
export class AiModule {}

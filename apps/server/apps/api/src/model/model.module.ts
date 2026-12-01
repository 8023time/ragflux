import { Module } from '@nestjs/common';
import { AuthModule } from '@libs/shared/auth';
import { ResponseModule } from '@libs/shared/common';
import { DatabaseModule } from '@libs/shared/database';
import { AiModule } from '@libs/ai';
import { ChatModelController } from './chat-model.controller.js';
import { EmbedModelController } from './embed-model.controller.js';
import { ModelTestController } from './model-test.controller.js';
import { ModelRepository } from './model.repository.js';
import { ModelService } from './model.service.js';
import { VisionModelController } from './vision-model.controller.js';

@Module({
  imports: [AuthModule, DatabaseModule, ResponseModule, AiModule],
  controllers: [ChatModelController, EmbedModelController, VisionModelController, ModelTestController],
  providers: [ModelService, ModelRepository],
  exports: [ModelRepository],
})
export class ModelModule {}

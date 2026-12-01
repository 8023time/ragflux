/**
 * 用未保存的外部连接信息测试对话、嵌入和视觉模型。
 * 测试成功即可，不写 t_user_model。
 */
import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@libs/shared/auth';
import { TestChatModelDto } from './dto/test-chat-model.dto.js';
import { TestEmbedModelDto } from './dto/test-embed-model.dto.js';
import { TestVisionModelDto } from './dto/test-vision-model.dto.js';
import { ModelService } from './model.service.js';

@Controller('models')
@UseGuards(AuthGuard)
export class ModelTestController {
  constructor(private readonly modelService: ModelService) {}

  /** POST /models/test-chat */
  @Post('test-chat')
  testChat(@Body() body: TestChatModelDto) {
    return this.modelService.testChat(body);
  }

  @Post('test-embed')
  testEmbed(@Body() body: TestEmbedModelDto) {
    return this.modelService.testEmbed(body);
  }

  @Post('test-vision')
  testVision(@Body() body: TestVisionModelDto) {
    return this.modelService.testVision(body);
  }
}

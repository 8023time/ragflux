/**
 * 连通性测试，以及读取配置中的默认嵌入、视觉模型标识。
 * 测试成功即可，不写 t_user_model。
 */
import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@libs/shared/auth';
import { TestEmbedModelDto } from './dto/test-embed-model.dto.js';
import { TestVisionModelDto } from './dto/test-vision-model.dto.js';
import { ModelService } from './model.service.js';

@Controller('models')
@UseGuards(AuthGuard)
export class ModelTestController {
  constructor(private readonly modelService: ModelService) {}

  @Get('defaults')
  defaults() {
    return this.modelService.defaults();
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

import { HumanMessage } from '@langchain/core/messages';
import { Injectable } from '@nestjs/common';
import { chatModel, guard, messageText } from '../ai.helper.js';
import type { ModelEndpoint } from '../ai.type.js';

const TEST_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAGQAAABLCAAAAACjc31rAAAAX0lEQVR4nO3UsQ3AIAwEQO+/dChRJEAuIhTDfYcNfx3xbEhAIBAIBAL5DxLvjLaJGaQSkmhYHyEXIOt+yIlIoh9yIjK9DLkASUiQIkh/N/09sjNIOeTDQCAQCAQC2Y40uixFKUUYoNUAAAAASUVORK5CYII=';

/**
 * 视觉调用。图片文档的描述由 RAG 引擎写入分块内容，原文仍在对象存储。
 * 地址由调用方传入，来自用户登记并绑定到知识库的外部模型。
 * 失败时只抛出简短中文错误，密钥和第三方原文留在日志里并会打码。
 */
@Injectable()
export class VisionService {
  /** 测试视觉模型。发送一张 100×75、带 "OK" 文字的 PNG，能返回文本即可。
   * 图片尺寸需要大于 DeepSeek-OCR 等模型的最小限制（28×28）。
   * @param endpoint 视觉模型地址
   */
  async testVision(endpoint: ModelEndpoint): Promise<void> {
    await this.describeImage(endpoint, Buffer.from(TEST_PNG, 'base64'), 'image/png');
  }

  /** 为图片分块生成中文描述，并保留图中文字。
   * @param endpoint 视觉模型地址
   * @param image 图片内容
   * @param mimeType 图片媒体类型
   * @returns 图片描述。模型没有返回带文字的内容时视为调用失败
   */
  async describeImage(endpoint: ModelEndpoint, image: Buffer, mimeType: string): Promise<string> {
    return guard(endpoint, '视觉模型调用失败', async () => {
      const model = chatModel(endpoint, 0);
      const response = await model.invoke([
        new HumanMessage({
          content: [
            { type: 'text', text: '用中文简要描述这张图片，保留图中的文字。不要寒暄。' },
            {
              type: 'image_url',
              image_url: { url: `data:${mimeType};base64,${image.toString('base64')}` },
            },
          ],
        }),
      ]);
      const text = messageText(response.content).trim();
      // 纯符号的返回（OCR 模型对插画类图片可能吐出 "}}" 之类垃圾）没有检索价值，同样视为没有描述。
      if (!text || !/[\p{L}\p{N}]/u.test(text)) {
        throw new Error('视觉模型没有返回描述');
      }
      return text;
    });
  }
}

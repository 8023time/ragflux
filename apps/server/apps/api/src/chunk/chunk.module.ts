import { Module } from '@nestjs/common';
import { AuthModule } from '@libs/shared/auth';
import { ResponseModule } from '@libs/shared/common';
import { DatabaseModule } from '@libs/shared/database';
import { DocumentModule } from '@app/api/document/document.module.js';
import { ChunkController } from './chunk.controller.js';
import { ChunkRepository } from './chunk.repository.js';
import { ChunkService } from './chunk.service.js';

@Module({
  imports: [AuthModule, DatabaseModule, ResponseModule, DocumentModule],
  controllers: [ChunkController],
  providers: [ChunkService, ChunkRepository],
})
export class ChunkModule {}

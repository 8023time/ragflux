import { Module } from '@nestjs/common';
import { AppConfigModule } from '@libs/shared/config';
import { DatabaseModule } from '@libs/shared/database';
import { QueueModule } from '@libs/shared/queue';
import { RelayService } from './relay.service.js';

@Module({
  imports: [AppConfigModule, DatabaseModule, QueueModule],
  providers: [RelayService],
})
export class RelayModule {}

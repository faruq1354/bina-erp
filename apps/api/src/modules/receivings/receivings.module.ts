import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ReceivingsController } from './receivings.controller';
import { ReceivingsService } from './receivings.service';

@Module({
  imports: [PrismaModule],
  controllers: [ReceivingsController],
  providers: [ReceivingsService],
})
export class ReceivingsModule {}
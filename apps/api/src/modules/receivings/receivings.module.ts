import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ReceivingsController } from './receivings.controller';

@Module({
  imports: [PrismaModule],
  controllers: [ReceivingsController],
})
export class ReceivingsModule {}

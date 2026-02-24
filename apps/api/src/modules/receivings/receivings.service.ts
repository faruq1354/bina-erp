import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReceivingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: any) {
    // اگر schema.prisma نام مدل TruckReceiving است:
    return this.prisma.truckReceiving.create({ data });
  }
}

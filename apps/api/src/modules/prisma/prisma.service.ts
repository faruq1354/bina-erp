import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

function withSoftDeleteFilter(params: any) {
  // Apply deletedAt: null by default on find queries (unless explicitly set)
  const action = params.action;
  const model = params.model;

  if (!model) return params;

  const isFind =
    action === 'findUnique' ||
    action === 'findFirst' ||
    action === 'findMany' ||
    action === 'count' ||
    action === 'aggregate' ||
    action === 'groupBy';

  if (!isFind) return params;

  params.args = params.args ?? {};
  params.args.where = params.args.where ?? {};

  // if the query already sets deletedAt, respect it
  if (params.args.where.deletedAt === undefined) {
    params.args.where.deletedAt = null;
  }

  return params;
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    // Soft delete default filter
    this.$use(async (params: any, next: any) => {
      params = withSoftDeleteFilter(params);
      return next(params);
    });
    await this.$connect();
  }
}

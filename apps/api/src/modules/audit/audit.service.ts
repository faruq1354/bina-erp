import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type AuditPayload = {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  requestId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  oldData?: any;
  newData?: any;
};

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async write(p: AuditPayload) {
    return this.prisma.auditLog.create({
      data: {
        actorId: p.actorId ?? null,
        actorEmail: p.actorEmail ?? null,
        action: p.action,
        entityType: p.entityType,
        entityId: p.entityId,
        requestId: p.requestId ?? null,
        ip: p.ip ?? null,
        userAgent: p.userAgent ?? null,
        oldData: p.oldData ?? null,
        newData: p.newData ?? null,
      },
    });
  }
}

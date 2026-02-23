import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

// نسخه اسکلت: فعلاً فقط Request metadata را آماده می‌کند.
// در Sprint 1 شما در سرویس‌ها (create/update) AuditService.write را دقیق صدا می‌زنید
// تا old/new واقعی ثبت شود (طبق قانون non-negotiable).
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    // Use these later: req.user, req.headers['x-idempotency-key'], etc.
    void req;
    return next.handle().pipe(
      tap(() => {
        // hook point
      }),
    );
  }
}

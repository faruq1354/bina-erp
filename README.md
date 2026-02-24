# BINA CEMENT TRADING ERP (Monorepo)
Stack: NestJS + PostgreSQL + Prisma + Next.js (RTL) — Deploy target: Railway


## ساختار
- `apps/api` : NestJS API + Prisma
- `apps/web` : Next.js (RTL) Admin/UI
- `packages/shared` : Types/DTOs (اختیاری، فعلاً اسکلت)

## شروع سریع (Local)
1) پیش‌نیاز: Node.js 20+ و Postgres
2) نصب:
```bash
npm install
```
3) تنظیم env:
- `apps/api/.env` را از روی `.env.example` بسازید و مقدار DATABASE_URL را ست کنید.

4) ساخت Prisma:
```bash
npm run prisma:generate
npm run prisma:migrate
```

5) اجرا:
```bash
npm run dev
```

## Railway
- یک Postgres اضافه کنید
- متغیر `DATABASE_URL` را برای سرویس api ست کنید
- سرویس‌ها:
  - api: start command = `npm run start:api`
  - web: start command = `npm run start:web`

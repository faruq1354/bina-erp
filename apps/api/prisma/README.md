## Prisma + Postgres Sequences (Concurrency-safe numbering)

بعد از migrate، این SQL را اجرا کنید (یا داخل migration قرار دهید):

```sql
CREATE SEQUENCE IF NOT EXISTS seq_invoice_no START 100000 INCREMENT 1;
CREATE SEQUENCE IF NOT EXISTS seq_payment_no START 500000 INCREMENT 1;
```

Prisma در schema از:
`@default(dbgenerated("nextval('seq_invoice_no')"))`
استفاده می‌کند.

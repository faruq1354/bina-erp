# Railway Deploy Notes

## Services
1) Postgres (managed)
2) API (Node)
3) WEB (Node)


## Env
API:
- DATABASE_URL (from Railway Postgres)
- PORT=3001

WEB:
- (optional) NEXT_PUBLIC_API_BASE_URL

## Commands
API:
- Build: npm run build -w apps/api
- Start: npm run start:api

WEB:
- Build: npm run build -w apps/web
- Start: npm run start:web

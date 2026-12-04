# SafeSteps · Server

Express 5 + TypeScript API over Supabase (PostgreSQL + PostGIS). See the [main README](../README.md) for the full documentation (English / Español).

```bash
cp .env.example .env   # database, Supabase service role, optional cloud voice
npm install
npm run dev            # http://localhost:3000
npm run lint
npm run build
```

- Schema and queries: [`database.md`](database.md)
- Migrations (run in the Supabase SQL Editor, in order): [`migrations/`](migrations)

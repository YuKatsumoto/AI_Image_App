# AGENTS.md

## Cursor Cloud specific instructions

### Overview

AI Image App は、OpenAI Images API を使用してテキストプロンプトから画像を生成する Next.js (App Router, TypeScript) アプリケーションです。

### Services

| Service | How to run | Notes |
|---|---|---|
| Next.js Dev Server | `npm run dev` | http://localhost:3000 |
| SQLite DB | Embedded (via better-sqlite3) | `file:./dev.db` — no separate process needed |
| OpenAI API | External | Requires `OPENAI_API_KEY` env var |

### Key commands

- **Lint:** `npm run lint`
- **Build:** `npm run build`
- **Dev server:** `npm run dev`
- **Prisma generate:** `npm run db:generate`
- **Prisma migrate:** `npm run db:migrate -- --name <name>`

See `package.json` scripts for full list.

### Non-obvious caveats

- The app gracefully degrades without a database — if SQLite fails, it falls back to an in-memory store (capped at 50 records). The UI and API routes will still work.
- Without a valid `OPENAI_API_KEY`, the app starts normally but image generation requests return a 500 with the OpenAI error message. The error is saved to history as a "failed" generation.
- `.env` must exist before running the dev server. Copy from `.env.example` if it doesn't exist: `cp .env.example .env`
- After `npm install`, you must run `npx prisma generate` to generate the Prisma client before the app can use the database. `npx prisma migrate dev --name init` will both generate the client and create/migrate the SQLite database.
- The `prisma.config.ts` imports `dotenv/config`, so `DATABASE_URL` is read from `.env` automatically.

# Personal Expense Tracker: monorepo

This is a single git repo rooted here. Each top-level folder is an independent package:

- `mobile/`: Expo / React Native app. **Read `mobile/AGENTS.md` before touching it.** Run all app commands (`npx expo …`, `npm run typecheck`, `npm run lint`) from inside `mobile/`.
- `backend/`: FastAPI + SQLAlchemy 2 (async) + Alembic, PostgreSQL 17 via the root `docker-compose.yml`. Run `uv run pytest` and `uv run ruff check .` in `backend/` (needs `docker compose up -d db`). See `backend/README.md`.
- `infrastructure/`: deployment / cloud config (planned, empty).
- `docs/`: design references and documentation. **`docs/tech-stack.md` lists the agreed stack. Follow it.**

## Conventions

- Keep package-specific config (package.json, tsconfig, lint, .gitignore) inside its package. Only repo-wide ignores go in the root `.gitignore`.
- Mobile: routes only in `mobile/src/app/`; shared UI in `mobile/src/components/ui/`; colors and sizes come from `@/theme`, never hard-coded hex.
- Money is integer paise everywhere (mobile, API, DB BIGINT). Never floating-point rupees.
- API JSON is camelCase and matches the mobile TypeScript types in `mobile/src/types/finance.ts`.
- Secrets live only in the root `.env` (git-ignored); `.env.example` documents them.
- Before calling mobile work done, run `npm run typecheck` and `npm run lint` in `mobile/` and make sure both pass.

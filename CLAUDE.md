# Personal Expense Tracker: monorepo

This is a single git repo rooted here. Each top-level folder is an independent package:

- `mobile/`: Expo / React Native app. **Read `mobile/AGENTS.md` before touching it.** Run all app commands (`npx expo …`, `npm run typecheck`, `npm run lint`) from inside `mobile/`.
- `backend/`: FastAPI API server (planned, empty).
- `infrastructure/`: deployment / cloud config (planned, empty).
- `docs/`: design references and documentation.

## Conventions

- Keep package-specific config (package.json, tsconfig, lint, .gitignore) inside its package. Only repo-wide ignores go in the root `.gitignore`.
- Mobile: routes only in `mobile/src/app/`; shared UI in `mobile/src/components/ui/`; colors and sizes come from `@/theme`, never hard-coded hex.
- Store money amounts as integer paise once the data layer exists (no floating-point rupees).
- Before calling mobile work done, run `npm run typecheck` and `npm run lint` in `mobile/` and make sure both pass.

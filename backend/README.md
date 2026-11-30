# Backend: Expense Tracker API

FastAPI + SQLAlchemy 2 (async) + PostgreSQL 17, with our own email/password auth
(Argon2id hashing, short-lived JWT access tokens, rotating refresh tokens).

## Run it (Docker)

From the **repo root**:

```bash
cp .env.example .env          # first time only; put random values in the secrets
docker compose up --build     # Postgres + API; migrations run automatically
```

| What | Where |
|---|---|
| Swagger UI (try every endpoint) | http://localhost:8000/docs |
| From a phone on the same Wi-Fi | `http://<your-mac-ip>:8000` (`ipconfig getifaddr en0`) |
| Postgres | `localhost:5432` (this machine only) |

Code in `backend/app` reloads automatically while `docker compose up` is running.

Inspect the data:

```bash
docker compose exec db psql -U expense -d expense_tracker
```

Amounts are stored in **paise** (`50000` = ₹500.00) so totals never suffer floating-point
rounding. For browsing, use the read-only view, which shows rupees and names instead of ids:

```sql
SELECT * FROM transactions_view ORDER BY occurred_at DESC;
```

## Tests and checks

The tests use a real Postgres database (`expense_tracker_test`, created automatically),
so the `db` container must be running.

```bash
cd backend
uv sync                      # install dependencies (first time)
uv run pytest                # tests
uv run ruff check .          # lint
uv run ruff format .         # format
```

## Database migrations (Alembic)

```bash
cd backend
# DATABASE_URL must point at the dev database, e.g. via the repo's .env:
export DATABASE_URL="postgresql+asyncpg://expense:<password>@localhost:5432/expense_tracker"

uv run alembic revision --autogenerate -m "describe the change"   # after editing models
uv run alembic upgrade head                                       # apply
uv run alembic check                                              # models vs. DB drift
```

Always read a generated migration before committing it.

## API overview

All endpoints except `/auth/*` and `/health*` need `Authorization: Bearer <accessToken>`.
JSON uses camelCase, money is **integer paise** (₹450.50 → `45050`) and dates are ISO 8601
with a timezone (always returned in UTC). Errors look like `{"detail": "message for the user"}`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/auth/register` | Create account (+ starter categories/accounts), returns tokens |
| POST | `/api/v1/auth/login` | Email + password → tokens |
| POST | `/api/v1/auth/refresh` | Rotate refresh token → new token pair |
| POST | `/api/v1/auth/logout` | Revoke the session |
| GET | `/api/v1/me` | Current user |
| PATCH | `/api/v1/me` | Change name/email (a new email needs `currentPassword`) |
| POST | `/api/v1/me/password` | Change password; signs out other devices, returns new tokens |
| DELETE | `/api/v1/me` | Permanently delete the account and all its data (body: `currentPassword`) |
| GET/POST | `/api/v1/categories`, `/api/v1/accounts` | List / create |
| PATCH | `/api/v1/categories/{id}`, `/api/v1/accounts/{id}` | Edit (category kind is fixed; account `mask: null` clears digits) |
| DELETE | `/api/v1/categories/{id}`, `/api/v1/accounts/{id}` | Delete; if transactions use it, pass `?moveTo=<id>` to re-assign them first |
| GET/POST | `/api/v1/transactions` | List (`from`, `to`, `type`, `limit`, `offset`) / create |
| GET/PATCH/DELETE | `/api/v1/transactions/{id}` | Read / partial update / delete |
| GET/POST | `/api/v1/budgets` | List / create (expense categories only) |
| PUT/DELETE | `/api/v1/budgets/{id}` | Change limit / delete |
| GET | `/health`, `/health/ready` | Liveness / readiness (checks DB) |

### Auth flow

1. `register` or `login` returns `accessToken` (15 min) and `refreshToken` (30 days).
2. Send the access token on every request. When it expires (401), call `refresh`.
3. Each refresh returns a **new** refresh token; the old one stops working.
4. If an old refresh token is ever used again, the whole session is revoked
   (it was probably stolen) and the user must log in again.

## Layout

```
app/
  main.py            App factory: routers, error handlers, CORS, logging
  core/              config (env vars), security (Argon2id, JWT), errors, logging
  db/session.py      Async engine + per-request session
  models/            SQLAlchemy tables
  schemas/           Pydantic request/response models (camelCase JSON)
  services/          Business logic (no FastAPI imports): auth, catalog (categories/accounts),
                     finance (transactions/budgets), common helpers
  api/routes/        Thin HTTP handlers
migrations/          Alembic
tests/               pytest against real Postgres
```

## Configuration

All settings are environment variables (see `app/core/config.py` and the root `.env.example`).
In Azure they will come from Key Vault via Container Apps secrets.

| Variable | Default | Notes |
|---|---|---|
| `DATABASE_URL` | (required) | `postgresql+asyncpg://…` |
| `DATABASE_SSL` | `false` | Set `true` for Azure Database for PostgreSQL |
| `JWT_SECRET` | (required) | ≥ 32 chars; rotating it logs everyone out |
| `ACCESS_TOKEN_TTL_MINUTES` | `15` | |
| `REFRESH_TOKEN_TTL_DAYS` | `30` | |
| `CORS_ORIGINS` | empty | Comma-separated; only for Expo web |
| `LOG_LEVEL` | `INFO` | Logs are JSON lines on stdout |

# Personal Expense Tracker

Track your spending by category, with budgets and a monthly limit, from your phone.

## Repository layout

| Path | What lives there | Status |
|---|---|---|
| [`mobile/`](mobile/) | Expo / React Native app (Expo Router, TypeScript) | In progress |
| [`backend/`](backend/) | FastAPI + PostgreSQL 17 API (auth, transactions, budgets) | In progress |
| [`infrastructure/`](infrastructure/) | Cloud and deployment configuration | Not started |
| [`docs/`](docs/) | Design references and project documentation ([tech stack](docs/tech-stack.md)) | In progress |

## Getting started

### Backend (API + database)

```bash
cp .env.example .env      # first time only; fill in random secrets
docker compose up --build # http://localhost:8000/docs
```

See [`backend/README.md`](backend/README.md) for tests, migrations and the API overview.

### Mobile app

```bash
cd mobile
npm install
npx expo start
```

Before opening a pull request, run:

```bash
npm run typecheck
npm run lint
```

See [`mobile/README.md`](mobile/README.md) for more.

## License

[MIT](LICENSE)

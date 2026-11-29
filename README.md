# Personal Expense Tracker

Track spending, income and budgets from your phone.

## Repository layout

| Path | What lives there | Status |
|---|---|---|
| [`mobile/`](mobile/) | Expo / React Native app (Expo Router, TypeScript) | In progress |
| [`backend/`](backend/) | API server (FastAPI, planned) | Not started |
| [`infrastructure/`](infrastructure/) | Cloud and deployment configuration | Not started |
| [`docs/`](docs/) | Design references and project documentation | Not started |

## Getting started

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

# Expense Tracker: mobile app

Expo (SDK 58) + React Native app using Expo Router and TypeScript.

## Run

The app talks to the backend, so start that first (from the repo root: `docker compose up`).

```bash
npm install
cp .env.example .env.local   # first time: set EXPO_PUBLIC_API_URL (see below)
npx expo start               # scan the QR code with Expo Go, or press i / a
```

`EXPO_PUBLIC_API_URL` must be reachable **from the phone**:

| Where the app runs | Value |
|---|---|
| Phone on the same Wi-Fi (Expo Go) | `http://<your-mac-ip>:8000` (find it with `ipconfig getifaddr en0`) |
| iOS simulator / web on the same Mac | `http://localhost:8000` |
| Android emulator | `http://10.0.2.2:8000` |

After changing `.env.local`, reload the app (press `r` in the Expo terminal).
Plain `http://` is fine for local development; production builds must use `https://`.

## Checks

```bash
npm run typecheck     # tsc --noEmit
npm run lint          # expo lint
npm test              # jest (jest-expo preset); tests live in __tests__/ folders
npx expo-doctor       # dependency / config health
```

Install packages with `npx expo install <package>` so versions match the SDK.

## Source layout

```
src/
  app/            Routes only (Expo Router). Every file is a screen; _layout.tsx defines navigators.
    (auth)/       Login / Register
    (tabs)/       Home (dashboard), Activity, Insights, Profile
  features/       Feature modules (screens, feature-specific components and hooks)
  components/
    layout/       App chrome: custom tab bar, placeholder screen
    ui/           Shared primitives: GradientButton, SegmentedControl, Card, Chip, IconInput
  store/          Zustand stores: auth-store (session), finance-store (user data) + pure selectors
  services/       Axios client (auth header, refresh-and-retry), auth-api, finance-api, ApiError
  storage/        Refresh token in Expo SecureStore (Keychain / Keystore)
  types/          Domain types: Transaction, Category, Account, Budget
  theme/          Colors, gradients, spacing, radius, font sizes (import from "@/theme")
  utils/          Pure helpers: money (paise <-> rupees), formatting, dates
  test-utils/     Shared test fixtures (not a test folder)
```

## Authentication

- Login/Register call the backend; the **refresh token** is kept in SecureStore, the
  15-minute **access token** only in memory.
- On launch the splash screen stays up while the saved session is restored.
- `Stack.Protected` in `app/_layout.tsx` keeps signed-out users on Login and signed-in
  users in the app; logging in or out redirects automatically.
- When an access token expires, `services/api-client.ts` refreshes it once (a single
  shared request, because refresh tokens rotate) and retries; if that fails, the user
  is signed out.

## Data rules

- Money is stored as **integer paise** (`₹450.50` → `45050`). Convert with `rupeesToPaise`, display with `formatMoney`.
- Dates are ISO strings on `Transaction.date`; period math lives in `store/selectors.ts`.
- Screens read raw data from `useFinanceStore` and derive totals via selectors. Don't store derived numbers.
- The store is loaded from the API after sign-in (pull down to refresh); changes are saved to the server first.

Use theme tokens instead of hard-coded colors and sizes. See [AGENTS.md](AGENTS.md) for Expo-specific rules.

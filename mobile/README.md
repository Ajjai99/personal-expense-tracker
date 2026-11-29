# Expense Tracker: mobile app

Expo (SDK 58) + React Native app using Expo Router and TypeScript.

## Run

```bash
npm install
npx expo start        # press i / a for iOS simulator / Android emulator
```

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
  store/          Zustand store (finance-store.ts) + pure selectors that derive screen data
  data/           Default categories/accounts/budgets and the demo-data generator
  types/          Domain types: Transaction, Category, Account, Budget
  theme/          Colors, gradients, spacing, radius, font sizes (import from "@/theme")
  utils/          Pure helpers: money (paise <-> rupees), formatting, dates
  services/       API clients (planned)
  storage/        Secure/local persistence (planned)
```

## Data rules

- Money is stored as **integer paise** (`₹450.50` → `45050`). Convert with `rupeesToPaise`, display with `formatMoney`.
- Dates are ISO strings on `Transaction.date`; period math lives in `store/selectors.ts`.
- Screens read raw data from `useFinanceStore` and derive totals via selectors. Don't store derived numbers.
- The store is in-memory and seeded with demo data. Changes are lost on reload until persistence/API land.

Use theme tokens instead of hard-coded colors and sizes. See [AGENTS.md](AGENTS.md) for Expo-specific rules.

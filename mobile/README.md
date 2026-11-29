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
npx expo-doctor       # dependency / config health
```

Install packages with `npx expo install <package>` so versions match the SDK.

## Source layout

```
src/
  app/            Routes only (Expo Router). Every file is a screen; _layout.tsx defines navigators.
    (auth)/       Login / Register
    (tabs)/       Home (dashboard), Activity, Insights, Profile
  features/       Feature modules (screens, feature-specific components, mock data)
  components/
    layout/       App chrome: custom tab bar, placeholder screen
    ui/           Shared primitives: GradientButton, SegmentedControl, Card, Chip, IconInput
  theme/          Colors, gradients, spacing, radius, font sizes (import from "@/theme")
  utils/          Pure helpers (e.g. formatAmount)
  services/       API clients (planned)
  storage/        Secure/local persistence (planned)
  types/          Shared domain types (planned)
```

Use theme tokens instead of hard-coded colors and sizes. See [AGENTS.md](AGENTS.md) for Expo-specific rules.

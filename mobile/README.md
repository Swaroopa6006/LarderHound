# Larder & Hound Mobile (Expo SDK 58 + React Native + TypeScript)

Native iOS and Android companion app connected to the live Larder & Hound Express backend (`https://larder-and-hound-api-znhi.onrender.com`).

## Included Screens
- **Onboarding (`app/onboarding.tsx`)**: Mobile-native 3-step swipeable intro with a Get Started bottom sheet for Sign Up, Sign In, Demo Member, or Guest browsing.
- **Feeding Hub (`app/(tabs)/index.tsx`)**: Mobile-first daily AM/PM pouch guide, quick-action tiles, and horizontal fresh recipe carousel.
- **Auth (`app/auth.tsx`)**: Member Sign In, Create Account, and Demo Member login with `expo-secure-store` session persistence.
- **Recipes (`app/(tabs)/recipes.tsx`)**: Small-batch menu with protein filters, plan toggles, and Guaranteed Analysis modal.
- **Portion Builder (`app/(tabs)/builder.tsx`)**: Dog breed picker, weight unit toggle, life stage/activity/body condition, sensitivities, and live portion calculation.
- **Meal Box (`app/(tabs)/box.tsx`)**: Cart summary, cold-chain shipping calculation, delivery address form, and subscription checkout.
- **Account Portal (`app/(tabs)/portal.tsx`)**: Pause, resume, skip, swap recipes/cadence, manage saved dog profiles, and track orders.
- **Kitchen Admin (`app/admin.tsx`)**: Passcode claim/login, KPI dashboard, order status pipeline, kitchen batch weights, subscriptions, and recipe pricing/creation.

## Local Setup

```bash
cd mobile
cp .env.example .env
npm install
npx expo start -c
```

Scan the QR code with **Expo Go** (SDK 58) on iOS or Android.

## Build Shareable Android APK

```bash
cd mobile
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

Once finished, EAS provides a download link for `Larder & Hound` `.apk` that teammates can install directly on Android devices.


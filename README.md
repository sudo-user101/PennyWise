# PennyWise

PennyWise is a React Native Android app for browsing and searching a saved catalog of South African smartphones and laptops. The catalog displays sample prices in rand and links to retailers for current prices.

## Run on Android

Install Node.js, Android Studio, the Android SDK for API 35, and the NDK selected by the Expo Android build. Start an Android emulator or connect a phone with USB debugging enabled.

```sh
npm ci
npm run android
```

Choose **Get Started** to enter guest mode when Firebase is unconfigured. Open the Home search and try `Samsung` or `laptop under R6 000`. Browsing and catalog search work without an account, internet access, or AI credits.

## Optional services

Firebase accounts, synced wishlists, and saved signed-in search history require these public Firebase client settings in an ignored local `.env` file.

```dotenv
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
EXPO_PUBLIC_FIREBASE_DATABASE_ID=pennydb
```

The Android Google Services file is optional and only needed for native Firebase Analytics. Keep it at `android/app/google-services.json` if you enable that integration.

To restore the original AI modes, set both `EXPO_PUBLIC_FLOWISE_SEARCH_URL` and `EXPO_PUBLIC_FLOWISE_CONVERSATION_URL` to your prediction endpoints and rebuild. Keep provider credentials on the server. Expo public environment variables are bundled into the app.

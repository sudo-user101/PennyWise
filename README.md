# PennyWise (Expo)

This app is an Expo-managed React Native project targeting Android. It ships with an optional Firebase setup and a guest mode that works fully offline.

## Firebase Service Files

- Android build uses `android/app/google-services.json`.
- A duplicate `google-services.json` exists at the repo root; it is ignored for Android builds and kept only for reference. Do not rely on the root copy.

## Guest Mode

- Guests can send up to 3 chat messages total per device (persisted in AsyncStorage under `@pennywise/guest_chat_count.v1`).
- After 3 messages, further sends are blocked with a friendly prompt to sign in.
- Profile Settings (Manage Account) and Notification Settings are hidden for guests and guarded from direct navigation.

## Firebase Optionality

- The app does not require Firebase to run. If Firebase env is missing or initialization fails, the app falls back to guest mode (no crashes).
- When you are ready to enable Firebase, provide the following public runtime env vars via EAS: `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`, and optional `EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID`.


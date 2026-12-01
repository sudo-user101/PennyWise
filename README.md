# PennyWise

**A Richfield mobile app development project for South African students shopping for tech on a budget.**

I worked on PennyWise for my Richfield mobile app development project. The app helps South African students find phones and laptops within a rand budget. The original school demo brought product discovery, account access and saved searches together in one Android app.

[Download the Android demo APK](https://github.com/sudo-user101/PennyWise/releases/tag/v1.0.1-offline)

## The app running on Android

These screenshots are from the v1.0.1 APK running on an Android 15 emulator. With networking disabled, the app launched in guest mode, opened the smartphone catalog, and returned two laptops for `laptop under R6 000` at R3,999 and R5,899.

| Guest Home | Smartphone catalog | Search by budget |
| --- | --- | --- |
| <img src="docs/screenshots/current-home.png" width="230" alt="Guest Home with search and two product categories"> | <img src="docs/screenshots/current-smartphones.png" width="230" alt="Smartphone catalog with product photos and sample prices in rand"> | <img src="docs/screenshots/current-budget-search.png" width="230" alt="Offline search showing a HiMex laptop for R3,999 and an HP laptop for R5,899"> |

## School demo screenshots

These screenshots from the original school presentation show the account and conversation features in the first demo.

| Home and product categories | Sign-up and guest entry | Search history |
| --- | --- | --- |
| <img src="docs/screenshots/school-demo-home.jpg" width="230" alt="PennyWise Home showing its search field, smartphone and laptop categories, and bottom navigation"> | <img src="docs/screenshots/school-demo-guest-entry.jpg" width="230" alt="PennyWise sign-up screen with a Continue as Guest option"> | <img src="docs/screenshots/school-demo-history.jpg" width="230" alt="PennyWise Search screen showing recent conversations and management controls"> |

## App features

- **Product discovery.** The Home screen groups phones and laptops and gives shoppers a single place to start searching.
- **Guest and account paths.** Guests can browse quickly, and signed-in users can save wishlists and chat history when Firebase is configured.
- **Two original AI modes.** Flowise powered a product-search mode for price and category queries and a conversation mode for shopping advice. Firebase handled authentication and account data.

The UI uses consistent navigation, category imagery and a prominent guest option so shoppers can find their way around before deciding whether to register.

## My work

I integrated Firebase and Flowise, implemented storage for chat history and wishlists, and worked on app navigation and testing. I later restored the Android build, added offline catalog search, and verified the guest demo on an Android 15 emulator.

## Try the current demo

The standalone Android demo works in guest mode with the bundled catalog. It needs no AI credits, Flowise URL, Firebase settings or account.

1. Install the APK on an ARM64 Android phone and select **Get Started**.
2. Open **Smartphones** or **Laptops**, or tap the search field on Home.
3. Try `Samsung` or `laptop under R6 000`. Product cards show sample prices in rand. Open a retailer link to check the current price and availability.

The original cloud features are optional integrations. The demo uses saved catalog prices and search results. It includes no live retailer feed.

## Run from source

Built with React Native, Expo, JavaScript and React Navigation, with optional Firebase and Flowise integrations.

Install Node.js, Android Studio, the Android SDK for API 35, and the NDK selected by the Expo Android build. Start an Android emulator or connect a phone with USB debugging enabled.

```sh
npm ci
npm run android
```

### Optional services

Firebase accounts, synced wishlists and signed-in search history use these public Firebase client settings in a local `.env` file.

```dotenv
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
EXPO_PUBLIC_FIREBASE_DATABASE_ID=pennydb
```

The Android Google Services file is optional for native Firebase Analytics. For that integration, put it at `android/app/google-services.json`.

To enable the original AI modes, set both `EXPO_PUBLIC_FLOWISE_SEARCH_URL` and `EXPO_PUBLIC_FLOWISE_CONVERSATION_URL` to your prediction endpoints and rebuild. Keep provider credentials on the server because Expo public environment variables ship with the app.

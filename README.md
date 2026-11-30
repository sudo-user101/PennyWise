# PennyWise

**A Richfield mobile app development project for South African students shopping for tech on a budget.**

We designed PennyWise around a common shopping task: finding a phone or laptop within a rand budget without opening a stack of retailer tabs. The original school demo brought product discovery, account access and saved searches together in one Android app.

[Download the Android demo APK](https://github.com/sudo-user101/PennyWise/releases/tag/v1.0.0-offline)

## School demo screenshots

These screenshots come from our original PennyWise project presentation. They show the interface we presented for the school project, including the account and conversation features from that version.

| Home and product categories | Sign-up and guest entry | Search history |
| --- | --- | --- |
| <img src="docs/screenshots/school-demo-home.jpg" width="230" alt="PennyWise Home showing its search field, smartphone and laptop categories, and bottom navigation"> | <img src="docs/screenshots/school-demo-guest-entry.jpg" width="230" alt="PennyWise sign-up screen with a Continue as Guest option"> | <img src="docs/screenshots/school-demo-history.jpg" width="230" alt="PennyWise Search screen showing recent conversations and management controls"> |

## What we built

- **Product discovery.** The Home screen groups phones and laptops and gives shoppers a single place to start searching.
- **Guest and account paths.** The team designed a guest path for quick browsing and an account path for features such as saved wishlists and chat history.
- **Two original AI modes.** Flowise powered a product-search mode for price and category queries and a conversation mode for shopping advice. Firebase handled authentication and account data.

The UI uses consistent navigation, category imagery and a prominent guest option so shoppers can find their way around before deciding whether to register.

## Team contributions

| Contributor | Work on the school project |
| --- | --- |
| **Siyanda** | Integrated Firebase and Flowise, wired up chat history and wishlist storage, and worked on navigation and testing. |
| **Christelle** | Designed and built key screens, including onboarding, sign-up, Home and Search, with a focus on usability and visual consistency. |
| **Katleho** | Worked on the database structure and chatbot search logic and contributed to the initial Figma design. |

## Try the current demo

The standalone Android demo works in guest mode with the bundled catalog. It needs no AI credits, Flowise URL, Firebase settings or account.

1. Install the APK on an ARM64 Android phone and select **Get Started**.
2. Open **Smartphones** or **Laptops**, or tap the search field on Home.
3. Try `Samsung` or `laptop under R6 000`. Product cards show sample prices in rand. Open a retailer link to check the current price and availability.

The original cloud features are optional integrations. The demo uses saved catalog prices and search results. It includes no live retailer feed.

## Run from source

**Stack:** React Native, Expo, JavaScript, React Navigation, Firebase and Flowise.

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

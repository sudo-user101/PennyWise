<p align="center">
  <img src="assets/pennyWiseLogo.png" width="96" height="96" alt="PennyWise app icon">
</p>

<h1 align="center">PennyWise</h1>

<p align="center">Find phones and laptops within a rand budget.</p>

<p align="center">
  <a href="https://github.com/sudo-user101/PennyWise/releases/download/v1.0.1-offline/PennyWise-offline-android-v1.0.1.apk"><strong>Download Android APK</strong></a>
  ·
  <a href="https://github.com/sudo-user101/PennyWise/releases/tag/v1.0.1-offline">Release notes</a>
</p>

## Android demo

| Guest Home | Smartphone catalog | Budget search |
| :---: | :---: | :---: |
| <img src="docs/screenshots/current-home.png" width="230" alt="Guest Home with a product search field and phone and laptop categories"> | <img src="docs/screenshots/current-smartphones.png" width="230" alt="Smartphone catalog with product photos and example prices in rand"> | <img src="docs/screenshots/current-budget-search.png" width="230" alt="Two laptops that match a search for laptops under R6,000"> |

PennyWise began as my mobile app development project at Richfield. It brings phones and laptops into one catalog for South African students shopping on a budget. Shoppers can browse as guests, filter by brand or price, and open retailer links from the results.

## How it works

1. **Start as a guest.** Select **Get Started**, then browse **Smartphones** or **Laptops** or open the search field on Home.
2. **Enter a product or budget.** Search for a brand like `Samsung` or enter a query like `laptop under R6 000`.
3. **Compare matches.** PennyWise searches the catalog bundled with the app and displays matching products with sample prices in rand and retailer names.
4. **Check the retailer.** Tap a product’s external-link icon to visit the retailer for current pricing and availability. Opening the retailer’s site requires internet access.

## My work

| Area | Contribution |
| --- | --- |
| Service integration | Connected Firebase and Flowise, and implemented storage for chat history and wishlists. |
| App development | Worked on navigation and testing across the app. |
| Android recovery | Restored the Android build, added offline catalog search, fixed startup and navigation-bar issues, and verified the guest flow on an emulator. |

## Try it

Install v1.0.1 on an **ARM64 Android phone** and select **Get Started**. Open the phone or laptop catalog, or search for `Samsung` or `laptop under R6 000` from Home. The bundled catalog works offline without an account or API keys. Prices are examples in rand. Retailer links are available for checking current prices and stock.

**Verified on Android 15.** With networking disabled, the emulator launched the app, opened the smartphone catalog, and returned two results for `laptop under R6 000` at R3,999 and R5,899.

<details>
<summary>Original school demo</summary>

The school demo used Firebase for accounts, wishlists, and chat history. Flowise supported product searches and conversational shopping advice.

| Home | Account and guest entry | Chat history |
| :---: | :---: | :---: |
| <img src="docs/screenshots/school-demo-home.jpg" width="230" alt="Original Home screen with product categories and bottom navigation"> | <img src="docs/screenshots/school-demo-guest-entry.jpg" width="230" alt="Original sign-up form with a Continue as Guest option"> | <img src="docs/screenshots/school-demo-history.jpg" width="230" alt="Original chat history with recent conversations"> |

</details>

## Run from source

PennyWise uses React Native, Expo, JavaScript, and React Navigation. Install Node.js, Android Studio, the Android SDK for API 35, and the NDK selected by the Expo build. Start an emulator or connect a phone with USB debugging enabled.

```sh
npm ci
npm run android
```

<details>
<summary>Configure optional Firebase and Flowise services</summary>

To enable accounts, synced wishlists, and signed-in search history, configure these Firebase client settings in a local `.env` file.

```dotenv
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
EXPO_PUBLIC_FIREBASE_DATABASE_ID=pennydb
```

For native Firebase Analytics, put the optional Google Services file at `android/app/google-services.json`.

To enable the original AI modes, set both `EXPO_PUBLIC_FLOWISE_SEARCH_URL` and `EXPO_PUBLIC_FLOWISE_CONVERSATION_URL` to your prediction endpoints and rebuild. Expo public environment variables ship with the app, so keep provider credentials on the server.

</details>

## License

The source code is available under the [BSD Zero Clause License (0BSD)](LICENSE). Third-party images and trademarks remain subject to their respective owners’ terms.

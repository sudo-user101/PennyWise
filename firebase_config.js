import { getApps, getApp, initializeApp } from "firebase/app";
import { initializeAuth, getReactNativePersistence, getAuth } from "firebase/auth";
import { initializeFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyAnrgivID7rTYdBnLfsp0QpYF9_TpJW6cQ",
  authDomain: "penny-wise-db.firebaseapp.com",
  projectId: "penny-wise-db",
  storageBucket: "penny-wise-db.firebasestorage.app",
  messagingSenderId: "173775258703",
  appId: "1:173775258703:web:ac2d4fa7ddf11e3b47563a",
  measurementId: "G-M1B1KS0B52"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let _auth;
try {
  _auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  _auth = getAuth(app);
}
export const auth = _auth;
export const db = initializeFirestore(
  app,
  {
    ignoreUndefinedProperties: true,
    experimentalForceLongPolling: true,
    useFetchStreams: false,
  },
  "pennydb",
);
if (__DEV__) {
  // eslint-disable-next-line no-console
  console.log("[firebase] Using Firestore DB:", db._databaseId);
  // eslint-disable-next-line no-console
  console.log(
    "[trace][firestore] project:",
    db?._databaseId?.projectId,
    "databaseId:",
    db?._databaseId?.database,
  );
}
export default app;

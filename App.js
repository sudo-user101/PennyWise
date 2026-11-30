import "./firebase_config.js";
import React, { useEffect } from "react";
import { SafeAreaView, StyleSheet, ActivityIndicator, Platform } from "react-native";
import { NavigationContainer, DarkTheme, DefaultTheme } from "@react-navigation/native";
import { ThemeProvider, useThemeMode } from "./src/state/ThemeContext";
import { AuthProvider, useAuth } from "./src/state/AuthContext";
import { ChatProvider } from "./state/chatStore";
import { WishlistProvider } from "./state/wishlistStore";
import { UserProvider } from "./state/userStore";
import AuthStack from "./src/navigation/AuthStack";
import MainTabs from "./src/navigation/MainTabs";

// Notifications setup (wrapped in try-catch for Expo Go compatibility)
// Note: Local notifications require a development build for SDK 53+
try {
  const Notifications = require('expo-notifications');

  // Configure notification handler
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

  // Set up Android notification channel (for local notifications only)
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('pennywise-recos', {
      name: 'PennyWise Recommendations',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: null,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#22C55E',
    }).catch(err => {
      console.log('[Notifications] Channel creation skipped in Expo Go');
    });
  }
} catch (error) {
  console.log('[Notifications] Notifications not available in Expo Go - requires development build');
}

function Boot() {
  return (
    <SafeAreaView style={styles.boot}>
      <ActivityIndicator size="large" color="#22C55E" />
    </SafeAreaView>
  );
}

function RootSwitch() {
  const { mode } = useThemeMode();
  const navTheme = mode === "dark" ? DarkTheme : DefaultTheme;
  const { user, loading, guestSession } = useAuth();

  return (
    <NavigationContainer theme={navTheme}>
      {loading ? <Boot /> : (user || guestSession) ? <MainTabs /> : <AuthStack />}
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <UserProvider>
          <WishlistProvider>
            <ChatProvider>
              <RootSwitch />
            </ChatProvider>
          </WishlistProvider>
        </UserProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
});

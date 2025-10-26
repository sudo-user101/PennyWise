import "./firebase_config.js";
import React from "react";
import { SafeAreaView, StyleSheet, ActivityIndicator } from "react-native";
import { NavigationContainer, DarkTheme, DefaultTheme } from "@react-navigation/native";
import { ThemeProvider, useThemeMode } from "./src/state/ThemeContext";
import { AuthProvider, useAuth } from "./src/state/AuthContext";
import { ChatProvider } from "./state/chatStore";
import { WishlistProvider } from "./state/wishlistStore";
import { UserProvider } from "./state/userStore";
import AuthStack from "./src/navigation/AuthStack";
import MainTabs from "./src/navigation/MainTabs";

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
  const { user, loading } = useAuth();

  return (
    <NavigationContainer theme={navTheme}>
      {loading ? <Boot /> : user ? <MainTabs /> : <AuthStack />}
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

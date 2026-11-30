import React, { useCallback, useEffect, useState } from "react";
import {
  Dimensions,
  Image,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Switch,
  Text,
  View,
  Platform,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "../src/state/AuthContext";
import { useUser } from "../state/userStore";
import { useThemeMode } from "../src/state/ThemeContext";
import {
  ensurePermission,
  scheduleRecommendationCampaign,
  cancelRecommendationCampaign,
} from "../src/notifications/recommendations";

const LOGO_MIN = 160;
const LOGO_MAX = 220;
const LOGO_RATIO = 3.26;
const { width: SCREEN_W } = Dimensions.get("window");

export default function AppSettingsScreen({ navigation }) {
  const { role, isLocalUser, user } = useAuth();
  const isAdmin = role === "admin";
  const isGuest = role === "guest";
  const { profile, updateProfile } = useUser();
  const insets = useSafeAreaInsets?.() || { top: 0 };
  const { mode, setMode } = useThemeMode();
  const [darkMode, setDarkMode] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [developerToolsEnabled, setDeveloperToolsEnabled] = useState(
    !!profile.developerToolsEnabled
  );
  const [chatMode, setChatMode] = useState("search"); // "search" or "conversation"

  useEffect(() => {
    setDeveloperToolsEnabled(!!profile.developerToolsEnabled);
  }, [profile.developerToolsEnabled]);

  useEffect(() => {
    setDarkMode(mode === "dark");
  }, [mode]);

  // Load notifications state from AsyncStorage
  useEffect(() => {
    async function loadNotificationsState() {
      try {
        const value = await AsyncStorage.getItem("pennywise:notificationsEnabled");
        if (value !== null) {
          setNotificationsEnabled(value === "true");
        }
      } catch (error) {
        console.log("[Settings] Failed to load notifications state:", error);
      }
    }
    if (Platform.OS === "android") {
      loadNotificationsState();
    }
  }, []);

  // Load chat mode state from AsyncStorage
  useEffect(() => {
    async function loadChatModeState() {
      try {
        const value = await AsyncStorage.getItem("pennywise:chatMode");
        if (value !== null) {
          setChatMode(value); // "search" or "conversation"
        }
      } catch (error) {
        console.log("[Settings] Failed to load chat mode state:", error);
      }
    }
    loadChatModeState();
  }, []);

  const logoWidth = Math.max(LOGO_MIN, Math.min(Math.round(SCREEN_W * 0.48), LOGO_MAX));
  const headerTop = insets.top + 8;
  const headerHeight = insets.top + 64;

  const handleToggleDarkMode = useCallback(
    (value) => {
      setDarkMode(value);
      setMode(value ? "dark" : "light");
      // BACKEND HOOK: PUT /user/settings { theme: 'dark' | 'light' }
    },
    [setMode]
  );

  const handleToggleNotifications = useCallback(
    async (value) => {
      if (Platform.OS !== "android") {
        Alert.alert("Android Only", "Recommendation notifications are only available on Android.");
        return;
      }

      try {
        if (value) {
          // Enable notifications
          const hasPermission = await ensurePermission();
          if (!hasPermission) {
            Alert.alert(
              "Development Build Required",
              "Notifications require a development build (not Expo Go). Build with: eas build -p android --profile development"
            );
            return;
          }

          // Schedule daily notifications with userId for wishlist integration
          await scheduleRecommendationCampaign({
            days: 90,
            userId: user?.uid || null,
            jitterHours: 4
          });
          await AsyncStorage.setItem("pennywise:notificationsEnabled", "true");
          setNotificationsEnabled(true);
          Alert.alert(
            "Notifications Enabled",
            "You'll receive daily product recommendations from smartphones, laptops, and your wishlist!"
          );
        } else {
          // Disable notifications
          await cancelRecommendationCampaign();
          await AsyncStorage.setItem("pennywise:notificationsEnabled", "false");
          setNotificationsEnabled(false);
          Alert.alert("Notifications Disabled", "Daily product recommendations have been turned off.");
        }
      } catch (error) {
        console.log("[Settings] Failed to toggle notifications:", error);
        Alert.alert("Development Build Required", "Notifications require a development build, not Expo Go.");
      }
    },
    [user?.uid]
  );

  const handleToggleDeveloperTools = useCallback(
    async (value) => {
      setDeveloperToolsEnabled(value);
      await updateProfile({ developerToolsEnabled: value });
    },
    [updateProfile]
  );

  const handleToggleChatMode = useCallback(async (value) => {
    // value is true for "conversation", false for "search"
    const newMode = value ? "conversation" : "search";

    setChatMode(newMode);
    try {
      await AsyncStorage.setItem("pennywise:chatMode", newMode);
    } catch (error) {
      console.log("[Settings] Failed to save chat mode:", error);
    }
  }, []);

  const isDark = mode === "dark";
  const textColor = isDark ? "#E5E7EB" : "#111827";
  const borderColor = isDark ? "#374151" : "#E5E7EB";

  return (
    <SafeAreaView style={[styles.safe, isDark && styles.safeDark]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: headerTop,
            height: headerHeight,
            backgroundColor: isDark ? "#111827" : "#FFFFFF",
            borderBottomColor: borderColor,
          },
        ]}
      > 
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          style={({ pressed }) => [
            styles.backButton(isDark),
            { top: headerTop, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Feather name="chevron-left" size={22} color={textColor} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: textColor }]}>App Settings</Text>
        <View style={[styles.headerSpacer, { top: headerTop }]} />
      </View>

      <View style={[styles.content, isDark && styles.contentDark]}>
        {/* Appearance Section */}
        <Text style={[styles.sectionHeader, { color: isDark ? "#9CA3AF" : "#6B7280" }]}>
          Appearance
        </Text>
        <ToggleRow
          label="Dark Mode"
          value={darkMode}
          onValueChange={handleToggleDarkMode}
          isDark={isDark}
          borderColor={borderColor}
        />

        {/* Chat Mode Settings Section */}
        <Text style={[styles.sectionHeader, { color: isDark ? "#9CA3AF" : "#6B7280" }]}>
          Chat Mode Settings
        </Text>
        <ToggleRow
          label="Search Mode"
          value={chatMode === "search"}
          onValueChange={(value) => handleToggleChatMode(!value)}
          isDark={isDark}
          borderColor={borderColor}
        />
        <ToggleRow
          label="Conversation Mode"
          value={chatMode === "conversation"}
          onValueChange={handleToggleChatMode}
          isDark={isDark}
          borderColor={borderColor}
        />

        {!isGuest && Platform.OS === "android" && (
          <>
            {/* Notifications Settings Section */}
            <Text style={[styles.sectionHeader, { color: isDark ? "#9CA3AF" : "#6B7280" }]}>
              Notifications Settings
            </Text>
            <ToggleRow
              label="Daily Product Notifications"
              value={notificationsEnabled}
              onValueChange={handleToggleNotifications}
              isDark={isDark}
              borderColor={borderColor}
            />
          </>
        )}
        {!isAdmin && isLocalUser && (
          <ToggleRow
            label="Developer Tools"
            value={developerToolsEnabled}
            onValueChange={handleToggleDeveloperTools}
            isDark={isDark}
            borderColor={borderColor}
          />
        )}
        {(isAdmin || developerToolsEnabled) && (
          <Pressable
            onPress={() => navigation.navigate("DevTools")}
            accessibilityRole="button"
            accessibilityLabel="Open Developer Tools"
            style={({ pressed }) => [
              styles.devLink(isDark),
              { borderColor, opacity: pressed ? 0.9 : 1 },
            ]}
          >
            <Text style={[styles.devLinkText, { color: textColor }]}>Open Developer Tools</Text>
            <Feather name="chevron-right" size={18} color={textColor} />
          </Pressable>
        )}
      </View>

      <View style={[styles.logoWrap, { marginBottom: insets.bottom + 32 }]}>
        <Image
          source={require("../assets/backgrounds/pennywiseHomeLogo.png")}
          resizeMode="contain"
          style={{ width: logoWidth, height: logoWidth / LOGO_RATIO }}
          accessible
          accessibilityRole="image"
          accessibilityLabel="Pennywise logo"
        />
      </View>
    </SafeAreaView>
  );
}

function ToggleRow({ label, value, onValueChange, isDark, borderColor }) {
  return (
    <View style={[styles.toggleRow, { borderBottomColor: borderColor }]}>
      <Text style={[styles.toggleLabel, { color: isDark ? "#E5E7EB" : "#111827" }]}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: isDark ? "#4B5563" : "#D1D5DB", true: "#86EFAC" }}
        thumbColor={value ? "#22C55E" : isDark ? "#9CA3AF" : "#f4f3f4"}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  safeDark: { backgroundColor: "#0F1115" },
  header: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backButton: (isDark) => ({
    position: "absolute",
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: isDark ? "#1F2937" : "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  }),
  headerTitle: { fontSize: 17, fontWeight: "600" },
  headerSpacer: { position: "absolute", right: 12, width: 40, height: 40 },
  content: { paddingHorizontal: 20, paddingTop: 24 },
  contentDark: { backgroundColor: "#111827" },
  toggleRow: {
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  toggleLabel: { fontSize: 16, fontWeight: "500" },
  devLink: (isDark) => ({
    marginTop: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: isDark ? "#1F2937" : "#F3F4F6",
  }),
  devLinkText: { fontSize: 16, fontWeight: "600" },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    marginTop: 24,
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  logoWrap: { alignItems: "center", marginTop: 48 },
});

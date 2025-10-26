// screens/SearchScreen.js — Search screen showing recent chat history and bottom input
import React, { useCallback, useMemo, useRef } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  ScrollView,
  Image,
  TextInput,
  BackHandler,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation, CommonActions } from "@react-navigation/native";
import { useChat } from "../state/chatStore";
import { useThemeMode } from "../src/state/ThemeContext";
import HeaderBand from "../components/HeaderBand";

const { width: SCREEN_W } = Dimensions.get("window");
function getLogoSize() {
  let width = SCREEN_W - 32;
  if (SCREEN_W < 360) {
    width = 320;
  }
  width = Math.min(width, 520);
  const height = Math.round(width / 3.258);
  return { width, height };
}
const LOGO_DIMENSIONS = getLogoSize();
function safeTop(insetsTop) {
  return Math.max(insetsTop ?? 0, 16);
}
const GREEN = "#22C55E";
const TEXT = "#111827";
const MUTED = "#6B7280";
const BRAND_BG = require("../assets/backgrounds/homeCircles.png");
const DECOR_SIZE = Math.max(200, Math.min(SCREEN_W * 0.65, 240));
const HEADER_MIN = 120; // matched to Profile header band height
const HEADER_MAX = 200; // matched to Profile header band height
const HEADER_H = Math.min(Math.max(Math.round(SCREEN_W * 0.32), HEADER_MIN), HEADER_MAX); // header band sizing copied from Profile

// matched to Profile dark palette
const DARK_BACKGROUND = "#0F1115";
const DARK_SURFACE = "#111827";
const DARK_BORDER = "#1F2937";
const DARK_TEXT = "#F9FAFB";
const DARK_MUTED = "#9CA3AF";
const DARK_CHIP = "#1F2937";

export default function SearchScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets?.() || { top: 0 };
  const TOP_SAFE = safeTop(insets.top);
  const { listChats } = useChat();
  const { mode } = useThemeMode();
  const chats = listChats().filter(
    (chat) => !chat.ephemeral && chat.messages.some((message) => message.role === "user")
  );
  const isNavigatingRef = useRef(false);

  const palette = useMemo(
    () => ({
      background: mode === "dark" ? DARK_BACKGROUND : "#FFFFFF",
      surface: mode === "dark" ? DARK_SURFACE : "#FFFFFF",
      card: mode === "dark" ? "#1A2333" : "#FFFFFF",
      border: mode === "dark" ? DARK_BORDER : "#E5E7EB",
      text: mode === "dark" ? DARK_TEXT : TEXT,
      muted: mode === "dark" ? DARK_MUTED : MUTED,
      chip: mode === "dark" ? DARK_CHIP : "#F3F4F6",
    }),
    [mode]
  );

  const handleOpenChat = useCallback(
    (chatId) => {
      navigation.navigate("ChatAssistant", { chatId });
    },
    [navigation]
  );

  const goHomeSafe = useCallback(() => {
    if (isNavigatingRef.current) {
      return;
    }
    isNavigatingRef.current = true;
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [
          {
            name: "Tabs",
            state: { index: 0, routes: [{ name: "Home" }] },
          },
        ],
      })
    );
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      isNavigatingRef.current = false;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        goHomeSafe();
        return true;
      });
      return () => {
        subscription.remove();
        isNavigatingRef.current = false;
      };
    }, [goHomeSafe])
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>

      <HeaderBand height={HEADER_H} dark={mode === "dark"}>
        <Image
          source={require("../assets/backgrounds/pennywiseHomeLogo.png")}
          style={[styles.logoOnHeader, { top: TOP_SAFE + 8 }]}
          resizeMode="contain"
          pointerEvents="none"
          accessibilityRole="image"
          accessibilityLabel="Pennywise"
        />
      </HeaderBand>

      <View pointerEvents="box-none" style={styles.overlay}>
        <Pressable
          onPress={goHomeSafe}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={10}
          style={[styles.backChip(TOP_SAFE), { backgroundColor: palette.chip }]}
        >
          <Feather name="chevron-left" size={22} color={palette.text} />
        </Pressable>
        <View style={styles.rightSpacer(TOP_SAFE)} pointerEvents="none" />
      </View>

      <ScrollView
        style={{ backgroundColor: palette.background }}
        contentContainerStyle={[styles.content, { backgroundColor: palette.background }]}
        showsVerticalScrollIndicator={false}
      >
        <View pointerEvents="none" style={styles.hero}>
          <Image
            source={BRAND_BG}
            style={[styles.heroImage, { opacity: mode === "dark" ? 0.35 : 1 }]}
            resizeMode="contain"
            pointerEvents="none"
          />
        </View>

        <Text style={[styles.sectionHeading, { color: palette.text }]}>Recent chats</Text>

        {chats.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={[styles.emptyStateText, { color: palette.muted }]}>No chats yet</Text>
          </View>
        ) : (
          chats.map((chat) => (
            <Pressable
              key={chat.id}
              onPress={() => handleOpenChat(chat.id)}
              accessibilityRole="button"
              accessibilityLabel={`Open chat last updated ${new Date(chat.updatedAt).toLocaleString()}`}
              style={({ pressed }) => [
                styles.historyItem,
                { backgroundColor: palette.card, borderColor: palette.border },
                pressed && { backgroundColor: mode === "dark" ? "#1F2937" : "#F3F4F6" },
              ]}
            >
              <Text numberOfLines={2} style={[styles.historyTitle, { color: palette.text }]}>
                {chat.title ?? "New chat"}
              </Text>
              <Text style={[styles.historyMeta, { color: palette.muted }]}>
                {new Date(chat.updatedAt).toLocaleString()}
              </Text>
            </Pressable>
          ))
        )}

        <View style={{ height: 96 }} />
      </ScrollView>

      {/* Bottom input (search bar) */}
      <View
        style={[
          styles.bottomSearchBar,
          {
            bottom: 16 + insets.bottom,
            backgroundColor: palette.card,
            borderColor: palette.border,
          },
        ]}
      >
        <Ionicons name="add" size={18} color={palette.text} style={{ marginHorizontal: 10 }} />
        <TextInput
          placeholder="Samsung phones available in South Africa"
          placeholderTextColor={palette.muted}
          style={[styles.bottomInput, { color: palette.text }]}
        />
        <Ionicons name="mic-outline" size={18} color={palette.text} style={{ marginHorizontal: 10 }} />
      </View>
    </SafeAreaView>
  );
}

/* -------------------------------- Styles -------------------------------- */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  logoOnHeader: {
    position: "absolute",
    alignSelf: "center",
    width: LOGO_DIMENSIONS.width,
    height: LOGO_DIMENSIONS.height,
    zIndex: 10,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    elevation: 20,
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "box-none",
  },
  backChip: (TOP_SAFE) => ({
    position: "absolute",
    left: 12,
    top: TOP_SAFE + 8,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  }),
  rightSpacer: (TOP_SAFE) => ({
    position: "absolute",
    right: 12,
    top: TOP_SAFE + 8,
    width: 40,
    height: 40,
  }),
  hero: {
    height: DECOR_SIZE,
    width: DECOR_SIZE,
    marginLeft: -16,
    marginBottom: 16,
    alignSelf: "flex-start",
  },
  heroImage: {
    width: DECOR_SIZE,
    height: DECOR_SIZE,
  },
 content: { paddingHorizontal: 16, paddingTop: 0 },
 sectionHeading: { fontSize: 18, fontWeight: "700", color: TEXT, marginTop: 0, marginBottom: 16 },
 emptyState: {
    backgroundColor: 'transparent',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyStateText: { fontSize: 15, color: MUTED },
  historyItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  historyTitle: { fontSize: 15, color: TEXT, marginBottom: 6 },
  historyMeta: { fontSize: 12, color: MUTED },
  bottomSearchBar: {
    position: "absolute",
    left: 16,
    right: 16,
    backgroundColor: 'transparent',
    borderRadius: 32,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    height: 48,
  },
  bottomInput: { flex: 1, fontSize: 14, color: TEXT },
});

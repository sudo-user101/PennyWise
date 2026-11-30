// screens/HomeScreen.js — PennyWise Home (match the mock)
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  Dimensions,
  TextInput,
  Image,
  Pressable,
  Modal,
  TouchableWithoutFeedback,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useChat } from "../state/chatStore";
import { flowiseEnabled } from "../src/services/flowise";
import { useThemeMode } from "../src/state/ThemeContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import HeaderBand from "../components/HeaderBand";
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
const TEXT = "#111827";
const ICON_GREY = "#9CA3AF";
const BRAND_BG = require("../assets/backgrounds/homeCircles.png");
const HOME_LOGO = require("../assets/backgrounds/pennywiseHomeLogo.png");
const PAGE_PADDING = 24;
const LOGO_ROW_PADDING = 16;
const LOGO_ROW_OFFSET = PAGE_PADDING - LOGO_ROW_PADDING;
const LOGO_RATIO = 3.258; // width / height
const PADDING_H = 16;
const CONTENT_WIDTH = SCREEN_W - PADDING_H * 2;
const DECOR_SIZE = Math.max(200, Math.min(SCREEN_W * 0.65, 240));
const HEADER_MIN = 120; // matched to Profile header band height
const HEADER_MAX = 200; // matched to Profile header band height
const HEADER_H = Math.min(Math.max(Math.round(SCREEN_W * 0.32), HEADER_MIN), HEADER_MAX); // header band sizing copied from Profile
const HERO_WIDTH = 273.4769287109375;
const HERO_HEIGHT = 176.00001525878906;
const HERO_LEFT = 69;
const HERO_TOP_SMARTPHONES = 283;
const HERO_SPACER = HERO_HEIGHT + 12;
const SMARTPHONE_IMAGE = require("../assets/backgrounds/phonesCat.png");
const LAPTOP_IMAGE = require("../assets/backgrounds/laptop2.png");

// matched to Profile dark palette
const DARK_BACKGROUND = "#0F1115";
const DARK_SURFACE = "#111827";
const DARK_BORDER = "#1F2937";
const DARK_TEXT = "#F9FAFB";
const DARK_MUTED = "#9CA3AF";
const DARK_CHIP = "#1F2937";

function getLogoSize() {
  let width = SCREEN_W - LOGO_ROW_PADDING * 2;

  if (SCREEN_W < 360) {
    width = 320;
  }

  width = Math.min(width, 520);

  const height = Math.round(width / LOGO_RATIO);
  return { width, height };
}

export default function HomeScreen() {
  const navigation = useNavigation();
  const { createChat } = useChat();
  const { mode } = useThemeMode();
  const insets = useSafeAreaInsets?.() || { top: 0 };
  const laptopImageTopRef = useRef(null);
  const [laptopImageTop, setLaptopImageTop] = useState(null);
  const isNavigatingRef = useRef(false);
  const resetTimeoutRef = useRef(null);
  const [chatMode, setChatMode] = useState("search");
  const [showModeMenu, setShowModeMenu] = useState(false);
  // Load chat mode from AsyncStorage on mount
  useEffect(() => {
    async function loadChatMode() {
      try {
        const value = await AsyncStorage.getItem("pennywise:chatMode");
        if (value !== null) {
          setChatMode(value);
        }
      } catch (error) {
        console.log("[HomeScreen] Failed to load chat mode:", error);
      }
    }
    loadChatMode();
  }, []);

  // Reload chat mode when screen comes into focus (e.g., returning from settings)
  useFocusEffect(
    useCallback(() => {
      async function reloadChatMode() {
        try {
          const value = await AsyncStorage.getItem("pennywise:chatMode");
          if (value !== null) {
            setChatMode(value);
          }
        } catch (error) {
          console.log("[HomeScreen] Failed to reload chat mode:", error);
        }
      }
      reloadChatMode();
    }, [])
  );

  const handleLaptopHeadingLayout = useCallback((event) => {
    const { y, height } = event.nativeEvent.layout;
    const computedTop = y + height + 8; // keep an 8dp gap below the heading
    if (laptopImageTopRef.current === computedTop) return;
    laptopImageTopRef.current = computedTop;
    setLaptopImageTop(computedTop);
  }, []);

  const handleModeSelect = useCallback(async (mode) => {
    setChatMode(mode);
    setShowModeMenu(false);
    try {
      await AsyncStorage.setItem("pennywise:chatMode", mode);
    } catch (error) {
      console.log("[HomeScreen] Failed to save chat mode:", error);
    }
  }, []);

  const handleSearchPress = useCallback(() => {
    if (isNavigatingRef.current) {
      return;
    }

    isNavigatingRef.current = true;
    const chatId = createChat();
    navigation.navigate("ChatAssistant", { chatId, initialChatMode: chatMode });

    resetTimeoutRef.current = setTimeout(() => {
      isNavigatingRef.current = false;
      resetTimeoutRef.current = null;
    }, 350);
  }, [createChat, navigation, chatMode]);

  const handleSmartphonesPress = useCallback(() => {
    navigation.navigate("SmartphonesList");
  }, [navigation]);

  const handleLaptopsPress = useCallback(() => {
    navigation.navigate("LaptopsList");
  }, [navigation]);

  useEffect(() => {
    return () => {
      if (resetTimeoutRef.current) {
        clearTimeout(resetTimeoutRef.current);
        resetTimeoutRef.current = null;
      }
      isNavigatingRef.current = false;
    };
  }, []);

  const palette = useMemo(
    () => ({
      background: mode === "dark" ? DARK_BACKGROUND : "#FFFFFF",
      surface: mode === "dark" ? DARK_SURFACE : "#FFFFFF",
      border: mode === "dark" ? DARK_BORDER : "#E5E7EB",
      text: mode === "dark" ? DARK_TEXT : TEXT,
      muted: mode === "dark" ? DARK_MUTED : "#6B7280",
      chip: mode === "dark" ? DARK_CHIP : "#F3F4F6",
      icon: mode === "dark" ? DARK_TEXT : ICON_GREY,
      placeholder: DARK_MUTED,
    }),
    [mode]
  );

  const safeTop = Math.max(insets.top ?? 0, 16);
  const logoSize = getLogoSize();
  const logoOffset = safeTop + 24; // push logo lower to match request
  const headerSpacerHeight = HEADER_H + 24; // extra gap pushes search bar lower

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <HeaderBand height={HEADER_H} dark={mode === "dark"}>
        <Image
          source={HOME_LOGO}
          accessibilityIgnoresInvertColors
          pointerEvents="none"
          resizeMode="contain"
          style={[styles.logoOnHeader, logoSize, { top: logoOffset }]}
        />
      </HeaderBand>

      <View style={styles.nonScroll}>
        <View style={{ height: headerSpacerHeight }} />

        {/* Header group: search aligned to card width */}
        <View style={styles.headerContent}>
          <Pressable
            onPress={handleSearchPress}
            accessibilityRole="button"
            accessibilityLabel="Search"
            style={({ pressed }) => [styles.searchPressable, { opacity: pressed ? 0.95 : 1 }]}
          >
            <View
              style={[
                styles.searchWrap,
                { borderColor: palette.border, backgroundColor: palette.surface },
              ]}
            >
              <Ionicons name="search" size={18} color={palette.icon} style={{ marginRight: 8 }} />
              <TextInput
                editable={false}
                focusable={false}
                caretHidden
                placeholder={!flowiseEnabled || chatMode === "search" ? "Search products" : "Ask about products"}
                placeholderTextColor={palette.placeholder}
                style={[styles.searchInput, { color: palette.text }]}
              />
              {flowiseEnabled && <View style={styles.modeIconsContainer}>
                <Ionicons
                  name={chatMode === "search" ? "globe-outline" : "chatbubble-outline"}
                  size={18}
                  color={palette.icon}
                  style={{ marginRight: 8 }}
                />
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    setShowModeMenu(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Chat mode options"
                  hitSlop={8}
                  style={[styles.modeMenuButton, { backgroundColor: palette.chip }]}
                >
                  <Ionicons name="ellipsis-horizontal" size={18} color={palette.icon} />
                </Pressable>
              </View>}
            </View>
          </Pressable>
          <Text style={[styles.sectionHeading, styles.firstSectionHeading, { color: palette.text }]}>
            Smartphones
          </Text>
        </View>
          <Pressable
            onPress={handleSmartphonesPress}
            accessibilityRole="button"
            accessibilityLabel="Browse smartphones"
            style={[styles.heroImageWrap, { top: HERO_TOP_SMARTPHONES, left: HERO_LEFT }]}
          >
            <Image
              source={SMARTPHONE_IMAGE}
              accessibilityLabel="Smartphones hero image"
              style={styles.heroImage}
              resizeMode="cover"
            />
          </Pressable>
        <View style={{ height: HERO_SPACER }} />

        <Text
          style={[styles.sectionHeading, styles.nextSectionHeading, { color: palette.text }]}
          onLayout={handleLaptopHeadingLayout}
        >
          Laptops
        </Text>
        {laptopImageTop != null && (
          <Pressable
            onPress={handleLaptopsPress}
            accessibilityRole="button"
            accessibilityLabel="Browse laptops"
            style={[styles.heroImageWrap, { top: laptopImageTop, left: HERO_LEFT }]}
          >
            <Image
              source={LAPTOP_IMAGE}
              accessibilityLabel="Laptops hero image"
              style={styles.heroImage}
              resizeMode="cover"
            />
          </Pressable>
        )}
        <View style={{ height: HERO_SPACER }} />
        <View style={{ height: 140 }} />
        <View style={{ height: 12 }} />
      </View>

      {/* Mode Selection Modal */}
      <Modal
        visible={showModeMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setShowModeMenu(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowModeMenu(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.modeMenu, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                <Pressable
                  onPress={() => handleModeSelect("search")}
                  style={({ pressed }) => [
                    styles.modeOption,
                    { borderBottomColor: palette.border },
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <Text style={[styles.modeOptionText, { color: palette.text }]}>
                    Search Mode
                  </Text>
                  {chatMode === "search" && (
                    <Ionicons name="checkmark-circle" size={20} color="#22C55E" />
                  )}
                </Pressable>
                <Pressable
                  onPress={() => handleModeSelect("conversation")}
                  style={({ pressed }) => [
                    styles.modeOption,
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <Text style={[styles.modeOptionText, { color: palette.text }]}>
                    Conversation Mode
                  </Text>
                  {chatMode === "conversation" && (
                    <Ionicons name="checkmark-circle" size={20} color="#22C55E" />
                  )}
                </Pressable>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "transparent" },
  nonScroll: { flex: 1, paddingHorizontal: 24, paddingTop: 0, backgroundColor: "transparent" },

  brandBg: {
    position: "absolute",
    width: DECOR_SIZE,
    height: DECOR_SIZE,
    top: 0,
    left: 0,
  },
  homeLogo: {
    alignSelf: "center",
    marginTop: 16,
    marginBottom: 0,
  },

  searchPressable: {
    width: CONTENT_WIDTH,
    alignSelf: "center",
    marginTop: 20,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 48,
    width: "100%",
  },
  searchInput: { flex: 1, fontSize: 14, color: TEXT },

  headerContent: {
    alignSelf: "stretch",
    paddingHorizontal: LOGO_ROW_PADDING,
    alignItems: "center",
    marginHorizontal: -LOGO_ROW_OFFSET,
  },
  heroImageWrap: {
    position: "absolute",
    width: HERO_WIDTH,
    height: HERO_HEIGHT,
  },
  heroImage: {
    width: HERO_WIDTH,
    height: HERO_HEIGHT,
    opacity: 1,
    transform: [{ rotate: "0deg" }],
  },
  sectionHeading: {
    marginTop: 0,
    marginBottom: 0,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
    color: TEXT,
  },
  firstSectionHeading: { marginTop: 16 },
  nextSectionHeading: { marginTop: 24 },

  modeIconsContainer: {
    flexDirection: "row",
    alignItems: "center",
  },

  modeMenuButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modeMenu: {
    width: 240,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  modeOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modeOptionText: {
    fontSize: 16,
    fontWeight: "500",
  },
});

// screens/HomeScreen.js — PennyWise Home (match the mock)
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  Dimensions,
  TextInput,
  Image,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useChat } from "../state/chatStore";
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
const TEXT = "#111827";
const ICON_GREY = "#9CA3AF";
const BRAND_BG = require("../assets/backgrounds/homeCircles.png");
const HOME_LOGO = require("../assets/backgrounds/pennywiseHomeLogo.png");
const DECOR_SIZE = Math.max(200, Math.min(SCREEN_W * 0.65, 240));
const PAGE_PADDING = 24;
const LOGO_ROW_PADDING = 16;
const LOGO_ROW_OFFSET = PAGE_PADDING - LOGO_ROW_PADDING;
const LOGO_RATIO = 3.258; // width / height
const PADDING_H = 16;
const CONTENT_WIDTH = SCREEN_W - PADDING_H * 2;
const HERO_WIDTH = 273.4769287109375;
const HERO_HEIGHT = 176.00001525878906;
const HERO_LEFT = 69;
const HERO_TOP_SMARTPHONES = 283;
const HERO_SPACER = HERO_HEIGHT + 12;
const SMARTPHONE_IMAGE = require("../assets/backgrounds/phonesCat.png");
const LAPTOP_IMAGE = require("../assets/backgrounds/laptop2.png");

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
  const laptopImageTopRef = useRef(null);
  const [laptopImageTop, setLaptopImageTop] = useState(null);
  const isNavigatingRef = useRef(false);
  const resetTimeoutRef = useRef(null);
  const handleLaptopHeadingLayout = useCallback((event) => {
    const { y, height } = event.nativeEvent.layout;
    const computedTop = y + height + 8; // keep an 8dp gap below the heading
    if (laptopImageTopRef.current === computedTop) return;
    laptopImageTopRef.current = computedTop;
    setLaptopImageTop(computedTop);
  }, []);

  const handleSearchPress = useCallback(() => {
    if (isNavigatingRef.current) {
      return;
    }

    isNavigatingRef.current = true;
    const chatId = createChat();
    navigation.navigate("ChatAssistant", { chatId });

    resetTimeoutRef.current = setTimeout(() => {
      isNavigatingRef.current = false;
      resetTimeoutRef.current = null;
    }, 350);
  }, [createChat, navigation]);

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

  return (
    <SafeAreaView style={styles.safe}>
      <Image
        source={BRAND_BG}
        pointerEvents="none"
        resizeMode="contain"
        style={styles.brandBg}
      />

      <View style={styles.nonScroll}>
        {/* Spacer for header */}
        <View style={{ height: SCREEN_H * 0.04 }} />

        {/* Header group: logo + search aligned to card width */}
        <View style={styles.headerContent}>
          <Image
            source={HOME_LOGO}
            accessibilityLabel="Pennywise logo"
            accessibilityIgnoresInvertColors
            pointerEvents="none"
            resizeMode="contain"
            style={[styles.homeLogo, getLogoSize()]}
          />
          <Pressable
            onPress={handleSearchPress}
            accessibilityRole="button"
            accessibilityLabel="Search"
            style={({ pressed }) => [styles.searchPressable, { opacity: pressed ? 0.95 : 1 }]}
          >
            <View style={styles.searchWrap}>
              <Ionicons name="search" size={18} color={ICON_GREY} style={{ marginRight: 8 }} />
              <TextInput
                editable={false}
                focusable={false}
                caretHidden
                placeholder="Search for Products.."
                placeholderTextColor="#9CA3AF"
                style={styles.searchInput}
              />
              <Ionicons name="mic-outline" size={18} color={ICON_GREY} />
            </View>
          </Pressable>
          <Text style={[styles.sectionHeading, styles.firstSectionHeading]}>Smartphones</Text>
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
          style={[styles.sectionHeading, styles.nextSectionHeading]}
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

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  nonScroll: { flex: 1, paddingHorizontal: 24, paddingTop: 0 },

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
    borderColor: "#E5E7EB",
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 48,
    backgroundColor: "#fff",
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
});

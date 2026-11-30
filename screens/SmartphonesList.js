import React, { useCallback, useMemo } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Image,
  Linking,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { useThemeMode } from "../src/state/ThemeContext";

const CARD_IMAGE = require("../assets/backgrounds/phonesCat.png");
const LIGHT_TEXT = "#111827";
const LIGHT_MUTED = "#6B7280";

function safeTop(insetTop) {
  return Math.max(insetTop ?? 0, 16);
}

// Static image mapping for smartphones (clean filenames for Metro bundler)
const PHONE_IMAGES = {
  "tecno spark 20c": require("../assets/homeScreen/phones/tecno_spark_20c.png"),
  "samsung galaxy a05": require("../assets/homeScreen/phones/samsung_a05.png"),
  "xiaomi redmi a3": require("../assets/homeScreen/phones/xiaomi_redmi_a3.jpg"),
  "xiaomi redmi 13c 5g": require("../assets/homeScreen/phones/xiaomi_redmi_13c_5g.jpg"),
  "nubia focus 5g": require("../assets/homeScreen/phones/nubia_focus_5g.png"),
  "hisense infinity h60 zoom": require("../assets/homeScreen/phones/hisense_h60_zoom.jpg"),
};

function normalizeModelName(s = "") {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

function getImageForModel(title = "") {
  const key = normalizeModelName(title)
    .replace("techo", "tecno")
    .replace(/\([^)]*\)/g, "") // remove parentheses content
    .replace(/\d+gb/g, "") // remove GB references
    .trim();

  const hit = PHONE_IMAGES[key];
  if (!hit) {
    console.warn("Missing phone image for:", title);
    return CARD_IMAGE;
  }
  return hit;
}

export const SMARTPHONE_PRODUCTS = [
  {
    id: "techo-spark-20c-128",
    title: "TECNO Spark 20C (128GB)",
    price: "R 3,499",
    url: "https://www.takealot.com/tecno-spark-20c-4g-dual-sim-128gb-white/PLID95438243",
  },
  {
    id: "samsung-galaxy-a05-64",
    title: "Samsung Galaxy A05 (64GB)",
    price: "R 2,099",
    url: "https://www.takealot.com/samsung-galaxy-a05-64gb-lte-dual-sim-black/PLID94643775",
  },
  {
    id: "xiaomi-redmi-a3-3-64",
    title: "Xiaomi Redmi A3 (3GB/64GB)",
    price: "R 1,789",
    url: "https://www.takealot.com/xiaomi-redmi-a3-3-64gb-lte-midnight-black/PLID95242132",
  },
  {
    id: "xiaomi-redmi-13c-5g-128",
    title: "Xiaomi Redmi 13C 5G (128GB)",
    price: "R 2,299",
    url: "https://www.avo.africa/ecommerce/xiaomi-redmi-13c-5g-4-128gb-blue-black/9MX1-YQQ2",
  },
  {
    id: "nubia-focus-5g-256",
    title: "Nubia Focus 5G (256GB)",
    price: "R 3,299",
    url: "https://www.takealot.com/nubia-focus-5g-256gb-dual-sim-galactic-black/PLID95959391",
  },
  {
    id: "hisense-infinity-h60-zoom-128",
    title: "Hisense Infinity H60 Zoom (128GB)",
    price: "R 2,999",
    url: "https://www.takealot.com/hisense-infinity-h60-zoom-128gb-single-sim-black/PLID91215084",
  },
];

export default function SmartphonesList() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets?.() || { top: 0, bottom: 0 };
  const topSafe = safeTop(insets.top);
  const { mode } = useThemeMode();

  const palette = useMemo(
    () => ({
      background: mode === "dark" ? "#0F1115" : "#FFFFFF",
      surface: mode === "dark" ? "#111827" : "#FFFFFF",
      chip: mode === "dark" ? "#1F2937" : "#F3F4F6",
      border: mode === "dark" ? "#1F2937" : "#E5E7EB",
      text: mode === "dark" ? "#F9FAFB" : LIGHT_TEXT,
      muted: mode === "dark" ? "#9CA3AF" : LIGHT_MUTED,
      shadow: mode === "dark" ? "rgba(0,0,0,0.35)" : "#000000",
      link: mode === "dark" ? "#93C5FD" : "#2563EB",
      price: mode === "dark" ? "#FCA5A5" : "#DC2626",
    }),
    [mode]
  );

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const openProductLink = useCallback(async (url) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert("Invalid link", "This link cannot be opened on your device.");
      }
    } catch {
      Alert.alert("Error", "Couldn't open the link.");
    }
  }, []);

  const contentPaddingBottom = useMemo(() => insets.bottom + 32, [insets.bottom]);
  const listHeader = useMemo(
    () => (
      <View style={{ alignItems: "center", marginBottom: 16, paddingTop: topSafe + 16 }}>
        <Text style={[styles.title, { color: palette.text }]}>Smartphones</Text>
      </View>
    ),
    [palette.text, topSafe]
  );

  const renderItem = useCallback(
    ({ item }) => (
      <View
        style={[
          styles.card,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
            shadowColor: palette.shadow,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${item.title} card`}
      >
        <View style={styles.imageWrap}>
          <Image source={getImageForModel(item.title)} style={styles.image} resizeMode="contain" />
        </View>

        <View style={styles.cardBody}>
          <Text style={[styles.cardTitle, { color: palette.text }]} numberOfLines={2}>
            {item.title}
          </Text>

          <View style={styles.priceRow}>
            <Text style={[styles.cardPrice, { color: palette.price }]}>{item.price}</Text>
            <Pressable
              onPress={() => openProductLink(item.url)}
              hitSlop={10}
              accessibilityRole="link"
              accessibilityLabel="Open product link"
              style={({ pressed }) => [styles.linkChip, pressed && { opacity: 0.8 }]}
            >
              <Feather name="external-link" size={16} color={palette.link} />
              <Text style={[styles.linkText, { color: palette.link }]}>Open</Text>
            </Pressable>
          </View>
        </View>
      </View>
    ),
    [palette.border, palette.link, palette.price, palette.shadow, palette.surface, palette.text, openProductLink]
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <View pointerEvents="box-none" style={styles.overlay}>
        <Pressable
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={10}
          style={({ pressed }) => [
            styles.backChip(topSafe),
            { backgroundColor: palette.chip },
            pressed && { opacity: 0.85 },
          ]}
        >
          <Feather name="chevron-left" size={22} color={palette.text} />
        </Pressable>
      </View>

      <FlatList
        data={SMARTPHONE_PRODUCTS}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        numColumns={2}
        columnWrapperStyle={styles.column}
        ListHeaderComponent={listHeader}
        contentContainerStyle={[styles.listContent, { paddingBottom: contentPaddingBottom }]}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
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
  backChip: (topSafe) => ({
    position: "absolute",
    left: 12,
    top: topSafe + 8,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  }),
  title: { fontSize: 18, fontWeight: "700" },
  listContent: { paddingHorizontal: 20, paddingBottom: 24 },
  column: { justifyContent: "space-between", marginBottom: 16 },
  card: {
    width: "48%",
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    overflow: "hidden",
  },
  imageWrap: {
    width: "100%",
    aspectRatio: 3 / 4,
    overflow: "hidden",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    backgroundColor: "#1F2937",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  cardBody: { paddingHorizontal: 12, paddingVertical: 10 },
  cardTitle: { fontSize: 14, fontWeight: "700" },
  priceRow: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardPrice: { fontSize: 13, fontWeight: "700" },
  linkChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  linkText: { fontSize: 12, fontWeight: "600" },
});

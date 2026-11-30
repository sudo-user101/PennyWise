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

const CARD_IMAGE = require("../assets/backgrounds/laptop2.png");
const LIGHT_TEXT = "#111827";
const LIGHT_MUTED = "#6B7280";

function safeTop(insetTop) {
  return Math.max(insetTop ?? 0, 16);
}

// Static image mapping for laptops (clean filenames for Metro bundler)
const LAPTOP_IMAGES = {
  "himexe17 15.6": require("../assets/homeScreen/laptops/himex_e17_intel.jpg"),
  "hp 250 g9 15.6": require("../assets/homeScreen/laptops/hp_250_g9.jpg"),
  "hp 250 g10 15.6": require("../assets/homeScreen/laptops/hp_250_g10.jpg"),
  "lenovo v15 g4 15.6": require("../assets/homeScreen/laptops/lenovo_v15_g4.jpg"),
  "lenovo notebook": require("../assets/homeScreen/laptops/lenovo_notebook_celeron.jpg"),
};

function normalizeModelName(s = "") {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

function getImageForLaptop(title = "") {
  const key = normalizeModelName(title)
    .replace("lenvovo", "lenovo")
    .replace(/\([^)]*\)/g, "") // remove parentheses content
    .replace(/"/g, "") // remove quote marks
    .trim();

  const hit = LAPTOP_IMAGES[key];
  if (!hit) {
    console.warn("Missing laptop image for:", title);
    return CARD_IMAGE;
  }
  return hit;
}

export const LAPTOP_PRODUCTS = [
  {
    id: "himex-e17-intel-15-6",
    title: 'HiMexE17 15.6" (Intel)',
    price: "R 3,999",
    url: "https://www.takealot.com/himex-e157-15-6-fhd-laptop-intel-n5095-quad-core-8gb-ram-256gb-s/PLID98450452",
  },
  {
    id: "hp-250-g9",
    title: 'HP 250 G9 15.6" (Celeron)',
    price: "R 5,899",
    url: "https://www.hpshop.co.za/products/hp-250-g9-15-6-inch-fhd-laptop-intel-celeron-n4500-256gb-ssd-8gb-ram-win-11-home-320975",
  },
  {
    id: "hp-250-g10",
    title: 'HP 250 G10 15.6" (Celeron)',
    price: "R 6,399",
    url: "https://www.hpshop.co.za/products/hp-250-g10-15-6-inch-fhd-laptop-intel-n100-256gb-ssd-8gb-ram-win-11-home-dark-ash-320922",
  },
  {
    id: "lenovo-v15-g4",
    title: "Lenovo V15 G4 15.6 (Ryzen)",
    price: "R 8,199",
    url: "https://www.lenovo-online.co.za/products/lenovo-v15-g4-amn-15-6-inch-fhd-amd-ryzen-3-7320u-8gb-ram-256gb-ssd-win-11-home-laptop-179575",
  },
  {
    id: "lenovo-notebook-celeron",
    title: "Lenovo notebook (Celeron)",
    price: "R 6,199",
    url: "https://www.takealot.com/lenovo-notebook-intel-celeron-8gb-256gb-ssd-anti-glare-laptop-bag-mouse/PLID99748487",
  },
];

export default function LaptopsList() {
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
        <Text style={[styles.title, { color: palette.text }]}>Laptops</Text>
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
          <Image source={getImageForLaptop(item.title)} style={styles.image} resizeMode="contain" />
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
        data={LAPTOP_PRODUCTS}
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

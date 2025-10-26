import React, { useCallback, useMemo } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Image,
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

export const SMARTPHONE_PRODUCTS = [
  { id: "phone-1", title: "Demo Phone 1", subtitle: "From R6 999" },
  { id: "phone-2", title: "Demo Phone 2", subtitle: "From R7 499" },
  { id: "phone-3", title: "Demo Phone 3", subtitle: "From R8 299" },
  { id: "phone-4", title: "Demo Phone 4", subtitle: "From R5 999" },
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
    }),
    [mode]
  );

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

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
      <Pressable
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
            shadowColor: palette.shadow,
          },
          pressed && styles.cardPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Smartphone item"
      >
        <Image source={CARD_IMAGE} style={styles.cardImage} resizeMode="cover" />
        <View style={styles.cardBody}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>{item.title}</Text>
          <Text style={[styles.cardSubtitle, { color: palette.muted }]}>{item.subtitle}</Text>
        </View>
      </Pressable>
    ),
    [palette.border, palette.muted, palette.shadow, palette.surface, palette.text]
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
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  column: {
    justifyContent: "space-between",
    marginBottom: 16,
  },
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
  cardPressed: { opacity: 0.9 },
  cardImage: { width: "100%", height: 120 },
  cardBody: { paddingHorizontal: 12, paddingVertical: 10 },
  cardTitle: { fontSize: 14, fontWeight: "700" },
  cardSubtitle: { fontSize: 12, marginTop: 4 },
});

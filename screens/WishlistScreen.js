

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  BackHandler,
  Alert,
  Linking,
  FlatList,
  Image,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, CommonActions } from "@react-navigation/native";
import { useThemeMode } from "../src/state/ThemeContext";
import HeaderBand from "../components/HeaderBand";
import { useWishlist } from "../state/wishlistStore";

const { width: W } = Dimensions.get("window");

// Brand tokens (kept local for v1 static screens)
const TEXT = "#111827";
const MUTED = "#6B7280";
const HEADER_MIN = 120; // matched to Profile header band height
const HEADER_MAX = 200; // matched to Profile header band height
const HEADER_H = Math.min(Math.max(Math.round(W * 0.32), HEADER_MIN), HEADER_MAX); // header band sizing copied from Profile
const CONTENT_TOP_OFFSET = HEADER_H + 96; // push items further down below the band
const EMPTY_ICON_SIZE = 128;
function getLogoSize() {
  let width = W - 32;
  if (W < 360) {
    width = 320;
  }
  width = Math.min(width, 520);
  const height = Math.round(width / 3.258);
  return { width, height };
}
const LOGO_DIMENSIONS = getLogoSize();
const LOGO_ASPECT = 3.26;

// matched to Profile dark palette
const DARK_BACKGROUND = "#0F1115";
const DARK_SURFACE = "#111827";
const DARK_BORDER = "#1F2937";
const DARK_TEXT = "#F9FAFB";
const DARK_MUTED = "#9CA3AF";
const DARK_CHIP = "#1F2937";
function safeTop(insetsTop) {
  return Math.max(insetsTop ?? 0, 16);
}

export default function WishlistScreen({ navigation }) {
  const insets = useSafeAreaInsets?.() || { top: 0, bottom: 0 };
  const TOP_SAFE = safeTop(insets.top);
  const isNavigatingRef = useRef(false);
  const { mode } = useThemeMode();
  const {
    items,
    removeItem: removeWishlistItem,
    clear,
    clearExtras,
    sortByPriceAsc,
    sortByPriceDesc,
    resetOrder,
  } = useWishlist();

  const palette = useMemo(
    () => ({
      background: mode === "dark" ? DARK_BACKGROUND : "#FFFFFF",
      surface: mode === "dark" ? DARK_SURFACE : "#FFFFFF",
      chip: mode === "dark" ? DARK_CHIP : "#F3F4F6",
      text: mode === "dark" ? DARK_TEXT : TEXT,
      subText: mode === "dark" ? DARK_MUTED : MUTED,
      badgeBg: mode === "dark" ? DARK_CHIP : "#E5E7EB",
      border: mode === "dark" ? DARK_BORDER : "#E5E7EB",
    }),
    [mode]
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
  const formatPrice = useCallback((price) => {
    try {
      return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(price);
    } catch (_error) {
      return `R${price}`;
    }
  }, []);

  const handleOpen = useCallback((link) => {
    Linking.openURL(link).catch(() => {});
  }, []);

  const handleExploreLaptops = useCallback(() => {
    navigation.navigate("LaptopsList");
  }, [navigation]);

  const handleRemove = useCallback(
    (id) => {
      Alert.alert("Remove item", "Are you sure you want to remove this product?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => removeWishlistItem(id),
        },
      ]);
    },
    [removeWishlistItem]
  );

  const [sortState, setSortState] = useState("default");
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 2000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (items.length < 2 && sortState !== "default") {
      resetOrder();
      setSortState("default");
    }
  }, [items.length, resetOrder, sortState]);

  const handleSortCycle = useCallback(() => {
    if (items.length === 0) {
      showToast("Wishlist empty. Add products to sort.");
      return;
    }
    if (items.length === 1) {
      showToast("Add another product to sort (Dev Tools → Add Products).");
      return;
    }
    if (sortState === "default") {
      sortByPriceAsc();
      setSortState("asc");
      showToast("Sorted low → high");
    } else if (sortState === "asc") {
      sortByPriceDesc();
      setSortState("desc");
      showToast("Sorted high → low");
    } else {
      resetOrder();
      setSortState("default");
      showToast("Original order restored");
    }
  }, [items.length, resetOrder, sortByPriceAsc, sortByPriceDesc, sortState, showToast]);

  const handleClearAll = useCallback(() => {
    if (items.length === 0) {
      showToast("Wishlist already empty");
      return;
    }
    Alert.alert("Clear wishlist", "Remove all products from your wishlist?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          clear();
          resetOrder();
          setSortState("default");
          showToast("Wishlist cleared");
        },
      },
    ]);
  }, [clear, items.length, resetOrder, showToast]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <HeaderBand height={HEADER_H} dark={mode === "dark"}>
        <Image
          source={require("../assets/backgrounds/pennywiseHomeLogo.png")}
          style={[styles.logoOnHeader, { top: TOP_SAFE + 8 }]}
          resizeMode="contain"
          accessibilityRole="image"
          accessibilityLabel="Pennywise"
        />
      </HeaderBand>

      <View pointerEvents="box-none" style={styles.overlay}>
        <Pressable
          accessibilityLabel="Back"
          accessibilityRole="button"
          hitSlop={10}
          onPress={goHomeSafe}
          style={[styles.backChip(TOP_SAFE), { backgroundColor: palette.chip }]}
        >
          <Feather name="chevron-left" size={22} color={palette.text} />
        </Pressable>

        <Toast message={toastMessage} />
        {items.length > 0 && (
          <View style={styles.headerActions}>
            <Pressable
              onPress={handleSortCycle}
              style={({ pressed }) => [styles.headerIconBtn, { backgroundColor: palette.surface }, pressed && { opacity: 0.8 }]}
              accessibilityLabel="Cycle sort order"
              accessibilityRole="button"
            >
              <Ionicons name="swap-vertical" size={18} color={palette.text} />
            </Pressable>
            <Pressable
              onPress={handleClearAll}
              style={({ pressed }) => [
                styles.headerIconBtn,
                styles.headerIconBtnRight,
                { backgroundColor: "#DC2626" },
                pressed && { opacity: 0.8 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Clear wishlist"
            >
              <Ionicons name="close" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        )}
      </View>

      {items.length === 0 ? (
        <View style={[styles.centerWrap, { paddingTop: CONTENT_TOP_OFFSET }]}>
          <View style={[styles.emptyCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.cartWrap}>
              <Ionicons name="cart-outline" size={EMPTY_ICON_SIZE} color={palette.subText} />
              <Pressable
                onPress={handleExploreLaptops}
                style={({ pressed }) => [
                  styles.plusBadge,
                  { backgroundColor: palette.badgeBg },
                  pressed && { opacity: 0.8 },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Browse laptops"
              >
                <Text style={[styles.plusText, { color: palette.subText }]}>＋</Text>
              </Pressable>
            </View>

            <Text style={[styles.title, { color: palette.text }]}>No Items Yet</Text>
            <Text style={[styles.subtitle, { color: palette.subText }]}>Add Items to your wishlist</Text>
          </View>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.listContent, { paddingTop: CONTENT_TOP_OFFSET }]}
          renderItem={({ item }) => (
            <View style={[styles.itemCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <View style={styles.itemLeft}>
                <View style={[styles.itemIcon, { backgroundColor: palette.chip }]}>
                  <Text style={[styles.itemIconLabel, { color: palette.text }]}>
                    {item.name.slice(0, 1)}
                  </Text>
                </View>
                <View style={styles.itemInfo}>
                  <Text style={[styles.itemName, { color: palette.text }]}>{item.name}</Text>
                  <Text style={[styles.itemRetailer, { color: palette.subText }]}>{item.retailer}</Text>
                  <Text style={[styles.itemPrice, { color: palette.text }]}>{formatPrice(item.price)}</Text>
                </View>
              </View>
              <View style={styles.itemActions}>
                <Pressable
                  onPress={() => handleOpen(item.link)}
                  style={({ pressed }) => [
                    styles.openBtn,
                    { borderColor: palette.border },
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Text style={[styles.openText, { color: palette.text }]}>Open</Text>
                </Pressable>
                <Pressable
                  accessibilityLabel="Remove from wishlist"
                  onPress={() => handleRemove(item.id)}
                  style={({ pressed }) => [styles.removeBtn, pressed && { opacity: 0.85 }]}
                >
                  <Ionicons name="close" size={18} color={palette.subText} />
                </Pressable>
              </View>
            </View>
          )}
        />
      )}

    </SafeAreaView>
  );
}

function Toast({ message }) {
  if (!message) {
    return null;
  }
  return (
    <View style={styles.toastContainer} pointerEvents="none">
      <Text style={styles.toastText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "transparent" },
  logoOnHeader: {
    position: "absolute",
    alignSelf: "center",
    width: LOGO_DIMENSIONS.width,
    height: LOGO_DIMENSIONS.height,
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
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  }),
  centerWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  emptyCard: {
    width: "100%",
    paddingVertical: 48,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  cartWrap: {
    marginBottom: 18,
    width: EMPTY_ICON_SIZE,
    height: EMPTY_ICON_SIZE,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  plusBadge: {
    position: "absolute",
    left: '50%',
    top: '50%',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'transparent',
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -10,
    marginTop: -24,
  },
  plusText: { color: MUTED, fontSize: 18, fontWeight: "700", lineHeight: 20 },
  title: { fontSize: 24, fontWeight: "800", color: "#4B5563", letterSpacing: 0.2 },
  subtitle: { marginTop: 8, fontSize: 14, color: "#374151" },
  headerActions: {
    position: "absolute",
    right: 16,
    top: HEADER_H - 40,
    flexDirection: "row",
    alignItems: "center",
    zIndex: 30,
    elevation: 6,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  headerIconBtnRight: { marginLeft: 12 },
  listContent: { paddingHorizontal: 24, paddingBottom: 48 },
  itemCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 24,
    paddingVertical: 20,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  itemLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  itemIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  itemIconLabel: { fontSize: 16, fontWeight: "700" },
  itemInfo: { flexShrink: 1 },
  itemName: { fontSize: 16, fontWeight: "700", marginBottom: 4 },
  itemRetailer: { fontSize: 13, marginBottom: 6 },
  itemPrice: { fontSize: 14, fontWeight: "600" },
  itemActions: { alignItems: "flex-end" },
  openBtn: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 12,
  },
  openText: { fontSize: 13, fontWeight: "600" },
  removeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'transparent',
    alignItems: "center",
    justifyContent: "center",
  },
  toastContainer: {
    position: "absolute",
    top: HEADER_H - 32,
    left: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: "rgba(17,24,39,0.85)",
  },
  toastText: { color: "#F9FAFB", fontSize: 12, fontWeight: "600" },
});
